/* 出去丸 · 界面与交互 */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var E = Fmt.escape;

  var state = {
    view: 'near',
    origin: null,          // {lat,lng,label}
    selectedId: null,
    route: null,
    routeCostMs: 0,
    fb: null,              // 当前地点的评价草稿
    bfb: null,             // 当前门店的评价草稿
    bSheet: null,          // 门店面板打开时的 { place, item }
    amapToken: 0,
    weather: null,         // {weather, temp}
    dirType: 'bus',        // 路线页当前出行方式
    update: null,          // 更新弹窗里的 { version, patchUrl }
    showAllPlaces: false   // 门店型城市是否展开全部
  };

  var nearMap = null;
  var routeMap = null;

  var MODE = {
    metro: { name: '地铁', cls: 'metro', ch: '铁' },
    taxi: { name: '打车', cls: 'taxi', ch: '车' },
    walk: { name: '步行', cls: 'walk', ch: '步' },
    bike: { name: '骑行', cls: 'bike', ch: '骑' }
  };

  /* ---------------- 基础 ---------------- */

  function toast(msg, ms) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('is-show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('is-show'); }, ms || 2200);
  }

  function go(view) {
    state.view = view;
    $$('.view').forEach(function (v) {
      var on = v.id === 'view-' + view;
      v.classList.toggle('is-active', on);
      v.hidden = !on;
    });
    $$('.tabbar button').forEach(function (b) { b.classList.toggle('is-active', b.dataset.view === view); });
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    if (view === 'near') {
      ensureNearMap();
      if (nearMap) {
        nearMap.render(nearMapData());
        nearMap.resize();
      }
    }
    if (view === 'route' && routeMap) {
      routeMap.resize();
    }
  }

  function ensureNearMap() {
    var el = $('#map');
    if (!el) return;
    if (!nearMap) {
      nearMap = createMapView(el);
      nearMap.onSelect = function (id) { openPlace(id); };
    }
  }

  function ensureRouteMap() {
    var el = $('#routeMap');
    if (!el) return;
    if (!routeMap) routeMap = createMapView(el);
  }

  /* ---------------- 首页 ---------------- */

  function nearbyList() {
    var city = Store.active();
    if (!state.origin) return [];
    var detour = (city.walk && city.walk.detour) || 1.3;
    var speed = (city.walk && city.walk.speedKmh) || 4.5;
    return city.places
      .filter(function (p) { return p.lat && p.lng; })
      .map(function (p) {
        var d = Geo.distance(state.origin, p);
        var fb = Store.feedback(city.id, p.id);
        var ownStars = fb && fb.stars ? fb.stars : 0;
        var brandStars = Store.bestBrandStars(city.id, p.id);
        var stars = Math.max(ownStars, brandStars);
        return {
          place: p, walkM: d * detour,
          minutes: d * detour / 1000 / speed * 60,
          raw: d, stars: stars,
          score: stars || 3,          // 未评分按中性 3 星参与排序
          fb: fb
        };
      })
      .sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;   // 评分高的在前
        return a.walkM - b.walkM;
      });
  }

  function nearMapData() {
    var list = nearbyList();
    return {
      origin: state.origin,
      places: list.map(function (x) { return x.place; }),
      selectedId: state.selectedId,
      fit: true
    };
  }

  function cityLabel() {
    var c = Store.active();
    var w = state.weather;
    $('#cityLabel').textContent = (c.city || c.name) +
      (w && w.weather ? ' · ' + w.weather + ' · ' + w.temp + '℃' : ' · -- · --℃');
  }

  function renderCitySwitch() {
    var db = Store.db;
    var el = $('#citySwitch');
    if (!el) return;
    if (db.cities.length <= 1) { el.innerHTML = ''; return; }
    el.innerHTML = db.cities.map(function (c) {
      var label = c.city || c.name;
      return '<button class="city-chip' + (c.id === db.activeId ? ' is-active' : '') +
        '" data-switch="' + E(c.id) + '">' + E(label) + '</button>';
    }).join('');
  }

  function renderHome() {
    cityLabel();
    renderCitySwitch();
    var city = Store.active();
    var origin = state.origin;

    $('#originMeta').textContent = '';

    // 快捷位置
    var quick = [];
    city.places.slice(0, 4).forEach(function (p) { quick.push(p.name); });
    $('#quickOrigins').innerHTML = quick.map(function (n) {
      return '<button class="chip" data-origin="' + E(n) + '">' + E(n) + '</button>';
    }).join('');

    var list = nearbyList();
    var all = !!state.showAllPlaces && !!city.storesOnly;
    var shown = all ? list : list.slice(0, 4);   // 默认只列最近的 4 个

    if (!origin) {
      $('#placeList').innerHTML = '<div class="empty">设置位置后，这里会按距离列出' +
        (city.storesOnly ? '附近的九木 / 三福 / KKV' : '关键地点') + '</div>';
      $('#nearMeta').textContent = '未设置位置';
    } else if (!list.length) {
      $('#placeList').innerHTML = '<div class="empty">这个数据集里的地点还没有坐标，去「地图」页解锁城市</div>';
      $('#nearMeta').textContent = '0 个地点';
    } else {
      if (city.storesOnly) {
        $('#nearMeta').innerHTML = '<button class="mini-btn" data-showall="1">' +
          (all ? '只看最近 4 家' : '全部 ' + list.length + ' 家') + '</button>';
      } else {
        $('#nearMeta').textContent = '';
      }
      $('#placeList').innerHTML = shown.map(function (x, i) {
        return placeCardHtml(x, i);
      }).join('');
    }

    if (state.view === 'near') {
      ensureNearMap();
      if (nearMap) nearMap.render(nearMapData());
    }
    queueBrands(shown);
  }

  function placeCardHtml(item, index) {
    var p = item.place;
    // 只显示九木 / 三福 / KKV，查到再露出面板
    var mallHtml = '<div class="mall-panel" data-brandpanel="' + E(p.id) + '" hidden></div>';

    var metroHtml = p.metro && (p.metro.line || p.metro.station)
      ? '<p class="metro-hint">' + E([p.metro.line,
          p.metro.station && p.metro.station + (/站$/.test(p.metro.station) ? '' : '站'),
          p.metro.exit].filter(Boolean).join(' · ')) +
      (p.metro.walkM ? ' · 步行 ' + p.metro.walkM + ' 米' : '') + '</p>'
      : '';

    return '' +
      '<article class="place-card" data-place="' + E(p.id) + '">' +
        '<div class="rank">' + (index + 1) + '</div>' +
        '<div class="place-main">' +
          '<h3>' + E(p.name) + (p.category ? '<span class="tag">' + E(p.category) + '</span>' : '') +
            (item.stars ? '<span class="my-stars" title="我的评分">' + starGlyphs(item.stars) + '</span>' : '') +
          '</h3>' +
          mallHtml +
          '<div class="place-foot">' +
            '<p class="place-meta">距我 <b>' + Fmt.dist(item.walkM) + '</b> · 步行约 <b>' + Fmt.dur(item.minutes) + '</b></p>' +
            '<button class="go-btn" data-go="' + E(p.id) + '">路线</button>' +
          '</div>' +
          metroHtml +
        '</div>' +
      '</article>';
  }

  /* ---------------- 地点评价 ---------------- */

  function starGlyphs(n) {
    var s = '';
    for (var i = 1; i <= 5; i++) s += (i <= n ? '★' : '☆');
    return s;
  }

  function renderFeedback(place) {
    var host = $('#fbHost');
    if (!host) return;
    var cityId = Store.active().id;
    var fb = Store.feedback(cityId, place.id) || { spirit: null, card: null, human: null, stars: 0 };
    state.fb = {
      spirit: fb.spirit || null,
      card: fb.card || null,
      human: fb.human || null,
      stars: fb.stars || 0
    };

    var qs = [
      { key: 'spirit', label: '这里是否有阴阳师？' },
      { key: 'card', label: '这里是否有其他您想要的卡？' },
      { key: 'human', label: '这里是否有人干预？' }
    ];

    host.innerHTML = '<div class="card feedback-card">' +
      '<h2>留下你的判断</h2>' +
      '<p class="muted small">会按你的打分调整这里的排序</p>' +
      qs.map(function (q) {
        return '<div class="fb-row"><span class="fb-q">' + q.label + '</span><div class="seg">' +
          '<button class="seg-btn' + (state.fb[q.key] === 'yes' ? ' is-on' : '') +
            '" data-fb="' + q.key + '" data-val="yes">是</button>' +
          '<button class="seg-btn' + (state.fb[q.key] === 'no' ? ' is-on' : '') +
            '" data-fb="' + q.key + '" data-val="no">不是</button>' +
          '</div></div>';
      }).join('') +
      '<div class="fb-row"><span class="fb-q">您给这里打分为：</span><div class="star-input">' +
        [1, 2, 3, 4, 5].map(function (i) {
          return '<button class="star-btn' + (i <= state.fb.stars ? ' is-on' : '') +
            '" data-star="' + i + '" aria-label="' + i + ' 星">★</button>';
        }).join('') +
      '</div></div>' +
      '<div class="fb-actions"><button class="primary-btn" data-fb-save>保存评价</button>' +
      '<button class="mini-btn" data-fb-clear>清除</button></div>' +
      '<p class="fb-saved">' +
        (fb.at ? '已保存 · ' + new Date(fb.at).toLocaleString('zh-CN', { hour12: false }) : '还没有评价') +
      '</p>' +
      '</div>';
  }

  /* 门店评价：九木 / 三福 / KKV 单独打分，打过高分的站会自动排到首页前面 */
  function renderBrandFeedback(place, item) {
    var host = $('#brandFbHost');
    if (!host) return;
    var cityId = Store.active().id;
    var mk = brandMallKey(item);
    var fb = Store.brandFeedback(cityId, place.id, mk) ||
      { spirit: null, card: null, human: null, stars: 0 };
    state.bfb = {
      spirit: fb.spirit || null,
      card: fb.card || null,
      human: fb.human || null,
      stars: fb.stars || 0
    };
    state.bSheet = { place: place, item: item };

    var qs = [
      { key: 'spirit', label: '这里有阴阳师吗？' },
      { key: 'card', label: '这里有其他你想要的卡吗？' },
      { key: 'human', label: '这里有人干预吗？' }
    ];

    host.innerHTML = '<h2>给这家店打分</h2>' +
      '<p class="muted small">记在「' + E(item.name) + '」上，分数高的站会排到首页前面</p>' +
      qs.map(function (q) {
        return '<div class="fb-row"><span class="fb-q">' + q.label + '</span><div class="seg">' +
          '<button class="seg-btn' + (state.bfb[q.key] === 'yes' ? ' is-on' : '') +
            '" data-bfb="' + q.key + '" data-val="yes">是</button>' +
          '<button class="seg-btn' + (state.bfb[q.key] === 'no' ? ' is-on' : '') +
            '" data-bfb="' + q.key + '" data-val="no">不是</button>' +
          '</div></div>';
      }).join('') +
      '<div class="fb-row"><span class="fb-q">你给这家店打几分：</span><div class="star-input">' +
        [1, 2, 3, 4, 5].map(function (i) {
          return '<button class="star-btn' + (i <= state.bfb.stars ? ' is-on' : '') +
            '" data-bstar="' + i + '" aria-label="' + i + ' 星">★</button>';
        }).join('') +
      '</div></div>' +
      '<div class="fb-actions"><button class="primary-btn" data-bfb-save>保存评价</button>' +
      '<button class="mini-btn" data-bfb-clear>清除</button></div>' +
      '<p class="fb-saved">' +
        (fb.at ? '已保存 · ' + new Date(fb.at).toLocaleString('zh-CN', { hour12: false }) : '还没有评价') +
      '</p>';
  }

  /* ---------------- 位置解析 ---------------- */

  function setOrigin(pt, label) {
    var text = typeof label === 'string' ? label : (label && typeof label.name === 'string' ? label.name : '');
    if (!text || text.indexOf('[object Object]') >= 0) text = '已选位置';
    state.origin = { lat: pt.lat, lng: pt.lng, label: text };
    try { localStorage.setItem('chuquwan.origin', JSON.stringify(state.origin)); } catch (e) { /* ignore */ }
    state.selectedId = null;
    renderHome();
  }

  function parseLatLng(text) {
    var m = text.match(/(\d{2}\.\d{3,8})\s*[,，\s]\s*(\d{2,3}\.\d{3,8})/);
    if (!m) return null;
    var lat = parseFloat(m[1]), lng = parseFloat(m[2]);
    return Geo.normalize(lat, lng);
  }

  function findByName(text) {
    var city = Store.active();
    var t = text.trim();
    if (!t) return null;
    var best = null;
    city.places.forEach(function (p) {
      if (!p.lat || !p.lng) return;
      if (p.name === t) best = { pt: p, name: p.name, weight: 0 };
      else if (!best && (p.name.indexOf(t) >= 0 || t.indexOf(p.name) >= 0)) {
        best = { pt: p, name: p.name, weight: 1 };
      }
    });
    if (best) return best;
    try {
      var stations = Router.buildStations(city);
      var names = Object.keys(stations);
      for (var i = 0; i < names.length; i++) {
        var n = names[i];
        if (n === t) return { pt: stations[n], name: n + '站', weight: 0 };
      }
      for (var j = 0; j < names.length; j++) {
        var s = names[j];
        if (s.indexOf(t) >= 0 || t.indexOf(s) >= 0) return { pt: stations[s], name: s + '站', weight: 1 };
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  function applyOrigin() {
    var input = $('#originInput');
    var text = (input.value || '').trim();
    if (!text) { toast('先输入你在哪'); return; }

    var ll = parseLatLng(text);
    if (ll) { setOrigin(ll, '坐标 ' + text); toast('已设置位置'); return; }

    var hit = findByName(text);
    if (hit) { setOrigin(hit.pt, hit.name); toast('已定位到 ' + hit.name); return; }

    $('#originMeta').textContent = '正在联网定位「' + text + '」…';
    var cityName = Store.active().city;
    var stationLike = text.length <= 6 && !/[路街号区县市]/.test(text);
    var stationPromise = stationLike ? Router.findStation(text, cityName) : Promise.resolve(null);
    stationPromise.then(function (st) {
      if (st) {
        setOrigin({ lat: st.lat, lng: st.lng }, st.name || text);
        toast('已定位到 ' + (st.name || text));
        return;
      }
      return Router.geocode(text, cityName).then(function (loc) {
        if (loc) {
          setOrigin(loc, text);
          toast('已定位到 ' + text);
        } else {
          $('#originMeta').textContent = '没找到这个位置，换个说法，或在设置里填高德 Key 提高定位准确度';
          toast('定位失败');
        }
      });
    });
  }

  var geoBusy = false;

  function locate(opts) {
    opts = opts || {};
    var silent = !!opts.silent;
    if (!navigator.geolocation) {
      if (!silent) toast('此设备不支持定位');
      return;
    }
    if (geoBusy) return;
    geoBusy = true;
    if (!silent || !state.origin) $('#originMeta').textContent = '正在自动定位…';

    var fallbackTimer = setTimeout(function () {
      if (!geoBusy) return;
      geoBusy = false;
      if (!state.origin) {
        $('#originMeta').textContent = '没能自动定位：请允许定位权限，或手动输入位置';
      }
    }, 10000);

    navigator.geolocation.getCurrentPosition(function (pos) {
      clearTimeout(fallbackTimer);
      geoBusy = false;
      var city = Store.active();
      var pt = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      var far = city.center ? Geo.distance(pt, city.center) : 0;
      if (far > 120000) {
        $('#originMeta').textContent = '定位结果离「' + city.name + '」约 ' + Math.round(far / 1000) +
          ' 公里，已忽略。请手动输入，或在「地图」页解锁城市。';
        if (!silent) toast('定位不在当前城市，请手动输入');
        return;
      }
      setOrigin(pt, '我的位置（GPS）');
      if (!silent) toast('定位成功');

      // 有高德 Key 时把坐标换成可读地址
      Router.reverseGeocode(pt).then(function (label) {
        if (label) setOrigin(pt, label);
      });
    }, function () {
      clearTimeout(fallbackTimer);
      geoBusy = false;
      if (!silent || !state.origin) {
        $('#originMeta').textContent = '自动定位没成功：请允许定位权限，或手动输入位置';
      }
      if (!silent) toast('定位失败');
    }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 });
  }

  function useGps() {
    locate({});
  }

  /* ---------------- 关键地点附近的九木 / 三福 / KKV ---------------- */

  var brandCache = {};
  var brandQueue = [];
  var brandRunning = false;
  var walkView = null;

  function brandKey(p) { return p.lat.toFixed(4) + ',' + p.lng.toFixed(4); }

  // 一家具体店铺的标识：品牌 + 店名
  function brandMallKey(item) {
    return (item.brand || '') + '|' + (item.name || '');
  }

  function brandRow(place, i, item) {
    var fb = Store.brandFeedback(Store.active().id, place.id, brandMallKey(item));
    var stars = fb && fb.stars ? fb.stars : 0;
    return '<button class="brand-item" data-brandplace="' + E(place.id) + '" data-brandidx="' + i + '">' +
      '<span class="brand-body">' +
        '<strong>' + E(item.brand) +
          (stars ? '<span class="brand-stars">' + starGlyphs(stars) + '</span>' : '') +
        '</strong>' +
        '<span class="brand-sub">' + E(item.name) + (item.address ? ' · ' + E(item.address) : '') + '</span>' +
      '</span>' +
      '<span class="brand-walk">' + Fmt.dist(item.walkM) + ' · ' + Math.max(1, Math.round(item.minutes)) + ' 分钟 ›</span>' +
    '</button>';
  }

  function fillBrandPanel(place, rec) {
    var panel = document.querySelector('[data-brandpanel="' + place.id + '"]');
    if (!panel) return;
    if (!rec) {
      panel.hidden = false;
      panel.innerHTML = '<button class="mini-btn" data-brandload="' + E(place.id) + '">查这站的九木 / 三福 / KKV</button>';
      return;
    }
    if (rec.state === 'loading') {
      panel.hidden = false;
      panel.innerHTML = '<span class="muted small">正在查这站的九木 / 三福 / KKV…</span>';
      return;
    }
    if (!rec.items.length) {
      panel.hidden = false;
      panel.innerHTML = '<span class="muted small">这站 1.5 公里内没查到九木 / 三福 / KKV</span> ' +
        '<button class="mini-btn" data-brandload="' + E(place.id) + '">重试</button>';
      return;
    }
    panel.hidden = false;
    panel.innerHTML = '<span class="mall-label">附近的店</span>' +
      '<div class="brand-list">' +
        rec.items.map(function (item, i) { return brandRow(place, i, item); }).join('') +
      '</div>';
  }

  function runBrandQueue() {
    if (brandRunning || !brandQueue.length) return;
    brandRunning = true;
    var place = brandQueue.shift();
    var key = brandKey(place);
    brandCache[key] = { state: 'loading', items: [] };
    fillBrandPanel(place, brandCache[key]);
    Router.nearbyBrands(place).then(function (items) {
      brandCache[key] = { state: 'done', items: items || [] };
      fillBrandPanel(place, brandCache[key]);
    }).catch(function () {
      brandCache[key] = { state: 'done', items: [] };
      fillBrandPanel(place, brandCache[key]);
    }).then(function () {
      brandRunning = false;
      setTimeout(runBrandQueue, 300);
    });
  }

  // 扫描出来的城市自带门店数据，直接用，不用再一个个查高德
  function presetBrandRec(place) {
    if (!place || !place.brands) return null;
    var key = brandKey(place);
    var rec = brandCache[key];
    if (!rec || rec.items !== place.brands) {
      rec = { state: 'done', items: place.brands };
      brandCache[key] = rec;
    }
    return rec;
  }

  function loadPlaceBrands(place) {
    if (!place) return;
    var preset = presetBrandRec(place);
    if (preset) { fillBrandPanel(place, preset); return; }
    var rec = brandCache[brandKey(place)];
    if (rec && (rec.state === 'loading' || rec.items.length)) {
      fillBrandPanel(place, rec);
      return;
    }
    brandQueue.push(place);
    runBrandQueue();
  }

  function queueBrands(list) {
    list.forEach(function (x, i) {
      var p = x.place;
      if (!p || !p.lat || !p.lng) return;
      var preset = presetBrandRec(p);
      if (preset) { fillBrandPanel(p, preset); return; }
      if (p.noBrandScan) { fillBrandPanel(p, null); return; }
      var rec = brandCache[brandKey(p)];
      if (rec) { fillBrandPanel(p, rec); return; }
      fillBrandPanel(p, null);
      if (i < 4) brandQueue.push(p);
    });
    runBrandQueue();
  }

  function showWalkMap(place, item) {
    var el = $('#walkMap');
    if (!el) return;
    if (walkView) {
      try { walkView.map.remove(); } catch (e) { /* ignore */ }
      walkView = null;
    }
    var path = (item.path && item.path.length > 1)
      ? item.path
      : [{ lat: place.lat, lng: place.lng }, { lat: item.lat, lng: item.lng }];

    walkView = createMapView(el);
    walkView.render({
      places: [
        { id: 'from', name: place.name, lat: place.lat, lng: place.lng },
        { id: 'to', name: item.name, lat: item.lat, lng: item.lng }
      ],
      labels: ['站', '店'],
      route: { path: path, mode: 'walk' },
      fit: true
    });
    walkView.resize();
  }

  function openWalkSheet(place, item) {
    var mask = $('#mallSheet'), body = $('#mallSheetBody');
    if (!mask || !body) return;
    var navUrl = 'https://uri.amap.com/navigation?from=' + place.lng + ',' + place.lat + ',' + encodeURIComponent(place.name) +
      '&to=' + item.lng + ',' + item.lat + ',' + encodeURIComponent(item.brand) +
      '&mode=walk&coordinate=gaode&callnative=1&src=chuquwan';
    body.innerHTML = '' +
      '<div class="sheet-head">' +
        '<div><h2>' + E(item.brand) + '</h2>' +
        '<p class="sheet-sub">' + E(item.name) + (item.address ? ' · ' + E(item.address) : '') + '</p></div>' +
        '<button class="sheet-close" data-close-mall aria-label="关闭">×</button>' +
      '</div>' +
      '<div class="walk-map" id="walkMap"></div>' +
      '<div class="walk-box">' +
        '<div><div class="walk-num">' + Math.round(item.walkM) + '<small>米</small></div><div class="walk-lab">从「' + E(place.name) + '」步行</div></div>' +
        '<div><div class="walk-num">' + Math.max(1, Math.round(item.minutes)) + '<small>分钟</small></div><div class="walk-lab">预计用时</div></div>' +
      '</div>' +
      '<a class="primary-btn nav-btn" href="' + navUrl + '" target="_blank" rel="noopener">三军听令，随我出征</a>' +
      '<div class="feedback-card sheet-fb" id="brandFbHost"></div>';

    mask.hidden = false;
    document.body.style.overflow = 'hidden';
    showWalkMap(place, item);
    renderBrandFeedback(place, item);
  }

  /* ---------------- 路线 ---------------- */

  function openPlace(id) {
    var city = Store.active();
    var place = city.places.filter(function (p) { return p.id === id; })[0];
    if (!place) return;
    if (!state.origin) {
      toast('先告诉我你在哪');
      go('near');
      $('#originInput').focus();
      return;
    }
    if (!place.lat || !place.lng) {
      toast('这个地点缺少坐标，先去「地图」页解锁城市');
      return;
    }
    state.selectedId = id;
    var t0 = performance.now();
    var result = Router.routeAll(city, state.origin, place);
    state.routeCostMs = performance.now() - t0;
    state.route = result;
    renderRoute();
    go('route');

    // 可选：高德实时校验（最多 8 秒，不阻塞本地结果）
    if (Store.settings().amapKey && Store.settings().useAmap) {
      var token = ++state.amapToken;
      Router.enhanceWithAmap(city, state.origin, place).then(function (ext) {
        if (token !== state.amapToken || !state.route) return;
        if (ext) {
          Router.applyAmap(state.route, ext);
          renderRoute();
          toast('已用高德校准实时路线');
        }
      }).catch(function () { /* 静默失败 */ });
    }
  }

  function lineChip(leg) {
    return '<span class="line-chip" style="background:' + E(leg.color || '#3b7bd8') + '">' + E(leg.line) + '</span>';
  }

  function metroSteps(o, place) {
    var steps = [];
    steps.push('步行 <b>' + Fmt.dist(o.access.walkM) + '</b> · 约 ' + Math.round(o.access.minutes) + ' 分钟 → ' +
      E(o.access.station) + (o.access.exit ? ' <span class="exit">' + E(o.access.exit) + '</span> 进站' : ' 进站'));

    o.legs.forEach(function (leg, i) {
      var dir = leg.direction ? '（往 ' + E(leg.direction) + ' 方向）' : '';
      var fromTxt = i === 0 ? E(leg.from) : '';
      steps.push('乘 ' + lineChip(leg) + dir + (fromTxt ? ' · ' + fromTxt + ' 上车' : '') +
        ' · <b>' + leg.stops + ' 站</b> → ' + E(leg.to) + '站');
      if (i < o.legs.length - 1) {
        steps.push('在 ' + E(leg.to) + '站 站内换乘 ' + lineChip(o.legs[i + 1]) + '，约 ' + 5 + ' 分钟');
      }
    });

    steps.push('从 ' + E(o.egress.station || '') + '站 ' +
      (o.egress.exit ? '<span class="exit">' + E(o.egress.exit) + '</span> 出站' : '出站') +
      ' · 步行 <b>' + Fmt.dist(o.egress.walkM) + '</b> · 约 ' + Math.round(o.egress.minutes) + ' 分钟 → ' + E(place.name));
    return steps;
  }

  function routeCardHtml(o, place) {
    var m = MODE[o.mode];
    var badges = [];
    if (o.tagBest) badges.push('<span class="badge best">综合推荐</span>');
    if (o.tagCheap) badges.push('<span class="badge cheap">最省钱</span>');
    if (o.tagFast) badges.push('<span class="badge fast">最快捷</span>');
    if (o.farWalk) badges.push('<span class="badge warn">步行较远</span>');

    var sub = '';
    if (o.mode === 'metro') {
      sub = o.legs.map(function (l) { return l.line; }).join(' → ') +
        (o.transfers ? ' · 换乘 ' + o.transfers + ' 次' : ' · 直达');
    } else if (o.mode === 'taxi') {
      sub = o.note || '按当前路况预估';
    } else if (o.mode === 'bike') {
      sub = o.note || '全程骑行';
    } else {
      sub = '全程步行';
    }

    var stepHtml = '';
    if (o.mode === 'metro') {
      if (o.access) {
        stepHtml += '<div class="rc-step">步行 ' + Fmt.dist(o.access.walkM) + ' · ' +
          Math.round(o.access.minutes) + ' 分钟 → ' + E(o.access.station) + ' 进站</div>';
      }
      (o.legs || []).forEach(function (leg) {
        var isMetro = /地铁|号线/.test(leg.line || '');
        stepHtml += '<div class="rc-step"><span class="chip-line' + (isMetro ? '' : ' bus') + '">' + E(leg.line) + '</span>' +
          (leg.direction ? '往' + E(leg.direction) + ' · ' : '') +
          '<b>' + leg.stops + ' 站</b>' + (leg.min ? ' · ' + Math.round(leg.min) + ' 分钟' : '') + '</div>';
      });
      if (o.egress) {
        stepHtml += '<div class="rc-step">出站 步行 ' + Fmt.dist(o.egress.walkM) + ' · ' +
          Math.round(o.egress.minutes) + ' 分钟 → ' + E(place.name) + '</div>';
      }
    } else if (o.mode === 'taxi') {
      stepHtml += '<div class="rc-step">在 ' + E(state.origin.label) + ' 上车 → ' + E(place.name) + '</div>';
    } else {
      stepHtml += '<div class="rc-step">全程' + (o.mode === 'bike' ? '骑行' : '步行') + ' ' + Fmt.dist(o.distanceM) + '</div>';
    }

    var note = '';
    var title = o.mode === 'metro' ? '公共交通' : m.name;
    if (o.mode === 'metro' && o.estimated) note = '这段路高德没有可用公交方案，线路为本地估算';
    if (o.mode === 'metro' && o.amapTransit && !o.estimated) note = '线路与票价来自高德实时公交';
    if (o.mode === 'taxi' && o.amap) note = '距离与时间已用高德路线校准';

    var actions = '';
    if (o.mode === 'taxi' && state.origin) {
      var taxiUrl = 'https://uri.amap.com/navigation?from=' + state.origin.lng + ',' + state.origin.lat + ',' +
        encodeURIComponent(state.origin.label) + '&to=' + place.lng + ',' + place.lat + ',' +
        encodeURIComponent(place.name) + '&mode=car&policy=0&coordinate=gaode&callnative=1&src=chuquwan';
      actions = '<a class="primary-btn nav-btn" href="' + taxiUrl + '" target="_blank" rel="noopener">看高德打车实时价</a>';
    }

    var subBits = [];
    if (o.mode === 'metro') {
      if (o.access) subBits.push('步行 ' + Fmt.dist(o.access.walkM));
      subBits.push((o.legs && o.legs.length > 1) ? '换乘 ' + (o.legs.length - 1) + ' 次' : '直达');
      subBits.push(Fmt.money(o.cost || 0));
      if (o.legs && o.legs[0] && o.legs[0].from) subBits.push(E(o.legs[0].from) + ' 上车');
    } else if (o.mode === 'taxi') {
      subBits.push(Fmt.dist(o.distanceM));
      subBits.push('上门接送 · 含等车');
    } else {
      subBits.push(Fmt.dist(o.distanceM));
    }

    return '' +
      '<article class="route-card' + (o.tagBest ? ' is-best' : '') + '" data-mode="' + o.mode + '">' +
        '<div class="rc-top">' +
          '<div class="mode-ico ' + m.cls + '">' + m.ch + '</div>' +
          '<span class="rc-name">' + title + (o.tagBest ? '<span class="badge best">推荐</span>' : '') + '</span>' +
          '<span class="rc-dur">' + Math.max(1, Math.round(o.durationMin)) + '<small>分钟</small></span>' +
          '<span class="rc-cost">' + ((o.mode === 'walk' || o.mode === 'bike') ? '免费' : Fmt.money(o.cost || 0)) + '</span>' +
        '</div>' +
        '<div class="rc-sub">' + subBits.join(' · ') + '</div>' +
        '<div class="rc-steps">' + stepHtml + '</div>' +
        (note ? '<div class="rc-foot"><span>' + note + '</span><span>' + Fmt.clock(o.durationMin) + ' 到达</span></div>' : '') +
        (actions || '') +
      '</article>';
  }

  function modeName(o) { return o.mode === 'metro' ? '公共交通' : MODE[o.mode].name; }

  /* 高德路线结果页（起终点已填好），直接嵌在页面里 */
  function amapDirUrl(from, to, type) {
    return 'https://uri.amap.com/navigation?from=' + from.lng + ',' + from.lat + ',' +
      encodeURIComponent(from.label || '我的位置') +
      '&to=' + to.lng + ',' + to.lat + ',' + encodeURIComponent(to.name) +
      '&mode=' + (type || 'bus') + '&coordinate=gaode&callnative=0&src=chuquwan';
  }

  function renderRoute() {
    var r = state.route;
    if (!r) return;
    var place = r.place;

    if (r.tooFar) {
      $('#routeHead').innerHTML = '' +
        '<div class="card route-head">' +
          '<h2>' + E(place.name) + '</h2>' +
          '<p class="fb-warn">你当前的位置离这里约 <b>' + Math.round(r.straight / 1000) + ' 公里</b>，' +
          '已经超出当前数据集所在城市。请回首页重新输入位置，或在「地图」页解锁对应城市。</p>' +
          '<button class="mini-btn" id="btnBackTop" style="margin-top:10px">回首页改位置</button>' +
        '</div>' +
        '<div id="routeCardList"><div id="fbHost"></div></div>';
      renderFeedback(place);
      if ($('#routeMap')) {
        ensureRouteMap();
        if (routeMap) routeMap.render({ origin: state.origin, places: [place], fit: true });
      }
      return;
    }

    var optsCards = r.options.filter(function (o) { return o.mode === 'metro' || o.mode === 'taxi'; });
    var best = optsCards.indexOf(r.best) >= 0 ? r.best : optsCards[0];
    optsCards.forEach(function (o) { o.tagBest = (o === best); });

    var useJs = !!(window.AmapRoute && window.CQW_CONFIG && window.CQW_CONFIG.amapJsKey && window.CQW_CONFIG.amapJsEnabled);
    var dirType = state.dirType || 'bus';
    var tabsHtml = [['bus', '公共交通'], ['car', '驾车'], ['walk', '步行'], ['ride', '骑行']].map(function (t) {
      return '<button class="dir-tab' + (t[0] === dirType ? ' is-active' : '') +
        '" data-dirtype="' + t[0] + '">' + t[1] + '</button>';
    }).join('');

    $('#routeHead').innerHTML = '' +
      '<div class="card route-head">' +
        '<h2>' + E(place.name) + '</h2>' +
        '<div class="from-to"><span class="dot"></span>' + E(state.origin.label) +
          ' → <span class="dot end"></span>' + E(place.name) + '</div>' +
        '<div class="dir-tabs">' + tabsHtml +
          '<a class="dir-link" href="' + amapDirUrl(state.origin, place, dirType) +
            '" target="_blank" rel="noopener">在高德打开</a>' +
        '</div>' +
      '</div>' +
      (useJs
        ? '<div class="ap-map" id="apMap"></div><div id="apList" class="ap-list"></div>'
        : '<div class="dir-frame"><iframe id="dirFrame" src="' +
            amapDirUrl(state.origin, place, dirType) + '"></iframe></div>') +
      '<div id="routeCardList"></div>';

    if (useJs) {
      var fallen = false;
      var fallback = function (reason) {
        if (fallen) return;
        fallen = true;
        var mapBox = $('#apMap'), listBox = $('#apList');
        if (mapBox) mapBox.hidden = true;
        if (listBox) listBox.hidden = true;
        $('#routeCardList').innerHTML =
          '<div class="ap-tip">高德组件未生效（' + E(String(reason || '未知原因')) + '），下面是备用方案。</div>' +
          (optsCards.map(function (o) { return routeCardHtml(o, place); }).join('') ||
            '<div class="empty">这个地点暂时算不出可用方案</div>') + '<div id="fbHost"></div>';
        renderFeedback(place);
      };
      AmapRoute.render({
        mapEl: $('#apMap'), listEl: $('#apList'),
        from: state.origin, to: place, tab: dirType,
        city: Store.active().city || '',
        onFail: fallback
      });
      $('#routeCardList').innerHTML = '<div id="fbHost"></div>';
    } else {
      $('#routeCardList').innerHTML = '<div id="fbHost"></div>';
    }
    renderFeedback(place);

    // 地图：优先推荐方案（地图卡隐藏时不初始化）
    var main = r.best || r.options[0];
    if ($('#routeMap') && main) {
      ensureRouteMap();
      if (routeMap) {
        routeMap.render({
          origin: state.origin,
          places: [place],
          route: main,
          fit: true
        });
        $('#routeMapTip').textContent = main.mode === 'metro' ? '蓝线为地铁方案' : (main.mode === 'taxi' ? '橙线为打车方案' : '绿线为步行方案');
      }
    }
  }

  /* ---------------- 地图：一键解锁城市 ---------------- */

  function renderLearn() {
    var cities = Store.db.cities;
    $('#cityList').innerHTML = cities.map(function (c) {
      var active = c.id === Store.db.activeId;
      return '' +
        '<div class="city-item" data-city="' + E(c.id) + '">' +
          '<div class="ci-main">' +
            '<strong>' + E(c.city || c.name) + '</strong> ' + (active ? '<span class="active-pill">当前</span>' : '') +
            '<div class="ci-sub">' + (c.storesOnly ? c.places.length + ' 家门店' : c.places.length + ' 个关键地点') +
              ' · ' + (c.city || '未标城市') +
              (c.metro && c.metro.lines && c.metro.lines.length ? ' · ' + c.metro.lines.length + ' 条地铁线' : '') + '</div>' +
          '</div>' +
          '<div class="ci-actions">' +
            (active ? '' : '<button class="mini-btn" data-switch="' + E(c.id) + '">切换</button>') +
            '<button class="mini-btn" data-export="' + E(c.id) + '">导出</button>' +
            '<button class="mini-btn" data-del="' + E(c.id) + '">删除</button>' +
          '</div>' +
        '</div>';
    }).join('');
  }

  var unlockBusy = false;

  function setUnlockProgress(text, done) {
    var el = $('#unlockProgress');
    if (!el) return;
    el.innerHTML = '<p class="hint">' + (done ? '' : '<span class="spinner dark"></span>') + E(text) + '</p>';
  }

  function unlockCity() {
    if (unlockBusy) return;
    var input = $('#cityInput');
    var meta = $('#unlockMeta');
    var btn = $('#btnUnlockCity');
    var name = ((input && input.value) || '').trim();
    if (!Store.settings().amapKey) { toast('缺少高德 Key，去「设置」里填一下'); return; }
    if (!name && !state.origin) { toast('先点「定位」，或直接输入城市名'); return; }

    unlockBusy = true;
    if (btn) btn.disabled = true;
    if (meta) meta.textContent = name ? '正在解锁「' + name + '」…' : '按你现在的位置找城市…';
    setUnlockProgress('正在准备…');

    Router.scanCity(name, state.origin, function (p) {
      if (p.stage === 'city') setUnlockProgress('城市：' + p.city + '，正在找全城地铁站…');
      else if (p.stage === 'stations') setUnlockProgress('已找到 ' + p.count + ' 个地铁站…');
      else if (p.stage === 'stores') setUnlockProgress('正在找' + (p.brand ? '「' + p.brand + '」' : '九木 / 三福 / KKV') + '，累计 ' + (p.found || 0) + ' 家门店…');
      else if (p.stage === 'match') setUnlockProgress('共 ' + p.stations + ' 个站、' + p.stores + ' 家店，正在算每站 1.5 公里内有没有店…');
    }).then(function (city) {
      if (!city || !city.places.length) {
        setUnlockProgress('这个城市没扫到符合条件的店，换个城市试试', true);
        if (meta) meta.textContent = '没解锁成功';
        return;
      }
      Store.db.cities.forEach(function (c) {
        if (c.city === city.city && c.source !== 'demo') city.id = c.id;
      });
      Store.upsertCity(city);
      state.selectedId = null;
      state.showAllPlaces = false;
      if (input) input.value = city.city.replace(/市$/, '');
      renderLearn();
      renderHome();
      if (city.storesOnly) {
        setUnlockProgress('已解锁「' + city.city + '」：这城没有地铁，直接列出 ' + city.places.length +
          ' 家九木 / 三福 / KKV，按离你远近排序', true);
        toast('已解锁：' + city.places.length + ' 家门店', 3000);
      } else {
        setUnlockProgress('已解锁「' + city.city + '」：' + city.places.length +
          ' 个关键地点，每个站 1.5 公里内都有九木 / 三福 / KKV', true);
        toast('妙手地图已解锁：' + city.places.length + ' 个关键地点', 3000);
      }
      if (meta) meta.textContent = '已切到「' + city.city + '」';
      Router.weather(city.city).then(function (w) {
        if (!w) return;
        state.weather = w;
        cityLabel();
      });
      go('near');
    }).catch(function (e) {      setUnlockProgress('解锁失败：' + (e.message || e) + '，检查网络后重试', true);
      if (meta) meta.textContent = '没解锁成功';
    }).then(function () {
      unlockBusy = false;
      if (btn) btn.disabled = false;
    });
  }

  function download(name, text, type) {
    // 装成 App 时直接写进手机存储
    if (window.CQWAndroid && window.CQWAndroid.saveFile) {
      try {
        var saved = window.CQWAndroid.saveFile(name, text);
        if (saved) { toast('已导出：' + saved, 3600); return; }
      } catch (e) { /* 落回浏览器下载 */ }
    }
    var blob = new Blob([text], { type: type || 'application/json;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
  }

  /* ---------------- 设置 ---------------- */

  function fillSettings() {
    var s = Store.settings();
    $('#setAmapKey').value = s.amapKey || '';
    $('#setUseAmap').checked = !!s.useAmap;
    $('#setTile').value = s.tile || 'osm';
    $('#setAiBase').value = s.aiBase || '';
    $('#setAiModel').value = s.aiModel || '';
    $('#setAiKey').value = s.aiKey || '';
    var ub = $('#setUpdateBase');
    if (ub) ub.value = s.updateBase || '';
    var cv = $('#updateCurVer');
    if (cv) cv.textContent = '当前 v' + currentVersion().version;
    refreshKeyVisibility();
  }

  // Key 已配置就把整块输入隐藏，只留一行“已配置 · 修改”
  function refreshKeyVisibility() {
    var hasKey = !!(Store.settings().amapKey || '').trim();
    var card = $('#mapSettingsCard'), summary = $('#keySummaryCard');
    if (card) card.hidden = hasKey;
    if (summary) summary.hidden = !hasKey;
  }

  function saveSettings() {
    Store.settings({
      amapKey: $('#setAmapKey').value.trim(),
      useAmap: $('#setUseAmap').checked,
      tile: $('#setTile').value,
      aiBase: $('#setAiBase').value.trim(),
      aiModel: $('#setAiModel').value.trim(),
      aiKey: $('#setAiKey').value.trim(),
      useAI: true,
      updateBase: ($('#setUpdateBase') ? $('#setUpdateBase').value.trim() : '')
    });
    if (nearMap) nearMap.setTile(Store.settings().tile);
    if (routeMap) routeMap.setTile(Store.settings().tile);
    refreshKeyVisibility();
    toast('已保存');
  }

  async function testAi() {
    if (!Learn.aiConfigReady()) { toast('先把接口地址、模型、Key 填好'); return; }
    toast('正在测试…');
    try {
      var out = await Learn.aiParse('测试：外滩 31.2397,121.4900 商场：BFC外滩金融中心', '上海');
      toast(out && out.places ? 'AI 可用，返回 ' + out.places.length + ' 个地点' : 'AI 有返回但格式不对');
    } catch (e) {
      toast('失败：' + (e.message || e));
    }
  }

  /* ---------------- 事件 ---------------- */

  /* ---------------- 头像 / 昵称 ---------------- */

  function renderProfile() {
    var pf = Store.db.profile || {};
    var img = $('#avatarImg');
    if (img) img.src = pf.avatar || 'icons/icon-192.png';
    var name = $('#profileName');
    if (name && document.activeElement !== name) name.value = pf.name || '';
  }

  function handleAvatar(file) {
    if (!file || !/^image\//.test(file.type || '')) {
      toast('请选择图片文件');
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var size = 320;
        var canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        var ctx = canvas.getContext('2d');
        var side = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        Store.setProfile({ avatar: canvas.toDataURL('image/jpeg', 0.82) });
        renderProfile();
        toast('头像已更新');
      };
      img.onerror = function () { toast('这张图片读不出来，换一张试试'); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function bindProfile() {
    var btn = $('#avatarBtn'), input = $('#avatarFile');
    if (btn && input) {
      btn.addEventListener('click', function () { input.click(); });
      input.addEventListener('change', function () {
        if (input.files && input.files[0]) handleAvatar(input.files[0]);
        input.value = '';
      });
    }
    var nameInput = $('#profileName');
    if (nameInput) {
      var commit = function () {
        var v = (nameInput.value || '').trim().slice(0, 12);
        nameInput.value = v;
        Store.setProfile({ name: v });
      };
      nameInput.addEventListener('blur', commit);
      nameInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') nameInput.blur();
      });
    }
  }

  /* ---------------- 去商场的步行导航 ---------------- */

  function compassText(from, to) {
    var dLng = (to.lng - from.lng) * Math.cos(from.lat * Math.PI / 180);
    var dLat = to.lat - from.lat;
    var deg = (Math.atan2(dLng, dLat) * 180 / Math.PI + 360) % 360;
    var names = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
    return names[Math.round(deg / 45) % 8];
  }

  function closeMallSheet() {
    var mask = $('#mallSheet');
    if (mask) mask.hidden = true;
    document.body.style.overflow = '';
    state.bfb = null;
    state.bSheet = null;
    if (walkView) {
      try { walkView.map.remove(); } catch (e) { /* ignore */ }
      walkView = null;
    }
  }

  function openMallSheet(place, mall) {
    var mask = $('#mallSheet'), body = $('#mallSheetBody');
    if (!mask || !body) return;
    var key = ((Store.db.settings || {}).amapKey || '').trim();
    var hasCoord = mall.lat && mall.lng;
    var dist = hasCoord ? Geo.distance(place, mall) * 1.25 : null;
    var mins = dist ? dist / 1000 / 4.5 * 60 : null;
    var dir = hasCoord ? compassText(place, mall) : '';

    var steps = hasCoord
      ? [
        '从「' + place.name + '」出发，朝' + dir + '方向步行约 ' + Math.round(dist) + ' 米',
        '沿途留意路牌与人行横道，继续直行',
        '到达「' + mall.name + '」，入口在路边'
      ]
      : ['这个商场还没有坐标，导入数据时补上经纬度就能显示步行路线'];

    body.innerHTML = '' +
      '<div class="sheet-head">' +
        '<div><h2>去 ' + E(mall.name) + '</h2>' +
        '<p class="sheet-sub">从「' + E(place.name) + '」出发 · 步行导航</p></div>' +
        '<button class="sheet-close" data-close-mall aria-label="关闭">×</button>' +
      '</div>' +
      (hasCoord
        ? '<div class="walk-box">' +
            '<div><div class="walk-num" id="walkDist">' + Math.round(dist) + '<small>米</small></div><div class="walk-lab">步行距离</div></div>' +
            '<div><div class="walk-num" id="walkTime">' + Math.max(1, Math.round(mins)) + '<small>分钟</small></div><div class="walk-lab">预计用时</div></div>' +
          '</div>'
        : '') +
      '<ul class="sheet-steps" id="walkSteps">' +
        steps.map(function (s, i) {
          return '<li><span class="step-n">' + (i + 1) + '</span><span>' + E(s) + '</span></li>';
        }).join('') +
      '</ul>' +
      '<p class="sheet-loading" id="walkLoading">' + (key && hasCoord ? '正在用高德校准真实步行路线…' : '') + '</p>' +
      '<p class="sheet-note" id="walkNote">' +
        (key ? '已配置高德 Key：若校准成功会显示真实步行路线与转向。'
             : '当前是本地直线估算。填高德 Key 后自动换成真实步行路线（含每个路口怎么走）。') +
      '</p>';

    mask.hidden = false;
    document.body.style.overflow = 'hidden';

    if (key && hasCoord) fetchAmapWalk(place, mall, body);
  }

  function fetchAmapWalk(place, mall, body) {
    var key = ((Store.db.settings || {}).amapKey || '').trim();
    var url = 'https://restapi.amap.com/v3/direction/walking?origin=' +
      place.lng + ',' + place.lat + '&destination=' + mall.lng + ',' + mall.lat +
      '&key=' + encodeURIComponent(key);
    var timer = setTimeout(function () { fail('高德响应超时，先用本地估算'); }, 8000);

    function fail(msg) {
      clearTimeout(timer);
      var load = body.querySelector('#walkLoading');
      var note = body.querySelector('#walkNote');
      if (load) load.textContent = '';
      if (note) note.textContent = msg;
    }

    fetch(url).then(function (r) { return r.json(); }).then(function (data) {
      if (data.status !== '1' || !data.route || !data.route.paths || !data.route.paths[0]) {
        fail('高德没有返回步行路线，先用本地估算');
        return;
      }
      clearTimeout(timer);
      var path = data.route.paths[0];
      var distEl = body.querySelector('#walkDist');
      var timeEl = body.querySelector('#walkTime');
      var stepsEl = body.querySelector('#walkSteps');
      var load = body.querySelector('#walkLoading');
      var note = body.querySelector('#walkNote');
      if (distEl) distEl.innerHTML = Math.round(+path.distance) + '<small>米</small>';
      if (timeEl) timeEl.innerHTML = Math.max(1, Math.round(+path.duration / 60)) + '<small>分钟</small>';
      if (stepsEl && path.steps) {
        stepsEl.innerHTML = path.steps.map(function (s, i) {
          return '<li><span class="step-n">' + (i + 1) + '</span><span>' + E(s.instruction) + '</span></li>';
        }).join('');
      }
      if (load) load.textContent = '';
      if (note) note.textContent = '路线来自高德步行导航，距离 ' + Math.round(+path.distance) + ' 米。';
    }).catch(function () { fail('高德步行路线获取失败，先用本地估算'); });
  }

  function bind() {
    bindProfile();
    document.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-close-mall]') || ev.target.id === 'mallSheet') {
        closeMallSheet();
        return;
      }

      var mallBtn = ev.target.closest('[data-mall]');
      if (mallBtn) {
        var city = Store.active();
        var pid = mallBtn.dataset.place;
        var place = city.places.filter(function (p) { return p.id === pid; })[0] ||
          (state.route && state.route.place);
        var mall = place && place.malls && place.malls[+mallBtn.dataset.mall];
        if (mall) openMallSheet(place, mall);
        return;
      }

      var dirTab = ev.target.closest('[data-dirtype]');
      if (dirTab) {
        state.dirType = dirTab.dataset.dirtype;
        var allTabs = document.querySelectorAll('.dir-tab');
        for (var ti = 0; ti < allTabs.length; ti++) {
          allTabs[ti].classList.toggle('is-active', allTabs[ti] === dirTab);
        }
        if (state.route && state.origin) {
          var frame2 = $('#dirFrame');
          if (frame2) {
            frame2.src = amapDirUrl(state.origin, state.route.place, state.dirType);
          } else if (window.AmapRoute && $('#apMap')) {
            AmapRoute.render({
              mapEl: $('#apMap'), listEl: $('#apList'),
              from: state.origin, to: state.route.place, tab: state.dirType,
              city: Store.active().city || ''
            });
          }
        }
        return;
      }

      var brandLoad = ev.target.closest('[data-brandload]');
      if (brandLoad) {
        var blPlace = Store.active().places.filter(function (p) { return p.id === brandLoad.dataset.brandload; })[0];
        loadPlaceBrands(blPlace);
        return;
      }

      var brandBtn = ev.target.closest('[data-brandplace]');
      if (brandBtn) {
        var bpId = brandBtn.dataset.brandplace;
        var bpPlace = Store.active().places.filter(function (p) { return p.id === bpId; })[0];
        var bpRec = bpPlace ? brandCache[brandKey(bpPlace)] : null;
        var bpItem = bpRec && bpRec.items && bpRec.items[+brandBtn.dataset.brandidx];
        if (bpPlace && bpItem) openWalkSheet(bpPlace, bpItem);
        return;
      }

      var t = ev.target.closest('[data-view]');
      if (t) { go(t.dataset.view); return; }

      var bfbBtn = ev.target.closest('[data-bfb]');
      if (bfbBtn && state.bfb) {
        var bk = bfbBtn.dataset.bfb, bv = bfbBtn.dataset.val;
        state.bfb[bk] = state.bfb[bk] === bv ? null : bv;
        $$('[data-bfb="' + bk + '"]').forEach(function (b) {
          b.classList.toggle('is-on', state.bfb[bk] === b.dataset.val);
        });
        return;
      }

      var bstar = ev.target.closest('[data-bstar]');
      if (bstar && state.bfb) {
        var bn = +bstar.dataset.bstar;
        state.bfb.stars = state.bfb.stars === bn ? 0 : bn;
        $$('[data-bstar]').forEach(function (b) {
          b.classList.toggle('is-on', +b.dataset.bstar <= state.bfb.stars);
        });
        return;
      }

      var bsave = ev.target.closest('[data-bfb-save]');
      if (bsave && state.bfb && state.bSheet) {
        Store.setBrandFeedback(Store.active().id, state.bSheet.place.id,
          brandMallKey(state.bSheet.item), state.bfb);
        toast('已保存，这站会按评分往前排');
        renderBrandFeedback(state.bSheet.place, state.bSheet.item);
        renderHome();
        return;
      }

      var bclr = ev.target.closest('[data-bfb-clear]');
      if (bclr && state.bSheet) {
        Store.clearBrandFeedback(Store.active().id, state.bSheet.place.id,
          brandMallKey(state.bSheet.item));
        toast('已清除这家店的评价');
        renderBrandFeedback(state.bSheet.place, state.bSheet.item);
        renderHome();
        return;
      }

      var fbBtn = ev.target.closest('[data-fb]');
      if (fbBtn && state.fb) {
        var k = fbBtn.dataset.fb, v = fbBtn.dataset.val;
        state.fb[k] = state.fb[k] === v ? null : v;
        $$('[data-fb="' + k + '"]').forEach(function (b) {
          b.classList.toggle('is-on', state.fb[k] === b.dataset.val);
        });
        return;
      }

      var star = ev.target.closest('[data-star]');
      if (star && state.fb) {
        var n = +star.dataset.star;
        state.fb.stars = state.fb.stars === n ? 0 : n;
        $$('[data-star]').forEach(function (b) {
          b.classList.toggle('is-on', +b.dataset.star <= state.fb.stars);
        });
        return;
      }

      var saveFb = ev.target.closest('[data-fb-save]');
      if (saveFb && state.fb && state.route) {
        Store.setFeedback(Store.active().id, state.route.place.id, state.fb);
        toast('已保存，下次排序会按这个评分调整');
        renderFeedback(state.route.place);
        renderHome();
        return;
      }

      var clrFb = ev.target.closest('[data-fb-clear]');
      if (clrFb && state.route) {
        Store.clearFeedback(Store.active().id, state.route.place.id);
        toast('已清除这个地点的评价');
        renderFeedback(state.route.place);
        renderHome();
        return;
      }

      if (ev.target.closest('#btnBackTop')) { go('near'); return; }

      var showAll = ev.target.closest('[data-showall]');
      if (showAll) {
        state.showAllPlaces = !state.showAllPlaces;
        renderHome();
        return;
      }

      var chip = ev.target.closest('[data-origin]');
      if (chip) {
        $('#originInput').value = chip.dataset.origin;
        applyOrigin();
        return;
      }
      var card = ev.target.closest('.place-card');
      if (card) {
        openPlace(card.dataset.place);
        return;
      }
      var sw = ev.target.closest('[data-switch]');
      if (sw) {
        Store.setActive(sw.dataset.switch);
        state.origin = null;
        state.selectedId = null;
        state.showAllPlaces = false;
        renderLearn();
        renderHome();
        toast('已切换数据集');
        go('near');
        return;
      }
      var ex = ev.target.closest('[data-export]');
      if (ex) {
        var c = Store.db.cities.filter(function (x) { return x.id === ex.dataset.export; })[0];
        if (c) download((c.name || 'dataset') + '.json', JSON.stringify(c, null, 2));
        return;
      }
      var del = ev.target.closest('[data-del]');
      if (del) {
        if (!confirm('确定删除这个数据集？')) return;
        Store.removeCity(del.dataset.del);
        state.origin = null;
        state.selectedId = null;
        renderLearn();
        renderHome();
        toast('已删除');
        return;
      }
    });

    $('#btnApply').addEventListener('click', applyOrigin);
    $('#originInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') applyOrigin();
    });
    $('#btnGps').addEventListener('click', useGps);
    $('#btnBack').addEventListener('click', function () { go('near'); });

    // 地图：输入城市解锁
    var unlockBtn = $('#btnUnlockCity');
    if (unlockBtn) unlockBtn.addEventListener('click', unlockCity);
    var cityInput = $('#cityInput');
    if (cityInput) {
      cityInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') unlockCity();
      });
    }

    // 更新提示
    var upOk = $('#btnUpdateOk');
    if (upOk) upOk.addEventListener('click', onUpdateOk);
    var upMask = $('#updateMask');
    if (upMask) {
      upMask.addEventListener('click', function (e) {
        if (e.target === upMask) closeUpdate();
      });
    }
    var upCheck = $('#btnCheckUpdate');
    if (upCheck) upCheck.addEventListener('click', function () { checkUpdate(true); });

    // 设置：改完 0.6 秒自动保存，不用再找保存按钮
    $('#btnSaveSettings').addEventListener('click', saveSettings);
    var editKeyBtn = $('#btnEditKey');
    if (editKeyBtn) {
      editKeyBtn.addEventListener('click', function () {
        $('#mapSettingsCard').hidden = false;
        $('#keySummaryCard').hidden = true;
        var inp = $('#setAmapKey');
        if (inp) { inp.focus(); inp.select(); }
      });
    }
    var autoSaveTimer = null;
    function scheduleAutoSave() {
      clearTimeout(autoSaveTimer);
      autoSaveTimer = setTimeout(saveSettings, 600);
    }
    ['#setAmapKey', '#setAiBase', '#setAiModel', '#setAiKey', '#setUpdateBase'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.addEventListener('input', scheduleAutoSave);
    });
    ['#setUseAmap', '#useAi'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.addEventListener('change', scheduleAutoSave);
    });
    $('#btnTestAi').addEventListener('click', testAi);
    $('#btnClearAll').addEventListener('click', function () {
      if (!confirm('清空所有本地数据？')) return;
      Store.reset();
      state.origin = null;
      state.selectedId = null;
      renderLearn();
      renderHome();
      fillSettings();
      toast('已清空');
    });
    $('#setTile').addEventListener('change', function () {
      Store.settings({ tile: this.value });
      if (nearMap) nearMap.setTile(this.value);
      if (routeMap) routeMap.setTile(this.value);
    });
  }

  /* ---------------- 更新 / 远程补丁 ---------------- */

  var LOCAL_VERSION = window.CQW_VERSION || null;
  var DEFAULT_NOTE = '这边为您添加了新功能，现在您可以在“地图”中输入城市，自动解锁妙手地图了~';

  function currentVersion() {
    if (LOCAL_VERSION && LOCAL_VERSION.version) return LOCAL_VERSION;
    return {
      version: (window.CQW_CONFIG && window.CQW_CONFIG.appVersion) || '1.0.0',
      note: DEFAULT_NOTE
    };
  }

  function cmpVersion(a, b) {
    var pa = String(a || '').split('.'), pb = String(b || '').split('.');
    for (var i = 0; i < 3; i++) {
      var x = parseInt(pa[i] || 0, 10) || 0;
      var y = parseInt(pb[i] || 0, 10) || 0;
      if (x !== y) return x > y ? 1 : -1;
    }
    return 0;
  }

  function updateBase() {
    var s = Store.settings() || {};
    var base = s.updateBase || (window.CQW_CONFIG && window.CQW_CONFIG.updateBase) || '';
    base = String(base).trim();
    if (base && base.charAt(base.length - 1) !== '/') base += '/';
    return /^https?:\/\//.test(base) ? base : '';
  }

  // 用 script 标签拉远端 version.js，file:// 下也能用，不受跨域限制
  function loadRemoteVersion(base) {
    return new Promise(function (resolve) {
      if (!base) return resolve(null);
      var s = document.createElement('script');
      s.src = base + 'js/version.js?t=' + Date.now();
      s.onload = function () {
        var v = window.CQW_VERSION;
        resolve(v && v.version ? v : null);
      };
      s.onerror = function () { resolve(null); };
      document.head.appendChild(s);
    });
  }

  var updateBusy = false;

  function checkUpdate(manual) {
    var mask = $('#updateMask');
    if (!mask || updateBusy) return;
    updateBusy = true;
    var local = currentVersion();
    var seen = '';
    try { seen = localStorage.getItem('chuquwan.seenVersion') || ''; } catch (e) { seen = ''; }
    var base = updateBase();
    if (manual) toast(base ? '正在检查更新…' : '还没填更新服务器地址');

    loadRemoteVersion(base).then(function (remote) {
      updateBusy = false;
      var best = local;
      if (remote && remote.version && cmpVersion(remote.version, local.version) > 0) best = remote;
      var remoteNewer = best !== local;

      if (manual) {
        toast(remoteNewer ? '发现新版本 v' + best.version
          : (remote ? '已是最新版本 v' + local.version : '连不上更新服务器，先按本地版本继续'));
      }
      if (manual && !remoteNewer) return;
      if (!manual && best.version === seen) return;

      var patchUrl = '';
      if (remoteNewer) {
        if (best.patch) patchUrl = /^https?:/.test(best.patch) ? best.patch : base + best.patch;
        else patchUrl = base + 'patch.zip';
      }
      state.update = { version: best.version, patchUrl: patchUrl };

      var titleEl = $('#updateTitle'), bodyEl = $('#updateBody');
      var vEl = $('#updateVer'), okEl = $('#btnUpdateOk');
      if (titleEl) titleEl.textContent = patchUrl ? '发现新版本' : '发现更新';
      if (bodyEl) bodyEl.textContent = best.note || DEFAULT_NOTE;
      if (vEl) vEl.textContent = 'v' + best.version + (patchUrl ? ' · 装好后自动重启' : '');
      if (okEl) okEl.textContent = patchUrl ? '立即更新' : '好耶，去试试';
      mask.hidden = false;
      document.body.style.overflow = 'hidden';
    });
  }

  function onUpdateOk() {
    var u = state.update;
    if (u && u.patchUrl) {
      if (window.CQWAndroid && window.CQWAndroid.downloadPatch) {
        try {
          localStorage.setItem('chuquwan.seenVersion', u.version);
        } catch (e) { /* ignore */ }
        try {
          window.CQWAndroid.downloadPatch(u.patchUrl);
          toast('正在下载补丁，装好后自动重启…', 5000);
        } catch (e) {
          toast('更新失败：' + (e.message || e));
        }
        return;
      }
      toast('网页版刷新一下就是最新，App 里会自动装补丁');
      return;
    }
    closeUpdate();
  }

  function closeUpdate() {
    var mask = $('#updateMask');
    if (mask) mask.hidden = true;
    document.body.style.overflow = '';
    var u = state.update;
    var ver = (u && u.version) || currentVersion().version;
    // 还有没装的补丁就不记已读，下次打开继续提醒
    if (u && u.patchUrl) return;
    try { if (ver) localStorage.setItem('chuquwan.seenVersion', ver); } catch (e) { /* ignore */ }
  }

  function showGreeting() {
    var h = new Date().getHours();
    var text = h < 5 ? '晚上好' : (h < 12 ? '早上好' : (h < 18 ? '下午好' : '晚上好'));
    var el = $('#greet');
    if (!el) return;
    el.textContent = text + '，祝您妙手出金';
    setTimeout(function () { el.classList.add('is-show'); }, 350);
    setTimeout(function () { el.classList.remove('is-show'); }, 7000);
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    Store.load();
    fillSettings();
    bind();

    try {
      var saved = JSON.parse(localStorage.getItem('chuquwan.origin') || 'null');
      if (saved && saved.lat && saved.lng) {
        state.origin = {
          lat: saved.lat, lng: saved.lng,
          label: (typeof saved.label === 'string' && saved.label && saved.label.indexOf('[object Object]') < 0) ? saved.label : '已选位置'
        };
      }
    } catch (e) { /* ignore */ }

    renderHome();
    renderLearn();
    renderProfile();
    go('near');
    showGreeting();
    setTimeout(checkUpdate, 450);

    // 默认地图缺坐标时，用高德自动补全（本机有 Key 才做）
    var ac = Store.active();
    if (ac && Store.settings().amapKey && ac.places.some(function (p) { return !p.lat || !p.lng; })) {
      Learn.fillCoords(ac, ac.city).then(function () {
        Store.upsertCity(ac);
        renderHome();
      }).catch(function () { /* ignore */ });
    }

    // 顶部：地点名 · 今日天气 · 今日气温
    Router.weather(Store.active().city).then(function (w) {
      if (!w) return;
      state.weather = w;
      cityLabel();
    });

    // 打开即自动定位，无需手动点
    setTimeout(function () { locate({ silent: true }); }, 700);

    // PWA
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('sw.js').catch(function () { /* ignore */ });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // 安卓返回键：不在首页时先回到首页
  window.__appBack = function () {
    if (state.view !== 'near') {
      go('near');
      return true;
    }
    return false;
  };
})();
