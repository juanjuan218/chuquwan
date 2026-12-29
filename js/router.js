/* 出去丸 · 路线计算引擎
 * 地铁：基于站点图（按站名合并换乘）跑 Dijkstra，含换乘惩罚
 * 打车：按城市计价规则估算 + 路况系数
 * 步行：直线距离 × 绕行系数
 * 高德：可选，用来校验/修正实时距离与时间（JSONP，8 秒超时）
 */
(function (global) {
  'use strict';

  var METRO_SPEED = 35;      // km/h（含停站）
  var DWELL_MIN = 0.6;       // 每站停靠
  var WAIT_MIN = 3;          // 首次候车
  var TRANSFER_MIN = 5;      // 换乘耗时
  var MAX_WALK_M = 2600;     // 超过这个步行距离不建议坐地铁
  var TAXI_ROAD_FACTOR = 1.35;

  function km(m) { return m / 1000; }

  function buildStations(city) {
    var map = {};   // name -> {name, lat, lng, exits, lines:[{line,color,index,arr}]}
    var lines = (city.metro && city.metro.lines) || [];
    lines.forEach(function (line) {
      (line.stations || []).forEach(function (st, i) {
        var key = st.name;
        if (!map[key]) {
          map[key] = { name: key, lat: st.lat, lng: st.lng, exits: st.exits || [], lines: [] };
        } else {
          // 取平均坐标，减少数据误差
          map[key].lat = (map[key].lat + st.lat) / 2;
          map[key].lng = (map[key].lng + st.lng) / 2;
          if ((!map[key].exits || !map[key].exits.length) && st.exits) map[key].exits = st.exits;
        }
        map[key].lines.push({ line: line.name, color: line.color, index: i, arr: line.stations, total: line.stations.length });
      });
    });
    return map;
  }

  function fareByKm(city, distanceM) {
    var f = (city.metro && city.metro.fare) || { base: 3, tiers: [[6, 3], [16, 4], [26, 5]], step: 10, stepFare: 1 };
    var d = km(distanceM);
    var tiers = f.tiers || [];
    for (var i = 0; i < tiers.length; i++) {
      if (d <= tiers[i][0]) return tiers[i][1];
    }
    var last = tiers.length ? tiers[tiers.length - 1] : [26, 5];
    var extra = Math.ceil((d - last[0]) / (f.step || 10));
    return last[1] + extra * (f.stepFare || 1);
  }

  function nearestStation(stations, pt) {
    var best = null, bestD = Infinity;
    Object.keys(stations).forEach(function (k) {
      var s = stations[k];
      var d = Geo.distance(pt, s);
      if (d < bestD) { bestD = d; best = s; }
    });
    return best ? { station: best, walkM: bestD } : null;
  }

  function lineOf(stations, name, lineName) {
    var st = stations[name];
    if (!st) return null;
    return st.lines.filter(function (l) { return l.line === lineName; })[0] || null;
  }

  function terminusDirection(lineInfo, fromIndex, toIndex) {
    var arr = lineInfo.arr;
    if (toIndex > fromIndex) return arr[arr.length - 1].name;
    return arr[0].name;
  }

  /* Dijkstra：(站, 线路) 作为状态，换乘加惩罚 */
  function shortestMetro(city, fromStation, toStation) {
    var stations = buildStations(city);
    if (!stations[fromStation] || !stations[toStation]) return null;
    var start = stations[fromStation], goal = stations[toStation];

    var startStates = start.lines.map(function (l) { return fromStation + '|' + l.line; });
    var dist = {}, prev = {}, visited = {};
    startStates.forEach(function (s) {
      dist[s] = WAIT_MIN;   // 首次候车计入
      prev[s] = null;
    });

    // 优先队列（简单数组，站点数量不大）
    var queue = startStates.map(function (s) { return { key: s, d: dist[s] }; });

    function popMin() {
      var idx = -1, min = Infinity;
      for (var i = 0; i < queue.length; i++) {
        if (queue[i].d < min) { min = queue[i].d; idx = i; }
      }
      return idx >= 0 ? queue.splice(idx, 1)[0] : null;
    }

    var guard = 0;
    while (queue.length && guard++ < 20000) {
      var cur = popMin();
      if (!cur || visited[cur.key]) continue;
      visited[cur.key] = true;
      var parts = cur.key.split('|');
      var sName = parts[0], lName = parts[1];
      if (sName === toStation) break;

      var info = lineOf(stations, sName, lName);
      if (!info) continue;
      var idx = info.index;

      [idx - 1, idx + 1].forEach(function (nextIdx) {
        if (nextIdx < 0 || nextIdx >= info.arr.length) return;
        var next = info.arr[nextIdx];
        var segM = Geo.distance(info.arr[idx], next);
        var ride = segM / 1000 / METRO_SPEED * 60 + DWELL_MIN;
        var key = next.name + '|' + lName;
        var nd = dist[cur.key] + ride;
        if (dist[key] === undefined || nd < dist[key]) {
          dist[key] = nd;
          prev[key] = cur.key;
          queue.push({ key: key, d: nd });
        }
        // 换乘
        var nextStation = stations[next.name];
        if (!nextStation) return;
        nextStation.lines.forEach(function (other) {
          if (other.line === lName) return;
          var tkey = next.name + '|' + other.line;
          var td = nd + TRANSFER_MIN;
          if (dist[tkey] === undefined || td < dist[tkey]) {
            dist[tkey] = td;
            prev[tkey] = key;
            queue.push({ key: tkey, d: td });
          }
        });
      });
    }

    // 取到达目标站的最优状态
    var bestKey = null, bestTime = Infinity;
    Object.keys(dist).forEach(function (k) {
      if (k.indexOf(toStation + '|') === 0 && dist[k] < bestTime) {
        bestTime = dist[k];
        bestKey = k;
      }
    });
    if (!bestKey) return null;

    // 回溯
    var chain = [];
    var k = bestKey;
    while (k) {
      var p = k.split('|');
      chain.unshift({ station: p[0], line: p[1] });
      k = prev[k];
    }
    return { chain: chain, minutes: bestTime, stations: stations };
  }

  /* 数据集里没有完整地铁线路图时，按地点资料里记录的「几号线 + 站 + 出口」给出参考方案 */
  function planMetroHint(city, from, place) {
    var hint = place.metro;
    if (!hint || (!hint.line && !hint.station)) {
      return { mode: 'metro', ok: false, reason: '该地点没有地铁资料' };
    }
    var dist = Geo.distance(from, place);
    var rideM = dist * 1.15;
    var walkSpeed = (city.walk && city.walk.speedKmh) || 4.5;
    var accessM = Math.min(1200, Math.max(200, dist * 0.25));
    var egressM = hint.walkM || 300;
    var stops = Math.max(1, Math.round(rideM / 1600));
    var rideMin = km(rideM) / 32 * 60 + stops * DWELL_MIN;
    var accessMin = km(accessM) / walkSpeed * 60;
    var egressMin = km(egressM) / walkSpeed * 60;
    var cost = fareByKm(city, rideM);
    return {
      mode: 'metro',
      ok: true,
      estimated: true,
      isHint: true,
      legs: [{
        line: hint.line || '地铁',
        from: '就近地铁站',
        to: hint.station || '目的地附近站',
        stops: stops,
        direction: hint.station || '',
        color: '#3b7bd8'
      }],
      access: { walkM: accessM, minutes: accessMin, station: '就近地铁站', exit: '就近出入口' },
      egress: {
        walkM: egressM, minutes: egressMin,
        station: hint.station || '', exit: hint.exit || '就近出口'
      },
      transfers: 0,
      cost: cost,
      distanceM: accessM + rideM + egressM,
      durationMin: accessMin + WAIT_MIN + rideMin + egressMin,
      rideM: rideM,
      path: [from, place],
      farWalk: false
    };
  }

  function planMetro(city, from, place) {
    if (!city.metro || !city.metro.lines || !city.metro.lines.length) {
      return planMetroHint(city, from, place);
    }
    var stations = buildStations(city);
    var nearFrom = nearestStation(stations, from);
    var nearTo = nearestStation(stations, place);
    if (!nearFrom || !nearTo) return planMetroHint(city, from, place);

    var walkSpeed = (city.walk && city.walk.speedKmh) || 4.5;
    var detour = (city.walk && city.walk.detour) || 1.3;
    var accessM = nearFrom.walkM * detour;
    var egressM = nearTo.walkM * detour;
    // 两端步行太远时，地铁方案没有意义
    if (accessM > 3000 || egressM > 3000) {
      return { mode: 'metro', ok: false, reason: '两端离地铁站太远' };
    }
    var accessMin = km(accessM) / walkSpeed * 60;
    var egressMin = km(egressM) / walkSpeed * 60;

    var accessExit = (nearFrom.station.exits && nearFrom.station.exits[0]) || '最近出入口';
    var egressExit = '';

    var res = shortestMetro(city, nearFrom.station.name, nearTo.station.name);
    if (!res) return planMetroHint(city, from, place);

    // 目的地出口优先用地点数据里记录的出口
    if (place.metro && place.metro.station === nearTo.station.name && place.metro.exit) {
      egressExit = place.metro.exit;
    } else if (nearTo.station.exits && nearTo.station.exits.length) {
      egressExit = nearTo.station.exits[0];
    }

    // 合并同一线路的连续站点，形成乘车段
    var legs = [];
    var rideM = 0;
    res.chain.forEach(function (node, i) {
      if (!legs.length || legs[legs.length - 1].line !== node.line) {
        legs.push({ line: node.line, from: node.station, to: node.station, stops: 0 });
      } else {
        legs[legs.length - 1].to = node.station;
        legs[legs.length - 1].stops += 1;
      }
      if (i > 0) {
        var a = stations[res.chain[i - 1].station], b = stations[node.station];
        rideM += Geo.distance(a, b);
      }
    });

    legs.forEach(function (leg) {
      var lineDef = ((city.metro.lines || []).filter(function (l) { return l.name === leg.line; })[0]) || {};
      leg.color = lineDef.color || '#888';
      var arr = lineDef.stations || [];
      var fi = arr.findIndex(function (s) { return s.name === leg.from; });
      var ti = arr.findIndex(function (s) { return s.name === leg.to; });
      leg.direction = (fi >= 0 && ti >= 0) ? terminusDirection({ arr: arr }, fi, ti) : '';
      leg.lineColor = leg.color;
    });

    var rideMin = legs.reduce(function (sum, l) { return sum + l.stops * DWELL_MIN; }, 0) + km(rideM) / METRO_SPEED * 60;
    var transfers = Math.max(0, legs.length - 1);
    var totalMin = accessMin + WAIT_MIN + rideMin + transfers * TRANSFER_MIN + egressMin;
    var cost = fareByKm(city, rideM);
    var totalM = accessM + rideM + egressM;

    return {
      mode: 'metro',
      ok: true,
      legs: legs,
      access: { walkM: accessM, minutes: accessMin, station: nearFrom.station.name, exit: accessExit },
      egress: { walkM: egressM, minutes: egressMin, station: nearTo.station.name, exit: egressExit },
      transfers: transfers,
      cost: cost,
      distanceM: totalM,
      durationMin: totalMin,
      rideM: rideM,
      stations: res.chain.map(function (n) {
        return { name: n.station, lat: stations[n.station].lat, lng: stations[n.station].lng };
      }),
      path: [from, nearFrom.station].concat(res.chain.map(function (n) {
        return { lat: stations[n.station].lat, lng: stations[n.station].lng };
      })).concat([nearTo.station, place]),
      farWalk: accessM > MAX_WALK_M || egressM > MAX_WALK_M
    };
  }

  function planTaxi(city, from, place) {
    var straight = Geo.distance(from, place);
    if (!isFinite(straight) || straight > 60000) {
      return { mode: 'taxi', ok: false, reason: '距离过远' };
    }
    var d = straight * TAXI_ROAD_FACTOR;
    var cfg = city.taxi || { base: 14, baseKm: 3, perKm: 2.5, nightFactor: 1.3, speedKmh: 26, nightSpeedKmh: 34 };
    var hour = new Date().getHours();
    var isNight = hour >= 23 || hour < 5;
    var isPeak = (hour >= 7 && hour < 9.5) || (hour >= 17 && hour < 19.5);
    var cost = cfg.base + Math.max(0, km(d) - cfg.baseKm) * cfg.perKm;
    if (isNight) cost *= (cfg.nightFactor || 1.3);
    var speed = isNight ? (cfg.nightSpeedKmh || 34) : (cfg.speedKmh || 26);
    var minutes = km(d) / speed * 60 + (isPeak ? 8 : 4);  // 含叫车 + 拥堵
    return {
      mode: 'taxi', ok: true, cost: cost, distanceM: d,
      durationMin: minutes, path: [from, place],
      note: isNight ? '夜间计费已上浮' : (isPeak ? '高峰时段，实际可能更久' : '按当前路况估算')
    };
  }

  function planWalk(city, from, place) {
    var detour = (city.walk && city.walk.detour) || 1.3;
    var speed = (city.walk && city.walk.speedKmh) || 4.5;
    var straight = Geo.distance(from, place);
    if (!isFinite(straight) || straight > 8000) {
      return { mode: 'walk', ok: false, reason: '距离过远' };
    }
    var d = straight * detour;
    return {
      mode: 'walk', ok: true, cost: 0, distanceM: d,
      durationMin: km(d) / speed * 60, path: [from, place]
    };
  }

  /* 骑行：没地铁的城市主要靠它（本地估算，有 Key 时用高德真实骑行路线覆盖） */
  function planBike(city, from, place) {
    var straight = Geo.distance(from, place);
    if (!isFinite(straight) || straight > 15000) {
      return { mode: 'bike', ok: false, reason: '距离过远' };
    }
    var d = straight * 1.2;
    return {
      mode: 'bike', ok: true, cost: 0, distanceM: d,
      durationMin: km(d) / 12 * 60 + 2, path: [from, place],
      note: '共享单车按 12 公里/小时估算'
    };
  }

  function routeAll(city, from, place) {
    var options = [];
    var straight = Geo.distance(from, place);
    if (!isFinite(straight) || straight > 60000) {
      return { tooFar: true, straight: straight, options: [], place: place, from: from, nearby: false };
    }
    var metro = planMetro(city, from, place);
    var taxi = planTaxi(city, from, place);
    var walk = planWalk(city, from, place);
    var bike = planBike(city, from, place);
    // 太近不推荐地铁/打车；太远不把步行 / 骑行当成可行方案
    if (straight < 700) metro = null;
    if (straight < 400) taxi = null;
    if (straight > 5000) walk = null;
    if (straight > 9000) bike = null;
    [metro, taxi, walk, bike].forEach(function (o) { if (o && o.ok) options.push(o); });

    var cheapest = null, fastest = null, best = null;
    options.forEach(function (o) {
      if (!cheapest || o.cost < cheapest.cost) cheapest = o;
      if (!fastest || o.durationMin < fastest.durationMin) fastest = o;
      var score = o.durationMin + o.cost * 1.8 + (o.farWalk ? 12 : 0);
      o.score = score;
      if (!best || score < best.score) best = o;
    });
    options.forEach(function (o) {
      o.tagCheap = cheapest === o;
      o.tagFast = fastest === o;
      o.tagBest = best === o;
    });
    return {
      options: options, cheapest: cheapest, fastest: fastest, best: best,
      place: place, from: from, straight: straight, nearby: straight < 300
    };
  }

  /* ---------- 高德（可选增强） ---------- */
  var jsonpSeq = 0;

  function amapJsonp(path, params, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var key = Store.settings().amapKey;
      if (!key) return reject(new Error('未配置高德 Key'));
      var cb = '__amap_cb_' + (++jsonpSeq);
      var qs = Object.keys(params).map(function (k) {
        return k + '=' + encodeURIComponent(params[k]);
      }).join('&');
      var url = 'https://restapi.amap.com' + path + '?' + qs + '&key=' + encodeURIComponent(key) + '&callback=' + cb;
      var script = document.createElement('script');
      var timer = setTimeout(function () { cleanup(); reject(new Error('高德接口超时')); }, timeoutMs || 8000);

      function cleanup() {
        clearTimeout(timer);
        try { delete global[cb]; } catch (e) { global[cb] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      global[cb] = function (data) { cleanup(); resolve(data); };
      script.onerror = function () { cleanup(); reject(new Error('高德接口不可用')); };
      script.src = url;
      document.head.appendChild(script);
    });
  }

  function locStr(p) { return p.lng.toFixed(6) + ',' + p.lat.toFixed(6); }

  /* 城市名 → adcode（公交规划要用 adcode 才认） */
  function cityAdcode(cityName) {
    if (!cityName || !Store.settings().amapKey) return Promise.resolve('');
    return amapJsonp('/v3/geocode/geo', { address: String(cityName).replace(/市$/, '') }, 8000)
      .then(function (d) {
        var g = d && d.geocodes && d.geocodes[0];
        return (g && g.adcode) ? String(g.adcode) : '';
      })
      .catch(function () { return ''; });
  }

  function enhanceWithAmap(city, from, place) {
    if (!Store.settings().amapKey || !Store.settings().useAmap) return Promise.resolve(null);
    var cityName = city.city || city.name || '上海';
    var cityParam = String(cityName).replace(/市$/, '');
    var origin = locStr(from), dest = locStr(place);
    var jobs = [
      amapJsonp('/v3/direction/driving', {
        origin: origin, destination: dest, extensions: 'base', strategy: 0
      }, 8000).catch(function () { return null; }),
      amapJsonp('/v3/direction/walking', { origin: origin, destination: dest }, 8000).catch(function () { return null; }),
      amapJsonp('/v4/direction/bicycling', { origin: origin, destination: dest }, 8000).catch(function () { return null; }),
      cityAdcode(cityParam).then(function (adcode) {
        var c = adcode || cityParam;
        return amapJsonp('/v3/direction/transit/integrated', {
          origin: origin, destination: dest, city: c, cityd: c, strategy: 0, nightflag: 0
        }, 8000);
      }).catch(function () { return null; })
    ];
    return Promise.all(jobs).then(function (arr) {
      var out = {};
      var drive = arr[0];
      if (drive && drive.route && drive.route.paths && drive.route.paths[0]) {
        var p = drive.route.paths[0];
        out.taxi = {
          distanceM: parseFloat(p.distance),
          durationMin: parseFloat(p.duration) / 60,
          cost: drive.route.taxi_cost ? parseFloat(drive.route.taxi_cost) : null
        };
      }
      var walkR = arr[1];
      if (walkR && walkR.route && walkR.route.paths && walkR.route.paths[0]) {
        var w = walkR.route.paths[0];
        out.walk = { distanceM: parseFloat(w.distance), durationMin: parseFloat(w.duration) / 60 };
      }
      var bikeR = arr[2];
      var bikePath = bikeR && bikeR.data && bikeR.data.paths && bikeR.data.paths[0];
      if (bikePath && bikePath.distance) {
        out.bike = {
          distanceM: parseFloat(bikePath.distance),
          durationMin: parseFloat(bikePath.duration) / 60
        };
      }
      var transit = arr[3];
      var transits = transit && transit.route && transit.route.transits;
      if (transit && transit.status !== '1') {
        out.transitError = transit.info || ('status ' + transit.status);
      } else if (!(transits && transits.length)) {
        out.transitError = '没有可用公交方案';
      }
      if (transits && transits.length) {
        var t = transits[0];
        var legs = [], walkIn = null, walkOut = null;
        (t.segments || []).forEach(function (seg) {
          if (seg.walking) {
            var rec = {
              m: parseFloat(seg.walking.distance || 0),
              min: parseFloat(seg.walking.duration || 0) / 60
            };
            if (!legs.length) walkIn = rec; else walkOut = rec;
          } else if (seg.bus && seg.bus.buslines && seg.bus.buslines.length) {
            var bl = seg.bus.buslines[0];
            legs.push({
              line: String(bl.name || '').replace(/[（(].*?[)）]/g, '') || '公交',
              from: (bl.departure_stop && bl.departure_stop.name) || '',
              to: (bl.arrival_stop && bl.arrival_stop.name) || '',
              stops: parseInt(bl.via_num || 0, 10),
              min: parseFloat(bl.duration || 0) / 60,
              direction: String(bl.direction || '').replace(/[（(].*?[)）]/g, '')
            });
            walkOut = null;
          }
        });
        out.transit = {
          cost: parseFloat(t.cost || 0),
          durationMin: parseFloat(t.duration || 0) / 60,
          distanceM: parseFloat(t.distance || 0),
          legs: legs, walkIn: walkIn, walkOut: walkOut
        };
      }
      return out;
    });
  }

  function applyAmap(result, ext) {
    if (!ext) return;
    result.options.forEach(function (o) {
      if (o.mode === 'taxi' && ext.taxi) {
        o.distanceM = ext.taxi.distanceM;
        o.durationMin = ext.taxi.durationMin;
        if (ext.taxi.cost) o.cost = ext.taxi.cost;
        o.amap = true;
      }
      if (o.mode === 'walk' && ext.walk) {
        o.distanceM = ext.walk.distanceM;
        o.durationMin = ext.walk.durationMin;
        o.amap = true;
      }
      if (o.mode === 'bike' && ext.bike) {
        o.distanceM = ext.bike.distanceM;
        o.durationMin = ext.bike.durationMin;
        o.amap = true;
        o.note = '骑行路线来自高德';
      }
      if (o.mode === 'metro' && ext.transit) {
        var tr = ext.transit;
        o.amapTransit = tr;
        // 用高德真实公交方案替换估算：线路名、上下车站、站数、票价、时间
        if (tr.legs && tr.legs.length) {
          o.cost = tr.cost;
          o.durationMin = tr.durationMin;
          if (tr.distanceM) o.distanceM = tr.distanceM;
          o.estimated = false;
          o.access = {
            walkM: tr.walkIn ? tr.walkIn.m : 0,
            minutes: tr.walkIn ? tr.walkIn.min : 0,
            station: tr.legs[0].from,
            exit: ''
          };
          o.legs = tr.legs;
          o.transfers = Math.max(0, tr.legs.length - 1);
          o.egress = {
            walkM: tr.walkOut ? tr.walkOut.m : 0,
            minutes: tr.walkOut ? tr.walkOut.min : 0,
            station: tr.legs[tr.legs.length - 1].to,
            exit: ''
          };
        }
      }
      if (o.mode === 'metro' && !ext.transit && ext.transitError) o.transitError = ext.transitError;
      else if (o.mode === 'metro' && ext.transitError && !(ext.transit && ext.transit.legs && ext.transit.legs.length)) o.transitError = ext.transitError;
    });
    // 重算最优标签
    var options = result.options;
    var cheapest = null, fastest = null, best = null;
    options.forEach(function (o) {
      if (!cheapest || o.cost < cheapest.cost) cheapest = o;
      if (!fastest || o.durationMin < fastest.durationMin) fastest = o;
      var score = o.durationMin + o.cost * 1.8 + (o.farWalk ? 12 : 0);
      o.score = score;
      if (!best || score < best.score) best = o;
    });
    options.forEach(function (o) {
      o.tagCheap = cheapest === o; o.tagFast = fastest === o; o.tagBest = best === o;
    });
    result.cheapest = cheapest; result.fastest = fastest; result.best = best;
    result.amapApplied = true;
  }

  /* ---------- 地铁站附近的品牌门店（九木 / 三福 / KKV） ---------- */
  var SHOP_BRANDS = [
    { label: '九木杂物社', keywords: '九木' },
    { label: '三福', keywords: '三福' },
    { label: 'KKV', keywords: 'KKV' }
  ];
  var SHOP_MAX_WALK = 1500;   // 站外步行最多 1.5 公里

  function placeAround(keywords, center, radius) {
    if (!Store.settings().amapKey) return Promise.resolve([]);
    var params = {
      location: locStr(center), keywords: keywords,
      radius: radius, offset: 10, page: 1, sortrule: 'distance'
    };
    function parse(d) {
      var pois = (d && d.pois) || [];
      return pois.map(function (p) {
        if (!p.location) return null;
        var name = String(p.name || '');
        if (!name || /暂停营业|已关闭/.test(name)) return null;
        var ll = String(p.location).split(',');
        var lat = parseFloat(ll[1]), lng = parseFloat(ll[0]);
        if (!isFinite(lat) || !isFinite(lng)) return null;
        return {
          name: name,
          address: typeof p.address === 'string' ? p.address : '',
          lat: lat, lng: lng
        };
      }).filter(Boolean);
    }
    return amapJsonp('/v3/place/around', params, 8000).then(function (d) {
      if (d && d.status === '1') return parse(d);
      // 命中频率限制时等 0.8 秒重试一次
      return new Promise(function (res) { setTimeout(res, 800); })
        .then(function () { return amapJsonp('/v3/place/around', params, 8000); })
        .then(function (d2) { return (d2 && d2.status === '1') ? parse(d2) : []; });
    }).catch(function () { return []; });
  }

  function walkRoute(from, to) {
    return amapJsonp('/v3/direction/walking', {
      origin: locStr(from), destination: locStr(to)
    }, 8000).then(function (d) {
      var path0 = d && d.route && d.route.paths && d.route.paths[0];
      if (!path0 || !path0.distance) return null;
      var steps = path0.steps || [];
      var pts = [];
      steps.forEach(function (s) {
        String(s.polyline || '').split(';').forEach(function (pair) {
          if (!pair) return;
          var xy = pair.split(',');
          var pLng = parseFloat(xy[0]), pLat = parseFloat(xy[1]);
          if (isFinite(pLat) && isFinite(pLng)) pts.push({ lat: pLat, lng: pLng });
        });
      });
      return {
        walkM: parseFloat(path0.distance),
        minutes: (parseFloat(path0.duration) || 0) / 60,
        steps: steps.map(function (s) { return s.instruction; }).filter(Boolean),
        path: pts
      };
    }).catch(function () { return null; });
  }

  /* 每个品牌都列全：站外步行 1.5 公里内的全要，按远近排序（品牌间串行，避免触发限流） */
  function nearbyBrands(center) {
    if (!center || !Store.settings().amapKey) return Promise.resolve([]);
    var out = [];
    var chain = Promise.resolve();
    SHOP_BRANDS.forEach(function (brand) {
      chain = chain.then(function () {
        return placeAround(brand.keywords, center, SHOP_MAX_WALK + 200).then(function (pois) {
          var picked = [];
          var inner = Promise.resolve();
          pois.slice(0, 4).forEach(function (poi) {
            inner = inner.then(function () {
              return walkRoute(center, poi).then(function (route) {
                if (!route || route.walkM <= 0 || route.walkM > SHOP_MAX_WALK) return;
                picked.push({
                  brand: brand.label, name: poi.name, address: poi.address,
                  lat: poi.lat, lng: poi.lng,
                  walkM: route.walkM, minutes: route.minutes, path: route.path
                });
              });
            });
          });
          return inner.then(function () { out = out.concat(picked); });
        });
      });
    });
    return chain.then(function () {
      return out.sort(function (a, b) { return a.walkM - b.walkM; });
    });
  }

  /* ---------- 地理编码 ---------- */
  function geocodeAmap(address, cityName) {
    return amapJsonp('/v3/geocode/geo', { address: address, city: cityName || '' }, 8000).then(function (d) {
      if (d && d.geocodes && d.geocodes[0] && d.geocodes[0].location) {
        var ll = d.geocodes[0].location.split(',');
        return { lat: parseFloat(ll[1]), lng: parseFloat(ll[0]), source: 'amap' };
      }
      return null;
    });
  }

  function geocodeOsm(address, cityName) {
    var q = encodeURIComponent((cityName || '') + address);
    var url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=zh-CN&q=' + q;
    return fetch(url, { headers: { 'Accept': 'application/json' } }).then(function (r) { return r.json(); }).then(function (list) {
      if (list && list[0]) return { lat: parseFloat(list[0].lat), lng: parseFloat(list[0].lon), source: 'osm' };
      return null;
    });
  }

  function geocode(address, cityName) {
    if (Store.settings().amapKey) {
      return geocodeAmap(address, cityName).catch(function () {
        return geocodeOsm(address, cityName).catch(function () { return null; });
      });
    }
    return geocodeOsm(address, cityName).catch(function () { return null; });
  }

  /* 高德天气：城市 → { weather: '晴', temp: '12' } */
  var weatherCache = {};

  function weather(cityName) {
    var city = String(cityName || '').replace(/市$/, '');
    if (!city || !Store.settings().amapKey) return Promise.resolve(null);
    var today = new Date().toISOString().slice(0, 10);
    var hit = weatherCache[city];
    if (hit && hit.day === today) return Promise.resolve(hit.value);
    return amapJsonp('/v3/weather/weatherInfo', { city: city, extensions: 'base' }, 8000).then(function (d) {
      var live = d && d.lives && d.lives[0];
      if (!live) return null;
      var value = { weather: live.weather || '', temp: live.temperature || '' };
      weatherCache[city] = { day: today, value: value };
      return value;
    }).catch(function () { return null; });
  }

  /* 逆地理编码：坐标 → 可读地址（需高德 Key） */
  function reverseGeocode(lat, lng) {
    if (!Store.settings().amapKey) return Promise.resolve(null);
    return amapJsonp('/v3/geocode/regeo', { location: lng + ',' + lat, extensions: 'base' }, 8000)
      .then(function (d) {
        if (!d || !d.regeocode) return null;
        var rc = d.regeocode;
        var ac = rc.addressComponent || {};
        var parts = [];
        if (ac.township) parts.push(ac.township);
        else if (ac.district) parts.push(ac.district);
        if (ac.street) parts.push(ac.street);
        if (ac.streetNumber) parts.push(ac.streetNumber);
        var label = parts.join('');
        if (!label && rc.formatted_address) label = String(rc.formatted_address).slice(0, 28);
        return label || null;
      })
      .catch(function () { return null; });
  }

  /* 高德 POI 搜索：优先找地铁站 / 商场门店（可带中心点按距离优先） */
  function poiSearch(name, cityName, types, near) {
    if (!Store.settings().amapKey) return Promise.resolve(null);
    var params = {
      keywords: name, city: cityName || '', types: types || '',
      offset: 1, page: 1
    };
    if (near && near.lat && near.lng) {
      params.location = near.lng + ',' + near.lat;
      params.radius = 5000;
      params.sortrule = 'distance';
    }
    return amapJsonp('/v3/place/text', params, 8000).then(function (d) {
      if (d && d.pois && d.pois[0] && d.pois[0].location) {
        var ll = d.pois[0].location.split(',');
        return {
          lat: parseFloat(ll[1]), lng: parseFloat(ll[0]),
          name: d.pois[0].name, type: d.pois[0].type || '',
          address: d.pois[0].address || '',
          city: d.pois[0].cityname || ''
        };
      }
      return null;
    }).catch(function () { return null; });
  }

  function findStation(name, cityName) {
    var n = String(name || '').replace(/地铁站$/, '').replace(/站$/, '');
    // 先用站名 + 地铁站类型找（能匹配「公正路(地铁站)」这类命名），再退化
    return poiSearch(n, cityName || '', '150500|150700').then(function (hit) {
      if (hit) return hit;
      return poiSearch(n + '地铁站', cityName || '', '150500|150700');
    }).then(function (hit) {
      if (hit) return hit;
      return poiSearch(n, '', '150500|150700');
    }).then(function (hit) {
      if (hit) return hit;
      return poiSearch(n + '地铁站', '', '150500|150700');
    }).then(function (hit) {
      if (hit) return hit;
      // 最后按关键字搜（不限类型），只接受名字里确实带“地铁/站”的结果
      return poiSearch(n, cityName || '', '').then(function (r) {
        return (r && /地铁|站/.test(r.name || '')) ? r : null;
      });
    });
  }

  function findPoi(name, cityName, near) {
    return poiSearch(name, cityName, '', near);
  }

  /* ---------- 一键扫描城市：地铁站 + 九木 / 三福 / KKV ---------- */
  var SCAN_BRANDS = [
    { label: '九木杂物社', kw: '九木杂物社', test: /九木|杂物社/, no: /二手|回收/ },
    {
      label: '三福', kw: '三福', test: /三福|SANFU/i,
      no: /名车|汽车|副食|批发|超市|宾馆|酒店|饭店|餐饮|小吃|药|五金|建材|装饰|物流|劳务|中介|汽配/
    },
    { label: 'KKV', kw: 'KKV', test: /KKV/i, no: /快闪/ }
  ];
  var SCAN_STORE_RADIUS = 1500;   // 门店离地铁站最多 1.5 公里，超过就不算关键地点

  function sleep(ms) {
    return new Promise(function (r) { setTimeout(r, ms); });
  }

  // 逐页拉 place/text，直到某页不满 25 条或接口报错
  function pagedPois(params, maxPages, onPage) {
    var all = [];
    function next(page) {
      if (page > maxPages) return Promise.resolve(all);
      var p = Object.assign({}, params, { offset: 25, page: page, extensions: 'base' });
      return amapJsonp('/v3/place/text', p, 9000).then(function (d) {
        if (!d || d.status !== '1') return all;
        var pois = d.pois || [];
        pois.forEach(function (poi) {
          if (!poi || !poi.location) return;
          var ll = String(poi.location).split(',');
          var lng = parseFloat(ll[0]), lat = parseFloat(ll[1]);
          if (!isFinite(lat) || !isFinite(lng)) return;
          all.push({
            name: String(poi.name || ''),
            address: typeof poi.address === 'string' ? poi.address : '',
            lat: lat, lng: lng
          });
        });
        if (onPage) onPage(page, all.length);
        if (pois.length < 25) return all;
        return sleep(240).then(function () { return next(page + 1); });
      }).catch(function () { return all; });
    }
    return next(1);
  }

  function cleanStationName(n) {
    return String(n || '')
      .replace(/[（(].*?[)）]/g, '')
      .replace(/地铁站$/, '')
      .trim();
  }

  // 城市名 → { name, adcode, center }
  function cityInfo(cityName) {
    var addr = String(cityName || '').replace(/市$/, '');
    return amapJsonp('/v3/geocode/geo', { address: addr }, 9000).then(function (d) {
      var g = d && d.geocodes && d.geocodes[0];
      if (!g || !g.location) return null;
      var ll = String(g.location).split(',');
      var name = String(g.city || addr).replace(/市$/, '') || addr;
      if (!name) return null;
      return {
        name: name,
        adcode: g.adcode ? String(g.adcode) : '',
        center: { lat: parseFloat(ll[1]), lng: parseFloat(ll[0]) }
      };
    }).catch(function () { return null; });
  }

  // 坐标 → 所在城市（用户没输入城市时用当前位置）
  function cityFromPoint(pt) {
    return amapJsonp('/v3/geocode/regeo', { location: locStr(pt), extensions: 'base' }, 9000).then(function (d) {
      var rc = d && d.regeocode;
      var ac = rc && rc.addressComponent;
      if (!ac) return null;
      var name = String(ac.city || ac.province || '').replace(/市$/, '');
      if (!name) return null;
      return { name: name, adcode: ac.adcode ? String(ac.adcode) : '', center: pt };
    }).catch(function () { return null; });
  }

  function buildScannedCity(meta, stationsRaw, stores) {
    var byName = {}, list = [];
    stationsRaw.forEach(function (s) {
      var n = cleanStationName(s.name);
      if (!n || /在建|规划中|施工/.test(n)) return;
      if (byName[n]) return;
      byName[n] = { name: n, lat: s.lat, lng: s.lng, address: s.address, brands: [], minD: Infinity };
      list.push(byName[n]);
    });

    stores.forEach(function (s) {
      var best = null, bestD = Infinity;
      list.forEach(function (st) {
        var d = Geo.distance(s, st);
        if (d < bestD) { bestD = d; best = st; }
      });
      if (!best || bestD > SCAN_STORE_RADIUS) return;   // 1.5 公里内没店的站不设关键地点
      var walkM = Math.round(bestD * 1.25);
      best.brands.push({
        brand: s.brand, name: s.name, address: s.address,
        lat: s.lat, lng: s.lng,
        walkM: walkM,
        minutes: Math.max(1, Math.round(walkM / 1000 / 4.5 * 60)),
        path: null
      });
      if (bestD < best.minD) best.minD = bestD;
    });

    var keys = list.filter(function (st) { return st.brands.length; });
    keys.sort(function (a, b) {
      if (b.brands.length !== a.brands.length) return b.brands.length - a.brands.length;
      return a.minD - b.minD;
    });

    var places = keys.map(function (st, i) {
      st.brands.sort(function (a, b) { return a.walkM - b.walkM; });
      return {
        id: 'am-' + (meta.adcode || 'x') + '-' + (i + 1),
        name: st.name,
        category: '地铁站',
        lat: st.lat,
        lng: st.lng,
        address: st.address || '',
        intro: '',
        malls: [],
        metro: { line: '', station: st.name, exit: '', walkM: 0 },
        brands: st.brands
      };
    });

    return {
      id: 'am-' + (meta.adcode || 'x'),
      name: meta.name + '妙手地图',
      city: /市$/.test(meta.name) ? meta.name : meta.name + '市',
      center: meta.center,
      places: places,
      metro: { lines: [] },
      walk: { speedKmh: 4.5, detour: 1.3 },
      source: 'scan',
      updatedAt: new Date().toISOString().slice(0, 10)
    };
  }

  function buildStoreCity(meta, stores, origin) {
    var list = stores.slice();
    list.sort(function (a, b) {
      var da = origin ? Geo.distance(origin, a) : 0;
      var db = origin ? Geo.distance(origin, b) : 0;
      if (da !== db) return da - db;
      return String(a.name).localeCompare(String(b.name));
    });
    var places = list.map(function (s, i) {
      return {
        id: 'ams-' + (meta.adcode || 'x') + '-' + (i + 1),
        name: s.name,
        category: s.brand,
        lat: s.lat,
        lng: s.lng,
        address: s.address || '',
        intro: '',
        malls: [],
        metro: null,
        noBrandScan: true
      };
    });
    return {
      id: 'am-' + (meta.adcode || 'x') + '-s',
      name: meta.name + '妙手地图',
      city: /市$/.test(meta.name) ? meta.name : meta.name + '市',
      center: meta.center,
      places: places,
      metro: { lines: [] },
      walk: { speedKmh: 4.5, detour: 1.3 },
      source: 'scan',
      storesOnly: true,
      updatedAt: new Date().toISOString().slice(0, 10)
    };
  }

  /* 扫一座城：地铁站全量 + 三个品牌全量，然后本地就近匹配
   * onProgress({stage:'city'|'stations'|'stores'|'match', ...}) */
  function scanCity(cityName, origin, onProgress) {
    if (!Store.settings().amapKey) return Promise.reject(new Error('缺少高德 Key'));
    var name = String(cityName || '').trim();
    var report = function (obj) { if (onProgress) onProgress(obj); };

    var metaP;
    if (name) metaP = cityInfo(name);
    else if (origin && origin.lat) metaP = cityFromPoint(origin);
    else return Promise.reject(new Error('请先定位或输入城市名'));

    return metaP.then(function (meta) {
      if (!meta) throw new Error('没找到这个城市');
      report({ stage: 'city', city: meta.name });
      var cityParam = meta.adcode || meta.name;

      return pagedPois({ city: cityParam, keywords: '地铁站', types: '150500', citylimit: 'true' }, 16,
        function (page, count) { report({ stage: 'stations', city: meta.name, count: count }); })
        .then(function (stations) {
          var stores = [];
          var chain = Promise.resolve();
          SCAN_BRANDS.forEach(function (b) {
            chain = chain.then(function () {
              report({ stage: 'stores', city: meta.name, brand: b.label, found: stores.length });
              return sleep(260).then(function () {
                return pagedPois({ city: cityParam, keywords: b.kw, citylimit: 'true' }, 4);
              }).then(function (pois) {
                pois.forEach(function (p) {
                  if (!b.test.test(p.name)) return;
                  if (b.no && b.no.test(p.name)) return;
                  if (/暂停营业|已关闭|装修中/.test(p.name)) return;
                  stores.push({ brand: b.label, name: p.name, address: p.address, lat: p.lat, lng: p.lng });
                });
                report({ stage: 'stores', city: meta.name, brand: b.label, found: stores.length });
              });
            });
          });
          return chain.then(function () {
            report({ stage: 'match', city: meta.name, stations: stations.length, stores: stores.length });
            var built = buildScannedCity(meta, stations, stores);
            // 没有地铁（或站点附近都没店）的城市：直接把全部门店作为可选地点
            if (!built.places.length && stores.length) {
              built = buildStoreCity(meta, stores, origin);
            }
            return built;
          });
        });
    });
  }

  global.Router = {
    routeAll: routeAll,
    planMetro: planMetro,
    planTaxi: planTaxi,
    planWalk: planWalk,
    buildStations: buildStations,
    enhanceWithAmap: enhanceWithAmap,
    applyAmap: applyAmap,
    nearbyBrands: nearbyBrands,
    geocode: geocode,
    reverseGeocode: reverseGeocode,
    weather: weather,
    findStation: findStation,
    findPoi: findPoi,
    scanCity: scanCity,
    fareByKm: fareByKm
  };
})(window);
