/* document-start：硬拦截 JS 整页导航（location.assign/replace/href/reload）
 * 仅当 window.__htyAllowPageNav === true 时放行（用户手动选场等）。
 * 不拦截：用户真实点击 <a>、站点 history.pushState SPA。
 */
(function () {
  'use strict';
  var FLAG = '__htyAllowPageNav';
  try {
    if (typeof window[FLAG] === 'undefined') window[FLAG] = false;
  } catch (e) { /* ignore */ }

  function blocked(kind, url) {
    try {
      console.error('[hty-inplay] 硬拦截整页导航', kind, url || '', (new Error()).stack);
    } catch (e2) { /* ignore */ }
  }

  function isAllowed() {
    try {
      return !!window[FLAG];
    } catch (e) {
      return false;
    }
  }

  try {
    var proto = Location.prototype;
    ['assign', 'replace'].forEach(function (name) {
      var orig = proto[name];
      if (typeof orig !== 'function' || orig.__htyNavPatched) return;
      var wrapped = function (url) {
        if (!isAllowed()) {
          blocked(name, url);
          return;
        }
        return orig.call(this, url);
      };
      wrapped.__htyNavPatched = true;
      proto[name] = wrapped;
    });

    var origReload = proto.reload;
    if (typeof origReload === 'function' && !origReload.__htyNavPatched) {
      var wrappedReload = function () {
        if (!isAllowed()) {
          blocked('reload');
          return;
        }
        return origReload.apply(this, arguments);
      };
      wrappedReload.__htyNavPatched = true;
      proto.reload = wrappedReload;
    }

    var desc = Object.getOwnPropertyDescriptor(proto, 'href');
    if (desc && desc.set && !desc.set.__htyNavPatched) {
      var origSet = desc.set;
      var origGet = desc.get;
      var newSet = function (v) {
        if (!isAllowed()) {
          blocked('href', v);
          return;
        }
        return origSet.call(this, v);
      };
      newSet.__htyNavPatched = true;
      Object.defineProperty(proto, 'href', {
        configurable: true,
        enumerable: !!desc.enumerable,
        get: origGet,
        set: newSet,
      });
    }
    console.log('[hty-inplay] document-start：整页导航硬拦截已启用（仅用户选场可放行）');
  } catch (e) {
    try {
      console.warn('[hty-inplay] document-start 硬拦截安装失败', e);
    } catch (e2) { /* ignore */ }
  }
})();

/* document-start：禁止页面把日志 POST 到 telemetry.* /v1/logs（XHR / fetch / sendBeacon） */
(function () {
  'use strict';
  var w = (typeof unsafeWindow !== 'undefined' && unsafeWindow) ? unsafeWindow : window;
  if (!w || w.__htyBlockLogUpload) return;
  try { w.__htyBlockLogUpload = true; } catch (e) { return; }

  function isLogUpload(url) {
    var raw = '';
    try {
      if (url && typeof url === 'object' && typeof url.url === 'string') raw = url.url;
      else raw = String(url == null ? '' : url);
    } catch (e) { return false; }
    if (!raw) return false;
    try {
      var u = new w.URL(raw, w.location.href);
      var host = String(u.hostname || '').toLowerCase();
      var path = String(u.pathname || '').toLowerCase().replace(/\/+$/, '');
      return host.indexOf('telemetry.') === 0 && path === '/v1/logs';
    } catch (e2) {
      return /https?:\/\/telemetry\.[^/\s]+\/v1\/logs(?:[/?#]|$)/i.test(raw);
    }
  }

  var lastNote = 0;
  function note(url) {
    var now = Date.now();
    if (now - lastNote < 8000) return;
    lastNote = now;
    try { console.info('[hty-inplay] 已拦截日志上传', String(url || '')); } catch (e) { /* ignore */ }
  }

  var sinkUrl = '';
  function logSink() {
    if (sinkUrl) return sinkUrl;
    try {
      sinkUrl = w.URL.createObjectURL(new w.Blob(['{}'], { type: 'application/json' }));
    } catch (e) {
      sinkUrl = '';
    }
    return sinkUrl;
  }

  try {
    var XHR = w.XMLHttpRequest;
    if (XHR && XHR.prototype && XHR.prototype.open && !XHR.prototype.open.__htyBlockLogs) {
      var origOpen = XHR.prototype.open;
      var origSend = XHR.prototype.send;
      var wrappedOpen = function (method, url) {
        if (isLogUpload(url)) {
          this.__htyBlockLogs = true;
          this.__htyBlockLogsUrl = String(url || '');
          note(url);
          var sink = logSink();
          if (sink) return origOpen.call(this, 'GET', sink);
          return origOpen.call(this, method || 'GET', String(url || ''));
        }
        this.__htyBlockLogs = false;
        return origOpen.apply(this, arguments);
      };
      wrappedOpen.__htyBlockLogs = true;
      XHR.prototype.open = wrappedOpen;
      XHR.prototype.send = function (body) {
        if (this.__htyBlockLogs) {
          if (logSink()) return origSend.call(this, null);
          var xhr = this;
          setTimeout(function () {
            try { xhr.abort(); } catch (e) { /* ignore */ }
          }, 0);
          return;
        }
        return origSend.apply(this, arguments);
      };
    }
  } catch (e) { /* ignore */ }

  try {
    if (typeof w.fetch === 'function' && !w.fetch.__htyBlockLogs) {
      var origFetch = w.fetch;
      var wrappedFetch = function (input, init) {
        var url = input;
        try {
          if (typeof Request !== 'undefined' && input instanceof Request) url = input.url;
          else if (input && typeof input === 'object' && typeof input.url === 'string') url = input.url;
          else url = input;
        } catch (e) { url = input; }
        if (isLogUpload(url)) {
          note(url);
          try {
            return Promise.resolve(new w.Response('{}', {
              status: 200,
              statusText: 'OK',
              headers: { 'Content-Type': 'application/json' },
            }));
          } catch (e2) {
            return Promise.resolve(new Response('{}', { status: 200 }));
          }
        }
        return origFetch.apply(this, arguments);
      };
      wrappedFetch.__htyBlockLogs = true;
      w.fetch = wrappedFetch;
    }
  } catch (e) { /* ignore */ }

  try {
    var navProto = w.Navigator && w.Navigator.prototype;
    var beaconHost = navProto && typeof navProto.sendBeacon === 'function' ? navProto : w.navigator;
    if (beaconHost && typeof beaconHost.sendBeacon === 'function' && !beaconHost.sendBeacon.__htyBlockLogs) {
      var origBeacon = beaconHost.sendBeacon;
      var wrappedBeacon = function (url, data) {
        if (isLogUpload(url)) {
          note(url);
          return true;
        }
        return origBeacon.apply(this, arguments);
      };
      wrappedBeacon.__htyBlockLogs = true;
      beaconHost.sendBeacon = wrappedBeacon;
    }
  } catch (e) { /* ignore */ }

  try {
    console.log('[hty-inplay] document-start：日志上传已拦截（telemetry */v1/logs）');
  } catch (e) { /* ignore */ }
})();
