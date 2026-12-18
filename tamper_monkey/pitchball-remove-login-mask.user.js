// ==UserScript==
// @name         Pitchball 去掉登录遮罩/强制跳转
// @namespace    https://smartodds.xyz/
// @version      1.1.0
// @description  去掉首页「请先登录后查看赛事数据」遮罩，并阻止未登录强制跳转 /login（部分接口仍可能要真实登录）
// @match        https://pitchball.cn/*
// @match        https://www.pitchball.cn/*
// @run-at       document-start
// @grant        none
// @icon         https://resource-static.cdn.bcebos.com/img/favicon.png
// ==/UserScript==

(function () {
    'use strict';

    if (document.documentElement && document.documentElement.dataset.tmPitchballNoLoginMask === '1') {
        return;
    }
    if (document.documentElement) {
        document.documentElement.dataset.tmPitchballNoLoginMask = '1';
    }

    var gateStyle = document.createElement('style');
    gateStyle.id = 'tm-pitchball-hide-login-gate';
    gateStyle.textContent = [
        '.relative.min-h-\\[calc\\(100vh-4rem\\)\\] > .absolute.inset-0.z-40 {',
        '  display: none !important;',
        '  pointer-events: none !important;',
        '}',
        'ul[class*="blur-[3px]"] {',
        '  filter: none !important;',
        '  opacity: 1 !important;',
        '  pointer-events: auto !important;',
        '  user-select: auto !important;',
        '}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(gateStyle);

    var PAGE_PATCH = String.raw`
(function () {
    'use strict';
    if (window.__tmPitchballLoginMaskPatched) return;
    window.__tmPitchballLoginMaskPatched = true;

    var AUTH_REDIRECT_SNIPPET = '!t&&!e?i(\`/login\`,{state:{from:a.pathname},replace:!0})';
    var AUTH_REDIRECT_DISABLED = '!1?i(\`/login\`,{state:{from:a.pathname},replace:!0})';
    var GATE_NEED_LOGIN_SNIPPET = 's=vA(n,r,i),c=!r&&!a';
    var GATE_NEED_LOGIN_DISABLED = 's=vA(n,r,i),c=!1';
    var LOGIN_GATE_TITLE = '请先登录后查看赛事数据';
    var LOGIN_PATH_RE = /^\\/(m\\/)?(login|register)(\\/|$)/;

    function pathFromUrl(url) {
        if (url == null || url === '') return location.pathname;
        try {
            return new URL(url, location.origin).pathname;
        } catch (err) {
            return '';
        }
    }

    function isLoginPath(url) {
        return LOGIN_PATH_RE.test(pathFromUrl(url));
    }

    function unwrapFrom(state) {
        if (!state || typeof state !== 'object') return null;
        if (typeof state.from === 'string') return state.from;
        if (state.usr && typeof state.usr.from === 'string') return state.usr.from;
        return null;
    }

    function installHistoryGuard() {
        ['pushState', 'replaceState'].forEach(function (method) {
            var orig = history[method].bind(history);
            history[method] = function (state, title, url) {
                if (isLoginPath(url)) {
                    var from = unwrapFrom(state);
                    var dest = from && from.startsWith('/') && !isLoginPath(from) ? from : '/';
                    return orig(state, title, dest);
                }
                return orig(state, title, url);
            };
        });

        var assign = window.Location && window.Location.prototype.assign;
        if (assign) {
            window.Location.prototype.assign = function (url) {
                if (isLoginPath(url)) {
                    return history.replaceState(null, '', '/');
                }
                return assign.call(this, url);
            };
        }

        var rep = window.Location && window.Location.prototype.replace;
        if (rep) {
            window.Location.prototype.replace = function (url) {
                if (isLoginPath(url)) {
                    return history.replaceState(null, '', '/');
                }
                return rep.call(this, url);
            };
        }

        if (isLoginPath(location.pathname)) {
            var q = new URLSearchParams(location.search).get('redirect');
            var initial = q && q.startsWith('/') && !isLoginPath(q) ? q : '/';
            history.replaceState(null, '', initial);
        }
    }

    function patchBundleSource(code) {
        if (!code) return code;
        var pairs = [
            [AUTH_REDIRECT_SNIPPET, AUTH_REDIRECT_DISABLED],
            [GATE_NEED_LOGIN_SNIPPET, GATE_NEED_LOGIN_DISABLED]
        ];
        for (var i = 0; i < pairs.length; i++) {
            var from = pairs[i][0];
            var to = pairs[i][1];
            if (code.indexOf(from) !== -1) {
                code = code.split(from).join(to);
            }
        }
        return code;
    }

    function installDomGateRemover() {
        function containsLoginGateText(el) {
            var text = el && el.textContent;
            return !!text && text.indexOf(LOGIN_GATE_TITLE) !== -1;
        }

        function unlockBlurredList(ul) {
            if (!ul || !ul.className || ul.className.indexOf('blur-[3px]') === -1) return;
            ul.className = ul.className
                .replace(/\\bpointer-events-none\\b/g, '')
                .replace(/\\bselect-none\\b/g, '')
                .replace(/blur-\\[3px\\]/g, '')
                .replace(/opacity-\\[[^\\]]+\\]/g, '')
                .replace(/\\s+/g, ' ')
                .trim();
        }

        function sweep() {
            var overlays = document.querySelectorAll('div.absolute.inset-0.z-40');
            for (var i = 0; i < overlays.length; i++) {
                if (containsLoginGateText(overlays[i])) {
                    overlays[i].remove();
                }
            }

            var nodes = document.querySelectorAll('div');
            for (var j = 0; j < nodes.length; j++) {
                var node = nodes[j];
                if (!containsLoginGateText(node)) continue;
                if (node.closest('div.absolute.inset-0.z-40')) continue;
                var cls = node.className || '';
                if (cls.indexOf('rounded-xl') !== -1 && cls.indexOf('border-primary') !== -1) {
                    node.remove();
                }
            }

            var lists = document.querySelectorAll('ul');
            for (var k = 0; k < lists.length; k++) {
                unlockBlurredList(lists[k]);
            }
        }

        sweep();
        var queued = false;
        function scheduleSweep() {
            if (queued) return;
            queued = true;
            requestAnimationFrame(function () {
                queued = false;
                sweep();
            });
        }

        if (document.documentElement) {
            new MutationObserver(scheduleSweep).observe(document.documentElement, {
                childList: true,
                subtree: true
            });
        }
        window.addEventListener('load', sweep);
    }

    function isMainModuleScript(el) {
        if (!el || el.tagName !== 'SCRIPT') return false;
        if (el.getAttribute('type') !== 'module') return false;
        var src = el.getAttribute('src') || '';
        return /\\/assets\\/index-[A-Za-z0-9_-]+\\.js(?:\\?|#|$)/.test(src);
    }

    function installModule-patcher() {
        var nativeAppend = Node.prototype.appendChild;
        var nativeInsert = Node.prototype.insertBefore;

        function intercept(parent, el, useInsert, before) {
            if (!isMainModuleScript(el)) {
                return useInsert
                    ? nativeInsert.call(parent, el, before)
                    : nativeAppend.call(parent, el);
            }

            var src = el.getAttribute('src');
            el.removeAttribute('src');
            el.removeAttribute('integrity');
            el.removeAttribute('crossorigin');

            fetch(src, { credentials: 'omit', cache: 'force-cache' })
                .then(function (resp) {
                    if (!resp.ok) throw new Error('fetch ' + src);
                    return resp.text();
                })
                .then(function (code) {
                    var patched = patchBundleSource(code);
                    var blob = new Blob([patched], { type: 'text/javascript' });
                    var blobUrl = URL.createObjectURL(blob);
                    el.setAttribute('src', blobUrl);
                    if (useInsert) {
                        nativeInsert.call(parent, el, before);
                    } else {
                        nativeAppend.call(parent, el);
                    }
                })
                .catch(function () {
                    el.setAttribute('src', src);
                    if (useInsert) {
                        nativeInsert.call(parent, el, before);
                    } else {
                        nativeAppend.call(parent, el);
                    }
                });

            return el;
        }

        Node.prototype.appendChild = function (el) {
            if (isMainModuleScript(el)) {
                return intercept(this, el, false);
            }
            return nativeAppend.call(this, el);
        };

        Node.prototype.insertBefore = function (el, before) {
            if (isMainModuleScript(el)) {
                return intercept(this, el, true, before);
            }
            return nativeInsert.call(this, el, before);
        };
    }

    installHistoryGuard();
    installModule-patcher();
    installDomGateRemover();
})();
`;

    function injectIntoPage(code) {
        var script = document.createElement('script');
        script.textContent = code;
        var root = document.documentElement || document.head || document.body;
        if (root) {
            root.appendChild(script);
            script.remove();
        }
    }

    injectIntoPage(PAGE_PATCH);
})();