/* 出去丸 · 本地数据存储 & 通用工具 */
(function (global) {
  'use strict';

  var KEY = 'chuquwan.db.v2';

  var DEFAULT_SETTINGS = {
    tile: 'amap',         // osm | amap | none（国内默认高德瓦片，显示更快）
    amapKey: '205b3404fe54598ec7e9a683bef81ad9',   // 内置高德 Web 服务 Key，装好即用
    useAmap: true,
    aiBase: '',
    aiModel: '',
    aiKey: '',
    useAI: false,
    cityName: '',
    updateBase: ''
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  var Store = {
    db: null,

    defaults: function () {
      var seed = global.WUHAN_DATA || global.DEMO_DATA;
      var db = {
        version: 2,
        activeId: seed.id,
        cities: [clone(seed)],
        settings: clone(DEFAULT_SETTINGS),
        feedback: {},
        profile: { name: '', avatar: '' },
        updatedAt: new Date().toISOString()
      };
      return db;
    },

    load: function () {
      var db = null;
      try {
        var raw = localStorage.getItem(KEY);
        if (raw) db = JSON.parse(raw);
      } catch (e) { db = null; }
      if (!db || !db.cities || !db.cities.length) db = this.defaults();
      // 兼容：补齐字段
      db.settings = Object.assign({}, DEFAULT_SETTINGS, db.settings || {});
      // 内置 Key 优先，保证换了新 Key 后所有设备都跟着生效
      if (DEFAULT_SETTINGS.amapKey) db.settings.amapKey = DEFAULT_SETTINGS.amapKey;
      else if (!db.settings.amapKey) db.settings.amapKey = '';
      db.feedback = db.feedback || {};
      db.profile = Object.assign({ name: '', avatar: '' }, db.profile || {});
      db.cities.forEach(function (c) {
        c.places = c.places || [];
        c.center = c.center || { lat: 31.2304, lng: 121.4737 };
        c.city = c.city || '';
      });
      if (!db.cities.some(function (c) { return c.id === db.activeId; })) db.activeId = db.cities[0].id;

      // 内置地图（武汉）换新后，从旧版本升级上来的用户自动换成新数据；
      // 自己解锁 / 导入的城市不动
      var seed = global.WUHAN_DATA || global.DEMO_DATA;
      if (seed && seed.id) {
        var si = -1;
        db.cities.forEach(function (c, i) { if (c.id === seed.id) si = i; });
        if (si >= 0) {
          var old = db.cities[si];
          var hasBrands = old.places.some(function (p) { return p.brands && p.brands.length; });
          if (!hasBrands) db.cities[si] = clone(seed);
        }
      }
      this.db = db;
      return db;
    },

    save: function () {
      this.db.updatedAt = new Date().toISOString();
      try {
        localStorage.setItem(KEY, JSON.stringify(this.db));
        return true;
      } catch (e) {
        return false;
      }
    },

    active: function () {
      var db = this.db;
      return db.cities.filter(function (c) { return c.id === db.activeId; })[0] || db.cities[0];
    },

    setActive: function (id) {
      this.db.activeId = id;
      this.save();
    },

    upsertCity: function (city) {
      var i = this.db.cities.findIndex(function (c) { return c.id === city.id; });
      if (i >= 0) this.db.cities[i] = city; else this.db.cities.push(city);
      this.db.activeId = city.id;
      this.save();
    },

    // 同一座城市的数据永久合并，而不是重复新建
    mergeCity: function (city) {
      var exist = null;
      for (var i = 0; i < this.db.cities.length; i++) {
        var c = this.db.cities[i];
        if (c.city && city.city && c.city === city.city && c.source !== 'demo') { exist = c; break; }
      }
      if (!exist) {
        this.upsertCity(city);
        return false;
      }
      var byName = {};
      exist.places.forEach(function (p) { byName[p.name] = p; });
      (city.places || []).forEach(function (p) {
        var old = byName[p.name];
        if (old) {
          if (p.lat && p.lng) { old.lat = p.lat; old.lng = p.lng; }
          if (p.malls && p.malls.length) old.malls = p.malls;
          if (p.metro) old.metro = p.metro;
          if (p.address) old.address = p.address;
        } else {
          exist.places.push(p);
        }
      });
      if (city.metro && city.metro.lines && city.metro.lines.length) exist.metro = city.metro;
      exist.name = city.name || exist.name;
      exist.updatedAt = new Date().toISOString();
      this.db.activeId = exist.id;
      this.save();
      return true;
    },

    removeCity: function (id) {      this.db.cities = this.db.cities.filter(function (c) { return c.id !== id; });
      if (!this.db.cities.length) this.db = this.defaults();
      if (!this.db.cities.some(function (c) { return c.id === this.db.activeId; }.bind(this))) {
        this.db.activeId = this.db.cities[0].id;
      }
      this.save();
    },

    settings: function (patch) {
      if (patch) {
        Object.assign(this.db.settings, patch);
        this.save();
      }
      return this.db.settings;
    },

    /* 头像与昵称 */
    setProfile: function (patch) {
      this.db.profile = Object.assign(this.db.profile || {}, patch);
      this.save();
    },

    /* 地点评价：阴阳师 / 想要的卡 / 是否有人干预 / 星级 */
    fbKey: function (cityId, placeId) { return cityId + '|' + placeId; },

    feedback: function (cityId, placeId) {
      return this.db.feedback[this.fbKey(cityId, placeId)] || null;
    },

    setFeedback: function (cityId, placeId, fb) {
      this.db.feedback[this.fbKey(cityId, placeId)] = Object.assign({ at: Date.now() }, fb);
      this.save();
    },

    clearFeedback: function (cityId, placeId) {
      delete this.db.feedback[this.fbKey(cityId, placeId)];
      this.save();
    },

    /* 门店评价：九木 / 三福 / KKV 这类具体店铺单独打分 */
    brandFbKey: function (cityId, placeId, mallKey) {
      return cityId + '|' + placeId + '|' + mallKey;
    },

    brandFeedback: function (cityId, placeId, mallKey) {
      return this.db.feedback[this.brandFbKey(cityId, placeId, mallKey)] || null;
    },

    setBrandFeedback: function (cityId, placeId, mallKey, fb) {
      this.db.feedback[this.brandFbKey(cityId, placeId, mallKey)] = Object.assign({ at: Date.now() }, fb);
      this.save();
    },

    clearBrandFeedback: function (cityId, placeId, mallKey) {
      delete this.db.feedback[this.brandFbKey(cityId, placeId, mallKey)];
      this.save();
    },

    /* 这站名下所有门店里的最高星级，用来把打了高分的站顶到前面 */
    bestBrandStars: function (cityId, placeId) {
      var prefix = cityId + '|' + placeId + '|';
      var best = 0;
      for (var k in this.db.feedback) {
        if (k.indexOf(prefix) !== 0) continue;
        var s = (this.db.feedback[k] || {}).stars || 0;
        if (s > best) best = s;
      }
      return best;
    },

    reset: function () {
      this.db = this.defaults();
      this.save();
    }
  };

  /* ---------- 地理 & 格式化 ---------- */
  var R = 6371000;
  function rad(d) { return d * Math.PI / 180; }

  var Geo = {
    distance: function (a, b) {
      if (!a || !b) return Infinity;
      var dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
      var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
      return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
    },
    // 按城市或全局坐标校验
    normalize: function (lat, lng) {
      lat = parseFloat(lat); lng = parseFloat(lng);
      if (!isFinite(lat) || !isFinite(lng)) return null;
      if (lat < 3 || lat > 54 || lng < 73 || lng > 136) return null;
      return { lat: lat, lng: lng };
    }
  };

  var Fmt = {
    dist: function (m) {
      if (!isFinite(m)) return '—';
      if (m < 1000) return Math.round(m / 10) * 10 + ' 米';
      return (m / 1000).toFixed(m < 10000 ? 1 : 0) + ' 公里';
    },
    dur: function (min) {
      if (!isFinite(min)) return '—';
      if (min < 1) return '不到 1 分钟';
      min = Math.round(min);
      if (min < 60) return min + ' 分钟';
      var h = Math.floor(min / 60), m = min % 60;
      return h + ' 小时' + (m ? ' ' + m + ' 分' : '');
    },
    money: function (y) {
      if (!isFinite(y)) return '—';
      return '¥' + (Math.round(y * 10) / 10);
    },
    clock: function (min) {
      var d = new Date(Date.now() + min * 60000);
      return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    },
    escape: function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }
  };

  global.Store = Store;
  global.Geo = Geo;
  global.Fmt = Fmt;
})(window);
