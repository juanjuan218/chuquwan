/* 出去丸 · 学习模块
 * 1) 读取 .docx / .txt / .csv / .json 文件
 * 2) 规则解析：地点、商场、地铁线路/站/出口、经纬度
 * 3) 可选 AI 解析（OpenAI 兼容接口），失败自动回退规则结果
 * 4) 缺坐标的地点支持地理编码（高德优先，OSM 兜底）
 */
(function (global) {
  'use strict';

  /* ---------------- 读取文件 ---------------- */

  function readAsArrayBuffer(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { reject(new Error('读取文件失败')); };
      fr.readAsArrayBuffer(file);
    });
  }

  function readAsText(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { reject(new Error('读取文件失败')); };
      fr.readAsText(file, 'utf-8');
    });
  }

  // 解析 ZIP（docx 就是 zip）——使用浏览器原生 DecompressionStream
  async function unzip(buffer) {
    var view = new DataView(buffer);
    var u8 = new Uint8Array(buffer);
    var eocd = -1;
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('不是有效的 docx 文件');
    var count = view.getUint16(eocd + 10, true);
    var cdOffset = view.getUint32(eocd + 16, true);
    var p = cdOffset;
    var files = {};
    for (var n = 0; n < count; n++) {
      if (view.getUint32(p, true) !== 0x02014b50) break;
      var method = view.getUint16(p + 10, true);
      var compSize = view.getUint32(p + 20, true);
      var nameLen = view.getUint16(p + 28, true);
      var extraLen = view.getUint16(p + 30, true);
      var commentLen = view.getUint16(p + 32, true);
      var localOffset = view.getUint32(p + 42, true);
      var name = new TextDecoder('utf-8').decode(u8.subarray(p + 46, p + 46 + nameLen));
      files[name] = { method: method, compSize: compSize, localOffset: localOffset };
      p += 46 + nameLen + extraLen + commentLen;
    }

    var supportDS = typeof DecompressionStream !== 'undefined';
    var result = {};

    for (var fname in files) {
      var f = files[fname];
      var lh = f.localOffset;
      if (view.getUint32(lh, true) !== 0x04034b50) continue;
      var lNameLen = view.getUint16(lh + 26, true);
      var lExtraLen = view.getUint16(lh + 28, true);
      var dataStart = lh + 30 + lNameLen + lExtraLen;
      var data = u8.subarray(dataStart, dataStart + f.compSize);
      if (f.method === 0) {
        result[fname] = data;
      } else if (f.method === 8) {
        if (supportDS) {
          var ds = new DecompressionStream('deflate-raw');
          var stream = new Blob([data]).stream().pipeThrough(ds);
          var buf = await new Response(stream).arrayBuffer();
          result[fname] = new Uint8Array(buf);
        } else if (global.pako) {
          result[fname] = global.pako.inflateRaw(data);
        } else {
          throw new Error('当前浏览器无法解压 docx，请改用 .txt，或升级系统浏览器');
        }
      }
    }
    return result;
  }

  async function docxToText(file) {
    var buffer = await readAsArrayBuffer(file);
    var zip = await unzip(buffer);
    var doc = zip['word/document.xml'];
    if (!doc) throw new Error('docx 中找不到正文，请另存为标准 Word 文档');
    var xml = new TextDecoder('utf-8').decode(doc);
    // 单元格结尾的段落不要产生换行，否则表格会被拆成一行一个格
    xml = xml.replace(/<\/w:p>\s*<\/w:tc>/g, '</w:tc>');
    xml = xml.replace(/<w:tab\/>/g, ' ')
      .replace(/<\/w:tc>/g, ' | ')
      .replace(/<\/w:tr>/g, '\n')
      .replace(/<\/w:p>/g, '\n')
      .replace(/<w:br\/>/g, ' ')
      .replace(/<[^>]+>/g, '');
    xml = xml.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'");
    return xml;
  }

  async function readDocument(file) {
    var name = (file.name || '').toLowerCase();
    if (name.endsWith('.docx')) return await docxToText(file);
    if (name.endsWith('.doc')) throw new Error('请用 Word 另存为 .docx 格式再上传');
    if (name.endsWith('.json')) return await readAsText(file);
    if (name.endsWith('.txt') || name.endsWith('.csv') || name.endsWith('.md')) {
      return await readAsText(file);
    }
    throw new Error('暂不支持该格式，请上传 .docx / .txt / .csv / .json');
  }

  /* ---------------- 文本抽取规则 ---------------- */

  var MALL_RE = /(商场|广场|购物|百货|商厦|大厦|商城|天地|MALL|Mall|mall|奥莱|奥特莱斯|宜家|万象城|太古里|太古汇|来福士|IFC|iapm|K11|大悦城|龙湖|印象城|银泰|新世界|恒隆|久光|百联|巴黎春天|太平洋|远东|置地|环贸|正大|国金|合生汇|美罗城|港汇|日月光|世茂|万达|苏宁|印象)/;
  var SKIP_RE = /(关键地点|必去|打卡|推荐|攻略|一览|汇总|简介|指南|清单|说明|目录|列表|总览|统计|备注|模板|格式|示例)/;
  var CITY_BLACK = /(超市|城市|市场|上市|夜市|集市|门市|股市|花市|菜市|市集|市面|市区|市中心|便民)/;

  /* 从文件名 / 正文里认出「XX市」「XX县」 */
  function detectCity(text, fileName) {
    var candidates = [];
    var fname = String(fileName || '');
    var fnameHit = fname.match(/([\u4e00-\u9fa5]{2,6})(市|县)/);
    if (fnameHit && !CITY_BLACK.test(fnameHit[0])) {
      candidates.push({ name: fnameHit[1] + fnameHit[2], weight: 0 });
    }
    var head = String(text || '').slice(0, 2000);
    var re = /([\u4e00-\u9fa5]{2,6})(市|县)/g;
    var m;
    while ((m = re.exec(head)) !== null) {
      var full = m[0];
      if (CITY_BLACK.test(full)) continue;
      // 排除「XX市」其实是「XX市XX区」中截断的情况：保留完整
      candidates.push({ name: m[1] + m[2], weight: m.index < 200 ? 1 : 2 });
    }
    if (!candidates.length) return '';
    candidates.sort(function (a, b) { return a.weight - b.weight; });
    return candidates[0].name;
  }

  function cleanText(s) {
    return String(s || '')
      .replace(/[\u200b\ufeff]/g, '')
      .replace(/^[\s\-•·*◆●■□▪◦o]+/, '')
      .replace(/^\d+[\.、)）]\s*/, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractCoord(text) {
    var m = String(text).match(/(\d{1,3}\.\d{3,8})\s*[,，]\s*(\d{1,3}\.\d{3,8})/);
    if (!m) return null;
    var a = parseFloat(m[1]), b = parseFloat(m[2]);
    var lat, lng;
    if (a > 90 && b < 60) { lng = a; lat = b; } else { lat = a; lng = b; }
    if (lat < 3 || lat > 54 || lng < 73 || lng > 136) return null;
    return { lat: lat, lng: lng };
  }

  function findMetro(text) {
    var out = {};
    var m = text.match(/([0-9]{1,2}|[一二三四五六七八九十]{1,3})\s*号线/);
    if (m) out.line = m[0].replace(/\s/g, '');
    if (!out.line) {
      var m2 = text.match(/([A-Z]{1,3})\s*线/);
      if (m2) out.line = m2[0].replace(/\s/g, '');
    }
    var st = text.match(/([\u4e00-\u9fa5]{2,10}?)\s*站/);
    if (st) out.station = st[1].replace(/^(乘|坐|到|从|在|由|换|最近|附近)+/, '');
    var ex = text.match(/([0-9]{1,2})\s*号口/);
    if (ex) out.exit = ex[1] + '号口';
    if (!out.exit) {
      var ex2 = text.match(/([A-Z])\s*口/);
      if (ex2) out.exit = ex2[1] + '口';
    }
    var wm = text.match(/步行\s*(\d{2,5})\s*米/);
    if (wm) out.walkM = parseInt(wm[1], 10);
    return out;
  }

  function splitCells(line) {
    if (line.indexOf('|') >= 0) return line.split('|').map(cleanText).filter(Boolean);
    if (line.indexOf('\t') >= 0) return line.split('\t').map(cleanText).filter(Boolean);
    if (/\s{2,}/.test(line)) return line.split(/\s{2,}/).map(cleanText).filter(Boolean);
    return [cleanText(line)];
  }

  function looksLikeHeader(cells) {
    var joined = cells.join('');
    return /(名称|地点|景点|商场|地铁|出口|地址|坐标|经度|纬度)/.test(joined) && !extractCoord(joined);
  }

  function collectMalls(text, exclude) {
    var out = [];
    var plain = String(text).replace(/[（(][^）)]*[）)]/g, ' ');
    var seg = plain.match(/(?:附近(?:的)?(?:大型)?商场|周边(?:大型)?商场|商场|购物)[:：]\s*([^；;。]*)/);
    if (seg) {
      var rawSeg = seg[1].split(/(?:地铁|交通|步行|距离|地址|线路)/)[0];
      rawSeg.split(/[、,，\/]/).map(cleanText).filter(Boolean).forEach(function (n) {
        if (n.length <= 30) out.push(n);
      });
    }
    // 表格单元格 / 顿号分隔
    plain.split(/[|、,，\/]/).map(cleanText).forEach(function (c) {
      if (!c || c === exclude) return;
      if (c.length > 30) return;
      if (/号线|地铁|出口|步行|\d+\s*米|站$/.test(c)) return;
      if (MALL_RE.test(c) && !/^\d+$/.test(c)) {
        if (!out.some(function (x) { return x === c; })) out.push(c);
      }
    });
    return out.filter(function (n, i, arr) { return arr.indexOf(n) === i; });
  }

  /* 「新荣（九木 kkv）」括号里的店名，不要求带“商场”字样 */
  function extractParenMalls(line) {
    var out = [];
    var re = /[（(]([^）)]{1,100})[）)]/g, m;
    while ((m = re.exec(line)) !== null) {
      m[1].split(/[、,，\/／|｜+＋&＆\s]+/).map(cleanText).forEach(function (s) {
        if (!s || s.length > 20 || /^\d+$/.test(s)) return;
        if (/号线|地铁|出口|站$/.test(s)) return;
        if (!out.some(function (x) { return x === s; })) out.push(s);
      });
    }
    return out;
  }

  function parseText(text, cityName) {
    var lines = String(text).split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);

    // 一行里用空格罗列多个站名（如「街道口 中南路 光谷广场」）→ 拆成多行
    var expanded = [];
    lines.forEach(function (l) {
      var toks = l.split(/[\s\u3000]+/).filter(Boolean);
      var allNames = toks.length >= 3 && toks.every(function (t) {
        return /^[\u4e00-\u9fa5]{2,10}$/.test(t) && !SKIP_RE.test(t);
      });
      if (allNames) toks.forEach(function (t) { expanded.push(t); });
      else expanded.push(l);
    });
    lines = expanded;
    var places = [];
    var warnings = [];
    var last = null;
    var mallOnlyLines = 0;

    lines.forEach(function (raw) {
      var line = raw.replace(/^(补充|备注|说明|其他|另外|附)[：:]\s*/, '').trim();
      if (!line) return;
      if (/^(地点|景点|关键地点|商场|附近商场|地铁|交通|序号|坐标|地址)[:：]?$/.test(line)) return;
      if (SKIP_RE.test(line) && !extractCoord(line)) return;

      var cells = splitCells(line);
      if (cells.length > 1 && looksLikeHeader(cells)) return;

      var coord = extractCoord(line);
      var metro = findMetro(line);
      var parenMalls = extractParenMalls(line);
      var lineNoParen = line.replace(/[（(][^）)]*[）)]/g, ' ');

      // 名称
      var name = '';
      if (cells.length > 1) {
        for (var i = 0; i < cells.length; i++) {
          var c = cells[i].replace(/[（(][^）)]*[）)]/g, ' ').trim();
          if (!c) continue;
          if (extractCoord(c)) continue;
          if (/^\d+(\.\d+)?$/.test(c)) continue;
          if (MALL_RE.test(c) && i > 0) continue;
          if (/号线|站|出口|口/.test(c) && i > 0) continue;
          name = c; break;
        }
      } else {
        var noCoord = lineNoParen.replace(/\d{1,3}\.\d{3,8}\s*[,，]\s*\d{1,3}\.\d{3,8}/g, ' ');
        name = noCoord.split(/[，,；;]/)[0];
        name = name.replace(/(附近|周边)?(大型)?商场.*$/, '')
          .replace(/(地铁|交通|乘车|公交).*$/, '')
          .replace(/[:：].*$/, '');
        name = name.split(/\s+/)[0];
      }
      name = cleanText(name).replace(/[（(].*$/g, '').replace(/[）)]/g, '').replace(/[:：].*$/, '').trim();

      var malls = collectMalls(line, name).concat(parenMalls)
        .filter(function (n, i, arr) { return n && arr.indexOf(n) === i; });

      // 一行只有一个站名（例如整篇只写地铁站）→ 当成地铁站，稍后按站名补坐标
      if (metro.station && (!name || /号线/.test(name))) name = metro.station;
      var bareStation = !coord && !malls.length &&
        /^[\u4e00-\u9fa5]{2,10}$/.test(name) && !/号线|出口|步行|米/.test(line);

      var nameOk = name && name.length >= 1 && name.length <= 24 &&
        name !== cityName && name !== (detectCity(text, '') || '') &&
        !/号线|出口|清单|说明/.test(name) && !/^(地铁站?|公交站?)$/.test(name) && !/^\d+$/.test(name);

      if (!nameOk) {
        if (last && malls.length && !coord) {
          malls.forEach(function (m) {
            if (!last.malls.some(function (x) { return x.name === m; })) last.malls.push({ name: m });
          });
          mallOnlyLines++;
        }
        return;
      }

      // 同名合并
      var exist = null;
      for (var k = 0; k < places.length; k++) {
        if (places[k].name === name) { exist = places[k]; break; }
      }
      if (exist) {
        malls.forEach(function (m) {
          if (!exist.malls.some(function (x) { return x.name === m; })) exist.malls.push({ name: m });
        });
        if (coord && !exist.lat) { exist.lat = coord.lat; exist.lng = coord.lng; }
        if (metro.line && !exist.metro) exist.metro = metro;
        if (bareStation) { exist.isStation = true; exist.category = '地铁站'; }
        last = exist;
        return;
      }

      var place = {
        id: 'p-' + Date.now().toString(36) + '-' + places.length,
        name: name,
        category: bareStation ? '地铁站' : '关键地点',
        isStation: bareStation,
        lat: coord ? coord.lat : null,
        lng: coord ? coord.lng : null,
        address: '',
        malls: malls.map(function (m) { return { name: m }; }),
        metro: (metro.line || metro.station) ? {
          line: metro.line || '',
          station: metro.station || '',
          exit: metro.exit || '',
          walkM: metro.walkM || null
        } : null,
        intro: ''
      };

      // 地址单元格
      cells.forEach(function (c) {
        if (c === name || c === place.address) return;
        if (/[路街号道区县]/.test(c) && !MALL_RE.test(c) && !/号线|站|出口/.test(c) && c.length <= 40) {
          if (!place.address) place.address = c;
        }
      });

      places.push(place);
      last = place;
    });

    var withCoord = places.filter(function (p) { return p.lat && p.lng; }).length;
    if (places.length && !withCoord) {
      warnings.push('文档里没有经纬度，正在尝试联网补全（也可手动填写）');
    }
    if (mallOnlyLines) warnings.push('识别到 ' + mallOnlyLines + ' 行独立商场清单，已合并到上方地点');
    return {
      places: places, warnings: warnings, rawLines: lines.length,
      city: detectCity(text, '') || cityName
    };
  }

  /* ---------------- AI 解析（可选） ---------------- */

  var AI_SCHEMA_HINT = [
    '请把用户提供的资料整理成 JSON，只输出 JSON，不要输出解释。结构如下：',
    '{ "city": "城市名",',
    '  "places": [{ "name": "地点名", "lat": 31.23, "lng": 121.47, "address": "地址",',
    '    "category": "类别", "intro": "一句话介绍",',
    '    "malls": [{ "name": "商场名", "lat": null, "lng": null }],',
    '    "metro": { "line": "2号线", "station": "南京东路", "exit": "7号口", "walkM": 300 } }],',
    '  "metroLines": [{ "name": "2号线", "color": "#8cc220",',
    '    "stations": [{ "name": "人民广场", "lat": 31.23, "lng": 121.47, "exits": ["1号口","9号口"] }] }] }',
    '规则：lat/lng 是十进制度，不知道就填 null；不要编造资料中没有的商场；',
    '地铁线路只在资料中出现时输出。'
  ].join('\n');

  function aiConfigReady() {
    var s = Store.settings();
    return !!(s.aiBase && s.aiKey && s.aiModel);
  }

  async function aiParse(text, cityName) {
    var s = Store.settings();
    var base = s.aiBase.replace(/\/+$/, '');
    var url = /\/chat\/completions$/.test(base) ? base : base + '/chat/completions';
    var body = {
      model: s.aiModel,
      temperature: 0,
      messages: [
        { role: 'system', content: '你是严谨的地理数据整理助手。' + AI_SCHEMA_HINT },
        { role: 'user', content: '城市：' + (cityName || '未知') + '\n资料：\n' + text.slice(0, 14000) }
      ]
    };
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 25000);
    try {
      var resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.aiKey },
        body: JSON.stringify(body),
        signal: controller.signal
      });
      if (!resp.ok) throw new Error('AI 接口返回 ' + resp.status);
      var data = await resp.json();
      var content = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
      var jsonText = content.match(/\{[\s\S]*\}/);
      if (!jsonText) throw new Error('AI 没有返回 JSON');
      return JSON.parse(jsonText[0]);
    } finally {
      clearTimeout(timer);
    }
  }

  function mergeAi(result, aiResult) {
    if (!aiResult || !Array.isArray(aiResult.places)) return result;
    var aiPlaces = aiResult.places.filter(function (p) { return p && p.name; });
    if (!aiPlaces.length) return result;
    result.places = aiPlaces.map(function (p, i) {
      var old = result.places.filter(function (x) { return x.name === p.name; })[0];
      var c = Geo.normalize(p.lat, p.lng);
      return {
        id: old ? old.id : 'p-ai-' + i + '-' + Date.now().toString(36),
        name: p.name,
        category: p.category || (old && old.category) || '关键地点',
        lat: c ? c.lat : (old ? old.lat : null),
        lng: c ? c.lng : (old ? old.lng : null),
        address: p.address || (old && old.address) || '',
        intro: p.intro || '',
        malls: (p.malls || []).filter(function (m) { return m && m.name; }).map(function (m) {
          var mc = Geo.normalize(m.lat, m.lng);
          return { name: m.name, lat: mc ? mc.lat : undefined, lng: mc ? mc.lng : undefined };
        }),
        metro: p.metro && (p.metro.line || p.metro.station) ? {
          line: p.metro.line || '', station: p.metro.station || '',
          exit: p.metro.exit || '', walkM: p.metro.walkM || null
        } : null
      };
    });
    result.city = aiResult.city || result.city;
    if (Array.isArray(aiResult.metroLines) && aiResult.metroLines.length) {
      result.metroLines = aiResult.metroLines;
    }
    result.aiUsed = true;
    return result;
  }

  /* ---------------- 地理编码补全 ---------------- */

  async function fillCoords(result, cityName) {
    var city = cityName || '';
    var mallBudget = 40;
    var targets = result.places.filter(function (p) { return !p.lat || !p.lng; }).slice(0, 40);

    // 先抽查前 3 个站名，用多数的所在城市锁定后续搜索，避免把武汉的站落到上海
    var stationCity = '';
    var votes = {};
    var probes = targets.filter(function (p) { return p.isStation || p.name.length <= 8; }).slice(0, 3);
    for (var qi = 0; qi < probes.length; qi++) {
      var probe = await Router.findStation(probes[qi].name, '');
      if (!probe) continue;
      if (probe.city) votes[probe.city] = (votes[probe.city] || 0) + 1;
      probes[qi].lat = probe.lat;
      probes[qi].lng = probe.lng;
      probes[qi].category = '地铁站';
      probes[qi].isStation = true;
      probes[qi].geoSource = 'amap-station';
    }
    stationCity = Object.keys(votes).sort(function (a, b) { return votes[b] - votes[a]; })[0] || '';
    if (stationCity) result.city = stationCity;

    for (var i = 0; i < targets.length; i++) {
      var p = targets[i];
      if (p.lat && p.lng) continue;
      var stationLike = p.isStation || (p.name.length <= 6 && !/[路街号区县市]/.test(p.name));

      // 短名字优先当地铁站解析（如「新荣」→ 新荣地铁站）；先按识别出的城市找，再全国找
      var st = stationLike ? await Router.findStation(p.name, stationCity || city) : null;
      if (!st && stationLike) st = await Router.findStation(p.name, '');
      if (st) {
        p.lat = st.lat;
        p.lng = st.lng;
        p.category = '地铁站';
        p.isStation = true;
        p.geoSource = 'amap-station';
        if (!p.metro) {
          p.metro = { line: '', station: p.name.replace(/站$/, ''), exit: '', walkM: null };
        }
      } else {
        var q = p.address || p.name;
        var loc = null;
        try { loc = await Router.geocode(q, city); } catch (e) { loc = null; }
        if (loc) {
          p.lat = loc.lat;
          p.lng = loc.lng;
          p.geoSource = loc.source;
        }
      }

      // 括号里的店名也补坐标（九木杂物社、KKV 等）
      var malls = (p.malls || [])
        .filter(function (m) { return m.name && (!m.lat || !m.lng); })
        .slice(0, 8);
      for (var j = 0; j < malls.length; j++) {
        if (mallBudget <= 0) break;
        var mall = malls[j];
        mallBudget--;
        var mloc = await Router.findPoi(mall.name, city, p.lat ? { lat: p.lat, lng: p.lng } : null);
        if (!mloc) {
          mloc = await Router.findPoi(mall.name, city, null);
        }
        if (!mloc) {
          try { mloc = await Router.geocode(mall.name, city); } catch (e) { mloc = null; }
        }
        if (mloc) {
          mall.lat = mloc.lat;
          mall.lng = mloc.lng;
        }
      }
    }

    result.needManual = result.places.filter(function (p) { return !p.lat || !p.lng; }).length;
    return result;
  }

  async function parseDocument(file, opts) {
    opts = opts || {};
    var text = await readDocument(file);
    var cityName = opts.cityName || Store.active().city || '';

    if (/^\s*[\{\[]/.test(text)) {
      var obj = JSON.parse(text);
      var city = normalizeCity(obj, opts);
      return { json: true, city: city };
    }

    var result = parseText(text, cityName);
    result.city = detectCity(text, file.name) || cityName;
    result.text = text;

    if (opts.useAI && aiConfigReady()) {
      try {
        var ai = await aiParse(text, cityName);
        mergeAi(result, ai);
      } catch (e) {
        result.aiError = e.message;
      }
    }

    await fillCoords(result, cityName);
    return result;
  }

  /* ---------------- 归一化为城市数据 ---------------- */

  function normalizeCity(obj, opts) {
    opts = opts || {};
    var city = {
      id: obj.id || 'c-' + Date.now().toString(36),
      name: obj.name || (obj.city ? obj.city + ' · 我的数据' : '我的数据集'),
      city: obj.city || obj.name || (opts.cityName || ''),
      center: obj.center || null,
      places: [],
      metro: null,
      taxi: obj.taxi || null,
      walk: obj.walk || null,
      updatedAt: new Date().toISOString(),
      source: 'import'
    };
    if (Array.isArray(obj.metroLines) && obj.metroLines.length) {
      city.metro = { fare: obj.fare || null, lines: obj.metroLines };
    } else if (Array.isArray(obj.metro) && obj.metro.length) {
      city.metro = { fare: null, lines: obj.metro };
    } else if (obj.metro && Array.isArray(obj.metro.lines)) {
      city.metro = obj.metro;
    }

    city.places = (obj.places || []).map(function (p, i) {
      var c = Geo.normalize(p.lat, p.lng);
      return {
        id: p.id || 'p-' + i + '-' + Date.now().toString(36),
        name: p.name,
        category: p.category || '关键地点',
        lat: c ? c.lat : null,
        lng: c ? c.lng : null,
        address: p.address || '',
        intro: p.intro || '',
        malls: (p.malls || []).map(function (m) {
          if (typeof m === 'string') return { name: m };
          var mc = Geo.normalize(m.lat, m.lng);
          return { name: m.name, lat: mc ? mc.lat : undefined, lng: mc ? mc.lng : undefined };
        }).filter(function (m) { return m.name; }),
        metro: p.metro || null
      };
    }).filter(function (p) { return p.name; });

    var pts = city.places.filter(function (p) { return p.lat && p.lng; });
    if (!city.center) {
      if (pts.length) {
        city.center = {
          lat: pts.reduce(function (s, p) { return s + p.lat; }, 0) / pts.length,
          lng: pts.reduce(function (s, p) { return s + p.lng; }, 0) / pts.length
        };
      } else {
        city.center = { lat: 31.2304, lng: 121.4737 };
      }
    }
    if (!city.taxi) city.taxi = { base: 14, baseKm: 3, perKm: 2.5, nightFactor: 1.3, speedKmh: 26, nightSpeedKmh: 34 };
    if (!city.walk) city.walk = { speedKmh: 4.5, detour: 1.3 };
    if (city.metro && !city.metro.fare) {
      city.metro.fare = { base: 3, tiers: [[6, 3], [16, 4], [26, 5]], step: 10, stepFare: 1 };
    }
    return city;
  }

  function buildCityFromPreview(preview, opts) {
    opts = opts || {};
    var obj = {
      city: opts.cityName || preview.city || '',
      name: opts.name || (opts.cityName ? opts.cityName + ' · 我的数据' : '我的数据集'),
      places: preview.places.filter(function (p) { return p.include !== false; }),
      metroLines: preview.metroLines || null
    };
    return normalizeCity(obj, opts);
  }

  global.Learn = {
    readDocument: readDocument,
    parseText: parseText,
    parseDocument: parseDocument,
    aiParse: aiParse,
    aiConfigReady: aiConfigReady,
    normalizeCity: normalizeCity,
    buildCityFromPreview: buildCityFromPreview,
    fillCoords: fillCoords,
    detectCity: detectCity
  };
})(window);
