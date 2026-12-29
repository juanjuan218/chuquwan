/* 出去丸 · 高德 JS 组件（地图 + 公交/驾车/步行路线结果） */
(function (global) {
  var cfg = global.CQW_CONFIG || {};
  var loading = null;
  var map = null, mapHost = null, lastSearch = 0;

  function load() {
    if (global.AMap) return Promise.resolve(global.AMap);
    if (loading) return loading;
    loading = new Promise(function (resolve, reject) {
      if (!cfg.amapJsKey) { reject(new Error('没有高德 JS Key')); return; }
      global._AMapSecurityConfig = { securityJsCode: cfg.amapJsCode || '' };
      var s = document.createElement('script');
      s.src = 'https://webapi.amap.com/maps?v=2.0&key=' + encodeURIComponent(cfg.amapJsKey) +
        '&plugin=AMap.Transfer,AMap.Driving,AMap.Walking';
      s.async = true;
      s.onload = function () { global.AMap ? resolve(global.AMap) : reject(new Error('高德组件加载失败')); };
      s.onerror = function () { reject(new Error('高德组件加载失败')); };
      document.head.appendChild(s);
    });
    return loading;
  }

  function fmtDist(m) {
    m = Number(m) || 0;
    return m >= 1000 ? (m / 1000).toFixed(1) + ' 公里' : Math.round(m) + ' 米';
  }

  function fmtDur(sec) {
    var m = Math.round((Number(sec) || 0) / 60);
    if (m < 60) return m + ' 分钟';
    var h = Math.floor(m / 60);
    return h + ' 小时' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
  }

  function shortName(n) {
    return String(n || '').replace(/[（(].*?[)）]/g, '').replace(/\s+/g, '');
  }

  function isMetroName(n) { return /地铁|号线|线$/.test(n); }

  function transferCard(plan) {
    var walk = 0, lines = [];
    (plan.segments || []).forEach(function (seg) {
      if (seg.walking) walk += Number(seg.walking.distance || 0);
      if (seg.bus && seg.bus.buslines && seg.bus.buslines.length) {
        lines.push(seg.bus.buslines[0]);
      }
    });
    var chips = lines.map(function (bl) {
      var nm = shortName(bl.name);
      return '<span class="chip-line' + (isMetroName(nm) ? '' : ' bus') + '">' + nm + '</span>';
    }).join('');
    var segs = lines.map(function (bl) {
      var dir = shortName(bl.direction || '');
      return '<div class="ap-seg">' +
        (bl.departure_stop ? E(bl.departure_stop.name) : '') + ' → ' +
        (bl.arrival_stop ? E(bl.arrival_stop.name) : '') +
        ' · ' + (bl.via_num || 0) + ' 站' +
        (bl.duration ? ' · ' + fmtDur(bl.duration) : '') +
        (dir ? ' · 往' + E(dir) : '') + '</div>';
    }).join('');

    return '<div class="ap-plan">' +
      '<div class="ap-head"><b>' + fmtDur(plan.time) + '</b>' +
        '<span class="ap-meta">步行 ' + fmtDist(walk) + ' · ¥' + (plan.cost || 0) + '</span></div>' +
      (chips ? '<div class="ap-lines">' + chips + '</div>' : '') +
      segs +
    '</div>';
  }

  function driveCard(route, isWalk) {
    return '<div class="ap-plan">' +
      '<div class="ap-head"><b>' + fmtDur(route.time) + '</b>' +
        '<span class="ap-meta">' + fmtDist(route.distance) +
        (!isWalk && route.taxi_cost ? ' · 打车约 ¥' + route.taxi_cost : '') + '</span></div>' +
      '<div class="ap-seg">' + (isWalk ? '步行全程' : '驾车全程') + ' · ' + fmtDist(route.distance) + '</div>' +
    '</div>';
  }

  function E(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function render(opts) {
    var mapEl = opts.mapEl, listEl = opts.listEl;
    if (!mapEl || !listEl) return;
    var tab = opts.tab || 'bus';
    var token = ++lastSearch;
    listEl.innerHTML = '<div class="ap-tip">高德正在算路线…</div>';

    load().then(function (AMap) {
      if (token !== lastSearch) return;
      if (!map || mapHost !== mapEl) {
        if (map) { map.destroy(); map = null; }
        mapHost = mapEl;
        map = new AMap.Map(mapEl, { zoom: 13, viewMode: '2D', resizeEnable: true });
      } else {
        map.resize();
      }
      map.clearMap();

      var origin = new AMap.LngLat(opts.from.lng, opts.from.lat);
      var dest = new AMap.LngLat(opts.to.lng, opts.to.lat);
      var done = function (status, result) {
        if (token !== lastSearch) return;
        if (status !== 'complete' || !result) {
          listEl.innerHTML = '<div class="ap-tip">高德没返回这个方案（' + E(status) + '）</div>';
          if (typeof opts.onFail === 'function') opts.onFail(status);
          return;
        }
        var html = '';
        if (tab === 'bus') {
          var plans = (result.plans || []).slice(0, 4);
          html = plans.map(transferCard).join('');
          if (!html) html = '<div class="ap-tip">这段路高德没有公交方案</div>';
        } else if (tab === 'car') {
          var r = (result.routes || [])[0];
          html = r ? driveCard(r, false) : '<div class="ap-tip">没有驾车方案</div>';
        } else {
          var w = (result.routes || [])[0];
          html = w ? driveCard(w, true) : '<div class="ap-tip">没有步行方案</div>';
        }
        listEl.innerHTML = html;
      };

      try {
        if (tab === 'car') {
          new AMap.Driving({ map: map, policy: 0, hideMarkers: false })
            .search(origin, dest, done);
        } else if (tab === 'walk') {
          new AMap.Walking({ map: map }).search(origin, dest, done);
        } else {
          new AMap.Transfer({
            map: map, city: opts.city || '', cityd: opts.cityd || opts.city || '', policy: 0
          }).search(origin, dest, done);
        }
      } catch (err) {
        listEl.innerHTML = '<div class="ap-tip">高德组件出错：' + E(err.message) + '</div>';
      }
      map.setFitView();
    }).catch(function (err) {
      listEl.innerHTML = '<div class="ap-tip">高德地图没能加载：' + E(err.message) + '</div>';
      if (typeof opts.onFail === 'function') opts.onFail(err.message);
    });
  }

  global.AmapRoute = { render: render, load: load };
})(window);
