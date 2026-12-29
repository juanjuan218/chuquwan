/* 出去丸 · 地图视图（Leaflet 封装，可创建多个实例） */
(function (global) {
  'use strict';

  var TILES = {
    osm: {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      subdomains: 'abc',
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    },
    amap: {
      url: 'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
      subdomains: '1234',
      maxZoom: 18,
      attribution: '© 高德（第三方瓦片）'
    }
  };

  function pinIcon(label, selected) {
    return L.divIcon({
      className: '',
      html: '<div class="pin' + (selected ? ' is-selected' : '') + '">' + label + '</div>',
      iconSize: [26, 26],
      iconAnchor: [13, 13]
    });
  }

  var meIcon = L.divIcon({
    className: '',
    html: '<div class="me"></div>',
    iconSize: [18, 18],
    iconAnchor: [9, 9]
  });

  function createMapView(el) {
    var map = L.map(el, {
      zoomControl: false,
      attributionControl: true,
      preferCanvas: true,
      zoomSnap: 0.5,
      tap: true
    }).setView([31.2304, 121.4737], 12);

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    var group = L.layerGroup().addTo(map);
    var tileLayer = null;
    var view = { map: map, group: group, onSelect: null };

    view.setTile = function (mode) {
      if (tileLayer) { map.removeLayer(tileLayer); tileLayer = null; }
      var cfg = TILES[mode || 'osm'];
      if (!cfg) return;
      tileLayer = L.tileLayer(cfg.url, {
        subdomains: cfg.subdomains,
        maxZoom: cfg.maxZoom,
        attribution: cfg.attribution,
        errorTileUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
      }).addTo(map);
      tileLayer.bringToBack();
    };

    view.render = function (data) {
      group.clearLayers();
      var pts = [];

      if (data.origin) {
        L.marker([data.origin.lat, data.origin.lng], { icon: meIcon, zIndexOffset: 500 })
          .bindTooltip('我的位置', { direction: 'top', offset: [0, -10] })
          .addTo(group);
        pts.push([data.origin.lat, data.origin.lng]);
      }

      (data.places || []).forEach(function (p, i) {
        if (!p.lat || !p.lng) return;
        var marker = L.marker([p.lat, p.lng], {
          icon: pinIcon(data.labels ? data.labels[i] : (i + 1), data.selectedId === p.id),
          zIndexOffset: 300
        });
        marker.bindTooltip(p.name, { direction: 'top', offset: [0, -12] });
        marker.on('click', function () {
          if (view.onSelect) view.onSelect(p.id);
        });
        marker.addTo(group);
        pts.push([p.lat, p.lng]);
      });

      if (data.route && data.route.path && data.route.path.length > 1) {
        var mode = data.route.mode;
        L.polyline(data.route.path.map(function (p) { return [p.lat, p.lng]; }), {
          color: mode === 'metro' ? '#3b7bd8' : (mode === 'taxi' ? '#f0a020' : '#c9a227'),
          weight: 4,
          opacity: .9,
          dashArray: mode === 'walk' ? '1 7' : null,
          lineCap: 'round'
        }).addTo(group);
        (data.stations || []).forEach(function (s) {
          L.circleMarker([s.lat, s.lng], {
            radius: 4, color: '#3b7bd8', weight: 2, fillColor: '#fff', fillOpacity: 1
          }).bindTooltip(s.name, { direction: 'top' }).addTo(group);
        });
      }

      if (data.fit !== false) view.fit(pts);
      return pts;
    };

    view.fit = function (pts) {
      if (!pts || !pts.length) return;
      if (pts.length === 1) { map.setView(pts[0], 14); return; }
      map.fitBounds(L.latLngBounds(pts), { padding: [34, 34], maxZoom: 15 });
    };

    view.center = function (lat, lng, zoom) { map.setView([lat, lng], zoom || map.getZoom()); };
    view.resize = function () { setTimeout(function () { map.invalidateSize(); }, 60); };

    view.setTile(Store.settings().tile);
    return view;
  }

  global.createMapView = createMapView;
})(window);
