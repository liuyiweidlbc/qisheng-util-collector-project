// ==UserScript==
// @name         HTY足球页只留足球
// @namespace    https://smartodds.xyz/
// @version      1.0.0
// @description  只在足球滚球/即将开赛的单场页去掉真人荷官、彩票和聊天室。比分、盘口、投注单保留。
// @include      /^https:\/\/[\w-]*hty[\w-]*\.(app|com)\/sportEvents\/(?:inplay|incoming)\/football\/match\/\d+/
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    if (!/\/sportEvents\/(?:inplay|incoming)\/football\/match\/\d+/i.test(location.pathname)) return;
    if (document.documentElement && document.documentElement.dataset.tmHtyFootballOnly === '1') return;
    if (document.documentElement) document.documentElement.dataset.tmHtyFootballOnly = '1';

    var DROP_SEL = [
        '[data-testid="CasinoHeader"]',
        '[data-testid="casino-pk-header"]',
        '[data-testid^="casino-pk-header-"]',
        '[data-testid="pk-live-good-road-screen"]',
        '[data-testid^="PKLive"]',
        '[data-testid="PkLivePopupEntryButton"]',
        '[data-testid="chatroom"]',
        '[data-testid="main-nav-chatroom"]',
        '[data-testid^="chatroom-"]',
        '[data-testid^="v4-exhaustive-chatroom-"]',
        '.lottery-game-main'
    ].join(',');

    var style = document.createElement('style');
    style.id = 'tm-hty-football-only';
    style.textContent = DROP_SEL + '{display:none!important}';
    (document.head || document.documentElement).appendChild(style);

    // 彩票入口是独立脚本，足球盘用不到。挡掉后不再挂轮询。
    var srcDesc = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, 'src');
    if (srcDesc && srcDesc.set) {
        Object.defineProperty(HTMLScriptElement.prototype, 'src', {
            configurable: true,
            enumerable: srcDesc.enumerable,
            get: function () {
                return srcDesc.get.call(this);
            },
            set: function (value) {
                if (/\/lottery\/enter\.js(\?|#|$)/i.test(String(value || ''))) return;
                srcDesc.set.call(this, value);
            }
        });
    }

    function holdsFootball(el) {
        return !!(el && el.querySelector && el.querySelector(
            '[data-testid="ExhaustiveFootballHeader"],button[data-testid^="oddsBtn-"]'
        ));
    }

    function removalTarget(el) {
        if (!el || el.nodeType !== 1) return null;
        var sheet = el.closest && el.closest('div.fixed.bottom-0');
        if (sheet && !holdsFootball(sheet)) return sheet;
        var hidden = el.closest && el.closest('.hidden');
        if (hidden && !holdsFootball(hidden)) return hidden;
        if (holdsFootball(el)) return null;
        return el;
    }

    function sweep() {
        var nodes = document.querySelectorAll(DROP_SEL);
        for (var i = 0; i < nodes.length; i++) {
            var target = removalTarget(nodes[i]);
            if (target && target.isConnected) target.remove();
        }
    }

    var queued = false;
    function scheduleSweep() {
        if (queued) return;
        queued = true;
        var runner = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
        runner(function () {
            queued = false;
            sweep();
        });
    }

    function nodeHits(node) {
        if (!node || node.nodeType !== 1) return false;
        if (node.matches && node.matches(DROP_SEL)) return true;
        return !!(node.querySelector && node.querySelector(DROP_SEL));
    }

    var observer = new MutationObserver(function (records) {
        for (var i = 0; i < records.length; i++) {
            var added = records[i].addedNodes;
            for (var j = 0; j < added.length; j++) {
                if (nodeHits(added[j])) {
                    scheduleSweep();
                    return;
                }
            }
        }
    });

    function attach() {
        var root = document.documentElement;
        if (!root) return;
        observer.observe(root, { childList: true, subtree: true });
        sweep();
    }

    if (document.documentElement) attach();
    else document.addEventListener('DOMContentLoaded', attach, { once: true });
})();
