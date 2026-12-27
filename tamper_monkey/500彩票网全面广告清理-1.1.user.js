// ==UserScript==
// @name         500彩票网全面广告清理
// @namespace    http://tampermonkey.net/
// @version      1.9.226
// @run-at       document-start
// @description  删除500彩票网分析页面中的特定广告图片行、轮播图和悬浮广告；数据分析(shuju)交战历史赛果条+盘路条、欧赔实时(相对初盘升降)、亚盘初盘/实时终盘、快捷筛选、主客相同两态(同联=home2仅本联赛；全联=home2全联赛；优先.zhu)、相同赛事再点恢复全部、复制盘口同切换、复制表格(当前可见行同格式)；联赛勾选后重填欧赔/备注/亚盘；点击勾选框旁文字等同点击勾选框；盘路堆叠段等高；近期战绩「同联赛」默认开启且保持10场+左侧赛果序列；主客场块置顶、近期战绩表/图下移；近期战绩/主客场表亚盘列开关(默认关，不影响交战史)；队名定宽省略悬停全称；目标队主场胜左边框/客场胜右边框；主客场「主场/客场」下拉改精致按钮组+6/10场单按钮切换（场次两侧同步）；任一点击六表同联赛同步；交战列表头语义定位兼容登录多列；隐藏原生平均欧指/亚盘/盘路/大小/盘口列；交战史主客队名加宽；战绩表队名超长省略、亚盘定宽三列对齐不溢出；包含本场补齐本场行列格；澳门无亚盘时用马会(cid=122)补初盘/实时；腾讯云人机校验页自动勾选「确认你是真人」；2026改版(shuju-v2)交战史留在卡片内横向滚动、目录固定在视口右下角、全部赛事按钮留在表格右侧、战绩卡沿用新版网格；去掉右侧1388新人礼包/下载APP/客服悬浮条；胜平负保持方块，只用源站三色（胜#FA5252/#FFECE8、平#49BB63/#E8FFEA、负#1D7DDF/#E8F7FF）；主客场联赛勾选独占一行，主场/客场/方块条/按钮同一行；同联主客/全联主客先取全量再按队名筛，表格只显示场次下拉所选条数（默认6条）；战绩胜率旁用灰色小字显示不败率，避免和红色胜率抢读；赛前杯赛排名标主/客；左侧联赛积分榜本场主客分行上色（名次旁标主/客，不挤换行）；国际足联排名变化红升绿降并加箭头
// @author       YourName
// @match        https://odds.500.com/fenxi/*
// @match        https://www.odds.500.com/fenxi/*
// @match        http://localhost:*/proxy/w500/fenxi/*
// @match        http://127.0.0.1:*/proxy/w500/fenxi/*
// @include      /^https?:\/\/[^/]+\/proxy\/w500\/fenxi(\/|$|\?|#)/
// @match        http://qisheng1.xyz/proxy/w500/fenxi/*
// @match        http://www.qisheng1.xyz/proxy/w500/fenxi/*
// @match        http://*.qisheng.xyz/proxy/w500/fenxi/*
// @match        http://smartodds.xyz/proxy/w500/fenxi/*
// @match        http://socbet.xyz/proxy/w500/fenxi/*
// @match        https://turing.captcha.qcloud.com/*
// @match        https://ca.turing.captcha.qcloud.com/*
// @match        https://*.captcha.qcloud.com/*
// @match        https://t.captcha.qq.com/*
// @match        https://ssl.captcha.qq.com/*
// @match        https://captcha.gtimg.com/*
// @include      /^https?:\/\/(www\.)?odds\.500\.com\/fenxi(\/|$|\?|#)/
// @match        https://live.500.com/
// @match        https://live.500.com/*
// @match        http://live.500.com/
// @match        http://live.500.com/*
// @match        https://liansai.500.com/*
// @match        http://liansai.500.com/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';
    if (document.documentElement && document.documentElement.dataset.tm500FenxiBoot === '1') return;
    if (document.documentElement) document.documentElement.dataset.tm500FenxiBoot = '1';

    const LIANSAI_ROUND_GLOBAL_KEY = 'tm500-liansai-round-global';
    const LIANSAI_PENDING_GOTO_KEY = 'tm500-liansai-pending-goto';
    const LIANSAI_PENDING_ROUND = 'tm500-liansai-pending-round:v1';

    /** 站点 roundPage 用 span:eq(0)，胜平负条等 span 会抢目标；只写入 lcol_hd_lun。 */
    function tm500LiansaiRoundTypeStr(type) {
        if (type === 'group') return '组';
        if (type === 'bout') return '圈';
        return '轮';
    }

    function tm500LiansaiRenderRoundPage(now, len, type) {
        if (!len) return false;
        const lun = document.querySelector('#season_match_round > span.lcol_hd_lun');
        if (!lun || typeof allRounds === 'undefined' || !allRounds.length) return false;
        const typeStr = tm500LiansaiRoundTypeStr(type);
        let i = -1;
        let j;
        for (j = 0; j < allRounds.length; j++) {
            if (~~allRounds[j] === ~~now) {
                i = j;
                break;
            }
        }
        const alen = allRounds.length;
        let html;
        if (i === 0) {
            html = '<span class="itm_lun">第' + now + typeStr + '</span> <a class="on" href="javascript:void(0)" stat="next">下一' + typeStr + '</a>';
        } else if (i === alen - 1) {
            html = '<a class="on" href="javascript:void(0)" stat="prev">上一' + typeStr + '</a><span class="itm_lun">第' + now + typeStr + '</span>';
        } else if (i > 0) {
            html = '<a class="on" href="javascript:void(0)" stat="prev">上一' + typeStr + '</a><span class="itm_lun">第' + now + typeStr + '</span><a class="on" href="javascript:void(0)" stat="next">下一' + typeStr + '</a>';
        } else {
            html = '<span class="itm_lun">第' + now + typeStr + '</span>';
        }
        lun.innerHTML = html;
        return true;
    }

    function tm500LiansaiAfterRoundPageUi() {
        if (typeof repairLiansaiRoundDom === 'function') repairLiansaiRoundDom();
        if (typeof ensureLiansaiSeasonButtons === 'function') ensureLiansaiSeasonButtons();
        if (typeof markLiansaiRoundPicker === 'function') markLiansaiRoundPicker();
        if (typeof syncLiansaiRoundPopupActive === 'function') syncLiansaiRoundPopupActive();
    }

    function tm500LiansaiInstallRoundPagePatch() {
        if (!window.matchObj || matchObj.__tm500RoundPageReplaced) return;
        matchObj.roundPage = function(now, len, type) {
            const t = type || (typeof roundType !== 'undefined' ? roundType : 'round');
            tm500LiansaiRenderRoundPage(now, len, t);
            tm500LiansaiAfterRoundPageUi();
        };
        matchObj.__tm500RoundPageReplaced = 1;
    }

    (function armLiansaiMatchObjRunEarly() {
        if (!/(^|\.)liansai\.500\.com$/i.test(location.hostname)) return;
        if (!/^\/zuqiu-\d+(\/|$)/.test(location.pathname)) return;
        function liansaiLeagueRoundKeyEarly() {
            const name = (typeof _lname !== 'undefined' && _lname) ? String(_lname).trim() : '';
            if (name) return 'tm500-liansai-round:' + name;
            const m = location.pathname.match(/\/zuqiu-\d+/);
            return 'tm500-liansai-round:' + (m ? m[0] : 'default');
        }
        function readGotoRoundEarly() {
            try {
                const g = sessionStorage.getItem(LIANSAI_PENDING_GOTO_KEY);
                if (g) return String(g).trim();
                const pending = sessionStorage.getItem(LIANSAI_PENDING_ROUND + ':' + liansaiLeagueRoundKeyEarly());
                if (pending) return String(pending).trim();
            } catch (e) { /* ignore */ }
            const hm = location.hash.match(/^#tm500r-([^&]+)$/);
            if (hm) {
                try {
                    return decodeURIComponent(hm[1]);
                } catch (e2) {
                    return hm[1];
                }
            }
            try {
                return localStorage.getItem(liansaiLeagueRoundKeyEarly()) ||
                    localStorage.getItem(LIANSAI_ROUND_GLOBAL_KEY) ||
                    sessionStorage.getItem(liansaiLeagueRoundKeyEarly()) || '';
            } catch (e3) {
                return '';
            }
        }
        function liansaiCapRoundToSeasonProgressEarly(roundStr) {
            if (!roundStr || typeof nowRound === 'undefined') return roundStr;
            const pick = parseInt(String(roundStr), 10);
            const nr = parseInt(String(nowRound), 10);
            if (!isFinite(pick) || !isFinite(nr) || pick <= nr) return String(roundStr);
            if (typeof allRounds === 'undefined' || !allRounds.length) return String(nr);
            let best = allRounds[0];
            let i;
            for (i = 0; i < allRounds.length; i++) {
                if (allRounds[i] <= nr) best = allRounds[i];
            }
            return String(best);
        }
        function applyLiansaiPersistedRoundEarly() {
            const saved = readGotoRoundEarly();
            const pick = saved ? resolveRoundEarly(saved) : '';
            if (!pick || !window.matchObj) return;
            const lab = document.querySelector('#season_match_round .itm_lun');
            const labN = lab && String(lab.textContent || '').match(/(\d+)/);
            if (labN && String(labN[1]) === pick &&
                document.documentElement.dataset.tm500LiansaiAjaxFor === pick) {
                return;
            }
            matchObj.num = pick;
            if (typeof matchObj.roundPage === 'function') {
                matchObj.roundPage(matchObj.num, matchObj.count, typeof roundType !== 'undefined' ? roundType : 'round');
            }
            if (typeof matchObj.ajax === 'function') {
                matchObj.__tm500ApplyingRound = true;
                matchObj.ajax(matchObj.num);
                setTimeout(function() {
                    matchObj.__tm500ApplyingRound = false;
                }, 600);
            }
            if (document.documentElement) {
                document.documentElement.dataset.tm500LiansaiAjaxFor = pick;
            }
        }
        function resolveRoundEarly(target) {
            if (typeof allRounds === 'undefined' || !allRounds.length) return '';
            const want = parseInt(String(target), 10);
            if (!isFinite(want)) {
                return liansaiCapRoundToSeasonProgressEarly(String(allRounds[allRounds.length - 1]));
            }
            let i;
            for (i = 0; i < allRounds.length; i++) {
                if (String(allRounds[i]) === String(target)) {
                    return liansaiCapRoundToSeasonProgressEarly(String(allRounds[i]));
                }
            }
            let pick = allRounds[0];
            for (i = 0; i < allRounds.length; i++) {
                if (allRounds[i] <= want) pick = allRounds[i];
            }
            return liansaiCapRoundToSeasonProgressEarly(String(pick));
        }
        const iv = setInterval(function() {
            if (!window.matchObj || typeof matchObj.run !== 'function') return;
            if (matchObj.__tm500RunHookEarly) {
                clearInterval(iv);
                return;
            }
            matchObj.__tm500RunHookEarly = 1;
            tm500LiansaiInstallRoundPagePatch();
            const origRun = matchObj.run;
            matchObj.run = function() {
                const saved = readGotoRoundEarly();
                const pick = saved ? resolveRoundEarly(saved) : '';
                if (pick) matchObj.num = pick;
                origRun.call(matchObj);
                if (pick) {
                    applyLiansaiPersistedRoundEarly();
                }
            };
            clearInterval(iv);
            if (document.querySelector && document.querySelector('#season_match_round .itm_lun')) {
                applyLiansaiPersistedRoundEarly();
            }
        }, 8);
    })();

    function fenxiSiteOrigin() {
        const origin = location.origin || (location.protocol + '//' + location.host);
        if (/\/proxy\/w500(\/|$)/.test(location.pathname)) return origin + '/proxy/w500';
        return origin;
    }

    function isJiaozhanAjaxBlocked() {
        return document.documentElement.dataset.tm500JzAjax567 === '1';
    }

    function markJiaozhanAjaxBlocked() {
        document.documentElement.dataset.tm500JzAjax567 = '1';
    }

    // 配置参数
    const config = {
        // 要删除的表格行图片
        tableRowImg: "https://tradeimg.500.com/upimages/wap/img/20250523175956500.png",
        // 要删除的轮播图图片
        bannerImg: "https://tradeimg.500.com/upimages/wap/img/20250523171952490.png",
        // 要删除的悬浮广告图片
        floatImg: "https://tradeimg.500.com/upimages/wap/img/20250430124427006.png",
        // 检查间隔(毫秒)
        checkInterval: 1000
    };

    const JZ_STYLE_ID = 'tm500-jz-quick-style-168';
    const JZ_WRAP_ID = 'tm500-jz-quick-filters';
    /** 快捷按钮相对表格右缘外推的间距（避免与表格可点区域重叠） */
    const JZ_LEFT_GAP = 16;
    /** 快捷按钮相对表格顶部的下移像素（略低于表头对齐线） */
    const JZ_TOP_OFFSET = 42;

    function isShujuFenxiPage() {
        return /fenxi\/shuju-\d+\.shtml/i.test(location.pathname) ||
            /fenxi\/shuju-\d+\.shtml/i.test(location.href);
    }

    function isTouzhuFenxiPage() {
        return /fenxi\/touzhu-\d+\.shtml/i.test(location.pathname) ||
            /fenxi\/touzhu-\d+\.shtml/i.test(location.href);
    }

    /** 2026-11 数据分析改版：body.shuju-v2，内容卡约 1000–1200px，右侧目录 */
    function isShujuV2Layout() {
        if (!document.body) return false;
        if (document.body.classList.contains('shuju-v2')) return true;
        if (document.body.classList.contains('odds-analysis-v2')) return true;
        return !!document.querySelector('.shuju-section-nav');
    }

    function isTencentCaptchaFrameHost() {
        return /(^|\.)((ca\.)?turing\.captcha\.qcloud\.com|captcha\.qcloud\.com|captcha\.qq\.com|ssl\.captcha\.qq\.com|t\.captcha\.qq\.com|captcha\.gtimg\.com)$/i
            .test(location.hostname);
    }

    function getPagePlainText() {
        const parts = [
            document.title || '',
            (document.body && document.body.innerText) || '',
            (document.documentElement && document.documentElement.innerText) || ''
        ];
        return parts.join('\n');
    }

    function isTencentHumanVerifyPage() {
        if (isTencentCaptchaFrameHost()) return true;
        if (document.getElementById('team_zhanji_1') || document.getElementById('team_jiaozhan')) return false;
        const t = getPagePlainText();
        if (/确认你是真人/.test(t)) return true;
        if (/正在验证连接安全性/.test(t)) return true;
        if (/Tencent Cloud Captcha/i.test(t)) return true;
        if (document.querySelector(
            'iframe[src*="captcha.qcloud.com"],iframe[src*="captcha.qq.com"],iframe[src*="turing.captcha"],iframe[src*="captcha.gtimg.com"]'
        )) return true;
        return false;
    }

    function clickLikeUser(el) {
        if (!el || el.nodeType !== 1) return;
        try {
            const r = el.getBoundingClientRect();
            const x = r.left + Math.max(r.width / 2, 8);
            const y = r.top + Math.max(r.height / 2, 8);
            const opts = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, buttons: 1 };
            ['pointerover', 'mouseover', 'pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(function(type) {
                try {
                    el.dispatchEvent(new MouseEvent(type, opts));
                } catch (eEv) {}
            });
            if (typeof el.click === 'function') el.click();
            if (el.tagName === 'INPUT' && el.type === 'checkbox' && !el.checked) {
                el.checked = true;
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        } catch (eClick) {}
    }

    function collectTencentHumanCheckTargets(root) {
        const doc = root || document;
        const out = [];
        const seen = [];
        function add(el) {
            if (!el || el.nodeType !== 1) return;
            if (seen.indexOf(el) >= 0) return;
            seen.push(el);
            out.push(el);
        }
        let i;
        const boxes = doc.querySelectorAll('input[type="checkbox"], [role="checkbox"]');
        for (i = 0; i < boxes.length; i++) add(boxes[i]);
        const nodes = doc.querySelectorAll('label, span, div, a, button, p, i, em, strong, b, td, li');
        for (i = 0; i < nodes.length; i++) {
            const el = nodes[i];
            const t = (el.textContent || '').replace(/\s+/g, '');
            if (t.indexOf('确认你是真人') === -1) continue;
            if (t.length > 40) continue;
            add(el);
            if (el.parentElement) add(el.parentElement);
            const inner = el.querySelector('input[type="checkbox"], [role="checkbox"]');
            if (inner) add(inner);
            if (el.htmlFor) {
                const linked = doc.getElementById(el.htmlFor);
                if (linked) add(linked);
            }
        }
        const extra = doc.querySelectorAll(
            '#tlgc-check-box, #tcaptcha_transform_dy, .tlgc-checkbox, .tcaptcha-checkbox, .tc-checkbox,' +
            '[class*="tcaptcha"][class*="check"], [id*="tcaptcha"][id*="check"]'
        );
        for (i = 0; i < extra.length; i++) add(extra[i]);
        return out;
    }

    function tryClickTencentHumanCheckbox(root) {
        const doc = root || document;
        const targets = collectTencentHumanCheckTargets(doc);
        let i;
        let n = 0;
        for (i = 0; i < targets.length; i++) {
            const el = targets[i];
            if (el.disabled) continue;
            if (el.tagName === 'INPUT' && el.type === 'checkbox' && el.checked) continue;
            clickLikeUser(el);
            n++;
        }
        const iframes = doc.querySelectorAll('iframe');
        for (i = 0; i < iframes.length; i++) {
            try {
                const idoc = iframes[i].contentDocument;
                if (idoc) n += tryClickTencentHumanCheckbox(idoc);
            } catch (eFrame) {}
        }
        return n;
    }

    function startTencentHumanVerifyAutoCheck() {
        if (document.documentElement.dataset.tm500TencentCaptchaInit === '1') return;
        const inCaptchaHost = isTencentCaptchaFrameHost();
        const onVerifyPage = isTencentHumanVerifyPage();
        if (!inCaptchaHost && !onVerifyPage) return;
        document.documentElement.dataset.tm500TencentCaptchaInit = '1';

        let tries = 0;
        const maxTries = 40;
        const tick = function() {
            tries++;
            tryClickTencentHumanCheckbox(document);
            if (tries >= maxTries) {
                clearInterval(timer);
                return;
            }
        };
        tick();
        const timer = setInterval(tick, 400);
        try {
            const mo = new MutationObserver(function() {
                tryClickTencentHumanCheckbox(document);
            });
            mo.observe(document.documentElement, { childList: true, subtree: true });
            setTimeout(function() { try { mo.disconnect(); } catch (eMo) {} }, 20000);
        } catch (eObs) {}
    }

    function debounce(fn, ms) {
        let t;
        return function() {
            clearTimeout(t);
            const args = arguments;
            const self = this;
            t = setTimeout(function() { fn.apply(self, args); }, ms);
        };
    }

    function injectJiaozhanQuickStyle() {
        const legacy = document.getElementById('tm500-jz-quick-style');
        const legacy166 = document.getElementById('tm500-jz-quick-style-166');
        const legacy167 = document.getElementById('tm500-jz-quick-style-167');
        if (legacy) legacy.remove();
        if (legacy166) legacy166.remove();
        if (legacy167) legacy167.remove();
        if (document.getElementById(JZ_STYLE_ID)) return;
        const s = document.createElement('style');
        s.id = JZ_STYLE_ID;
        s.textContent =
            '#' + JZ_WRAP_ID + '{' +
            'position:fixed;' +
            'z-index:99999;' +
            'isolation:isolate;' +
            'transform:translateZ(0);' +
            'display:flex;' +
            'flex-direction:column;' +
            'gap:6px;' +
            'align-items:stretch;' +
            'min-width:82px;' +
            'pointer-events:auto;' +
            '}' +
            '#' + JZ_WRAP_ID + ' button{' +
            'position:relative;' +
            'z-index:1;' +
            'box-sizing:border-box;' +
            'width:100%;' +
            'min-width:0;' +
            'padding:6px 10px;' +
            'font-size:12px;' +
            'line-height:1.35;' +
            'cursor:pointer;' +
            'border:none;' +
            'border-radius:4px;' +
            'color:#fff;' +
            'pointer-events:auto;' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 1px 2px rgba(0,0,0,.08);' +
            'transition:opacity .18s ease,box-shadow .18s ease,filter .18s ease,background .18s ease;' +
            'opacity:.72;' +
            'filter:saturate(.68) brightness(.98);' +
            'font-weight:400;' +
            '}' +
            '#' + JZ_WRAP_ID + ' button.tm500-jz-on{' +
            'opacity:1;' +
            'filter:saturate(1) brightness(1);' +
            'font-weight:600;' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="0"]{' +
            'color:#f0f0f0;' +
            'background:linear-gradient(180deg,#b5b5b5 0%,#9a9a9a 100%);' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="0"]:hover:not(.tm500-jz-on){' +
            'background:linear-gradient(180deg,#c0c0c0 0%,#a3a3a3 100%);' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="0"].tm500-jz-on{' +
            'color:#fff;' +
            'background:linear-gradient(180deg,#7a7a7a 0%,#555 100%);' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.28),inset 0 -1px 0 rgba(0,0,0,.12),' +
            '0 3px 12px rgba(0,0,0,.22);' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="0"].tm500-jz-on:hover{' +
            'background:linear-gradient(180deg,#868686 0%,#636363 100%);' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="1"]{' +
            'color:#3d6b4d;' +
            'background:linear-gradient(180deg,#cfe9d8 0%,#b5dcc4 100%);' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="1"]:hover:not(.tm500-jz-on){' +
            'background:linear-gradient(180deg,#d8efe2 0%,#c0e4ce 100%);' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="1"].tm500-jz-on{' +
            'color:#163a24;' +
            'background:linear-gradient(180deg,#8fd4a8 0%,#5cb87e 100%);' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -1px 0 rgba(0,0,0,.08),' +
            '0 4px 14px rgba(34,120,72,.32);' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="1"].tm500-jz-on:hover{' +
            'background:linear-gradient(180deg,#9cddb3 0%,#68c48a 100%);' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="2"]{' +
            'color:#3a5a78;' +
            'background:linear-gradient(180deg,#d4e8f6 0%,#bddcf0 100%);' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="2"]:hover:not(.tm500-jz-on){' +
            'background:linear-gradient(180deg,#deeff9 0%,#cae4f5 100%);' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="2"].tm500-jz-on{' +
            'color:#142a3d;' +
            'background:linear-gradient(180deg,#9bc5eb 0%,#6ba6d8 100%);' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -1px 0 rgba(0,0,0,.08),' +
            '0 4px 14px rgba(48,110,168,.32);' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="2"].tm500-jz-on:hover{' +
            'background:linear-gradient(180deg,#aacff0 0%,#7ab0df 100%);' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="copy"],' +
            '#' + JZ_WRAP_ID + ' button[data-jz="copy-table"]{' +
            'color:#5c4a28;' +
            'background:linear-gradient(180deg,#fff3d4 0%,#ffe8a8 100%);' +
            'opacity:1;filter:saturate(1) brightness(1);font-weight:600;' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="copy"]:hover:not(:disabled),' +
            '#' + JZ_WRAP_ID + ' button[data-jz="copy-table"]:hover:not(:disabled){' +
            'background:linear-gradient(180deg,#fff8e6 0%,#ffefb8 100%);' +
            '}' +
            '#' + JZ_WRAP_ID + ' button[data-jz="copy"]:disabled,' +
            '#' + JZ_WRAP_ID + ' button[data-jz="copy-table"]:disabled{' +
            'opacity:.55;cursor:wait;' +
            '}';
        document.head.appendChild(s);
    }

    function undockJiaozhanQuick(host) {
        const dock = host.parentNode && host.parentNode.classList &&
            host.parentNode.classList.contains('tm500-jz-quick-dock') ? host.parentNode : null;
        if (host.parentNode !== document.body) document.body.appendChild(host);
        if (dock && dock.parentNode) dock.remove();
        host.style.flexDirection = 'column';
    }

    function syncJiaozhanQuickPosition() {
        const host = document.getElementById(JZ_WRAP_ID);
        const root = document.getElementById('team_jiaozhan');
        if (!host || !root) return;

        undockJiaozhanQuick(host);

        const table = root.querySelector('.M_content table.pub_table') || root.querySelector('table.pub_table');

        if (table) {
            const tr = table.getBoundingClientRect();
            host.style.position = 'fixed';
            host.style.right = 'auto';
            host.style.left = Math.round(tr.right + JZ_LEFT_GAP) + 'px';
            host.style.top = Math.round(tr.top + JZ_TOP_OFFSET) + 'px';
            return;
        }

        const holder = root.closest('.odds_content');
        if (!holder) return;
        const mc = root.querySelector('.M_content');
        const ref = mc || root;
        const rr = ref.getBoundingClientRect();
        host.style.position = 'fixed';
        host.style.left = 'auto';
        host.style.right = '10px';
        host.style.top = Math.round(rr.top + JZ_TOP_OFFSET) + 'px';
    }

    function updateJiaozhanQuickButtonsActive() {
        const host = document.getElementById(JZ_WRAP_ID);
        if (!host) return;
        syncJiaozhanHomeSameButtonLabel();
        const homeEm = document.querySelector('#team_jiaozhan #home_jz');
        const raw = homeEm && homeEm.getAttribute('val');
        let cur = raw != null && raw !== '' ? String(raw) : '0';
        // 主客相同两态都高亮 data-jz=2
        if (isJiaozhanWantHomeSame()) cur = '2';
        host.querySelectorAll('button[data-jz]').forEach(function(btn) {
            const v = btn.getAttribute('data-jz');
            if (v === 'copy' || v === 'copy-table') return;
            if (v === cur) {
                btn.classList.add('tm500-jz-on');
                btn.setAttribute('aria-pressed', 'true');
            } else {
                btn.classList.remove('tm500-jz-on');
                btn.setAttribute('aria-pressed', 'false');
            }
        });
    }

    function syncJiaozhanQuickBar() {
        syncJiaozhanQuickPosition();
        updateJiaozhanQuickButtonsActive();
    }

    /**
     * 主客相同 = 先按「相同赛事」(home=1) 拉数，再客户端强制：同联赛 + 同主客。
     * 绝不回退原生 home=2（会跨联赛）；后续场次/勾选在此模式下也强制 home=1 请求。
     */
    function normalizeJiaozhanTeamName(s) {
        return String(s || '')
            .replace(/\[[^\]]*\]/g, '')
            .replace(/\s+/g, '')
            .trim();
    }

    /** 简单编辑距离（队名别字：土尔库/图尔库） */
    function jiaozhanLevenshtein(a, b) {
        const s = String(a || '');
        const t = String(b || '');
        const n = s.length;
        const m = t.length;
        if (n === 0) return m;
        if (m === 0) return n;
        const row = new Array(m + 1);
        let i;
        let j;
        for (j = 0; j <= m; j++) row[j] = j;
        for (i = 1; i <= n; i++) {
            let prev = row[0];
            row[0] = i;
            for (j = 1; j <= m; j++) {
                const tmp = row[j];
                const cost = s.charAt(i - 1) === t.charAt(j - 1) ? 0 : 1;
                row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + cost);
                prev = tmp;
            }
        }
        return row[m];
    }

    /** 队名宽松相等：全等 / 拉丁前缀相同+中文近形 / 短编辑距离 */
    function jiaozhanTeamNamesLooselyEqual(a, b) {
        if (!a || !b) return false;
        if (a === b) return true;
        const la = (a.match(/^[A-Za-z0-9.+_-]+/) || [''])[0];
        const lb = (b.match(/^[A-Za-z0-9.+_-]+/) || [''])[0];
        if (la && lb && la.toUpperCase() === lb.toUpperCase() && la.length >= 2) {
            const ca = a.slice(la.length);
            const cb = b.slice(lb.length);
            if (!ca || !cb) return true;
            if (jiaozhanLevenshtein(ca, cb) <= 1) return true;
        }
        const maxLen = Math.max(a.length, b.length);
        if (maxLen <= 0) return false;
        const dist = jiaozhanLevenshtein(a, b);
        if (maxLen <= 4) return dist <= 1;
        return dist <= 2;
    }

    function getJiaozhanHomeLiVal(li) {
        if (!li) return '';
        if (typeof li.getAttribute === 'function') {
            const v = li.getAttribute('val');
            if (v != null && v !== '') return String(v);
        }
        if (window.jQuery && li.jquery != null) {
            const v = window.jQuery(li).attr('val');
            if (v != null && v !== '') return String(v);
        }
        return '';
    }

    function findJiaozhanHomeFilterLi(val) {
        const homeEm = document.querySelector('#team_jiaozhan #home_jz') || document.getElementById('home_jz');
        if (!homeEm) return null;
        const seltBox = homeEm.closest('.selt_box');
        if (!seltBox) return null;
        const ul = seltBox.querySelector('ul.selt_list');
        if (!ul) return null;
        return ul.querySelector('li[val="' + val + '"]');
    }

    /**
     * 主客相同模式：
     * ''       未开启
     * 'league' 同联赛 + 同主客（相同赛事请求 + 行过滤）
     * 'all'    全部联赛 + 同主客（原生 home=2 + 仅主客行过滤）
     * 按钮两态：同联主客 ↔ 全联主客（不切全部赛事；退出请点全部赛事/相同赛事）
     */
    function getJiaozhanHomeSameMode() {
        return document.documentElement.dataset.tm500JzHomeSameMode || '';
    }

    function setJiaozhanHomeSameMode(mode) {
        const m = mode === 'league' || mode === 'all' ? mode : '';
        document.documentElement.dataset.tm500JzHomeSameMode = m;
        // 兼容旧标记
        document.documentElement.dataset.tm500JzWantHomeSame = m === 'league' ? '1' : '';
    }

    function isJiaozhanWantHomeSame() {
        const m = getJiaozhanHomeSameMode();
        return m === 'league' || m === 'all';
    }

    function isJiaozhanHomeSameLeagueMode() {
        return getJiaozhanHomeSameMode() === 'league';
    }

    function isJiaozhanHomeSameAllMode() {
        return getJiaozhanHomeSameMode() === 'all';
    }

    function syncJiaozhanHomeSameButtonLabel() {
        const btn = document.querySelector('#' + JZ_WRAP_ID + ' button[data-jz="2"]');
        if (!btn) return;
        const mode = getJiaozhanHomeSameMode();
        if (mode === 'league') {
            btn.textContent = '同联主客';
            btn.setAttribute('title', '同联赛+同主客；再点切换为全部联赛主客');
        } else if (mode === 'all') {
            btn.textContent = '全联主客';
            btn.setAttribute('title', '全部联赛+同主客；再点切换为同联赛主客');
        } else {
            btn.textContent = '主客相同';
            btn.setAttribute('title', '点按在「同联主客 / 全联主客」间切换');
        }
    }

    function injectJiaozhanHomeSameFilterStyle() {
        const id = 'tm500-jz-ha-filter-style';
        if (document.getElementById(id)) return;
        const s = document.createElement('style');
        s.id = id;
        s.textContent =
            '#team_jiaozhan tr.tm500-jz-ha-hide{display:none!important;}';
        document.head.appendChild(s);
    }

    function clearJiaozhanHomeSameRowFilter() {
        const root = document.getElementById('team_jiaozhan');
        if (!root) return;
        root.querySelectorAll('tr.tm500-jz-ha-hide').forEach(function(tr) {
            tr.classList.remove('tm500-jz-ha-hide');
        });
    }

    function restoreJiaozhanAllLeagueCheckboxes() {
        const boxes = document.querySelectorAll('input.jz');
        let i;
        for (i = 0; i < boxes.length; i++) {
            const cb = boxes[i];
            cb.checked = true;
            if (window.jQuery) {
                const $cb = window.jQuery(cb);
                $cb.attr('checked', 'checked');
                if (typeof $cb.prop === 'function') $cb.prop('checked', true);
            } else {
                cb.setAttribute('checked', 'checked');
            }
        }
    }

    /** 同联主客：只勾本场 matchid 联赛（配合原生 home=2，避免先相同赛事再滤主客被场次上限吃掉） */
    function applyJiaozhanSameLeagueCheckboxesOnly() {
        const midEl = document.getElementById('matchid');
        const mid = midEl ? String(midEl.value || midEl.getAttribute('value') || '') : '';
        if (!mid) return false;
        const boxes = document.querySelectorAll('input.jz');
        if (!boxes.length) return false;
        let hit = false;
        let i;
        for (i = 0; i < boxes.length; i++) {
            if (String(boxes[i].value) === mid) {
                hit = true;
                break;
            }
        }
        if (!hit) return false;
        for (i = 0; i < boxes.length; i++) {
            const cb = boxes[i];
            const on = String(cb.value) === mid;
            cb.checked = on;
            if (window.jQuery) {
                const $cb = window.jQuery(cb);
                if (on) $cb.attr('checked', 'checked');
                else $cb.removeAttr('checked');
                if (typeof $cb.prop === 'function') $cb.prop('checked', on);
            } else if (on) {
                cb.setAttribute('checked', 'checked');
            } else {
                cb.removeAttribute('checked');
            }
        }
        return true;
    }

    /** 同联主客：match 只留本场联赛 */
    function forceJiaozhanPostMatchSameLeague(v) {
        const midEl = document.getElementById('matchid');
        const mid = midEl ? String(midEl.value || midEl.getAttribute('value') || '') : '';
        if (!mid || !v || typeof v !== 'object') return;
        if (!v.match || typeof v.match !== 'object') v.match = {};
        const match = v.match;
        let k;
        for (k in match) {
            if (!Object.prototype.hasOwnProperty.call(match, k)) continue;
            match[k] = String(k) === mid ? 1 : -1;
        }
        match[mid] = 1;
    }

    /** 同主客表格实际显示条数。请求仍拉全量，避免最近 N 场全是主客对调时表被滤空。默认 6。 */
    function getJiaozhanHomeSameDisplayLimit() {
        const n = parseInt(document.documentElement.dataset.tm500JzHomeSameLimit || '', 10);
        return n > 0 ? n : 6;
    }

    function ensureJiaozhanHomeSameDisplayLimit() {
        if (document.documentElement.dataset.tm500JzHomeSameLimit) return;
        const em = document.getElementById('limit_jz');
        const v = em ? parseInt(em.getAttribute('val') || '', 10) : 0;
        document.documentElement.dataset.tm500JzHomeSameLimit = (v > 0 && v < 999) ? String(v) : '6';
    }

    function setJiaozhanLimitUiToDisplayLimit() {
        if (!isJiaozhanWantHomeSame()) return;
        const limit = getJiaozhanHomeSameDisplayLimit();
        const em = document.getElementById('limit_jz');
        if (!em) return;
        const v = String(limit);
        let label = v === '999' ? '全部' : (v + '场');
        const box = em.closest('.selt_box');
        if (box) {
            const li = box.querySelector('li[val="' + v + '"]');
            const t = li ? String(li.textContent || '').replace(/\s+/g, '') : '';
            if (t) label = t;
        }
        em.setAttribute('val', v);
        em.textContent = label;
        if (window.jQuery) window.jQuery(em).attr('val', v).text(label);
    }

    /** 同主客筛完后只留最近 N 条（表格按日期从新到旧） */
    function capJiaozhanHomeSameVisibleRows(table) {
        if (!table || !isJiaozhanWantHomeSame()) return;
        const limit = getJiaozhanHomeSameDisplayLimit();
        if (limit >= 999) return;
        const rows = table.querySelectorAll('tr');
        let shown = 0;
        let i;
        for (i = 0; i < rows.length; i++) {
            const tr = rows[i];
            if (!tr.querySelector('td') || tr.querySelector('th')) continue;
            if (tr.classList.contains('bmatch')) continue;
            if (tr.classList.contains('tm500-jz-ha-hide')) continue;
            shown++;
            if (shown > limit) tr.classList.add('tm500-jz-ha-hide');
        }
    }

    /**
     * 同联/全联主客不要走原生 home=2。
     * 站点按 limit 先截最近 N 场再套主客，最近几场若全是主客对调，接口会返回空表。
     * 这里改成 home=0 + 全部场次，行过滤交给客户端，显示条数再按场次下拉截断。
     */
    function forceJiaozhanPostHomeSamePayload(v) {
        if (!v || typeof v !== 'object') return;
        v.home = '0';
        v.limit = '999';
        if (isJiaozhanHomeSameLeagueMode()) {
            forceJiaozhanPostMatchSameLeague(v);
            return;
        }
        if (!v.match || typeof v.match !== 'object') return;
        let k;
        for (k in v.match) {
            if (!Object.prototype.hasOwnProperty.call(v.match, k)) continue;
            v.match[k] = 1;
        }
    }

    function withJiaozhanLeagueOnlyPostMatchPatch(enable, fn) {
        if (!enable || !window.jQuery || typeof window.jQuery.post !== 'function') {
            return fn();
        }
        const $ = window.jQuery;
        const saved = $.post;
        let restored = false;
        const restore = function() {
            if (!restored) {
                $.post = saved;
                restored = true;
            }
        };
        $.post = function(url, v, success, dataType) {
            if (v && typeof v === 'object' && isJiaozhanWantHomeSame()) {
                forceJiaozhanPostHomeSamePayload(v);
            }
            restore();
            return saved.call(this, url, v, success, dataType);
        };
        try {
            return fn();
        } finally {
            restore();
        }
    }

    function setJiaozhanHomeJzUiAsHomeSame() {
        const homeEm = document.getElementById('home_jz');
        if (!homeEm) return;
        homeEm.setAttribute('val', '2');
        const li2 = findJiaozhanHomeFilterLi('2');
        const label = li2 ? (li2.textContent || '主客相同') : '主客相同';
        homeEm.textContent = label;
        if (window.jQuery) {
            window.jQuery(homeEm).attr('val', '2').text(label);
        }
    }

    /** 本场联赛简称：matchid 对应 .jz 勾选旁文字（含包在 span 里的新版文案），其次本场行首列 */
    function getJiaozhanFixtureLeagueName() {
        const midEl = document.getElementById('matchid');
        const mid = midEl ? String(midEl.value || midEl.getAttribute('value') || '') : '';
        if (mid) {
            const boxes = document.querySelectorAll('#team_jiaozhan input.jz, input.jz');
            let i;
            for (i = 0; i < boxes.length; i++) {
                if (String(boxes[i].value) !== mid) continue;
                const wrap = boxes[i].closest('span.mar_right15') || boxes[i].parentElement;
                if (!wrap) continue;
                const t = normalizeJiaozhanTeamName(wrap.textContent);
                if (t) return t;
            }
        }
        const bmTd = document.querySelector('#team_jiaozhan tr.bmatch td');
        if (bmTd) {
            const t = normalizeJiaozhanTeamName(bmTd.textContent);
            if (t) return t;
        }
        return null;
    }

    /** 交战表里出现过的队名（与历史行同一套写法，优先于页头） */
    function collectJiaozhanTableTeamNames() {
        const root = document.getElementById('team_jiaozhan');
        if (!root) return [];
        const seen = {};
        const out = [];
        root.querySelectorAll('table.pub_table tr').forEach(function(tr) {
            const pair = getJiaozhanRowHomeAwayNames(tr);
            if (!pair) return;
            [pair.home, pair.away].forEach(function(name) {
                if (!name || seen[name]) return;
                seen[name] = 1;
                out.push(name);
            });
        });
        return out;
    }

    function resolveJiaozhanNameAgainstTable(name, tableNames) {
        if (!name) return name;
        if (!tableNames || !tableNames.length) return name;
        let i;
        for (i = 0; i < tableNames.length; i++) {
            if (tableNames[i] === name) return tableNames[i];
        }
        for (i = 0; i < tableNames.length; i++) {
            if (jiaozhanTeamNamesLooselyEqual(name, tableNames[i])) return tableNames[i];
        }
        return name;
    }

    /** 页头比分条两侧队名（改版后没有 .team_name，是 .odds_hd_list a.hd_name） */
    function jiaozhanTeamIdFromHref(href) {
        const m = String(href || '').match(/\/team\/(\d+)/i);
        return m ? m[1] : '';
    }

    function getJiaozhanHeaderTeamNames() {
        const links = document.querySelectorAll('.odds_hd_cont .odds_hd_list a.hd_name[href*="/team/"]');
        if (!links || links.length < 2) return null;
        const home = normalizeJiaozhanTeamName(links[0].textContent);
        const away = normalizeJiaozhanTeamName(links[1].textContent);
        if (!home || !away) return null;
        return {
            home: home,
            away: away,
            homeId: jiaozhanTeamIdFromHref(links[0].getAttribute('href')),
            awayId: jiaozhanTeamIdFromHref(links[1].getAttribute('href'))
        };
    }

    function jiaozhanLeagueNamesMatch(rowLeague, fixtureLeague) {
        if (!rowLeague || !fixtureLeague) return false;
        if (rowLeague === fixtureLeague) return true;
        const short = rowLeague.length <= fixtureLeague.length ? rowLeague : fixtureLeague;
        const long = short === rowLeague ? fixtureLeague : rowLeague;
        if (short.length < 2) return false;
        return long.indexOf(short) !== -1;
    }

    /** 本场主客队名：优先页头球队链接（ajax 换表后仍在），再 bmatch/标题，并映射到表内队名 */
    function getJiaozhanFixtureHomeAwayNames() {
        const tableNames = collectJiaozhanTableTeamNames();
        let home = '';
        let away = '';

        const headerNames = getJiaozhanHeaderTeamNames();
        if (headerNames) {
            home = headerNames.home;
            away = headerNames.away;
        }

        if (!home || !away) {
            const bmatch = document.querySelector('#team_jiaozhan tr.bmatch');
            if (bmatch) {
                const bp = getJiaozhanRowHomeAwayNames(bmatch);
                if (bp && bp.home && bp.away) {
                    home = home || bp.home;
                    away = away || bp.away;
                }
            }
        }

        if (!home || !away) {
            const nodes = document.querySelectorAll('.odds_hd_cont .team_name');
            if (nodes.length >= 2) {
                function pick(el) {
                    let t = '';
                    let i;
                    for (i = 0; i < el.childNodes.length; i++) {
                        const n = el.childNodes[i];
                        if (n.nodeType === 3) t += n.textContent || '';
                    }
                    if (!t) t = el.textContent || '';
                    return normalizeJiaozhanTeamName(t);
                }
                home = home || pick(nodes[0]);
                away = away || pick(nodes[1]);
            }
        }

        if (!home || !away) {
            const h4 = document.querySelector('#team_jiaozhan .M_title h4');
            const title = (h4 && h4.textContent) || document.title || '';
            const m = String(title).match(/^\s*(.+?)\s*VS\s*(.+?)(?:\s|（|\(|$)/i);
            if (m) {
                home = home || normalizeJiaozhanTeamName(m[1]);
                away = away || normalizeJiaozhanTeamName(m[2]);
            }
        }

        if (!home || !away) return null;
        return {
            home: resolveJiaozhanNameAgainstTable(home, tableNames),
            away: resolveJiaozhanNameAgainstTable(away, tableNames)
        };
    }

    function getJiaozhanRowHomeAwayNames(tr) {
        if (!tr) return null;
        const dz = tr.querySelector('td.dz') || tr.querySelector('.dz');
        if (!dz) return null;
        const left = dz.querySelector('.dz-l');
        const right = dz.querySelector('.dz-r');
        if (!left || !right) return null;
        return {
            home: normalizeJiaozhanTeamName(left.textContent),
            away: normalizeJiaozhanTeamName(right.textContent)
        };
    }

    function getJiaozhanRowLeagueName(tr) {
        if (!tr) return '';
        const td = tr.querySelector('td');
        if (!td) return '';
        const a = td.querySelector('a');
        return normalizeJiaozhanTeamName((a || td).textContent);
    }

    function jiaozhanSideHasZhu(el) {
        if (!el) return false;
        if (el.classList && el.classList.contains('zhu')) return true;
        return !!(el.querySelector && el.querySelector('.zhu'));
    }

    /**
     * 本场主客球队 ID（页头 odds_hd：liansai.500.com/team/{id}/）。
     * 交战历史行本身没有球队 ID，只有队名；站点用 .zhu 标记本场主队所在侧。
     */
    function getJiaozhanFixtureTeamIds() {
        const root = document.querySelector('.odds_hd_cont');
        if (!root) return null;
        const ids = [];
        const seen = {};
        root.querySelectorAll('a[href*="/team/"]').forEach(function(a) {
            const m = String(a.getAttribute('href') || '').match(/\/team\/(\d+)\/?/);
            if (!m) return;
            const id = m[1];
            if (seen[id]) return;
            seen[id] = 1;
            ids.push(id);
        });
        if (ids.length < 2) return null;
        return { homeId: ids[0], awayId: ids[1] };
    }

    /**
     * 主客是否与本场相同。
     * 先按队名（左=本场主队、右=本场客队）。.zhu 只在队名对不上时兜底，
     * 避免改版后 .zhu 落在子节点或两侧都有时把同主客行全部藏掉。
     */
    function jiaozhanRowMatchesFixtureHomeAway(tr, fix) {
        if (!tr) return false;
        if (!fix || !fix.home || !fix.away) {
            fix = getJiaozhanFixtureHomeAwayNames();
        }
        const pair = getJiaozhanRowHomeAwayNames(tr);
        if (fix && fix.home && fix.away && pair && pair.home && pair.away &&
            jiaozhanTeamNamesLooselyEqual(pair.home, fix.home) &&
            jiaozhanTeamNamesLooselyEqual(pair.away, fix.away)) {
            return true;
        }
        const left = tr.querySelector('.dz-l');
        const right = tr.querySelector('.dz-r');
        if (left && right) {
            const zhuL = jiaozhanSideHasZhu(left);
            const zhuR = jiaozhanSideHasZhu(right);
            if ((zhuL || zhuR) && !(zhuL && zhuR)) return zhuL && !zhuR;
        }
        return false;
    }

    /**
     * 在表上强制：同联赛（本场联赛名）+ 同主客位。
     * 即使请求仍带回杯赛/友谊赛行，也会被藏掉。
     */
    function applyJiaozhanHomeSameRowFilters() {
        injectJiaozhanHomeSameFilterStyle();
        const root = document.getElementById('team_jiaozhan');
        if (!root) return;
        const league = getJiaozhanFixtureLeagueName();
        const fix = getJiaozhanFixtureHomeAwayNames();
        const table = root.querySelector('table.pub_table');
        if (!table) return;
        const rows = table.querySelectorAll('tr');
        const decided = [];
        let passBoth = 0;
        let passHa = 0;
        let i;
        for (i = 0; i < rows.length; i++) {
            const tr = rows[i];
            if (!tr.querySelector('td') || tr.querySelector('th')) continue;
            if (tr.classList.contains('bmatch')) {
                tr.classList.remove('tm500-jz-ha-hide');
                continue;
            }
            const ha = jiaozhanRowMatchesFixtureHomeAway(tr, fix);
            const lg = !league || jiaozhanLeagueNamesMatch(getJiaozhanRowLeagueName(tr), league);
            if (ha) passHa++;
            if (ha && lg) passBoth++;
            decided.push({ tr: tr, ha: ha, lg: lg });
        }
        // 联赛名对不上但同主客行还在时，不要把表滤成空白
        const useLeague = !(league && passBoth === 0 && passHa > 0);
        for (i = 0; i < decided.length; i++) {
            const d = decided[i];
            const ok = d.ha && (!useLeague || d.lg);
            if (ok) d.tr.classList.remove('tm500-jz-ha-hide');
            else d.tr.classList.add('tm500-jz-ha-hide');
        }
        capJiaozhanHomeSameVisibleRows(table);
    }

    /** 相同赛事：只按本场联赛名藏行（含主客对调场次） */
    function applyJiaozhanSameLeagueRowFilterOnly() {
        injectJiaozhanHomeSameFilterStyle();
        const root = document.getElementById('team_jiaozhan');
        if (!root) return;
        const league = getJiaozhanFixtureLeagueName();
        const table = root.querySelector('table.pub_table');
        if (!table) return;
        if (!league) {
            clearJiaozhanHomeSameRowFilter();
            return;
        }
        const rows = table.querySelectorAll('tr');
        let i;
        for (i = 0; i < rows.length; i++) {
            const tr = rows[i];
            if (!tr.querySelector('td') || tr.querySelector('th')) continue;
            if (tr.classList.contains('bmatch')) {
                tr.classList.remove('tm500-jz-ha-hide');
                continue;
            }
            if (getJiaozhanRowLeagueName(tr) === league) tr.classList.remove('tm500-jz-ha-hide');
            else tr.classList.add('tm500-jz-ha-hide');
        }
    }

    /** 仅同主客位（不限联赛） */
    function applyJiaozhanHomeAwayOnlyRowFilter() {
        injectJiaozhanHomeSameFilterStyle();
        const root = document.getElementById('team_jiaozhan');
        if (!root) return;
        const fix = getJiaozhanFixtureHomeAwayNames();
        const table = root.querySelector('table.pub_table');
        if (!table) return;
        if (!fix || !fix.home || !fix.away) {
            clearJiaozhanHomeSameRowFilter();
            return;
        }
        const rows = table.querySelectorAll('tr');
        let i;
        for (i = 0; i < rows.length; i++) {
            const tr = rows[i];
            if (!tr.querySelector('td') || tr.querySelector('th')) continue;
            if (tr.classList.contains('bmatch')) {
                tr.classList.remove('tm500-jz-ha-hide');
                continue;
            }
            if (jiaozhanRowMatchesFixtureHomeAway(tr, fix)) {
                tr.classList.remove('tm500-jz-ha-hide');
            } else {
                tr.classList.add('tm500-jz-ha-hide');
            }
        }
        capJiaozhanHomeSameVisibleRows(table);
    }

    /**
     * 表刷新后统一套用快捷筛选的行隐藏：
     * - 同联主客：同联赛 + 同主客
     * - 全联主客：仅同主客
     * - 相同赛事(home=1)：同联赛
     * - 全部赛事(home=0)：清隐藏
     * - home 仍为 2 的过渡态：不 clear
     */
    function finalizeJiaozhanFilterDom() {
        const mode = getJiaozhanHomeSameMode();
        if (mode === 'league') {
            setJiaozhanHomeJzUiAsHomeSame();
            setJiaozhanLimitUiToDisplayLimit();
            applyJiaozhanHomeSameRowFilters();
            syncJiaozhanHomeSameButtonLabel();
            updateJiaozhanQuickButtonsActive();
            return;
        }
        if (mode === 'all') {
            setJiaozhanHomeJzUiAsHomeSame();
            setJiaozhanLimitUiToDisplayLimit();
            applyJiaozhanHomeAwayOnlyRowFilter();
            syncJiaozhanHomeSameButtonLabel();
            updateJiaozhanQuickButtonsActive();
            return;
        }
        syncJiaozhanHomeSameButtonLabel();
        const homeEm = document.getElementById('home_jz');
        const homeVal = homeEm ? String(homeEm.getAttribute('val') || '0') : '0';
        if (homeVal === '1') {
            applyJiaozhanSameLeagueRowFilterOnly();
            updateJiaozhanQuickButtonsActive();
            return;
        }
        if (homeVal === '2') {
            // 过渡态：保持隐藏，勿 clear
            return;
        }
        clearJiaozhanHomeSameRowFilter();
        updateJiaozhanQuickButtonsActive();
    }

    /** @deprecated 兼容旧调用名 */
    function finalizeJiaozhanHomeSameAfterSameCompetition() {
        finalizeJiaozhanFilterDom();
    }

    /** 同联主客模式下发请求前，把 home 临时改回 1，让站点走相同赛事 match 逻辑 */
    function forceJiaozhanHomeAttrForSameCompetitionRequest() {
        const homeEm = document.getElementById('home_jz');
        if (!homeEm) return;
        homeEm.setAttribute('val', '1');
        if (window.jQuery) window.jQuery(homeEm).attr('val', '1');
    }

    /** 构造/取得「相同赛事」li，找不到时造一个，避免回退原生主客相同 */
    function resolveJiaozhanSameCompetitionLi() {
        const found = findJiaozhanHomeFilterLi('1');
        if (found) return found;
        const fake = document.createElement('li');
        fake.setAttribute('val', '1');
        fake.textContent = '相同赛事';
        return fake;
    }

    function triggerJiaozhanFilter(val) {
        const homeEm = document.querySelector('#team_jiaozhan #home_jz');
        if (!homeEm) return;
        const seltBox = homeEm.closest('.selt_box');
        if (!seltBox) return;
        const ul = seltBox.querySelector('ul.selt_list');
        if (!ul) return;
        let target = String(val);
        const cur = String(homeEm.getAttribute('val') || '0');
        const mode = getJiaozhanHomeSameMode();

        // 相同赛事再点 → 全部赛事
        if (target === '1' && cur === '1' && !mode) target = '0';

        // 主客相同两态循环：同联主客 ↔ 全联主客（不切全部赛事）
        if (target === '2') {
            if (mode === 'league') {
                setJiaozhanHomeSameMode('all');
            } else if (mode === 'all') {
                setJiaozhanHomeSameMode('league');
            } else {
                setJiaozhanHomeSameMode('league');
            }
            target = '2';
        }

        const li = ul.querySelector('li[val="' + target + '"]');
        if (!li || typeof window.getJiaozhan !== 'function') return;
        window.getJiaozhan(li, 'home_jz');
        syncJiaozhanHomeSameButtonLabel();
        updateJiaozhanQuickButtonsActive();
        scheduleFillJiaozhanChupanRemarkAfterJiaozhanNav();
    }

    function tryAttachJiaozhanQuickFilters() {
        if (document.getElementById(JZ_WRAP_ID)) {
            syncJiaozhanQuickBar();
            return true;
        }
        const root = document.getElementById('team_jiaozhan');
        if (!root) return false;
        const homeEm = root.querySelector('#home_jz');
        if (!homeEm) return false;
        const selt = root.querySelector('#jiaozhan .selt');
        if (!selt || !homeEm.closest('.selt_box')) return false;
        if (typeof window.getJiaozhan !== 'function') return false;

        const holder = root.closest('.odds_content');
        if (!holder) return false;

        injectJiaozhanQuickStyle();

        const wrap = document.createElement('div');
        wrap.id = JZ_WRAP_ID;

        function bindBtn(val, label) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = label;
            btn.setAttribute('data-jz', val);
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                triggerJiaozhanFilter(val);
            });
            wrap.appendChild(btn);
        }

        bindBtn('0', '全部赛事');
        bindBtn('1', '相同赛事');
        bindBtn('2', '主客相同');
        const sameCompBtn = wrap.querySelector('button[data-jz="1"]');
        if (sameCompBtn) {
            sameCompBtn.setAttribute('title', '只看本场联赛；再点一次恢复全部赛事');
        }
        const homeSameBtn = wrap.querySelector('button[data-jz="2"]');
        if (homeSameBtn) {
            homeSameBtn.setAttribute('title', '点按在「同联主客 / 全联主客」间切换');
        }

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.textContent = '复制盘口';
        copyBtn.setAttribute('data-jz', 'copy');
        copyBtn.setAttribute('title', '与主客相同同步切换（同联主客↔全联主客）后复制：联赛|日期|比分|初盘|终盘');
        copyBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            triggerCopyJiaozhanHandicap(copyBtn);
        });
        wrap.appendChild(copyBtn);

        const copyTableBtn = document.createElement('button');
        copyTableBtn.type = 'button';
        copyTableBtn.textContent = '复制表格';
        copyTableBtn.setAttribute('data-jz', 'copy-table');
        copyTableBtn.setAttribute('title', '复制当前交战表可见行（只读页面已显示的初盘/实时，不另请求）');
        copyTableBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            runCopyJiaozhanHandicap(copyTableBtn);
        });
        wrap.appendChild(copyTableBtn);

        document.body.appendChild(wrap);

        const syncDebounced = debounce(syncJiaozhanQuickBar, 50);
        syncJiaozhanQuickBar();
        requestAnimationFrame(function() {
            syncJiaozhanQuickBar();
            setTimeout(syncJiaozhanQuickBar, 280);
        });

        const mo = new MutationObserver(syncDebounced);
        mo.observe(root, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['val']
        });
        window.addEventListener('resize', syncDebounced);
        window.addEventListener('scroll', syncDebounced, { passive: true });

        requestAnimationFrame(function() {
            setTimeout(function() {
                triggerJiaozhanFilter('1');
            }, 150);
        });

        return true;
    }

    function startJiaozhanQuickFiltersPolling() {
        let tries = 0;
        const maxTries = 80;
        const t = setInterval(function() {
            tries++;
            if (tryAttachJiaozhanQuickFilters() || tries >= maxTries) clearInterval(t);
        }, 250);
    }

    const JZ_SG_STRIP_HOST_ID = 'tm500-jz-saiguo-strip-host';
    const JZ_SG_STRIP_STYLE_ID = 'tm500-jz-saiguo-strip-style-187';

    function injectJiaozhanSaiguoStripStyle() {
        const legacy174 = document.getElementById('tm500-jz-saiguo-strip-style-174');
        if (legacy174) legacy174.remove();
        const legacy175 = document.getElementById('tm500-jz-saiguo-strip-style-175');
        if (legacy175) legacy175.remove();
        const legacy176 = document.getElementById('tm500-jz-saiguo-strip-style-176');
        if (legacy176) legacy176.remove();
        const legacy177 = document.getElementById('tm500-jz-saiguo-strip-style-177');
        if (legacy177) legacy177.remove();
        const legacy178 = document.getElementById('tm500-jz-saiguo-strip-style-178');
        if (legacy178) legacy178.remove();
        const legacy179 = document.getElementById('tm500-jz-saiguo-strip-style-179');
        if (legacy179) legacy179.remove();
        const legacy180 = document.getElementById('tm500-jz-saiguo-strip-style-180');
        if (legacy180) legacy180.remove();
        const legacy181 = document.getElementById('tm500-jz-saiguo-strip-style-181');
        if (legacy181) legacy181.remove();
        const legacy182 = document.getElementById('tm500-jz-saiguo-strip-style-182');
        if (legacy182) legacy182.remove();
        const legacy183 = document.getElementById('tm500-jz-saiguo-strip-style-183');
        if (legacy183) legacy183.remove();
        const legacy184 = document.getElementById('tm500-jz-saiguo-strip-style-184');
        if (legacy184) legacy184.remove();
        const legacy185 = document.getElementById('tm500-jz-saiguo-strip-style-185');
        const legacy186 = document.getElementById('tm500-jz-saiguo-strip-style-186');
        if (legacy185) legacy185.remove();
        if (legacy186) legacy186.remove();
        if (document.getElementById(JZ_SG_STRIP_STYLE_ID)) return;
        const s = document.createElement('style');
        s.id = JZ_SG_STRIP_STYLE_ID;
        s.textContent =
            '#' + JZ_SG_STRIP_HOST_ID + '{' +
            'display:flex;justify-content:center;align-items:center;' +
            'width:100%;box-sizing:border-box;margin:4px 0 12px;padding:0;' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-jz-charts-wrap{' +
            'display:inline-flex;align-items:center;justify-content:center;' +
            'flex-wrap:wrap;gap:18px;' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-saiguo-strip{' +
            'display:inline-flex;align-items:center;flex-wrap:nowrap;gap:0;' +
            'box-sizing:border-box;height:32px;padding:4px 6px;' +
            'background:linear-gradient(180deg,#f6f6f6 0%,#e8e8e8 100%);' +
            'border:1px solid #cfcfcf;border-radius:8px;' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.85),0 1px 2px rgba(0,0,0,.06);' +
            'vertical-align:middle;overflow:hidden;' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-sg-cell{' +
            'box-sizing:border-box;width:22px;height:22px;min-width:22px;' +
            'display:flex;align-items:center;justify-content:center;' +
            'font-size:11px;font-weight:700;line-height:1;' +
            'color:#fff;font-family:Microsoft YaHei,SimHei,sans-serif;' +
            'flex-shrink:0;border-radius:0;' +
            'text-shadow:0 1px 1px rgba(0,0,0,.22);' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.18);' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-sg-empty{' +
            'background:linear-gradient(180deg,#ececec,#dedede);' +
            'color:transparent;' +
            'box-shadow:inset 0 1px 2px rgba(0,0,0,.06);' +
            'border:none;border-left:1px dashed rgba(0,0,0,.12);' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-sg-empty:first-child{border-left:none;}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-sg-win{' +
            'background:#FFECE8;color:#FA5252;text-shadow:none;box-shadow:none;' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-sg-draw{' +
            'background:#E8FFEA;color:#49BB63;text-shadow:none;box-shadow:none;' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-sg-loss{' +
            'background:#E8F7FF;color:#1D7DDF;text-shadow:none;box-shadow:none;' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-panlu-stack{' +
            'display:flex;flex-direction:column;justify-content:center;' +
            'box-sizing:border-box;height:32px;padding:4px 6px;' +
            'background:linear-gradient(180deg,#f6f6f6 0%,#e8e8e8 100%);' +
            'border:1px solid #cfcfcf;border-radius:8px;' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.85),0 1px 2px rgba(0,0,0,.06);' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-panlu-bar{' +
            'display:flex;flex-direction:row;align-items:stretch;' +
            'width:140px;height:22px;border-radius:4px;overflow:hidden;' +
            'background:#dadada;' +
            'box-shadow:inset 0 1px 2px rgba(0,0,0,.08);' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-pl-seg{' +
            'min-width:0;height:100%;min-height:100%;box-sizing:border-box;' +
            'display:flex;align-items:center;justify-content:center;' +
            'align-self:stretch;' +
            'overflow:hidden;' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-pl-num{' +
            'display:flex;align-items:center;justify-content:center;' +
            'height:100%;width:100%;margin:0;padding:0;' +
            'font-size:11px;font-weight:700;line-height:1;' +
            'font-family:Microsoft YaHei,SimHei,Arial,sans-serif;' +
            'color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.35);' +
            'white-space:nowrap;pointer-events:none;' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-pl-zou .tm500-jz-pl-num{' +
            'color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.45);' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-pl-empty{' +
            'flex:1 1 0;background:linear-gradient(180deg,#e8e8e8,#dcdcdc);' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-pl-ying{' +
            'background:linear-gradient(180deg,#f87870 0%,#ef5b51 50%,#e04a42 100%);' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-pl-zou{' +
            'background:linear-gradient(180deg,#c4c4c4 0%,#9a9a9a 50%,#7a7a7a 100%);' +
            '}' +
            '#' + JZ_SG_STRIP_HOST_ID + ' .tm500-jz-pl-shu{' +
            'background:linear-gradient(180deg,#7eb8ea 0%,#69a7e4 50%,#5294d6 100%);' +
            '}' +
            '#team_zhanji_0 form .M_content_t .tm500-jz-saiguo-strip.tm500-jz-zhanji-sg-strip,' +
            '#team_zhanji_1 form .M_content_t .tm500-jz-saiguo-strip.tm500-jz-zhanji-sg-strip,' +
            '#team_zhanji1_0 form .M_content_t .tm500-jz-saiguo-strip.tm500-jz-zhanji-sg-strip,' +
            '#team_zhanji1_1 form .M_content_t .tm500-jz-saiguo-strip.tm500-jz-zhanji-sg-strip,' +
            '#team_zhanji2_0 form .M_content_t .tm500-jz-saiguo-strip.tm500-jz-zhanji-sg-strip,' +
            '#team_zhanji2_1 form .M_content_t .tm500-jz-saiguo-strip.tm500-jz-zhanji-sg-strip{' +
            'display:inline-flex;align-items:center;flex-wrap:nowrap;gap:0;' +
            'box-sizing:border-box;height:26px;padding:2px 4px;' +
            'background:linear-gradient(180deg,#f6f6f6 0%,#e8e8e8 100%);' +
            'border:1px solid #cfcfcf;border-radius:6px;' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.85),0 1px 2px rgba(0,0,0,.06);' +
            'vertical-align:middle;overflow:hidden;' +
            '}' +
            '#team_zhanji_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-cell,' +
            '#team_zhanji_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-cell,' +
            '#team_zhanji1_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-cell,' +
            '#team_zhanji1_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-cell,' +
            '#team_zhanji2_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-cell,' +
            '#team_zhanji2_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-cell{' +
            'box-sizing:border-box;width:18px;height:18px;min-width:18px;' +
            'display:flex;align-items:center;justify-content:center;' +
            'font-size:10px;font-weight:700;line-height:1;' +
            'color:#fff;font-family:Microsoft YaHei,SimHei,sans-serif;' +
            'flex-shrink:0;border-radius:0;' +
            'text-shadow:0 1px 1px rgba(0,0,0,.22);' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.18);' +
            '}' +
            '#team_zhanji_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-empty,' +
            '#team_zhanji_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-empty,' +
            '#team_zhanji1_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-empty,' +
            '#team_zhanji1_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-empty,' +
            '#team_zhanji2_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-empty,' +
            '#team_zhanji2_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-empty{' +
            'background:linear-gradient(180deg,#ececec,#dedede);' +
            'color:transparent;' +
            'box-shadow:inset 0 1px 2px rgba(0,0,0,.06);' +
            'border:none;border-left:1px dashed rgba(0,0,0,.12);' +
            '}' +
            '.tm500-jz-zhanji-sg-strip .tm500-jz-sg-empty:first-child{border-left:none;}' +
            '#team_zhanji_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-win,' +
            '#team_zhanji_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-win,' +
            '#team_zhanji1_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-win,' +
            '#team_zhanji1_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-win,' +
            '#team_zhanji2_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-win,' +
            '#team_zhanji2_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-win{' +
            'background:#FFECE8;color:#FA5252;text-shadow:none;box-shadow:none;' +
            '}' +
            '#team_zhanji_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-draw,' +
            '#team_zhanji_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-draw,' +
            '#team_zhanji1_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-draw,' +
            '#team_zhanji1_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-draw,' +
            '#team_zhanji2_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-draw,' +
            '#team_zhanji2_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-draw{' +
            'background:#E8FFEA;color:#49BB63;text-shadow:none;box-shadow:none;' +
            '}' +
            '#team_zhanji_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-loss,' +
            '#team_zhanji_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-loss,' +
            '#team_zhanji1_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-loss,' +
            '#team_zhanji1_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-loss,' +
            '#team_zhanji2_0 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-loss,' +
            '#team_zhanji2_1 form .M_content_t .tm500-jz-zhanji-sg-strip .tm500-jz-sg-loss{' +
            'background:#E8F7FF;color:#1D7DDF;text-shadow:none;box-shadow:none;' +
            '}';
        document.head.appendChild(s);
    }

    function collectJiaozhanSaiguoSeries(root) {
        const table = root.querySelector('table.pub_table');
        if (!table) return [];
        const cols = getJiaozhanYapanBeizhuIndices(table);
        const sgIdx = cols.saiguo >= 0 ? cols.saiguo : 4;
        const rows = Array.from(table.querySelectorAll('tr')).filter(function(tr) {
            return tr.querySelector('td') && !tr.querySelector('th');
        });
        const raw = [];
        rows.forEach(function(tr) {
            if (tr.classList.contains('bmatch')) return;
            if (tr.classList.contains('tm500-jz-ha-hide')) return;
            const st = tr.getAttribute('style') || '';
            if (/display\s*:\s*none/i.test(st)) return;
            const tds = tr.querySelectorAll('td');
            if (tds.length <= sgIdx) return;
            const sg = (tds[sgIdx].textContent || '').replace(/\s/g, '');
            if (sg === '-' || sg === '') return;
            if (sg !== '胜' && sg !== '平' && sg !== '负') return;
            raw.push(sg);
        });
        return raw.slice().reverse();
    }

    function collectJiaozhanPanluCounts(root) {
        const c = { ying: 0, shu: 0, zou: 0 };
        const table = root.querySelector('table.pub_table');
        if (!table) return c;
        const cols = getJiaozhanYapanBeizhuIndices(table);
        const sgIdx = cols.saiguo >= 0 ? cols.saiguo : 4;
        const plIdx = cols.panlu >= 0 ? cols.panlu : 7;
        const need = Math.max(sgIdx, plIdx);
        const rows = Array.from(table.querySelectorAll('tr')).filter(function(tr) {
            return tr.querySelector('td') && !tr.querySelector('th');
        });
        rows.forEach(function(tr) {
            if (tr.classList.contains('bmatch')) return;
            if (tr.classList.contains('tm500-jz-ha-hide')) return;
            const st = tr.getAttribute('style') || '';
            if (/display\s*:\s*none/i.test(st)) return;
            const tds = tr.querySelectorAll('td');
            if (tds.length <= need) return;
            const sg = (tds[sgIdx].textContent || '').replace(/\s/g, '');
            if (sg === '-' || sg === '') return;
            if (sg !== '胜' && sg !== '平' && sg !== '负') return;
            const pl = (tds[plIdx].textContent || '').replace(/\s/g, '');
            if (pl === '赢') c.ying++;
            else if (pl === '输') c.shu++;
            else if (pl === '走') c.zou++;
        });
        return c;
    }

    function renderJiaozhanPanluStack(panluStackEl, counts) {
        panluStackEl.textContent = '';
        const bar = document.createElement('div');
        bar.className = 'tm500-jz-panlu-bar';
        const total = counts.ying + counts.shu + counts.zou;
        if (total < 1) {
            const seg = document.createElement('div');
            seg.className = 'tm500-jz-pl-seg tm500-jz-pl-empty';
            seg.style.flex = '1 1 0';
            bar.appendChild(seg);
            panluStackEl.setAttribute('aria-label', '盘路构成，暂无数据');
        } else {
            const parts = [
                { n: counts.ying, cls: 'tm500-jz-pl-ying', lab: '赢' },
                { n: counts.zou, cls: 'tm500-jz-pl-zou', lab: '走' },
                { n: counts.shu, cls: 'tm500-jz-pl-shu', lab: '输' }
            ];
            const tip = '盘路 赢' + counts.ying + ' 走' + counts.zou + ' 输' + counts.shu;
            panluStackEl.setAttribute('aria-label', tip);
            parts.forEach(function(p) {
                if (p.n < 1) return;
                const seg = document.createElement('div');
                seg.className = 'tm500-jz-pl-seg ' + p.cls;
                seg.style.flex = p.n + ' 1 0%';
                const ratio = p.n / total;
                if (ratio < 0.2) seg.style.minWidth = '16px';
                seg.title = p.lab + ' ' + p.n + '/' + total;
                const num = document.createElement('span');
                num.className = 'tm500-jz-pl-num';
                num.textContent = String(p.n);
                if (ratio < 0.22) num.style.fontSize = '10px';
                seg.appendChild(num);
                bar.appendChild(seg);
            });
        }
        panluStackEl.appendChild(bar);
    }

    function normalizeJiaozhanChartsHost(host) {
        const cap = host.querySelector('.tm500-jz-sg-caption');
        if (cap) cap.remove();
        let wrap = host.querySelector('.tm500-jz-jz-charts-wrap');
        let strip = host.querySelector('.tm500-jz-saiguo-strip');
        let panlu = host.querySelector('.tm500-jz-panlu-stack');
        if (!wrap) {
            wrap = document.createElement('div');
            wrap.className = 'tm500-jz-jz-charts-wrap';
            if (strip) {
                host.insertBefore(wrap, strip);
                wrap.appendChild(strip);
            } else {
                strip = document.createElement('div');
                strip.className = 'tm500-jz-saiguo-strip';
                wrap.appendChild(strip);
                host.appendChild(wrap);
            }
        }
        if (!strip) {
            strip = document.createElement('div');
            strip.className = 'tm500-jz-saiguo-strip';
            wrap.insertBefore(strip, wrap.firstChild);
        } else if (strip.parentNode !== wrap) {
            wrap.insertBefore(strip, wrap.firstChild);
        }
        if (!panlu) {
            panlu = document.createElement('div');
            panlu.className = 'tm500-jz-panlu-stack';
            wrap.appendChild(panlu);
        } else if (panlu.parentNode !== wrap) {
            wrap.appendChild(panlu);
        }
        return { wrap: wrap, strip: strip, panlu: panlu };
    }

    function getJiaozhanStripMaxSlots(seriesLen) {
        const em = document.querySelector('#team_jiaozhan #limit_jz');
        let v = em ? parseInt(em.getAttribute('val'), 10) : 10;
        if (!v || v < 1) v = 10;
        if (v === 999) return Math.min(25, Math.max(seriesLen, 1));
        return Math.min(Math.max(v, 1), 30);
    }

    function buildJiaozhanSaiguoStripInner(series, maxSlot) {
        let disp = series;
        if (disp.length > maxSlot) disp = disp.slice(disp.length - maxSlot);
        const pad = Math.max(0, maxSlot - disp.length);
        const frag = document.createDocumentFragment();
        let i;
        for (i = 0; i < disp.length; i++) {
            const ch = disp[i];
            const cell = document.createElement('span');
            cell.className = 'tm500-jz-sg-cell ' +
                (ch === '胜' ? 'tm500-jz-sg-win' : ch === '平' ? 'tm500-jz-sg-draw' : 'tm500-jz-sg-loss');
            cell.textContent = ch;
            cell.setAttribute('title', ch);
            frag.appendChild(cell);
        }
        for (i = 0; i < pad; i++) {
            const cell = document.createElement('span');
            cell.className = 'tm500-jz-sg-cell tm500-jz-sg-empty';
            cell.setAttribute('aria-hidden', 'true');
            frag.appendChild(cell);
        }
        return frag;
    }

    function findJiaozhanHeaderThRow(table) {
        const trs = table.querySelectorAll('tr');
        let i;
        for (i = 0; i < trs.length; i++) {
            if (trs[i].querySelector('th')) return trs[i];
        }
        return null;
    }

    function findJiaozhanBeizhuThIndex(table) {
        const thRow = findJiaozhanHeaderThRow(table);
        if (!thRow) return -1;
        const ths = thRow.querySelectorAll('th');
        let i, t;
        for (i = 0; i < ths.length; i++) {
            if (ths[i].classList.contains('tm500-jz-bz-col')) return i;
            t = (ths[i].textContent || '').replace(/\s+/g, '');
            // 仅精确匹配，避免误命中亚盘下拉里的「初盘」选项文案
            if (t === '备注' || t === '初盘') return i;
        }
        return ths.length ? ths.length - 1 : -1;
    }

    function insertAfterJiaozhanNode(newNode, refNode) {
        if (!refNode || !refNode.parentNode) return;
        if (refNode.nextSibling) refNode.parentNode.insertBefore(newNode, refNode.nextSibling);
        else refNode.parentNode.appendChild(newNode);
    }

    /**
     * 交战历史列地图：优先表头文案 / select / 脚本 class，兼容未登录少列与登录多列（平均欧指、*门等）。
     * 返回 { saiguo, panlu, daxiao, oupeiNative, yapan, beizhu, oupei, shishi }
     */
    function getJiaozhanYapanBeizhuIndices(table) {
        const thRow = findJiaozhanHeaderThRow(table);
        const ths = thRow ? thRow.querySelectorAll('th') : [];
        const n = ths.length;
        let saiguo = -1;
        let panlu = -1;
        let daxiao = -1;
        let oupeiNative = -1;
        let yapan = -1;
        let beizhu = -1;
        let shishi = -1;
        let oupei = -1;
        let i;
        let t;

        for (i = 0; i < n; i++) {
            const th = ths[i];
            t = (th.textContent || '').replace(/\s+/g, '');
            if (saiguo < 0 && t.indexOf('赛果') !== -1) saiguo = i;
            if (panlu < 0 && t.indexOf('盘路') !== -1) panlu = i;
            // 「大小」独立列；与「盘路大小」合并列时由 panlu 覆盖，不再重复
            if (daxiao < 0 && t.indexOf('大小') !== -1 && t.indexOf('盘路') === -1) daxiao = i;
            if (oupeiNative < 0 && th.querySelector('select[name="oupei"]')) oupeiNative = i;
            // 亚盘公司列：只认 data-t=yp，避免误命中「初盘/终盘」的 pk 下拉
            if (yapan < 0 && th.querySelector('select[name="yapan"][data-t="yp"]')) yapan = i;
            if (beizhu < 0 && (
                th.classList.contains('tm500-jz-bz-col') || t === '备注' || t === '初盘'
            )) beizhu = i;
            if (oupei < 0 && (
                th.classList.contains('tm500-jz-op-col') || t === '欧赔'
            )) oupei = i;
            if (shishi < 0 && (
                th.classList.contains('tm500-jz-ss-col') || t === '实时'
            )) shishi = i;
        }
        // 无 yp 时再退到任意 yapan select（登录 *门 列常见）
        if (yapan < 0) {
            for (i = 0; i < n; i++) {
                if (ths[i].querySelector('select[name="yapan"]')) {
                    yapan = i;
                    break;
                }
            }
        }

        // 兜底：旧版未登录少列 / 异常表头
        if (saiguo < 0) saiguo = n > 4 ? 4 : -1;
        if (panlu < 0) {
            if (yapan >= 0 && yapan + 1 < n) panlu = yapan + 1;
            else if (n >= 8) panlu = 7;
        }
        if (yapan < 0) {
            yapan = n >= 10 ? 6 : (n < 2 ? 6 : Math.max(0, n - 4));
        }
        if (beizhu < 0) {
            beizhu = findJiaozhanBeizhuThIndex(table);
            if (beizhu < 0) beizhu = n >= 10 ? 9 : (n < 2 ? 9 : n - 1);
        }
        if (oupeiNative < 0 && n > 5) {
            // 未登录常见固定欧指列；登录则已由 select 命中
            if (n < 10) oupeiNative = 5;
        }
        // 登录「平均欧指」无 select 时：表头文案兜底（勿命中脚本「欧赔」列）
        if (oupeiNative < 0) {
            for (i = 0; i < n; i++) {
                t = (ths[i].textContent || '').replace(/\s+/g, '');
                if (ths[i].classList.contains('tm500-jz-op-col') || t === '欧赔') continue;
                if (t.indexOf('平均欧指') !== -1 || t.indexOf('欧指') !== -1) {
                    oupeiNative = i;
                    break;
                }
            }
        }

        // 脚本插入列：相对备注列左右邻接再确认一次
        if (beizhu >= 0 && n > 0) {
            if (shishi < 0 && beizhu + 1 < n) {
                const nextTh = ths[beizhu + 1];
                const nt = nextTh ? (nextTh.textContent || '').replace(/\s+/g, '') : '';
                if (nt === '实时' || (nextTh && nextTh.classList.contains('tm500-jz-ss-col'))) {
                    shishi = beizhu + 1;
                }
            }
            if (shishi < 0 && beizhu > 0) {
                const prevTh = ths[beizhu - 1];
                const pt = prevTh ? (prevTh.textContent || '').replace(/\s+/g, '') : '';
                if (pt === '实时' || (prevTh && prevTh.classList.contains('tm500-jz-ss-col'))) {
                    shishi = beizhu - 1;
                }
            }
            if (oupei < 0 && beizhu > 0) {
                const leftTh = ths[beizhu - 1];
                const lt = leftTh ? (leftTh.textContent || '').replace(/\s+/g, '') : '';
                if (lt === '欧赔' || (leftTh && leftTh.classList.contains('tm500-jz-op-col'))) {
                    oupei = beizhu - 1;
                }
            }
        }

        return {
            saiguo: saiguo,
            panlu: panlu,
            daxiao: daxiao,
            oupeiNative: oupeiNative,
            yapan: yapan,
            shishi: shishi,
            beizhu: beizhu,
            oupei: oupei
        };
    }

    const HIDE_NATIVE_COL_STYLE_ID = 'tm500-hide-native-col-style-158';
    const HIDE_NATIVE_COL_CLASS = 'tm500-hide-native-col';

    function injectHideNativeColStyle() {
        if (document.getElementById(HIDE_NATIVE_COL_STYLE_ID)) return;
        const s = document.createElement('style');
        s.id = HIDE_NATIVE_COL_STYLE_ID;
        s.textContent =
            '.' + HIDE_NATIVE_COL_CLASS + '{' +
            'display:none!important;' +
            'width:0!important;min-width:0!important;max-width:0!important;' +
            'padding:0!important;margin:0!important;border:none!important;' +
            'overflow:hidden!important;font-size:0!important;line-height:0!important;' +
            '}';
        document.head.appendChild(s);
    }

    function clearPubTableHiddenNativeCols(table) {
        if (!table) return;
        const marked = table.querySelectorAll('.' + HIDE_NATIVE_COL_CLASS);
        let i;
        for (i = 0; i < marked.length; i++) {
            marked[i].classList.remove(HIDE_NATIVE_COL_CLASS);
        }
    }

    function hidePubTableColumnsByIndices(table, indices) {
        if (!table || !indices || !indices.length) return;
        const uniq = [];
        let i, j, idx;
        for (i = 0; i < indices.length; i++) {
            idx = indices[i];
            if (typeof idx !== 'number' || idx < 0 || uniq.indexOf(idx) !== -1) continue;
            uniq.push(idx);
        }
        if (!uniq.length) return;
        injectHideNativeColStyle();
        const rows = table.querySelectorAll('tr');
        for (i = 0; i < rows.length; i++) {
            const cells = [];
            const kids = rows[i].children;
            for (j = 0; j < kids.length; j++) {
                if (kids[j].tagName === 'TH' || kids[j].tagName === 'TD') cells.push(kids[j]);
            }
            for (j = 0; j < uniq.length; j++) {
                idx = uniq[j];
                if (cells[idx]) cells[idx].classList.add(HIDE_NATIVE_COL_CLASS);
            }
        }
        const cols = table.querySelectorAll('colgroup col');
        for (j = 0; j < uniq.length; j++) {
            idx = uniq[j];
            if (cols[idx]) cols[idx].classList.add(HIDE_NATIVE_COL_CLASS);
        }
    }

    /**
     * 交战历史：隐藏原生平均欧指 / 亚盘(*门) / 盘路 / 大小（DOM 保留，供 AJAX/读数）。
     * 不隐藏脚本插入的欧赔 / 初盘 / 实时。
     * 仅按表头/select 明确命中隐藏，不用列数兜底，避免未登录少列误伤。
     */
    function hideJiaozhanNativeOddsColumns(table) {
        if (!table) return;
        clearPubTableHiddenNativeCols(table);
        const thRow = findJiaozhanHeaderThRow(table);
        if (!thRow) return;
        const ths = thRow.querySelectorAll('th');
        const n = ths.length;
        const cols = getJiaozhanYapanBeizhuIndices(table);
        const keep = {};
        if (cols.oupei >= 0) keep[cols.oupei] = 1;
        if (cols.beizhu >= 0) keep[cols.beizhu] = 1;
        if (cols.shishi >= 0) keep[cols.shishi] = 1;
        const hideIdx = [];
        function pushHide(i) {
            if (i < 0 || keep[i] || hideIdx.indexOf(i) !== -1) return;
            hideIdx.push(i);
        }
        let i;
        let t;
        for (i = 0; i < n; i++) {
            if (keep[i]) continue;
            const th = ths[i];
            t = (th.textContent || '').replace(/\s+/g, '');
            if (th.querySelector('select[name="oupei"]')) {
                pushHide(i);
                continue;
            }
            if (th.querySelector('select[name="yapan"][data-t="yp"]') ||
                th.querySelector('select[name="yapan"]')) {
                pushHide(i);
                continue;
            }
            if (t.indexOf('平均欧指') !== -1 || (t.indexOf('欧指') !== -1 && t !== '欧赔')) {
                pushHide(i);
                continue;
            }
            if (t.indexOf('盘路') !== -1 || (t.indexOf('大小') !== -1 && t.indexOf('盘路') === -1)) {
                pushHide(i);
            }
        }
        hidePubTableColumnsByIndices(table, hideIdx);
    }

    function findZhanjiHeaderCellIndices(table) {
        const out = { panlu: -1, daxiao: -1, panikou: -1 };
        if (!table) return out;
        const trs = table.querySelectorAll('tr');
        let header = null;
        let i;
        for (i = 0; i < trs.length; i++) {
            if (trs[i].querySelector('th')) {
                header = trs[i];
                break;
            }
        }
        if (!header) return out;
        const cells = [];
        const kids = header.children;
        for (i = 0; i < kids.length; i++) {
            if (kids[i].tagName === 'TH' || kids[i].tagName === 'TD') cells.push(kids[i]);
        }
        for (i = 0; i < cells.length; i++) {
            const t = (cells[i].textContent || '').replace(/\s+/g, '');
            if (out.panlu < 0 && t.indexOf('盘路') !== -1) out.panlu = i;
            if (out.daxiao < 0 && t.indexOf('大小') !== -1 && t.indexOf('盘路') === -1) out.daxiao = i;
            if (out.panikou < 0 && t.indexOf('盘口') !== -1 &&
                !cells[i].classList.contains('tm500-zj-yp-col') &&
                !cells[i].classList.contains('tm500-zj2-yp-col')) {
                out.panikou = i;
            }
        }
        return out;
    }

    /** 近期战绩 / 主客场等表：隐藏原生盘路、大小、盘口列（不碰脚本「亚盘」列） */
    function hideZhanjiNativePanluDaxiaoColumns(table) {
        if (!table) return;
        clearPubTableHiddenNativeCols(table);
        const idx = findZhanjiHeaderCellIndices(table);
        const hideIdx = [];
        if (idx.panlu >= 0) hideIdx.push(idx.panlu);
        if (idx.daxiao >= 0) hideIdx.push(idx.daxiao);
        if (idx.panikou >= 0) hideIdx.push(idx.panikou);
        hidePubTableColumnsByIndices(table, hideIdx);
    }

    function hideAllZhanjiNativePanluDaxiaoColumns() {
        if (!isShujuFenxiPage()) return;
        const ypOn = isZhanjiYapanModeOn();
        const ids = [
            'team_zhanji_0', 'team_zhanji_1',
            'team_zhanji1_0', 'team_zhanji1_1',
            'team_zhanji2_0', 'team_zhanji2_1'
        ];
        ids.forEach(function(tid) {
            if (!ypOn && isZhanjiYapanTargetTeamId(tid)) return;
            const root = document.getElementById(tid);
            if (!root) return;
            const table = findZhanjiPubTable(root);
            if (table) hideZhanjiNativePanluDaxiaoColumns(table);
        });
    }

    function relocateJiaozhanShishiColumnToRight(table, beizhuIdx) {
        const thRow = findJiaozhanHeaderThRow(table);
        if (!thRow || beizhuIdx <= 0) return;
        const ths = thRow.querySelectorAll('th');
        const ssTh = ths[beizhuIdx - 1];
        const bzTh = ths[beizhuIdx];
        if (!ssTh || !bzTh) return;
        insertAfterJiaozhanNode(ssTh, bzTh);
        const rows = Array.from(table.querySelectorAll('tr')).filter(function(tr) {
            return tr.querySelector('td') && !tr.querySelector('th');
        });
        rows.forEach(function(tr) {
            const tds = tr.querySelectorAll('td');
            const ssTd = tds[beizhuIdx - 1];
            const bzTd = tds[beizhuIdx];
            if (ssTd && bzTd) insertAfterJiaozhanNode(ssTd, bzTd);
        });
    }

    /** 在「备注」列左侧插入「欧赔」列（初盘 胜/平/负） */
    function ensureJiaozhanOupeiColumn(table) {
        let cols = getJiaozhanYapanBeizhuIndices(table);
        const beizhuIdx = cols.beizhu;
        if (beizhuIdx < 0) return cols;
        if (cols.oupei >= 0) return cols;
        const thRow = findJiaozhanHeaderThRow(table);
        if (!thRow) return cols;
        const ths = thRow.querySelectorAll('th');
        const refTh = ths[beizhuIdx];
        if (!refTh || !refTh.parentNode) return cols;
        const newTh = document.createElement('th');
        newTh.textContent = '欧赔';
        newTh.className = 'tm500-jz-op-col';
        newTh.setAttribute('title', '欧赔实时：胜 平 负；悬停赔率看初盘对比弹窗');
        refTh.parentNode.insertBefore(newTh, refTh);
        const rows = Array.from(table.querySelectorAll('tr')).filter(function(tr) {
            return tr.querySelector('td') && !tr.querySelector('th');
        });
        rows.forEach(function(tr) {
            const tds = tr.querySelectorAll('td');
            const refTd = tds[beizhuIdx];
            if (!refTd || !refTd.parentNode) return;
            const newTd = document.createElement('td');
            newTd.className = 'tm500-jz-op-cell';
            newTd.textContent = '-';
            refTd.parentNode.insertBefore(newTd, refTd);
        });
        table.dataset.tm500JzOupeiCol = '1';
        return getJiaozhanYapanBeizhuIndices(table);
    }

    /** 确保列顺序：… | 欧赔 | 备注 | 实时 */
    function ensureJiaozhanShishiColumn(table) {
        let cols = getJiaozhanYapanBeizhuIndices(table);
        const beizhuIdx = cols.beizhu;
        if (beizhuIdx < 0) return cols;
        // 旧版「实时」曾在备注左侧：先挪到右侧，再插欧赔
        if (cols.shishi >= 0 && cols.shishi === beizhuIdx - 1) {
            const thRow0 = findJiaozhanHeaderThRow(table);
            const ths0 = thRow0 ? thRow0.querySelectorAll('th') : [];
            const leftTh = ths0[beizhuIdx - 1];
            if (leftTh && (leftTh.classList.contains('tm500-jz-ss-col') ||
                ((leftTh.textContent || '').replace(/\s+/g, '') === '实时'))) {
                relocateJiaozhanShishiColumnToRight(table, beizhuIdx);
            }
        }
        ensureJiaozhanOupeiColumn(table);
        cols = getJiaozhanYapanBeizhuIndices(table);
        if (cols.shishi < 0) {
            const thRow = findJiaozhanHeaderThRow(table);
            if (!thRow) return cols;
            const ths = thRow.querySelectorAll('th');
            const refTh = ths[cols.beizhu];
            if (!refTh) return cols;
            const newTh = document.createElement('th');
            newTh.textContent = '实时';
            newTh.className = 'tm500-jz-ss-col';
            insertAfterJiaozhanNode(newTh, refTh);
            const rows = Array.from(table.querySelectorAll('tr')).filter(function(tr) {
                return tr.querySelector('td') && !tr.querySelector('th');
            });
            rows.forEach(function(tr) {
                const tds = tr.querySelectorAll('td');
                const refTd = tds[cols.beizhu];
                if (!refTd) return;
                const newTd = document.createElement('td');
                newTd.className = 'tm500-jz-ss-cell';
                newTd.textContent = '-';
                insertAfterJiaozhanNode(newTd, refTd);
            });
            table.dataset.tm500JzShishiCol = '1';
        }
        // 表头已有欧赔/实时时，补上后出现的本场行（勾选「包含本场」才显示）缺格
        syncJiaozhanScriptColumnCells(table);
        return getJiaozhanYapanBeizhuIndices(table);
    }

    /** 按表头把脚本列（欧赔/实时）补进缺格的数据行，避免本场行少 td 导致初盘/实时写不到 */
    function syncJiaozhanScriptColumnCells(table) {
        const thRow = findJiaozhanHeaderThRow(table);
        if (!thRow) return;
        const ths = thRow.querySelectorAll('th');
        const rows = Array.from(table.querySelectorAll('tr')).filter(function(tr) {
            return tr.querySelector('td') && !tr.querySelector('th');
        });
        rows.forEach(function(tr) {
            let i;
            for (i = 0; i < ths.length; i++) {
                const th = ths[i];
                const isOp = th.classList.contains('tm500-jz-op-col');
                const isSs = th.classList.contains('tm500-jz-ss-col');
                if (!isOp && !isSs) continue;
                const cells = tr.querySelectorAll('td');
                const cell = cells[i];
                const needClass = isOp ? 'tm500-jz-op-cell' : 'tm500-jz-ss-cell';
                if (cell && cell.classList.contains(needClass)) continue;
                const newTd = document.createElement('td');
                newTd.className = needClass;
                newTd.textContent = '-';
                if (cell) tr.insertBefore(newTd, cell);
                else tr.appendChild(newTd);
            }
        });
    }

    const JZ_BEIZHU_STYLE_ID = 'tm500-jz-beizhu-style-196';
    const JZ_SHISHI_STYLE_ID = 'tm500-jz-shishi-style-205';
    const JZ_OUPEI_STYLE_ID = 'tm500-jz-oupei-style-209';
    const JZ_OUPEI_TIP_ID = 'tm500-jz-op-tip';
    const JZ_TABLE_WIDE_STYLE_ID = 'tm500-jz-table-wide-198';

    /** 解除站点 table/colgroup/th 定宽，否则仅改 CSS 无法撑开备注列（每张表只执行一次，避免反复触发布局抖动） */
    function relaxJiaozhanPubTableWidths(table) {
        if (!table) return;
        if (table.dataset.tm500JzWidthsRelaxed === '1') return;
        table.dataset.tm500JzWidthsRelaxed = '1';
        table.removeAttribute('width');
        try {
            if (isShujuV2Layout()) {
                table.style.setProperty('width', 'max-content', 'important');
                table.style.setProperty('min-width', '100%', 'important');
            } else {
                table.style.setProperty('width', '100%', 'important');
            }
            table.style.setProperty('max-width', 'none', 'important');
            table.style.setProperty('table-layout', 'auto', 'important');
        } catch (eW) {}
        let cols, ci;
        try {
            cols = table.querySelectorAll('colgroup col');
            for (ci = 0; ci < cols.length; ci++) {
                cols[ci].removeAttribute('width');
                cols[ci].style.setProperty('width', 'auto', 'important');
            }
            if (cols.length) {
                cols[0].style.setProperty('min-width', '56px', 'important');
                cols[0].style.setProperty('max-width', '90px', 'important');
            }
        } catch (eC) {}
        try {
            const wCells = table.querySelectorAll('th[width], td[width]');
            for (ci = 0; ci < wCells.length; ci++) wCells[ci].removeAttribute('width');
        } catch (eT) {}
    }

    /** 放宽交战历史表格外层与 .M_content 的定宽，表格随可视区域变宽（为备注/盘口留空间） */
    const DZ_NAME_STYLE_ID = 'tm500-dz-name-style-217';

    /** 对阵列：战绩表主/客约6.5字超长省略（默认表与亚盘列模式都生效）；交战历史约9字 */
    function injectDzTeamNameStyle() {
        const legacyIds = [
            'tm500-dz-name-style-199', 'tm500-dz-name-style-202',
            'tm500-dz-name-style-203', 'tm500-dz-name-style-204',
            'tm500-dz-name-style-205', 'tm500-dz-name-style-206',
            'tm500-dz-name-style-207', 'tm500-dz-name-style-208',
            'tm500-dz-name-style-209', 'tm500-dz-name-style-210',
            'tm500-dz-name-style-211', 'tm500-dz-name-style-212',
            'tm500-dz-name-style-213', 'tm500-dz-name-style-214',
            'tm500-dz-name-style-215', 'tm500-dz-name-style-216'
        ];
        legacyIds.forEach(function(id) {
            const el = document.getElementById(id);
            if (el) el.remove();
        });
        if (document.getElementById(DZ_NAME_STYLE_ID)) return;
        const s = document.createElement('style');
        s.id = DZ_NAME_STYLE_ID;
        const ypOn = 'html[data-tm500-zj-yp="1"] ';
        s.textContent =
            ypOn + '.odds_zj_tubiao table.pub_table,' +
            ypOn + '.M_box.record table.pub_table{' +
            'table-layout:fixed!important;width:100%!important;' +
            'border-collapse:collapse;' +
            'overflow:hidden!important;' +
            '}' +
            ypOn + '.odds_zj_tubiao .pub_table th.th_one,' +
            ypOn + '.odds_zj_tubiao .pub_table td.td_one,' +
            ypOn + '.M_box.record .pub_table th.th_one,' +
            ypOn + '.M_box.record .pub_table td.td_one{' +
            'width:48px!important;min-width:48px!important;max-width:48px!important;' +
            'white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;' +
            'box-sizing:border-box!important;' +
            '}' +
            ypOn + '.odds_zj_tubiao .pub_table th:nth-child(2),' +
            ypOn + '.odds_zj_tubiao .pub_table td:nth-child(2),' +
            ypOn + '.M_box.record .pub_table th:nth-child(2),' +
            ypOn + '.M_box.record .pub_table td:nth-child(2){' +
            'width:58px!important;min-width:58px!important;max-width:58px!important;' +
            'white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;' +
            'box-sizing:border-box!important;' +
            '}' +
            /* 战绩对阵格：主6.5 + 比分 + 客6.5；默认表也禁止队名换行 */
            '.odds_zj_tubiao .pub_table td.dz,' +
            '.odds_zj_tubiao .pub_table th .dz,' +
            '.M_box.record .pub_table td.dz,' +
            '.M_box.record .pub_table th .dz{' +
            'box-sizing:border-box!important;overflow:hidden!important;' +
            'padding-left:2px!important;padding-right:2px!important;' +
            '}' +
            ypOn + '.odds_zj_tubiao .pub_table td.dz,' +
            ypOn + '.odds_zj_tubiao .pub_table th .dz,' +
            ypOn + '.M_box.record .pub_table td.dz,' +
            ypOn + '.M_box.record .pub_table th .dz{' +
            'width:auto!important;' +
            'min-width:0!important;' +
            'max-width:none!important;' +
            '}' +
            '#team_jiaozhan .pub_table td.dz,' +
            '#team_jiaozhan .pub_table th .dz{' +
            'width:calc(18em + 44px)!important;' +
            'min-width:calc(18em + 44px)!important;' +
            'max-width:none!important;' +
            'box-sizing:border-box!important;overflow:hidden!important;' +
            'padding-left:4px!important;padding-right:4px!important;' +
            '}' +
            '.odds_zj_tubiao .pub_table td.dz > a,' +
            '.odds_zj_tubiao .pub_table th .dz,' +
            '.M_box.record .pub_table td.dz > a,' +
            '.M_box.record .pub_table th .dz,' +
            '#team_jiaozhan .pub_table td.dz > a,' +
            '#team_jiaozhan .pub_table th .dz{' +
            'display:flex!important;' +
            'flex-direction:row!important;' +
            'align-items:center!important;' +
            'justify-content:center!important;' +
            'width:100%!important;' +
            'max-width:100%!important;' +
            'box-sizing:border-box!important;' +
            'overflow:hidden!important;' +
            'gap:0;' +
            '}' +
            /* 战绩主/客：定宽 + 超长省略（悬停 title 看全称） */
            '.odds_zj_tubiao .pub_table .dz .dz-l,' +
            '.odds_zj_tubiao .pub_table .dz .dz-r,' +
            '.M_box.record .pub_table .dz .dz-l,' +
            '.M_box.record .pub_table .dz .dz-r{' +
            'float:none!important;' +
            'display:block!important;' +
            'flex:0 0 6.5em!important;' +
            'width:6.5em!important;' +
            'min-width:0!important;' +
            'max-width:6.5em!important;' +
            'white-space:nowrap!important;' +
            'word-break:keep-all!important;' +
            'overflow:hidden!important;' +
            'text-overflow:ellipsis!important;' +
            'box-sizing:border-box!important;' +
            '}' +
            ypOn + '.odds_zj_tubiao .pub_table .dz .dz-l,' +
            ypOn + '.odds_zj_tubiao .pub_table .dz .dz-r,' +
            ypOn + '.M_box.record .pub_table .dz .dz-l,' +
            ypOn + '.M_box.record .pub_table .dz .dz-r{' +
            'flex:1 1 0!important;' +
            'width:0!important;' +
            '}' +
            '#team_jiaozhan .pub_table .dz .dz-l,' +
            '#team_jiaozhan .pub_table .dz .dz-r{' +
            'float:none!important;' +
            'display:block!important;' +
            'flex:0 0 9em!important;' +
            'width:9em!important;' +
            'min-width:9em!important;' +
            'max-width:9em!important;' +
            'white-space:nowrap!important;' +
            'word-break:keep-all!important;' +
            'overflow:hidden!important;' +
            'text-overflow:ellipsis!important;' +
            'box-sizing:border-box!important;' +
            '}' +
            '.odds_zj_tubiao .pub_table .dz .dz-l,' +
            '.M_box.record .pub_table .dz .dz-l,' +
            '#team_jiaozhan .pub_table .dz .dz-l{' +
            'text-align:right!important;' +
            '}' +
            '.odds_zj_tubiao .pub_table .dz .dz-r,' +
            '.M_box.record .pub_table .dz .dz-r,' +
            '#team_jiaozhan .pub_table .dz .dz-r{' +
            'text-align:left!important;' +
            '}' +
            '.odds_zj_tubiao .pub_table .dz em,' +
            '.M_box.record .pub_table .dz em,' +
            '#team_jiaozhan .pub_table .dz em{' +
            'float:none!important;' +
            'display:block!important;' +
            'flex:0 0 36px!important;' +
            'width:36px!important;min-width:36px!important;max-width:36px!important;' +
            'text-align:center!important;' +
            'box-sizing:border-box!important;' +
            'overflow:hidden!important;' +
            '}' +
            '.tm500-zj2-limit-wrap,' +
            '.tm500-zj2-ha-wrap{' +
            'width:auto!important;min-width:0!important;max-width:none!important;' +
            'display:inline-flex!important;' +
            '}' +
            '.tm500-zj2-limit-wrap .tm500-zj2-limit{' +
            'width:auto!important;min-width:2.6em!important;max-width:none!important;' +
            'display:inline-block!important;padding:4px 8px!important;font-size:12px!important;' +
            '}' +
            '.tm500-zj2-ha-wrap .tm500-zj2-ha{' +
            'width:auto!important;min-width:0!important;max-width:none!important;' +
            'display:inline-block!important;padding:1px 5px!important;' +
            '}';
        document.head.appendChild(s);
    }

    function ensureDzTeamNameTitles(scope) {
        const root = scope || document;
        root.querySelectorAll(
            '#team_jiaozhan td.dz .dz-l, #team_jiaozhan td.dz .dz-r,' +
            '.M_box.record td.dz .dz-l, .M_box.record td.dz .dz-r'
        ).forEach(function(el) {
            const name = (el.textContent || '').replace(/\s+/g, ' ').trim();
            if (name) el.setAttribute('title', name);
        });
    }

    function injectJiaozhanTableWideStyle() {
        const legacy192 = document.getElementById('tm500-jz-table-wide-192');
        const legacy193 = document.getElementById('tm500-jz-table-wide-193');
        const legacy195 = document.getElementById('tm500-jz-table-wide-195');
        const legacy196 = document.getElementById('tm500-jz-table-wide-196');
        if (legacy192) legacy192.remove();
        if (legacy193) legacy193.remove();
        if (legacy195) legacy195.remove();
        if (legacy196) legacy196.remove();
        injectDzTeamNameStyle();
        if (document.getElementById(JZ_TABLE_WIDE_STYLE_ID)) return;
        const s = document.createElement('style');
        s.id = JZ_TABLE_WIDE_STYLE_ID;
        const v2 = isShujuV2Layout();
        s.textContent =
            '#team_jiaozhan,' +
            '#team_jiaozhan form#jiaozhan,' +
            '#team_jiaozhan .M_content_t,' +
            '.odds_content #team_jiaozhan{' +
            (v2
                ? 'width:100%!important;max-width:100%!important;'
                : 'max-width:none!important;width:min(100%,calc(100vw - 120px))!important;') +
            'box-sizing:border-box;' +
            '}' +
            '#team_jiaozhan .M_content{' +
            'max-width:100%!important;' +
            'width:100%!important;' +
            'box-sizing:border-box;' +
            (v2 ? 'overflow-x:auto!important;' : 'max-width:none!important;') +
            '}' +
            '#team_jiaozhan table.pub_table{' +
            (v2
                ? 'width:max-content!important;min-width:100%!important;'
                : 'width:100%!important;') +
            'max-width:none!important;' +
            'table-layout:auto!important;' +
            'box-sizing:border-box;' +
            '}' +
            '#team_jiaozhan table.pub_table col{' +
            'width:auto!important;' +
            '}' +
            '#team_jiaozhan table.pub_table col:first-child{' +
            'min-width:56px!important;max-width:90px!important;width:auto!important;' +
            '}' +
            '#team_jiaozhan table.pub_table th:first-child,' +
            '#team_jiaozhan table.pub_table td:first-child{' +
            'min-width:56px!important;max-width:90px!important;width:auto!important;' +
            'padding:4px 5px!important;box-sizing:border-box!important;' +
            'white-space:nowrap!important;writing-mode:horizontal-tb!important;' +
            'text-orientation:mixed!important;overflow:hidden;text-overflow:ellipsis;' +
            '}' +
            '#team_jiaozhan table.pub_table th.tm500-jz-bz-col,' +
            '#team_jiaozhan table.pub_table td.tm500-jz-bz-cell{' +
            'width:auto!important;min-width:128px!important;max-width:none!important;' +
            '}' +
            '#team_jiaozhan table.pub_table th.tm500-jz-op-col,' +
            '#team_jiaozhan table.pub_table td.tm500-jz-op-cell{' +
            'width:auto!important;min-width:88px!important;max-width:none!important;' +
            '}' +
            '#team_jiaozhan table.pub_table th.tm500-jz-ss-col,' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell{' +
            'width:auto!important;min-width:96px!important;max-width:none!important;' +
            '}';
        document.head.appendChild(s);
    }

    function injectJiaozhanBeizhuStyle() {
        const legacy189 = document.getElementById('tm500-jz-beizhu-style-189');
        const legacy190 = document.getElementById('tm500-jz-beizhu-style-190');
        const legacy194 = document.getElementById('tm500-jz-beizhu-style-194');
        const legacy195 = document.getElementById('tm500-jz-beizhu-style-195');
        if (legacy189) legacy189.remove();
        if (legacy190) legacy190.remove();
        if (legacy194) legacy194.remove();
        if (legacy195) legacy195.remove();
        if (document.getElementById(JZ_BEIZHU_STYLE_ID)) return;
        const s = document.createElement('style');
        s.id = JZ_BEIZHU_STYLE_ID;
        s.textContent =
            '#team_jiaozhan table.pub_table th.tm500-jz-bz-col,' +
            '#team_jiaozhan table.pub_table td.tm500-jz-bz-cell{' +
            'min-width:128px!important;width:auto!important;max-width:none!important;' +
            'padding:5px 4px!important;white-space:nowrap!important;word-break:keep-all!important;' +
            'vertical-align:middle;line-height:1.25;font-size:12px;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-bz-cell .tm500-jz-yp-align{' +
            'display:inline-grid;grid-template-columns:2.6em 6.2em 2.6em;column-gap:2px;' +
            'align-items:center;white-space:nowrap;vertical-align:middle;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-bz-cell .tm500-jz-yp-l{' +
            'text-align:right;justify-self:stretch;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-bz-cell .tm500-jz-yp-m{' +
            'text-align:center;justify-self:stretch;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-bz-cell .tm500-jz-yp-r{' +
            'text-align:left;justify-self:stretch;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-bz-cell .tm500-jz-bz-pk{' +
            'display:inline-block;margin:0;padding:1px 3px;border-radius:3px;' +
            'font-size:10px!important;line-height:1.2;font-weight:600;' +
            'color:#66bb6a!important;background:transparent;border:none;' +
            'max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;' +
            'box-sizing:border-box;vertical-align:middle;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-bz-cell .tm500-jz-bz-pk.tm500-jz-pk-shou{' +
            'color:#64b5f6!important;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-bz-cell .tm500-jz-bz-odds{' +
            'font-size:11px;font-weight:600;color:#333;font-variant-numeric:tabular-nums;' +
            '}';
        document.head.appendChild(s);
    }

    function injectJiaozhanShishiStyle() {
        const legacy201 = document.getElementById('tm500-jz-shishi-style-201');
        const legacy202 = document.getElementById('tm500-jz-shishi-style-202');
        const legacy203 = document.getElementById('tm500-jz-shishi-style-203');
        const legacy204 = document.getElementById('tm500-jz-shishi-style-204');
        if (legacy201) legacy201.remove();
        if (legacy202) legacy202.remove();
        if (legacy203) legacy203.remove();
        if (legacy204) legacy204.remove();
        if (document.getElementById(JZ_SHISHI_STYLE_ID)) return;
        const s = document.createElement('style');
        s.id = JZ_SHISHI_STYLE_ID;
        s.textContent =
            '#team_jiaozhan table.pub_table th.tm500-jz-ss-col,' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell{' +
            'min-width:110px!important;width:auto!important;max-width:none!important;' +
            'padding:5px 4px!important;white-space:nowrap!important;word-break:keep-all!important;' +
            'vertical-align:middle;line-height:1.25;font-size:12px;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell .tm500-jz-yp-align{' +
            'display:inline-grid;grid-template-columns:2.6em 6.2em 2.6em;column-gap:2px;' +
            'align-items:center;white-space:nowrap;vertical-align:middle;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell .tm500-jz-yp-l{' +
            'text-align:right;justify-self:stretch;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell .tm500-jz-yp-m{' +
            'text-align:center;justify-self:stretch;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell .tm500-jz-yp-r{' +
            'text-align:left;justify-self:stretch;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell .tm500-jz-ss-pk{' +
            'display:inline-block;margin:0;padding:1px 4px;border-radius:3px;' +
            'font-size:10px!important;line-height:1.2;font-weight:600;' +
            'color:#66bb6a!important;background:transparent;border:1px solid transparent;' +
            'max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;' +
            'box-sizing:border-box;vertical-align:middle;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell .tm500-jz-ss-pk.tm500-jz-pk-shou{' +
            'color:#64b5f6!important;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell .tm500-jz-ss-pk.tm500-jz-ss-pk-up{' +
            'background:#fde2e4!important;border-color:#f5b5ba!important;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell .tm500-jz-ss-pk.tm500-jz-ss-pk-down{' +
            'background:#e3f2fd!important;border-color:#90caf9!important;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell .tm500-jz-ss-pk-arr{' +
            'display:inline-block;margin-left:1px;font-size:10px;font-weight:700;line-height:1;' +
            'color:inherit;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell .tm500-jz-ss-odds{' +
            'font-size:11px;font-weight:600;color:#333;font-variant-numeric:tabular-nums;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell .tm500-jz-ss-odds.tm500-jz-ss-odds-up{' +
            'color:#c62828!important;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell .tm500-jz-ss-odds.tm500-jz-ss-odds-down{' +
            'color:#2e7d32!important;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-ss-cell .tm500-jz-ss-arr{' +
            'display:inline-block;margin-left:1px;font-size:10px;font-weight:700;line-height:1;' +
            '}';
        document.head.appendChild(s);
    }

    function injectJiaozhanOupeiStyle() {
        const legacy202 = document.getElementById('tm500-jz-oupei-style-202');
        const legacy203 = document.getElementById('tm500-jz-oupei-style-203');
        const legacy204 = document.getElementById('tm500-jz-oupei-style-204');
        const legacy205 = document.getElementById('tm500-jz-oupei-style-205');
        const legacy206 = document.getElementById('tm500-jz-oupei-style-206');
        const legacy207 = document.getElementById('tm500-jz-oupei-style-207');
        const legacy208 = document.getElementById('tm500-jz-oupei-style-208');
        if (legacy202) legacy202.remove();
        if (legacy203) legacy203.remove();
        if (legacy204) legacy204.remove();
        if (legacy205) legacy205.remove();
        if (legacy206) legacy206.remove();
        if (legacy207) legacy207.remove();
        if (legacy208) legacy208.remove();
        if (document.getElementById(JZ_OUPEI_STYLE_ID)) {
            bindJiaozhanOupeiTipOnce();
            return;
        }
        const s = document.createElement('style');
        s.id = JZ_OUPEI_STYLE_ID;
        s.textContent =
            '#team_jiaozhan table.pub_table th.tm500-jz-op-col,' +
            '#team_jiaozhan table.pub_table td.tm500-jz-op-cell{' +
            'min-width:96px!important;width:auto!important;max-width:none!important;' +
            'padding:5px 5px!important;white-space:nowrap;' +
            'vertical-align:middle;line-height:1.38;font-size:12px;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-op-cell .tm500-jz-op-odds{' +
            'display:inline-block;font-size:11px;font-weight:600;color:#333;cursor:help;' +
            'padding:1px 3px;border-radius:2px;line-height:1.25;box-sizing:border-box;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-op-cell .tm500-jz-op-odds + .tm500-jz-op-odds{' +
            'margin-left:3px;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-op-cell .tm500-jz-op-odds.tm500-jz-op-odds-up{' +
            'color:#c62828!important;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-op-cell .tm500-jz-op-odds.tm500-jz-op-odds-down{' +
            'color:#2e7d32!important;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-op-cell .tm500-jz-op-odds.tm500-jz-op-odds-bg-up{' +
            'color:#842029!important;background:#fde2e4!important;border:1px solid #f5b5ba;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-op-cell .tm500-jz-op-odds.tm500-jz-op-odds-bg-down{' +
            'color:#0f5132!important;background:#d1e7dd!important;border:1px solid #a3cfbb;' +
            '}' +
            '#team_jiaozhan table.pub_table td.tm500-jz-op-cell .tm500-jz-op-arr{' +
            'display:inline-block;margin-left:1px;font-size:10px;font-weight:700;line-height:1;' +
            '}' +
            '#' + JZ_OUPEI_TIP_ID + '{' +
            'position:fixed;z-index:2147483000;display:none;pointer-events:none;' +
            'box-sizing:border-box;padding:8px 10px;border-radius:6px;' +
            'background:#fff;color:#222;' +
            'border:1px solid #e2e5ea;' +
            'box-shadow:0 6px 18px rgba(20,28,40,.12);' +
            'font:12px/1.45 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;' +
            '}' +
            '#' + JZ_OUPEI_TIP_ID + ' table.tm500-jz-op-tip-table{' +
            'border-collapse:collapse;border-spacing:0;margin:0;' +
            '}' +
            '#' + JZ_OUPEI_TIP_ID + ' table.tm500-jz-op-tip-table th,' +
            '#' + JZ_OUPEI_TIP_ID + ' table.tm500-jz-op-tip-table td{' +
            'padding:2px 8px;white-space:nowrap;text-align:right;' +
            'font-variant-numeric:tabular-nums;' +
            '}' +
            '#' + JZ_OUPEI_TIP_ID + ' table.tm500-jz-op-tip-table th{' +
            'font-weight:700;color:#111;border-bottom:1px solid #eef0f3;' +
            'padding-bottom:4px;margin-bottom:2px;' +
            '}' +
            '#' + JZ_OUPEI_TIP_ID + ' table.tm500-jz-op-tip-table th:first-child,' +
            '#' + JZ_OUPEI_TIP_ID + ' table.tm500-jz-op-tip-table td:first-child{' +
            'text-align:left;color:#6b7280;font-weight:500;padding-left:0;' +
            '}' +
            '#' + JZ_OUPEI_TIP_ID + ' table.tm500-jz-op-tip-table td{' +
            'color:#111;font-weight:600;' +
            '}' +
            '#' + JZ_OUPEI_TIP_ID + ' table.tm500-jz-op-tip-table td.up{color:#c62828;}' +
            '#' + JZ_OUPEI_TIP_ID + ' table.tm500-jz-op-tip-table td.down{color:#2e7d32;}';
        document.head.appendChild(s);
        bindJiaozhanOupeiTipOnce();
    }

    function tagJiaozhanBeizhuHeaderTh(table, cols) {
        if (cols.beizhu < 0) return;
        const thRow = findJiaozhanHeaderThRow(table);
        if (!thRow) return;
        const ths = thRow.querySelectorAll('th');
        if (cols.oupei >= 0 && ths[cols.oupei]) {
            ths[cols.oupei].classList.add('tm500-jz-op-col');
            ths[cols.oupei].setAttribute('title', '欧赔实时：胜 平 负；悬停赔率看初盘对比弹窗');
        }
        if (cols.shishi >= 0 && ths[cols.shishi]) ths[cols.shishi].classList.add('tm500-jz-ss-col');
        if (ths[cols.beizhu]) {
            const bzTh = ths[cols.beizhu];
            bzTh.classList.add('tm500-jz-bz-col');
            const cur = (bzTh.textContent || '').replace(/\s+/g, '');
            if (cur === '备注' || cur === '' || cur === '-') {
                bzTh.textContent = '初盘';
            }
            if (!bzTh.getAttribute('title')) bzTh.setAttribute('title', '亚盘初盘');
        }
    }

    function widenJiaozhanBeizhuColumnCells(table, cols) {
        const rows = table.querySelectorAll('tr');
        let ri;
        for (ri = 0; ri < rows.length; ri++) {
            const tr = rows[ri];
            const tds = tr.querySelectorAll('td');
            if (!tds.length) continue;
            if (cols.oupei >= 0 && tds.length > cols.oupei) tds[cols.oupei].classList.add('tm500-jz-op-cell');
            if (cols.shishi >= 0 && tds.length > cols.shishi) tds[cols.shishi].classList.add('tm500-jz-ss-cell');
            if (cols.beizhu >= 0 && tds.length > cols.beizhu) tds[cols.beizhu].classList.add('tm500-jz-bz-cell');
        }
    }
    function splitJiaozhanRemarkDisplayParts(txt) {
        const t = (txt || '').replace(/\s+/g, ' ').trim();
        if (!t || t === '-') return null;
        const parts = t.split(' ');
        const isDec = function(s) {
            return /^-?\d+(\.\d+)?$/.test(s);
        };
        if (parts.length >= 3 && isDec(parts[0]) && isDec(parts[parts.length - 1])) {
            return {
                left: parts[0],
                mid: parts.slice(1, -1).join(' '),
                right: parts[parts.length - 1]
            };
        }
        if (parts.length === 2 && isDec(parts[0]) && !isDec(parts[1])) {
            return { left: parts[0], mid: parts[1], right: '' };
        }
        return null;
    }

    function formatJiaozhanOddsTwoDecimals(val) {
        const s = String(val == null ? '' : val).trim().replace(/,/g, '.');
        if (!s || !/^\d+(\.\d+)?$/.test(s)) return s;
        const n = parseFloat(s);
        return isFinite(n) ? n.toFixed(2) : s;
    }

    function formatJiaozhanOddsPairInSeg(seg) {
        if (!seg) return seg;
        return {
            left: seg.left ? formatJiaozhanOddsTwoDecimals(seg.left) : seg.left,
            mid: seg.mid,
            right: seg.right ? formatJiaozhanOddsTwoDecimals(seg.right) : seg.right
        };
    }

    function parseJiaozhanOddsNumber(val) {
        const s = String(val == null ? '' : val).trim().replace(/,/g, '.');
        if (!s || !/^\d+(\.\d+)?$/.test(s)) return NaN;
        const n = parseFloat(s);
        return isFinite(n) ? n : NaN;
    }

    function getJiaozhanYapanOddsSegFromTd(td) {
        if (!td) return null;
        const raw = td.getAttribute('data-tm500-jz-cell-val') || (td.textContent || '');
        return splitJiaozhanRemarkDisplayParts(raw.replace(/\s+/g, ' ').trim());
    }

    /** 让球方：无「受/受让」= 主队让 → 主赔；否则客赔 */
    function getJiaozhanRangqiuFangSideByHandicapName(nameStr) {
        return isJiaozhanYapanHomeReceiving(nameStr) ? 'away' : 'home';
    }

    function getJiaozhanRangqiuFangOddsFromApi(o, side) {
        if (!o || typeof o !== 'object') return NaN;
        const raw = side === 'away' ? o.AWAYMONEYLINE : o.HOMEMONEYLINE;
        return parseJiaozhanOddsNumber(raw);
    }

    function getJiaozhanRangqiuFangOddsFromSeg(seg, side) {
        if (!seg) return NaN;
        return parseJiaozhanOddsNumber(side === 'away' ? seg.right : seg.left);
    }

    function clearJiaozhanShishiOddsChgMarks(sTd) {
        if (!sTd) return;
        const oddsEls = sTd.querySelectorAll('.tm500-jz-ss-odds');
        let i;
        for (i = 0; i < oddsEls.length; i++) {
            oddsEls[i].classList.remove('tm500-jz-ss-odds-up', 'tm500-jz-ss-odds-down');
            const arr = oddsEls[i].querySelector('.tm500-jz-ss-arr');
            if (arr) arr.remove();
        }
    }

    function markJiaozhanShishiRangqiuOddsChg(sTd, side, dir) {
        if (!sTd || !side || !dir) return;
        const oddsEls = sTd.querySelectorAll('.tm500-jz-ss-odds');
        if (!oddsEls.length) return;
        const sp = side === 'away' ? oddsEls[oddsEls.length - 1] : oddsEls[0];
        if (!sp) return;
        sp.classList.remove('tm500-jz-ss-odds-up', 'tm500-jz-ss-odds-down');
        sp.classList.add(dir === 'up' ? 'tm500-jz-ss-odds-up' : 'tm500-jz-ss-odds-down');
        let arr = sp.querySelector('.tm500-jz-ss-arr');
        if (!arr) {
            arr = document.createElement('span');
            arr.className = 'tm500-jz-ss-arr';
            sp.appendChild(arr);
        }
        arr.textContent = dir === 'up' ? '↑' : '↓';
    }

    function applyJiaozhanShishiRangqiuOddsChg(table, cols, pairs, chuMap, zhongMap) {
        if (cols.shishi < 0 || cols.beizhu < 0 || !pairs || !pairs.length) return;
        const EPS = 0.0005;
        pairs.forEach(function(p) {
            const tds = p.tr.querySelectorAll('td');
            if (tds.length <= cols.shishi || tds.length <= cols.beizhu) return;
            const sTd = tds[cols.shishi];
            const bTd = tds[cols.beizhu];
            clearJiaozhanShishiOddsChgMarks(sTd);
            const chu = chuMap && chuMap[p.fid];
            const zh = zhongMap && zhongMap[p.fid];
            let side;
            let chuOdds;
            let zhOdds;
            if (chu || zh) {
                const name = String((chu && chu.HANDICAPLINENAME) || (zh && zh.HANDICAPLINENAME) || '').trim();
                side = getJiaozhanRangqiuFangSideByHandicapName(name);
                chuOdds = getJiaozhanRangqiuFangOddsFromApi(chu, side);
                zhOdds = getJiaozhanRangqiuFangOddsFromApi(zh, side);
            } else {
                const bSeg = getJiaozhanYapanOddsSegFromTd(bTd);
                const sSeg = getJiaozhanYapanOddsSegFromTd(sTd);
                const pkName = stripJiaozhanNumericHandicapFromMid((bSeg && bSeg.mid) || (sSeg && sSeg.mid) || '');
                side = getJiaozhanRangqiuFangSideByHandicapName(pkName);
                chuOdds = getJiaozhanRangqiuFangOddsFromSeg(bSeg, side);
                zhOdds = getJiaozhanRangqiuFangOddsFromSeg(sSeg, side);
            }
            if (!isFinite(chuOdds) || !isFinite(zhOdds)) return;
            const diff = zhOdds - chuOdds;
            if (diff > EPS) markJiaozhanShishiRangqiuOddsChg(sTd, side, 'up');
            else if (diff < -EPS) markJiaozhanShishiRangqiuOddsChg(sTd, side, 'down');
        });
    }

    function renderJiaozhanYapanOddsCell(td, txt, opts) {
        opts = opts || {};
        const cellCls = opts.cellClass || 'tm500-jz-bz-cell';
        const oddsCls = opts.oddsClass || 'tm500-jz-bz-odds';
        const pkCls = opts.pkClass || 'tm500-jz-bz-pk';
        const align = opts.align !== false;
        const norm = (txt || '').replace(/\s+/g, ' ').trim();
        let seg = splitJiaozhanRemarkDisplayParts(txt);
        if (seg) seg = formatJiaozhanOddsPairInSeg(seg);
        const normKey = (seg ?
            [seg.left, seg.mid, seg.right].filter(function(x) { return x; }).join(' ') : norm) +
            (align ? '|a1' : '');
        if (td.getAttribute('data-tm500-jz-cell-val') === normKey) return;
        td.setAttribute('data-tm500-jz-cell-val', normKey);
        td.classList.add(cellCls);
        if (!seg) {
            td.textContent = txt;
            return;
        }
        td.textContent = '';
        const spL = document.createElement('span');
        spL.className = oddsCls + (align ? ' tm500-jz-yp-l' : '');
        spL.textContent = seg.left || '';
        const spM = document.createElement('span');
        spM.className = pkCls + (align ? ' tm500-jz-yp-m' : '');
        spM.textContent = seg.mid || '';
        if (seg.mid) spM.setAttribute('title', seg.mid);
        if ((seg.mid || '').indexOf('受') !== -1) spM.classList.add('tm500-jz-pk-shou');
        else spM.classList.add('tm500-jz-pk-rang');
        const spR = document.createElement('span');
        spR.className = oddsCls + (align ? ' tm500-jz-yp-r' : '');
        spR.textContent = seg.right || '';
        if (align) {
            const row = document.createElement('span');
            row.className = 'tm500-jz-yp-align';
            row.appendChild(spL);
            row.appendChild(spM);
            row.appendChild(spR);
            td.appendChild(row);
        } else {
            td.appendChild(spL);
            td.appendChild(document.createTextNode(' '));
            td.appendChild(spM);
            if (seg.right) {
                td.appendChild(document.createTextNode(' '));
                td.appendChild(spR);
            }
        }
    }

    function renderJiaozhanBeizhuCell(bTd, txt) {
        renderJiaozhanYapanOddsCell(bTd, txt, {
            cellClass: 'tm500-jz-bz-cell',
            oddsClass: 'tm500-jz-bz-odds',
            pkClass: 'tm500-jz-bz-pk',
            align: true
        });
    }

    function renderJiaozhanShishiCell(sTd, txt) {
        renderJiaozhanYapanOddsCell(sTd, txt, {
            cellClass: 'tm500-jz-ss-cell',
            oddsClass: 'tm500-jz-ss-odds',
            pkClass: 'tm500-jz-ss-pk',
            align: true
        });
    }

    function formatJiaozhanOupeiAjaxText(o) {
        if (!o || typeof o !== 'object') return '';
        const w = formatJiaozhanOddsTwoDecimals(String(o.WIN != null ? o.WIN : '').trim());
        const d = formatJiaozhanOddsTwoDecimals(String(o.DRAW != null ? o.DRAW : '').trim());
        const l = formatJiaozhanOddsTwoDecimals(String(o.LOST != null ? o.LOST : '').trim());
        if (!w && !d && !l) return '';
        const parts = [];
        if (w) parts.push(w);
        if (d) parts.push(d);
        if (l) parts.push(l);
        return parts.join(' ');
    }

    function formatJiaozhanOupeiSignedNum(n, digits) {
        if (!isFinite(n)) return '';
        const d = digits == null ? 2 : digits;
        const s = n.toFixed(d);
        if (n > 0) return '+' + s;
        return s;
    }

    /** 百分比 = 差额 / (初盘 - 1) */
    function formatJiaozhanOupeiPct(diff, chu) {
        if (!isFinite(diff) || !isFinite(chu)) return '';
        const den = chu - 1;
        if (Math.abs(den) < 1e-9) return '';
        return formatJiaozhanOupeiSignedNum(diff / den * 100, 1) + '%';
    }

    function buildJiaozhanOupeiTipMetric(chuN, zhN) {
        const m = {
            chu: isFinite(chuN) ? chuN.toFixed(2) : '-',
            zh: isFinite(zhN) ? zhN.toFixed(2) : '-',
            diff: '-',
            pct: '-',
            d: ''
        };
        if (isFinite(chuN) && isFinite(zhN)) {
            const diff = zhN - chuN;
            m.d = Math.abs(diff) < 0.0005 ? '' : (diff > 0 ? 'up' : 'down');
            m.diff = formatJiaozhanOupeiSignedNum(diff, 2);
            m.pct = formatJiaozhanOupeiPct(diff, chuN) || '-';
        }
        return m;
    }

    /**
     * 表格数据：表头 胜/平/负；行标签 初盘/实时/差额/百分比 只出现一次
     * { headers:['胜','平','负'], metrics:[{k:'初盘', cells:[{v,d},...]}, ...] }
     */
    function buildJiaozhanOupeiTipTable(chuObj, zhObj) {
        const keys = ['WIN', 'DRAW', 'LOST'];
        const labels = ['胜', '平', '负'];
        const headers = [];
        const mets = [];
        let i;
        for (i = 0; i < keys.length; i++) {
            const chuN = getJiaozhanOupeiOutcomeNum(chuObj, keys[i]);
            const zhN = getJiaozhanOupeiOutcomeNum(zhObj, keys[i]);
            const showN = isFinite(zhN) ? zhN : chuN;
            if (!isFinite(chuN) && !isFinite(showN)) continue;
            headers.push(labels[i]);
            mets.push(buildJiaozhanOupeiTipMetric(chuN, isFinite(zhN) ? zhN : showN));
        }
        if (!headers.length) return null;
        return {
            headers: headers,
            metrics: [
                { k: '初盘', cells: mets.map(function(m) { return { v: m.chu, d: '' }; }) },
                { k: '实时', cells: mets.map(function(m) { return { v: m.zh, d: '' }; }) },
                { k: '差额', cells: mets.map(function(m) { return { v: m.diff, d: m.d }; }) },
                { k: '百分比', cells: mets.map(function(m) { return { v: m.pct, d: m.d }; }) }
            ]
        };
    }

    function getJiaozhanOupeiOutcomeNum(o, key) {
        if (!o || typeof o !== 'object') return NaN;
        return parseJiaozhanOddsNumber(o[key]);
    }

    function ensureJiaozhanOupeiTipEl() {
        let tip = document.getElementById(JZ_OUPEI_TIP_ID);
        if (tip) return tip;
        tip = document.createElement('div');
        tip.id = JZ_OUPEI_TIP_ID;
        tip.setAttribute('role', 'tooltip');
        document.body.appendChild(tip);
        return tip;
    }

    function hideJiaozhanOupeiTip() {
        const tip = document.getElementById(JZ_OUPEI_TIP_ID);
        if (!tip) return;
        tip.style.display = 'none';
        tip.textContent = '';
    }

    function positionJiaozhanOupeiTip(tip, anchorEl) {
        const rect = anchorEl.getBoundingClientRect();
        const pad = 8;
        tip.style.display = 'block';
        tip.style.left = '0px';
        tip.style.top = '0px';
        const tw = tip.offsetWidth || 260;
        const th = tip.offsetHeight || 110;
        let left = rect.left + rect.width / 2 - tw / 2;
        let top = rect.top - th - pad;
        if (top < pad) top = rect.bottom + pad;
        if (left < pad) left = pad;
        if (left + tw > window.innerWidth - pad) left = window.innerWidth - tw - pad;
        if (top + th > window.innerHeight - pad) {
            top = Math.max(pad, window.innerHeight - th - pad);
        }
        tip.style.left = Math.round(left) + 'px';
        tip.style.top = Math.round(top) + 'px';
    }

    function showJiaozhanOupeiTip(anchorEl, tableData) {
        if (!anchorEl || !tableData || !tableData.headers || !tableData.metrics) return;
        injectJiaozhanOupeiStyle();
        const tip = ensureJiaozhanOupeiTipEl();
        tip.textContent = '';
        const table = document.createElement('table');
        table.className = 'tm500-jz-op-tip-table';
        const thead = document.createElement('thead');
        const hr = document.createElement('tr');
        const corner = document.createElement('th');
        corner.textContent = '';
        hr.appendChild(corner);
        let i;
        for (i = 0; i < tableData.headers.length; i++) {
            const th = document.createElement('th');
            th.textContent = tableData.headers[i];
            hr.appendChild(th);
        }
        thead.appendChild(hr);
        table.appendChild(thead);
        const tbody = document.createElement('tbody');
        let r;
        for (r = 0; r < tableData.metrics.length; r++) {
            const metric = tableData.metrics[r];
            const tr = document.createElement('tr');
            const lab = document.createElement('td');
            lab.textContent = metric.k;
            tr.appendChild(lab);
            const cells = metric.cells || [];
            for (i = 0; i < cells.length; i++) {
                const td = document.createElement('td');
                const c = cells[i] || {};
                td.textContent = c.v == null ? '-' : String(c.v);
                if (c.d === 'up') td.className = 'up';
                else if (c.d === 'down') td.className = 'down';
                tr.appendChild(td);
            }
            tbody.appendChild(tr);
        }
        table.appendChild(tbody);
        tip.appendChild(table);
        positionJiaozhanOupeiTip(tip, anchorEl);
    }

    function bindJiaozhanOupeiTipOnce() {
        if (document.documentElement.dataset.tm500JzOpTipBound === '1') return;
        document.documentElement.dataset.tm500JzOpTipBound = '1';
        document.addEventListener('mouseover', function(ev) {
            const t = ev.target;
            if (!t || !t.closest) return;
            const cell = t.closest('td.tm500-jz-op-cell');
            if (!cell || !cell.closest('#team_jiaozhan')) return;
            const raw = cell.getAttribute('data-tm500-jz-op-tip');
            if (!raw) return;
            let tableData;
            try {
                tableData = JSON.parse(raw);
            } catch (e0) {
                return;
            }
            if (!tableData || !tableData.headers || !tableData.metrics) return;
            showJiaozhanOupeiTip(cell, tableData);
        }, true);
        document.addEventListener('mouseout', function(ev) {
            const t = ev.target;
            if (!t || !t.closest) return;
            const cell = t.closest('td.tm500-jz-op-cell');
            if (!cell || !cell.closest('#team_jiaozhan')) return;
            const rel = ev.relatedTarget;
            if (rel && (cell === rel || cell.contains(rel))) return;
            hideJiaozhanOupeiTip();
        }, true);
        window.addEventListener('scroll', hideJiaozhanOupeiTip, true);
        window.addEventListener('resize', hideJiaozhanOupeiTip);
    }

    /**
     * 欧赔列显示实时(终盘)；相对初盘：升红↑、降绿↓。
     * 背景仅标在「比分」对应的 1X2 项：主队进球>客→主胜，相等→平，主<客→客胜。
     * （不用赛果列：赛果是关注队视角，会与欧赔主客相反。）
     * 悬停表格：行=初盘/实时/差额/百分比（各一次），列=胜/平/负
     */
    function parseJiaozhanDzScoreToOupeiKey(tr) {
        if (!tr) return '';
        const dz = tr.querySelector('td.dz em') || tr.querySelector('td.dz');
        if (!dz) return '';
        const raw = (dz.textContent || '').replace(/\s+/g, '');
        const m = raw.match(/(\d+)\s*[:：\-]\s*(\d+)/);
        if (!m) return '';
        const hg = parseInt(m[1], 10);
        const ag = parseInt(m[2], 10);
        if (!isFinite(hg) || !isFinite(ag)) return '';
        if (hg > ag) return 'WIN';
        if (hg < ag) return 'LOST';
        return 'DRAW';
    }

    function resolveJiaozhanOupeiResultKey(oTd) {
        if (!oTd) return '';
        const tr = oTd.closest ? oTd.closest('tr') : null;
        return parseJiaozhanDzScoreToOupeiKey(tr);
    }

    function renderJiaozhanOupeiCellWithChg(oTd, chuObj, zhObj) {
        if (!oTd) return;
        const keys = ['WIN', 'DRAW', 'LOST'];
        const EPS = 0.0005;
        const zhTxt = formatJiaozhanOupeiAjaxText(zhObj);
        const chuTxt = formatJiaozhanOupeiAjaxText(chuObj);
        const displayTxt = zhTxt || chuTxt;
        const resultKey = resolveJiaozhanOupeiResultKey(oTd);
        const normKey = (displayTxt || '-') + '|' + (chuTxt || '') + '|' + (zhTxt || '') + '|sc:' + resultKey;
        if (oTd.getAttribute('data-tm500-jz-cell-val') === normKey) return;
        oTd.setAttribute('data-tm500-jz-cell-val', normKey);
        oTd.classList.add('tm500-jz-op-cell');
        oTd.textContent = '';
        oTd.removeAttribute('title');
        if (!displayTxt) {
            oTd.removeAttribute('data-tm500-jz-op-tip');
            oTd.textContent = '-';
            return;
        }
        const tipTable = buildJiaozhanOupeiTipTable(chuObj, zhObj);
        if (tipTable) {
            oTd.setAttribute('data-tm500-jz-op-tip', JSON.stringify(tipTable));
        } else {
            oTd.removeAttribute('data-tm500-jz-op-tip');
        }
        let i;
        for (i = 0; i < keys.length; i++) {
            const chuN = getJiaozhanOupeiOutcomeNum(chuObj, keys[i]);
            const zhN = getJiaozhanOupeiOutcomeNum(zhObj, keys[i]);
            const showN = isFinite(zhN) ? zhN : chuN;
            if (!isFinite(showN)) continue;
            if (oTd.childNodes.length) oTd.appendChild(document.createTextNode(' '));
            const sp = document.createElement('span');
            sp.className = 'tm500-jz-op-odds';
            sp.textContent = showN.toFixed(2);
            if (isFinite(chuN) && isFinite(zhN)) {
                const diff = zhN - chuN;
                const isResult = resultKey && keys[i] === resultKey;
                if (diff > EPS) {
                    sp.classList.add('tm500-jz-op-odds-up');
                    if (isResult) sp.classList.add('tm500-jz-op-odds-bg-up');
                    const arr = document.createElement('span');
                    arr.className = 'tm500-jz-op-arr';
                    arr.textContent = '↑';
                    sp.appendChild(arr);
                } else if (diff < -EPS) {
                    sp.classList.add('tm500-jz-op-odds-down');
                    if (isResult) sp.classList.add('tm500-jz-op-odds-bg-down');
                    const arr = document.createElement('span');
                    arr.className = 'tm500-jz-op-arr';
                    arr.textContent = '↓';
                    sp.appendChild(arr);
                }
            }
            oTd.appendChild(sp);
        }
    }

    function renderJiaozhanOupeiCell(oTd, txt) {
        renderJiaozhanOupeiCellWithChg(oTd, null, {
            WIN: (txt || '').split(/\s+/)[0] || '',
            DRAW: (txt || '').split(/\s+/)[1] || '',
            LOST: (txt || '').split(/\s+/)[2] || ''
        });
    }

    function applyJiaozhanOupeiFromAjaxPayload(table, cols, pairs, chuMap, zhongMap) {
        if (cols.oupei < 0) return 0;
        chuMap = chuMap || {};
        zhongMap = zhongMap || {};
        let filled = 0;
        pairs.forEach(function(p) {
            const tds = p.tr.querySelectorAll('td');
            if (tds.length <= cols.oupei) return;
            const chu = chuMap[p.fid];
            const zh = zhongMap[p.fid];
            if (!formatJiaozhanOupeiAjaxText(chu) && !formatJiaozhanOupeiAjaxText(zh)) return;
            const oTd = tds[cols.oupei];
            renderJiaozhanOupeiCellWithChg(oTd, chu, zh);
            oTd.setAttribute('data-tm500-jz-op-cp', '1');
            filled++;
        });
        return filled;
    }

    function extractJiaozhanOupeiFromNativeTd(td) {
        if (!td) return '';
        const spans = td.querySelectorAll('.pub_table_pl span, p.pub_table_pl span');
        if (spans.length >= 3) {
            const w = formatJiaozhanOddsTwoDecimals((spans[0].textContent || '').trim());
            const d = formatJiaozhanOddsTwoDecimals((spans[1].textContent || '').trim());
            const l = formatJiaozhanOddsTwoDecimals((spans[2].textContent || '').trim());
            if (w || d || l) return [w, d, l].filter(function(x) { return x; }).join(' ');
        }
        const raw = (td.textContent || '').replace(/\s+/g, ' ').trim();
        if (!raw || raw === '-') return '';
        const nums = raw.match(/\d+(?:\.\d+)?/g);
        if (nums && nums.length >= 3) {
            return [
                formatJiaozhanOddsTwoDecimals(nums[0]),
                formatJiaozhanOddsTwoDecimals(nums[1]),
                formatJiaozhanOddsTwoDecimals(nums[2])
            ].join(' ');
        }
        return '';
    }

    function findJiaozhanNativeOupeiColIndex(table) {
        const cols = getJiaozhanYapanBeizhuIndices(table);
        if (cols.oupeiNative >= 0) return cols.oupeiNative;
        const thRow = findJiaozhanHeaderThRow(table);
        if (!thRow) return 5;
        const ths = thRow.querySelectorAll('th');
        let i;
        for (i = 0; i < ths.length; i++) {
            if (ths[i].querySelector('select[name="oupei"]')) return i;
        }
        return 5;
    }

    function fillJiaozhanOupeiFromNativeDom(table, cols, pairs) {
        if (cols.oupei < 0) return;
        const nativeIdx = findJiaozhanNativeOupeiColIndex(table);
        pairs.forEach(function(p) {
            const tds = p.tr.querySelectorAll('td');
            if (tds.length <= cols.oupei || tds.length <= nativeIdx) return;
            const oTd = tds[cols.oupei];
            if (oTd.getAttribute('data-tm500-jz-op-cp') === '1') return;
            const txt = extractJiaozhanOupeiFromNativeTd(tds[nativeIdx]);
            if (!txt) return;
            renderJiaozhanOupeiCell(oTd, txt);
            oTd.setAttribute('data-tm500-jz-op-dom', '1');
        });
    }

    function fetchAndApplyJiaozhanOupei(table, cols, pairs, reqId) {
        if (isJiaozhanAjaxBlocked()) return;
        if (cols.oupei < 0 || !pairs || !pairs.length) return;
        const opSel = table.querySelector('select[name="oupei"][data-t="op"]');
        let opCid = (opSel && opSel.value !== undefined && opSel.value !== null && String(opSel.value).trim() !== '') ?
            String(opSel.value).trim() : '0';
        const origin = fenxiSiteOrigin();
        const urlChu = origin + '/fenxi1/inc/ajax.php?' + buildJiaozhanOddsAjaxQuery('oupei', opCid, pairs, '1');
        const urlZhong = origin + '/fenxi1/inc/ajax.php?' + buildJiaozhanOddsAjaxQuery('oupei', opCid, pairs, '0');

        function parseMap(text) {
            try {
                return sanitizeJiaozhanYapanAjaxMap(JSON.parse((text || '').replace(/^\uFEFF?\s*/, '')));
            } catch (e0) {
                return {};
            }
        }

        jiaozhanRemarkAjaxGet(urlChu, reqId, function(err1, text1) {
            if (!jiaozhanRemarkAjaxReqActive(reqId)) return;
            const chuMap = (!err1 && text1) ? parseMap(text1) : {};
            jiaozhanRemarkAjaxGet(urlZhong, reqId, function(err2, text2) {
                if (!jiaozhanRemarkAjaxReqActive(reqId)) return;
                const zhongMap = (!err2 && text2) ? parseMap(text2) : {};
                const n = applyJiaozhanOupeiFromAjaxPayload(table, cols, pairs, chuMap, zhongMap);
                if (n === 0) fillJiaozhanOupeiFromNativeDom(table, cols, pairs);
            });
        });
    }

    function setJiaozhanSelectValueAndNotify(sel, val) {
        if (!sel) return;
        sel.value = String(val);
        if (typeof window.jQuery === 'function' && window.jQuery.fn) {
            window.jQuery(sel).val(String(val)).trigger('change');
        } else {
            sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }

    function extractJiaozhanYapanTripleFromTd(yapanTd) {
        if (!yapanTd) return null;
        const left = yapanTd.querySelector('.table_pl_left') ||
            yapanTd.querySelector('.pub_table_pl .table_pl_left');
        const midEl = yapanTd.querySelector('.table_pl_center') ||
            yapanTd.querySelector('.pub_table_pl .table_pl_center');
        const right = yapanTd.querySelector('.table_pl_right') ||
            yapanTd.querySelector('.pub_table_pl .table_pl_right');
        let h = left ? (left.textContent || '').trim() : '';
        let mid = midEl ? (midEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
        let a = right ? (right.textContent || '').trim() : '';
        // 站点本场行常见无 left/right class，仅三个并列 span
        if ((!h || !a) && midEl && midEl.parentNode) {
            const kids = midEl.parentNode.children;
            const spans = [];
            let si;
            for (si = 0; si < kids.length; si++) {
                if (kids[si].tagName === 'SPAN') spans.push(kids[si]);
            }
            if (spans.length >= 3) {
                if (!h) h = (spans[0].textContent || '').trim();
                if (!mid) mid = (spans[1].textContent || '').replace(/\s+/g, ' ').trim();
                if (!a) a = (spans[2].textContent || '').trim();
            }
        }
        if (!h && !mid && !a) {
            const p = yapanTd.querySelector('p.pub_table_pl') || yapanTd.querySelector('.pub_table_pl');
            if (p) {
                const spans = p.querySelectorAll('span');
                if (spans.length >= 3) {
                    h = (spans[0].textContent || '').trim();
                    mid = (spans[1].textContent || '').replace(/\s+/g, ' ').trim();
                    a = (spans[2].textContent || '').trim();
                }
            }
        }
        h = formatJiaozhanOddsTwoDecimals(h);
        a = formatJiaozhanOddsTwoDecimals(a);
        if (!h && !mid && !a) return null;
        return { left: h, mid: mid, right: a };
    }

    function extractJiaozhanChupanYapanText(yapanTd) {
        if (!yapanTd) return '';
        const triple = extractJiaozhanYapanTripleFromTd(yapanTd);
        if (triple && (triple.left || triple.right || triple.mid)) {
            // 有赔率时优先完整「主赔 盘口 客赔」；勿只返回盘名
            if (triple.left || triple.right) {
                const parts = [];
                if (triple.left) parts.push(triple.left);
                if (triple.mid) parts.push(triple.mid);
                if (triple.right) parts.push(triple.right);
                return parts.join(' ');
            }
        }
        const ti = (yapanTd.getAttribute('title') || '').trim();
        if (ti && triple && triple.mid && ti !== triple.mid) return ti + ' ' + triple.mid;
        if (ti) return ti;
        if (triple && triple.mid) return triple.mid;
        const p = yapanTd.querySelector('p.pub_table_pl');
        if (p) {
            const raw = (p.textContent || '').replace(/\s+/g, ' ').trim();
            if (raw && raw !== '-') return raw;
        }
        const all = (yapanTd.textContent || '').replace(/\s+/g, ' ').trim();
        return all && all !== '-' ? all : '';
    }

    let jiaozhanRemarkAjaxReqId = 0;

    function getJiaozhanTrFid(tr) {
        const fidAttr = tr.getAttribute('fid');
        if (fidAttr) return String(fidAttr);
        const link = tr.querySelector('a[href*="shuju-"]');
        if (!link) return '';
        const m = ((link.getAttribute('href') || '') + '').match(/shuju-(\d+)\.shtml/i);
        return m ? m[1] : '';
    }

    function getJiaozhanYapanCompanyIdFromTable(table) {
        const yp = table && (table.querySelector('select[name="yapan"][data-t="yp"]') ||
            table.querySelector('select[name="yapan"]'));
        let cid = (yp && yp.value !== undefined && yp.value !== null && String(yp.value).trim() !== '')
            ? String(yp.value).trim() : '5';
        if (cid === '0' || cid === '') cid = '5';
        return cid;
    }

    function getJiaozhanTrSid(tr, cidOpt) {
        const s = tr.getAttribute('sid');
        // 本场行站点常写 sid=1 占位，不能带进批量 ajax（会拖垮初盘/实时）
        if (s !== null && s !== '' && s !== '1') return String(s);
        if (cidOpt) return String(cidOpt);
        return '5';
    }

    function isJiaozhanIncludeBmatchChecked(root) {
        const scope = root || document.getElementById('team_jiaozhan') || document;
        const cb = scope.querySelector('input[name="bhbc"]');
        if (!cb) return false;
        return !!(cb.checked || cb.getAttribute('checked'));
    }

    function isJiaozhanDataRowVisible(tr) {
        if (!tr) return false;
        const st = tr.getAttribute('style') || '';
        if (/display\s*:\s*none/i.test(st)) return false;
        try {
            if (typeof window.getComputedStyle === 'function' &&
                window.getComputedStyle(tr).display === 'none') return false;
        } catch (eVis) {}
        return true;
    }

    /** 与站点初盘 ajax 一致：fenxi1/inc/ajax.php（fid[]/sid[] 与各行 tr 对应；勾选「包含本场」时强制含 bmatch） */
    function collectJiaozhanRemarkAjaxPairs(table) {
        const out = [];
        const root = document.getElementById('team_jiaozhan');
        const includeBmatch = isJiaozhanIncludeBmatchChecked(root);
        const cid = getJiaozhanYapanCompanyIdFromTable(table);
        const rows = Array.from(table.querySelectorAll('tr')).filter(function(tr) {
            return tr.querySelector('td') && !tr.querySelector('th');
        });
        rows.forEach(function(tr) {
            const isBmatch = tr.classList.contains('bmatch');
            if (isBmatch) {
                if (!includeBmatch && !isJiaozhanDataRowVisible(tr)) return;
            } else if (!isJiaozhanDataRowVisible(tr)) {
                return;
            }
            const fid = getJiaozhanTrFid(tr);
            if (!fid) return;
            out.push({ tr: tr, fid: fid, sid: getJiaozhanTrSid(tr, cid) });
        });
        return out;
    }

    /** 与站点亚盘/欧赔 ajax 一致：t=yapan|oupei；p_t 1=初盘 0=终盘；fid[]/sid[] 各两轮 */
    function buildJiaozhanOddsAjaxQuery(tName, cid, pairs, pT) {
        const t = tName || 'yapan';
        const pt = pT == null || pT === '' ? '1' : String(pT);
        const ts = Date.now();
        const enc = encodeURIComponent;
        const c = enc(String(cid));
        const parts = ['_=' + ts, 't=' + enc(t), 'cid=' + c];
        let rep, i;
        for (rep = 0; rep < 2; rep++) {
            for (i = 0; i < pairs.length; i++) {
                parts.push('fid%5B%5D=' + enc(pairs[i].fid));
            }
        }
        parts.push('p_t=' + enc(pt));
        for (rep = 0; rep < 2; rep++) {
            for (i = 0; i < pairs.length; i++) {
                parts.push('sid%5B%5D=' + enc(pairs[i].sid));
            }
        }
        parts.push('r=1');
        return parts.join('&');
    }

    function buildJiaozhanYapanChupanAjaxQuery(cid, pairs, pT) {
        return buildJiaozhanOddsAjaxQuery('yapan', cid, pairs, pT);
    }

    function sanitizeJiaozhanYapanAjaxMap(raw) {
        if (!raw || typeof raw !== 'object') return {};
        const out = {};
        Object.keys(raw).forEach(function(k) {
            if (/^\d+$/.test(k)) out[k] = raw[k];
        });
        return out;
    }

    const JZ_YP_CHG_STYLE_ID = 'tm500-jz-yp-chg-style-199';

    function injectJiaozhanYapanChgStyle() {
        const legacy191 = document.getElementById('tm500-jz-yp-chg-style-191');
        const legacy197 = document.getElementById('tm500-jz-yp-chg-style-197');
        if (legacy191) legacy191.remove();
        if (legacy197) legacy197.remove();
        if (document.getElementById(JZ_YP_CHG_STYLE_ID)) return;
        const s = document.createElement('style');
        s.id = JZ_YP_CHG_STYLE_ID;
        s.textContent =
            '#team_jiaozhan table.pub_table p.pub_table_pl .table_pl_center.tm500-jz-yp-chg-up,' +
            '#team_jiaozhan table.pub_table .pub_table_pl .table_pl_center.tm500-jz-yp-chg-up,' +
            '#team_jiaozhan table.pub_table .table_pl_center.tm500-jz-yp-chg-up{' +
            'display:inline-block!important;margin:0!important;' +
            'padding:0 1px!important;line-height:1.15!important;border-radius:2px;' +
            'box-sizing:border-box!important;' +
            'background:#fde2e4!important;color:#842029!important;font-weight:600;' +
            'border:1px solid #f5b5ba!important;' +
            '}' +
            '#team_jiaozhan table.pub_table p.pub_table_pl .table_pl_center.tm500-jz-yp-chg-down,' +
            '#team_jiaozhan table.pub_table .pub_table_pl .table_pl_center.tm500-jz-yp-chg-down,' +
            '#team_jiaozhan table.pub_table .table_pl_center.tm500-jz-yp-chg-down{' +
            'display:inline-block!important;margin:0!important;' +
            'padding:0 1px!important;line-height:1.15!important;border-radius:2px;' +
            'box-sizing:border-box!important;' +
            'background:#d8f3dc!important;color:#0f5132!important;font-weight:600;' +
            'border:1px solid #b6e6c1!important;' +
            '}';
        document.head.appendChild(s);
    }

    function parseJiaozhanYapanHandicapLineNum(o) {
        if (!o || typeof o !== 'object') return NaN;
        const s = String(o.HANDICAPLINE != null ? o.HANDICAPLINE : '').trim().replace(/,/g, '.');
        if (!s) return NaN;
        const x = parseFloat(s);
        return isFinite(x) ? x : NaN;
    }

    /** 去掉盘名前缀「受让」或单字「受」（500 页面常用「受一球」等） */
    function stripJiaozhanYapanHandicapPrefix(raw) {
        let s = String(raw || '').replace(/\s+/g, '').replace(/／/g, '/');
        if (s.indexOf('受让') === 0) return s.slice(2);
        if (s.charAt(0) === '受') return s.slice(1);
        return s;
    }

    /** 主队是否受让（复制为正数；与站点「受*」展示一致） */
    function isJiaozhanYapanHomeReceiving(nameStr) {
        const name = String(nameStr || '').trim();
        return name.indexOf('受让') === 0 || name.charAt(0) === '受';
    }

    /** 单档盘口文案 → 让球绝对值（球），不含受让符号 */
    function parseJiaozhanYapanOneBallTerm(term) {
        const s = String(term || '').replace(/\s/g, '');
        if (!s) return NaN;
        const defs = [
            ['两球半', 2.5], ['三球半', 3.5], ['四球半', 4.5],
            ['两球', 2], ['三球', 3], ['四球', 4],
            ['球半', 1.5],
            ['半球', 0.5], ['一球', 1],
            ['平手', 0]
        ];
        let i;
        for (i = 0; i < defs.length; i++) {
            if (s === defs[i][0]) return defs[i][1];
        }
        return NaN;
    }

    /**
     * 从 HANDICAPLINENAME 解析可比较的盘口数值（四分之一盘取两档均值，如 平手/半球→0.25，半球/一球→0.75）。
     * 前缀「受让」记为负向档位（与站点常见展示一致，仅用于初终对比）。
     */
    function parseJiaozhanYapanHandicapNameToFloat(nameStr) {
        let raw = String(nameStr || '').replace(/\s+/g, '').replace(/／/g, '/');
        if (!raw) return NaN;
        let sign = 1;
        if (raw.indexOf('受让') === 0) {
            sign = -1;
            raw = raw.slice(2);
        } else if (raw.charAt(0) === '受') {
            sign = -1;
            raw = raw.slice(1);
        }
        if (!raw) return NaN;
        const parts = raw.split('/');
        if (parts.length >= 2) {
            const a = parseJiaozhanYapanOneBallTerm(parts[0]);
            const b = parseJiaozhanYapanOneBallTerm(parts[1]);
            if (isFinite(a) && isFinite(b)) return sign * (a + b) / 2;
            if (isFinite(a)) return sign * a;
            if (isFinite(b)) return sign * b;
            return NaN;
        }
        const single = parseJiaozhanYapanOneBallTerm(raw);
        return isFinite(single) ? sign * single : NaN;
    }

    /** 优先用盘名（四分之一盘），否则用 HANDICAPLINE 数值，供初终盘升降对比 */
    function parseJiaozhanYapanCompareLine(o) {
        if (!o || typeof o !== 'object') return NaN;
        const name = String(o.HANDICAPLINENAME != null ? o.HANDICAPLINENAME : '').trim();
        const byName = parseJiaozhanYapanHandicapNameToFloat(name);
        if (isFinite(byName)) return byName;
        return parseJiaozhanYapanHandicapLineNum(o);
    }

    /** 相对初盘：终盘档位更大视为升盘(浅红)，更小视为降盘(淡绿)；盘名与数值均可参与比较 */
    function applyJiaozhanYapanChgMarks(table, cols, pairs, chuMap, zhongMap) {
        if (!pairs || !pairs.length) return;
        const EPS = 1e-4;
        pairs.forEach(function(p) {
            const tds = p.tr.querySelectorAll('td');
            if (tds.length <= cols.yapan) return;
            const yTd = tds[cols.yapan];
            const ctr = yTd.querySelector('p.pub_table_pl .table_pl_center') ||
                yTd.querySelector('.pub_table_pl .table_pl_center') ||
                yTd.querySelector('.table_pl_center');
            if (ctr) {
                ctr.classList.remove('tm500-jz-yp-chg-up', 'tm500-jz-yp-chg-down');
            }
            if (!ctr) return;
            const chu = chuMap && chuMap[p.fid];
            const zh = zhongMap && zhongMap[p.fid];
            const a = parseJiaozhanYapanCompareLine(chu);
            const b = parseJiaozhanYapanCompareLine(zh);
            if (!isFinite(a) || !isFinite(b)) return;
            const diff = b - a;
            if (diff > EPS) ctr.classList.add('tm500-jz-yp-chg-up');
            else if (diff < -EPS) ctr.classList.add('tm500-jz-yp-chg-down');
        });
    }

    /** 读取盘口名（去掉升降箭头） */
    function getJiaozhanPkNameFromTd(td, pkSel) {
        if (!td) return '';
        const pk = td.querySelector(pkSel);
        if (!pk) return '';
        const clone = pk.cloneNode(true);
        const arrs = clone.querySelectorAll('.tm500-jz-ss-pk-arr, .tm500-jz-yp-chg-arr');
        let i;
        for (i = 0; i < arrs.length; i++) arrs[i].remove();
        return (clone.textContent || '').replace(/\s+/g, '').replace(/[↑↓]/g, '').trim();
    }

    function resolveJiaozhanYapanLineForCompare(ajaxObj, td, pkSel) {
        let n = parseJiaozhanYapanCompareLine(ajaxObj);
        if (isFinite(n)) return n;
        const name = getJiaozhanPkNameFromTd(td, pkSel);
        if (name) return parseJiaozhanYapanHandicapNameToFloat(name);
        return NaN;
    }

    function markJiaozhanShishiPkDir(pk, dir) {
        if (!pk) return;
        pk.classList.remove('tm500-jz-ss-pk-up', 'tm500-jz-ss-pk-down');
        const oldArr = pk.querySelector('.tm500-jz-ss-pk-arr');
        if (oldArr) oldArr.remove();
        if (dir !== 'up' && dir !== 'down') return;
        pk.classList.add(dir === 'up' ? 'tm500-jz-ss-pk-up' : 'tm500-jz-ss-pk-down');
        const arr = document.createElement('span');
        arr.className = 'tm500-jz-ss-pk-arr';
        arr.textContent = dir === 'up' ? '↑' : '↓';
        pk.appendChild(arr);
    }

    /**
     * 实时列盘口相对初盘：按「上盘让球绝对值」升降。
     * 升盘（让球加深，如 平手→受* / 半球→一球）→ 浅红↑；
     * 退盘（让球变浅，如 半球→平手/半球）→ 浅蓝↓。
     */
    function applyJiaozhanShishiPkChgMarks(table, cols, pairs, chuMap, zhongMap) {
        if (!pairs || !pairs.length || cols.shishi < 0) return;
        injectJiaozhanShishiStyle();
        const EPS = 1e-4;
        chuMap = chuMap || {};
        zhongMap = zhongMap || {};
        pairs.forEach(function(p) {
            const tds = p.tr.querySelectorAll('td');
            if (tds.length <= cols.shishi) return;
            const sTd = tds[cols.shishi];
            const bTd = cols.beizhu >= 0 && tds.length > cols.beizhu ? tds[cols.beizhu] : null;
            const pk = sTd.querySelector('.tm500-jz-ss-pk');
            if (!pk) return;
            const chuName = getJiaozhanPkNameFromTd(bTd, '.tm500-jz-bz-pk');
            const zhName = getJiaozhanPkNameFromTd(sTd, '.tm500-jz-ss-pk');
            let a = chuName ? parseJiaozhanYapanHandicapNameToFloat(chuName) : NaN;
            let b = zhName ? parseJiaozhanYapanHandicapNameToFloat(zhName) : NaN;
            if (!isFinite(a)) a = parseJiaozhanYapanCompareLine(chuMap[p.fid]);
            if (!isFinite(b)) b = parseJiaozhanYapanCompareLine(zhongMap[p.fid]);
            if (!isFinite(a) || !isFinite(b)) {
                markJiaozhanShishiPkDir(pk, '');
                return;
            }
            const absDiff = Math.abs(b) - Math.abs(a);
            if (absDiff > EPS) markJiaozhanShishiPkDir(pk, 'up');
            else if (absDiff < -EPS) markJiaozhanShishiPkDir(pk, 'down');
            else markJiaozhanShishiPkDir(pk, '');
        });
    }

    function jiaozhanYapanFetchChuZhongAndApplyMarks(table, cols, pairs, cid, reqId) {
        injectJiaozhanYapanChgStyle();
        const origin = fenxiSiteOrigin();
        const urlChu = origin + '/fenxi1/inc/ajax.php?' + buildJiaozhanYapanChupanAjaxQuery(cid, pairs, '1');
        jiaozhanRemarkAjaxGet(urlChu, reqId, function(err1, text1) {
            if (!jiaozhanRemarkAjaxReqActive(reqId)) return;
            let chuMap = {};
            if (!err1 && text1) {
                try {
                    chuMap = sanitizeJiaozhanYapanAjaxMap(JSON.parse((text1 || '').replace(/^\uFEFF?\s*/, '')));
                } catch (e0) {}
            }
            const urlZhong = origin + '/fenxi1/inc/ajax.php?' + buildJiaozhanYapanChupanAjaxQuery(cid, pairs, '0');
            jiaozhanRemarkAjaxGet(urlZhong, reqId, function(err2, text2) {
                if (!jiaozhanRemarkAjaxReqActive(reqId)) return;
                let zhongMap = {};
                if (!err2 && text2) {
                    try {
                        zhongMap = sanitizeJiaozhanYapanAjaxMap(JSON.parse((text2 || '').replace(/^\uFEFF?\s*/, '')));
                    } catch (e1) {}
                }
                applyJiaozhanYapanChgMarks(table, cols, pairs, chuMap, zhongMap);
                applyJiaozhanShishiFromAjaxPayload(table, cols, pairs, zhongMap);
                fillMissingJiaozhanShishiFromYapanDom(table, cols, pairs);
                fillMissingJiaozhanRemarkFromZhongMap(table, cols, pairs, zhongMap);
                applyJiaozhanShishiRangqiuOddsChg(table, cols, pairs, chuMap, zhongMap);
                applyJiaozhanShishiPkChgMarks(table, cols, pairs, chuMap, zhongMap);
                fillMissingJiaozhanYapanFromHkjc(table, cols, pairs, cid, reqId, chuMap);
            });
        });
    }

    function jiaozhanYapanFetchZhongAndApplyMarks(table, cols, pairs, cid, reqId, chuMap) {
        injectJiaozhanYapanChgStyle();
        const origin = fenxiSiteOrigin();
        const urlZhong = origin + '/fenxi1/inc/ajax.php?' + buildJiaozhanYapanChupanAjaxQuery(cid, pairs, '0');
        jiaozhanRemarkAjaxGet(urlZhong, reqId, function(err2, text2) {
            if (!jiaozhanRemarkAjaxReqActive(reqId)) return;
            let zhongMap = {};
            if (!err2 && text2) {
                try {
                    zhongMap = sanitizeJiaozhanYapanAjaxMap(JSON.parse((text2 || '').replace(/^\uFEFF?\s*/, '')));
                } catch (e2) {}
            }
            applyJiaozhanYapanChgMarks(table, cols, pairs, chuMap || {}, zhongMap);
            applyJiaozhanShishiFromAjaxPayload(table, cols, pairs, zhongMap);
            fillMissingJiaozhanShishiFromYapanDom(table, cols, pairs);
            fillMissingJiaozhanRemarkFromZhongMap(table, cols, pairs, zhongMap);
            applyJiaozhanShishiRangqiuOddsChg(table, cols, pairs, chuMap || {}, zhongMap);
            applyJiaozhanShishiPkChgMarks(table, cols, pairs, chuMap || {}, zhongMap);
            fillMissingJiaozhanYapanFromHkjc(table, cols, pairs, cid, reqId, chuMap || {});
        });
    }

    function formatJiaozhanYapanAjaxRemark(o) {
        if (!o || typeof o !== 'object') return '';
        const h = formatJiaozhanOddsTwoDecimals(String(o.HOMEMONEYLINE != null ? o.HOMEMONEYLINE : '').trim());
        const a = formatJiaozhanOddsTwoDecimals(String(o.AWAYMONEYLINE != null ? o.AWAYMONEYLINE : '').trim());
        const line = String(o.HANDICAPLINE != null ? o.HANDICAPLINE : '').trim();
        const name = String(o.HANDICAPLINENAME != null ? o.HANDICAPLINENAME : '').trim();
        let mid = '';
        if (line && name) mid = line + ' ' + name;
        else mid = name || line;
        if (!h && !mid && !a) return '';
        const parts = [];
        if (h) parts.push(h);
        if (mid) parts.push(mid);
        if (a) parts.push(a);
        return parts.join(' ');
    }

    /** 实时列：仅中文盘名，不显示 -1.75 等数值盘口；赔率两位小数 */
    function formatJiaozhanYapanAjaxShishi(o) {
        if (!o || typeof o !== 'object') return '';
        const h = formatJiaozhanOddsTwoDecimals(String(o.HOMEMONEYLINE != null ? o.HOMEMONEYLINE : '').trim());
        const a = formatJiaozhanOddsTwoDecimals(String(o.AWAYMONEYLINE != null ? o.AWAYMONEYLINE : '').trim());
        const name = String(o.HANDICAPLINENAME != null ? o.HANDICAPLINENAME : '').trim();
        if (!h && !name && !a) return '';
        const parts = [];
        if (h) parts.push(h);
        if (name) parts.push(name);
        if (a) parts.push(a);
        return parts.join(' ');
    }

    function stripJiaozhanNumericHandicapFromMid(mid) {
        return String(mid || '')
            .replace(/^-?\d+(?:\.\d+)?\s*/g, '')
            .replace(/\s+-?\d+(?:\.\d+)?/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    /** 将亚盘 DOM 文本转为实时列展示（去掉数值盘口，保留中文盘名） */
    function sanitizeJiaozhanShishiDisplayText(txt) {
        const t = (txt || '').replace(/\s+/g, ' ').trim();
        if (!t || t === '-') return '';
        const seg = splitJiaozhanRemarkDisplayParts(t);
        if (seg) {
            const midClean = stripJiaozhanNumericHandicapFromMid(seg.mid);
            const parts = [];
            if (seg.left) parts.push(formatJiaozhanOddsTwoDecimals(seg.left));
            if (midClean) parts.push(midClean);
            if (seg.right) parts.push(formatJiaozhanOddsTwoDecimals(seg.right));
            return parts.join(' ');
        }
        const compact = t.match(/^(\d+(?:\.\d+)?)(.+?)(\d+(?:\.\d+)?)$/);
        if (compact && /[\u4e00-\u9fff]/.test(compact[2])) {
            const midClean = stripJiaozhanNumericHandicapFromMid(compact[2]);
            if (midClean) {
                return formatJiaozhanOddsTwoDecimals(compact[1]) + ' ' + midClean + ' ' +
                    formatJiaozhanOddsTwoDecimals(compact[3]);
            }
        }
        return stripJiaozhanNumericHandicapFromMid(t);
    }

    function extractJiaozhanShishiFromYapanTd(yapanTd) {
        if (!yapanTd) return '';
        const triple = extractJiaozhanYapanTripleFromTd(yapanTd);
        if (triple) {
            const mRaw = stripJiaozhanNumericHandicapFromMid(triple.mid || '');
            if (triple.left || mRaw || triple.right) {
                const parts = [];
                if (triple.left) parts.push(triple.left);
                if (mRaw) parts.push(mRaw);
                if (triple.right) parts.push(triple.right);
                return parts.join(' ');
            }
        }
        return sanitizeJiaozhanShishiDisplayText(extractJiaozhanChupanYapanText(yapanTd));
    }

    /** 复制用：正数盘口加 + 前缀（0.25→+0.25），0 与负数不变 */
    function formatJiaozhanHandicapSignedDisplay(val) {
        const s = String(val == null ? '' : val).trim().replace(/,/g, '.');
        if (!s || !/^-?\d+(\.\d+)?$/.test(s)) return s;
        const n = parseFloat(s);
        if (!isFinite(n)) return s;
        if (n > 0) return '+' + s.replace(/^\+/, '');
        return s;
    }

    /** 中文盘名 → 让球绝对值（球），不含正负 */
    function parseJiaozhanYapanHandicapMagnitude(nameStr) {
        let raw = stripJiaozhanYapanHandicapPrefix(nameStr);
        if (!raw) return NaN;
        const parts = raw.split('/');
        if (parts.length >= 2) {
            const a = parseJiaozhanYapanOneBallTerm(parts[0]);
            const b = parseJiaozhanYapanOneBallTerm(parts[1]);
            if (isFinite(a) && isFinite(b)) return (a + b) / 2;
            if (isFinite(a)) return a;
            if (isFinite(b)) return b;
            return NaN;
        }
        const single = parseJiaozhanYapanOneBallTerm(raw);
        return isFinite(single) ? single : NaN;
    }

    /**
     * 复制用盘口符号（主队视角）：无「受/受让」= 主队让球 → 负；有「受/受让」= 主队受让 → 正。
     * 有名时以盘名为准（API 的 HANDICAPLINE 可能只有绝对值如 2.25）。
     */
    function formatJiaozhanYapanHandicapNum(o) {
        if (!o || typeof o !== 'object') return '';
        const name = String(o.HANDICAPLINENAME != null ? o.HANDICAPLINENAME : '').trim();
        const lineNum = parseJiaozhanYapanHandicapLineNum(o);
        const isShouRang = isJiaozhanYapanHomeReceiving(name);

        if (name) {
            const mag = parseJiaozhanYapanHandicapMagnitude(name);
            if (isFinite(mag)) {
                if (mag === 0) return '0';
                const signed = isShouRang ? mag : -mag;
                return formatJiaozhanHandicapSignedDisplay(String(signed));
            }
        }

        if (isFinite(lineNum)) {
            if (lineNum === 0) return '0';
            return formatJiaozhanHandicapSignedDisplay(String(lineNum));
        }

        return '';
    }

    function formatJiaozhanYapanCopyLine(o) {
        if (!o || typeof o !== 'object') return '';
        // 初盘 AJAX 常带 3 位小数，与页面展示一致统一为 2 位
        const h = formatJiaozhanOddsTwoDecimals(String(o.HOMEMONEYLINE != null ? o.HOMEMONEYLINE : '').trim());
        const a = formatJiaozhanOddsTwoDecimals(String(o.AWAYMONEYLINE != null ? o.AWAYMONEYLINE : '').trim());
        const mid = formatJiaozhanYapanHandicapNum(o);
        if (!h && !mid && !a) return '';
        const parts = [];
        if (h) parts.push(h);
        if (mid) parts.push(mid);
        if (a) parts.push(a);
        return parts.join(' ');
    }

    function normalizeJiaozhanHandicapMidForCopy(midText, td, homeOdds, awayOdds) {
        let m = (midText || '').trim();
        if (!m && td) {
            const ti = (td.getAttribute('title') || '').trim();
            if (/^-?\d+(\.\d+)?$/.test(ti)) return formatJiaozhanHandicapSignedDisplay(ti);
            const ctr = td.querySelector('.table_pl_center');
            if (ctr) {
                const ct = (ctr.getAttribute('title') || '').trim();
                if (/^-?\d+(\.\d+)?$/.test(ct)) return formatJiaozhanHandicapSignedDisplay(ct);
            }
        }
        if (/^-?\d+(\.\d+)?$/.test(m)) return formatJiaozhanHandicapSignedDisplay(m);
        const numLead = m.match(/^(-?\d+(?:\.\d+)?)(?:\s|$)/);
        if (numLead) return formatJiaozhanHandicapSignedDisplay(numLead[1]);
        if (/[\u4e00-\u9fff]/.test(m)) {
            return formatJiaozhanYapanHandicapNum({ HANDICAPLINENAME: m });
        }
        return m;
    }

    function buildJiaozhanYapanCopyTriple(h, midRaw, a, td) {
        const mid = normalizeJiaozhanHandicapMidForCopy(midRaw, td, h, a);
        const parts = [];
        if (h) parts.push(formatJiaozhanOddsTwoDecimals(h));
        if (mid) parts.push(mid);
        if (a) parts.push(formatJiaozhanOddsTwoDecimals(a));
        return parts.join(' ');
    }

    function parseJiaozhanYapanCopyLineText(txt, td) {
        const t = (txt || '').replace(/\s+/g, ' ').trim();
        if (!t || t === '-') return '';
        const parts = t.split(' ');
        const decs = [];
        const cn = [];
        let i;
        for (i = 0; i < parts.length; i++) {
            const p = parts[i];
            if (/^-?\d+(\.\d+)?$/.test(p)) decs.push(p);
            else if (p && /[\u4e00-\u9fff]/.test(p)) cn.push(p);
        }
        if (decs.length >= 3) {
            return formatJiaozhanOddsTwoDecimals(decs[0]) + ' ' +
                formatJiaozhanHandicapSignedDisplay(decs[1]) + ' ' +
                formatJiaozhanOddsTwoDecimals(decs[2]);
        }
        if (decs.length === 2) {
            const midRaw = cn.length ? cn.join('') : '';
            return buildJiaozhanYapanCopyTriple(decs[0], midRaw, decs[1], td);
        }
        const seg = splitJiaozhanRemarkDisplayParts(t);
        if (seg) return buildJiaozhanYapanCopyTriple(seg.left, seg.mid, seg.right, td);
        return t;
    }

    function stripJiaozhanCopyArrows(s) {
        return String(s == null ? '' : s).replace(/[↑↓▲▼]/g, '').replace(/\s+/g, ' ').trim();
    }

    /** 从亚盘/备注/实时单元格提取「主赔 数值盘口 客赔」 */
    function extractJiaozhanYapanCopyFromTd(td) {
        if (!td) return '';
        const left = td.querySelector('.table_pl_left') ||
            td.querySelector('.pub_table_pl .table_pl_left');
        const mid = td.querySelector('.table_pl_center') ||
            td.querySelector('.pub_table_pl .table_pl_center');
        const right = td.querySelector('.table_pl_right') ||
            td.querySelector('.pub_table_pl .table_pl_right');
        const h = left ? stripJiaozhanCopyArrows(left.textContent) : '';
        const mRaw = mid ? stripJiaozhanCopyArrows(mid.textContent) : '';
        const a = right ? stripJiaozhanCopyArrows(right.textContent) : '';
        if (h || mRaw || a) {
            const built = buildJiaozhanYapanCopyTriple(h, mRaw, a, td);
            if (built) return built;
        }
        const ypL = td.querySelector('.tm500-jz-yp-l');
        const ypM = td.querySelector('.tm500-jz-yp-m');
        const ypR = td.querySelector('.tm500-jz-yp-r');
        if (ypL || ypM || ypR) {
            const builtYp = buildJiaozhanYapanCopyTriple(
                stripJiaozhanCopyArrows(ypL && ypL.textContent),
                stripJiaozhanCopyArrows(ypM && ypM.textContent),
                stripJiaozhanCopyArrows(ypR && ypR.textContent),
                td
            );
            if (builtYp) return builtYp;
        }
        const oddsEls = td.querySelectorAll('.tm500-jz-bz-odds, .tm500-jz-ss-odds, .tm500-zj-yp-odds');
        const pk = td.querySelector('.tm500-jz-bz-pk, .tm500-jz-ss-pk, .tm500-zj-yp-pk');
        if (pk || oddsEls.length) {
            const hl = oddsEls[0] ? stripJiaozhanCopyArrows(oddsEls[0].textContent) : '';
            const pkT = pk ? stripJiaozhanCopyArrows(pk.textContent) : '';
            const ar = oddsEls.length > 1 ? stripJiaozhanCopyArrows(oddsEls[oddsEls.length - 1].textContent) : '';
            const builtSs = buildJiaozhanYapanCopyTriple(hl, pkT, ar, td);
            if (builtSs) return builtSs;
        }
        const attr = stripJiaozhanCopyArrows(
            (td.getAttribute('data-tm500-jz-cell-val') || '').replace(/\|a\d+$/, '')
        );
        if (attr && attr !== '-') {
            const fromAttr = parseJiaozhanYapanCopyLineText(attr, td);
            if (fromAttr) return fromAttr;
        }
        const p = td.querySelector('p.pub_table_pl');
        if (p) {
            const raw = stripJiaozhanCopyArrows(p.textContent);
            if (raw && raw !== '-') return parseJiaozhanYapanCopyLineText(raw, td);
        }
        return parseJiaozhanYapanCopyLineText(extractJiaozhanChupanYapanText(td), td);
    }

    function jiaozhanTdPlain(td) {
        return ((td && td.textContent) || '').replace(/\s+/g, ' ').trim();
    }

    /**
     * 全场比分。页面改版后是 1-1 / 2-0，历史开盘粘贴约定仍是 1:1。
     * 先去掉日期，避免 2023-09-09 被当成比分。
     */
    function extractJiaozhanGoalScore(text) {
        if (!text) return '';
        const noDate = String(text).replace(/\d{4}-\d{1,2}-\d{1,2}/g, ' ');
        const re = /(?:^|[^\d])(\d{1,2})\s*[-:：]\s*(\d{1,2})(?!\d)/g;
        let m;
        while ((m = re.exec(noDate))) {
            const a = parseInt(m[1], 10);
            const b = parseInt(m[2], 10);
            if (!isFinite(a) || !isFinite(b) || a > 20 || b > 20) continue;
            return a + ':' + b;
        }
        return '';
    }

    /** 空盘统一成历史开盘会跳过的「- - -」 */
    function normalizeJiaozhanCopyOddsField(s) {
        const t = String(s || '').replace(/\s+/g, ' ').trim();
        if (!t || /^[-—－.]+(?:\s+[-—－.]+)*$/.test(t)) return '- - -';
        return t;
    }

    /** 第 0 列为赛事，第 1 列为比赛日期；比分取「主队 比分 客队」列的全场比分，排除半场列 */
    function extractJiaozhanRowDateScore(tr) {
        const tds = tr.querySelectorAll('td');
        let league = '';
        let date = '';
        let score = '';
        let i, t, dm, best;
        let scoreIdx = -1;
        let halfIdx = -1;

        if (tds.length > 0) {
            league = jiaozhanTdPlain(tds[0]);
        }

        for (i = 0; i < tds.length; i++) {
            t = jiaozhanTdPlain(tds[i]);
            dm = t.match(/(\d{4}-\d{1,2}-\d{1,2})/);
            if (dm) {
                date = dm[1];
                break;
            }
        }

        const table = tr.closest('table');
        const thRow = table ? findJiaozhanHeaderThRow(table) : null;
        if (thRow) {
            const ths = thRow.querySelectorAll('th');
            for (i = 0; i < ths.length; i++) {
                t = (ths[i].textContent || '').replace(/\s+/g, '');
                if (halfIdx < 0 && t.indexOf('半场') !== -1) halfIdx = i;
                if (scoreIdx < 0 && t.indexOf('比分') !== -1) scoreIdx = i;
            }
        }
        if (scoreIdx >= 0 && tds[scoreIdx]) {
            score = extractJiaozhanGoalScore(jiaozhanTdPlain(tds[scoreIdx]));
        }
        if (!score) {
            best = null;
            for (i = 0; i < tds.length; i++) {
                if (i === halfIdx) continue;
                t = jiaozhanTdPlain(tds[i]);
                if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(t)) continue;
                const sc = extractJiaozhanGoalScore(t);
                if (!sc) continue;
                if (!best || t.length > best.weight) best = { score: sc, weight: t.length };
            }
            if (best) score = best.score;
        }

        return { league: league, date: date, score: score };
    }

    function jiaozhanRemarkAjaxReqActive(reqId) {
        return reqId < 0 || reqId === jiaozhanRemarkAjaxReqId;
    }

    function copyTextToClipboard(text, onDone) {
        function finish(ok) {
            if (onDone) onDone(!!ok);
        }
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(text).then(function() {
                finish(true);
            }, function() {
                legacyCopy();
            });
            return;
        }
        legacyCopy();
        function legacyCopy() {
            try {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.setAttribute('readonly', '');
                ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
                document.body.appendChild(ta);
                ta.select();
                ta.setSelectionRange(0, text.length);
                const ok = document.execCommand('copy');
                ta.remove();
                finish(ok);
            } catch (e0) {
                finish(false);
            }
        }
    }

    function flashJiaozhanCopyBtn(btn, ok) {
        if (!btn) return;
        const orig = btn.dataset.tm500CopyLabel || btn.textContent;
        if (!btn.dataset.tm500CopyLabel) btn.dataset.tm500CopyLabel = orig;
        btn.textContent = ok ? '已复制' : '复制失败';
        window.setTimeout(function() {
            btn.textContent = orig;
            btn.disabled = false;
        }, 1400);
    }

    function fetchJiaozhanYapanMapsForCopy(pairs, cid, onDone) {
        const origin = fenxiSiteOrigin();
        const urlChu = origin + '/fenxi1/inc/ajax.php?' + buildJiaozhanYapanChupanAjaxQuery(cid, pairs, '1');
        jiaozhanRemarkAjaxGet(urlChu, -1, function(err1, text1) {
            let chuMap = {};
            if (!err1 && text1) {
                try {
                    chuMap = sanitizeJiaozhanYapanAjaxMap(JSON.parse((text1 || '').replace(/^\uFEFF?\s*/, '')));
                } catch (eCp1) {}
            }
            const urlZhong = origin + '/fenxi1/inc/ajax.php?' + buildJiaozhanYapanChupanAjaxQuery(cid, pairs, '0');
            jiaozhanRemarkAjaxGet(urlZhong, -1, function(err2, text2) {
                let zhongMap = {};
                if (!err2 && text2) {
                    try {
                        zhongMap = sanitizeJiaozhanYapanAjaxMap(JSON.parse((text2 || '').replace(/^\uFEFF?\s*/, '')));
                    } catch (eCp2) {}
                }
                const needYazhi = pairs.filter(function(p) {
                    return !formatJiaozhanYapanCopyLine(chuMap[p.fid]);
                });
                if (!needYazhi.length) {
                    onDone(chuMap, zhongMap);
                    return;
                }
                let pending = needYazhi.length;
                needYazhi.forEach(function(p) {
                    const yUrl = origin + '/fenxi1/inc/yazhiajax.php?fid=' + encodeURIComponent(p.fid) +
                        '&id=' + encodeURIComponent(String(cid || '5')) +
                        '&t=' + Date.now() + '&r=1';
                    jiaozhanRemarkAjaxGet(yUrl, -1, function(errY, textY) {
                        if (!errY && textY) {
                            const obj = parseJiaozhanYazhiAjaxOpeningObj(textY);
                            if (obj) chuMap[p.fid] = obj;
                        }
                        pending--;
                        if (pending <= 0) onDone(chuMap, zhongMap);
                    });
                });
            });
        });
    }

    /**
     * 只读当前可见格：初盘=备注列，终盘=实时列。不另打 ajax，避免复制时封 IP。
     * 剪贴板格式与页面展示不同，约定见同目录「交战历史-复制表格.md」。
     */
    function buildJiaozhanHandicapCopyText(table, pairs) {
        const cols = getJiaozhanYapanBeizhuIndices(table);
        const lines = [];
        pairs.forEach(function(p) {
            const ds = extractJiaozhanRowDateScore(p.tr);
            const tds = p.tr.querySelectorAll('td');
            let chuLine = '';
            let zhongLine = '';
            if (cols.beizhu >= 0 && tds.length > cols.beizhu) {
                chuLine = extractJiaozhanYapanCopyFromTd(tds[cols.beizhu]);
            }
            if (cols.shishi >= 0 && tds.length > cols.shishi) {
                zhongLine = extractJiaozhanYapanCopyFromTd(tds[cols.shishi]);
            }
            if (!zhongLine && cols.yapan >= 0 && tds.length > cols.yapan) {
                zhongLine = extractJiaozhanYapanCopyFromTd(tds[cols.yapan]);
            }
            lines.push([
                ds.league,
                ds.date,
                ds.score,
                normalizeJiaozhanCopyOddsField(chuLine),
                normalizeJiaozhanCopyOddsField(zhongLine)
            ].join('|'));
        });
        return lines.join('\n');
    }

    function runCopyJiaozhanHandicap(btn) {
        const root = document.getElementById('team_jiaozhan');
        if (!root) {
            flashJiaozhanCopyBtn(btn, false);
            return;
        }
        const form = document.getElementById('jiaozhan');
        const table = (form && form.querySelector('table.pub_table')) || root.querySelector('table.pub_table');
        if (!table) {
            flashJiaozhanCopyBtn(btn, false);
            return;
        }
        const pairs = collectJiaozhanRemarkAjaxPairs(table);
        if (!pairs.length) {
            flashJiaozhanCopyBtn(btn, false);
            return;
        }
        btn.disabled = true;
        const text = buildJiaozhanHandicapCopyText(table, pairs);
        copyTextToClipboard(text, function(ok) {
            flashJiaozhanCopyBtn(btn, ok);
        });
    }

    function triggerCopyJiaozhanHandicap(btn) {
        // 与主客相同一样：同联主客 ↔ 全联主客，再复制当前可见行
        const mode = getJiaozhanHomeSameMode();
        if (mode === 'league') setJiaozhanHomeSameMode('all');
        else if (mode === 'all') setJiaozhanHomeSameMode('league');
        else setJiaozhanHomeSameMode('league');

        const li2 = findJiaozhanHomeFilterLi('2');
        if (li2 && typeof window.getJiaozhan === 'function') {
            window.getJiaozhan(li2, 'home_jz');
            syncJiaozhanHomeSameButtonLabel();
            updateJiaozhanQuickButtonsActive();
            scheduleFillJiaozhanChupanRemarkAfterJiaozhanNav();
            window.setTimeout(function() {
                runCopyJiaozhanHandicap(btn);
            }, 1200);
            return;
        }
        runCopyJiaozhanHandicap(btn);
    }

    function applyJiaozhanRemarkFromAjaxPayload(table, cols, pairs, data) {
        if (!data || typeof data !== 'object') return;
        let filled = 0;
        pairs.forEach(function(p) {
            const tds = p.tr.querySelectorAll('td');
            if (tds.length <= cols.beizhu) return;
            const txt = formatJiaozhanYapanAjaxRemark(data[p.fid]);
            if (!txt) return;
            const bTd = tds[cols.beizhu];
            renderJiaozhanBeizhuCell(bTd, txt);
            bTd.setAttribute('data-tm500-jz-bz-cp', '1');
            filled++;
        });
        return filled;
    }

    function isJiaozhanBeizhuCellFilled(bTd) {
        if (!bTd) return false;
        const t = (bTd.getAttribute('data-tm500-jz-cell-val') || bTd.textContent || '')
            .replace(/\s+/g, ' ')
            .trim();
        if (!t || t === '-') return false;
        // 仅有盘名、无主客赔率数字 → 视为未填全（本场旧 DOM 兜底会踩中）
        if (!/\d+(?:\.\d+)?/.test(t)) return false;
        return true;
    }

    /** 初盘仍缺赔率时，用终盘 AJAX 数据补全（本场常见仅有即时盘） */
    function fillMissingJiaozhanRemarkFromZhongMap(table, cols, pairs, zhongMap) {
        if (cols.beizhu < 0 || !zhongMap || !pairs || !pairs.length) return;
        pairs.forEach(function(p) {
            const tds = p.tr.querySelectorAll('td');
            if (tds.length <= cols.beizhu) return;
            const bTd = tds[cols.beizhu];
            if (isJiaozhanBeizhuCellFilled(bTd)) return;
            const txt = formatJiaozhanYapanAjaxRemark(zhongMap[p.fid]);
            if (!txt) return;
            renderJiaozhanBeizhuCell(bTd, txt);
            bTd.setAttribute('data-tm500-jz-bz-cp', '1');
            bTd.setAttribute('data-tm500-jz-bz-zhong', '1');
        });
    }

    function collectJiaozhanPairsMissingBeizhu(cols, pairs) {
        const out = [];
        pairs.forEach(function(p) {
            const tds = p.tr.querySelectorAll('td');
            if (tds.length <= cols.beizhu) {
                out.push(p);
                return;
            }
            if (!isJiaozhanBeizhuCellFilled(tds[cols.beizhu])) out.push(p);
        });
        return out;
    }

    function stripJiaozhanHtmlText(raw) {
        return String(raw || '')
            .replace(/<[^>]+>/g, '')
            .replace(/&nbsp;/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    /**
     * yazhiajax 返回盘口变动（新→旧）：首条=即时，末条=初盘。
     * 用于 p_t=1 无初盘、以及本场行 ajax.php 无亚盘时的兜底。
     */
    function parseJiaozhanYazhiAjaxRowHtml(html) {
        const m = String(html || '').match(/<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/i);
        if (!m) return null;
        let h = stripJiaozhanHtmlText(m[1]);
        let name = stripJiaozhanHtmlText(m[2]);
        let a = stripJiaozhanHtmlText(m[3]);
        name = name.replace(/\s*[升降]\s*/g, ' ').replace(/\s+/g, ' ').trim();
        if (h === '-') h = '';
        if (name === '-') name = '';
        if (a === '-') a = '';
        if (!h && !name && !a) return null;
        return {
            HOMEMONEYLINE: h,
            HANDICAPLINE: '',
            AWAYMONEYLINE: a,
            HANDICAPLINENAME: name
        };
    }

    function parseJiaozhanYazhiAjaxBook(text) {
        let arr;
        try {
            arr = JSON.parse((text || '').replace(/^\uFEFF?\s*/, ''));
        } catch (e0) {
            return null;
        }
        if (!Array.isArray(arr) || !arr.length) return null;
        const zhong = parseJiaozhanYazhiAjaxRowHtml(arr[0]);
        const chu = parseJiaozhanYazhiAjaxRowHtml(arr[arr.length - 1]);
        if (!chu && !zhong) return null;
        return { chu: chu, zhong: zhong };
    }

    function parseJiaozhanYazhiAjaxOpeningObj(text) {
        const book = parseJiaozhanYazhiAjaxBook(text);
        return book && book.chu ? book.chu : null;
    }

    function isJiaozhanShishiCellFilled(sTd) {
        if (!sTd) return false;
        if (sTd.getAttribute('data-tm500-jz-ss-zp') === '1') return true;
        const t = (sTd.getAttribute('data-tm500-jz-cell-val') || sTd.textContent || '')
            .replace(/\s+/g, ' ')
            .trim();
        if (!t || t === '-') return false;
        if (!/\d+(?:\.\d+)?/.test(t) && !/[\u4e00-\u9fff]/.test(t)) return false;
        return true;
    }

    function collectJiaozhanPairsMissingYapanDisplay(cols, pairs) {
        const out = [];
        if (!pairs || !pairs.length) return out;
        pairs.forEach(function(p) {
            const tds = p.tr.querySelectorAll('td');
            const missBz = cols.beizhu < 0 || tds.length <= cols.beizhu ||
                !isJiaozhanBeizhuCellFilled(tds[cols.beizhu]);
            const missSs = cols.shishi < 0 || tds.length <= cols.shishi ||
                !isJiaozhanShishiCellFilled(tds[cols.shishi]);
            if (missBz || missSs) out.push(p);
        });
        return out;
    }

    /** 500 香港马会（交战表下拉里没有，亚盘页/yazhiajax 用 cid=122） */
    const JZ_HKJC_YAPAN_CID = '122';

    function tagJiaozhanHkjcFallbackCells(cols, pairs) {
        if (!pairs || !pairs.length) return;
        pairs.forEach(function(p) {
            const tds = p.tr.querySelectorAll('td');
            const tip = '马会（所选公司无亚盘）';
            if (cols.beizhu >= 0 && tds.length > cols.beizhu &&
                isJiaozhanBeizhuCellFilled(tds[cols.beizhu])) {
                tds[cols.beizhu].setAttribute('data-tm500-jz-yp-hkjc', '1');
                if (!tds[cols.beizhu].getAttribute('title')) tds[cols.beizhu].setAttribute('title', tip);
            }
            if (cols.shishi >= 0 && tds.length > cols.shishi &&
                isJiaozhanShishiCellFilled(tds[cols.shishi])) {
                tds[cols.shishi].setAttribute('data-tm500-jz-yp-hkjc', '1');
                if (!tds[cols.shishi].getAttribute('title')) tds[cols.shishi].setAttribute('title', tip);
            }
        });
    }

    /**
     * 所选公司（常见为澳门）无亚盘时，只用马会补仍空的行。
     * 交战 ajax.php 对马会常空/超时，yazhiajax（cid=122）有初盘/即时。
     */
    function fillMissingJiaozhanYapanFromHkjc(table, cols, pairs, preferredCid, reqId, chuMap) {
        if (String(preferredCid) === JZ_HKJC_YAPAN_CID) return;
        const missing = collectJiaozhanPairsMissingYapanDisplay(cols, pairs);
        if (!missing.length) return;
        fillMissingJiaozhanRemarkFromYazhiAjax(table, cols, missing, JZ_HKJC_YAPAN_CID, reqId, function(extraChu, extraZhong) {
            if (!jiaozhanRemarkAjaxReqActive(reqId)) return;
            if (extraZhong) applyJiaozhanShishiFromAjaxPayload(table, cols, missing, extraZhong);
            if (chuMap && extraChu) {
                Object.keys(extraChu).forEach(function(k) { chuMap[k] = extraChu[k]; });
            }
            tagJiaozhanHkjcFallbackCells(cols, missing);
            applyJiaozhanShishiRangqiuOddsChg(table, cols, pairs, chuMap || {}, extraZhong || {});
            applyJiaozhanShishiPkChgMarks(table, cols, pairs, chuMap || {}, extraZhong || {});
        });
    }

    /** 对仍空的行，按当前公司拉 yazhiajax：末条→初盘，首条→实时 */
    function fillMissingJiaozhanRemarkFromYazhiAjax(table, cols, pairs, cid, reqId, onDone) {
        const missing = collectJiaozhanPairsMissingYapanDisplay(cols, pairs);
        const extraMap = {};
        const extraZhong = {};
        if (!missing.length) {
            if (onDone) onDone(extraMap, extraZhong);
            return;
        }
        const origin = fenxiSiteOrigin();
        const companyId = String(cid || '5');
        let pending = missing.length;
        let settled = false;
        function finishOne() {
            if (settled) return;
            pending--;
            if (pending > 0) return;
            settled = true;
            if (onDone) onDone(extraMap, extraZhong);
        }
        missing.forEach(function(p) {
            const url = origin + '/fenxi1/inc/yazhiajax.php?fid=' + encodeURIComponent(p.fid) +
                '&id=' + encodeURIComponent(companyId) +
                '&t=' + Date.now() + '&r=1';
            jiaozhanRemarkAjaxGet(url, reqId, function(err, text) {
                if (!jiaozhanRemarkAjaxReqActive(reqId)) {
                    finishOne();
                    return;
                }
                if (!err && text) {
                    const book = parseJiaozhanYazhiAjaxBook(text);
                    const tds = p.tr.querySelectorAll('td');
                    if (book && book.chu) {
                        extraMap[p.fid] = book.chu;
                        const txt = formatJiaozhanYapanAjaxRemark(book.chu);
                        if (txt && tds.length > cols.beizhu && !isJiaozhanBeizhuCellFilled(tds[cols.beizhu])) {
                            const bTd = tds[cols.beizhu];
                            renderJiaozhanBeizhuCell(bTd, txt);
                            bTd.setAttribute('data-tm500-jz-bz-cp', '1');
                            bTd.setAttribute('data-tm500-jz-bz-yazhi', '1');
                        }
                    }
                    if (book && book.zhong && cols.shishi >= 0 && tds.length > cols.shishi) {
                        extraZhong[p.fid] = book.zhong;
                        if (!isJiaozhanShishiCellFilled(tds[cols.shishi])) {
                            const txtSs = formatJiaozhanYapanAjaxShishi(book.zhong);
                            if (txtSs) {
                                const sTd = tds[cols.shishi];
                                renderJiaozhanShishiCell(sTd, txtSs);
                                sTd.setAttribute('data-tm500-jz-ss-zp', '1');
                                sTd.setAttribute('data-tm500-jz-ss-yazhi', '1');
                            }
                        }
                    }
                }
                finishOne();
            });
        });
    }

    function applyJiaozhanShishiFromAjaxPayload(table, cols, pairs, data) {
        if (cols.shishi < 0 || !data || typeof data !== 'object') return 0;
        let filled = 0;
        pairs.forEach(function(p) {
            const tds = p.tr.querySelectorAll('td');
            if (tds.length <= cols.shishi) return;
            const txt = formatJiaozhanYapanAjaxShishi(data[p.fid]);
            if (!txt) return;
            const sTd = tds[cols.shishi];
            renderJiaozhanShishiCell(sTd, txt);
            sTd.setAttribute('data-tm500-jz-ss-zp', '1');
            filled++;
        });
        return filled;
    }

    /** 从亚盘列 DOM 填充实时列（仅 AJAX 失败兜底时调用） */
    function fillJiaozhanShishiFromYapanDom(table, cols, pairs) {
        if (cols.shishi < 0) return;
        pairs.forEach(function(p) {
            if (!isJiaozhanDataRowVisible(p.tr) && !p.tr.classList.contains('bmatch')) return;
            const tds = p.tr.querySelectorAll('td');
            if (tds.length <= cols.shishi || tds.length <= cols.yapan) return;
            const txt = extractJiaozhanShishiFromYapanTd(tds[cols.yapan]);
            if (!txt) return;
            const sTd = tds[cols.shishi];
            renderJiaozhanShishiCell(sTd, txt);
            sTd.setAttribute('data-tm500-jz-ss-dom', '1');
        });
        applyJiaozhanShishiRangqiuOddsChg(table, cols, pairs, null, null);
    }

    /** 仅补填仍空的实时格（避免其它行已有 AJAX 数据时跳过本场）。走全部数据行，不依赖 fid。 */
    function fillMissingJiaozhanShishiFromYapanDom(table, cols, pairs) {
        if (cols.shishi < 0 || cols.yapan < 0) return;
        const rows = (pairs && pairs.length)
            ? pairs.map(function(p) { return p.tr; })
            : Array.prototype.filter.call(table.querySelectorAll('tr'), function(tr) {
                return tr.querySelector('td') && !tr.querySelector('th');
            });
        rows.forEach(function(tr) {
            if (!tr) return;
            const tds = tr.querySelectorAll('td');
            if (tds.length <= cols.shishi || tds.length <= cols.yapan) return;
            const sTd = tds[cols.shishi];
            if (sTd.getAttribute('data-tm500-jz-ss-zp') === '1') return;
            const cur = (sTd.textContent || '').replace(/\s+/g, '').trim();
            if (cur && cur !== '-') return;
            const txt = extractJiaozhanShishiFromYapanTd(tds[cols.yapan]);
            if (!txt) return;
            renderJiaozhanShishiCell(sTd, txt);
            sTd.setAttribute('data-tm500-jz-ss-dom', '1');
        });
        const leftover = Array.prototype.filter.call(table.querySelectorAll('tr'), function(tr) {
            if (!tr.querySelector('td') || tr.querySelector('th')) return false;
            const tds = tr.querySelectorAll('td');
            if (tds.length <= cols.shishi) return false;
            const sTd = tds[cols.shishi];
            if (sTd.getAttribute('data-tm500-jz-ss-zp') === '1') return false;
            const cur = (sTd.textContent || '').replace(/\s+/g, '').trim();
            return !cur || cur === '-';
        });
        leftover.forEach(function(tr) {
            const tds = tr.querySelectorAll('td');
            if (tds.length <= cols.yapan) return;
            const txt = extractJiaozhanShishiFromYapanTd(tds[cols.yapan]);
            if (!txt) return;
            renderJiaozhanShishiCell(tds[cols.shishi], txt);
            tds[cols.shishi].setAttribute('data-tm500-jz-ss-dom', '1');
        });
    }

    /** 备注仍空时，用当前亚盘列兜底（本场初盘接口常为空） */
    function fillMissingJiaozhanRemarkFromYapanDom(table, cols, pairs) {
        if (cols.beizhu < 0 || cols.yapan < 0 || !pairs || !pairs.length) return;
        pairs.forEach(function(p) {
            const tds = p.tr.querySelectorAll('td');
            if (tds.length <= cols.beizhu) return;
            const bTd = tds[cols.beizhu];
            if (isJiaozhanBeizhuCellFilled(bTd)) return;
            const txt = extractJiaozhanChupanYapanText(tds[cols.yapan]);
            if (!txt || txt === '-') return;
            renderJiaozhanBeizhuCell(bTd, txt);
            bTd.setAttribute('data-tm500-jz-bz-cp', '1');
            bTd.setAttribute('data-tm500-jz-bz-dom', '1');
        });
    }

    function fillJiaozhanShishiFromZhongpanDomFallback(root, table, pk, cols, done, reqId) {
        if (cols.shishi < 0) {
            if (done) done();
            return;
        }
        const prev = String(pk.value);
        const needSwitch = prev !== '0';
        if (needSwitch) document.documentElement.dataset.tm500JzJzZpBusy = '1';

        function applyRows() {
            const pairs = collectJiaozhanRemarkAjaxPairs(table);
            fillJiaozhanShishiFromYapanDom(table, cols, pairs);
        }

        function finish() {
            if (needSwitch) document.documentElement.dataset.tm500JzJzZpBusy = '';
            flushJiaozhanNeedRefillAfterBusy();
            if (done) done();
        }

        try {
            if (needSwitch) {
                setJiaozhanSelectValueAndNotify(pk, '0');
                window.setTimeout(function() {
                    if (!jiaozhanRemarkAjaxReqActive(reqId)) {
                        setJiaozhanSelectValueAndNotify(pk, prev);
                        finish();
                        return;
                    }
                    try {
                        applyRows();
                    } finally {
                        setJiaozhanSelectValueAndNotify(pk, prev);
                        finish();
                    }
                }, 620);
            } else {
                try {
                    if (jiaozhanRemarkAjaxReqActive(reqId)) applyRows();
                } finally {
                    finish();
                }
            }
        } catch (eZp) {
            if (needSwitch) setJiaozhanSelectValueAndNotify(pk, prev);
            finish();
        }
    }

    function fillJiaozhanRemarkFromChupanYapanDomFallback(root, table, pk, cols, done, reqId) {
        const prev = String(pk.value);
        const needSwitch = prev !== '1';
        if (needSwitch) document.documentElement.dataset.tm500JzJzCpBusy = '1';

        function applyRows() {
            const rows = Array.from(table.querySelectorAll('tr')).filter(function(tr) {
                return tr.querySelector('td') && !tr.querySelector('th');
            });
            rows.forEach(function(tr) {
                const st = tr.getAttribute('style') || '';
                if (/display\s*:\s*none/i.test(st)) return;
                const tds = tr.querySelectorAll('td');
                if (tds.length <= cols.beizhu) return;
                const yTd = tds[cols.yapan];
                const bTd = tds[cols.beizhu];
                if (bTd.getAttribute('data-tm500-jz-bz-cp') === '1') return;
                const txt = extractJiaozhanChupanYapanText(yTd);
                if (txt) {
                    renderJiaozhanBeizhuCell(bTd, txt);
                    bTd.setAttribute('data-tm500-jz-bz-cp', '1');
                }
            });
        }

        function finish() {
            if (needSwitch) document.documentElement.dataset.tm500JzJzCpBusy = '';
            flushJiaozhanNeedRefillAfterBusy();
            if (done) done();
        }

        try {
            if (needSwitch) {
                setJiaozhanSelectValueAndNotify(pk, '1');
                window.setTimeout(function() {
                    if (!jiaozhanRemarkAjaxReqActive(reqId)) {
                        setJiaozhanSelectValueAndNotify(pk, prev);
                        finish();
                        return;
                    }
                    try {
                        applyRows();
                    } finally {
                        setJiaozhanSelectValueAndNotify(pk, prev);
                        finish();
                    }
                }, 620);
            } else {
                try {
                    if (jiaozhanRemarkAjaxReqActive(reqId)) applyRows();
                } finally {
                    finish();
                }
            }
        } catch (e) {
            if (needSwitch) setJiaozhanSelectValueAndNotify(pk, prev);
            finish();
        }
    }

    /** 初盘 ajax GET：优先 fetch，失败再用 XHR。567 只停备注补数，不拦 getJiaozhan。 */
    function jiaozhanRemarkAjaxGet(url, reqId, onDone) {
        if (isJiaozhanAjaxBlocked()) {
            onDone(new Error('567'), '');
            return;
        }
        if (typeof fetch === 'function') {
            fetch(url, {
                credentials: 'same-origin',
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                    'Accept': 'application/json, text/javascript, */*'
                }
            })
                .then(function(res) {
                    if (res.status === 567) {
                        markJiaozhanAjaxBlocked();
                        throw new Error('567');
                    }
                    if (!res.ok) throw new Error('http');
                    return res.text();
                })
                .then(function(text) {
                    if (!jiaozhanRemarkAjaxReqActive(reqId)) return;
                    onDone(null, text);
                })
                .catch(function(err) {
                    if (!jiaozhanRemarkAjaxReqActive(reqId)) return;
                    if (err && String(err.message || '') === '567') {
                        onDone(err, '');
                        return;
                    }
                    jiaozhanRemarkAjaxGetXhr(url, reqId, onDone);
                });
            return;
        }
        jiaozhanRemarkAjaxGetXhr(url, reqId, onDone);
    }

    function jiaozhanRemarkAjaxGetXhr(url, reqId, onDone) {
        if (isJiaozhanAjaxBlocked()) {
            onDone(new Error('567'), '');
            return;
        }
        try {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', url, true);
            xhr.withCredentials = true;
            xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
            xhr.setRequestHeader('Accept', 'application/json, text/javascript, */*');
            xhr.onreadystatechange = function() {
                if (xhr.readyState !== 4) return;
                if (!jiaozhanRemarkAjaxReqActive(reqId)) return;
                if (xhr.status === 567) {
                    markJiaozhanAjaxBlocked();
                    onDone(new Error('567'), '');
                    return;
                }
                if (xhr.status >= 200 && xhr.status < 300) onDone(null, xhr.responseText || '');
                else onDone(new Error('xhr'), '');
            };
            xhr.send();
        } catch (e2) {
            if (jiaozhanRemarkAjaxReqActive(reqId)) onDone(e2, '');
        }
    }

    function layoutJiaozhanScriptOddsColumns(table) {
        const pk = table.querySelector('select[name="yapan"][data-t="pk"]');
        if (!pk) {
            hideJiaozhanNativeOddsColumns(table);
            return null;
        }
        let cols = ensureJiaozhanShishiColumn(table);
        if (cols.yapan < 0 || cols.beizhu < 0) {
            hideJiaozhanNativeOddsColumns(table);
            return null;
        }
        injectJiaozhanTableWideStyle();
        relaxJiaozhanPubTableWidths(table);
        injectJiaozhanBeizhuStyle();
        injectJiaozhanShishiStyle();
        injectJiaozhanOupeiStyle();
        tagJiaozhanBeizhuHeaderTh(table, cols);
        widenJiaozhanBeizhuColumnCells(table, cols);
        hideJiaozhanNativeOddsColumns(table);
        return cols;
    }

    function fillJiaozhanScriptColumnsFromNativeDom(table, cols, pairs) {
        fillMissingJiaozhanShishiFromYapanDom(table, cols, pairs);
        fillMissingJiaozhanRemarkFromYapanDom(table, cols, pairs);
        fillJiaozhanOupeiFromNativeDom(table, cols, pairs);
    }

    function fillJiaozhanRemarkFromChupanYapan() {
        const root = document.getElementById('team_jiaozhan');
        if (!root) return;
        const form = document.getElementById('jiaozhan');
        const table = (form && form.querySelector('table.pub_table')) || root.querySelector('table.pub_table');
        if (!table) return;
        const pk = table.querySelector('select[name="yapan"][data-t="pk"]');
        const cols = layoutJiaozhanScriptOddsColumns(table);
        if (!cols) return;

        const pairs = collectJiaozhanRemarkAjaxPairs(table);
        fillJiaozhanScriptColumnsFromNativeDom(table, cols, pairs);
        if (!pairs.length) return;
        if (isJiaozhanAjaxBlocked()) return;

        const yp = table.querySelector('select[name="yapan"][data-t="yp"]');
        let cid = (yp && yp.value !== undefined && yp.value !== null && String(yp.value).trim() !== '') ? String(yp.value).trim() : '5';
        if (cid === '0' || cid === '') cid = '5';

        const reqId = ++jiaozhanRemarkAjaxReqId;
        const origin = fenxiSiteOrigin();
        fetchAndApplyJiaozhanOupei(table, cols, pairs, reqId);
        const url = origin + '/fenxi1/inc/ajax.php?' + buildJiaozhanYapanChupanAjaxQuery(cid, pairs, '1');

        function runFallback(chuMapOpt) {
            fillJiaozhanRemarkFromChupanYapanDomFallback(root, table, pk, cols, function() {
                fillJiaozhanShishiFromZhongpanDomFallback(root, table, pk, cols, function() {
                    fillJiaozhanScriptColumnsFromNativeDom(table, cols, pairs);
                    if (isJiaozhanAjaxBlocked()) return;
                    if (chuMapOpt && typeof chuMapOpt === 'object') {
                        const keys = Object.keys(chuMapOpt);
                        if (keys.length) {
                            jiaozhanYapanFetchZhongAndApplyMarks(table, cols, pairs, cid, reqId, chuMapOpt);
                            return;
                        }
                    }
                    jiaozhanYapanFetchChuZhongAndApplyMarks(table, cols, pairs, cid, reqId);
                }, reqId);
            }, reqId);
        }

        jiaozhanRemarkAjaxGet(url, reqId, function(err, text) {
            if (!jiaozhanRemarkAjaxReqActive(reqId)) return;
            if (err) {
                fillJiaozhanScriptColumnsFromNativeDom(table, cols, pairs);
                if (isJiaozhanAjaxBlocked() || (err && String(err.message || '') === '567')) return;
                runFallback();
                return;
            }
            let data = {};
            try {
                data = JSON.parse((text || '').replace(/^\uFEFF?\s*/, ''));
            } catch (e3) {
                runFallback();
                return;
            }
            const chuMap = sanitizeJiaozhanYapanAjaxMap(data);
            applyJiaozhanRemarkFromAjaxPayload(table, cols, pairs, chuMap);
            fillMissingJiaozhanRemarkFromYazhiAjax(table, cols, pairs, cid, reqId, function(extraChuMap, extraZhongMap) {
                if (!jiaozhanRemarkAjaxReqActive(reqId)) return;
                if (extraChuMap && typeof extraChuMap === 'object') {
                    Object.keys(extraChuMap).forEach(function(k) {
                        chuMap[k] = extraChuMap[k];
                    });
                }
                if (extraZhongMap) applyJiaozhanShishiFromAjaxPayload(table, cols, pairs, extraZhongMap);
                fillMissingJiaozhanRemarkFromYapanDom(table, cols, pairs);
                const stillMissing = collectJiaozhanPairsMissingBeizhu(cols, pairs);
                const filledAny = pairs.length > stillMissing.length;
                if (!filledAny) runFallback(chuMap);
                else jiaozhanYapanFetchZhongAndApplyMarks(table, cols, pairs, cid, reqId, chuMap);
            });
        });
    }

    const debounceFillJiaozhanChupanRemark = debounce(fillJiaozhanRemarkFromChupanYapan, 320);

    /** DomFallback 切换初/终盘期间若发生 getJiaozhan 整表替换，MO 会被 busy 挡住；结束后补一次 */
    function markJiaozhanNeedRefillAfterBusy() {
        document.documentElement.dataset.tm500JzNeedRefill = '1';
    }

    function flushJiaozhanNeedRefillAfterBusy() {
        if (document.documentElement.dataset.tm500JzNeedRefill !== '1') return;
        if (document.documentElement.dataset.tm500JzJzCpBusy === '1' ||
            document.documentElement.dataset.tm500JzJzZpBusy === '1') return;
        document.documentElement.dataset.tm500JzNeedRefill = '';
        scheduleFillJiaozhanChupanRemarkAfterJiaozhanNav();
    }

    /** getJiaozhan 整表替换后：重新显示权益列 + 触发站点亚盘/欧指拉取 + 重插欧赔/备注 */
    function refreshJiaozhanAfterTableReplace() {
        const root = document.getElementById('team_jiaozhan');
        if (!root) return;
        try {
            if (window.UsergrowthRights && typeof window.UsergrowthRights.apply === 'function') {
                window.UsergrowthRights.apply(root);
            }
        } catch (eRights) {}
        try {
            if (typeof window.jQuery === 'function') {
                const $ = window.jQuery;
                const op = root.querySelector('select[name="oupei"][data-t="op"]');
                const yp = root.querySelector('select[name="yapan"][data-t="yp"]');
                // 站点 getOddsPL 用固定 td.eq(5/6)；须在插入欧赔列之前或之后均可（我们插在备注侧，不影响 5/6）
                if (op) $(op).trigger('change');
                if (yp) $(yp).trigger('change');
            }
        } catch (ePl) {}
        finalizeJiaozhanHomeSameAfterSameCompetition();
        ensureJiaozhanSaiguoStrip();
        fillJiaozhanRemarkFromChupanYapan();
        const form = document.getElementById('jiaozhan');
        const table = (form && form.querySelector('table.pub_table')) || root.querySelector('table.pub_table');
        if (table) hideJiaozhanNativeOddsColumns(table);
    }

    /** 站点 getJiaozhan 异步替换表格行时，仅靠 Mutation 防抖可能在空表阶段执行或不再触发；与 yapan/pk 下拉一致多拍补拉初盘备注 */
    function scheduleFillJiaozhanChupanRemarkAfterJiaozhanNav() {
        debounceFillJiaozhanChupanRemark();
        window.setTimeout(function() {
            refreshJiaozhanAfterTableReplace();
        }, 280);
        window.setTimeout(function() {
            refreshJiaozhanAfterTableReplace();
        }, 700);
        window.setTimeout(fillJiaozhanRemarkFromChupanYapan, 1200);
    }

    /** 挂钩 getJiaozhan：同联/全联主客拉全量再筛，表格只显示场次下拉条数（默认 6） */
    function hookJiaozhanTableRefresh() {
        if (document.documentElement.dataset.tm500JzGetHook === '9') return;
        function tryHook() {
            if (typeof window.getJiaozhan !== 'function') return false;
            if (window.getJiaozhan._tm500JzHookVer >= 9) {
                document.documentElement.dataset.tm500JzGetHook = '9';
                return true;
            }
            const orig = window.getJiaozhan;
            window.getJiaozhan = function(li, o) {
                // 作废进行中的备注/盘口请求与 DomFallback，避免写到已卸载的旧表并长期占 busy
                jiaozhanRemarkAjaxReqId++;
                document.documentElement.dataset.tm500JzJzCpBusy = '';
                document.documentElement.dataset.tm500JzJzZpBusy = '';

                if (o === 'limit_jz' && isJiaozhanWantHomeSame()) {
                    const lv = parseInt(getJiaozhanHomeLiVal(li) || '', 10);
                    if (lv > 0) document.documentElement.dataset.tm500JzHomeSameLimit = String(lv);
                }

                if (o === 'home_jz') {
                    const v = getJiaozhanHomeLiVal(li);
                    if (v === '2') {
                        // 快捷按钮已设好 mode；原生下拉点主客相同默认进同联主客
                        if (!getJiaozhanHomeSameMode()) setJiaozhanHomeSameMode('league');
                        ensureJiaozhanHomeSameDisplayLimit();
                        if (isJiaozhanHomeSameAllMode()) {
                            restoreJiaozhanAllLeagueCheckboxes();
                        } else {
                            setJiaozhanHomeSameMode('league');
                            applyJiaozhanSameLeagueCheckboxesOnly();
                        }
                        const selfHa = this;
                        const argsHa = arguments;
                        const retHa = withJiaozhanLeagueOnlyPostMatchPatch(true, function() {
                            return orig.apply(selfHa, argsHa);
                        });
                        scheduleFillJiaozhanChupanRemarkAfterJiaozhanNav();
                        return retHa;
                    }
                    // 相同赛事/全部赛事：退出主客相同模式
                    setJiaozhanHomeSameMode('');
                } else if (isJiaozhanHomeSameLeagueMode()) {
                    // 同联主客下改场次/勾选：仍拉全部场次，只留本场联赛
                    const homeEm = document.getElementById('home_jz');
                    if (homeEm) {
                        homeEm.setAttribute('val', '2');
                        if (window.jQuery) window.jQuery(homeEm).attr('val', '2');
                    }
                    applyJiaozhanSameLeagueCheckboxesOnly();
                    const self2 = this;
                    const args2 = arguments;
                    const ret2 = withJiaozhanLeagueOnlyPostMatchPatch(true, function() {
                        return orig.apply(self2, args2);
                    });
                    scheduleFillJiaozhanChupanRemarkAfterJiaozhanNav();
                    return ret2;
                } else if (isJiaozhanHomeSameAllMode()) {
                    // 全联主客下改场次/勾选：拉全部联赛的全部场次
                    const homeEm = document.getElementById('home_jz');
                    if (homeEm) {
                        homeEm.setAttribute('val', '2');
                        if (window.jQuery) window.jQuery(homeEm).attr('val', '2');
                    }
                    restoreJiaozhanAllLeagueCheckboxes();
                    const selfAll2 = this;
                    const argsAll2 = arguments;
                    const retAll2 = withJiaozhanLeagueOnlyPostMatchPatch(true, function() {
                        return orig.apply(selfAll2, argsAll2);
                    });
                    scheduleFillJiaozhanChupanRemarkAfterJiaozhanNav();
                    return retAll2;
                }

                const ret = orig.apply(this, arguments);
                scheduleFillJiaozhanChupanRemarkAfterJiaozhanNav();
                return ret;
            };
            window.getJiaozhan._tm500JzHookVer = 9;
            window.getJiaozhan._tm500Hooked = true;
            document.documentElement.dataset.tm500JzGetHook = '9';
            return true;
        }
        if (tryHook()) return;
        let n = 0;
        const iv = setInterval(function() {
            n++;
            if (tryHook() || n >= 40) clearInterval(iv);
        }, 250);
    }

    /** 赛果条+盘路条固定在表格区上方（.M_content_t 前），不插入筛选行 .selt，避免改动站点原有布局与序列观感 */
    function placeJiaozhanSaiguoStripHost(root, host) {
        const contentT = root.querySelector('.M_content_t');
        if (contentT && contentT.parentNode === root) {
            if (host.nextSibling !== contentT) root.insertBefore(host, contentT);
            return;
        }
        const mt = root.querySelector('.M_title');
        if (mt && mt.parentNode) {
            const ref = mt.nextSibling;
            if (ref === host) return;
            if (ref) mt.parentNode.insertBefore(host, ref);
            else mt.parentNode.appendChild(host);
            return;
        }
        if (!host.parentNode) root.appendChild(host);
    }

    function ensureJiaozhanSaiguoStrip() {
        if (!isShujuFenxiPage()) return;
        finalizeJiaozhanHomeSameAfterSameCompetition();
        const root = document.getElementById('team_jiaozhan');
        if (!root) return;
        const table = root.querySelector('table.pub_table');
        if (!table) return;
        injectJiaozhanTableWideStyle();
        relaxJiaozhanPubTableWidths(table);
        injectJiaozhanSaiguoStripStyle();
        ensureDzTeamNameTitles(root);
        const series = collectJiaozhanSaiguoSeries(root);
        const panluCounts = collectJiaozhanPanluCounts(root);
        const maxSlot = getJiaozhanStripMaxSlots(series.length);
        const inner = buildJiaozhanSaiguoStripInner(series, maxSlot);

        let host = document.getElementById(JZ_SG_STRIP_HOST_ID);
        if (!host) {
            host = document.createElement('div');
            host.id = JZ_SG_STRIP_HOST_ID;
            const wrap = document.createElement('div');
            wrap.className = 'tm500-jz-jz-charts-wrap';
            const strip = document.createElement('div');
            strip.className = 'tm500-jz-saiguo-strip';
            strip.setAttribute('role', 'img');
            strip.setAttribute('aria-label', '交战历史赛果序，左旧右新');
            const panlu = document.createElement('div');
            panlu.className = 'tm500-jz-panlu-stack';
            panlu.setAttribute('role', 'img');
            wrap.appendChild(strip);
            wrap.appendChild(panlu);
            host.appendChild(wrap);
            placeJiaozhanSaiguoStripHost(root, host);
        } else {
            placeJiaozhanSaiguoStripHost(root, host);
        }
        const parts = normalizeJiaozhanChartsHost(host);
        const bar = parts.strip;
        const panluEl = parts.panlu;
        if (bar && panluEl) {
            bar.textContent = '';
            bar.appendChild(inner);
            renderJiaozhanPanluStack(panluEl, panluCounts);
        }
    }

    function isJiaozhanRemarkMoNoise(mutations) {
        let i, m, t, el;
        for (i = 0; i < mutations.length; i++) {
            m = mutations[i];
            t = m.target;
            if (!t || t.nodeType !== 1) continue;
            el = t;
            if (el.classList && (el.classList.contains('tm500-jz-bz-cell') || el.classList.contains('tm500-jz-ss-cell') || el.classList.contains('tm500-jz-op-cell'))) {
                return true;
            }
            if (el.closest && el.closest('.tm500-jz-bz-cell, .tm500-jz-ss-cell, .tm500-jz-op-cell, .tm500-jz-bz-odds, .tm500-jz-ss-odds, .tm500-jz-op-odds, .tm500-jz-bz-pk, .tm500-jz-ss-pk, .tm500-jz-ss-arr, .tm500-jz-op-arr')) {
                return true;
            }
        }
        return false;
    }

    function startJiaozhanChupanRemarkPolling() {
        if (document.documentElement.dataset.tm500JzCpRemark) return;
        document.documentElement.dataset.tm500JzCpRemark = '1';
        const deb = debounce(fillJiaozhanRemarkFromChupanYapan, 360);
        const root = document.getElementById('team_jiaozhan');
        if (root && !root.dataset.tm500JzCpRemarkMo) {
            root.dataset.tm500JzCpRemarkMo = '1';
            new MutationObserver(function(muts) {
                if (document.documentElement.dataset.tm500JzJzCpBusy === '1' ||
                    document.documentElement.dataset.tm500JzJzZpBusy === '1') {
                    markJiaozhanNeedRefillAfterBusy();
                    return;
                }
                if (isJiaozhanRemarkMoNoise(muts)) return;
                deb();
            }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'val', 'class', 'fid', 'sid'] });
        }
        window.addEventListener('load', function() {
            window.setTimeout(fillJiaozhanRemarkFromChupanYapan, 600);
        });
        window.setTimeout(fillJiaozhanRemarkFromChupanYapan, 400);
        function attachJiaozhanRemarkSelectListeners(jzRoot) {
            if (!jzRoot || jzRoot.dataset.tm500JzCpRemarkSelHook) return;
            jzRoot.dataset.tm500JzCpRemarkSelHook = '1';
            jzRoot.addEventListener('change', function(ev) {
                const t = ev.target;
                if (!t || t.tagName !== 'SELECT') return;
                const n = t.name;
                const dt = t.getAttribute('data-t');
                if (n === 'yapan' && dt === 'yp') {
                    debounceFillJiaozhanChupanRemark();
                    window.setTimeout(fillJiaozhanRemarkFromChupanYapan, 320);
                    return;
                }
                if (n === 'yapan' && dt === 'pk') {
                    debounceFillJiaozhanChupanRemark();
                    window.setTimeout(fillJiaozhanRemarkFromChupanYapan, 320);
                    return;
                }
                if (n === 'oupei' && dt === 'op') {
                    debounceFillJiaozhanChupanRemark();
                    window.setTimeout(fillJiaozhanRemarkFromChupanYapan, 260);
                    window.setTimeout(fillJiaozhanRemarkFromChupanYapan, 900);
                }
            }, true);
            jzRoot.addEventListener('click', function(ev) {
                const t = ev.target;
                if (!t) return;
                let cb = null;
                if (t.tagName === 'INPUT' && t.name === 'bhbc') cb = t;
                else if (t.closest) {
                    const wrap = t.closest('span, label');
                    if (wrap) cb = wrap.querySelector('input[name="bhbc"]');
                }
                if (!cb) return;
                window.setTimeout(fillJiaozhanRemarkFromChupanYapan, 80);
                window.setTimeout(fillJiaozhanRemarkFromChupanYapan, 320);
                window.setTimeout(fillJiaozhanRemarkFromChupanYapan, 900);
            }, true);
        }
        function ensureJiaozhanRemarkSelectHook() {
            const jz = document.getElementById('team_jiaozhan');
            if (jz) attachJiaozhanRemarkSelectListeners(jz);
        }
        ensureJiaozhanRemarkSelectHook();
        window.setTimeout(ensureJiaozhanRemarkSelectHook, 500);
        window.setTimeout(ensureJiaozhanRemarkSelectHook, 1800);
    }

    function startJiaozhanSaiguoStripPolling() {
        if (document.documentElement.dataset.tm500JzSgStrip) return;
        document.documentElement.dataset.tm500JzSgStrip = '1';
        const deb = debounce(ensureJiaozhanSaiguoStrip, 80);
        const root = document.getElementById('team_jiaozhan');
        if (root && !root.dataset.tm500JzSgStripMo) {
            root.dataset.tm500JzSgStripMo = '1';
            new MutationObserver(deb).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'val'] });
        }
        window.addEventListener('load', deb);
        let tries = 0;
        const maxTries = 90;
        const t = setInterval(function() {
            tries++;
            ensureJiaozhanSaiguoStrip();
            if (tries >= maxTries) clearInterval(t);
        }, 300);
    }

    const ZJ_SL_STYLE_ID = 'tm500-zj-same-league-style-212';

    /** 近期战绩三组：team_zhanji_* / getZhanji + zj0_；team_zhanji1_* / getZhanji1 + zj1_；team_zhanji2_* / getZhanji2 + zj2_（主客场：主场/客场按钮组 + 6/10 场按钮组） */
    const ZHANJI_SAME_LEAGUE_PANELS = [
        { teamIds: ['team_zhanji_0', 'team_zhanji_1'], zjMid: '0', getFn: 'getZhanji' },
        { teamIds: ['team_zhanji1_0', 'team_zhanji1_1'], zjMid: '1', getFn: 'getZhanji1' },
        { teamIds: ['team_zhanji2_0', 'team_zhanji2_1'], zjMid: '2', getFn: 'getZhanji2' }
    ];

    function injectZhanjiSameLeagueStyle() {
        const legacySl = document.getElementById('tm500-zj-same-league-style');
        if (legacySl) legacySl.remove();
        const legacy171 = document.getElementById('tm500-zj-same-league-style-171');
        if (legacy171) legacy171.remove();
        const legacy172 = document.getElementById('tm500-zj-same-league-style-172');
        if (legacy172) legacy172.remove();
        const legacy173 = document.getElementById('tm500-zj-same-league-style-173');
        if (legacy173) legacy173.remove();
        const legacy180 = document.getElementById('tm500-zj-same-league-style-180');
        if (legacy180) legacy180.remove();
        const legacy201 = document.getElementById('tm500-zj-same-league-style-201');
        if (legacy201) legacy201.remove();
        const legacy202 = document.getElementById('tm500-zj-same-league-style-202');
        if (legacy202) legacy202.remove();
        const legacy203 = document.getElementById('tm500-zj-same-league-style-203');
        if (legacy203) legacy203.remove();
        const legacy204 = document.getElementById('tm500-zj-same-league-style-204');
        if (legacy204) legacy204.remove();
        const legacy205 = document.getElementById('tm500-zj-same-league-style-205');
        if (legacy205) legacy205.remove();
        const legacy206 = document.getElementById('tm500-zj-same-league-style-206');
        if (legacy206) legacy206.remove();
        const legacy207 = document.getElementById('tm500-zj-same-league-style-207');
        if (legacy207) legacy207.remove();
        const legacy208 = document.getElementById('tm500-zj-same-league-style-208');
        if (legacy208) legacy208.remove();
        const legacy209 = document.getElementById('tm500-zj-same-league-style-209');
        if (legacy209) legacy209.remove();
        const legacy210 = document.getElementById('tm500-zj-same-league-style-210');
        if (legacy210) legacy210.remove();
        const legacy211 = document.getElementById('tm500-zj-same-league-style-211');
        if (legacy211) legacy211.remove();
        if (document.getElementById(ZJ_SL_STYLE_ID)) return;
        const s = document.createElement('style');
        s.id = ZJ_SL_STYLE_ID;
        const v2 = isShujuV2Layout();
        const analysisSelt =
            '#team_zhanji1_0 form .M_content_t .selt,' +
            '#team_zhanji1_1 form .M_content_t .selt';
        const tubiaoSelt =
            '#team_zhanji_0 form .M_content_t .selt,' +
            '#team_zhanji_1 form .M_content_t .selt,' +
            '#team_zhanji2_0 form .M_content_t .selt,' +
            '#team_zhanji2_1 form .M_content_t .selt';
        /* 改版战绩卡用 display:contents 把队名/场次/联赛勾选铺进网格，不能再把 .selt 改成 flex */
        const seltLayoutCss = v2
            ? analysisSelt + '{' +
                'display:flex!important;align-items:center!important;flex-wrap:wrap;gap:8px;width:100%;' +
                'justify-content:flex-start;' +
                '}' +
                '.odds_zj_tubiao .M_content{' +
                'overflow-x:auto;min-width:0;' +
                '}' +
                '.odds_zj_tubiao .M_content > .tm500-zj-sl-right{' +
                'display:flex!important;align-items:center;justify-content:flex-end;flex-wrap:wrap;' +
                'gap:6px;width:100%;margin:0 0 8px;box-sizing:border-box;' +
                '}' +
                /* 主客场：联赛勾选独占一行；主场/客场 + 方块条 + 按钮同一行 */
                '#team_zhanji2_0 .record_check,' +
                '#team_zhanji2_1 .record_check{' +
                'grid-column:1 / -1!important;grid-row:auto!important;' +
                'display:flex!important;flex-wrap:nowrap!important;align-items:center;' +
                'justify-content:flex-start!important;text-align:left!important;' +
                'width:100%!important;max-width:100%!important;box-sizing:border-box;' +
                'gap:10px;overflow-x:auto;padding:0 0 8px!important;background:transparent!important;' +
                '}' +
                '#team_zhanji2_0 .record_check > span,' +
                '#team_zhanji2_1 .record_check > span{' +
                'margin:0!important;flex:0 0 auto;white-space:nowrap;' +
                '}' +
                '#team_zhanji2_0 .M_content > .tm500-zj-sl-right,' +
                '#team_zhanji2_1 .M_content > .tm500-zj-sl-right{' +
                'display:flex!important;flex-wrap:nowrap!important;align-items:center;' +
                'justify-content:flex-start!important;gap:8px;width:100%!important;' +
                'margin:0 0 8px!important;overflow:hidden;' +
                '}' +
                '.tm500-jz-zhanji-sg-strip{' +
                'display:inline-flex!important;align-items:center;flex-wrap:nowrap;' +
                'height:auto!important;padding:0!important;gap:3px!important;' +
                'background:transparent!important;border:none!important;border-radius:0!important;' +
                'box-shadow:none!important;' +
                '}' +
                '.tm500-jz-zhanji-sg-strip .tm500-jz-sg-cell{' +
                'display:flex!important;align-items:center;justify-content:center;' +
                'box-sizing:border-box;flex:0 0 22px;' +
                'width:22px!important;height:22px!important;min-width:22px!important;' +
                'border-radius:0!important;font-size:12px!important;font-weight:600!important;line-height:1!important;' +
                '}' +
                '.tm500-jz-zhanji-sg-strip .tm500-jz-sg-win{' +
                'background:#FFECE8!important;color:#FA5252!important;' +
                '}' +
                '.tm500-jz-zhanji-sg-strip .tm500-jz-sg-draw{' +
                'background:#E8FFEA!important;color:#49BB63!important;' +
                '}' +
                '.tm500-jz-zhanji-sg-strip .tm500-jz-sg-loss{' +
                'background:#E8F7FF!important;color:#1D7DDF!important;' +
                '}' +
                '#team_zhanji2_0 .tm500-jz-zhanji-sg-strip,' +
                '#team_zhanji2_1 .tm500-jz-zhanji-sg-strip{' +
                'flex:1 1 auto;min-width:0;overflow:hidden;' +
                '}'
            : tubiaoSelt + ',' + analysisSelt + '{' +
                'display:flex!important;align-items:center!important;flex-wrap:wrap;gap:8px;width:100%;' +
                'justify-content:flex-start;' +
                '}' +
                '#team_zhanji2_0 form .M_content_t .selt,' +
                '#team_zhanji2_1 form .M_content_t .selt{' +
                'display:flex!important;flex-wrap:nowrap!important;align-items:center!important;' +
                'white-space:nowrap;' +
                '}';
        s.textContent =
            seltLayoutCss +
            '#team_zhanji2_0 .tm500-jz-zhanji-sg-strip,' +
            '#team_zhanji2_1 .tm500-jz-zhanji-sg-strip{' +
            'flex:1 1 auto;min-width:0;overflow:hidden;' +
            '}' +
            '.tm500-zj-sl-right{' +
            'margin-left:auto;margin-right:6px;display:inline-flex;align-items:center;' +
            'gap:4px;flex-shrink:0;flex-wrap:nowrap;' +
            '}' +
            '.tm500-zj-same-league-wrap,' +
            '.tm500-zj-yp-mode-wrap,' +
            '.tm500-zj2-limit-wrap,' +
            '.tm500-zj2-ha-wrap{' +
            'margin:0;display:inline-flex;justify-content:flex-end;flex-shrink:0;' +
            '}' +
            /* 隐藏主客场原生「主场/客场」下拉，改用按钮组 */
            '#team_zhanji2_0 form .M_content_t .selt .selt_box.tm500-zj2-ha-native-hide,' +
            '#team_zhanji2_1 form .M_content_t .selt .selt_box.tm500-zj2-ha-native-hide{' +
            'display:none!important;' +
            '}' +
            '.tm500-zj-same-league{' +
            'box-sizing:border-box;min-width:0;width:auto;padding:4px 8px;font-size:12px;line-height:1.35;' +
            'white-space:nowrap;' +
            'cursor:pointer;border:none;border-radius:4px;' +
            'transition:opacity .18s ease,box-shadow .18s ease,filter .18s ease,background .18s ease;' +
            'opacity:.72;filter:saturate(.68) brightness(.98);font-weight:400;' +
            'color:#3d6b4d;' +
            'background:linear-gradient(180deg,#cfe9d8 0%,#b5dcc4 100%);' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 1px 2px rgba(0,0,0,.08);' +
            'text-align:center;' +
            '}' +
            '.tm500-zj-same-league:hover:not(.tm500-zj-sl-on){' +
            'background:linear-gradient(180deg,#d8efe2 0%,#c0e4ce 100%);' +
            '}' +
            '.tm500-zj-same-league.tm500-zj-sl-on{' +
            'opacity:1;filter:saturate(1) brightness(1);font-weight:600;' +
            'color:#163a24;' +
            'background:linear-gradient(180deg,#8fd4a8 0%,#5cb87e 100%);' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -1px 0 rgba(0,0,0,.08),' +
            '0 4px 14px rgba(34,120,72,.32);' +
            '}' +
            '.tm500-zj-same-league.tm500-zj-sl-on:hover{' +
            'background:linear-gradient(180deg,#9cddb3 0%,#68c48a 100%);' +
            '}' +
            '.tm500-zj-yp-mode{' +
            'box-sizing:border-box;min-width:2.5em;width:auto;padding:4px 8px;font-size:12px;line-height:1.35;' +
            'white-space:nowrap!important;flex-shrink:0;' +
            'cursor:pointer;border:none;border-radius:4px;' +
            'transition:opacity .18s ease,box-shadow .18s ease,filter .18s ease,background .18s ease;' +
            'opacity:.72;filter:saturate(.68) brightness(.98);font-weight:400;' +
            'color:#5c4a28;' +
            'background:linear-gradient(180deg,#fff3d4 0%,#ffe8a8 100%);' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 1px 2px rgba(0,0,0,.08);' +
            'text-align:center;' +
            '}' +
            '.tm500-zj-yp-mode:hover:not(.tm500-zj-yp-on){' +
            'background:linear-gradient(180deg,#fff8e4 0%,#ffefbf 100%);' +
            '}' +
            '.tm500-zj-yp-mode.tm500-zj-yp-on{' +
            'opacity:1;filter:saturate(1) brightness(1);font-weight:600;' +
            'color:#3d2e10;' +
            'background:linear-gradient(180deg,#ffd36b 0%,#e8b63a 100%);' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -1px 0 rgba(0,0,0,.08),' +
            '0 4px 14px rgba(180,130,20,.28);' +
            '}' +
            '.tm500-zj-yp-mode.tm500-zj-yp-on:hover{' +
            'background:linear-gradient(180deg,#ffdb80 0%,#f0c24a 100%);' +
            '}' +
            /* 主客场：主场/客场分段按钮组 */
            '.tm500-zj2-ha-wrap{' +
            'display:inline-flex!important;align-items:stretch;flex-shrink:0;' +
            'margin-left:4px!important;margin-right:2px!important;' +
            'justify-content:flex-start!important;' +
            'border-radius:3px;overflow:hidden;' +
            'box-shadow:0 1px 2px rgba(0,0,0,.08);' +
            '}' +
            '.tm500-zj2-ha{' +
            'box-sizing:border-box;min-width:0!important;width:auto!important;max-width:none!important;' +
            'margin:0;padding:1px 5px!important;font-size:10px;line-height:1.25;' +
            'letter-spacing:0;font-weight:500;white-space:nowrap;cursor:pointer;' +
            'border:1px solid #b7c9d8;border-right-width:0;' +
            'color:#4a6478;background:linear-gradient(180deg,#f4f8fb 0%,#e8f0f6 100%);' +
            'transition:color .15s ease,background .15s ease,border-color .15s ease,box-shadow .15s ease;' +
            '}' +
            '.tm500-zj2-ha:last-child{border-right-width:1px;}' +
            '.tm500-zj2-ha:hover:not(.tm500-zj2-ha-on){' +
            'color:#2f4a60;background:linear-gradient(180deg,#f8fbfe 0%,#eef5fa 100%);' +
            '}' +
            '.tm500-zj2-ha.tm500-zj2-ha-on{' +
            'color:#fff;font-weight:600;border-color:#5b8fbf;' +
            'background:linear-gradient(180deg,#7eb3e0 0%,#5a94c8 100%);' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.28);' +
            'z-index:1;' +
            '}' +
            '.tm500-zj2-ha.tm500-zj2-ha-on + .tm500-zj2-ha{border-left-color:#5b8fbf;}' +
            /* 主客场场次：单按钮切换（6场 ↔ 10场），尺寸对齐同联赛/亚盘 */
            '.tm500-zj2-limit-wrap{' +
            'display:inline-flex!important;align-items:center;flex-shrink:0;' +
            'margin:0;justify-content:flex-end;' +
            '}' +
            '.tm500-zj2-limit{' +
            'box-sizing:border-box;min-width:2.6em;width:auto!important;max-width:none!important;' +
            'margin:0;padding:4px 8px!important;font-size:12px;line-height:1.35;' +
            'letter-spacing:0;font-weight:400;white-space:nowrap;cursor:pointer;text-align:center;' +
            'border:none;border-radius:4px;' +
            'color:#3a5a78;' +
            'background:linear-gradient(180deg,#d4e8f6 0%,#bddcf0 100%);' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 1px 2px rgba(0,0,0,.08);' +
            'transition:opacity .18s ease,box-shadow .18s ease,filter .18s ease,background .18s ease;' +
            'opacity:.72;filter:saturate(.68) brightness(.98);' +
            '}' +
            '.tm500-zj2-limit:hover:not(:disabled):not(.tm500-zj2-lim-on){' +
            'background:linear-gradient(180deg,#deeff9 0%,#cae4f5 100%);' +
            '}' +
            '.tm500-zj2-limit.tm500-zj2-lim-on{' +
            'opacity:1;filter:saturate(1) brightness(1);font-weight:600;' +
            'color:#142a3d;' +
            'background:linear-gradient(180deg,#9bc5eb 0%,#6ba6d8 100%);' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -1px 0 rgba(0,0,0,.08),' +
            '0 4px 14px rgba(48,110,168,.28);' +
            '}' +
            '.tm500-zj2-limit.tm500-zj2-lim-on:hover{' +
            'background:linear-gradient(180deg,#a8cef0 0%,#78b2e0 100%);' +
            '}' +
            '.tm500-zj2-limit:disabled,' +
            '.tm500-zj2-limit.tm500-zj2-lim-disabled{' +
            'opacity:.45;cursor:default;pointer-events:none;' +
            '}' +
            '#team_zhanji2_0:not([data-tm500-zj2-exp="1"]) tr.tm500-zj2-overflow,' +
            '#team_zhanji2_1:not([data-tm500-zj2-exp="1"]) tr.tm500-zj2-overflow,' +
            '#team_zhanji2_0 tr.tm500-zj2-overflow-max,' +
            '#team_zhanji2_1 tr.tm500-zj2-overflow-max{' +
            'display:none!important;' +
            '}';
        document.head.appendChild(s);
    }

    function findZhanjiLeagueCheckboxes(root, panel, side) {
        if (!root || !panel) return [];
        const sel = 'input.zj' + panel.zjMid + '_' + side;
        const recordCheck = root.querySelector('.record_check');
        if (recordCheck) {
            const inCheck = recordCheck.querySelectorAll(sel);
            if (inCheck.length) return inCheck;
        }
        let list = root.querySelectorAll(sel);
        if (list.length) return list;
        const scope = root.querySelector('.shuju-analysis-competitions');
        if (scope) list = scope.querySelectorAll(sel);
        return list.length ? list : root.querySelectorAll(sel);
    }

    function getZhanjiFixtureLeagueId() {
        const mid = document.getElementById('matchid');
        if (mid) {
            const pv = mid.value;
            if (pv != null && String(pv) !== '') return String(pv);
            const av = mid.getAttribute('value');
            if (av != null && String(av) !== '') return String(av);
        }
        const jzOn = document.querySelector('#jiaozhan input.jz:checked, #team_jiaozhan input.jz:checked');
        if (jzOn) return String(jzOn.value);
        const jzAny = document.querySelector('#jiaozhan input.jz, #team_jiaozhan input.jz');
        return jzAny ? String(jzAny.value) : null;
    }

    function parseZhanjiSideFromTeamRootId(teamId) {
        const m = teamId && String(teamId).match(/_(\d+)$/);
        return m ? parseInt(m[1], 10) : 0;
    }

    function findZhanjiPanelByTeamRootId(teamId) {
        if (!teamId) return null;
        let hit = null;
        ZHANJI_SAME_LEAGUE_PANELS.forEach(function(panel) {
            if (panel.teamIds.indexOf(teamId) >= 0) hit = panel;
        });
        return hit;
    }

    function isZhanjiLeagueCheckboxInput(cb) {
        if (!cb || cb.tagName !== 'INPUT' || cb.type !== 'checkbox') return false;
        const root = cb.closest('[id^="team_zhanji"]');
        if (!root || !root.id) return false;
        const panel = findZhanjiPanelByTeamRootId(root.id);
        if (!panel) return false;
        const side = parseZhanjiSideFromTeamRootId(root.id);
        return cb.classList.contains('zj' + panel.zjMid + '_' + side);
    }

    function getFenxiFixtureAuthFields() {
        let id = '';
        let hash = '';
        if (window.jQuery) {
            const $ = window.jQuery;
            const iv = $('#id').val();
            const hv = $('#hash').val();
            if (iv != null && String(iv) !== '') id = String(iv);
            if (hv != null && String(hv) !== '') hash = String(hv);
        }
        const idEl = document.querySelector('#id, input[name="id"]');
        if (!id && idEl) {
            id = String(idEl.value != null && idEl.value !== '' ? idEl.value : (idEl.getAttribute('value') || ''));
        }
        const hashEl = document.querySelector('#hash, input[name="hash"]');
        if (!hash && hashEl) {
            hash = String(hashEl.value != null && hashEl.value !== '' ? hashEl.value : (hashEl.getAttribute('value') || ''));
        }
        if (!id) {
            const m = location.pathname.match(/shuju-(\d+)\.shtml/i);
            if (m) id = m[1];
        }
        return { id: id, hash: hash };
    }

    function getZhanjiPageRParam() {
        if (/[\?&]r=-1/.test(location.search) || /-r--1/.test(location.pathname)) return '-1';
        return '1';
    }

    function resolveZhanjiPostPath(panel) {
        if (panel && panel.zjMid === '1') return '/fenxi1/inc/shuju_zhanji1.php';
        if (panel && panel.zjMid === '2') return '/fenxi1/inc/shuju_zhanji2.php';
        return '/fenxi1/inc/shuju_zhanji.php';
    }

    function getZhanjiFixtureLeagueName() {
        const lid = getZhanjiFixtureLeagueId();
        if (lid) {
            const boxes = document.querySelectorAll('[id^="team_zhanji"] input[type="checkbox"]');
            let i;
            for (i = 0; i < boxes.length; i++) {
                if (String(boxes[i].value) !== String(lid)) continue;
                const wrap = boxes[i].closest('span.mar_right15') || boxes[i].parentElement;
                const t = normalizeJiaozhanTeamName(wrap && wrap.textContent);
                if (t) return t;
            }
        }
        return getJiaozhanFixtureLeagueName();
    }

    function zhanjiLeagueNameMatches(rowName, fixtureName) {
        if (!rowName || !fixtureName) return false;
        if (rowName === fixtureName) return true;
        return rowName.indexOf(fixtureName) >= 0 || fixtureName.indexOf(rowName) >= 0;
    }

    function injectZhanjiSameLeagueRowFilterStyle() {
        const id = 'tm500-zj-sl-row-filter-style';
        if (document.getElementById(id)) return;
        const s = document.createElement('style');
        s.id = id;
        s.textContent =
            '#team_zhanji_0 tr.tm500-zj-sl-hide,' +
            '#team_zhanji_1 tr.tm500-zj-sl-hide,' +
            '#team_zhanji1_0 tr.tm500-zj-sl-hide,' +
            '#team_zhanji1_1 tr.tm500-zj-sl-hide,' +
            '#team_zhanji2_0 tr.tm500-zj-sl-hide,' +
            '#team_zhanji2_1 tr.tm500-zj-sl-hide{display:none!important;}';
        (document.head || document.documentElement).appendChild(s);
    }

    function clearZhanjiSameLeagueRowFilters() {
        document.querySelectorAll('[id^="team_zhanji"] tr.tm500-zj-sl-hide').forEach(function(tr) {
            tr.classList.remove('tm500-zj-sl-hide');
        });
    }

    const ZHANJI_SAME_LEAGUE_FETCH_LIMIT = 15;

    function getZhanjiDisplayLimit(panel, side) {
        if (!panel || panel.zjMid === '2') return 999;
        const stored = parseInt(document.documentElement.dataset.tm500ZjSlDisplay || '', 10);
        if (stored > 0) return stored;
        const emId = panel.zjMid === '0' ? ('limit_zj_' + side) : ('limit_zj1_' + side);
        const em = document.getElementById(emId);
        let n = em ? parseInt(em.getAttribute('val'), 10) : 10;
        if (!n || n < 1) n = 10;
        return n;
    }

    function restoreZhanjiDisplayLimitUi(panel, side) {
        if (!panel || panel.zjMid === '2') return;
        const n = getZhanjiDisplayLimit(panel, side);
        const emId = panel.zjMid === '0' ? ('limit_zj_' + side) : ('limit_zj1_' + side);
        const em = document.getElementById(emId);
        if (!em) return;
        em.setAttribute('val', String(n));
        em.textContent = n + '场';
        if (window.jQuery) window.jQuery(em).attr('val', String(n)).text(n + '场');
    }

    function countZhanjiLeagueTableRows(root, leagueName) {
        const table = findZhanjiPubTable(root);
        if (!table || !leagueName) return 0;
        let n = 0;
        Array.from(table.querySelectorAll('tr')).forEach(function(tr) {
            if (!tr.querySelector('td') || tr.querySelector('th')) return;
            const rowName = getJiaozhanRowLeagueName(tr);
            if (rowName && zhanjiLeagueNameMatches(rowName, leagueName)) n++;
        });
        return n;
    }

    function rewriteZhanjiVisibleRecordStats(root) {
        if (!root) return;
        const table = findZhanjiPubTable(root);
        if (!table) return;
        const sgIdx = getZhanjiTableSaiguoColumnIndex(table);
        let win = 0;
        let draw = 0;
        let loss = 0;
        Array.from(table.querySelectorAll('tr')).forEach(function(tr) {
            if (!tr.querySelector('td') || tr.querySelector('th')) return;
            if (tr.classList.contains('bmatch') || tr.classList.contains('tm500-zj-sl-hide')) return;
            if (!isJiaozhanDataRowVisible(tr)) return;
            const tds = tr.querySelectorAll('td');
            if (tds.length <= sgIdx) return;
            const sg = (tds[sgIdx].textContent || '').replace(/\s/g, '');
            if (sg === '胜') win++;
            else if (sg === '平') draw++;
            else if (sg === '负') loss++;
        });
        const total = win + draw + loss;
        if (!total) return;
        const scope = root.querySelector('.bottom_info') || root.querySelector('.record_msg') || root;
        const counts = scope.querySelector('.shuju-record-counts');
        if (counts) {
            const y = counts.querySelector('.ying');
            const p = counts.querySelector('.ping');
            const s = counts.querySelector('.shu');
            if (y) y.textContent = win + '胜';
            if (p) p.textContent = draw + '平';
            if (s) s.textContent = loss + '负';
        }
        const rateStrong = scope.querySelector('.shuju-record-win-rate:not(.tm500-unbeaten-rate) strong');
        if (rateStrong) rateStrong.textContent = Math.round(win * 100 / total) + '%';
        const title = scope.querySelector('.shuju-record-title');
        if (title) {
            title.childNodes.forEach(function(node) {
                if (node.nodeType === 3 && /近\d+场/.test(node.textContent || '')) {
                    node.textContent = (node.textContent || '').replace(/近\d+场/, '近' + total + '场');
                }
            });
        }
        const msg = root.querySelector('.record_msg');
        if (msg) {
            msg.innerHTML = String(msg.innerHTML || '')
                .replace(/近\d+场/, '近' + total + '场')
                .replace(/\d+胜/, win + '胜')
                .replace(/\d+平/, draw + '平')
                .replace(/\d+负/, loss + '负')
                .replace(/胜率(?:<[^>]+>)*\d+%/, function(m) {
                    return m.replace(/\d+%/, Math.round(win * 100 / total) + '%');
                });
        }
    }

    function getZhanjiCheckedLeagueNames(root, panel, side) {
        const names = [];
        findZhanjiLeagueCheckboxes(root, panel, side).forEach(function(cb) {
            if (!isZhanjiLeagueCheckboxOn(cb)) return;
            const wrap = cb.closest('span.mar_right15') || cb.parentElement;
            const t = normalizeJiaozhanTeamName(wrap && wrap.textContent);
            if (t) names.push(t);
        });
        return names;
    }

    function zhanjiRowMatchesAnyLeague(rowName, names) {
        if (!rowName || !names || !names.length) return false;
        let i;
        for (i = 0; i < names.length; i++) {
            if (zhanjiLeagueNameMatches(rowName, names[i])) return true;
        }
        return false;
    }

    function zhanjiRowMatchesLeagueNames(tr, names) {
        if (!tr || !names || !names.length) return false;
        const rowName = getJiaozhanRowLeagueName(tr);
        if (rowName && zhanjiRowMatchesAnyLeague(rowName, names)) return true;
        const txt = normalizeJiaozhanTeamName(tr.textContent);
        if (!txt) return false;
        let i;
        for (i = 0; i < names.length; i++) {
            if (names[i] && txt.indexOf(names[i]) >= 0) return true;
        }
        return false;
    }

    /** 接口失败时也能藏非本联赛行；勾选的联赛（德甲+德国杯）一并留下。 */
    function applyZhanjiSameLeagueRowFilters() {
        injectZhanjiSameLeagueRowFilterStyle();
        const slOn = document.documentElement.dataset.tm500ZjSlFilter === '1';
        const fixtureName = getZhanjiFixtureLeagueName();
        ZHANJI_SAME_LEAGUE_PANELS.forEach(function(panel) {
            [0, 1].forEach(function(side) {
                const root = document.getElementById(panel.teamIds[side]);
                if (!root) return;
                const table = findZhanjiPubTable(root);
                if (!table) return;
                const boxes = findZhanjiLeagueCheckboxes(root, panel, side);
                let names = getZhanjiCheckedLeagueNames(root, panel, side);
                const allOn = boxes.length > 0 && names.length >= boxes.length;
                const filterThis = slOn || (names.length > 0 && !allOn);
                if (!filterThis) {
                    Array.prototype.forEach.call(table.querySelectorAll('tr.tm500-zj-sl-hide'), function(tr) {
                        tr.classList.remove('tm500-zj-sl-hide');
                    });
                    rewriteZhanjiVisibleRecordStats(root);
                    return;
                }
                if (!names.length && fixtureName) names = [fixtureName];
                Array.prototype.forEach.call(table.querySelectorAll('tr'), function(tr) {
                    if (!tr.querySelector('td') || tr.querySelector('th')) return;
                    if (tr.classList.contains('bmatch')) {
                        tr.classList.remove('tm500-zj-sl-hide');
                        return;
                    }
                    const keep = zhanjiRowMatchesLeagueNames(tr, names);
                    if (keep) tr.classList.remove('tm500-zj-sl-hide');
                    else tr.classList.add('tm500-zj-sl-hide');
                });
                rewriteZhanjiVisibleRecordStats(root);
            });
        });
    }

    function maybeBoostZhanjiSameLeagueFetch(panel, side) {
        if (document.documentElement.dataset.tm500ZjSlFilter !== '1') return false;
        if (!panel || panel.zjMid === '2') return false;
        const root = document.getElementById(panel.teamIds[side]);
        if (!root) return false;
        const name = getZhanjiFixtureLeagueName();
        const need = getZhanjiDisplayLimit(panel, side);
        const have = countZhanjiLeagueTableRows(root, name);
        if (have >= need) return false;
        const cur = parseInt(root.getAttribute('data-tm500-zj-sl-fetch'), 10) || 0;
        if (cur >= ZHANJI_SAME_LEAGUE_FETCH_LIMIT) return false;
        root.setAttribute('data-tm500-zj-sl-fetch', String(ZHANJI_SAME_LEAGUE_FETCH_LIMIT));
        return postZhanjiPanelHtml(panel, side);
    }

    function isZhanjiLeagueCheckboxOn(cb) {
        if (!cb) return false;
        return !!cb.checked;
    }

    function zhanjiPanelHasPartialLeagueFilter(panel, side) {
        if (document.documentElement.dataset.tm500ZjSlFilter === '1') return true;
        const root = panel && document.getElementById(panel.teamIds[side]);
        if (!root) return false;
        const boxes = findZhanjiLeagueCheckboxes(root, panel, side);
        if (!boxes.length) return false;
        let on = 0;
        let i;
        for (i = 0; i < boxes.length; i++) {
            if (isZhanjiLeagueCheckboxOn(boxes[i])) on++;
        }
        return on > 0 && on < boxes.length;
    }

    function buildZhanjiPostPayload(panel, side) {
        const auth = getFenxiFixtureAuthFields();
        const match = {};
        const root = document.getElementById(panel.teamIds[side]);
        const sel = 'input.zj' + panel.zjMid + '_' + side;
        document.querySelectorAll(sel).forEach(function(cb) {
            const val = cb.value;
            if (val == null || String(val) === '') return;
            match[String(val)] = isZhanjiLeagueCheckboxOn(cb) ? 1 : -1;
        });
        const bhbcEl = document.querySelector('input[name="bhbc"]');
        const v = {
            id: auth.id,
            hash: auth.hash,
            hoa: side,
            match: match,
            bhbc: bhbcEl && isZhanjiLeagueCheckboxOn(bhbcEl) ? 1 : 0,
            callback: 'ajax',
            r: getZhanjiPageRParam()
        };
        if (panel.zjMid === '2') {
            const homeEm = document.getElementById('home_zj2_' + side);
            v.home = homeEm ? String(homeEm.getAttribute('val') || '1') : '1';
        } else {
            const limitId = panel.zjMid === '0' ? ('limit_zj_' + side) : ('limit_zj1_' + side);
            const limitEm = document.getElementById(limitId);
            let limit = limitEm ? parseInt(limitEm.getAttribute('val'), 10) : 10;
            if (!limit || limit < 1) limit = 10;
            if (document.documentElement.dataset.tm500ZjSlFilter === '1' && limit < 10) limit = 10;
            v.limit = String(limit);
        }
        if (document.documentElement.dataset.tm500ZjSlFilter === '1') {
            const lid = getZhanjiFixtureLeagueId();
            if (lid) {
                let mk;
                for (mk in match) {
                    if (!Object.prototype.hasOwnProperty.call(match, mk)) continue;
                    match[mk] = String(mk) === String(lid) ? 1 : -1;
                }
                match[String(lid)] = 1;
            }
        }
        return v;
    }

    function applyZhanjiPanelHtml(panel, side, html) {
        const root = document.getElementById(panel.teamIds[side]);
        if (!root || html == null) return;
        if (window.jQuery) window.jQuery(root).html(html);
        else root.innerHTML = html;
    }

    function encodeZhanjiPostBody(v) {
        const parts = [];
        const add = function(k, val) {
            parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(val == null ? '' : String(val)));
        };
        add('id', v.id);
        add('hash', v.hash);
        add('hoa', v.hoa);
        add('callback', v.callback || 'ajax');
        add('r', v.r);
        add('bhbc', v.bhbc);
        if (v.limit != null) add('limit', v.limit);
        if (v.home != null) add('home', v.home);
        if (v.match && typeof v.match === 'object') {
            Object.keys(v.match).forEach(function(k) {
                add('match[' + k + ']', v.match[k]);
            });
        }
        return parts.join('&');
    }

    function postZhanjiPanelHtml(panel, side) {
        if (!panel) return false;
        const auth = getFenxiFixtureAuthFields();
        if (!auth.id || !window.jQuery || typeof window.jQuery.ajax !== 'function') return false;
        const root = document.getElementById(panel.teamIds[side]);
        if (!root) return false;
        if (root.getAttribute('data-tm500-zj-busy') === '1') return true;
        const v = buildZhanjiPostPayload(panel, side);
        if (!v.id) return false;
        root.setAttribute('data-tm500-zj-busy', '1');
        const url = fenxiSiteOrigin() + resolveZhanjiPostPath(panel);
        window.jQuery.ajax({
            url: url,
            type: 'POST',
            data: encodeZhanjiPostBody(v),
            contentType: 'application/x-www-form-urlencoded; charset=UTF-8',
            dataType: 'html',
            success: function(data) {
                const cur = document.getElementById(panel.teamIds[side]);
                if (!cur) return;
                applyZhanjiPanelHtml(panel, side, data);
                window.setTimeout(function() {
                    ensureRecordUnbeatenRates();
                    ensureZhanjiSameLeagueButtons();
                }, 0);
            },
            complete: function() {
                const cur = document.getElementById(panel.teamIds[side]);
                if (cur) cur.removeAttribute('data-tm500-zj-busy');
            }
        });
        return true;
    }

    /**
     * fenxi1.js 在文件顶层把 id/hash 读进全局 var。改版页当时常是空的，
     * 之后 getZhanji 一直带着空 id 请求，表格看起来「点了没变」。
     */
    function patchFenxiZhanjiAuthGlobals() {
        const auth = getFenxiFixtureAuthFields();
        if (auth.id) {
            try { window.id = auth.id; } catch (e1) {}
        }
        if (auth.hash) {
            try { window.hash = auth.hash; } catch (e2) {}
        }
        return auth;
    }

    let zhanjiPostQueue = [];
    let zhanjiPostBusy = false;
    let zhanjiPostKickTimer = null;

    function isZhanjiEdgeBlocked() {
        return document.documentElement.dataset.tm500Zj567 === '1';
    }

    function markZhanjiEdgeBlocked() {
        document.documentElement.dataset.tm500Zj567 = '1';
        zhanjiPostQueue = [];
        zhanjiPostBusy = false;
        if (zhanjiPostKickTimer) {
            window.clearTimeout(zhanjiPostKickTimer);
            zhanjiPostKickTimer = null;
        }
    }

    function clearZhanjiEdgeBlocked() {
        document.documentElement.dataset.tm500Zj567 = '';
        zhanjiPostBusy = false;
    }

    function onZhanjiAjaxComplete() {
        if (zhanjiPostKickTimer) window.clearTimeout(zhanjiPostKickTimer);
        zhanjiPostKickTimer = window.setTimeout(function() {
            zhanjiPostKickTimer = null;
            zhanjiPostBusy = false;
            drainZhanjiPostQueue();
        }, 480);
    }

    function drainZhanjiPostQueue() {
        if (shouldSkipZhanjiPost()) {
            zhanjiPostQueue = [];
            zhanjiPostBusy = false;
            return;
        }
        if (zhanjiPostBusy) return;
        const job = zhanjiPostQueue.shift();
        if (!job) return;
        zhanjiPostBusy = true;
        const fired = callZhanjiGetFn(job.panel, job.side, job.li, job.emId);
        if (!fired) {
            zhanjiPostBusy = false;
            window.setTimeout(drainZhanjiPostQueue, 0);
        }
    }

    function shouldSkipZhanjiPost() {
        return isZhanjiEdgeBlocked() || isJiaozhanAjaxBlocked();
    }

    function enqueueZhanjiRefresh(panel, side, li, emId) {
        if (!panel || shouldSkipZhanjiPost()) return false;
        zhanjiPostQueue.push({
            panel: panel,
            side: side,
            li: li || null,
            emId: emId || null
        });
        drainZhanjiPostQueue();
        return true;
    }

    function withZhanjiSilentCheckboxes(fn) {
        document.documentElement.dataset.tm500ZjSilentCb = '1';
        try {
            fn();
        } finally {
            window.setTimeout(function() {
                document.documentElement.dataset.tm500ZjSilentCb = '';
            }, 0);
        }
    }

    /**
     * 只补 fenxi1 路径和 id/hash。match[] 完全交给站点 getZhanji。
     * 战绩 POST 串行；567（EdgeOne 拦截）立刻停队，避免连打。
     */
    function installZhanjiJqueryPostCompat() {
        if (document.documentElement.dataset.tm500ZjPostFix === '1') return;
        if (!window.jQuery || typeof window.jQuery.ajax !== 'function') return;
        document.documentElement.dataset.tm500ZjPostFix = '1';
        const $ = window.jQuery;
        const savedAjax = $.ajax;
        $.ajax = function(s) {
            if (!s || typeof s !== 'object') return savedAjax.apply(this, arguments);
            const u = String(s.url || '');
            if (!/shuju_zhanji/.test(u)) return savedAjax.apply(this, arguments);
            if (shouldSkipZhanjiPost()) {
                onZhanjiAjaxComplete();
                if (typeof s.error === 'function') {
                    window.setTimeout(function() {
                        s.error({ status: 567 }, 'error', '567');
                    }, 0);
                }
                return;
            }
            if (/\/fenxi\/inc\//.test(u)) {
                s.url = u.replace(/\/fenxi\/inc\//, '/fenxi1/inc/');
            }
            if (s.data && typeof s.data === 'object') {
                const auth = patchFenxiZhanjiAuthGlobals();
                if (auth.id) s.data.id = auth.id;
                if (auth.hash) s.data.hash = auth.hash;
            }
            const prevErr = s.error;
            const prevComplete = s.complete;
            s.error = function(xhr, st, err) {
                if (xhr && xhr.status === 567) markZhanjiEdgeBlocked();
                if (typeof prevErr === 'function') prevErr.apply(this, arguments);
            };
            s.complete = function() {
                if (typeof prevComplete === 'function') prevComplete.apply(this, arguments);
                onZhanjiAjaxComplete();
            };
            return savedAjax.call(this, s);
        };
    }

    function wrapZhanjiGetFunctions() {
        ['getZhanji', 'getZhanji1', 'getZhanji2'].forEach(function(name) {
            const fn = window[name];
            if (typeof fn !== 'function' || fn.tm500AuthWrap) return;
            const wrapped = function() {
                patchFenxiZhanjiAuthGlobals();
                installZhanjiJqueryPostCompat();
                return fn.apply(this, arguments);
            };
            wrapped.tm500AuthWrap = true;
            try { window[name] = wrapped; } catch (e) {}
        });
    }

    function findZhanjiNativeLimitLi(panel, side, limitVal) {
        if (!panel || panel.zjMid === '2') return null;
        const emId = panel.zjMid === '0' ? ('limit_zj_' + side) : ('limit_zj1_' + side);
        const em = document.getElementById(emId);
        if (!em) return null;
        const box = em.closest('.selt_box');
        const li = box && box.querySelector('li[val="' + String(limitVal) + '"]');
        return li ? { li: li, emId: emId } : null;
    }

    function callZhanjiGetFn(panel, side, li, emId) {
        patchFenxiZhanjiAuthGlobals();
        installZhanjiJqueryPostCompat();
        wrapZhanjiGetFunctions();
        if (li && emId && window.jQuery) {
            const $li = window.jQuery(li);
            window.jQuery('#' + emId).attr('val', $li.attr('val')).text($li.text());
        }
        const fn = panel && window[panel.getFn];
        if (typeof fn === 'function') {
            try {
                if (li && emId) fn(side, li, emId);
                else fn(side);
                return true;
            } catch (e1) {
                try {
                    fn(side);
                    return true;
                } catch (e2) {}
            }
        }
        return postZhanjiPanelHtml(panel, side);
    }

    function setZhanjiLeagueCheckbox(cb, on) {
        if (!cb) return;
        cb.checked = !!on;
        if (window.jQuery) {
            const $cb = window.jQuery(cb);
            if (on) $cb.attr('checked', true);
            else $cb.removeAttr('checked');
        } else if (on) {
            cb.setAttribute('checked', 'checked');
        } else {
            cb.removeAttribute('checked');
        }
    }

    function ensureZhanjiRecentFormLimitAtLeastTen(panel, side) {
        if (!panel || (panel.zjMid !== '0' && panel.zjMid !== '1')) return;
        const emId = panel.zjMid === '0' ? ('limit_zj_' + side) : ('limit_zj1_' + side);
        const em = document.getElementById(emId);
        if (!em) return;
        let v = parseInt(em.getAttribute('val'), 10);
        if (!v || v < 1) v = 10;
        if (v >= 10) return;
        em.setAttribute('val', '10');
        if (window.jQuery) window.jQuery(em).attr('val', '10');
        const raw = (em.textContent || '').trim();
        em.textContent = /\d/.test(raw) ? raw.replace(/\d+/, '10') : '10场';
    }

    function syncZhanjiSameLeagueCheckboxesOnly() {
        const lid = getZhanjiFixtureLeagueId();
        if (!lid || document.documentElement.dataset.tm500ZjSlFilter !== '1') return;
        withZhanjiSilentCheckboxes(function() {
            ZHANJI_SAME_LEAGUE_PANELS.forEach(function(panel) {
                [0, 1].forEach(function(side) {
                    const root = document.getElementById(panel.teamIds[side]);
                    if (!root) return;
                    const boxes = findZhanjiLeagueCheckboxes(root, panel, side);
                    if (!boxes.length) return;
                    Array.prototype.forEach.call(boxes, function(cb) {
                        setZhanjiLeagueCheckbox(cb, String(cb.value) === String(lid));
                    });
                });
            });
        });
    }

    function restoreAllZhanjiLeagueCheckboxes() {
        withZhanjiSilentCheckboxes(function() {
            ZHANJI_SAME_LEAGUE_PANELS.forEach(function(panel) {
                [1, 0].forEach(function(side) {
                    const root = document.getElementById(panel.teamIds[side]);
                    if (!root) return;
                    root.removeAttribute('data-tm500-zj-sl-fetch');
                    const boxes = findZhanjiLeagueCheckboxes(root, panel, side);
                    if (!boxes.length) return;
                    Array.prototype.forEach.call(boxes, function(cb) {
                        setZhanjiLeagueCheckbox(cb, true);
                    });
                    if (!shouldSkipZhanjiPost()) enqueueZhanjiRefresh(panel, side);
                });
            });
        });
        applyZhanjiSameLeagueRowFilters();
    }

    function applyZhanjiSameLeagueSide(panel, side, lid) {
        const root = document.getElementById(panel.teamIds[side]);
        if (!root) return false;
        const boxes = findZhanjiLeagueCheckboxes(root, panel, side);
        if (!boxes.length) return false;
        let hit = false;
        Array.prototype.forEach.call(boxes, function(cb) {
            if (String(cb.value) === String(lid)) hit = true;
        });
        if (!hit) return false;
        withZhanjiSilentCheckboxes(function() {
            ensureZhanjiRecentFormLimitAtLeastTen(panel, side);
            Array.prototype.forEach.call(boxes, function(cb) {
                setZhanjiLeagueCheckbox(cb, String(cb.value) === String(lid));
            });
        });
        if (!shouldSkipZhanjiPost()) enqueueZhanjiRefresh(panel, side);
        return true;
    }

    function applyZhanjiSameLeagueOnly() {
        const lid = getZhanjiFixtureLeagueId();
        if (!lid) return false;
        patchFenxiZhanjiAuthGlobals();
        wrapZhanjiGetFunctions();
        installZhanjiJqueryPostCompat();
        let called = false;
        let p;
        let s;
        for (p = 0; p < ZHANJI_SAME_LEAGUE_PANELS.length; p++) {
            for (s = 1; s >= 0; s--) {
                if (applyZhanjiSameLeagueSide(ZHANJI_SAME_LEAGUE_PANELS[p], s, lid)) called = true;
            }
        }
        applyZhanjiSameLeagueRowFilters();
        return called;
    }

    function onZhanjiLeagueCheckboxUserChange(cb) {
        if (!isZhanjiLeagueCheckboxInput(cb)) return;
        if (document.documentElement.dataset.tm500ZjSilentCb === '1') return;
        setZhanjiLeagueCheckbox(cb, cb.checked);
        applyZhanjiSameLeagueRowFilters();
        const root = cb.closest('[id^="team_zhanji"]');
        const panel = root ? findZhanjiPanelByTeamRootId(root.id) : null;
        const side = root ? parseZhanjiSideFromTeamRootId(root.id) : 0;
        if (panel && !shouldSkipZhanjiPost()) enqueueZhanjiRefresh(panel, side);
    }

    function initZhanjiLeagueCheckboxDelegation() {
        if (document.documentElement.dataset.tm500ZjCbDeleg) return;
        document.documentElement.dataset.tm500ZjCbDeleg = '1';
        document.addEventListener('click', function(e) {
            const t = e.target;
            if (!t || t.tagName !== 'INPUT' || t.type !== 'checkbox' || !isZhanjiLeagueCheckboxInput(t)) return;
            e.stopImmediatePropagation();
        }, true);
        document.addEventListener('change', function(e) {
            const t = e.target;
            if (!t || t.tagName !== 'INPUT' || t.type !== 'checkbox' || !isZhanjiLeagueCheckboxInput(t)) return;
            e.stopImmediatePropagation();
            onZhanjiLeagueCheckboxUserChange(t);
        }, true);
    }

    function findZhanjiLimitEmInSeltBox(box) {
        if (!box) return null;
        return box.querySelector('em[id^="limit_zj_"], em[id^="limit_zj1_"]');
    }

    function triggerZhanjiLimitFromSeltLi(li) {
        if (!li) return false;
        const box = li.closest('.selt_box');
        if (!box) return false;
        const em = findZhanjiLimitEmInSeltBox(box);
        if (!em || !em.id) return false;
        const teamRoot = box.closest('[id^="team_zhanji"]');
        if (!teamRoot || !teamRoot.id) return false;
        const panel = findZhanjiPanelByTeamRootId(teamRoot.id);
        if (!panel || panel.zjMid === '2') return false;
        const side = parseZhanjiSideFromTeamRootId(teamRoot.id);
        const ok = enqueueZhanjiRefresh(panel, side, li, em.id);
        box.classList.remove('tm500-selt-open');
        return ok;
    }

    function closeAllZhanjiSeltDropdowns(exceptBox) {
        document.querySelectorAll('.selt_box.tm500-selt-open').forEach(function(box) {
            if (exceptBox && box === exceptBox) return;
            box.classList.remove('tm500-selt-open');
        });
    }

    function injectZhanjiRecordSeltDropdownStyle() {
        const id = 'tm500-zj-selt-drop-style';
        if (document.getElementById(id)) return;
        const s = document.createElement('style');
        s.id = id;
        s.textContent =
            '.odds-analysis-v2 [id^="team_zhanji"] .selt_box.tm500-selt-open .selt_list,' +
            '.odds-analysis-v2 [id^="team_zhanji1"] .selt_box.tm500-selt-open .selt_list{' +
            'display:block!important;z-index:30;' +
            '}';
        (document.head || document.documentElement).appendChild(s);
    }

    function initZhanjiRecordSeltDropdowns() {
        if (document.documentElement.dataset.tm500ZjSeltDrop) return;
        document.documentElement.dataset.tm500ZjSeltDrop = '1';
        injectZhanjiRecordSeltDropdownStyle();
        document.addEventListener('click', function(e) {
            if (!isShujuFenxiPage()) return;
            const t = e.target;
            if (!t || !t.closest) return;
            const li = t.closest('ul.selt_list li');
            if (li && findZhanjiLimitEmInSeltBox(li.closest('.selt_box'))) {
                e.preventDefault();
                e.stopPropagation();
                triggerZhanjiLimitFromSeltLi(li);
                return;
            }
            const seltRaw = t.closest('.selt_raw, .selt_t');
            if (seltRaw) {
                const box = seltRaw.closest('.selt_box');
                const em = findZhanjiLimitEmInSeltBox(box);
                if (!em || !box || !box.closest('[id^="team_zhanji"]')) return;
                if (box.closest('#team_zhanji2_0, #team_zhanji2_1')) return;
                e.preventDefault();
                e.stopPropagation();
                const open = box.classList.contains('tm500-selt-open');
                closeAllZhanjiSeltDropdowns();
                if (!open) box.classList.add('tm500-selt-open');
                return;
            }
            if (!t.closest('.selt_box')) closeAllZhanjiSeltDropdowns();
        }, true);
    }

    function ensureZhanjiTableRefreshHooks() {
        patchFenxiZhanjiAuthGlobals();
        installZhanjiJqueryPostCompat();
        wrapZhanjiGetFunctions();
        initZhanjiLeagueCheckboxDelegation();
        initZhanjiRecordSeltDropdowns();
    }

    function syncZhanjiSameLeagueButtonsActive() {
        const on = document.documentElement.dataset.tm500ZjSlFilter === '1';
        document.querySelectorAll('.tm500-zj-same-league').forEach(function(btn) {
            if (on) {
                btn.classList.add('tm500-zj-sl-on');
                btn.setAttribute('aria-pressed', 'true');
            } else {
                btn.classList.remove('tm500-zj-sl-on');
                btn.setAttribute('aria-pressed', 'false');
            }
        });
    }

    function toggleZhanjiSameLeagueFilter() {
        const on = document.documentElement.dataset.tm500ZjSlFilter === '1';
        if (on) {
            document.documentElement.dataset.tm500ZjSlFilter = '';
            document.documentElement.dataset.tm500ZjSlDisplay = '';
            restoreAllZhanjiLeagueCheckboxes();
        } else {
            if (!getZhanjiFixtureLeagueId() && !getZhanjiFixtureLeagueName()) {
                syncZhanjiSameLeagueButtonsActive();
                return;
            }
            document.documentElement.dataset.tm500ZjSlFilter = '1';
            if (!applyZhanjiSameLeagueOnly()) applyZhanjiSameLeagueRowFilters();
        }
        syncZhanjiSameLeagueButtonsActive();
    }

    function createZhanjiSameLeagueButtonWrap() {
        const wrap = document.createElement('span');
        wrap.className = 'tm500-zj-same-league-wrap';
        wrap.setAttribute('data-tm500-zj-sl', '1');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tm500-zj-same-league';
        btn.textContent = '同联赛';
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            toggleZhanjiSameLeagueFilter();
        });
        wrap.appendChild(btn);
        return wrap;
    }

    function isZhanjiYapanModeOn() {
        return document.documentElement.dataset.tm500ZjYp === '1';
    }

    function isZhanjiYapanTargetTeamId(id) {
        return id === 'team_zhanji_0' || id === 'team_zhanji_1' ||
            id === 'team_zhanji2_0' || id === 'team_zhanji2_1';
    }

    function syncZhanjiYapanModeButtons() {
        const on = isZhanjiYapanModeOn();
        document.querySelectorAll('.tm500-zj-yp-mode').forEach(function(btn) {
            if (on) {
                btn.classList.add('tm500-zj-yp-on');
                btn.setAttribute('aria-pressed', 'true');
            } else {
                btn.classList.remove('tm500-zj-yp-on');
                btn.setAttribute('aria-pressed', 'false');
            }
        });
    }

    function toggleZhanjiYapanMode() {
        if (isZhanjiYapanModeOn()) {
            document.documentElement.dataset.tm500ZjYp = '';
            stripAllZhanjiYapanColumns();
        } else {
            document.documentElement.dataset.tm500ZjYp = '1';
            ensureZhanjiYapanColumns();
        }
        syncZhanjiYapanModeButtons();
        hideAllZhanjiNativePanluDaxiaoColumns();
        ensureZhanjiWinSideBorders();
    }

    function createZhanjiYapanModeButtonWrap() {
        const wrap = document.createElement('span');
        wrap.className = 'tm500-zj-yp-mode-wrap';
        wrap.setAttribute('data-tm500-zj-yp-btn', '1');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tm500-zj-yp-mode';
        btn.textContent = '亚盘';
        btn.setAttribute('title', '近期战绩/主客场表亚盘列（默认关闭，不影响交战史）');
        btn.setAttribute('aria-pressed', 'false');
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            toggleZhanjiYapanMode();
        });
        wrap.appendChild(btn);
        return wrap;
    }

    function ensureZhanjiYapanModeButton(cluster) {
        if (!cluster || cluster.querySelector('.tm500-zj-yp-mode-wrap[data-tm500-zj-yp-btn="1"]')) return;
        const ypWrap = createZhanjiYapanModeButtonWrap();
        const sl = cluster.querySelector('.tm500-zj-same-league-wrap');
        if (sl) cluster.insertBefore(ypWrap, sl);
        else cluster.appendChild(ypWrap);
    }

    function findZhanjiPubTable(teamRoot) {
        return teamRoot.querySelector('.M_content table.pub_table') || teamRoot.querySelector('table.pub_table');
    }

    function getZhanjiTableSaiguoColumnIndex(table) {
        const trs = table.querySelectorAll('tr');
        let header = null;
        let i;
        for (i = 0; i < trs.length; i++) {
            if (trs[i].querySelector('th')) {
                header = trs[i];
                break;
            }
        }
        if (!header) return 5;
        const ths = header.querySelectorAll('th');
        for (i = 0; i < ths.length; i++) {
            if ((ths[i].textContent || '').indexOf('赛果') !== -1) return i;
        }
        return 5;
    }

    function collectZhanjiSaiguoSeries(teamRoot) {
        const table = findZhanjiPubTable(teamRoot);
        if (!table) return [];
        const idx = getZhanjiTableSaiguoColumnIndex(table);
        const rows = Array.from(table.querySelectorAll('tr')).filter(function(tr) {
            return tr.querySelector('td') && !tr.querySelector('th');
        });
        const raw = [];
        rows.forEach(function(tr) {
            if (tr.classList.contains('bmatch')) return;
            if (tr.classList.contains('tm500-zj-sl-hide')) return;
            if (!isJiaozhanDataRowVisible(tr)) return;
            const tds = tr.querySelectorAll('td');
            if (tds.length <= idx) return;
            const sg = (tds[idx].textContent || '').replace(/\s/g, '');
            if (sg === '-' || sg === '') return;
            if (sg !== '胜' && sg !== '平' && sg !== '负') return;
            raw.push(sg);
        });
        return raw.slice().reverse();
    }

    const ZJ2_COLLAPSE_DEFAULT = 6;
    const ZJ2_COLLAPSE_EXPANDED = 10;

    function getZhanji2DataRows(table) {
        return Array.from(table.querySelectorAll('tr')).filter(function(tr) {
            if (!tr.querySelector('td') || tr.querySelector('th')) return false;
            if (tr.classList.contains('bmatch')) return false;
            if (tr.querySelector('.record_msg')) return false;
            return true;
        });
    }

    /** 仅识别站点联赛筛选的 inline display:none（不含本脚本折叠 class） */
    function isZhanji2RowLeagueHidden(tr) {
        if (tr.classList.contains('tm500-zj-sl-hide')) return true;
        const st = tr.getAttribute('style') || '';
        return /display\s*:\s*none/i.test(st);
    }

    function applyZhanji2OverflowMarks(teamRoot) {
        if (!teamRoot) return;
        const table = findZhanjiPubTable(teamRoot);
        if (!table) return;
        const rows = getZhanji2DataRows(table);
        rows.forEach(function(tr) {
            tr.classList.remove('tm500-zj2-overflow', 'tm500-zj2-overflow-max');
        });
        const candidates = rows.filter(function(tr) {
            return !isZhanji2RowLeagueHidden(tr);
        });
        candidates.forEach(function(tr, i) {
            if (i >= ZJ2_COLLAPSE_EXPANDED) {
                tr.classList.add('tm500-zj2-overflow-max');
            } else if (i >= ZJ2_COLLAPSE_DEFAULT) {
                tr.classList.add('tm500-zj2-overflow');
            }
        });
        return candidates.length;
    }

    function syncZhanji2LimitButtons(teamRoot, candidateCount) {
        if (!teamRoot) return;
        const n = typeof candidateCount === 'number'
            ? candidateCount
            : applyZhanji2OverflowMarks(teamRoot);
        const expanded = teamRoot.getAttribute('data-tm500-zj2-exp') === '1';
        const canExpand = n > ZJ2_COLLAPSE_DEFAULT;
        const curLim = expanded ? ZJ2_COLLAPSE_EXPANDED : ZJ2_COLLAPSE_DEFAULT;
        const nextLim = expanded ? ZJ2_COLLAPSE_DEFAULT : ZJ2_COLLAPSE_EXPANDED;
        teamRoot.querySelectorAll('.tm500-zj-sl-right .tm500-zj2-limit-wrap button.tm500-zj2-limit').forEach(function(btn) {
            btn.style.display = '';
            btn.textContent = curLim + '场';
            btn.setAttribute('data-zj2-limit', String(curLim));
            if (expanded) {
                btn.classList.add('tm500-zj2-lim-on');
                btn.setAttribute('aria-pressed', 'true');
            } else {
                btn.classList.remove('tm500-zj2-lim-on');
                btn.setAttribute('aria-pressed', 'false');
            }
            // 当前 6 场且不足可展开时禁用切换
            if (!expanded && !canExpand) {
                btn.disabled = true;
                btn.classList.add('tm500-zj2-lim-disabled');
                btn.setAttribute('title', '可见场次不足' + ZJ2_COLLAPSE_EXPANDED + '场');
            } else {
                btn.disabled = false;
                btn.classList.remove('tm500-zj2-lim-disabled');
                btn.setAttribute('title',
                    '切换为近' + nextLim + '场（主客两侧同步）');
            }
        });
    }

    function toggleZhanji2Limit(teamRoot) {
        const roots = ['team_zhanji2_0', 'team_zhanji2_1'].map(function(tid) {
            return document.getElementById(tid);
        }).filter(Boolean);
        if (!roots.length) return;
        const cur = teamRoot && roots.indexOf(teamRoot) >= 0 ? teamRoot : roots[0];
        const expanded = cur.getAttribute('data-tm500-zj2-exp') === '1';
        const nextOn = !expanded;
        if (nextOn) {
            const n = applyZhanji2OverflowMarks(cur);
            if (n <= ZJ2_COLLAPSE_DEFAULT) return;
        }
        roots.forEach(function(root) {
            if (nextOn) root.setAttribute('data-tm500-zj2-exp', '1');
            else root.removeAttribute('data-tm500-zj2-exp');
            syncZhanji2LimitButtons(root);
        });
        ensureZhanjiSameLeagueButtons();
    }

    function bindZhanji2LimitClick(btn) {
        if (!btn || btn.dataset.tm500Zj2LimBound === '1') return;
        btn.dataset.tm500Zj2LimBound = '1';
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            if (btn.disabled) return;
            const root = btn.closest('[id^="team_zhanji2_"]');
            toggleZhanji2Limit(root);
        });
    }

    function createZhanji2LimitButtonWrap() {
        const wrap = document.createElement('span');
        wrap.className = 'tm500-zj2-limit-wrap';
        wrap.setAttribute('data-tm500-zj2-lim-btn', '1');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tm500-zj2-limit';
        btn.textContent = ZJ2_COLLAPSE_DEFAULT + '场';
        btn.setAttribute('data-zj2-limit', String(ZJ2_COLLAPSE_DEFAULT));
        btn.setAttribute('aria-pressed', 'false');
        btn.setAttribute('title',
            '切换为近' + ZJ2_COLLAPSE_EXPANDED + '场（主客两侧同步）');
        bindZhanji2LimitClick(btn);
        wrap.appendChild(btn);
        return wrap;
    }

    function removeZhanji2ExpandFooters(teamRoot) {
        if (!teamRoot) return;
        teamRoot.querySelectorAll('.tm500-zj2-expand-foot, .tm500-zj2-expand-wrap').forEach(function(el) {
            el.remove();
        });
    }

    /** 主客场块：识别原生「主场/客场」下拉（.selt_box + 两项） */
    function findZhanji2VenueSeltBox(teamRoot) {
        if (!teamRoot) return null;
        const selt = teamRoot.querySelector('form .M_content_t .selt');
        if (!selt) return null;
        const boxes = selt.querySelectorAll('.selt_box');
        let i;
        for (i = 0; i < boxes.length; i++) {
            const box = boxes[i];
            const lis = box.querySelectorAll('ul.selt_list li');
            if (!lis.length) continue;
            let hasHome = false;
            let hasAway = false;
            let j;
            for (j = 0; j < lis.length; j++) {
                const t = (lis[j].textContent || '').replace(/\s+/g, '');
                if (t === '主场') hasHome = true;
                if (t === '客场') hasAway = true;
            }
            if (hasHome && hasAway) return box;
            const em = box.querySelector('em');
            const et = em ? (em.textContent || '').replace(/\s+/g, '') : '';
            if ((et === '主场' || et === '客场') && lis.length >= 2) return box;
        }
        return null;
    }

    function getZhanji2VenueOptions(seltBox) {
        if (!seltBox) return [];
        const lis = seltBox.querySelectorAll('ul.selt_list li');
        const opts = [];
        Array.from(lis).forEach(function(li) {
            const label = (li.textContent || '').replace(/\s+/g, '');
            if (label !== '主场' && label !== '客场') return;
            let val = li.getAttribute('val');
            if (val == null || val === '') {
                if (window.jQuery) val = window.jQuery(li).attr('val');
            }
            if (val == null || val === '') val = label === '主场' ? '1' : '0';
            opts.push({ val: String(val), label: label, li: li });
        });
        return opts;
    }

    function getZhanji2VenueCurrentVal(seltBox) {
        if (!seltBox) return '';
        const em = seltBox.querySelector('em');
        if (!em) return '';
        let v = em.getAttribute('val');
        if (v == null || v === '') {
            if (window.jQuery) v = window.jQuery(em).attr('val');
        }
        if (v != null && v !== '') return String(v);
        const t = (em.textContent || '').replace(/\s+/g, '');
        if (t === '主场' || t === '客场') {
            const opts = getZhanji2VenueOptions(seltBox);
            let i;
            for (i = 0; i < opts.length; i++) {
                if (opts[i].label === t) return opts[i].val;
            }
        }
        return '';
    }

    function syncZhanji2VenueButtons(teamRoot) {
        if (!teamRoot) return;
        const box = findZhanji2VenueSeltBox(teamRoot);
        const cur = getZhanji2VenueCurrentVal(box);
        teamRoot.querySelectorAll('.tm500-zj2-ha-wrap button.tm500-zj2-ha').forEach(function(btn) {
            const on = String(btn.getAttribute('data-zj2-ha')) === String(cur);
            if (on) {
                btn.classList.add('tm500-zj2-ha-on');
                btn.setAttribute('aria-pressed', 'true');
            } else {
                btn.classList.remove('tm500-zj2-ha-on');
                btn.setAttribute('aria-pressed', 'false');
            }
        });
    }

    function triggerZhanji2VenueFilter(teamRoot, val) {
        const box = findZhanji2VenueSeltBox(teamRoot);
        if (!box) return;
        const opts = getZhanji2VenueOptions(box);
        let hit = null;
        let i;
        for (i = 0; i < opts.length; i++) {
            if (String(opts[i].val) === String(val)) {
                hit = opts[i];
                break;
            }
        }
        if (!hit || !hit.li) return;
        const em = box.querySelector('em');
        const emId = em && em.id ? em.id : '';
        const sideM = teamRoot.id.match(/_(\d+)$/);
        const side = sideM ? parseInt(sideM[1], 10) : 0;

        // 1) 站点常见：getZhanji2(li, 'home_zj2_x')（仅当第二参为 id 时）
        if (typeof window.getZhanji2 === 'function' && emId && /home/i.test(emId)) {
            try {
                window.getZhanji2(hit.li, emId);
                syncZhanji2VenueButtons(teamRoot);
                return;
            } catch (err) { /* fall through */ }
        }
        // 2) 点原生 li，走站点 live/delegate（下拉虽隐藏仍可触发）
        if (window.jQuery) {
            window.jQuery(hit.li).trigger('click');
            syncZhanji2VenueButtons(teamRoot);
            return;
        }
        if (typeof hit.li.click === 'function') {
            hit.li.click();
            syncZhanji2VenueButtons(teamRoot);
            return;
        }
        // 3) 兜底：改 em 后按侧刷新
        if (em) {
            em.setAttribute('val', String(hit.val));
            em.textContent = hit.label;
        }
        if (typeof window.getZhanji2 === 'function') {
            window.getZhanji2(side);
        }
        syncZhanji2VenueButtons(teamRoot);
    }

    function bindZhanji2VenueClick(btn) {
        if (!btn || btn.dataset.tm500Zj2HaBound === '1') return;
        btn.dataset.tm500Zj2HaBound = '1';
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const root = btn.closest('[id^="team_zhanji2_"]');
            if (!root) return;
            const val = btn.getAttribute('data-zj2-ha');
            if (val == null) return;
            // 已选中再点不重复请求
            if (btn.classList.contains('tm500-zj2-ha-on')) return;
            triggerZhanji2VenueFilter(root, val);
        });
    }

    function createZhanji2VenueButtonWrap(seltBox) {
        const wrap = document.createElement('span');
        wrap.className = 'tm500-zj2-ha-wrap';
        wrap.setAttribute('data-tm500-zj2-ha-btn', '1');
        wrap.setAttribute('role', 'group');
        wrap.setAttribute('aria-label', '主场客场切换');
        const opts = getZhanji2VenueOptions(seltBox);
        const cur = getZhanji2VenueCurrentVal(seltBox);
        // 固定顺序：主场、客场
        const ordered = opts.slice().sort(function(a, b) {
            if (a.label === b.label) return 0;
            if (a.label === '主场') return -1;
            if (b.label === '主场') return 1;
            return 0;
        });
        ordered.forEach(function(opt) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'tm500-zj2-ha';
            btn.textContent = opt.label;
            btn.setAttribute('data-zj2-ha', opt.val);
            btn.setAttribute('title', '切换为' + opt.label);
            if (String(opt.val) === String(cur)) {
                btn.classList.add('tm500-zj2-ha-on');
                btn.setAttribute('aria-pressed', 'true');
            } else {
                btn.setAttribute('aria-pressed', 'false');
            }
            bindZhanji2VenueClick(btn);
            wrap.appendChild(btn);
        });
        return wrap;
    }

    function ensureZhanji2VenueButtons(teamRoot) {
        if (!teamRoot || !/^team_zhanji2_/.test(teamRoot.id)) return;
        const selt = teamRoot.querySelector('form .M_content_t .selt');
        if (!selt) return;
        const box = findZhanji2VenueSeltBox(teamRoot);
        if (!box) return;
        box.classList.add('tm500-zj2-ha-native-hide');
        let wrap = teamRoot.querySelector('.tm500-zj2-ha-wrap[data-tm500-zj2-ha-btn="1"]');
        if (!wrap) {
            wrap = createZhanji2VenueButtonWrap(box);
            if (box.parentNode) box.parentNode.insertBefore(wrap, box.nextSibling);
            else selt.insertBefore(wrap, selt.firstChild);
        } else {
            // 选项 val 可能随刷新变化：按当前原生下拉重建若缺按钮
            const opts = getZhanji2VenueOptions(box);
            const btns = wrap.querySelectorAll('button.tm500-zj2-ha');
            if (!btns.length && opts.length) {
                wrap.remove();
                wrap = createZhanji2VenueButtonWrap(box);
                if (box.parentNode) box.parentNode.insertBefore(wrap, box.nextSibling);
                else selt.insertBefore(wrap, selt.firstChild);
            }
        }
        syncZhanji2VenueButtons(teamRoot);
    }

    function ensureZhanji2Collapse(teamRoot) {
        if (!teamRoot || !/^team_zhanji2_/.test(teamRoot.id)) return;
        removeZhanji2ExpandFooters(teamRoot);
        const selt = teamRoot.querySelector('form .M_content_t .selt');
        if (!selt) return;
        ensureZhanji2VenueButtons(teamRoot);
        const cluster = ensureZhanjiSameLeagueClusterInSelt(selt);
        if (isShujuV2Layout() && cluster) {
            const ha = teamRoot.querySelector('.tm500-zj2-ha-wrap[data-tm500-zj2-ha-btn="1"]');
            if (ha && cluster.firstElementChild !== ha) cluster.insertBefore(ha, cluster.firstChild);
        }
        // 隐藏主客场原生场次下拉（若有），改用按钮组
        selt.querySelectorAll('.selt_box').forEach(function(box) {
            if (box.classList.contains('tm500-zj2-ha-native-hide')) return;
            if (box.querySelector('#limit_zj2_0, #limit_zj2_1, [id^="limit_zj2_"]')) {
                box.style.display = 'none';
            }
        });
        let limWrap = cluster.querySelector('[data-tm500-zj2-lim-btn="1"]');
        // 旧版双按钮组升级为单按钮切换
        if (limWrap && limWrap.querySelectorAll('button.tm500-zj2-limit').length !== 1) {
            limWrap.remove();
            limWrap = null;
        }
        if (!limWrap) {
            cluster.appendChild(createZhanji2LimitButtonWrap());
        }
        const n = applyZhanji2OverflowMarks(teamRoot);
        syncZhanji2LimitButtons(teamRoot, n);
    }

    function ensureZhanji2CollapseAll() {
        ['team_zhanji2_0', 'team_zhanji2_1'].forEach(function(tid) {
            ensureZhanji2Collapse(document.getElementById(tid));
        });
    }

    const ZJ_WIN_BORDER_STYLE_ID = 'tm500-zj-win-border-style-200';

    function injectZhanjiWinBorderStyle() {
        if (document.getElementById(ZJ_WIN_BORDER_STYLE_ID)) return;
        const s = document.createElement('style');
        s.id = ZJ_WIN_BORDER_STYLE_ID;
        s.textContent =
            '.M_box.record table.pub_table td.dz.tm500-zj-win-home{' +
            'box-shadow:inset 3px 0 0 0 #f5a0a0;' +
            '}' +
            '.M_box.record table.pub_table td.dz.tm500-zj-win-away{' +
            'box-shadow:inset -3px 0 0 0 #f5a0a0;' +
            '}';
        document.head.appendChild(s);
    }

    /** 目标队取胜：主场 → 对阵格左边框浅红；客场 → 右边框浅红（覆盖主队主场/近期战绩等） */
    function markZhanjiWinSideBorders(teamRoot) {
        if (!teamRoot) return;
        const table = findZhanjiPubTable(teamRoot);
        if (!table) return;
        injectZhanjiWinBorderStyle();
        const sgIdx = getZhanjiTableSaiguoColumnIndex(table);
        const rows = Array.from(table.querySelectorAll('tr')).filter(function(tr) {
            return tr.querySelector('td') && !tr.querySelector('th');
        });
        rows.forEach(function(tr) {
            const dzTd = tr.querySelector('td.dz');
            if (!dzTd) return;
            dzTd.classList.remove('tm500-zj-win-home', 'tm500-zj-win-away');
            if (tr.classList.contains('bmatch')) return;
            const st = tr.getAttribute('style') || '';
            if (/display\s*:\s*none/i.test(st)) return;
            const tds = tr.querySelectorAll('td');
            if (tds.length <= sgIdx) return;
            const sg = (tds[sgIdx].textContent || '').replace(/\s/g, '');
            if (sg !== '胜') return;
            const left = dzTd.querySelector('.dz-l');
            const right = dzTd.querySelector('.dz-r');
            if (left && left.classList.contains('zhu')) {
                dzTd.classList.add('tm500-zj-win-home');
            } else if (right && right.classList.contains('zhu')) {
                dzTd.classList.add('tm500-zj-win-away');
            }
        });
    }

    function ensureZhanjiWinSideBorders() {
        ZHANJI_SAME_LEAGUE_PANELS.forEach(function(panel) {
            panel.teamIds.forEach(function(tid) {
                markZhanjiWinSideBorders(document.getElementById(tid));
            });
        });
    }

    function getZhanjiStripMaxSlots(teamRoot, panel) {
        if (panel.zjMid === '2') {
            const n = collectZhanjiSaiguoSeries(teamRoot).length;
            return Math.min(15, Math.max(n, 1));
        }
        const m = teamRoot.id.match(/_(\d+)$/);
        const side = m ? m[1] : '0';
        const emId = panel.zjMid === '0' ? 'limit_zj_' + side : 'limit_zj1_' + side;
        const em = document.getElementById(emId);
        let v = em ? parseInt(em.getAttribute('val'), 10) : 10;
        if (!v || v < 1) v = 10;
        return Math.min(Math.max(v, 1), 30);
    }

    function placeZhanjiSameLeagueCluster(root, selt, cluster) {
        if (!cluster) return;
        if (isShujuV2Layout() && root && root.closest('.odds_zj_tubiao')) {
            const mc = root.querySelector('.M_content');
            if (mc && (cluster.parentNode !== mc || mc.firstElementChild !== cluster)) {
                mc.insertBefore(cluster, mc.firstChild);
            }
            return;
        }
        if (selt && cluster.parentNode !== selt) selt.appendChild(cluster);
    }

    function ensureZhanjiSameLeagueClusterInSelt(selt) {
        const root = selt.closest('[id^="team_zhanji"]');
        let cluster = (root && root.querySelector('[data-tm500-zj-sl-cluster="1"]')) ||
            selt.querySelector('[data-tm500-zj-sl-cluster="1"]');
        if (cluster) {
            placeZhanjiSameLeagueCluster(root, selt, cluster);
            return cluster;
        }
        const legacyWrap = selt.querySelector('.tm500-zj-same-league-wrap[data-tm500-zj-sl="1"]');
        cluster = document.createElement('div');
        cluster.className = 'tm500-zj-sl-right';
        cluster.setAttribute('data-tm500-zj-sl-cluster', '1');
        const strip = document.createElement('div');
        strip.className = 'tm500-jz-saiguo-strip tm500-jz-zhanji-sg-strip';
        strip.setAttribute('role', 'img');
        strip.setAttribute('aria-label', '近期战绩赛果序，左旧右新');
        if (legacyWrap) {
            selt.insertBefore(cluster, legacyWrap);
            cluster.appendChild(strip);
            cluster.appendChild(legacyWrap);
        } else {
            cluster.appendChild(strip);
            cluster.appendChild(createZhanjiSameLeagueButtonWrap());
            selt.appendChild(cluster);
        }
        placeZhanjiSameLeagueCluster(root, selt, cluster);
        return cluster;
    }

    /** 主客场(team_zhanji2) 置顶；近期战绩标题+图表/数据模块移到其下 */
    function reorderZhanjiRecordSections() {
        if (!isShujuFenxiPage()) return;
        const zjChart = document.getElementById('team_zhanji_1');
        const zjHome = document.getElementById('team_zhanji2_1');
        if (!zjChart || !zjHome) return;
        const box = zjChart.closest('.M_box.record');
        if (!box || box.getAttribute('data-tm500-zj-reordered') === '1') return;
        const title = box.querySelector('.M_title');
        const chartWrap = zjChart.closest('.odds_zj_tubiao');
        const homeAwayWrap = zjHome.closest('.odds_zj_tubiao');
        if (!title || !chartWrap || !homeAwayWrap || chartWrap === homeAwayWrap) return;
        if (title.parentNode !== box || homeAwayWrap.parentNode !== box) return;
        box.insertBefore(homeAwayWrap, title);
        box.setAttribute('data-tm500-zj-reordered', '1');
    }

    function zhanjiRecentLooksFiltered() {
        const name = getZhanjiFixtureLeagueName();
        if (!name) return false;
        const root = document.getElementById('team_zhanji_1');
        if (!root) return false;
        const table = findZhanjiPubTable(root);
        if (!table) return false;
        let same = 0;
        let other = 0;
        Array.from(table.querySelectorAll('tr')).forEach(function(tr) {
            if (!tr.querySelector('td') || tr.querySelector('th')) return;
            const rowName = getJiaozhanRowLeagueName(tr);
            if (!rowName) return;
            if (zhanjiLeagueNameMatches(rowName, name)) same++;
            else other++;
        });
        return other === 0 && same >= 8;
    }

    /** 页面就绪后默认开启「同联赛」（勾本场联赛后走站点 getZhanji） */
    function ensureZhanjiSameLeagueDefaultOn() {
        if (document.documentElement.dataset.tm500ZjSlDefaultDone === '1') return;
        if (!getZhanjiFixtureLeagueId()) return;
        let ready = false;
        ZHANJI_SAME_LEAGUE_PANELS.forEach(function(panel) {
            [0, 1].forEach(function(side) {
                const root = document.getElementById(panel.teamIds[side]);
                if (!root) return;
                if (findZhanjiLeagueCheckboxes(root, panel, side).length) ready = true;
            });
        });
        if (!ready) return;
        document.documentElement.dataset.tm500ZjSlFilter = '1';
        if (!applyZhanjiSameLeagueOnly()) return;
        document.documentElement.dataset.tm500ZjSlDefaultDone = '1';
    }

    function readZhanjiResultCount(el) {
        if (!el) return 0;
        const m = String(el.textContent || '').replace(/\s/g, '').match(/(\d+)/);
        return m ? parseInt(m[1], 10) : 0;
    }

    function injectRecordUnbeatenRateStyle() {
        const id = 'tm500-unbeaten-rate-style-4';
        ['tm500-unbeaten-rate-style', 'tm500-unbeaten-rate-style-2', 'tm500-unbeaten-rate-style-3'].forEach(function(legacyId) {
            const legacy = document.getElementById(legacyId);
            if (legacy) legacy.remove();
        });
        if (document.getElementById(id)) return;
        const s = document.createElement('style');
        s.id = id;
        s.textContent =
            /* 旧版：胜率同一行右侧灰色不败率 */
            '.shuju-content .shuju-record-win-rate .tm500-unbeaten-rate{' +
            'display:inline-block;margin-left:10px;padding-left:10px;' +
            'border-left:1px solid #E5E5E5;' +
            'font-size:12px;font-weight:400;line-height:16px;' +
            'color:#8A8A8A;vertical-align:2px;' +
            '}' +
            '.shuju-content .shuju-record-win-rate .tm500-unbeaten-rate strong{' +
            'font-size:13px;font-weight:600;line-height:16px;color:#333;' +
            '}' +
            /* v2：复用胜率卡片 class，只改位置和颜色，保证一样大 */
            '.odds-analysis-v2 .shuju-content .bottom_info p.tm500-has-unbeaten,' +
            '.shuju-v2 .shuju-content .bottom_info p.tm500-has-unbeaten{' +
            'padding-right:136px!important;' +
            '}' +
            '.odds-analysis-v2 .shuju-content .shuju-record-win-rate.tm500-unbeaten-rate,' +
            '.shuju-v2 .shuju-content .shuju-record-win-rate.tm500-unbeaten-rate{' +
            'right:64px;' +
            'border-color:#D9D9D9;' +
            'color:#8A8A8A;' +
            'background:linear-gradient(to bottom,#f5f5f5 0,#f5f5f5 20px,#fff 20px,#fff 100%);' +
            '}' +
            '.odds-analysis-v2 .shuju-content .shuju-record-win-rate.tm500-unbeaten-rate strong,' +
            '.shuju-v2 .shuju-content .shuju-record-win-rate.tm500-unbeaten-rate strong{' +
            'border-top-color:#eee;' +
            'color:#333;' +
            '}';
        (document.head || document.documentElement).appendChild(s);
    }

    function isZhanjiWinRateV2Card(rate) {
        if (!rate) return false;
        if (isShujuV2Layout()) return true;
        try {
            return window.getComputedStyle(rate).position === 'absolute';
        } catch (e) {
            return false;
        }
    }

    function placeRecordUnbeatenRateNode(rate, node) {
        const scope = rate.closest('p') || rate.closest('.bottom_info') || rate.parentElement;
        if (!scope) return;
        if (isZhanjiWinRateV2Card(rate)) {
            node.className = 'shuju-record-win-rate tm500-unbeaten-rate';
            scope.classList.add('tm500-has-unbeaten');
            if (node.parentNode === rate) rate.removeChild(node);
            if (node.parentNode !== scope) scope.insertBefore(node, rate);
            return;
        }
        node.classList.remove('shuju-record-win-rate');
        if (node.className.indexOf('tm500-unbeaten-rate') < 0) node.classList.add('tm500-unbeaten-rate');
        if (scope.classList) scope.classList.remove('tm500-has-unbeaten');
        if (node.parentNode !== rate) {
            if (node.parentNode) node.parentNode.removeChild(node);
            rate.appendChild(node);
        }
    }

    /** 胜率右侧补不败率 = (胜+平) / (胜+平+负) */
    function ensureRecordUnbeatenRates() {
        if (!isShujuFenxiPage()) return;
        injectRecordUnbeatenRateStyle();
        const rates = document.querySelectorAll('.shuju-record-win-rate:not(.tm500-unbeaten-rate)');
        let i;
        for (i = 0; i < rates.length; i++) {
            const rate = rates[i];
            const scope = rate.closest('p') || rate.closest('.bottom_info') || rate.parentElement;
            if (!scope) continue;
            const counts = scope.querySelector('.shuju-record-counts');
            if (!counts) continue;
            const win = readZhanjiResultCount(counts.querySelector('.ying'));
            const draw = readZhanjiResultCount(counts.querySelector('.ping'));
            const loss = readZhanjiResultCount(counts.querySelector('.shu'));
            const total = win + draw + loss;
            if (!total) continue;
            const pct = Math.round((win + draw) * 100 / total) + '%';
            let node = scope.querySelector('.tm500-unbeaten-rate');
            if (!node) {
                node = rate.querySelector('.tm500-unbeaten-rate');
            }
            if (!node) {
                node = document.createElement('span');
                node.className = 'tm500-unbeaten-rate';
                node.appendChild(document.createTextNode('不败率'));
                const strong = document.createElement('strong');
                node.appendChild(strong);
            }
            placeRecordUnbeatenRateNode(rate, node);
            const strong = node.querySelector('strong');
            if (strong && strong.textContent !== pct) strong.textContent = pct;
        }
    }

    function ensureZhanjiSameLeagueButtons() {
        if (!isShujuFenxiPage()) return;
        injectJiaozhanSaiguoStripStyle();
        injectZhanjiSameLeagueStyle();
        injectDzTeamNameStyle();
        injectZhanjiYapanStyle();
        ensureZhanjiSameLeagueDefaultOn();
        applyZhanjiSameLeagueRowFilters();
        reorderZhanjiRecordSections();
        ensureZhanji2CollapseAll();
        ZHANJI_SAME_LEAGUE_PANELS.forEach(function(panel) {
            [0, 1].forEach(function(side) {
                const root = document.getElementById(panel.teamIds[side]);
                if (!root) return;
                const selt = root.querySelector('form .M_content_t .selt');
                if (!selt) return;
                const cluster = ensureZhanjiSameLeagueClusterInSelt(selt);
                if (!cluster.querySelector('.tm500-zj-same-league-wrap[data-tm500-zj-sl="1"]')) {
                    cluster.appendChild(createZhanjiSameLeagueButtonWrap());
                }
                if (isZhanjiYapanTargetTeamId(root.id)) {
                    ensureZhanjiYapanModeButton(cluster);
                }
                const strip = cluster.querySelector('.tm500-jz-zhanji-sg-strip');
                if (!strip) return;
                const series = collectZhanjiSaiguoSeries(root);
                const maxSlot = getZhanjiStripMaxSlots(root, panel);
                const inner = buildJiaozhanSaiguoStripInner(series, maxSlot);
                strip.textContent = '';
                strip.appendChild(inner);
            });
        });
        syncZhanjiSameLeagueButtonsActive();
        syncZhanjiYapanModeButtons();
        ensureDzTeamNameTitles(document);
        tagAllZhanjiHomeAwayScoreColumns();
        if (isZhanjiYapanModeOn()) {
            ensureZhanjiYapanColumns();
        } else {
            stripAllZhanjiYapanColumns();
        }
        ensureZhanjiWinSideBorders();
        hideAllZhanjiNativePanluDaxiaoColumns();
        applyZhanjiSameLeagueRowFilters();
        ensureRecordUnbeatenRates();
    }

    /** 近期战绩(team_zhanji_*) + 主场/客场(team_zhanji2_*)：插入脚本亚盘列；隐藏原生盘路/大小/盘口 */
    const ZHANJI_YP_TEAM_IDS = [
        'team_zhanji_0', 'team_zhanji_1',
        'team_zhanji2_0', 'team_zhanji2_1'
    ];
    const ZJ_YP_STYLE_ID = 'tm500-zj-yp-style-210';
    const ZHANJI_YP_ROOT_SEL = ZHANJI_YP_TEAM_IDS.map(function(id) { return '#' + id; }).join(',');

    function injectZhanjiYapanStyle() {
        const legacyIds = [
            'tm500-zj2-yp-style-194',
            'tm500-zj-yp-style-195', 'tm500-zj-yp-style-196', 'tm500-zj-yp-style-197',
            'tm500-zj-yp-style-205', 'tm500-zj-yp-style-206', 'tm500-zj-yp-style-207',
            'tm500-zj-yp-style-208', 'tm500-zj-yp-style-209'
        ];
        legacyIds.forEach(function(id) {
            const el = document.getElementById(id);
            if (el) el.remove();
        });
        if (document.getElementById(ZJ_YP_STYLE_ID)) return;
        const s = document.createElement('style');
        s.id = ZJ_YP_STYLE_ID;
        const ypOn = 'html[data-tm500-zj-yp="1"] ';
        s.textContent =
            /* 亚盘列定宽，双表并排不溢出；三列网格对齐 */
            ZHANJI_YP_ROOT_SEL.split(',').map(function(r) {
                return ypOn + r + ' table.pub_table th.tm500-zj-yp-col,' + ypOn + r + ' table.pub_table td.tm500-zj-yp-cell';
            }).join(',') + '{' +
            'width:142px!important;min-width:142px!important;max-width:142px!important;' +
            'padding:2px 2px!important;white-space:nowrap!important;word-break:keep-all!important;' +
            'vertical-align:middle;line-height:1.2;font-size:11px;' +
            'box-sizing:border-box!important;overflow:hidden!important;' +
            '}' +
            ZHANJI_YP_ROOT_SEL.split(',').map(function(r) {
                return ypOn + r + ' table.pub_table td.tm500-zj-yp-cell .tm500-jz-yp-align';
            }).join(',') + '{' +
            'display:grid!important;grid-template-columns:2.3em 6em 2.3em;column-gap:2px;' +
            'align-items:center;white-space:nowrap;vertical-align:middle;' +
            'width:100%!important;max-width:100%!important;box-sizing:border-box;' +
            'overflow:hidden!important;' +
            '}' +
            ZHANJI_YP_ROOT_SEL.split(',').map(function(r) {
                return ypOn + r + ' table.pub_table td.tm500-zj-yp-cell .tm500-jz-yp-l';
            }).join(',') + '{' +
            'text-align:right;justify-self:stretch;font-variant-numeric:tabular-nums;' +
            'overflow:hidden;min-width:0;' +
            '}' +
            ZHANJI_YP_ROOT_SEL.split(',').map(function(r) {
                return ypOn + r + ' table.pub_table td.tm500-zj-yp-cell .tm500-jz-yp-m';
            }).join(',') + '{' +
            'text-align:center;justify-self:stretch;overflow:hidden;min-width:0;' +
            '}' +
            ZHANJI_YP_ROOT_SEL.split(',').map(function(r) {
                return ypOn + r + ' table.pub_table td.tm500-zj-yp-cell .tm500-jz-yp-r';
            }).join(',') + '{' +
            'text-align:left;justify-self:stretch;font-variant-numeric:tabular-nums;' +
            'overflow:hidden;min-width:0;' +
            '}' +
            ZHANJI_YP_ROOT_SEL.split(',').map(function(r) {
                return ypOn + r + ' table.pub_table td.tm500-zj-yp-cell .tm500-zj-yp-pk';
            }).join(',') + '{' +
            'display:block;margin:0;padding:0;' +
            'font-size:10px!important;line-height:1.2;font-weight:600;' +
            'color:#66bb6a!important;background:transparent;border:none;' +
            'max-width:100%!important;overflow:hidden!important;' +
            'text-overflow:ellipsis!important;white-space:nowrap!important;' +
            '}' +
            ZHANJI_YP_ROOT_SEL.split(',').map(function(r) {
                return ypOn + r + ' table.pub_table td.tm500-zj-yp-cell .tm500-zj-yp-pk.tm500-jz-pk-shou';
            }).join(',') + '{' +
            'color:#64b5f6!important;' +
            '}' +
            ZHANJI_YP_ROOT_SEL.split(',').map(function(r) {
                return ypOn + r + ' table.pub_table td.tm500-zj-yp-cell .tm500-zj-yp-odds';
            }).join(',') + '{' +
            'font-size:10px!important;font-weight:600;color:#333;white-space:nowrap!important;' +
            '}' +
            /* 独立「主队/客队」列（非 .dz 结构时）：默认表也定宽超长省略 */
            ZHANJI_YP_ROOT_SEL.split(',').map(function(r) {
                return r + ' table.pub_table th.tm500-zj-home-col,' +
                    r + ' table.pub_table td.tm500-zj-home-col,' +
                    r + ' table.pub_table th.tm500-zj-away-col,' +
                    r + ' table.pub_table td.tm500-zj-away-col';
            }).join(',') + '{' +
            'width:6.5em!important;min-width:4em!important;max-width:6.5em!important;' +
            'white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;' +
            'word-break:keep-all!important;box-sizing:border-box!important;' +
            '}' +
            ZHANJI_YP_ROOT_SEL.split(',').map(function(r) {
                return r + ' table.pub_table td.tm500-zj-home-col a,' +
                    r + ' table.pub_table td.tm500-zj-away-col a';
            }).join(',') + '{' +
            'display:block!important;max-width:100%!important;overflow:hidden!important;' +
            'text-overflow:ellipsis!important;white-space:nowrap!important;' +
            'word-break:keep-all!important;' +
            '}' +
            ZHANJI_YP_ROOT_SEL.split(',').map(function(r) {
                return r + ' table.pub_table th.tm500-zj-score-col,' +
                    r + ' table.pub_table td.tm500-zj-score-col';
            }).join(',') + '{' +
            'width:36px!important;min-width:36px!important;max-width:36px!important;' +
            'white-space:nowrap!important;box-sizing:border-box!important;' +
            '}';
        document.head.appendChild(s);
    }

    /** 若表头为独立「主队/比分/客队」列，打标以便定宽省略 */
    function tagZhanjiHomeAwayScoreColumns(table) {
        if (!table) return;
        const trs = table.querySelectorAll('tr');
        let header = null;
        let i;
        for (i = 0; i < trs.length; i++) {
            if (trs[i].querySelector('th')) {
                header = trs[i];
                break;
            }
        }
        if (!header) return;
        const cells = Array.from(header.children).filter(function(el) {
            return el.tagName === 'TH' || el.tagName === 'TD';
        });
        let homeIdx = -1;
        let scoreIdx = -1;
        let awayIdx = -1;
        for (i = 0; i < cells.length; i++) {
            const t = (cells[i].textContent || '').replace(/\s+/g, '');
            if (homeIdx < 0 && t === '主队') homeIdx = i;
            else if (scoreIdx < 0 && t === '比分') scoreIdx = i;
            else if (awayIdx < 0 && t === '客队') awayIdx = i;
        }
        if (homeIdx < 0 && awayIdx < 0) return;
        function tagRow(tr, idx, cls) {
            if (idx < 0) return;
            const rowCells = Array.from(tr.children).filter(function(el) {
                return el.tagName === 'TH' || el.tagName === 'TD';
            });
            if (rowCells[idx]) rowCells[idx].classList.add(cls);
        }
        for (i = 0; i < trs.length; i++) {
            tagRow(trs[i], homeIdx, 'tm500-zj-home-col');
            tagRow(trs[i], scoreIdx, 'tm500-zj-score-col');
            tagRow(trs[i], awayIdx, 'tm500-zj-away-col');
        }
        if (homeIdx >= 0 || awayIdx >= 0) {
            const rows = Array.from(table.querySelectorAll('tr')).filter(function(tr) {
                return tr.querySelector('td') && !tr.querySelector('th');
            });
            rows.forEach(function(tr) {
                const rowCells = Array.from(tr.children).filter(function(el) {
                    return el.tagName === 'TD';
                });
                [homeIdx, awayIdx].forEach(function(idx) {
                    if (idx < 0 || !rowCells[idx]) return;
                    const el = rowCells[idx];
                    const name = (el.textContent || '').replace(/\s+/g, ' ').trim();
                    if (name) el.setAttribute('title', name);
                });
            });
        }
    }

    function tagAllZhanjiHomeAwayScoreColumns() {
        ZHANJI_YP_TEAM_IDS.forEach(function(tid) {
            const root = document.getElementById(tid);
            if (!root) return;
            tagZhanjiHomeAwayScoreColumns(findZhanjiPubTable(root));
        });
    }

    function getDefaultYapanCompanyId() {
        const root = document.getElementById('team_jiaozhan');
        const yp = root && (root.querySelector('select[name="yapan"][data-t="yp"]') ||
            root.querySelector('select[name="yapan"]'));
        let cid = (yp && yp.value !== undefined && yp.value !== null && String(yp.value).trim() !== '')
            ? String(yp.value).trim() : '5';
        if (cid === '0' || cid === '') cid = '5';
        return cid;
    }

    function findZhanjiYapanTableHeaderRow(table) {
        const trs = table.querySelectorAll('tr');
        let i;
        for (i = 0; i < trs.length; i++) {
            if (trs[i].querySelector('th')) return trs[i];
        }
        return null;
    }

    function getZhanjiYapanColumnIndex(table) {
        const th = table.querySelector('th.tm500-zj-yp-col, th.tm500-zj2-yp-col');
        if (!th || !th.parentElement) return -1;
        const cells = Array.from(th.parentElement.children).filter(function(el) {
            return el.tagName === 'TH' || el.tagName === 'TD';
        });
        return cells.indexOf(th);
    }

    function insertZhanjiYapanCellAfter(tr, afterIdx, tagName) {
        const cells = Array.from(tr.children).filter(function(el) {
            return el.tagName === 'TH' || el.tagName === 'TD';
        });
        const ref = cells[afterIdx];
        const cell = document.createElement(tagName);
        if (ref && ref.nextSibling) tr.insertBefore(cell, ref.nextSibling);
        else if (ref) tr.appendChild(cell);
        else tr.appendChild(cell);
        return cell;
    }

    /** 近期战绩/主客场表：在「赛果」后插入可见「亚盘」列（脚本列，保留） */
    function ensureZhanjiYapanColumn(table) {
        if (!table) return -1;
        let ypIdx = getZhanjiYapanColumnIndex(table);
        if (ypIdx >= 0) {
            const th = table.querySelector('th.tm500-zj2-yp-col, th.tm500-zj-yp-col');
            if (th) {
                th.classList.remove('tm500-zj2-yp-col');
                th.classList.add('tm500-zj-yp-col');
                th.removeAttribute('width');
            }
            const rows = Array.from(table.querySelectorAll('tr')).filter(function(tr) {
                return tr.querySelector('td') && !tr.querySelector('th');
            });
            rows.forEach(function(tr) {
                const cells = Array.from(tr.children).filter(function(el) {
                    return el.tagName === 'TD';
                });
                if (cells.length > ypIdx &&
                    (cells[ypIdx].classList.contains('tm500-zj-yp-cell') ||
                        cells[ypIdx].classList.contains('tm500-zj2-yp-cell'))) {
                    cells[ypIdx].classList.remove('tm500-zj2-yp-cell');
                    cells[ypIdx].classList.add('tm500-zj-yp-cell');
                    return;
                }
                const sgIdx = Math.max(0, ypIdx - 1);
                const td = insertZhanjiYapanCellAfter(tr, Math.min(sgIdx, cells.length - 1), 'td');
                td.className = 'tm500-zj-yp-cell';
                td.textContent = '-';
            });
            return ypIdx;
        }
        const header = findZhanjiYapanTableHeaderRow(table);
        if (!header) return -1;
        const sgIdx = getZhanjiTableSaiguoColumnIndex(table);
        const th = insertZhanjiYapanCellAfter(header, sgIdx, 'th');
        th.className = 'tm500-zj-yp-col';
        th.removeAttribute('width');
        th.textContent = '亚盘';
        const rows = Array.from(table.querySelectorAll('tr')).filter(function(tr) {
            return tr.querySelector('td') && !tr.querySelector('th');
        });
        rows.forEach(function(tr) {
            const td = insertZhanjiYapanCellAfter(tr, sgIdx, 'td');
            td.className = 'tm500-zj-yp-cell';
            td.textContent = '-';
        });
        return getZhanjiYapanColumnIndex(table);
    }

    function collectZhanjiYapanAjaxPairs(table) {
        const out = [];
        const includeBmatch = isJiaozhanIncludeBmatchChecked(document.getElementById('team_jiaozhan'));
        const cid = getJiaozhanYapanCompanyIdFromTable(
            (document.getElementById('team_jiaozhan') || document).querySelector('table.pub_table') || table
        );
        const rows = Array.from(table.querySelectorAll('tr')).filter(function(tr) {
            return tr.querySelector('td') && !tr.querySelector('th');
        });
        rows.forEach(function(tr) {
            const isBmatch = tr.classList.contains('bmatch');
            if (isBmatch) {
                if (!includeBmatch && !isJiaozhanDataRowVisible(tr)) return;
            } else if (!isJiaozhanDataRowVisible(tr)) {
                return;
            }
            const fid = getJiaozhanTrFid(tr);
            if (!fid) return;
            out.push({ tr: tr, fid: fid, sid: getJiaozhanTrSid(tr, cid) });
        });
        return out;
    }

    function getZhanjiYapanTd(tr, ypIdx) {
        if (!tr || ypIdx < 0) return null;
        const cells = Array.from(tr.children).filter(function(el) {
            return el.tagName === 'TD';
        });
        if (cells.length <= ypIdx) return null;
        const td = cells[ypIdx];
        if (td.classList.contains('tm500-zj2-yp-cell')) {
            td.classList.remove('tm500-zj2-yp-cell');
            td.classList.add('tm500-zj-yp-cell');
        }
        return td.classList.contains('tm500-zj-yp-cell') ? td : null;
    }

    function renderZhanjiYapanCell(td, txt) {
        renderJiaozhanYapanOddsCell(td, txt, {
            cellClass: 'tm500-zj-yp-cell',
            oddsClass: 'tm500-zj-yp-odds',
            pkClass: 'tm500-zj-yp-pk',
            align: true
        });
    }

    /** 终盘无数据时，用隐藏盘口 td 的 title/文本兜底（无主客赔） */
    function formatZhanjiYapanDomFallback(tr) {
        const hid = tr.querySelector('td[data-user-right="odds"][title]');
        if (!hid) return '';
        const name = (hid.getAttribute('title') || '').replace(/\s+/g, ' ').trim();
        const num = (hid.textContent || '').replace(/\s+/g, ' ').trim();
        if (!name && !num) return '';
        if (name && num && name !== num) return num + ' ' + name;
        return name || num;
    }

    function applyZhanjiYapanFromAjaxMap(table, ypIdx, pairs, dataMap) {
        pairs.forEach(function(p) {
            const td = getZhanjiYapanTd(p.tr, ypIdx);
            if (!td) return;
            let txt = formatJiaozhanYapanAjaxShishi(dataMap[p.fid]);
            if (!txt) txt = formatJiaozhanYapanAjaxRemark(dataMap[p.fid]);
            if (!txt) txt = formatZhanjiYapanDomFallback(p.tr);
            if (!txt) {
                if (!td.getAttribute('data-tm500-jz-cell-val')) td.textContent = '-';
                return;
            }
            renderZhanjiYapanCell(td, txt);
        });
    }

    function zhanjiYapanRowsNeedFill(table, ypIdx, pairs) {
        let i;
        for (i = 0; i < pairs.length; i++) {
            const td = getZhanjiYapanTd(pairs[i].tr, ypIdx);
            if (!td) return true;
            if (!td.getAttribute('data-tm500-jz-cell-val')) return true;
        }
        return false;
    }

    function fillZhanjiYapanColumnForTeam(teamRoot) {
        if (!isZhanjiYapanModeOn() || !teamRoot) return;
        const table = findZhanjiPubTable(teamRoot);
        if (!table) return;
        injectZhanjiYapanStyle();
        tagZhanjiHomeAwayScoreColumns(table);
        const ypIdx = ensureZhanjiYapanColumn(table);
        hideZhanjiNativePanluDaxiaoColumns(table);
        if (ypIdx < 0) return;
        const pairs = collectZhanjiYapanAjaxPairs(table);
        if (!pairs.length) return;
        const cid = getDefaultYapanCompanyId();
        const sig = pairs.map(function(p) { return p.fid; }).join(',') + '|' + cid + '|' + pairs.length;
        if (table.getAttribute('data-tm500-zj-yp-sig') === sig &&
            !zhanjiYapanRowsNeedFill(table, ypIdx, pairs)) {
            return;
        }
        if (table.getAttribute('data-tm500-zj-yp-sig') === sig &&
            table.getAttribute('data-tm500-zj-yp-loading') === '1') {
            return;
        }
        table.setAttribute('data-tm500-zj-yp-sig', sig);
        table.setAttribute('data-tm500-zj-yp-loading', '1');
        const myReq = (Number(teamRoot.getAttribute('data-tm500-zj-yp-req')) || 0) + 1;
        teamRoot.setAttribute('data-tm500-zj-yp-req', String(myReq));
        const origin = fenxiSiteOrigin();
        const url = origin + '/fenxi1/inc/ajax.php?' + buildJiaozhanYapanChupanAjaxQuery(cid, pairs, '0');

        function stillMine() {
            return String(myReq) === teamRoot.getAttribute('data-tm500-zj-yp-req') &&
                table.isConnected;
        }

        function finishLoading() {
            if (stillMine()) table.removeAttribute('data-tm500-zj-yp-loading');
        }

        jiaozhanRemarkAjaxGet(url, -1, function(err, text) {
            if (!stillMine()) return;
            let dataMap = {};
            if (!err && text) {
                try {
                    dataMap = sanitizeJiaozhanYapanAjaxMap(JSON.parse((text || '').replace(/^\uFEFF?\s*/, '')));
                } catch (e0) {}
            }
            applyZhanjiYapanFromAjaxMap(table, ypIdx, pairs, dataMap);
            const missing = pairs.filter(function(p) {
                const td = getZhanjiYapanTd(p.tr, ypIdx);
                return !td || !td.getAttribute('data-tm500-jz-cell-val');
            });
            if (!missing.length) {
                finishLoading();
                return;
            }
            const urlChu = origin + '/fenxi1/inc/ajax.php?' + buildJiaozhanYapanChupanAjaxQuery(cid, missing, '1');
            jiaozhanRemarkAjaxGet(urlChu, -1, function(err2, text2) {
                if (!stillMine()) return;
                let chuMap = {};
                if (!err2 && text2) {
                    try {
                        chuMap = sanitizeJiaozhanYapanAjaxMap(JSON.parse((text2 || '').replace(/^\uFEFF?\s*/, '')));
                    } catch (e1) {}
                }
                applyZhanjiYapanFromAjaxMap(table, ypIdx, missing, chuMap);
                finishLoading();
            });
        });
    }

    function ensureZhanjiYapanColumns() {
        if (!isShujuFenxiPage() || !isZhanjiYapanModeOn()) return;
        ZHANJI_YP_TEAM_IDS.forEach(function(tid) {
            fillZhanjiYapanColumnForTeam(document.getElementById(tid));
        });
    }

    function stripZhanjiYapanColumn(table) {
        if (!table) return;
        table.removeAttribute('data-tm500-zj-yp-sig');
        table.removeAttribute('data-tm500-zj-yp-loading');
        const ypCells = table.querySelectorAll(
            'th.tm500-zj-yp-col, td.tm500-zj-yp-cell, th.tm500-zj2-yp-col, td.tm500-zj2-yp-cell'
        );
        let i;
        for (i = 0; i < ypCells.length; i++) ypCells[i].remove();
        clearPubTableHiddenNativeCols(table);
    }

    function stripAllZhanjiYapanColumns() {
        ZHANJI_YP_TEAM_IDS.forEach(function(tid) {
            const root = document.getElementById(tid);
            if (!root) return;
            const table = findZhanjiPubTable(root);
            if (!table) return;
            const hasYp = table.querySelector(
                'th.tm500-zj-yp-col, td.tm500-zj-yp-cell, th.tm500-zj2-yp-col, td.tm500-zj2-yp-cell'
            );
            const hidden = table.querySelector('.' + HIDE_NATIVE_COL_CLASS);
            if (!hasYp && !hidden &&
                !table.getAttribute('data-tm500-zj-yp-sig') &&
                !table.getAttribute('data-tm500-zj-yp-loading')) {
                return;
            }
            const req = (Number(root.getAttribute('data-tm500-zj-yp-req')) || 0) + 1;
            root.setAttribute('data-tm500-zj-yp-req', String(req));
            stripZhanjiYapanColumn(table);
        });
    }

    // 兼容旧函数名（若外部/热更新残留调用）
    function ensureZhanji2YapanColumns() {
        ensureZhanjiYapanColumns();
    }

    function startZhanjiSameLeaguePolling() {
        if (document.documentElement.dataset.tm500ZjSlInit) return;
        document.documentElement.dataset.tm500ZjSlInit = '1';
        ensureZhanjiTableRefreshHooks();
        const deb = debounce(ensureZhanjiSameLeagueButtons, 80);

        function tryAttachMo() {
            ZHANJI_SAME_LEAGUE_PANELS.forEach(function(panel) {
                panel.teamIds.forEach(function(tid) {
                    const el = document.getElementById(tid);
                    if (!el || el.dataset.tm500ZjSlMo) return;
                    el.dataset.tm500ZjSlMo = '1';
                    new MutationObserver(deb).observe(el, {
                        childList: true,
                        subtree: true,
                        attributes: true,
                        attributeFilter: ['style', 'val']
                    });
                });
            });
        }

        window.addEventListener('load', deb);

        let tries = 0;
        const maxTries = 100;
        const t = setInterval(function() {
            tries++;
            ensureZhanjiTableRefreshHooks();
            ensureZhanjiSameLeagueButtons();
            tryAttachMo();
            if (tries >= maxTries) clearInterval(t);
        }, 300);
    }

    // 删除包含目标图片的表格行
    function removeTableRows() {
        const images = document.querySelectorAll(`img[src="${config.tableRowImg}"]`);
        images.forEach(img => {
            const row = img.closest('tr');
            if (row) row.remove();
        });
    }

    // 删除包含目标图片的轮播图容器
    function removeBannerContainer() {
        const targetImg = document.querySelector(`img.yunying-ad-banner[src="${config.bannerImg}"]`);
        if (targetImg) {
            const container = targetImg.closest('div.swiper-container.pc_odds_fenxi_banner');
            if (container) container.remove();
        }
    }

    // 删除悬浮广告div
    function removeFloatLayer() {
        const floatImg = document.querySelector(`img.floatLayer-pic[src="${config.floatImg}"]`);
        if (floatImg) {
            const container = floatImg.closest('div.floatLayer-container');
            if (container) container.remove();
        }
    }

    /** 积分/交战/战绩等目录固定在视口右下角 */
    function injectShujuSectionNavLeftStyle() {
        if (document.getElementById('tm500-section-nav-left')) return;
        const s = document.createElement('style');
        s.id = 'tm500-section-nav-left';
        s.textContent =
            '.shuju-section-nav{' +
            'position:fixed!important;top:auto!important;bottom:16px!important;' +
            'left:auto!important;right:16px!important;' +
            'width:68px!important;height:auto!important;margin:0!important;' +
            'z-index:99990!important;' +
            '}' +
            '.shuju-section-nav .shuju-section-menu{' +
            'position:static!important;top:auto!important;' +
            '}';
        (document.head || document.documentElement).appendChild(s);
    }

    /** 右侧红底「1388钻新人礼包」二维码 + 下载APP/客服悬浮条 */

    function injectHideRightFloatStyle() {
        if (document.getElementById('tm500-hide-right-float')) return;
        const s = document.createElement('style');
        s.id = 'tm500-hide-right-float';
        s.textContent =
            '.home2026-right-float,' +
            '.home2026-float-download,' +
            '.home2026-float-panel,' +
            '.external-promotion-container__fixed{' +
            'display:none!important;' +
            '}';
        (document.head || document.documentElement).appendChild(s);
    }

    function removeRevampAds() {
        document.querySelectorAll(
            '.qqsdBanner, [id^="swiperOperationContainerID-"], .pc_odds_fenxi_banner, .floatLayer-container,' +
            '.home2026-right-float'
        ).forEach(function(el) {
            el.remove();
        });
    }

    function injectStandingsMarkStyle() {
        const id = 'tm500-standings-mark-style-8';
        const legacyIds = [
            'tm500-standings-mark-style',
            'tm500-standings-mark-style-2',
            'tm500-standings-mark-style-3',
            'tm500-standings-mark-style-4',
            'tm500-standings-mark-style-5',
            'tm500-standings-mark-style-6',
            'tm500-standings-mark-style-7'
        ];
        let li;
        for (li = 0; li < legacyIds.length; li++) {
            const legacy = document.getElementById(legacyIds[li]);
            if (legacy) legacy.remove();
        }
        if (document.getElementById(id)) return;
        const s = document.createElement('style');
        s.id = id;
        s.textContent =
            /* 原宽 132px。加宽后用负 margin 往左长，右边缘不动，不盖住右侧正文 */
            '.odds_nav_jfb,.odds-league-board{' +
            'width:168px!important;margin-left:-36px!important;}' +
            '.odds_nav_jfb .hd_jfb,.odds-league-board .hd_jfb,' +
            '.odds_nav_jfb .hd_box.hd_jfb{' +
            'width:166px!important;box-sizing:border-box!important;}' +
            '.odds_nav_jfb .hd_jfb table,.odds-league-board .hd_jfb table{' +
            'width:100%!important;table-layout:auto!important;}' +
            '.odds_nav_jfb .hd_jfb td,.odds-league-board .hd_jfb td{' +
            'width:auto!important;box-sizing:border-box!important;}' +
            '.odds_nav_jfb .hd_jfb td:first-child,.odds-league-board .hd_jfb td:first-child{' +
            'width:28px!important;min-width:28px!important;max-width:28px!important;' +
            'padding:0!important;white-space:nowrap!important;' +
            'overflow:hidden!important;text-align:center!important;box-shadow:none!important;}' +
            '.odds_nav_jfb .hd_jfb td.align_left,.odds-league-board .hd_jfb td.align_left{' +
            'width:auto!important;min-width:0!important;padding-left:4px!important;' +
            'white-space:nowrap!important;overflow:visible!important;text-overflow:clip!important;}' +
            '.odds_nav_jfb .hd_jfb td:last-child,.odds-league-board .hd_jfb td:last-child{' +
            'width:34px!important;min-width:34px!important;max-width:34px!important;' +
            'white-space:nowrap!important;text-align:center!important;}' +
            '.odds_nav_jfb .hd_jfb td[colspan],.odds-league-board .hd_jfb td[colspan],' +
            '.odds_nav_jfb .hd_jfb td.odds-league-updated,' +
            '.odds-league-board .hd_jfb td.odds-league-updated{' +
            'width:auto!important;min-width:0!important;max-width:none!important;' +
            'white-space:normal!important;text-align:center!important;}' +
            '.odds_nav_jfb tr.tm500-jfb-home > td,.odds-league-board tr.tm500-jfb-home > td{' +
            'background:#FFF1F0!important;}' +
            '.odds_nav_jfb tr.tm500-jfb-away > td,.odds-league-board tr.tm500-jfb-away > td{' +
            'background:#F0F7FF!important;}' +
            '.odds_nav_jfb tr.tm500-jfb-home a,.odds-league-board tr.tm500-jfb-home a{' +
            'color:#FA5252!important;font-weight:700;}' +
            '.odds_nav_jfb tr.tm500-jfb-away a,.odds-league-board tr.tm500-jfb-away a{' +
            'color:#1D7DDF!important;font-weight:700;}' +
            '.odds_nav_jfb .tm500-st-tag,.odds-league-board .tm500-st-tag,' +
            '#shuju-standings .tm500-st-tag{' +
            'display:inline-block;margin-left:2px;padding:0 2px;border-radius:2px;' +
            'font-size:10px;font-weight:700;line-height:14px;vertical-align:middle;' +
            'white-space:nowrap;' +
            '}' +
            '.odds_nav_jfb .tm500-st-tag-home,.odds-league-board .tm500-st-tag-home,' +
            '#shuju-standings .tm500-st-tag-home{color:#FA5252;background:#fff;border:1px solid #FA5252;}' +
            '.odds_nav_jfb .tm500-st-tag-away,.odds-league-board .tm500-st-tag-away,' +
            '#shuju-standings .tm500-st-tag-away{color:#1D7DDF;background:#fff;border:1px solid #1D7DDF;}' +
            '#shuju-standings tr.tm500-st-home > td{background:#FFF1F0!important;}' +
            '#shuju-standings tr.tm500-st-away > td{background:#F0F7FF!important;}' +
            '#shuju-standings .tm500-rk-up{color:#FA5252!important;font-weight:600;}' +
            '#shuju-standings .tm500-rk-down{color:#49BB63!important;font-weight:600;}' +
            '#shuju-standings .tm500-rk-flat{color:#9A9A9A!important;}' +
            '#shuju-standings .tm500-rk-arrow{' +
            'display:inline-block;width:0;height:0;margin-left:5px;' +
            'border-left:5px solid transparent;border-right:5px solid transparent;' +
            'vertical-align:1px;' +
            '}' +
            '#shuju-standings .tm500-rk-up .tm500-rk-arrow{border-bottom:7px solid #FA5252;}' +
            '#shuju-standings .tm500-rk-down .tm500-rk-arrow{' +
            'border-top:7px solid #49BB63;vertical-align:2px;' +
            '}';
        (document.head || document.documentElement).appendChild(s);
    }

    function standingsTitleBox(label) {
        const heads = document.querySelectorAll('#shuju-standings h4');
        let i;
        for (i = 0; i < heads.length; i++) {
            const text = String(heads[i].textContent || '').replace(/\s/g, '');
            if (text.indexOf(label) === -1) continue;
            return heads[i].closest('.M_box') || heads[i].closest('.M_title') || heads[i].parentElement;
        }
        return null;
    }

    function standingsHeaderIndex(table, label) {
        const row = table.querySelector('tr');
        if (!row) return -1;
        const cells = row.children;
        let i;
        for (i = 0; i < cells.length; i++) {
            if (String(cells[i].textContent || '').replace(/\s/g, '') === label) return i;
        }
        return -1;
    }

    function standingsCellTeamName(td) {
        if (!td) return '';
        if (td.dataset.tm500Team) return td.dataset.tm500Team;
        const clone = td.cloneNode(true);
        const tags = clone.querySelectorAll('.tm500-st-tag');
        let i;
        for (i = 0; i < tags.length; i++) tags[i].remove();
        const name = normalizeJiaozhanTeamName(clone.textContent);
        if (name) td.dataset.tm500Team = name;
        return name;
    }

    function standingsSideOfTeam(name, fix) {
        if (!name || !fix) return '';
        if (name.indexOf('/') !== -1 || name.indexOf('／') !== -1) return '';
        if (name === fix.home) return 'home';
        if (name === fix.away) return 'away';
        const homeLoose = jiaozhanTeamNamesLooselyEqual(name, fix.home);
        const awayLoose = jiaozhanTeamNamesLooselyEqual(name, fix.away);
        if (homeLoose && !awayLoose) return 'home';
        if (awayLoose && !homeLoose) return 'away';
        return '';
    }

    /**
     * 积分榜简称和页头全称可能不同，优先用球队链接 id。
     * 主客 id 都有时只认 id：两字队名差一字（朗斯/尼斯）不能再走宽松比较，否则会标出两个客。
     */
    function standingsSideOfBoardCell(nameTd, fix) {
        const a = nameTd && nameTd.querySelector('a[href*="/team/"]');
        const id = a ? jiaozhanTeamIdFromHref(a.getAttribute('href')) : '';
        if (id && fix && fix.homeId && fix.awayId) {
            if (id === String(fix.homeId)) return 'home';
            if (id === String(fix.awayId)) return 'away';
            return '';
        }
        return standingsSideOfTeam(standingsCellTeamName(nameTd), fix);
    }

    function paintStandingsSideTag(host, side) {
        if (!host) return;
        const want = side === 'home' ? '主' : (side === 'away' ? '客' : '');
        const old = host.querySelector('.tm500-st-tag');
        if (!want) {
            if (old) old.remove();
            return;
        }
        if (old && old.textContent === want &&
            ((want === '主' && old.classList.contains('tm500-st-tag-home')) ||
                (want === '客' && old.classList.contains('tm500-st-tag-away')))) {
            return;
        }
        if (old) old.remove();
        const tag = document.createElement('span');
        tag.className = 'tm500-st-tag ' + (side === 'home' ? 'tm500-st-tag-home' : 'tm500-st-tag-away');
        tag.textContent = want;
        host.appendChild(tag);
    }

    /** 清掉误加在「赛前联赛积分排名」左右色块上的 class / 标签 */
    function clearLeaguePairStandingsMarks() {
        const box = standingsTitleBox('联赛积分');
        if (!box) return;
        const root = box.classList.contains('M_box') ? box : (box.closest('.M_box') || box);
        if (!root) return;
        const marked = root.querySelectorAll(
            '.tm500-st-home-block, .tm500-st-away-block, .tm500-st-home-name, .tm500-st-away-name'
        );
        let i;
        for (i = 0; i < marked.length; i++) {
            marked[i].classList.remove(
                'tm500-st-home-block', 'tm500-st-away-block',
                'tm500-st-home-name', 'tm500-st-away-name'
            );
        }
        const tags = root.querySelectorAll('.tm500-st-tag');
        for (i = 0; i < tags.length; i++) tags[i].remove();
    }

    /** 赛前杯赛排名：高亮本场主队、客队，并在队名后加「主 / 客」 */
    function markCupStandingsHomeAway() {
        const box = standingsTitleBox('赛前杯赛排名');
        if (!box) return;
        const fix = getJiaozhanHeaderTeamNames() || getJiaozhanFixtureHomeAwayNames();
        if (!fix || !fix.home || !fix.away) return;
        const tables = box.querySelectorAll('table');
        let t;
        for (t = 0; t < tables.length; t++) {
            const table = tables[t];
            const nameIdx = standingsHeaderIndex(table, '球队');
            if (nameIdx < 0) continue;
            const rows = table.querySelectorAll('tr');
            let i;
            for (i = 0; i < rows.length; i++) {
                const tr = rows[i];
                const cells = tr.children;
                if (!cells.length || cells[0].tagName === 'TH') continue;
                if (cells.length <= nameIdx) continue;
                const td = cells[nameIdx];
                const side = standingsSideOfTeam(standingsCellTeamName(td), fix);
                const want = side === 'home' ? '主' : (side === 'away' ? '客' : '');
                const old = td.querySelector('.tm500-st-tag');
                const markedHome = tr.classList.contains('tm500-st-home');
                const markedAway = tr.classList.contains('tm500-st-away');
                if (!want) {
                    if (!old && !markedHome && !markedAway) continue;
                    tr.classList.remove('tm500-st-home', 'tm500-st-away');
                    if (old) old.remove();
                    continue;
                }
                if (old && old.textContent === want &&
                    ((want === '主' && markedHome) || (want === '客' && markedAway))) continue;
                tr.classList.remove('tm500-st-home', 'tm500-st-away');
                tr.classList.add(side === 'home' ? 'tm500-st-home' : 'tm500-st-away');
                paintStandingsSideTag(td, side);
            }
        }
    }

    /**
     * 左侧导航「联赛积分榜」(.odds_nav_jfb / .odds-league-board)：
     * 站点给本场两队都加 jfb_this，颜色一样分不清主客。
     * 按页头主客队名分行：主队红、客队蓝。名次列不放标签，避免挡住排名。
     */
    function markOddsNavLeagueBoardHomeAway() {
        const root = document.querySelector('.odds_nav_jfb.odds-league-board') ||
            document.querySelector('.odds_nav_jfb') ||
            document.querySelector('.odds-league-board');
        if (!root) return;
        const table = root.querySelector('.hd_jfb table') || root.querySelector('table');
        if (!table) return;
        const fix = getJiaozhanHeaderTeamNames() || getJiaozhanFixtureHomeAwayNames();
        if (!fix || !fix.home || !fix.away) return;
        const rows = table.querySelectorAll('tr');
        let i;
        for (i = 0; i < rows.length; i++) {
            const tr = rows[i];
            const nameTd = tr.querySelector('td.align_left') ||
                (tr.children.length >= 2 ? tr.children[1] : null);
            if (!nameTd) continue;
            const rankTd = tr.children[0];
            if (rankTd && rankTd !== nameTd) paintStandingsSideTag(rankTd, '');
            const side = standingsSideOfBoardCell(nameTd, fix);
            const markedHome = tr.classList.contains('tm500-jfb-home');
            const markedAway = tr.classList.contains('tm500-jfb-away');
            if (!side) {
                if (!markedHome && !markedAway && !nameTd.querySelector('.tm500-st-tag')) continue;
                tr.classList.remove('tm500-jfb-home', 'tm500-jfb-away');
                paintStandingsSideTag(nameTd, '');
                continue;
            }
            tr.classList.remove('tm500-jfb-home', 'tm500-jfb-away');
            tr.classList.add(side === 'home' ? 'tm500-jfb-home' : 'tm500-jfb-away');
            if ((side === 'home' && markedHome) || (side === 'away' && markedAway)) {
                paintStandingsSideTag(nameTd, side);
                continue;
            }
            paintStandingsSideTag(nameTd, side);
        }
    }

    function paintRankingChangeCell(td) {
        if (!td || td.querySelector('.tm500-rk-chg')) return;
        const raw = String(td.textContent || '').replace(/\s/g, '');
        if (!raw || raw === '-' || raw === '—') return;
        const n = parseFloat(raw.replace(/^\+/, ''));
        if (!isFinite(n)) return;
        const sp = document.createElement('span');
        sp.className = 'tm500-rk-chg';
        const num = document.createElement('span');
        if (n > 0) {
            sp.classList.add('tm500-rk-up');
            num.textContent = raw.charAt(0) === '+' ? raw : ('+' + raw);
        } else if (n < 0) {
            sp.classList.add('tm500-rk-down');
            num.textContent = raw;
        } else {
            sp.classList.add('tm500-rk-flat');
            num.textContent = '0';
        }
        sp.appendChild(num);
        if (n !== 0) {
            const arrow = document.createElement('i');
            arrow.className = 'tm500-rk-arrow';
            arrow.setAttribute('aria-hidden', 'true');
            sp.appendChild(arrow);
        }
        td.textContent = '';
        td.appendChild(sp);
    }

    /** 国际足联排名：排名变化、积分变化用红升绿降和箭头 */
    function markFifaRankingChanges() {
        const title = standingsTitleBox('国际足联排名');
        if (!title) return;
        const root = title.classList.contains('M_box') ? title : (title.nextElementSibling || title.parentElement);
        if (!root) return;
        const tables = root.querySelectorAll('table');
        let t;
        for (t = 0; t < tables.length; t++) {
            const table = tables[t];
            const rankIdx = standingsHeaderIndex(table, '排名变化');
            const ptsIdx = standingsHeaderIndex(table, '积分变化');
            if (rankIdx < 0 && ptsIdx < 0) continue;
            const rows = table.querySelectorAll('tr');
            let i;
            for (i = 0; i < rows.length; i++) {
                const cells = rows[i].children;
                if (!cells.length || cells[0].tagName === 'TH') continue;
                if (rankIdx >= 0 && cells.length > rankIdx) paintRankingChangeCell(cells[rankIdx]);
                if (ptsIdx >= 0 && cells.length > ptsIdx) paintRankingChangeCell(cells[ptsIdx]);
            }
        }
    }

    function refreshStandingsMarks() {
        if (!isShujuFenxiPage()) return;
        injectStandingsMarkStyle();
        markOddsNavLeagueBoardHomeAway();
        if (document.getElementById('shuju-standings')) {
            clearLeaguePairStandingsMarks();
            markCupStandingsHomeAway();
            markFifaRankingChanges();
        }
    }

    function startStandingsMarks() {
        if (document.documentElement.dataset.tm500StMark) return;
        document.documentElement.dataset.tm500StMark = '1';
        const deb = debounce(refreshStandingsMarks, 120);
        refreshStandingsMarks();
        window.addEventListener('load', deb);
        let n = 0;
        const iv = setInterval(function() {
            refreshStandingsMarks();
            if (++n >= 20) clearInterval(iv);
        }, 400);
        const standings = document.getElementById('shuju-standings');
        if (standings) {
            new MutationObserver(deb).observe(standings, { childList: true, subtree: true });
        }
        const jfb = document.querySelector('.odds_nav_jfb, .odds-league-board');
        if (jfb) {
            new MutationObserver(deb).observe(jfb, { childList: true, subtree: true });
        }
    }

    function isLiansaiZuqiuPage() {
        return /(^|\.)liansai\.500\.com$/i.test(location.hostname) &&
            /^\/zuqiu-\d+(\/|$)/.test(location.pathname);
    }

    let liansaiRoundPopupOpen = false;
    let liansaiApplyingRound = false;
    /** @type {{ group: string, key: string } | null} */
    let liansaiRoundBarFilter = null;
    /** @type {{ order: 'ascend'|'descend', leg: 'h'|'a' } | null} */
    let liansaiEuroOddsSort = null;
    /** @type {'h'|'a'|null} */
    let liansaiEuroOddsFirstLegFilter = null;
    let liansaiMatchListObsLock = false;
    let liansaiMatchListObsTimer = null;
    let liansaiSeasonSwitchBusy = false;
    let liansaiSeasonCompareOpen = false;
    let liansaiSeasonCompareLoadSeq = 0;
    const liansaiSeasonCompareRoundCache = Object.create(null);
    /** 积分榜页 stageId（联赛阶段），避免首页 getmatch 误取附加赛 */
    const liansaiSeasonLeagueStageCache = Object.create(null);
    const liansaiSeasonStageFetchCache = Object.create(null);
    const LIANSAI_CMP_CACHE_MAX = 24;
    const LIANSAI_CMP_ROUND_WINDOW = 3;
    const LIANSAI_CMP_BARS_KEY = 'tm500-liansai-cmp-bars';
    const LIANSAI_CMP_ROUND_SHIFT_KEY = 'tm500-liansai-cmp-round-shift';
    /** 双击打开标记：仅本页内存，刷新后脚本重载即丢失（绝不写 storage） */
    const liansaiSeasonCompareRowVisitedMem = Object.create(null);
    const LIANSAI_CMP_ROW_VISITED_LEGACY_KEY = 'tm500-liansai-cmp-row-visited';
    const LIANSAI_CMP_ROW_VISITED_MAX = 160;

    function liansaiClearCmpRowVisitMem() {
        const map = liansaiSeasonCompareRowVisitedMem;
        const keys = Object.keys(map);
        let i;
        for (i = 0; i < keys.length; i++) {
            delete map[keys[i]];
        }
    }

    function liansaiPurgeCmpRowVisitedStorageHard() {
        try {
            sessionStorage.removeItem(LIANSAI_CMP_ROW_VISITED_LEGACY_KEY);
        } catch (eS) { /* ignore */ }
        try {
            localStorage.removeItem(LIANSAI_CMP_ROW_VISITED_LEGACY_KEY);
        } catch (eL) { /* ignore */ }
    }

    (function liansaiBootCmpRowVisitState() {
        liansaiPurgeCmpRowVisitedStorageHard();
        try {
            const nav = performance.getEntriesByType('navigation')[0];
            if (nav && nav.type === 'reload') {
                liansaiClearCmpRowVisitMem();
            }
        } catch (eNav) { /* ignore */ }
    })();
    const LIANSAI_CMP_GO_HAND_SVG =
        '<svg class="tm500-ls-cmp-go-ico__svg" viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
        '<path fill="currentColor" d="M9 11.24V7.5a2.5 2.5 0 0 1 5 0v3.74c1.21-.81 2-2.18 2-3.74C16 5.01 13.99 3 11.5 3S7 5.01 7 7.5c0 1.56.79 2.93 2 3.74zm9.84 4.63l-4.54-2.26c-.17-.07-.35-.11-.54-.11H13v-6c0-.83-.67-1.5-1.5-1.5S10 6.67 10 7.5v10.74l-3.43-.72c-.08-.01-.15-.03-.24-.03-.31 0-.59.13-.79.33l-.79.8 4.94 4.94c.27.27.65.44 1.06.44h6.79c.75 0 1.33-.55 1.44-1.28l.75-5.27c.01-.07.02-.14.02-.2 0-.62-.38-1.16-.91-1.38z"/>' +
        '</svg>';
    const LIANSAI_HARD_NAV_KEY = 'tm500-liansai-hard-nav';

    const LIANSAI_EURO_SORT_SVG_UP =
        '<svg class="tm500-ls-euro-sort__icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">' +
        '<path d="M8 3.2 L14.2 12.4 H1.8 Z"/></svg>';
    const LIANSAI_EURO_SORT_SVG_DOWN =
        '<svg class="tm500-ls-euro-sort__icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">' +
        '<path d="M8 12.8 L1.8 3.6 H14.2 Z"/></svg>';
    function liansaiRoundTypeSuffix() {
        const t = typeof roundType !== 'undefined' ? roundType : 'round';
        if (t === 'group') return '组';
        if (t === 'bout') return '圈';
        return '轮';
    }

    function liansaiRoundStorageKey() {
        const name = (typeof _lname !== 'undefined' && _lname) ? String(_lname).trim() : '';
        if (name) return 'tm500-liansai-round:' + name;
        const m = location.pathname.match(/\/zuqiu-\d+/);
        return 'tm500-liansai-round:' + (m ? m[0] : 'default');
    }

    function liansaiPendingRoundKey() {
        return LIANSAI_PENDING_ROUND + ':' + liansaiRoundStorageKey();
    }

    function stashLiansaiPendingRound(round) {
        const r = String(round == null ? '' : round).trim();
        if (!r) return;
        try {
            sessionStorage.setItem(LIANSAI_PENDING_GOTO_KEY, r);
            sessionStorage.setItem(liansaiPendingRoundKey(), r);
        } catch (e) { /* ignore */ }
    }

    function clearLiansaiPendingRound() {
        try {
            sessionStorage.removeItem(LIANSAI_PENDING_GOTO_KEY);
            sessionStorage.removeItem(liansaiPendingRoundKey());
        } catch (e) { /* ignore */ }
    }

    function getLiansaiCurrentRoundFromUi() {
        const lab = document.querySelector('#season_match_round .itm_lun');
        if (lab) {
            const m = String(lab.textContent || '').match(/(\d+)/);
            if (m) return m[1];
        }
        return getLiansaiCurrentRound();
    }

    function getLiansaiCurrentRound() {
        if (window.matchObj && matchObj.num != null && matchObj.num !== '') return String(matchObj.num);
        if (typeof nowRound !== 'undefined' && nowRound != null && nowRound !== '') return String(nowRound);
        return '';
    }

    function liansaiUpdateRoundHash(round) {
        const r = String(round == null ? '' : round).trim();
        if (!r) return;
        const hash = '#tm500r-' + encodeURIComponent(r);
        if (location.hash === hash) return;
        try {
            history.replaceState(null, '', location.pathname + location.search + hash);
        } catch (e) {
            location.hash = 'tm500r-' + r;
        }
    }

    function getLiansaiPersistedRoundPreference() {
        try {
            const goto = sessionStorage.getItem(LIANSAI_PENDING_GOTO_KEY);
            if (goto) return goto;
            const pending = sessionStorage.getItem(liansaiPendingRoundKey());
            if (pending) return pending;
        } catch (e) { /* ignore */ }
        const hm = location.hash.match(/^#tm500r-([^&]+)$/);
        if (hm) {
            try {
                return decodeURIComponent(hm[1]);
            } catch (e) {
                return hm[1];
            }
        }
        try {
            return localStorage.getItem(liansaiRoundStorageKey()) ||
                localStorage.getItem(LIANSAI_ROUND_GLOBAL_KEY) ||
                sessionStorage.getItem(liansaiRoundStorageKey()) || '';
        } catch (e) {
            return '';
        }
    }

    function saveLiansaiRoundPreference(round) {
        const r = String(round == null ? '' : round).trim();
        if (!r) return;
        try {
            localStorage.setItem(LIANSAI_ROUND_GLOBAL_KEY, r);
            localStorage.setItem(liansaiRoundStorageKey(), r);
            sessionStorage.setItem(liansaiRoundStorageKey(), r);
        } catch (e) { /* ignore */ }
        liansaiUpdateRoundHash(r);
    }

    function liansaiCapRoundToSeasonProgress(roundStr) {
        if (!roundStr || typeof nowRound === 'undefined') return roundStr;
        const pick = parseInt(String(roundStr), 10);
        const nr = parseInt(String(nowRound), 10);
        if (!isFinite(pick) || !isFinite(nr) || pick <= nr) return String(roundStr);
        if (typeof allRounds === 'undefined' || !allRounds.length) return String(nr);
        let best = allRounds[0];
        let i;
        for (i = 0; i < allRounds.length; i++) {
            if (allRounds[i] <= nr) best = allRounds[i];
        }
        return String(best);
    }

    /** 目标轮次不存在时取不超过目标的最大轮（便于短赛季对比同一轮次）。 */
    function liansaiResolveRoundInAllRounds(target) {
        if (typeof allRounds === 'undefined' || !allRounds.length) return '';
        const want = parseInt(String(target), 10);
        if (!isFinite(want)) return liansaiCapRoundToSeasonProgress(String(allRounds[allRounds.length - 1]));
        let i;
        for (i = 0; i < allRounds.length; i++) {
            if (String(allRounds[i]) === String(target)) {
                return liansaiCapRoundToSeasonProgress(String(allRounds[i]));
            }
        }
        let pick = allRounds[0];
        for (i = 0; i < allRounds.length; i++) {
            if (allRounds[i] <= want) pick = allRounds[i];
        }
        return liansaiCapRoundToSeasonProgress(String(pick));
    }

    /** 同轮对比弹窗：不限制在 nowRound，允许浏览赛程中的后续轮次 */
    function liansaiResolveRoundForSeasonCompare(target) {
        if (typeof allRounds === 'undefined' || !allRounds.length) {
            const one = String(target == null ? '' : target).trim();
            return one || '1';
        }
        const want = parseInt(String(target), 10);
        if (!isFinite(want)) return String(allRounds[allRounds.length - 1]);
        let i;
        for (i = 0; i < allRounds.length; i++) {
            if (String(allRounds[i]) === String(target)) return String(allRounds[i]);
        }
        let pick = allRounds[0];
        for (i = 0; i < allRounds.length; i++) {
            if (allRounds[i] <= want) pick = allRounds[i];
        }
        return String(pick);
    }

    function liansaiFinishSeasonUiBoot() {
        document.documentElement.classList.add('tm500-ls-ready');
        document.documentElement.classList.remove('tm500-ls-season-switching');
        const list = document.getElementById('season_match_list');
        if (list) list.classList.remove('tm500-ls-season-loading');
    }

    function liansaiHardNavigateSeason(absUrl, targetHash) {
        try {
            sessionStorage.setItem(LIANSAI_HARD_NAV_KEY, '1');
        } catch (e) { /* ignore */ }
        location.href = absUrl + targetHash;
    }

    function liansaiNavigateOtherSeason(href) {
        if (liansaiSeasonSwitchBusy) return;
        const r = getLiansaiCurrentRoundFromUi();
        stashLiansaiPendingRound(r);
        saveLiansaiRoundPreference(r);
        const base = String(href || '').split('#')[0];
        const targetHash = r ? ('#tm500r-' + encodeURIComponent(r)) : '';
        let absUrl = base;
        try {
            absUrl = new URL(base, location.href).href;
        } catch (e) { /* keep base */ }
        liansaiSeasonSwitchBusy = true;
        document.documentElement.classList.add('tm500-ls-season-switching');
        liansaiHardNavigateSeason(absUrl, targetHash);
    }

    function liansaiCmpAttrEsc(val) {
        return String(val == null ? '' : val).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    }

    function liansaiSeasonCompareRowVisitKey(sid, round) {
        return String(sid || '').trim() + '@' + String(round || '').trim();
    }

    function liansaiSeasonCompareVisitedMap() {
        return liansaiSeasonCompareRowVisitedMem;
    }

    function liansaiSeasonCompareRowWasVisited(sid, round) {
        const k = liansaiSeasonCompareRowVisitKey(sid, round);
        if (!k || k === '@') return false;
        return !!liansaiSeasonCompareVisitedMap()[k];
    }

    function liansaiSeasonCompareLatestVisitTs() {
        const map = liansaiSeasonCompareVisitedMap();
        const keys = Object.keys(map);
        let maxTs = 0;
        let i;
        for (i = 0; i < keys.length; i++) {
            const t = map[keys[i]];
            if (t > maxTs) maxTs = t;
        }
        return maxTs;
    }

    /** 是否为最近一次双击打开的记录（其余显示弱化手形） */
    function liansaiSeasonCompareRowVisitIsLatest(sid, round) {
        const k = liansaiSeasonCompareRowVisitKey(sid, round);
        if (!k || k === '@') return false;
        const map = liansaiSeasonCompareVisitedMap();
        const ts = map[k];
        if (!ts) return false;
        const latest = liansaiSeasonCompareLatestVisitTs();
        return latest > 0 && ts >= latest;
    }

    function liansaiMarkSeasonCompareRowVisited(sid, round) {
        const k = liansaiSeasonCompareRowVisitKey(sid, round);
        if (!k || k === '@') return;
        const map = liansaiSeasonCompareVisitedMap();
        map[k] = Date.now();
        const keys = Object.keys(map);
        if (keys.length > LIANSAI_CMP_ROW_VISITED_MAX) {
            keys.sort(function(a, b) {
                return (map[a] || 0) - (map[b] || 0);
            });
            let i;
            for (i = 0; i < keys.length - LIANSAI_CMP_ROW_VISITED_MAX; i++) {
                delete map[keys[i]];
            }
        }
    }

    function liansaiCmpRowGoMarkHtml(past) {
        const dim = past ? ' tm500-ls-cmp-go-ico--past' : '';
        const tip = past ? '较早双击打开过' : '最近双击打开';
        return '<span class="tm500-ls-cmp-go-ico' + dim + '" role="img" title="' + tip + '">' +
            LIANSAI_CMP_GO_HAND_SVG + '</span>';
    }

    function liansaiApplyCmpRowGoMark(row) {
        if (!row) return;
        const sid = row.getAttribute('data-cmp-sid');
        const round = row.getAttribute('data-cmp-round');
        const top = row.querySelector('.tm500-ls-cmp-season-top');
        if (!liansaiSeasonCompareRowWasVisited(sid, round)) {
            row.classList.remove('tm500-ls-cmp-row-visited', 'tm500-ls-cmp-row-visited-past');
            if (top) {
                const oldIco = top.querySelector('.tm500-ls-cmp-go-ico');
                if (oldIco) oldIco.remove();
            }
            return;
        }
        const past = !liansaiSeasonCompareRowVisitIsLatest(sid, round);
        row.classList.add('tm500-ls-cmp-row-visited');
        row.classList.toggle('tm500-ls-cmp-row-visited-past', past);
        if (!top) return;
        let ico = top.querySelector('.tm500-ls-cmp-go-ico');
        if (!ico) {
            top.insertAdjacentHTML('beforeend', liansaiCmpRowGoMarkHtml(past));
            return;
        }
        ico.classList.toggle('tm500-ls-cmp-go-ico--past', past);
        ico.title = past ? '较早双击打开过' : '最近双击打开';
    }

    function syncLiansaiCmpRowGoMarks(pop) {
        if (!pop) return;
        const rows = pop.querySelectorAll('.tm500-ls-cmp-row[data-cmp-go]');
        let i;
        for (i = 0; i < rows.length; i++) {
            liansaiApplyCmpRowGoMark(rows[i]);
        }
    }

    /** 对比弹窗：新标签打开指定赛季轮次页（含轮次偏移后的实际轮次，hash 带轮次） */
    function liansaiNavigateSeasonRound(href, round) {
        const r = String(round == null ? '' : round).trim();
        if (!r) return;
        let absHref = String(href || '').trim();
        if (!absHref) return;
        try {
            absHref = new URL(absHref, location.href).href;
        } catch (eNav) { /* keep */ }
        const url = absHref.split('#')[0] + '#tm500r-' + encodeURIComponent(r);
        window.open(url, '_blank', 'noopener,noreferrer');
    }

    function tryApplyLiansaiPersistedRound() {
        if (!window.matchObj || typeof allRounds === 'undefined' || !allRounds.length) return false;
        const saved = getLiansaiPersistedRoundPreference();
        if (!saved) return true;
        const pick = liansaiResolveRoundInAllRounds(saved);
        if (!pick) return true;
        const needAjax = document.documentElement.dataset.tm500LiansaiAjaxFor !== pick;
        if (String(matchObj.num) === pick && !needAjax) {
            liansaiApplyingRound = false;
            saveLiansaiRoundPreference(pick);
            clearLiansaiPendingRound();
            return true;
        }
        if (String(matchObj.num) === pick && needAjax) {
            liansaiApplyingRound = true;
            matchObj.ajax(matchObj.num);
            document.documentElement.dataset.tm500LiansaiAjaxFor = pick;
            setTimeout(function() {
                liansaiApplyingRound = false;
                saveLiansaiRoundPreference(pick);
                clearLiansaiPendingRound();
            }, 500);
            return false;
        }
        liansaiApplyingRound = true;
        matchObj.num = pick;
        matchObj.roundPage(matchObj.num, matchObj.count, typeof roundType !== 'undefined' ? roundType : 'round');
        matchObj.ajax(matchObj.num);
        document.documentElement.dataset.tm500LiansaiAjaxFor = pick;
        ensureLiansaiSeasonButtons();
        markLiansaiRoundPicker();
        syncLiansaiRoundPopupActive();
        setTimeout(function() {
            liansaiApplyingRound = false;
            if (String(matchObj.num) === pick) {
                saveLiansaiRoundPreference(pick);
                clearLiansaiPendingRound();
            }
        }, 500);
        return String(matchObj.num) === pick;
    }

    function hookLiansaiMatchObjRun() {
        if (!window.matchObj || matchObj.__tm500RunHook) return;
        if (matchObj.__tm500RunHookEarly) {
            matchObj.__tm500RunHook = true;
            scheduleLiansaiPersistedRoundApply();
            return;
        }
        if (typeof matchObj.run !== 'function') return;
        const origRun = matchObj.run;
        matchObj.run = function() {
            const saved = getLiansaiPersistedRoundPreference();
            const pick = saved ? liansaiResolveRoundInAllRounds(saved) : '';
            if (pick) matchObj.num = pick;
            origRun.call(matchObj);
            scheduleLiansaiPersistedRoundApply();
        };
        matchObj.__tm500RunHook = true;
    }

    function scheduleLiansaiPersistedRoundApply() {
        if (document.documentElement.dataset.tm500LiansaiRoundApplyScheduled === '1') return;
        document.documentElement.dataset.tm500LiansaiRoundApplyScheduled = '1';
        let n = 0;
        const iv = setInterval(function() {
            n++;
            hookLiansaiMatchObjRoundPage();
            if (!window.matchObj) {
                if (n >= 60) clearInterval(iv);
                return;
            }
            if (!document.querySelector('#season_match_round .itm_lun')) {
                if (n >= 60) clearInterval(iv);
                return;
            }
            hookLiansaiMatchObjRun();
            const saved = getLiansaiPersistedRoundPreference();
            const done = tryApplyLiansaiPersistedRound();
            if (!saved || done || n >= 80) clearInterval(iv);
        }, 120);
    }

    /** 赛果列：0 主胜 1 平 2 客胜；-1 未结束 */
    function liansaiRowResultIndex(tr) {
        const cells = tr && tr.cells;
        if (!cells || cells.length < 5) return -1;
        const resTd = cells[4];
        if (resTd.querySelector('.lred')) return 0;
        if (resTd.querySelector('.lgreen')) return 1;
        if (resTd.querySelector('.lblue')) return 2;
        return -1;
    }

    function formatLiansaiOuzhiOddsCell(tr) {
        const oddsTd = tr.querySelector('td.itm_ouzhi');
        if (!oddsTd) return;
        const spans = oddsTd.querySelectorAll('span');
        let i;
        for (i = 0; i < spans.length && i < 3; i++) {
            const raw = String(spans[i].textContent || '').trim();
            const fmt = formatJiaozhanOddsTwoDecimals(raw);
            if (fmt !== raw) spans[i].textContent = fmt;
        }
    }

    /**
     * 与 Vue getStatsEuro1x2OutcomeStyles 一致：已赛平局灰；胜/负打出项，主客两项里更低赔蓝、更高赔橙。
     */
    function paintLiansaiOuzhiCell(tr) {
        const oddsTd = tr.querySelector('td.itm_ouzhi');
        if (!oddsTd) return;
        const spans = oddsTd.querySelectorAll('span');
        const roles = ['tm500-ls-ou-low', 'tm500-ls-ou-draw', 'tm500-ls-ou-high'];
        let i;
        for (i = 0; i < spans.length; i++) {
            spans[i].classList.remove(roles[0], roles[1], roles[2]);
        }
        if (spans.length < 3) return;
        const resIdx = liansaiRowResultIndex(tr);
        if (resIdx < 0) return;
        const win = parseFloat(String(spans[0].textContent || '').replace(/\s/g, ''));
        const lose = parseFloat(String(spans[2].textContent || '').replace(/\s/g, ''));
        if (resIdx === 1) {
            spans[1].classList.add(roles[1]);
            return;
        }
        if (resIdx === 0) {
            const high = Number.isFinite(win) && Number.isFinite(lose) && win > lose;
            spans[0].classList.add(high ? roles[2] : roles[0]);
            return;
        }
        const high = Number.isFinite(lose) && Number.isFinite(win) && lose > win;
        spans[2].classList.add(high ? roles[2] : roles[0]);
    }

    function paintLiansaiOuzhiOdds() {
        if (!isLiansaiZuqiuPage()) return;
        const rows = document.querySelectorAll('#season_match_list tbody tr');
        let i;
        for (i = 0; i < rows.length; i++) {
            formatLiansaiOuzhiOddsCell(rows[i]);
            paintLiansaiOuzhiCell(rows[i]);
        }
    }

    /** 主客欧指中较低一方：0 主 2 客；-1 无效或同赔 */
    function liansaiEuroFavSideIndex(homeOdds, awayOdds) {
        if (!isFinite(homeOdds) || !isFinite(awayOdds)) return -1;
        if (homeOdds < awayOdds) return 0;
        if (awayOdds < homeOdds) return 2;
        return -1;
    }

    /**
     * 欧赔列 / 首平末：平局=平；胜负打出时，主客胜赔更低的一方=首、更高=末。
     * 首赔条（两段）：胜负打出且主客胜赔更低一方打出=首赔；非首赔=平赔+末赔（平局或未打出低赔一方）。
     */
    function liansaiClassifyEuroOutcome(resIdx, homeOdds, awayOdds) {
        if (resIdx === 1) return 'ping';
        if (resIdx === 0) {
            if (!isFinite(homeOdds) || !isFinite(awayOdds)) return null;
            return homeOdds > awayOdds ? 'mo' : 'sheng';
        }
        if (resIdx === 2) {
            if (!isFinite(homeOdds) || !isFinite(awayOdds)) return null;
            return awayOdds > homeOdds ? 'mo' : 'sheng';
        }
        return null;
    }

    function liansaiEmptyLiansaiCompareStats() {
        return {
            win: 0, draw: 0, loss: 0, finished: 0, oddsCount: 0,
            favSheng: 0, favPing: 0, favMo: 0, favHit: 0, favMiss: 0
        };
    }

    function liansaiShoupeiNonHitCount(st) {
        return (st.favPing || 0) + (st.favMo || 0);
    }

    function liansaiSyncFavHitMissFields(out) {
        out.favHit = out.favSheng;
        out.favMiss = out.favPing + out.favMo;
    }

    function liansaiAccumulateEuroOutcomeStat(out, resIdx, homeOdds, awayOdds) {
        if (resIdx < 0) return;
        if (resIdx === 1) {
            out.oddsCount++;
            out.favPing++;
            return;
        }
        const cls = liansaiClassifyEuroOutcome(resIdx, homeOdds, awayOdds);
        if (!cls || cls === 'ping') return;
        out.oddsCount++;
        if (cls === 'sheng') out.favSheng++;
        else out.favMo++;
    }

    function liansaiRowEuroOutcomeClass(tr) {
        const resIdx = liansaiRowResultIndex(tr);
        if (resIdx < 0) return null;
        const oddsTd = tr.querySelector('td.itm_ouzhi');
        if (!oddsTd) return resIdx === 1 ? 'ping' : null;
        const spans = oddsTd.querySelectorAll('span');
        if (spans.length < 3) return resIdx === 1 ? 'ping' : null;
        const home = parseFloat(String(spans[0].textContent || '').replace(/\s/g, ''));
        const away = parseFloat(String(spans[2].textContent || '').replace(/\s/g, ''));
        return liansaiClassifyEuroOutcome(resIdx, home, away);
    }

    function liansaiRowEuroFavSideIdx(tr) {
        const oddsTd = tr.querySelector('td.itm_ouzhi');
        if (!oddsTd) return -1;
        const spans = oddsTd.querySelectorAll('span');
        if (spans.length < 3) return -1;
        const home = parseFloat(String(spans[0].textContent || '').replace(/\s/g, ''));
        const draw = parseFloat(String(spans[1].textContent || '').replace(/\s/g, ''));
        const away = parseFloat(String(spans[2].textContent || '').replace(/\s/g, ''));
        if (!isFinite(home) || !isFinite(draw) || !isFinite(away)) return -1;
        return liansaiEuroFavSideIndex(home, away);
    }

    function liansaiRowMatchesBarFilter(tr, filter) {
        if (!filter) return true;
        const resIdx = liansaiRowResultIndex(tr);
        if (filter.group === 'first') {
            const cls = liansaiRowEuroOutcomeClass(tr);
            if (!cls) return false;
            if (filter.key === 'hit') return cls === 'sheng';
            if (filter.key === 'miss') return cls === 'ping' || cls === 'mo';
            return true;
        }
        if (filter.group === 'fav') {
            if (resIdx < 0) return false;
            const cls = liansaiRowEuroOutcomeClass(tr);
            if (!cls) return false;
            if (filter.key === 'sheng' || filter.key === 'hit') return cls === 'sheng';
            if (filter.key === 'ping') return cls === 'ping';
            if (filter.key === 'mo') return cls === 'mo';
            if (filter.key === 'miss') return cls !== 'sheng';
        }
        return true;
    }

    function syncLiansaiRoundBarFilterUi() {
        const box = document.getElementById('tm500-ls-round-stats');
        if (!box) return;
        const f = liansaiRoundBarFilter;
        const segs = box.querySelectorAll('[data-tm500-filter-group]');
        let i;
        for (i = 0; i < segs.length; i++) {
            const seg = segs[i];
            const on = !!(f && seg.dataset.tm500FilterGroup === f.group && seg.dataset.tm500FilterKey === f.key);
            seg.classList.toggle('tm500-ls-bar-on', on);
        }
    }

    function liansaiReadEuroLeg(tr, leg) {
        const td = tr.querySelector('td.itm_ouzhi');
        if (!td) return null;
        const spans = td.querySelectorAll('span');
        const idx = leg === 'a' ? 2 : leg === 'd' ? 1 : 0;
        if (spans.length <= idx) return null;
        const n = parseFloat(String(spans[idx].textContent || '').replace(/\s/g, ''));
        return Number.isFinite(n) && n > 1 ? n : null;
    }

    function liansaiEuroFirstLegsFromOdds(home, draw, away) {
        const legs = ['h', 'd', 'a'];
        const vals = [home, draw, away];
        const entries = [];
        let i;
        for (i = 0; i < legs.length; i++) {
            const odds = vals[i];
            if (odds != null && isFinite(odds) && odds > 1) {
                entries.push({ leg: legs[i], odds: odds });
            }
        }
        if (!entries.length) return [];
        let min = entries[0].odds;
        for (i = 1; i < entries.length; i++) {
            if (entries[i].odds < min) min = entries[i].odds;
        }
        const out = [];
        for (i = 0; i < entries.length; i++) {
            if (entries[i].odds === min) out.push(entries[i].leg);
        }
        return out;
    }

    function liansaiRowEuroFirstLegs(tr) {
        const h = liansaiReadEuroLeg(tr, 'h');
        const d = liansaiReadEuroLeg(tr, 'd');
        const a = liansaiReadEuroLeg(tr, 'a');
        return liansaiEuroFirstLegsFromOdds(h, d, a);
    }

    function liansaiMatchKickoffKey(tr) {
        const td = tr.querySelector('td.td_time');
        return td ? String(td.textContent || '').trim() : '';
    }

    function liansaiRowPassesTableFilters(tr) {
        if (!liansaiRowMatchesBarFilter(tr, liansaiRoundBarFilter)) return false;
        if (liansaiEuroOddsFirstLegFilter) {
            const fl = liansaiRowEuroFirstLegs(tr);
            if (fl.indexOf(liansaiEuroOddsFirstLegFilter) < 0) return false;
        }
        return true;
    }

    function isLiansaiEuroOddsDirectionSortActive(order) {
        return !!(liansaiEuroOddsSort && liansaiEuroOddsSort.leg === 'h' && liansaiEuroOddsSort.order === order);
    }

    function syncLiansaiEuroOddsSortUi() {
        const btns = document.querySelectorAll('#season_match_list .tm500-ls-euro-sort');
        let i;
        for (i = 0; i < btns.length; i++) {
            const btn = btns[i];
            const order = btn.getAttribute('data-sort');
            const contextLeg = order === 'ascend' ? 'h' : 'a';
            const active = isLiansaiEuroOddsDirectionSortActive(order);
            const firstOnly = liansaiEuroOddsFirstLegFilter === contextLeg;
            btn.classList.toggle('tm500-ls-euro-sort--active', active);
            btn.classList.toggle('tm500-ls-euro-sort--first', firstOnly);
            const side = contextLeg === 'h' ? '主胜' : '客胜';
            const dir = order === 'ascend' ? '升序' : '降序';
            if (firstOnly) {
                btn.title = '只显示' + side + '为首赔，并按' + side + '赔升序；再右击恢复全部';
            } else if (active) {
                btn.title = '当前按主胜赔' + dir + '，再点取消';
            } else {
                btn.title = '按主胜赔' + dir + '。右击：升序且只留' + side + '首赔';
            }
        }
    }

    function resortLiansaiMatchTable() {
        if (liansaiMatchListObsLock) return;
        const tbody = document.querySelector('#season_match_list tbody');
        if (!tbody) return;
        const rows = Array.prototype.slice.call(tbody.querySelectorAll(':scope > tr'));
        const sort = liansaiEuroOddsSort;
        rows.sort(function(a, b) {
            if (sort) {
                const leg = sort.leg || 'h';
                const dir = sort.order === 'descend' ? -1 : 1;
                const va = liansaiReadEuroLeg(a, leg);
                const vb = liansaiReadEuroLeg(b, leg);
                if (va == null && vb == null) {
                    return liansaiMatchKickoffKey(a).localeCompare(liansaiMatchKickoffKey(b));
                }
                if (va == null) return 1;
                if (vb == null) return -1;
                if (va !== vb) return (va - vb) * dir;
            }
            return liansaiMatchKickoffKey(a).localeCompare(liansaiMatchKickoffKey(b));
        });
        let i;
        let needMove = false;
        const live = tbody.children;
        for (i = 0; i < rows.length; i++) {
            if (live[i] !== rows[i]) {
                needMove = true;
                break;
            }
        }
        liansaiMatchListObsLock = true;
        try {
            if (needMove) {
                for (i = 0; i < rows.length; i++) tbody.appendChild(rows[i]);
            }
            applyLiansaiRoundTableFilter();
            syncLiansaiEuroOddsSortUi();
        } finally {
            liansaiMatchListObsLock = false;
        }
    }

    function clearLiansaiEuroOddsSortAndFilter() {
        liansaiEuroOddsSort = null;
        liansaiEuroOddsFirstLegFilter = null;
        syncLiansaiEuroOddsSortUi();
    }

    function handleLiansaiEuroOddsSortClick(order) {
        if (order !== 'ascend' && order !== 'descend') return;
        if (isLiansaiEuroOddsDirectionSortActive(order)) {
            liansaiEuroOddsSort = null;
        } else {
            if (liansaiEuroOddsFirstLegFilter && liansaiEuroOddsFirstLegFilter !== 'h') {
                liansaiEuroOddsFirstLegFilter = null;
            }
            liansaiEuroOddsSort = { order: order, leg: 'h' };
        }
        resortLiansaiMatchTable();
    }

    function handleLiansaiEuroOddsSortContextMenu(e, leg) {
        if (leg !== 'h' && leg !== 'a') return;
        e.preventDefault();
        e.stopPropagation();
        if (liansaiEuroOddsFirstLegFilter === leg) {
            liansaiEuroOddsFirstLegFilter = null;
        } else {
            liansaiEuroOddsFirstLegFilter = leg;
            liansaiEuroOddsSort = { order: 'ascend', leg: leg };
        }
        resortLiansaiMatchTable();
    }

    function ensureLiansaiOuzhiThSort() {
        if (!isLiansaiZuqiuPage()) return;
        const ths = document.querySelectorAll('#season_match_list thead th');
        let th = null;
        let i;
        for (i = 0; i < ths.length; i++) {
            const t = String(ths[i].textContent || '').replace(/\s/g, '');
            if (t.indexOf('平均欧指') !== -1 || t.indexOf('平均欧赔') !== -1) {
                th = ths[i];
                break;
            }
        }
        if (!th) return;
        if (th.querySelector('.tm500-ls-euro-th')) {
            syncLiansaiEuroOddsSortUi();
            return;
        }
        th.innerHTML =
            '<span class="tm500-ls-euro-th">' +
            '<span class="tm500-ls-euro-th-lbl">平均欧指</span>' +
            '<span class="tm500-ls-euro-sorts">' +
            '<button type="button" class="tm500-ls-euro-sort tm500-ls-euro-sort--h" data-sort="ascend" aria-label="主胜赔升序">' +
            LIANSAI_EURO_SORT_SVG_UP + '</button>' +
            '<button type="button" class="tm500-ls-euro-sort tm500-ls-euro-sort--a" data-sort="descend" aria-label="主胜赔降序">' +
            LIANSAI_EURO_SORT_SVG_DOWN + '</button>' +
            '</span></span>';
        syncLiansaiEuroOddsSortUi();
    }

    function ensureLiansaiOuzhiSortHostEvents() {
        const table = document.getElementById('season_match_list');
        if (!table || table.dataset.tm500EuroSort === '1') return;
        table.dataset.tm500EuroSort = '1';
        table.addEventListener('click', function(e) {
            const btn = e.target && e.target.closest ? e.target.closest('.tm500-ls-euro-sort') : null;
            if (!btn) return;
            e.preventDefault();
            e.stopPropagation();
            handleLiansaiEuroOddsSortClick(btn.getAttribute('data-sort'));
        }, true);
        table.addEventListener('contextmenu', function(e) {
            const btn = e.target && e.target.closest ? e.target.closest('.tm500-ls-euro-sort') : null;
            if (!btn) return;
            const order = btn.getAttribute('data-sort');
            const leg = order === 'ascend' ? 'h' : 'a';
            handleLiansaiEuroOddsSortContextMenu(e, leg);
        }, true);
    }

    function applyLiansaiRoundTableFilter() {
        if (!isLiansaiZuqiuPage()) return;
        const rows = document.querySelectorAll('#season_match_list tbody tr');
        let i;
        for (i = 0; i < rows.length; i++) {
            rows[i].style.display = liansaiRowPassesTableFilters(rows[i]) ? '' : 'none';
        }
        syncLiansaiRoundBarFilterUi();
        syncLiansaiEuroOddsSortUi();
    }

    function clearLiansaiRoundBarFilter() {
        liansaiRoundBarFilter = null;
        applyLiansaiRoundTableFilter();
    }

    function ensureLiansaiRoundStatsBarClick() {
        const box = document.getElementById('tm500-ls-round-stats');
        if (!box || box.dataset.tm500BarFilterClick === '1') return;
        box.dataset.tm500BarFilterClick = '1';
        box.addEventListener('click', function(e) {
            const seg = e.target && e.target.closest ? e.target.closest('[data-tm500-filter-group]') : null;
            if (!seg) return;
            e.preventDefault();
            e.stopPropagation();
            const group = seg.getAttribute('data-tm500-filter-group') || '';
            const key = seg.getAttribute('data-tm500-filter-key') || '';
            if (!group || !key) return;
            if (liansaiRoundBarFilter && liansaiRoundBarFilter.group === group && liansaiRoundBarFilter.key === key) {
                liansaiRoundBarFilter = null;
            } else {
                liansaiRoundBarFilter = { group: group, key: key };
            }
            applyLiansaiRoundTableFilter();
        });
    }

    function computeLiansaiCurrentRoundStats() {
        const out = liansaiEmptyLiansaiCompareStats();
        const rows = document.querySelectorAll('#season_match_list tbody tr');
        let i;
        for (i = 0; i < rows.length; i++) {
            const tr = rows[i];
            const resIdx = liansaiRowResultIndex(tr);
            if (resIdx < 0) continue;
            out.finished++;
            if (resIdx === 0) out.win++;
            else if (resIdx === 1) out.draw++;
            else out.loss++;
            const oddsTd = tr.querySelector('td.itm_ouzhi');
            let home = NaN;
            let away = NaN;
            if (oddsTd) {
                const spans = oddsTd.querySelectorAll('span');
                if (spans.length >= 3) {
                    home = parseFloat(String(spans[0].textContent || '').replace(/\s/g, ''));
                    away = parseFloat(String(spans[2].textContent || '').replace(/\s/g, ''));
                }
            }
            liansaiAccumulateEuroOutcomeStat(out, resIdx, home, away);
        }
        liansaiSyncFavHitMissFields(out);
        return out;
    }

    function liansaiRoundStatsBarSegments(counts, colors, labels, filterGroup, filterKeys) {
        const total = counts.reduce(function(a, b) { return a + b; }, 0);
        if (total <= 0) return [];
        const parts = [];
        let i;
        for (i = 0; i < counts.length; i++) {
            if (counts[i] <= 0) continue;
            const pct = Math.max(0.5, (counts[i] * 100) / total);
            parts.push({
                pct: pct,
                count: counts[i],
                cls: colors[i],
                filterGroup: filterGroup,
                filterKey: filterKeys[i],
                title: labels[i] + ' ' + counts[i] + '/' + total + '（' + Math.round(counts[i] * 100 / total) + '%）\n点击筛选下方表格；再点取消'
            });
        }
        return parts;
    }

    function liansaiRoundStatsBarHtml(parts) {
        if (!parts.length) {
            return '<span class="tm500-ls-bar-empty"></span>';
        }
        let html = '';
        let i;
        for (i = 0; i < parts.length; i++) {
            const p = parts[i];
            html += '<span class="tm500-ls-bar-seg ' + p.cls + '" style="width:' + p.pct.toFixed(2) + '%"' +
                ' data-tm500-filter-group="' + p.filterGroup + '" data-tm500-filter-key="' + p.filterKey + '"' +
                ' title="' + String(p.title).replace(/"/g, '&quot;') + '">' +
                '<span class="tm500-ls-bar-num">' + p.count + '</span></span>';
        }
        return html;
    }

    function liansaiCompareBarSegTitle(label, count, total) {
        const pct = total > 0 ? Math.round((count * 100) / total) : 0;
        return (label ? label + ' ' : '') + count + '/' + total + '（' + pct + '%）';
    }

    function liansaiCompareBarHtml(counts, colorCls, labels) {
        const total = counts.reduce(function(a, b) { return a + b; }, 0);
        if (total <= 0) {
            return '<span class="tm500-ls-bar-empty"></span>';
        }
        let html = '';
        let i;
        for (i = 0; i < counts.length; i++) {
            if (counts[i] <= 0) continue;
            const pct = Math.max(0.5, (counts[i] * 100) / total);
            const lbl = labels && labels[i] ? labels[i] : '';
            const tip = liansaiCompareBarSegTitle(lbl, counts[i], total);
            html += '<span class="tm500-ls-bar-seg ' + colorCls[i] + '" style="width:' + pct.toFixed(2) + '%"' +
                ' title="' + String(tip).replace(/"/g, '&quot;') + '">' +
                '<span class="tm500-ls-bar-num">' + counts[i] + '</span></span>';
        }
        return html;
    }

    function liansaiNormalizeMatchList(data) {
        if (Array.isArray(data)) return data;
        if (data && Array.isArray(data.list)) return data.list;
        if (data && Array.isArray(data.data)) return data.data;
        return [];
    }

    function computeLiansaiStatsFromMatchList(list) {
        const out = liansaiEmptyLiansaiCompareStats();
        if (!list || !list.length) return out;
        let i;
        for (i = 0; i < list.length; i++) {
            const m = list[i];
            if (!m || m.status != 5) continue;
            const hs = parseInt(m.hscore, 10);
            const gs = parseInt(m.gscore, 10);
            if (!isFinite(hs) || !isFinite(gs)) continue;
            out.finished++;
            let resIdx = -1;
            if (hs > gs) resIdx = 0;
            else if (hs === gs) resIdx = 1;
            else resIdx = 2;
            if (resIdx === 0) out.win++;
            else if (resIdx === 1) out.draw++;
            else out.loss++;
            const w = parseFloat(m.win);
            const l = parseFloat(m.lost);
            liansaiAccumulateEuroOutcomeStat(out, resIdx, w, l);
        }
        liansaiSyncFavHitMissFields(out);
        return out;
    }

    function liansaiStatsFromCurrentDomIfRound(sid, round) {
        const curSid = (typeof seasonId !== 'undefined') ? String(seasonId) : '';
        const curRound = (window.matchObj && matchObj.num != null) ? String(matchObj.num) : '';
        if (!curSid || String(sid) !== curSid) return null;
        if (String(round) !== curRound) return null;
        const domSt = computeLiansaiCurrentRoundStats();
        return domSt.finished > 0 ? domSt : null;
    }

    function liansaiParseGetmatchJsonBody(text) {
        const t = String(text || '').replace(/^\uFEFF/, '').trim();
        if (!t) return [];
        const data = JSON.parse(t);
        return liansaiNormalizeMatchList(data);
    }

    function liansaiFetchLiansaiText(relPath) {
        const url = String(relPath || '').indexOf('http') === 0 ?
            relPath : (String(relPath).charAt(0) === '/' ? relPath : '/' + relPath);
        return new Promise(function(resolve, reject) {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', url, true);
            xhr.withCredentials = true;
            try {
                xhr.setRequestHeader('Accept', 'text/html, */*; q=0.8');
                xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
            } catch (eHdr) { /* ignore */ }
            xhr.onreadystatechange = function() {
                if (xhr.readyState !== 4) return;
                if (xhr.status >= 200 && xhr.status < 300) {
                    resolve(xhr.responseText || '');
                    return;
                }
                reject(new Error('http:' + xhr.status));
            };
            xhr.onerror = function() {
                reject(new Error('network'));
            };
            xhr.send(null);
        });
    }

    function liansaiParseLeagueStageIdFromJifenHtml(html) {
        const tabs = [];
        const re = /<a\s[^>]*class="[^"]*\bltab_btn\b[^"]*"[^>]*>/gi;
        let m;
        while ((m = re.exec(html))) {
            const tag = m[0];
            const hid = tag.match(/href="\/zuqiu-\d+\/jifen-(\d+)\/"/i);
            const did = tag.match(/data-id="(\d+)"/i);
            const stid = (did && did[1]) || (hid && hid[1]);
            if (!stid) continue;
            const close = html.indexOf('</a>', m.index);
            const inner = close > m.index ? html.slice(m.index + tag.length, close) : '';
            const label = inner.replace(/<[^>]+>/g, '').replace(/\s/g, '');
            if (!label || label.indexOf('赛制') !== -1) continue;
            tabs.push({ stid: stid, label: label });
        }
        let i;
        for (i = 0; i < tabs.length; i++) {
            if (tabs[i].label === '联赛') return tabs[i].stid;
        }
        for (i = 0; i < tabs.length; i++) {
            if (/联赛/.test(tabs[i].label) &&
                !/附加|保级|杯|预选|淘汰/.test(tabs[i].label)) {
                return tabs[i].stid;
            }
        }
        if (tabs.length === 1) return tabs[0].stid;
        return tabs.length ? tabs[0].stid : '';
    }

    function liansaiDiscoverLeagueStageId(sid) {
        const sidStr = String(sid);
        const homePath = '/zuqiu-' + sidStr + '/';
        return liansaiFetchLiansaiText(homePath).then(function(html) {
            const jm = html.match(new RegExp('/zuqiu-' + sidStr + '/jifen-(\\d+)/'));
            if (!jm) return '';
            const jifenPath = '/zuqiu-' + sidStr + '/jifen-' + jm[1] + '/';
            return liansaiFetchLiansaiText(jifenPath).then(function(jhtml) {
                return liansaiParseLeagueStageIdFromJifenHtml(jhtml);
            });
        });
    }

    function liansaiEnsureLeagueStageId(sid) {
        const key = String(sid);
        if (Object.prototype.hasOwnProperty.call(liansaiSeasonLeagueStageCache, key)) {
            return Promise.resolve(liansaiSeasonLeagueStageCache[key]);
        }
        if (liansaiSeasonStageFetchCache[key]) return liansaiSeasonStageFetchCache[key];
        const p = liansaiDiscoverLeagueStageId(key).then(function(stid) {
            liansaiSeasonLeagueStageCache[key] = stid ? String(stid) : '';
            delete liansaiSeasonStageFetchCache[key];
            return liansaiSeasonLeagueStageCache[key];
        }).catch(function() {
            liansaiSeasonLeagueStageCache[key] = '';
            delete liansaiSeasonStageFetchCache[key];
            return '';
        });
        liansaiSeasonStageFetchCache[key] = p;
        return p;
    }

    function liansaiRoundAjaxParam(round) {
        const roundStr = String(round).trim();
        return /^\d+$/.test(roundStr) ? parseInt(roundStr, 10) : roundStr;
    }

    function liansaiGetmatchAjaxParams(sid, round) {
        const sidN = parseInt(String(sid), 10);
        return {
            sid: isFinite(sidN) ? sidN : String(sid),
            round: liansaiRoundAjaxParam(round)
        };
    }

    function liansaiScoreGetmatchAjaxParams(stid, round) {
        const stidN = parseInt(String(stid), 10);
        return {
            stid: isFinite(stidN) ? stidN : String(stid),
            round: liansaiRoundAjaxParam(round)
        };
    }

    function liansaiXhrGetmatchUrl(path, query) {
        return new Promise(function(resolve, reject) {
            const q = path + '?' + query + '&_=' + Date.now();
            const xhr = new XMLHttpRequest();
            xhr.open('GET', q, true);
            xhr.withCredentials = true;
            try {
                xhr.setRequestHeader('Accept', 'application/json, text/javascript, */*; q=0.01');
                xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
            } catch (eHdr) { /* ignore */ }
            xhr.onreadystatechange = function() {
                if (xhr.readyState !== 4) return;
                if (xhr.status >= 200 && xhr.status < 300) {
                    try {
                        resolve(liansaiParseGetmatchJsonBody(xhr.responseText));
                    } catch (err) {
                        reject(err);
                    }
                    return;
                }
                reject(new Error('http:' + xhr.status));
            };
            xhr.onerror = function() {
                reject(new Error('network'));
            };
            xhr.send(null);
        });
    }

    function liansaiJqueryGetmatchJson(apiPath, params) {
        const $ = window.jQuery;
        if (!$ || typeof $.getJSON !== 'function') return null;
        return new Promise(function(resolve, reject) {
            let settled = false;
            function doneOk(data) {
                if (settled) return;
                settled = true;
                try {
                    resolve(liansaiNormalizeMatchList(data));
                } catch (err) {
                    reject(err);
                }
            }
            function doneErr() {
                if (settled) return;
                settled = true;
                reject(new Error('jq'));
            }
            let jqXhr;
            try {
                jqXhr = $.getJSON(apiPath, params, doneOk);
            } catch (ex) {
                doneErr();
                return;
            }
            if (jqXhr && typeof jqXhr.error === 'function') {
                jqXhr.error(doneErr);
            } else if (jqXhr && typeof jqXhr.fail === 'function') {
                jqXhr.fail(doneErr);
            }
        });
    }

    function liansaiGetmatchJsonPreferJq(apiPath, params, xhrQuery) {
        const jq = liansaiJqueryGetmatchJson(apiPath, params);
        if (jq) {
            return jq.catch(function() {
                return liansaiXhrGetmatchUrl(apiPath, xhrQuery);
            });
        }
        return liansaiXhrGetmatchUrl(apiPath, xhrQuery);
    }

    function liansaiBuildQuery(params) {
        const keys = Object.keys(params);
        let i;
        let q = '';
        for (i = 0; i < keys.length; i++) {
            if (i) q += '&';
            q += encodeURIComponent(keys[i]) + '=' + encodeURIComponent(String(params[keys[i]]));
        }
        return q;
    }

    function liansaiFetchMatchSeasonGetmatchJson(sid, round) {
        const params = liansaiGetmatchAjaxParams(sid, round);
        return liansaiGetmatchJsonPreferJq(
            '/index.php?c=match&a=getmatch',
            params,
            liansaiBuildQuery(params)
        );
    }

    function liansaiFetchScoreStageGetmatchJson(stid, round) {
        const params = liansaiScoreGetmatchAjaxParams(stid, round);
        return liansaiGetmatchJsonPreferJq(
            '/index.php?c=score&a=getmatch',
            params,
            liansaiBuildQuery(params)
        );
    }

    /** 优先积分榜联赛 stage 的 getmatch（与 jifen 页一致），避免误取附加赛。 */
    function liansaiFetchRoundMatchesJson(sid, round) {
        return liansaiEnsureLeagueStageId(sid).then(function(stageId) {
            if (stageId) {
                return liansaiFetchScoreStageGetmatchJson(stageId, round).catch(function() {
                    return liansaiFetchMatchSeasonGetmatchJson(sid, round);
                });
            }
            return liansaiFetchMatchSeasonGetmatchJson(sid, round);
        });
    }

    function getLiansaiCompareSeasonList() {
        const bar = document.querySelector('#season_match_round > .tm500-ls-seasons');
        if (bar && bar.dataset.tm500SeasonsJson) {
            try {
                const cached = JSON.parse(bar.dataset.tm500SeasonsJson);
                if (Array.isArray(cached) && cached.length) {
                    const btns = bar.querySelectorAll('button');
                    let i;
                    for (i = 0; i < cached.length && i < btns.length; i++) {
                        const btn = btns[i];
                        if (btn.dataset.sid) cached[i].sid = btn.dataset.sid;
                        const lbl = (btn.textContent || '').trim();
                        if (lbl) cached[i].label = lbl;
                        cached[i].current = btn.classList.contains('tm500-on');
                    }
                    return cached;
                }
            } catch (eJson) { /* fall through */ }
        }
        return parseLiansaiSeasonShortcuts().slice().reverse();
    }

    function liansaiSumCompareStats(rows) {
        const tot = liansaiEmptyLiansaiCompareStats();
        if (!rows || !rows.length) return tot;
        let i;
        for (i = 0; i < rows.length; i++) {
            const st = rows[i].st;
            if (!st) continue;
            tot.win += st.win;
            tot.draw += st.draw;
            tot.loss += st.loss;
            tot.favSheng += st.favSheng || 0;
            tot.favPing += st.favPing || 0;
            tot.favMo += st.favMo || 0;
            tot.finished += st.finished;
            tot.oddsCount += st.oddsCount;
        }
        liansaiSyncFavHitMissFields(tot);
        return tot;
    }

    function liansaiParseKickoffDayMs(text) {
        const t = String(text || '').trim();
        const m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (!m) return NaN;
        return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10)).getTime();
    }

    function liansaiCmpPad2(n) {
        return n < 10 ? '0' + n : String(n);
    }

    function liansaiFormatCmpDayMd(ms) {
        const d = new Date(ms);
        return liansaiCmpPad2(d.getMonth() + 1) + '.' + liansaiCmpPad2(d.getDate());
    }

    function liansaiFormatCmpDateSpan(minMs, maxMs) {
        if (!isFinite(minMs) || !isFinite(maxMs)) return '';
        if (minMs > maxMs) {
            const swap = minMs;
            minMs = maxMs;
            maxMs = swap;
        }
        if (minMs === maxMs) {
            return liansaiFormatCmpDayMd(minMs);
        }
        return liansaiFormatCmpDayMd(minMs) + '~' + liansaiFormatCmpDayMd(maxMs);
    }

    function liansaiFormatCmpDateSpanDash(minMs, maxMs) {
        const s = liansaiFormatCmpDateSpan(minMs, maxMs);
        return s ? s.replace(/~/g, '-') : '';
    }

    function liansaiCmpFullDateTitle(minMs, maxMs) {
        if (!isFinite(minMs) || !isFinite(maxMs)) return '';
        const f = function(ms) {
            const d = new Date(ms);
            return d.getFullYear() + '-' + liansaiCmpPad2(d.getMonth() + 1) + '-' + liansaiCmpPad2(d.getDate());
        };
        if (minMs === maxMs) return f(minMs);
        return f(minMs) + ' ~ ' + f(maxMs);
    }

    /** 单轮场次应集中在短窗口内；剔除跨度上离群的延期场，避免 12 月~翌年 3 月误并。 */
    function liansaiKickoffRangeFromDayMsList(days) {
        if (!days || !days.length) return { minMs: NaN, maxMs: NaN };
        const sorted = days.slice().sort(function(a, b) { return a - b; });
        const oneDay = 24 * 60 * 60 * 1000;
        const maxRoundSpan = 16 * oneDay;
        const clusterWin = 10 * oneDay;
        const lo = 0;
        const hi = sorted.length - 1;
        const fullSpan = sorted[hi] - sorted[lo];
        if (fullSpan <= maxRoundSpan) {
            return { minMs: sorted[lo], maxMs: sorted[hi] };
        }
        let bestI = 0;
        let bestJ = 0;
        let bestCnt = 0;
        let i;
        let j;
        for (i = 0; i < sorted.length; i++) {
            j = i;
            while (j + 1 < sorted.length && sorted[j + 1] - sorted[i] <= clusterWin) {
                j++;
            }
            const cnt = j - i + 1;
            if (cnt > bestCnt || (cnt === bestCnt && sorted[j] - sorted[i] < sorted[bestJ] - sorted[bestI])) {
                bestCnt = cnt;
                bestI = i;
                bestJ = j;
            }
        }
        return { minMs: sorted[bestI], maxMs: sorted[bestJ] };
    }

    function liansaiCollectKickoffDaysFromMatchList(list) {
        const days = [];
        if (!list || !list.length) return days;
        let i;
        for (i = 0; i < list.length; i++) {
            const ms = liansaiParseKickoffDayMs(list[i] && list[i].stime);
            if (isFinite(ms)) days.push(ms);
        }
        return days;
    }

    function liansaiRoundKickoffRangeFromMatchList(list) {
        return liansaiKickoffRangeFromDayMsList(liansaiCollectKickoffDaysFromMatchList(list));
    }

    function liansaiRoundKickoffRangeFromCurrentTable() {
        const rows = document.querySelectorAll('#season_match_list tbody tr');
        const days = [];
        let i;
        for (i = 0; i < rows.length; i++) {
            const td = rows[i].querySelector('td.td_time');
            const ms = liansaiParseKickoffDayMs(td ? td.textContent : '');
            if (isFinite(ms)) days.push(ms);
        }
        return liansaiKickoffRangeFromDayMsList(days);
    }

    function liansaiSeasonCompareRoundShiftMap() {
        try {
            const raw = localStorage.getItem(LIANSAI_CMP_ROUND_SHIFT_KEY);
            if (raw) {
                const o = JSON.parse(raw);
                if (o && typeof o === 'object') return o;
            }
        } catch (eShift) { /* ignore */ }
        return Object.create(null);
    }

    function liansaiSeasonCompareRoundShift(sid) {
        if (!sid) return 0;
        const map = liansaiSeasonCompareRoundShiftMap();
        const n = parseInt(map[String(sid)], 10);
        if (!isFinite(n)) return 0;
        return Math.max(-2, Math.min(2, n));
    }

    function liansaiSetSeasonCompareRoundShift(sid, shift) {
        if (!sid) return;
        const map = liansaiSeasonCompareRoundShiftMap();
        const n = Math.max(-2, Math.min(2, parseInt(shift, 10) || 0));
        if (n) map[String(sid)] = n;
        else delete map[String(sid)];
        try {
            localStorage.setItem(LIANSAI_CMP_ROUND_SHIFT_KEY, JSON.stringify(map));
        } catch (eSet) { /* ignore */ }
    }

    function liansaiReloadSeasonCompareIfOpen() {
        const pop = document.getElementById('tm500-ls-season-cmp-pop');
        if (pop && pop.dataset.round) loadLiansaiSeasonCompareData(pop.dataset.round);
    }

    function liansaiBumpSeasonCompareRoundShift(sid, delta) {
        const next = liansaiSeasonCompareRoundShift(sid) + delta;
        liansaiSetSeasonCompareRoundShift(sid, next);
        liansaiReloadSeasonCompareIfOpen();
    }

    function liansaiSeasonCompareEffectiveRound(displayRound, shift) {
        const base = liansaiResolveRoundForSeasonCompare(displayRound);
        const off = parseInt(shift, 10);
        if (!off || !isFinite(off)) return base;
        if (typeof allRounds === 'undefined' || !allRounds.length) return base;
        let idx = -1;
        let i;
        for (i = 0; i < allRounds.length; i++) {
            if (String(allRounds[i]) === String(base)) {
                idx = i;
                break;
            }
        }
        if (idx < 0) return base;
        idx += off;
        if (idx < 0) idx = 0;
        if (idx >= allRounds.length) idx = allRounds.length - 1;
        return String(allRounds[idx]);
    }

    function liansaiMarkSeasonCompareDateOutliers(rows) {
        if (!rows || rows.length < 2) return;
        const mids = [];
        let i;
        for (i = 0; i < rows.length; i++) {
            const rg = rows[i].dateRange;
            if (!rg || !isFinite(rg.minMs) || !isFinite(rg.maxMs)) continue;
            rows[i].midMs = (rg.minMs + rg.maxMs) / 2;
            mids.push(rows[i].midMs);
        }
        if (mids.length < 2) return;
        mids.sort(function(a, b) { return a - b; });
        const median = mids[Math.floor(mids.length / 2)];
        const dayMs = 86400000;
        for (i = 0; i < rows.length; i++) {
            if (!isFinite(rows[i].midMs)) continue;
            const diffDays = Math.abs(rows[i].midMs - median) / dayMs;
            rows[i].dateOutlier = diffDays >= 2.4;
        }
    }

    function liansaiSeasonCompareRowHtml(seasonLabel, st, rowExtraCls, dateLabel, dateTitle, meta) {
        const favBar = liansaiCompareBarHtml(
            [st.favSheng, st.favPing, st.favMo],
            ['tm500-ls-sg-fav', 'tm500-ls-sg-draw', 'tm500-ls-sg-upset'],
            ['首', '平', '末']
        );
        const shouNon = liansaiShoupeiNonHitCount(st);
        const firstBar = liansaiCompareBarHtml(
            [st.favSheng, shouNon],
            ['tm500-ls-sg-fav', 'tm500-ls-sg-upset'],
            ['首赔', '非首赔']
        );
        const favTip = st.oddsCount
            ? ('首' + st.favSheng + ' 平' + st.favPing + ' 末' + st.favMo +
            '（欧指列首平末；' + st.oddsCount + '场）')
            : '暂无欧指';
        const firstTip = st.oddsCount
            ? ('首赔' + st.favSheng + ' 非首赔' + shouNon +
            '（含平赔' + st.favPing + '、末赔' + st.favMo +
            '；主客胜赔更低打出=首赔；' + st.oddsCount + '场）')
            : '暂无欧指';
        const seaTip = st.finished
            ? ('已赛' + st.finished + '场')
            : '该轮暂无已赛';
        meta = meta || {};
        const roundShift = meta.roundShift || 0;
        const effRound = meta.effRound ? String(meta.effRound) : '';
        const seasonSid = meta.seasonSid ? String(meta.seasonSid) : '';
        let rowCls = 'tm500-ls-cmp-row' + (rowExtraCls ? ' ' + rowExtraCls : '');
        if (roundShift) rowCls += ' tm500-ls-cmp-row-shift';
        const seaCls = seasonLabel === '合计' ? ' tm500-ls-cmp-season-total' : '';
        const dateTxt = dateLabel ? String(dateLabel).trim() : '';
        let dateTip = dateTitle ? String(dateTitle) : '该轮赛程日期';
        if (roundShift && effRound) {
            dateTip = '表头第' + (meta.displayRound || '') + '轮；本季取第' + effRound +
                '轮赛程（偏移' + (roundShift > 0 ? '+' : '') + roundShift + '）。' + dateTip;
        }
        let dateCls = 'tm500-ls-cmp-date';
        if (roundShift) dateCls += ' tm500-ls-cmp-date-shift';
        if (meta.dateOutlier) dateCls += ' tm500-ls-cmp-date-outlier';
        const dateHtml = dateTxt
            ? '<span class="' + dateCls + '" title="' +
            dateTip.replace(/"/g, '&quot;') + '">' + dateTxt + '</span>'
            : '';
        let shiftBadge = '';
        if (roundShift) {
            const badgeTip = ('相对表头取第' + (effRound || '?') + '轮；左键−1 / 右键+1 / 双击恢复')
                .replace(/"/g, '&quot;');
            shiftBadge = '<span class="tm500-ls-cmp-shift-badge" title="' + badgeTip + '">' +
                (roundShift > 0 ? '+' : '') + roundShift + '</span>';
        }
        const lblTip = seasonSid
            ? '左键 −1 轮 / 右键 +1 轮 / 双击恢复（相对上方表头轮次）'
            : '';
        const lblAttr = seasonSid
            ? ' data-cmp-sid="' + seasonSid.replace(/"/g, '') + '" title="' +
            lblTip.replace(/"/g, '&quot;') + '"'
            : '';
        const goRound = effRound || (meta.displayRound ? String(meta.displayRound) : '');
        const goHref = meta.seasonHref ||
            (seasonSid ? ('https://liansai.500.com/zuqiu-' + seasonSid + '/') : '');
        let goMarkHtml = '';
        if (seasonSid && goRound && seasonLabel !== '合计' &&
            liansaiSeasonCompareRowWasVisited(seasonSid, goRound)) {
            const visitPast = !liansaiSeasonCompareRowVisitIsLatest(seasonSid, goRound);
            rowCls += ' tm500-ls-cmp-row-visited';
            if (visitPast) rowCls += ' tm500-ls-cmp-row-visited-past';
            goMarkHtml = liansaiCmpRowGoMarkHtml(visitPast);
        }
        const seasonTop = '<div class="tm500-ls-cmp-season-top">' +
            '<span class="tm500-ls-cmp-season-lbl"' + lblAttr + '>' + seasonLabel + '</span>' +
            shiftBadge + goMarkHtml + '</div>';
        let rowGoAttr = '';
        if (seasonSid && goRound && seasonLabel !== '合计') {
            const goTip = ('双击新标签打开 ' + seasonLabel + ' 第' + goRound + liansaiSeasonCompareSuffix())
                .replace(/"/g, '&quot;');
            rowGoAttr = ' data-cmp-go="1" data-cmp-sid="' + liansaiCmpAttrEsc(seasonSid) +
                '" data-cmp-round="' + liansaiCmpAttrEsc(goRound) +
                '" data-cmp-href="' + liansaiCmpAttrEsc(goHref) +
                '" title="' + goTip + '"';
        }
        return '<div class="' + rowCls + '"' + rowGoAttr + '>' +
            '<div class="tm500-ls-cmp-season' + seaCls + '" title="' + seaTip.replace(/"/g, '&quot;') + '">' +
            seasonTop + dateHtml + '</div>' +
            '<div class="tm500-ls-cmp-td tm500-ls-cmp-td-fav" title="' + favTip.replace(/"/g, '&quot;') + '">' +
            '<div class="tm500-ls-bar">' + favBar + '</div></div>' +
            '<div class="tm500-ls-cmp-td tm500-ls-cmp-td-first" title="' + firstTip.replace(/"/g, '&quot;') + '">' +
            '<div class="tm500-ls-bar">' + firstBar + '</div></div></div>';
    }

    function liansaiSeasonCompareSuffix() {
        return liansaiRoundTypeSuffix();
    }

    function liansaiSeasonCompareRoundLabel(round) {
        return '第' + round + liansaiSeasonCompareSuffix();
    }

    function liansaiSeasonCompareNavLabel(rounds) {
        const suffix = liansaiSeasonCompareSuffix();
        if (!rounds || !rounds.length) return '第1' + suffix;
        if (rounds.length === 1) return '第' + rounds[0] + suffix;
        return '第' + rounds[0] + '\u2013' + rounds[rounds.length - 1] + suffix;
    }

    /** 以 focus 为窗口末轮，连续最多 3 轮（如 focus=17 → 15、16、17） */
    function liansaiSeasonCompareWindowRounds(focusRound) {
        if (typeof allRounds === 'undefined' || !allRounds || !allRounds.length) {
            const one = String(focusRound == null ? '1' : focusRound).trim();
            return one ? [one] : ['1'];
        }
        const focus = liansaiResolveRoundForSeasonCompare(focusRound) ||
            String(focusRound == null ? '' : focusRound).trim();
        let idx = -1;
        let i;
        for (i = 0; i < allRounds.length; i++) {
            if (String(allRounds[i]) === String(focus)) {
                idx = i;
                break;
            }
        }
        if (idx < 0) idx = 0;
        let startIdx = Math.max(0, idx - (LIANSAI_CMP_ROUND_WINDOW - 1));
        let endIdx = Math.min(allRounds.length - 1, startIdx + LIANSAI_CMP_ROUND_WINDOW - 1);
        startIdx = Math.max(0, endIdx - (LIANSAI_CMP_ROUND_WINDOW - 1));
        const out = [];
        for (i = startIdx; i <= endIdx; i++) {
            out.push(String(allRounds[i]));
        }
        return out.length ? out : [String(allRounds[0])];
    }

    function liansaiSeasonCompareBarCols() {
        const def = { fav: true, first: true };
        try {
            const raw = sessionStorage.getItem(LIANSAI_CMP_BARS_KEY);
            if (raw == null || raw === '') return def;
            if (raw.charAt(0) === '{') {
                const o = JSON.parse(raw);
                return {
                    fav: o.fav !== false,
                    first: o.first !== false
                };
            }
            if (raw === '0') return { fav: false, first: false };
        } catch (eBars) { /* ignore */ }
        return def;
    }

    function saveLiansaiSeasonCompareBarCols(cols) {
        try {
            sessionStorage.setItem(LIANSAI_CMP_BARS_KEY, JSON.stringify({
                fav: cols.fav !== false,
                first: cols.first !== false
            }));
        } catch (eBars2) { /* ignore */ }
    }

    function applyLiansaiSeasonCompareBarColsUi() {
        const pop = document.getElementById('tm500-ls-season-cmp-pop');
        if (!pop) return;
        const cols = liansaiSeasonCompareBarCols();
        pop.classList.toggle('tm500-ls-cmp-hide-fav', !cols.fav);
        pop.classList.toggle('tm500-ls-cmp-hide-first', !cols.first);
        const favBtn = pop.querySelector('.tm500-ls-cmp-bar-btn[data-cmp-bar="fav"]');
        const firstBtn = pop.querySelector('.tm500-ls-cmp-bar-btn[data-cmp-bar="first"]');
        const barTip = '左键：多选开关（可同时显示两列）；右键：仅显示此项';
        if (favBtn) {
            favBtn.classList.toggle('tm500-on', cols.fav);
            favBtn.setAttribute('aria-pressed', cols.fav ? 'true' : 'false');
            favBtn.title = barTip;
        }
        if (firstBtn) {
            firstBtn.classList.toggle('tm500-on', cols.first);
            firstBtn.setAttribute('aria-pressed', cols.first ? 'true' : 'false');
            firstBtn.title = barTip;
        }
    }

    function wireLiansaiSeasonCompareBarCtl(pop) {
        if (!pop || pop.dataset.tm500BarCtlWire === '1') return;
        pop.dataset.tm500BarCtlWire = '1';
        pop.addEventListener('click', function(e) {
            if (e.button !== 0) return;
            const btn = e.target && e.target.closest ?
                e.target.closest('.tm500-ls-cmp-bar-btn') : null;
            if (!btn || !pop.contains(btn)) return;
            e.preventDefault();
            e.stopPropagation();
            const key = btn.getAttribute('data-cmp-bar');
            if (key !== 'first' && key !== 'fav') return;
            const cols = liansaiSeasonCompareBarCols();
            cols[key] = !cols[key];
            saveLiansaiSeasonCompareBarCols(cols);
            applyLiansaiSeasonCompareBarColsUi();
        });
        pop.addEventListener('contextmenu', function(e) {
            const btn = e.target && e.target.closest ?
                e.target.closest('.tm500-ls-cmp-bar-btn') : null;
            if (!btn || !pop.contains(btn)) return;
            e.preventDefault();
            e.stopPropagation();
            const key = btn.getAttribute('data-cmp-bar');
            if (key !== 'first' && key !== 'fav') return;
            const cols = { fav: key === 'fav', first: key === 'first' };
            saveLiansaiSeasonCompareBarCols(cols);
            applyLiansaiSeasonCompareBarColsUi();
        });
    }

    function wireLiansaiSeasonCompareSeasonShift(pop) {
        if (!pop || pop.dataset.tm500SeaShiftWire === '1') return;
        pop.dataset.tm500SeaShiftWire = '1';
        let seaShiftClickTimer = 0;
        pop.addEventListener('click', function(e) {
            if (e.button !== 0) return;
            const lbl = e.target && e.target.closest ?
                e.target.closest('.tm500-ls-cmp-season-lbl[data-cmp-sid]') : null;
            if (!lbl || !pop.contains(lbl)) return;
            e.preventDefault();
            e.stopPropagation();
            const sid = lbl.getAttribute('data-cmp-sid');
            if (!sid) return;
            clearTimeout(seaShiftClickTimer);
            seaShiftClickTimer = setTimeout(function() {
                liansaiBumpSeasonCompareRoundShift(sid, -1);
            }, 260);
        });
        pop.addEventListener('dblclick', function(e) {
            const lbl = e.target && e.target.closest ?
                e.target.closest('.tm500-ls-cmp-season-lbl[data-cmp-sid]') : null;
            if (!lbl || !pop.contains(lbl)) return;
            e.preventDefault();
            e.stopPropagation();
            clearTimeout(seaShiftClickTimer);
            const sid = lbl.getAttribute('data-cmp-sid');
            if (!sid) return;
            liansaiSetSeasonCompareRoundShift(sid, 0);
            liansaiReloadSeasonCompareIfOpen();
        });
        pop.addEventListener('contextmenu', function(e) {
            const lbl = e.target && e.target.closest ?
                e.target.closest('.tm500-ls-cmp-season-lbl[data-cmp-sid]') : null;
            if (!lbl || !pop.contains(lbl)) return;
            e.preventDefault();
            e.stopPropagation();
            const sid = lbl.getAttribute('data-cmp-sid');
            if (sid) liansaiBumpSeasonCompareRoundShift(sid, 1);
        });
    }

    function wireLiansaiSeasonCompareRowGo(pop) {
        if (!pop || pop.dataset.tm500CmpRowGoWire === '1') return;
        pop.dataset.tm500CmpRowGoWire = '1';
        pop.addEventListener('dblclick', function(e) {
            if (e.target && e.target.closest &&
                e.target.closest('.tm500-ls-cmp-season-lbl[data-cmp-sid]')) {
                return;
            }
            const row = e.target && e.target.closest ?
                e.target.closest('.tm500-ls-cmp-row[data-cmp-go]') : null;
            if (!row || !pop.contains(row)) return;
            e.preventDefault();
            e.stopPropagation();
            const sid = row.getAttribute('data-cmp-sid');
            const round = row.getAttribute('data-cmp-round');
            liansaiMarkSeasonCompareRowVisited(sid, round);
            syncLiansaiCmpRowGoMarks(pop);
            liansaiNavigateSeasonRound(
                row.getAttribute('data-cmp-href'),
                round
            );
        });
    }

    function liansaiSeasonCompareBarCtlHtml() {
        return '<div class="tm500-ls-cmp-bar-ctl" role="group" aria-label="条形列显示">' +
            '<button type="button" class="tm500-ls-cmp-bar-btn tm500-on" data-cmp-bar="fav" ' +
            'aria-pressed="true">首平末</button>' +
            '<button type="button" class="tm500-ls-cmp-bar-btn tm500-on" data-cmp-bar="first" ' +
            'aria-pressed="true">首赔</button></div>';
    }

    function repairLiansaiSeasonCompareNavDom(pop) {
        if (!pop) return;
        const nav = pop.querySelector('.tm500-ls-cmp-round-nav');
        if (!nav) return;
        let sideL = nav.querySelector('.tm500-ls-cmp-nav-side-l');
        let ctl = nav.querySelector('.tm500-ls-cmp-round-nav-ctl');
        let sideR = nav.querySelector('.tm500-ls-cmp-nav-side-r');
        const prev = nav.querySelector('.tm500-ls-cmp-prev');
        const lab = nav.querySelector('.tm500-ls-cmp-round-lab');
        const next = nav.querySelector('.tm500-ls-cmp-next');
        let pageRound = nav.querySelector('.tm500-ls-cmp-page-round');
        if (!pageRound) {
            pageRound = document.createElement('div');
            pageRound.className = 'tm500-ls-cmp-page-round';
            pageRound.innerHTML =
                '<span class="tm500-ls-cmp-page-round-k">当前轮次</span>' +
                '<span class="tm500-ls-cmp-page-round-num">第1轮</span>' +
                '<span class="tm500-ls-cmp-page-round-dates"></span>';
        }
        if (!ctl) {
            ctl = document.createElement('div');
            ctl.className = 'tm500-ls-cmp-round-nav-ctl';
        }
        if (prev && prev.parentElement !== ctl) ctl.appendChild(prev);
        if (lab && lab.parentElement !== ctl) ctl.appendChild(lab);
        if (next && next.parentElement !== ctl) ctl.appendChild(next);
        if (!sideL || !sideR || sideL.parentElement !== nav || ctl.parentElement !== nav) {
            sideL = document.createElement('div');
            sideL.className = 'tm500-ls-cmp-nav-side tm500-ls-cmp-nav-side-l';
            sideR = document.createElement('div');
            sideR.className = 'tm500-ls-cmp-nav-side tm500-ls-cmp-nav-side-r';
            sideL.appendChild(pageRound);
            nav.innerHTML = '';
            nav.appendChild(sideL);
            nav.appendChild(ctl);
            nav.appendChild(sideR);
        } else if (pageRound.parentElement !== sideL) {
            sideL.appendChild(pageRound);
        }
        sideR = nav.querySelector('.tm500-ls-cmp-nav-side-r');
        const barStale = sideR && sideR.querySelector('[data-cmp-bar="spf"]');
        if (sideR && (!sideR.querySelector('.tm500-ls-cmp-bar-ctl') ||
            sideR.querySelector('.tm500-ls-cmp-bars-sw') || barStale)) {
            sideR.innerHTML = liansaiSeasonCompareBarCtlHtml();
            applyLiansaiSeasonCompareBarColsUi();
        }
    }

    function liansaiUpdateSeasonComparePageRoundLine(pop) {
        if (!pop) return;
        const pageRound = pop.dataset.cmpPageRound ||
            getLiansaiCurrentRoundFromUi() || getLiansaiCurrentRound() || '';
        if (!pageRound) return;
        pop.dataset.cmpPageRound = String(pageRound);
        const numEl = pop.querySelector('.tm500-ls-cmp-page-round-num');
        const dateEl = pop.querySelector('.tm500-ls-cmp-page-round-dates');
        if (numEl) numEl.textContent = liansaiSeasonCompareRoundLabel(pageRound);
        if (dateEl) dateEl.textContent = '';
        const curSid = (typeof seasonId !== 'undefined') ? String(seasonId) : '';
        const curRound = (window.matchObj && matchObj.num != null) ? String(matchObj.num) : '';
        const sid = curSid || (getLiansaiCompareSeasonList()[0] && getLiansaiCompareSeasonList()[0].sid);
        if (!sid) return;
        liansaiFetchRoundMatchesJson(sid, pageRound).then(function(list) {
            if (!pop.classList.contains('tm500-open')) return;
            if (String(pop.dataset.cmpPageRound) !== String(pageRound)) return;
            let range = liansaiRoundKickoffRangeFromMatchList(list);
            if (!isFinite(range.minMs) && String(pageRound) === curRound) {
                range = liansaiRoundKickoffRangeFromCurrentTable();
            }
            if (!dateEl) return;
            const dash = liansaiFormatCmpDateSpanDash(range.minMs, range.maxMs);
            dateEl.textContent = dash;
            if (dash) {
                dateEl.title = liansaiCmpFullDateTitle(range.minMs, range.maxMs);
            }
        }).catch(function() {
            if (String(pop.dataset.cmpPageRound) !== String(pageRound)) return;
            if (String(pageRound) === curRound) {
                const range = liansaiRoundKickoffRangeFromCurrentTable();
                const dash = liansaiFormatCmpDateSpanDash(range.minMs, range.maxMs);
                if (dateEl) dateEl.textContent = dash;
            }
        });
    }

    function ensureLiansaiSeasonComparePop() {
        let pop = document.getElementById('tm500-ls-season-cmp-pop');
        if (pop) {
            repairLiansaiSeasonCompareNavDom(pop);
            wireLiansaiSeasonCompareNav(pop);
            wireLiansaiSeasonCompareBarCtl(pop);
            wireLiansaiSeasonCompareSeasonShift(pop);
            wireLiansaiSeasonCompareRowGo(pop);
            applyLiansaiSeasonCompareBarColsUi();
            return pop;
        }
        pop = document.createElement('div');
        pop.id = 'tm500-ls-season-cmp-pop';
        pop.className = 'tm500-ls-season-cmp-pop';
        pop.setAttribute('role', 'dialog');
        pop.innerHTML =
            '<div class="tm500-ls-pop-hd">' +
            '<span class="tm500-ls-pop-title">近4季同轮次对比</span>' +
            '<button type="button" class="tm500-ls-pop-close" title="关闭">×</button></div>' +
            '<div class="tm500-ls-cmp-round-nav">' +
            '<div class="tm500-ls-cmp-nav-side tm500-ls-cmp-nav-side-l">' +
            '<div class="tm500-ls-cmp-page-round">' +
            '<span class="tm500-ls-cmp-page-round-k">当前轮次</span>' +
            '<span class="tm500-ls-cmp-page-round-num">第1轮</span>' +
            '<span class="tm500-ls-cmp-page-round-dates"></span></div></div>' +
            '<div class="tm500-ls-cmp-round-nav-ctl">' +
            '<button type="button" class="tm500-ls-cmp-nav tm500-ls-cmp-prev" title="上一轮">◀</button>' +
            '<button type="button" class="tm500-ls-cmp-round-lab" title="点击选择轮次">第1轮</button>' +
            '<button type="button" class="tm500-ls-cmp-nav tm500-ls-cmp-next" title="下一轮">▶</button>' +
            '</div>' +
            '<div class="tm500-ls-cmp-nav-side tm500-ls-cmp-nav-side-r">' +
            liansaiSeasonCompareBarCtlHtml() +
            '</div></div>' +
            '<div class="tm500-ls-cmp-round-grid-wrap">' +
            '<div class="tm500-ls-pop-grid tm500-ls-cmp-round-grid"></div></div>' +
            '<div class="tm500-ls-cmp-body"></div>';
        document.body.appendChild(pop);
        pop.querySelector('.tm500-ls-pop-close').addEventListener('click', function(e) {
            e.preventDefault();
            setLiansaiSeasonCompareOpen(false);
        });
        const prevBtn = pop.querySelector('.tm500-ls-cmp-prev');
        const nextBtn = pop.querySelector('.tm500-ls-cmp-next');
        if (prevBtn) prevBtn.title = '整组上一轮（连续3轮同步前移）';
        if (nextBtn) nextBtn.title = '整组下一轮（连续3轮同步后移）';
        wireLiansaiSeasonCompareNav(pop);
        wireLiansaiSeasonCompareSeasonShift(pop);
        wireLiansaiSeasonCompareRowGo(pop);
        pop.addEventListener('click', function(e) {
            const btn = e.target && e.target.closest ? e.target.closest('.tm500-ls-cmp-round-grid button') : null;
            if (!btn) return;
            e.preventDefault();
            const r = btn.getAttribute('data-round');
            if (!r) return;
            const wrap = pop.querySelector('.tm500-ls-cmp-round-grid-wrap');
            if (wrap) wrap.classList.remove('tm500-open');
            loadLiansaiSeasonCompareData(r);
        });
        wireLiansaiSeasonCompareBarCtl(pop);
        applyLiansaiSeasonCompareBarColsUi();
        return pop;
    }

    function syncLiansaiSeasonCompareRoundGridActive() {
        const pop = document.getElementById('tm500-ls-season-cmp-pop');
        if (!pop) return;
        const focus = String(pop.dataset.round || '');
        const windowRounds = liansaiSeasonCompareWindowRounds(focus);
        const inWin = Object.create(null);
        let i;
        for (i = 0; i < windowRounds.length; i++) {
            inWin[String(windowRounds[i])] = true;
        }
        const grid = pop.querySelector('.tm500-ls-cmp-round-grid');
        if (!grid) return;
        const btns = grid.querySelectorAll('button[data-round]');
        for (i = 0; i < btns.length; i++) {
            const r = btns[i].getAttribute('data-round');
            btns[i].classList.toggle('tm500-on', !!inWin[String(r)]);
            btns[i].classList.toggle('tm500-ls-cmp-focus', String(r) === focus);
        }
    }

    function rebuildLiansaiSeasonCompareRoundGrid() {
        const pop = document.getElementById('tm500-ls-season-cmp-pop');
        if (!pop || typeof allRounds === 'undefined' || !allRounds.length) return;
        const grid = pop.querySelector('.tm500-ls-cmp-round-grid');
        if (!grid) return;
        const suffix = liansaiSeasonCompareSuffix();
        const sig = allRounds.join(',') + '|' + suffix;
        if (grid.dataset.tm500Sig === sig) {
            syncLiansaiSeasonCompareRoundGridActive();
            return;
        }
        grid.dataset.tm500Sig = sig;
        grid.innerHTML = '';
        let i;
        for (i = 0; i < allRounds.length; i++) {
            const r = allRounds[i];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('data-round', String(r));
            btn.textContent = String(r);
            btn.title = '第' + r + suffix;
            grid.appendChild(btn);
        }
        syncLiansaiSeasonCompareRoundGridActive();
    }

    function liansaiSeasonCompareCacheKey(round, seasons) {
        let s = '';
        let i;
        for (i = 0; i < seasons.length; i++) {
            if (i) s += '/';
            const sid = String(seasons[i].sid);
            const sh = liansaiSeasonCompareRoundShift(sid);
            s += sid + (sh ? ':' + sh : '');
        }
        return s + '@' + String(round) + '@fv7';
    }

    function liansaiSeasonCompareStoreCache(key, rows) {
        liansaiSeasonCompareRoundCache[key] = rows;
        const keys = Object.keys(liansaiSeasonCompareRoundCache);
        if (keys.length <= LIANSAI_CMP_CACHE_MAX) return;
        let i;
        for (i = 0; i < keys.length - LIANSAI_CMP_CACHE_MAX; i++) {
            delete liansaiSeasonCompareRoundCache[keys[i]];
        }
    }

    function liansaiSeasonCompareSetBodyBusy(body, busy) {
        if (!body) return;
        body.classList.toggle('tm500-ls-cmp-busy', !!busy);
        if (busy) {
            const h = body.offsetHeight;
            if (h > 40) body.style.minHeight = h + 'px';
        } else {
            body.style.minHeight = '';
        }
    }

    function liansaiSeasonCompareStepRound(delta) {
        const pop = document.getElementById('tm500-ls-season-cmp-pop');
        if (!pop || typeof allRounds === 'undefined' || !allRounds.length) return;
        const focus = liansaiResolveRoundForSeasonCompare(pop.dataset.round || '');
        let idx = -1;
        let i;
        for (i = 0; i < allRounds.length; i++) {
            if (String(allRounds[i]) === String(focus)) {
                idx = i;
                break;
            }
        }
        if (idx < 0) idx = 0;
        idx += delta;
        if (idx < 0 || idx >= allRounds.length) return;
        loadLiansaiSeasonCompareData(String(allRounds[idx]));
    }

    function wireLiansaiSeasonCompareNav(pop) {
        if (!pop || pop.dataset.tm500CmpNavWire === '1') return;
        pop.dataset.tm500CmpNavWire = '1';
        pop.addEventListener('click', function(e) {
            if (e.button !== 0) return;
            const tgt = e.target && e.target.closest ? e.target : null;
            if (!tgt || !pop.contains(tgt)) return;
            if (tgt.closest('.tm500-ls-cmp-prev')) {
                e.preventDefault();
                e.stopPropagation();
                liansaiSeasonCompareStepRound(-1);
                return;
            }
            if (tgt.closest('.tm500-ls-cmp-next')) {
                e.preventDefault();
                e.stopPropagation();
                liansaiSeasonCompareStepRound(1);
                return;
            }
            if (tgt.closest('.tm500-ls-cmp-round-lab')) {
                e.preventDefault();
                e.stopPropagation();
                const wrap = pop.querySelector('.tm500-ls-cmp-round-grid-wrap');
                if (wrap) wrap.classList.toggle('tm500-open');
                rebuildLiansaiSeasonCompareRoundGrid();
            }
        });
    }

    function liansaiSeasonCompareRoundTableHtml(rows, displayRound) {
        liansaiMarkSeasonCompareDateOutliers(rows);
        const totSt = liansaiSumCompareStats(rows);
        let html = '<div class="tm500-ls-cmp-table">' +
            '<div class="tm500-ls-cmp-head">' +
            '<div class="tm500-ls-cmp-th tm500-ls-cmp-th-season"></div>' +
            '<div class="tm500-ls-cmp-th tm500-ls-cmp-th-fav">首平末</div>' +
            '<div class="tm500-ls-cmp-th tm500-ls-cmp-th-first">首赔</div></div>';
        html += '<div class="tm500-ls-cmp-total-wrap">';
        html += liansaiSeasonCompareRowHtml('合计', totSt, 'tm500-ls-cmp-row-total', '', '');
        html += '</div><div class="tm500-ls-cmp-split" role="separator"></div>';
        html += '<div class="tm500-ls-cmp-seasons-wrap">' +
            '<div class="tm500-ls-cmp-seasons-cap">分赛季<span class="tm500-ls-cmp-shift-hint">' +
            '左−1 / 右+1 / 双击恢复</span></div>';
        let i;
        for (i = 0; i < rows.length; i++) {
            const row = rows[i];
            const extra = row.season.current ? 'tm500-ls-cmp-row-on' : '';
            html += liansaiSeasonCompareRowHtml(
                row.season.label,
                row.st,
                extra,
                row.dateLabel || '',
                row.dateTitle || '',
                {
                    seasonSid: row.season.sid,
                    seasonHref: row.season.href || '',
                    roundShift: row.roundShift || 0,
                    effRound: row.effRound || '',
                    displayRound: displayRound || '',
                    dateOutlier: !!row.dateOutlier
                }
            );
        }
        html += '</div></div>';
        return html;
    }

    function renderLiansaiSeasonCompareBody(panels, focusRound) {
        const pop = document.getElementById('tm500-ls-season-cmp-pop');
        if (!pop) return;
        const body = pop.querySelector('.tm500-ls-cmp-body');
        if (!body) return;
        const focus = String(focusRound == null ? (pop.dataset.round || '') : focusRound);
        const colN = Math.max(1, panels.length);
        let html = '<div class="tm500-ls-cmp-stack tm500-ls-cmp-cols" style="--tm500-cmp-cols:' +
            colN + '">';
        let i;
        for (i = 0; i < panels.length; i++) {
            const panel = panels[i];
            const roundStr = String(panel.round);
            const isFocus = roundStr === focus;
            html += '<div class="tm500-ls-cmp-panel' + (isFocus ? ' tm500-ls-cmp-panel-focus' : '') +
                '" data-round="' + roundStr + '">';
            html += '<div class="tm500-ls-cmp-panel-hd">' + liansaiSeasonCompareRoundLabel(roundStr) + '</div>';
            html += liansaiSeasonCompareRoundTableHtml(panel.rows, roundStr);
            html += '</div>';
        }
        html += '</div>';
        body.innerHTML = html;
        syncLiansaiCmpRowGoMarks(pop);
        liansaiSeasonCompareSetBodyBusy(body, false);
    }

    function liansaiFetchSeasonCompareRowsForRound(r, seasons, curSid, curRound) {
        const cacheKey = liansaiSeasonCompareCacheKey(r, seasons);
        const cached = liansaiSeasonCompareRoundCache[cacheKey];
        if (cached) return Promise.resolve(cached);
        return Promise.all(seasons.map(function(s) {
            const roundShift = liansaiSeasonCompareRoundShift(s.sid);
            const effR = liansaiSeasonCompareEffectiveRound(r, roundShift);
            return liansaiFetchRoundMatchesJson(s.sid, effR).then(function(list) {
                let st = liansaiStatsFromCurrentDomIfRound(s.sid, effR) ||
                    computeLiansaiStatsFromMatchList(list);
                if (st.finished <= 0 && String(s.sid) === curSid && effR === curRound) {
                    const domSt = computeLiansaiCurrentRoundStats();
                    if (domSt.finished > 0) st = domSt;
                }
                let dateRange = liansaiRoundKickoffRangeFromMatchList(list);
                if (!isFinite(dateRange.minMs) && String(s.sid) === curSid && effR === curRound) {
                    dateRange = liansaiRoundKickoffRangeFromCurrentTable();
                }
                const dateLabel = liansaiFormatCmpDateSpan(dateRange.minMs, dateRange.maxMs);
                const dateTitle = liansaiCmpFullDateTitle(dateRange.minMs, dateRange.maxMs);
                return {
                    season: s,
                    st: st,
                    dateRange: dateRange,
                    dateLabel: dateLabel,
                    dateTitle: dateTitle,
                    roundShift: roundShift,
                    effRound: effR
                };
            }).catch(function() {
                let st = liansaiEmptyLiansaiCompareStats();
                let dateRange = { minMs: NaN, maxMs: NaN };
                if (String(s.sid) === curSid && effR === curRound) {
                    st = computeLiansaiCurrentRoundStats();
                    dateRange = liansaiRoundKickoffRangeFromCurrentTable();
                }
                const lbl = liansaiFormatCmpDateSpan(dateRange.minMs, dateRange.maxMs);
                return {
                    season: s,
                    st: st,
                    dateRange: dateRange,
                    dateLabel: lbl,
                    dateTitle: liansaiCmpFullDateTitle(dateRange.minMs, dateRange.maxMs),
                    roundShift: roundShift,
                    effRound: effR
                };
            });
        })).then(function(rows) {
            liansaiSeasonCompareStoreCache(cacheKey, rows);
            return rows;
        });
    }

    function loadLiansaiSeasonCompareData(round) {
        const pop = ensureLiansaiSeasonComparePop();
        syncLiansaiCmpRowGoMarks(pop);
        const focus = liansaiResolveRoundForSeasonCompare(round) ||
            String(round == null ? '' : round).trim();
        if (!focus) return;
        pop.dataset.round = focus;
        const windowRounds = liansaiSeasonCompareWindowRounds(focus);
        const lab = pop.querySelector('.tm500-ls-cmp-round-lab');
        if (lab) {
            lab.textContent = liansaiSeasonCompareNavLabel(windowRounds);
            lab.title = '当前窗口：' + windowRounds.map(function(wr) {
                return liansaiSeasonCompareRoundLabel(wr);
            }).join('、') + '（点击选末轮）';
        }
        const body = pop.querySelector('.tm500-ls-cmp-body');
        rebuildLiansaiSeasonCompareRoundGrid();
        const seasons = getLiansaiCompareSeasonList();
        let hadStack = !!(body && body.querySelector('.tm500-ls-cmp-stack'));
        let allCached = true;
        const cachedPanels = [];
        let i;
        for (i = 0; i < windowRounds.length; i++) {
            const wr = windowRounds[i];
            const key = liansaiSeasonCompareCacheKey(wr, seasons);
            const hit = liansaiSeasonCompareRoundCache[key];
            if (hit) cachedPanels.push({ round: wr, rows: hit });
            else allCached = false;
        }
        if (allCached && cachedPanels.length === windowRounds.length && body) {
            renderLiansaiSeasonCompareBody(cachedPanels, focus);
            hadStack = true;
        } else if (body && !hadStack) {
            body.innerHTML = '<div class="tm500-ls-cmp-loading">加载中…</div>';
        }
        liansaiSeasonCompareSetBodyBusy(body, true);
        const loadSeq = ++liansaiSeasonCompareLoadSeq;
        const curSid = (typeof seasonId !== 'undefined') ? String(seasonId) : '';
        const curRound = (window.matchObj && matchObj.num != null) ? String(matchObj.num) : '';
        const jobs = windowRounds.map(function(wr) {
            return liansaiFetchSeasonCompareRowsForRound(wr, seasons, curSid, curRound).then(function(rows) {
                return { round: wr, rows: rows };
            });
        });
        Promise.all(jobs).then(function(panels) {
            if (loadSeq !== liansaiSeasonCompareLoadSeq) return;
            if (!liansaiSeasonCompareOpen) return;
            renderLiansaiSeasonCompareBody(panels, focus);
        });
    }

    function placeLiansaiSeasonComparePop(anchor) {
        const pop = ensureLiansaiSeasonComparePop();
        pop.classList.add('tm500-open');
        liansaiSeasonCompareOpen = true;
        const rect = anchor ? anchor.getBoundingClientRect() : { left: 80, top: 80, bottom: 100 };
        let left = rect.left;
        let top = rect.bottom + 8;
        const pw = pop.offsetWidth || 420;
        const ph = pop.offsetHeight || 320;
        if (left + pw > window.innerWidth - 12) left = Math.max(12, window.innerWidth - pw - 12);
        if (top + ph > window.innerHeight - 12) top = Math.max(12, rect.top - ph - 8);
        pop.style.left = Math.round(left) + 'px';
        pop.style.top = Math.round(top) + 'px';
        const startRound = getLiansaiCurrentRoundFromUi() || getLiansaiCurrentRound() || '1';
        pop.dataset.cmpPageRound = String(startRound);
        liansaiUpdateSeasonComparePageRoundLine(pop);
        loadLiansaiSeasonCompareData(startRound);
    }

    function setLiansaiSeasonCompareOpen(on) {
        const pop = document.getElementById('tm500-ls-season-cmp-pop');
        liansaiSeasonCompareOpen = !!on;
        if (pop) {
            pop.classList.toggle('tm500-open', liansaiSeasonCompareOpen);
            if (!liansaiSeasonCompareOpen) {
                const wrap = pop.querySelector('.tm500-ls-cmp-round-grid-wrap');
                if (wrap) wrap.classList.remove('tm500-open');
            }
        }
    }

    function onLiansaiCurrentEventContextMenu(e) {
        const t = e.target;
        if (!t || !t.closest) return;
        const h3 = t.closest('#season_match_round h3.lcol_tit');
        if (!h3) return;
        e.preventDefault();
        e.stopPropagation();
        setLiansaiRoundPopupOpen(false);
        placeLiansaiSeasonComparePop(h3);
    }

    function markLiansaiCurrentEventTitle() {
        const h3 = document.querySelector('#season_match_round h3.lcol_tit');
        if (!h3) return;
        h3.classList.add('tm500-ls-current-ev');
        if (!h3.title) {
            h3.title = '右击：近4季同轮次首平末 / 首赔对比';
        }
    }

    function ensureLiansaiRoundStats() {
        if (!isLiansaiZuqiuPage()) return;
        const titR = document.querySelector('#season_match_round .lcol_tit_r');
        if (!titR) return;
        let box = document.getElementById('tm500-ls-round-stats');
        if (!box) {
            box = document.createElement('div');
            box.id = 'tm500-ls-round-stats';
            box.className = 'tm500-ls-round-stats';
        }
        if (box.parentElement !== titR) {
            titR.insertBefore(box, titR.firstChild);
        } else if (titR.firstChild !== box) {
            titR.insertBefore(box, titR.firstChild);
        }
        const st = computeLiansaiCurrentRoundStats();
        const favParts = liansaiRoundStatsBarSegments(
            [st.favSheng, st.favPing, st.favMo],
            ['tm500-ls-sg-fav', 'tm500-ls-sg-draw', 'tm500-ls-sg-upset'],
            ['首', '平', '末'],
            'fav',
            ['sheng', 'ping', 'mo']
        );
        const shouNon = liansaiShoupeiNonHitCount(st);
        const firstParts = liansaiRoundStatsBarSegments(
            [st.favSheng, shouNon],
            ['tm500-ls-sg-fav', 'tm500-ls-sg-upset'],
            ['首赔', '非首赔'],
            'first',
            ['hit', 'miss']
        );
        const favTip = st.oddsCount
            ? ('首' + st.favSheng + ' 平' + st.favPing + ' 末' + st.favMo +
            '（欧指列首平末；共' + st.oddsCount + '场有赔率）')
            : '暂无平均欧指';
        const firstTip = st.oddsCount
            ? ('首赔' + st.favSheng + ' 非首赔' + shouNon +
            '（含平赔' + st.favPing + '、末赔' + st.favMo +
            '；主客胜赔更低打出=首赔；' + st.oddsCount + '场）')
            : '暂无平均欧指';
        const sig = st.favSheng + ',' + st.favPing + ',' + st.favMo + ',' + st.finished;
        if (box.dataset.tm500Sig === sig) {
            applyLiansaiRoundTableFilter();
            return;
        }
        box.dataset.tm500Sig = sig;
        box.innerHTML =
            '<div class="tm500-ls-stat" title="' + favTip.replace(/"/g, '&quot;') + '">' +
            '<div class="tm500-ls-stat-lbl">首平末</div>' +
            '<div class="tm500-ls-bar">' + liansaiRoundStatsBarHtml(favParts) + '</div>' +
            '</div>' +
            '<div class="tm500-ls-stat" title="' + firstTip.replace(/"/g, '&quot;') + '">' +
            '<div class="tm500-ls-stat-lbl">首赔</div>' +
            '<div class="tm500-ls-bar">' + liansaiRoundStatsBarHtml(firstParts) + '</div>' +
            '</div>';
        ensureLiansaiRoundStatsBarClick();
        if (liansaiRoundBarFilter) {
            const f = liansaiRoundBarFilter;
            if (f.group === 'spf' || (f.group === 'first' && f.key !== 'hit' && f.key !== 'miss')) {
                liansaiRoundBarFilter = null;
            } else {
                const still = box.querySelector(
                    '[data-tm500-filter-group="' + f.group + '"][data-tm500-filter-key="' + f.key + '"]'
                );
                if (!still) liansaiRoundBarFilter = null;
            }
        }
        applyLiansaiRoundTableFilter();
    }

    function startLiansaiRoundStatsObserver() {
        if (document.documentElement.dataset.tm500LiansaiStatsObs === '1') return;
        const list = document.getElementById('season_match_list');
        if (!list) return;
        document.documentElement.dataset.tm500LiansaiStatsObs = '1';
        const runMatchListObsRefresh = function() {
            if (liansaiMatchListObsLock) return;
            ensureLiansaiRoundStats();
            ensureLiansaiOuzhiThSort();
            paintLiansaiOuzhiOdds();
            applyLiansaiRoundTableFilter();
        };
        const deb = function() {
            if (liansaiMatchListObsLock) return;
            if (liansaiMatchListObsTimer) clearTimeout(liansaiMatchListObsTimer);
            liansaiMatchListObsTimer = setTimeout(function() {
                liansaiMatchListObsTimer = null;
                runMatchListObsRefresh();
            }, 60);
        };
        const mo = new MutationObserver(deb);
        mo.observe(list, { childList: true, subtree: true });
        runMatchListObsRefresh();
    }

    function injectLiansaiSeasonRoundStyle() {
        const id = 'tm500-liansai-round-style-41';
        const old40 = document.getElementById('tm500-liansai-round-style-40');
        if (old40) old40.remove();
        const old39 = document.getElementById('tm500-liansai-round-style-39');
        if (old39) old39.remove();
        const old38 = document.getElementById('tm500-liansai-round-style-38');
        if (old38) old38.remove();
        const old37 = document.getElementById('tm500-liansai-round-style-37');
        if (old37) old37.remove();
        const old36 = document.getElementById('tm500-liansai-round-style-36');
        if (old36) old36.remove();
        const old35 = document.getElementById('tm500-liansai-round-style-35');
        if (old35) old35.remove();
        const old34 = document.getElementById('tm500-liansai-round-style-34');
        if (old34) old34.remove();
        const old33 = document.getElementById('tm500-liansai-round-style-33');
        if (old33) old33.remove();
        const old32 = document.getElementById('tm500-liansai-round-style-32');
        if (old32) old32.remove();
        const old31 = document.getElementById('tm500-liansai-round-style-31');
        if (old31) old31.remove();
        const old30 = document.getElementById('tm500-liansai-round-style-30');
        if (old30) old30.remove();
        const old29 = document.getElementById('tm500-liansai-round-style-29');
        if (old29) old29.remove();
        const old28 = document.getElementById('tm500-liansai-round-style-28');
        if (old28) old28.remove();
        const old27 = document.getElementById('tm500-liansai-round-style-27');
        if (old27) old27.remove();
        const old26 = document.getElementById('tm500-liansai-round-style-26');
        if (old26) old26.remove();
        const old25 = document.getElementById('tm500-liansai-round-style-25');
        if (old25) old25.remove();
        const old24 = document.getElementById('tm500-liansai-round-style-24');
        if (old24) old24.remove();
        const old23 = document.getElementById('tm500-liansai-round-style-23');
        if (old23) old23.remove();
        const old22 = document.getElementById('tm500-liansai-round-style-22');
        if (old22) old22.remove();
        const old21 = document.getElementById('tm500-liansai-round-style-21');
        if (old21) old21.remove();
        const old20 = document.getElementById('tm500-liansai-round-style-20');
        if (old20) old20.remove();
        const old19 = document.getElementById('tm500-liansai-round-style-19');
        if (old19) old19.remove();
        const old18 = document.getElementById('tm500-liansai-round-style-18');
        if (old18) old18.remove();
        const old17 = document.getElementById('tm500-liansai-round-style-17');
        if (old17) old17.remove();
        const old16 = document.getElementById('tm500-liansai-round-style-16');
        if (old16) old16.remove();
        const old15 = document.getElementById('tm500-liansai-round-style-15');
        if (old15) old15.remove();
        const old14 = document.getElementById('tm500-liansai-round-style-14');
        if (old14) old14.remove();
        const old13 = document.getElementById('tm500-liansai-round-style-13');
        if (old13) old13.remove();
        const old12 = document.getElementById('tm500-liansai-round-style-12');
        if (old12) old12.remove();
        const old11 = document.getElementById('tm500-liansai-round-style-11');
        if (old11) old11.remove();
        const old10 = document.getElementById('tm500-liansai-round-style-10');
        if (old10) old10.remove();
        const old9 = document.getElementById('tm500-liansai-round-style-9');
        if (old9) old9.remove();
        const old8 = document.getElementById('tm500-liansai-round-style-8');
        const old7 = document.getElementById('tm500-liansai-round-style-7');
        if (old8) old8.remove();
        const old6 = document.getElementById('tm500-liansai-round-style-6');
        if (old7) old7.remove();
        const old5 = document.getElementById('tm500-liansai-round-style-5');
        if (old6) old6.remove();
        const old4 = document.getElementById('tm500-liansai-round-style-4');
        if (old5) old5.remove();
        const old3 = document.getElementById('tm500-liansai-round-style-3');
        if (old4) old4.remove();
        const old2 = document.getElementById('tm500-liansai-round-style-2');
        const old1 = document.getElementById('tm500-liansai-round-style');
        if (old3) old3.remove();
        if (old2) old2.remove();
        if (old1) old1.remove();
        if (document.getElementById(id)) return;
        const st = document.createElement('style');
        st.id = id;
        st.textContent =
            '#season_match_round.lcol_hd{height:auto!important;min-height:28px;padding-bottom:8px!important;}' +
            '#season_match_round>.lcol_tit,#season_match_round>.tm500-ls-seasons,#season_match_round>.lcol_hd_lun{vertical-align:middle;}' +
            '#season_match_round>.tm500-ls-seasons{margin-left:12px;margin-right:18px;}' +
            '#season_match_round>.lcol_hd_lun{margin-left:0;line-height:20px;}' +
            '#season_match_round .lcol_hd_lun{display:inline-flex;align-items:center;gap:0;vertical-align:middle;}' +
            '#season_match_round .tm500-ls-round-cluster{display:inline-flex;align-items:center;gap:1px;}' +
            '#season_match_round>.tm500-ls-seasons,#season_match_round .lcol_hd_lun>.tm500-ls-seasons{' +
            'display:inline-flex;flex:none;align-items:stretch;' +
            'border:1px solid #b8c4d0;border-radius:3px;overflow:hidden;background:#fff;}' +
            '#season_match_round .tm500-ls-seasons button{' +
            'margin:0;padding:0 6px;min-width:0;height:20px;line-height:18px;font-size:11px;' +
            'border:none;border-radius:0;border-right:1px solid #b8c4d0;background:#f7f9fb;' +
            'color:#4a5f73;cursor:pointer;box-shadow:none;}' +
            '#season_match_round .tm500-ls-seasons button:last-child{border-right:none;}' +
            '#season_match_round .tm500-ls-seasons button:hover{background:#eef4f9;color:#1870c7;}' +
            '#season_match_round .tm500-ls-seasons button.tm500-on{background:#e8f3fc;color:#1870c7;font-weight:600;}' +
            '#season_match_round .lcol_hd_lun a.tm500-ls-nav{' +
            'display:inline-flex;align-items:center;justify-content:center;flex:none;' +
            'width:20px;height:20px;padding:0!important;font-size:0;line-height:0;' +
            'border:1px solid #b8c4d0;border-radius:3px;background:#f7f9fb!important;' +
            'box-shadow:none!important;position:relative;text-decoration:none;}' +
            '#season_match_round .lcol_hd_lun a.tm500-ls-nav:hover{border-color:#7eb3e0;background:#eef4f9!important;}' +
            '#season_match_round .lcol_hd_lun a.tm500-ls-nav::before{' +
            'content:"";position:absolute;top:50%;left:50%;width:6px;height:6px;' +
            'border:solid #4a6f8c;border-width:0 0 2px 2px;transform:translate(-35%,-50%) rotate(45deg);}' +
            '#season_match_round .lcol_hd_lun a.tm500-ls-next::before{transform:translate(-65%,-50%) rotate(-135deg);}' +
            '#season_match_round .lcol_hd_lun .itm_lun.tm500-ls-round-btn{' +
            'display:inline-block;margin:0!important;padding:0 5px;height:20px;line-height:18px;font-size:12px;' +
            'border:1px solid #b8c4d0;border-radius:3px;background:#fff;color:#333;cursor:pointer;' +
            'vertical-align:middle;box-shadow:none;}' +
            '#season_match_round .itm_lun.tm500-ls-round-btn:hover{border-color:#7eb3e0;background:#f5faff;color:#1870c7;}' +
            '#season_match_round .itm_lun.tm500-ls-round-btn.tm500-on{border-color:#1870c7;background:#e8f3fc;color:#1870c7;}' +
            '#tm500-ls-round-pop{' +
            'position:fixed;z-index:100050;display:none;min-width:200px;max-width:min(92vw,420px);' +
            'padding:10px 12px 12px;border-radius:8px;border:1px solid #b8cfe4;' +
            'background:#fff;box-shadow:0 10px 28px rgba(15,23,42,.18);font-size:12px;color:#1e293b;}' +
            '#tm500-ls-round-pop.tm500-open{display:block;}' +
            '#tm500-ls-round-pop .tm500-ls-pop-hd{display:flex;align-items:center;justify-content:space-between;' +
            'margin-bottom:8px;font-weight:700;color:#334155;}' +
            '#tm500-ls-round-pop .tm500-ls-pop-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;}' +
            '#tm500-ls-round-pop .tm500-ls-pop-grid button{' +
            'padding:4px 2px;border-radius:4px;border:1px solid #d5dee8;background:#f8fafc;color:#334155;' +
            'cursor:pointer;font-size:12px;line-height:1.2;}' +
            '#tm500-ls-round-pop .tm500-ls-pop-grid button:hover{border-color:#7eb3e0;background:#eef6fc;}' +
            '#tm500-ls-round-pop .tm500-ls-pop-grid button.tm500-on{' +
            'border-color:#1D7DDF;background:#E8F7FF;color:#1D7DDF;font-weight:700;}' +
            '#season_match_round .lcol_tit_r{display:flex;align-items:center;justify-content:flex-end;gap:10px;padding-top:4px;}' +
            '#season_match_round .tm500-ls-round-stats{' +
            'display:inline-flex;align-items:center;gap:12px;flex:none;order:0;}' +
            '#season_match_round .lcol_tit_r>a{order:1;flex:none;}' +
            '#season_match_round .tm500-ls-stat{display:flex;align-items:center;gap:5px;}' +
            '#season_match_round .tm500-ls-stat-lbl{font-size:11px;color:#667;line-height:1;white-space:nowrap;}' +
            '#season_match_round .tm500-ls-bar{' +
            'display:flex;width:132px;height:16px;border-radius:3px;overflow:hidden;background:#e8edf2;' +
            'box-shadow:inset 0 1px 2px rgba(15,23,42,.06);}' +
            '#season_match_round .tm500-ls-bar>span{' +
            'display:flex;align-items:center;justify-content:center;height:100%;min-width:0;box-sizing:border-box;}' +
            '#season_match_round .tm500-ls-bar-seg{cursor:pointer;}' +
            '#season_match_round .tm500-ls-bar-seg.tm500-ls-bar-on{' +
            'box-shadow:inset 0 0 0 2px #1D7DDF,0 0 0 1px #fff;position:relative;z-index:1;}' +
            '#season_match_round .tm500-ls-bar-num{' +
            'font-size:10px;font-weight:700;line-height:1;color:#fff;text-shadow:0 0 1px rgba(0,0,0,.5);pointer-events:none;}' +
            '#season_match_round .tm500-ls-bar>.tm500-ls-bar-empty{width:100%;background:#e8edf2;}' +
            '#season_match_round .tm500-ls-sg-win{background:#1890ff;}' +
            '#season_match_round .tm500-ls-sg-draw{background:#999;}' +
            '#season_match_round .tm500-ls-sg-loss{background:#fa8c16;}' +
            '#season_match_round .tm500-ls-sg-fav{background:#1890ff;}' +
            '#season_match_round .tm500-ls-sg-upset{background:#fa8c16;}' +
            '#season_match_list td.itm_ouzhi{' +
            'display:flex!important;flex-wrap:nowrap;justify-content:center;align-items:center;' +
            'gap:2px;text-align:center!important;vertical-align:middle!important;}' +
            '#season_match_list td.itm_ouzhi>span{' +
            'display:inline-flex!important;align-items:center;justify-content:center;' +
            'flex:0 0 42px;width:42px;max-width:42px;box-sizing:border-box;' +
            'margin:0!important;padding:0 2px!important;line-height:21px!important;' +
            'font-size:12px;font-variant-numeric:tabular-nums;text-align:center;}' +
            '#season_match_list td.itm_ouzhi span.tm500-ls-ou-low{' +
            'background:#3c64db!important;color:#fff!important;font-weight:600!important;}' +
            '#season_match_list td.itm_ouzhi span.tm500-ls-ou-draw{' +
            'background:#9e9e9e!important;color:#fff!important;font-weight:600!important;}' +
            '#season_match_list td.itm_ouzhi span.tm500-ls-ou-high{' +
            'background:#ff9800!important;color:#fff!important;font-weight:600!important;}' +
            '#season_match_list tr.tr_hover td.itm_ouzhi span.tm500-ls-ou-low,' +
            '#season_match_list tr.tr_hover td.itm_ouzhi span.tm500-ls-ou-draw,' +
            '#season_match_list tr.tr_hover td.itm_ouzhi span.tm500-ls-ou-high{' +
            'color:#fff!important;}' +
            '#season_match_list .tm500-ls-euro-th{' +
            'display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;}' +
            '#season_match_list .tm500-ls-euro-sorts{display:inline-flex;align-items:center;gap:3px;}' +
            '#season_match_list .tm500-ls-euro-sort{' +
            'display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;' +
            'width:22px;height:22px;margin:0;padding:0;border:0;border-radius:4px;background:transparent;' +
            'cursor:pointer;line-height:0;user-select:none;color:#c5cad3;}' +
            '#season_match_list .tm500-ls-euro-sort__icon{display:block;fill:currentColor;pointer-events:none;}' +
            '#season_match_list .tm500-ls-euro-sort--h:hover,' +
            '#season_match_list .tm500-ls-euro-sort--h.tm500-ls-euro-sort--active{color:#3b6fd8;}' +
            '#season_match_list .tm500-ls-euro-sort--a:hover,' +
            '#season_match_list .tm500-ls-euro-sort--a.tm500-ls-euro-sort--active{color:#e07b2e;}' +
            '#season_match_list .tm500-ls-euro-sort:hover{background:rgba(0,0,0,.05);}' +
            '#season_match_list .tm500-ls-euro-sort--first{' +
            'box-shadow:inset 0 0 0 1px #d46b08;background:rgba(250,140,22,.18);}' +
            'html.tm500-ls-season-boot #season_match_round,' +
            'html.tm500-ls-season-boot #season_match_list{visibility:hidden;}' +
            'html.tm500-ls-season-boot.tm500-ls-ready #season_match_round,' +
            'html.tm500-ls-season-boot.tm500-ls-ready #season_match_list{visibility:visible;}' +
            'html.tm500-ls-season-switching #season_match_list.tm500-ls-season-loading{' +
            'opacity:.5;pointer-events:none;transition:opacity .12s ease;}' +
            '#season_match_round{min-height:28px;}' +
            '#season_match_round h3.lcol_tit.tm500-ls-current-ev{cursor:context-menu;}' +
            '#tm500-ls-season-cmp-pop{' +
            'position:fixed;z-index:100060;display:none;min-width:min(98vw,1020px);max-width:min(99vw,1320px);' +
            'padding:12px 16px 14px;border-radius:10px;border:1px solid #b8cfe4;' +
            'background:#fff;box-shadow:0 12px 32px rgba(15,23,42,.2);font-size:12px;color:#1e293b;}' +
            '#tm500-ls-season-cmp-pop.tm500-open{display:block;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-pop-hd{display:flex;align-items:center;justify-content:space-between;' +
            'margin-bottom:6px;font-weight:700;color:#334155;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-pop-close{' +
            'border:0;background:transparent;color:#64748b;font-size:18px;line-height:1;' +
            'cursor:pointer;padding:0 4px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-pop-close:hover{color:#1870c7;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-pop-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-pop-grid button{' +
            'padding:4px 2px;border-radius:4px;border:1px solid #d5dee8;background:#f8fafc;color:#334155;' +
            'cursor:pointer;font-size:12px;line-height:1.2;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-pop-grid button.tm500-on{' +
            'border-color:#8ec0f0;background:#f0f8ff;color:#3b7fc8;font-weight:600;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-pop-grid button.tm500-ls-cmp-focus{' +
            'border-color:#1D7DDF;background:#E8F7FF;color:#1D7DDF;font-weight:700;' +
            'box-shadow:0 0 0 1px rgba(29,125,223,.25);}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-round-nav{' +
            'display:grid;grid-template-columns:1fr auto 1fr;align-items:center;' +
            'gap:8px;margin:8px 0 10px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-nav-side-l{justify-self:start;min-width:0;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-round-nav-ctl{' +
            'justify-self:center;display:flex;align-items:center;gap:8px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-nav-side-r{justify-self:end;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-page-round{' +
            'display:flex;align-items:baseline;flex-wrap:wrap;gap:6px 8px;min-width:0;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-page-round-k{' +
            'font-size:11px;color:#7a8a9a;font-weight:600;white-space:nowrap;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-page-round-num{' +
            'font-size:12px;font-weight:700;color:#1870c7;white-space:nowrap;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-page-round-dates{' +
            'font-size:11px;color:#9aa8b4;font-weight:400;white-space:nowrap;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-bar-ctl{' +
            'display:inline-flex;align-items:stretch;flex-shrink:0;padding:2px;' +
            'border-radius:7px;border:1px solid #c8d4df;background:linear-gradient(180deg,#f3f6f9,#e9eef3);' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.85);gap:1px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-bar-btn{' +
            'border:0;margin:0;padding:3px 9px;min-width:0;height:22px;line-height:16px;' +
            'border-radius:5px;background:transparent;color:#6d7d8c;font-size:10px;font-weight:600;' +
            'letter-spacing:.02em;cursor:pointer;white-space:nowrap;transition:color .12s,background .12s,box-shadow .12s;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-bar-btn:hover{color:#3d5a73;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-bar-btn.tm500-on{' +
            'background:#fff;color:#1870c7;box-shadow:0 1px 2px rgba(15,23,42,.1);}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-bar-btn:not(.tm500-on){opacity:.72;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-bar-btn:focus-visible{outline:2px solid #8ec0f0;outline-offset:1px;}' +
            '#tm500-ls-season-cmp-pop.tm500-ls-cmp-hide-first .tm500-ls-cmp-th-first,' +
            '#tm500-ls-season-cmp-pop.tm500-ls-cmp-hide-first .tm500-ls-cmp-td-first{display:none!important;}' +
            '#tm500-ls-season-cmp-pop.tm500-ls-cmp-hide-fav .tm500-ls-cmp-th-fav,' +
            '#tm500-ls-season-cmp-pop.tm500-ls-cmp-hide-fav .tm500-ls-cmp-td-fav{display:none!important;}' +
            '#tm500-ls-season-cmp-pop.tm500-ls-cmp-hide-fav.tm500-ls-cmp-hide-first .tm500-ls-cmp-panel .tm500-ls-cmp-head,' +
            '#tm500-ls-season-cmp-pop.tm500-ls-cmp-hide-fav.tm500-ls-cmp-hide-first .tm500-ls-cmp-panel .tm500-ls-cmp-row{' +
            'grid-template-columns:minmax(72px,88px);}' +
            '#tm500-ls-season-cmp-pop.tm500-ls-cmp-hide-first:not(.tm500-ls-cmp-hide-fav) .tm500-ls-cmp-panel .tm500-ls-cmp-head,' +
            '#tm500-ls-season-cmp-pop.tm500-ls-cmp-hide-first:not(.tm500-ls-cmp-hide-fav) .tm500-ls-cmp-panel .tm500-ls-cmp-row{' +
            'grid-template-columns:minmax(72px,88px) minmax(0,1fr);}' +
            '#tm500-ls-season-cmp-pop.tm500-ls-cmp-hide-fav:not(.tm500-ls-cmp-hide-first) .tm500-ls-cmp-panel .tm500-ls-cmp-head,' +
            '#tm500-ls-season-cmp-pop.tm500-ls-cmp-hide-fav:not(.tm500-ls-cmp-hide-first) .tm500-ls-cmp-panel .tm500-ls-cmp-row{' +
            'grid-template-columns:minmax(72px,88px) minmax(0,1fr);}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-nav,' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-round-lab{' +
            'border:1px solid #b8c4d0;border-radius:4px;background:#f7f9fb;color:#334155;' +
            'cursor:pointer;padding:2px 8px;height:24px;line-height:20px;font-size:12px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-round-lab{min-width:72px;font-weight:600;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-round-grid-wrap{display:none;margin-bottom:8px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-round-grid-wrap.tm500-open{display:block;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-body{' +
            'max-height:min(76vh,520px);overflow:auto;position:relative;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-stack.tm500-ls-cmp-cols{' +
            'display:grid;grid-template-columns:repeat(var(--tm500-cmp-cols,3),minmax(340px,1fr));' +
            'gap:10px;align-items:start;min-width:min(100%,1040px);}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel{' +
            'min-width:0;border:1px solid #e2e8f0;border-radius:8px;padding:7px 6px 5px;background:#fff;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel-focus{' +
            'border-color:#7eb3e0;background:#fafcff;' +
            'box-shadow:0 1px 0 rgba(126,179,224,.2);}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel-hd{' +
            'margin:0 0 4px;text-align:center;font-size:12px;font-weight:700;color:#1870c7;line-height:1.3;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel-focus .tm500-ls-cmp-panel-hd{color:#1259a0;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-body.tm500-ls-cmp-busy{pointer-events:none;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-body.tm500-ls-cmp-busy::after{' +
            'content:"";position:absolute;inset:0;background:rgba(255,255,255,.55);' +
            'border-radius:6px;pointer-events:none;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-head,' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-row{' +
            'display:grid;grid-template-columns:minmax(118px,138px) minmax(0,1fr) minmax(0,1fr);' +
            'column-gap:14px;align-items:center;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel .tm500-ls-cmp-head,' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel .tm500-ls-cmp-row{' +
            'grid-template-columns:minmax(64px,76px) minmax(132px,1.25fr) minmax(132px,1.25fr);column-gap:8px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel .tm500-ls-cmp-th{font-size:10px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel .tm500-ls-cmp-row{padding:5px 3px;margin-bottom:4px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel .tm500-ls-cmp-total-wrap{padding:5px 4px 4px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel .tm500-ls-cmp-seasons-wrap{padding:5px 4px 2px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel .tm500-ls-cmp-seasons-cap{margin-bottom:4px;font-size:10px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel .tm500-ls-cmp-split{margin:8px 0 6px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel .tm500-ls-cmp-season{' +
            'flex-direction:column;align-items:flex-start;gap:2px;min-width:0;overflow:visible;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-season-top{' +
            'display:inline-flex;align-items:center;flex-wrap:nowrap;gap:2px;max-width:100%;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-go-ico{' +
            'display:inline-flex;align-items:center;justify-content:center;flex:none;' +
            'width:15px;height:15px;margin-left:1px;color:#d48806;line-height:0;pointer-events:none;' +
            'opacity:1;transition:opacity .15s,color .15s;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-go-ico--past,' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-row-visited-past .tm500-ls-cmp-go-ico{' +
            'color:#a8b4c0;opacity:.42;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-go-ico__svg{display:block;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel .tm500-ls-cmp-season-lbl{font-size:11px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel .tm500-ls-cmp-date{' +
            'font-size:9px;line-height:1.2;max-width:none;white-space:nowrap;' +
            'overflow:visible;text-overflow:clip;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel .tm500-ls-cmp-td{min-width:0;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel .tm500-ls-bar{' +
            'height:20px;min-width:132px;width:100%;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-panel .tm500-ls-bar-num{font-size:9px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-head{margin-bottom:4px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-th{' +
            'font-size:11px;color:#667;text-align:center;line-height:1.2;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-row{' +
            'padding:7px 6px;border-radius:6px;border:1px solid #e8edf2;margin-bottom:6px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-row[data-cmp-go]{cursor:pointer;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-row[data-cmp-go]:hover{' +
            'border-color:#9ec5e8;background:#f8fbff;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-total-wrap{' +
            'padding:8px 8px 6px;border-radius:8px;border:1px solid #8bb8dd;' +
            'background:linear-gradient(180deg,#e8f4fc 0%,#eef6fc 100%);' +
            'box-shadow:inset 0 1px 0 rgba(255,255,255,.75);}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-total-wrap .tm500-ls-cmp-row{' +
            'margin-bottom:0;border:none;background:transparent;padding:4px 2px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-row-total .tm500-ls-cmp-season-lbl{' +
            'font-size:13px;font-weight:800;color:#1a5a94;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-split{' +
            'height:0;margin:12px 2px 10px;border-top:1px solid #c8d8e8;' +
            'border-bottom:1px solid #fff;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-seasons-wrap{' +
            'padding:8px 8px 4px;border-radius:8px;border:1px solid #e8edf2;background:#fafbfc;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-seasons-cap{' +
            'margin:0 0 8px 2px;font-size:11px;font-weight:600;color:#7a8a9a;letter-spacing:.02em;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-shift-hint{' +
            'margin-left:6px;font-size:9px;font-weight:500;color:#b45309;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-shift-badge{' +
            'flex:0 0 auto;font-size:8px;font-weight:700;line-height:1.1;' +
            'color:#b45309;background:#fef3c7;border:1px solid #fbbf24;border-radius:2px;padding:0 2px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-row-shift{' +
            'background:linear-gradient(90deg,rgba(254,243,199,.35),transparent 70%);}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-season-lbl[data-cmp-sid]{cursor:pointer;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-date-shift{' +
            'background:#fff7ed;padding:0 2px;border-radius:2px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-date-outlier{' +
            'color:#c2410c;font-weight:700;text-decoration:underline dotted #fb923c;text-underline-offset:2px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-seasons-wrap .tm500-ls-cmp-row:last-child{margin-bottom:2px;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-row-on{border-color:#7eb3e0;background:#f5faff;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-season{' +
            'display:flex;align-items:baseline;justify-content:flex-start;gap:6px;min-width:0;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-season-lbl{' +
            'flex:0 0 auto;font-weight:700;color:#1870c7;line-height:1.2;white-space:nowrap;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-season-total .tm500-ls-cmp-season-lbl{color:#334155;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-date{' +
            'flex:0 1 auto;font-size:10px;font-weight:400;color:#9aa8b4;line-height:1.2;' +
            'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-td{min-width:0;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-bar{' +
            'display:flex;width:100%;height:20px;border-radius:3px;' +
            'overflow:hidden;background:#e8edf2;box-shadow:inset 0 1px 2px rgba(15,23,42,.06);}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-bar>span{' +
            'display:flex;align-items:center;justify-content:center;height:100%;min-width:0;box-sizing:border-box;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-bar-seg{cursor:default;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-bar-num{' +
            'font-size:10px;font-weight:700;line-height:1;color:#fff;text-shadow:0 0 1px rgba(0,0,0,.5);}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-bar>.tm500-ls-bar-empty{width:100%;background:#e8edf2;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-sg-win{background:#1890ff;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-sg-draw{background:#999;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-sg-loss{background:#fa8c16;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-sg-fav{background:#1890ff;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-sg-upset{background:#fa8c16;}' +
            '#tm500-ls-season-cmp-pop .tm500-ls-cmp-loading{padding:24px;text-align:center;color:#667;}';
        document.head.appendChild(st);
    }

    function parseLiansaiSeasonShortcuts() {
        const out = [];
        const links = document.querySelectorAll('#seaon_list_div .ldrop_list li a[href*="/zuqiu-"]');
        let i;
        for (i = 0; i < links.length; i++) {
            const a = links[i];
            const href = a.getAttribute('href') || '';
            const path = href.replace(/^https?:\/\/[^/]+/i, '');
            if (!/^\/zuqiu-\d+\/?(?:\?|#|$)/.test(path)) continue;
            const sm = path.match(/^\/zuqiu-(\d+)\/?/);
            if (!sm) continue;
            const raw = (a.getAttribute('title') || a.textContent || '').replace(/\s/g, '');
            let label = '';
            const ym = raw.match(/(\d{4})[-/](\d{2,4})/);
            if (ym) {
                const y2 = ym[2].length === 4 ? ym[2].slice(2) : ym[2];
                label = ym[1].slice(2) + '/' + y2;
            }
            if (!label) label = raw.replace(/赛季$/, '');
            const li = a.closest('li');
            out.push({
                sid: sm[1],
                href: a.href || ('https://liansai.500.com/zuqiu-' + sm[1] + '/'),
                label: label,
                current: !!(li && li.classList.contains('ldrop_list_on'))
            });
        }
        return out.slice(0, 4);
    }

    /** 赛季条须在 span.lcol_hd_lun 外，否则站点 span:eq(0) 轮次会写进赛季条产生「上一轮第N轮下一轮」残字。 */
    function repairLiansaiRoundDom() {
        const host = document.getElementById('season_match_round');
        if (!host) return;
        const lun = host.querySelector('span.lcol_hd_lun');
        if (!lun) return;
        function moveRoundNodes(from) {
            if (!from || from === lun) return;
            const bits = from.querySelectorAll('a[stat], .itm_lun');
            let k;
            for (k = 0; k < bits.length; k++) {
                if (!lun.contains(bits[k])) lun.appendChild(bits[k]);
            }
        }
        let innerBar = lun.querySelector(':scope > .tm500-ls-seasons, :scope > span.tm500-ls-seasons');
        if (innerBar) {
            moveRoundNodes(innerBar);
            if (innerBar.tagName === 'SPAN') {
                const rep = document.createElement('div');
                rep.className = 'tm500-ls-seasons';
                rep.dataset.tm500Key = innerBar.dataset.tm500Key || '';
                while (innerBar.firstChild) rep.appendChild(innerBar.firstChild);
                innerBar.replaceWith(rep);
                innerBar = rep;
            }
            if (lun.parentElement === host) host.insertBefore(innerBar, lun);
        }
        const bars = host.querySelectorAll(':scope > .tm500-ls-seasons, :scope > span.tm500-ls-seasons');
        let i;
        for (i = 0; i < bars.length; i++) {
            moveRoundNodes(bars[i]);
            if (bars[i].tagName === 'SPAN') {
                const rep = document.createElement('div');
                rep.className = 'tm500-ls-seasons';
                rep.dataset.tm500Key = bars[i].dataset.tm500Key || '';
                while (bars[i].firstChild) rep.appendChild(bars[i].firstChild);
                bars[i].replaceWith(rep);
            }
        }
        const kept = host.querySelector(':scope > .tm500-ls-seasons');
        const dupes = host.querySelectorAll(':scope > .tm500-ls-seasons');
        for (i = 1; i < dupes.length; i++) {
            if (dupes[i] !== kept) dupes[i].remove();
        }
        if (kept && kept.nextElementSibling !== lun) host.insertBefore(kept, lun);
        moveRoundNodes(kept);
        const strayRound = host.querySelectorAll(':scope > a[stat], :scope > .itm_lun');
        for (i = 0; i < strayRound.length; i++) {
            lun.appendChild(strayRound[i]);
        }
    }

    function ensureLiansaiSeasonButtons() {
        const host = document.getElementById('season_match_round');
        if (!host) return;
        const lun = host.querySelector('span.lcol_hd_lun');
        if (!lun) return;
        repairLiansaiRoundDom();
        const seasons = parseLiansaiSeasonShortcuts().slice().reverse();
        if (!seasons.length) return;
        let bar = host.querySelector(':scope > .tm500-ls-seasons');
        if (!bar) {
            bar = document.createElement('div');
            bar.className = 'tm500-ls-seasons';
            host.insertBefore(bar, lun);
        } else if (bar.tagName === 'SPAN') {
            const rep = document.createElement('div');
            rep.className = 'tm500-ls-seasons';
            rep.dataset.tm500Key = bar.dataset.tm500Key || '';
            while (bar.firstChild) rep.appendChild(bar.firstChild);
            bar.replaceWith(rep);
            bar = rep;
        }
        if (bar.parentElement !== host || bar.nextElementSibling !== lun) {
            host.insertBefore(bar, lun);
        }
        const key = seasons.map(function(s) { return s.sid + ':' + (s.current ? '1' : '0'); }).join('|');
        bar.dataset.tm500SeasonsJson = JSON.stringify(seasons);
        if (bar.dataset.tm500Key === key) return;
        bar.dataset.tm500Key = key;
        bar.innerHTML = '';
        let j;
        for (j = 0; j < seasons.length; j++) {
            const s = seasons[j];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = s.label;
            btn.dataset.sid = String(s.sid);
            btn.title = '切换至 ' + s.label + ' 赛季';
            if (s.current) btn.classList.add('tm500-on');
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                if (s.current) return;
                liansaiNavigateOtherSeason(s.href);
            });
            bar.appendChild(btn);
        }
    }

    function ensureLiansaiRoundCluster() {
        const lun = document.querySelector('#season_match_round span.lcol_hd_lun');
        if (!lun) return;
        const prev = lun.querySelector(':scope > a[stat="prev"]');
        const lab = lun.querySelector(':scope > .itm_lun');
        const next = lun.querySelector(':scope > a[stat="next"]');
        if (!prev && !lab && !next) return;
        let cluster = lun.querySelector(':scope > .tm500-ls-round-cluster');
        if (!cluster) {
            cluster = document.createElement('div');
            cluster.className = 'tm500-ls-round-cluster';
            lun.insertBefore(cluster, lun.firstChild);
        } else if (cluster.tagName === 'SPAN') {
            const rep = document.createElement('div');
            rep.className = 'tm500-ls-round-cluster';
            while (cluster.firstChild) rep.appendChild(cluster.firstChild);
            cluster.replaceWith(rep);
            cluster = rep;
        }
        if (prev && prev.parentElement !== cluster) cluster.appendChild(prev);
        if (lab && lab.parentElement !== cluster) cluster.appendChild(lab);
        if (next && next.parentElement !== cluster) cluster.appendChild(next);
    }

    function decorateLiansaiRoundNavArrows() {
        const lun = document.querySelector('#season_match_round span.lcol_hd_lun');
        if (!lun) return;
        const suffix = liansaiRoundTypeSuffix();
        const prev = lun.querySelector('a[stat="prev"]');
        const next = lun.querySelector('a[stat="next"]');
        if (prev) {
            prev.classList.add('tm500-ls-nav', 'tm500-ls-prev');
            if ((prev.textContent || '').replace(/\s/g, '')) prev.textContent = '';
            prev.title = '上一' + suffix;
            prev.setAttribute('aria-label', prev.title);
        }
        if (next) {
            next.classList.add('tm500-ls-nav', 'tm500-ls-next');
            if ((next.textContent || '').replace(/\s/g, '')) next.textContent = '';
            next.title = '下一' + suffix;
            next.setAttribute('aria-label', next.title);
        }
    }

    function markLiansaiRoundPicker() {
        const host = document.getElementById('season_match_round');
        if (!host) return;
        const lab = host.querySelector('.itm_lun');
        if (!lab) return;
        lab.classList.add('tm500-ls-round-btn');
        const suffix = liansaiRoundTypeSuffix();
        const num = (typeof matchObj !== 'undefined' && matchObj && matchObj.num) ? String(matchObj.num) : '';
        lab.setAttribute('title', num ? ('点击选择轮次，当前第' + num + suffix) : '点击选择轮次');
        ensureLiansaiRoundCluster();
        decorateLiansaiRoundNavArrows();
    }

    function hookLiansaiMatchObjRoundPage() {
        if (!window.matchObj) return;
        tm500LiansaiInstallRoundPagePatch();
        if (!matchObj.__tm500LiansaiHook) {
            matchObj.__tm500LiansaiHook = true;
        }
        if (!matchObj.__tm500LiansaiAjaxHook && typeof matchObj.ajax === 'function') {
            const origAjax = matchObj.ajax;
            matchObj.ajax = function(round) {
                if (!liansaiApplyingRound && !matchObj.__tm500ApplyingRound) {
                    liansaiRoundBarFilter = null;
                    clearLiansaiEuroOddsSortAndFilter();
                }
                const ret = origAjax.apply(matchObj, arguments);
                if (!liansaiApplyingRound && !matchObj.__tm500ApplyingRound) {
                    saveLiansaiRoundPreference(matchObj.num);
                }
                setTimeout(ensureLiansaiRoundStats, 60);
                setTimeout(ensureLiansaiRoundStats, 450);
                setTimeout(paintLiansaiOuzhiOdds, 60);
                setTimeout(paintLiansaiOuzhiOdds, 450);
                setTimeout(function() {
                    ensureLiansaiOuzhiThSort();
                    if (liansaiEuroOddsSort) resortLiansaiMatchTable();
                }, 80);
                setTimeout(function() {
                    ensureLiansaiOuzhiThSort();
                    paintLiansaiOuzhiOdds();
                    if (liansaiEuroOddsSort) resortLiansaiMatchTable();
                }, 480);
                return ret;
            };
            matchObj.__tm500LiansaiAjaxHook = true;
        }
    }

    function liansaiGoRound(roundNum) {
        if (!window.matchObj || typeof allRounds === 'undefined') return false;
        clearLiansaiRoundBarFilter();
        clearLiansaiEuroOddsSortAndFilter();
        const n = liansaiResolveRoundInAllRounds(roundNum);
        if (!n) return false;
        if (String(matchObj.num) === n) {
            saveLiansaiRoundPreference(n);
            setLiansaiRoundPopupOpen(false);
            return true;
        }
        matchObj.num = n;
        matchObj.roundPage(matchObj.num, matchObj.count, typeof roundType !== 'undefined' ? roundType : 'round');
        matchObj.ajax(matchObj.num);
        saveLiansaiRoundPreference(n);
        setLiansaiRoundPopupOpen(false);
        return true;
    }

    function ensureLiansaiRoundPopup() {
        let pop = document.getElementById('tm500-ls-round-pop');
        if (pop) return pop;
        pop = document.createElement('div');
        pop.id = 'tm500-ls-round-pop';
        pop.setAttribute('role', 'dialog');
        pop.innerHTML =
            '<div class="tm500-ls-pop-hd"><span class="tm500-ls-pop-title">选择轮次</span>' +
            '<button type="button" class="tm500-ls-pop-close" title="关闭">×</button></div>' +
            '<div class="tm500-ls-pop-grid"></div>';
        document.body.appendChild(pop);
        pop.querySelector('.tm500-ls-pop-close').addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            setLiansaiRoundPopupOpen(false);
        });
        return pop;
    }

    function syncLiansaiRoundPopupActive() {
        const pop = document.getElementById('tm500-ls-round-pop');
        if (!pop || !pop.classList.contains('tm500-open')) return;
        const cur = (window.matchObj && matchObj.num != null) ? String(matchObj.num) : '';
        const btns = pop.querySelectorAll('.tm500-ls-pop-grid button');
        let i;
        for (i = 0; i < btns.length; i++) {
            btns[i].classList.toggle('tm500-on', btns[i].getAttribute('data-round') === cur);
        }
    }

    function rebuildLiansaiRoundPopupGrid() {
        if (typeof allRounds === 'undefined' || !allRounds || !allRounds.length) return;
        const pop = ensureLiansaiRoundPopup();
        const grid = pop.querySelector('.tm500-ls-pop-grid');
        if (!grid) return;
        const suffix = liansaiRoundTypeSuffix();
        const cols = allRounds.length > 30 ? 6 : (allRounds.length > 16 ? 5 : 4);
        grid.style.gridTemplateColumns = 'repeat(' + cols + ', 1fr)';
        const title = pop.querySelector('.tm500-ls-pop-title');
        if (title) title.textContent = '选择' + suffix + '次';
        const cur = (window.matchObj && matchObj.num != null) ? String(matchObj.num) : '';
        const sig = allRounds.join(',') + '|' + cols + '|' + suffix;
        if (grid.dataset.tm500Sig === sig) {
            syncLiansaiRoundPopupActive();
            return;
        }
        grid.dataset.tm500Sig = sig;
        grid.innerHTML = '';
        let i;
        for (i = 0; i < allRounds.length; i++) {
            const r = allRounds[i];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('data-round', String(r));
            btn.textContent = String(r);
            btn.title = '第' + r + suffix;
            if (String(r) === cur) btn.classList.add('tm500-on');
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                liansaiGoRound(r);
            });
            grid.appendChild(btn);
        }
    }

    function placeLiansaiRoundPopup(anchor) {
        const pop = ensureLiansaiRoundPopup();
        rebuildLiansaiRoundPopupGrid();
        pop.classList.add('tm500-open');
        liansaiRoundPopupOpen = true;
        const rect = anchor.getBoundingClientRect();
        let left = rect.left;
        let top = rect.bottom + 6;
        const pw = pop.offsetWidth || 280;
        const ph = pop.offsetHeight || 200;
        if (left + pw > window.innerWidth - 8) left = Math.max(8, window.innerWidth - pw - 8);
        if (top + ph > window.innerHeight - 8) top = Math.max(8, rect.top - ph - 6);
        pop.style.left = Math.round(left) + 'px';
        pop.style.top = Math.round(top) + 'px';
    }

    function setLiansaiRoundPopupOpen(on) {
        const pop = document.getElementById('tm500-ls-round-pop');
        liansaiRoundPopupOpen = !!on;
        if (pop) pop.classList.toggle('tm500-open', liansaiRoundPopupOpen);
    }

    function onLiansaiRoundHostClick(e) {
        const t = e.target;
        if (!t || !t.closest) return;
        const lab = t.closest('#season_match_round .itm_lun.tm500-ls-round-btn');
        if (!lab) return;
        e.preventDefault();
        e.stopPropagation();
        if (liansaiRoundPopupOpen) {
            setLiansaiRoundPopupOpen(false);
            return;
        }
        placeLiansaiRoundPopup(lab);
    }

    function refreshLiansaiSeasonRoundUi() {
        if (!isLiansaiZuqiuPage()) return;
        repairLiansaiRoundDom();
        hookLiansaiMatchObjRoundPage();
        if (window.matchObj && matchObj.num != null && matchObj.count) {
            const lun = document.querySelector('#season_match_round > span.lcol_hd_lun');
            if (lun && !lun.querySelector('.itm_lun')) {
                tm500LiansaiRenderRoundPage(
                    matchObj.num,
                    matchObj.count,
                    typeof roundType !== 'undefined' ? roundType : 'round'
                );
            }
        }
        ensureLiansaiSeasonButtons();
        markLiansaiRoundPicker();
        syncLiansaiRoundPopupActive();
        ensureLiansaiRoundStats();
        paintLiansaiOuzhiOdds();
        ensureLiansaiOuzhiThSort();
        ensureLiansaiOuzhiSortHostEvents();
        markLiansaiCurrentEventTitle();
        startLiansaiRoundStatsObserver();
        liansaiFinishSeasonUiBoot();
    }

    function startLiansaiSeasonTools() {
        if (!isLiansaiZuqiuPage()) return;
        if (document.documentElement.dataset.tm500LiansaiRound) return;
        document.documentElement.dataset.tm500LiansaiRound = '1';
        try {
            if (sessionStorage.getItem(LIANSAI_HARD_NAV_KEY) === '1') {
                document.documentElement.classList.add('tm500-ls-season-boot');
                sessionStorage.removeItem(LIANSAI_HARD_NAV_KEY);
            }
        } catch (e) { /* ignore */ }
        injectLiansaiSeasonRoundStyle();
        ensureLiansaiOuzhiSortHostEvents();
        startLiansaiRoundStatsObserver();
        const boot = function() { refreshLiansaiSeasonRoundUi(); };
        boot();
        window.addEventListener('load', boot);
        const waitMatchObj = setInterval(function() {
            if (!window.matchObj) return;
            hookLiansaiMatchObjRun();
            hookLiansaiMatchObjRoundPage();
            refreshLiansaiSeasonRoundUi();
            if (!document.querySelector('#season_match_round .itm_lun')) return;
            scheduleLiansaiPersistedRoundApply();
            clearInterval(waitMatchObj);
        }, 80);
        window.addEventListener('pagehide', function() {
            saveLiansaiRoundPreference(getLiansaiCurrentRoundFromUi());
        });
        document.addEventListener('click', onLiansaiRoundHostClick, true);
        document.addEventListener('contextmenu', onLiansaiCurrentEventContextMenu, true);
        document.addEventListener('click', function(e) {
            const t = e.target;
            if (!t || !t.closest) return;
            const a = t.closest('#seaon_list_div .ldrop_list a[href*="/zuqiu-"]');
            if (!a) return;
            const li = a.closest('li');
            if (li && li.classList.contains('ldrop_list_on')) return;
            e.preventDefault();
            liansaiNavigateOtherSeason(a.getAttribute('href') || a.href);
        }, true);
        document.addEventListener('pointerdown', function(e) {
            const t = e.target;
            if (t && t.closest) {
                if (t.closest('#tm500-ls-season-cmp-pop') ||
                    t.closest('#season_match_round h3.lcol_tit')) {
                    return;
                }
            }
            if (liansaiSeasonCompareOpen) setLiansaiSeasonCompareOpen(false);
            if (!liansaiRoundPopupOpen) return;
            if (t && t.closest && (t.closest('#tm500-ls-round-pop') || t.closest('#season_match_round .itm_lun'))) {
                return;
            }
            setLiansaiRoundPopupOpen(false);
        }, true);
        document.addEventListener('keydown', function(e) {
            if (e.key !== 'Escape') return;
            if (liansaiSeasonCompareOpen) setLiansaiSeasonCompareOpen(false);
            if (liansaiRoundPopupOpen) setLiansaiRoundPopupOpen(false);
        }, true);
        setInterval(boot, 1200);
    }

    function isLiveScorePage() {
        return /(^|\.)live\.500\.com$/i.test(location.hostname);
    }

    /**
     * 胜负奖金列：只给打出比分的那一格上色（页面用 .op4 标出）。
     * 下拉里的胜负奖金、澳*、平均欧赔等都同样处理。
     * 胜、负里赔率较低的是首赔（蓝），较高的是末赔（橙），平局是黄。
     */
    function paintLiveSpfOddsCell(td) {
        if (!td) return;
        const spans = td.querySelectorAll('span');
        const roles = ['tm500-sp-low', 'tm500-sp-draw', 'tm500-sp-high'];
        let i;
        for (i = 0; i < spans.length; i++) {
            spans[i].classList.remove(roles[0], roles[1], roles[2]);
        }
        if (spans.length < 3) return;
        let hit = -1;
        for (i = 0; i < 3; i++) {
            if (spans[i].classList.contains('op4')) hit = i;
        }
        if (hit < 0) return;
        if (hit === 1) {
            spans[hit].classList.add(roles[1]);
            return;
        }
        const home = parseFloat((spans[0].textContent || '').replace(/\s/g, ''));
        const away = parseFloat((spans[2].textContent || '').replace(/\s/g, ''));
        const mine = hit === 0 ? home : away;
        const other = hit === 0 ? away : home;
        if (!isFinite(mine) || mine <= 0) return;
        spans[hit].classList.add(isFinite(other) && other > 0 && mine > other ? roles[2] : roles[0]);
    }

    function paintLiveSpfOdds() {
        const table = document.getElementById('table_match');
        if (!table) return;
        const cells = table.querySelectorAll('td.bf_op');
        let i;
        for (i = 0; i < cells.length; i++) paintLiveSpfOddsCell(cells[i]);
    }

    function liveOddsTypeKey() {
        const sel = document.getElementById('sel_odds');
        return (sel && sel.value) || 'sp';
    }

    function liveSpSortValue(tr, index) {
        const fid = tr.getAttribute('fid');
        const list = window.liveOddsList;
        const pack = fid && list && list[fid];
        const arr = pack && pack[liveOddsTypeKey()];
        if (arr) {
            const n = parseFloat(arr[index]);
            return isFinite(n) && n > 0 ? n : Infinity;
        }
        const spans = tr.querySelectorAll('td.bf_op span');
        if (spans.length > index) {
            const n = parseFloat((spans[index].textContent || '').replace(/\s/g, ''));
            if (isFinite(n) && n > 0) return n;
        }
        return Infinity;
    }

    function liveSpPair(tr) {
        const fid = tr.getAttribute('fid');
        const list = window.liveOddsList;
        const pack = fid && list && list[fid];
        const arr = pack && pack[liveOddsTypeKey()];
        let home = NaN;
        let away = NaN;
        if (arr) {
            home = parseFloat(arr[0]);
            away = parseFloat(arr[2]);
        } else {
            const spans = tr.querySelectorAll('td.bf_op span');
            if (spans.length >= 3) {
                home = parseFloat((spans[0].textContent || '').replace(/\s/g, ''));
                away = parseFloat((spans[2].textContent || '').replace(/\s/g, ''));
            }
        }
        return {
            home: isFinite(home) && home > 0 ? home : NaN,
            away: isFinite(away) && away > 0 ? away : NaN
        };
    }

    function liveRowSpSidePass(tr) {
        const btn = document.querySelector('#tm500-live-sort button[data-sort].tm500-on');
        if (!btn) return true;
        const index = parseInt(btn.getAttribute('data-sort'), 10);
        const pair = liveSpPair(tr);
        if (index === 0) return isFinite(pair.home) && isFinite(pair.away) && pair.home < pair.away;
        if (index === 2) return isFinite(pair.away) && isFinite(pair.home) && pair.away < pair.home;
        return true;
    }

    function resortLiveBoardIfNeeded() {
        const btn = document.querySelector('#tm500-live-sort button[data-sort].tm500-on');
        if (!btn) return;
        sortLiveBoardBySp(parseInt(btn.getAttribute('data-sort'), 10) || 0);
    }

    function sortLiveBoardBySp(index) {
        const table = document.getElementById('table_match');
        if (!table) return;
        const tbody = table.tBodies && table.tBodies[0];
        if (!tbody) return;
        const rows = Array.prototype.slice.call(tbody.querySelectorAll('tr[fid]'));
        rows.sort(function(a, b) {
            const av = liveSpSortValue(a, index);
            const bv = liveSpSortValue(b, index);
            if (av !== bv) return av - bv;
            const ao = parseInt(a.getAttribute('order') || '0', 10);
            const bo = parseInt(b.getAttribute('order') || '0', 10);
            return ao - bo;
        });
        let i;
        for (i = 0; i < rows.length; i++) tbody.appendChild(rows[i]);
    }

    function restoreLiveBoardOrder() {
        const table = document.getElementById('table_match');
        if (!table) return;
        const tbody = table.tBodies && table.tBodies[0];
        if (!tbody) return;
        const rows = Array.prototype.slice.call(tbody.querySelectorAll('tr[fid]'));
        rows.sort(function(a, b) {
            const ao = parseInt(a.getAttribute('order') || '0', 10);
            const bo = parseInt(b.getAttribute('order') || '0', 10);
            return ao - bo;
        });
        let i;
        for (i = 0; i < rows.length; i++) tbody.appendChild(rows[i]);
    }

    function injectLiveBoardStyle() {
        const id = 'tm500-live-board-style-10';
        const oldIds = ['tm500-live-board-style', 'tm500-live-board-style-2', 'tm500-live-board-style-3', 'tm500-live-board-style-4', 'tm500-live-board-style-5', 'tm500-live-board-style-6', 'tm500-live-board-style-7', 'tm500-live-board-style-8', 'tm500-live-board-style-9'];
        let oi;
        for (oi = 0; oi < oldIds.length; oi++) {
            const old = document.getElementById(oldIds[oi]);
            if (old) old.remove();
        }
        if (document.getElementById(id)) return;
        const s = document.createElement('style');
        s.id = id;
        s.textContent =
            '#table_match td.bf_op span.op4{background:transparent!important;color:inherit!important;box-shadow:none!important;}' +
            '#table_match td.bf_op span.tm500-sp-low{background:#C9E6FF!important;color:#1D7DDF!important;box-shadow:none!important;}' +
            '#table_match td.bf_op span.tm500-sp-draw{background:#FFF6D6!important;color:#E6A100!important;box-shadow:none!important;}' +
            '#table_match td.bf_op span.tm500-sp-high{background:#FFD8C2!important;color:#D35400!important;box-shadow:none!important;}' +
            '#tm500-live-sort{' +
            'position:fixed;z-index:10020;display:flex;flex-direction:column;gap:6px;align-items:stretch;' +
            '}' +
            '#tm500-live-sort button{' +
            'padding:4px 8px;border:1px solid #C9D4E5;border-radius:4px;' +
            'background:#fff;color:#234;font-size:12px;line-height:18px;cursor:pointer;' +
            'box-shadow:0 1px 4px rgba(0,0,0,.12);white-space:nowrap;' +
            '}' +
            '#tm500-live-sort button.tm500-on{background:#E8F7FF;border-color:#1D7DDF;color:#1D7DDF;font-weight:700;}' +
            '#tm500-live-pk-wrap,#tm500-live-lg-wrap{position:relative;}' +
            '#tm500-live-pk,#tm500-live-lg{' +
            'display:none;position:absolute;top:0;right:calc(100% + 6px);' +
            'min-width:228px;padding:8px;background:#fff;border:1px solid #D5DEEA;border-radius:8px;' +
            'box-shadow:0 8px 24px rgba(15,35,60,.18);' +
            '}' +
            '#tm500-live-lg{min-width:260px;max-width:320px;}' +
            '#tm500-live-lg .tm500-lg-group{margin-top:8px;}' +
            '#tm500-live-lg button.tm500-lg-head{display:block;width:100%;text-align:left;border:none;background:transparent;box-shadow:none;padding:2px 4px;font-weight:700;border-radius:4px;}' +
            '#tm500-live-lg button.tm500-lg-head.tm500-on{background:#E8F7FF;color:#1D7DDF;}' +
            '#tm500-live-lg .tm500-lg-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;}' +
            '#tm500-live-lg .tm500-lg-chips button{width:auto;}' +
            '#tm500-live-pk.tm500-open,#tm500-live-lg.tm500-open{display:block;}' +
            '#tm500-live-pk .tm500-live-pk-title,#tm500-live-lg .tm500-live-pk-title{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;color:#667;line-height:16px;margin-bottom:4px;}' +
            '#tm500-live-pk .tm500-live-pk-fmt{flex:none;padding:1px 6px;}' +
            '#tm500-live-pk .tm500-pk-row{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px;}' +
            '#tm500-live-pk .tm500-pk-row.tm500-pk-mid{grid-template-columns:1fr;}' +
            '#tm500-live-pk .tm500-pk-row button{width:100%;padding:3px 6px;font-size:12px;}' +
            '#tm500-live-pk button.tm500-pk-empty{visibility:hidden;pointer-events:none;box-shadow:none;}' +
            '#table_match .pk a[data-ao]{cursor:pointer;}' +
            '#table_match .pk a.tm500-pk-on{background:#1D7DDF!important;color:#fff!important;border-radius:3px;}' +
            '.home2026-right-float,#pc_ad_hf,#pc_ad_cc{display:none!important;}';
        (document.head || document.documentElement).appendChild(s);
    }

    function ensureLiveSortButtons() {
        if (document.getElementById('tm500-live-sort')) return;
        if (!document.getElementById('table_match')) return;
        const box = document.createElement('div');
        box.id = 'tm500-live-sort';
        const specs = [
            { index: 0, text: '主场首赔' },
            { index: 2, text: '客场首赔' }
        ];
        let i;
        for (i = 0; i < specs.length; i++) {
            (function(spec) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.setAttribute('data-sort', String(spec.index));
                btn.textContent = spec.text;
                btn.setAttribute('title', spec.index === 0
                    ? '只显示主胜赔率，且主胜赔率低于客胜'
                    : '只显示客胜赔率，且客胜赔率低于主胜');
                btn.addEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    const wasOn = btn.classList.contains('tm500-on');
                    const all = box.querySelectorAll('button[data-sort]');
                    let j;
                    for (j = 0; j < all.length; j++) all[j].classList.remove('tm500-on');
                    if (wasOn) {
                        restoreLiveBoardOrder();
                        applyLivePkFilter();
                        return;
                    }
                    btn.classList.add('tm500-on');
                    sortLiveBoardBySp(spec.index);
                    applyLivePkFilter();
                });
                box.appendChild(btn);
            })(specs[i]);
        }
        const wrap = document.createElement('div');
        wrap.id = 'tm500-live-pk-wrap';
        const pkBtn = document.createElement('button');
        pkBtn.type = 'button';
        pkBtn.id = 'tm500-live-pk-btn';
        pkBtn.textContent = '亚盘';
        pkBtn.setAttribute('title', '弹出亚盘筛选。左击多选，右击单选');
        pkBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            setLivePkOpen(!livePkOpen);
        });
        const pk = document.createElement('div');
        pk.id = 'tm500-live-pk';
        wrap.appendChild(pkBtn);
        wrap.appendChild(pk);
        box.appendChild(wrap);
        const lgWrap = document.createElement('div');
        lgWrap.id = 'tm500-live-lg-wrap';
        const lgBtn = document.createElement('button');
        lgBtn.type = 'button';
        lgBtn.id = 'tm500-live-lg-btn';
        lgBtn.textContent = '联赛快选';
        lgBtn.setAttribute('title', '标题可选中整组。联赛左击多选，右击只留一项');
        lgBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            setLiveLgOpen(!liveLgOpen);
        });
        const lg = document.createElement('div');
        lg.id = 'tm500-live-lg';
        lgWrap.appendChild(lgBtn);
        lgWrap.appendChild(lg);
        box.appendChild(lgWrap);
        document.body.appendChild(box);
        refreshLivePkChips();
        refreshLiveLgChips();
        placeLiveSortBar();
    }

    function placeLiveSortBar() {
        const box = document.getElementById('tm500-live-sort');
        const table = document.getElementById('table_match');
        if (!box || !table) return;
        const rect = table.getBoundingClientRect();
        const w = box.offsetWidth || 0;
        let left = rect.right + 8;
        if (left + w > window.innerWidth - 8) left = Math.max(8, window.innerWidth - w - 8);
        const header = document.querySelector('.header2026');
        const headerBottom = header ? header.getBoundingClientRect().bottom : 0;
        const pinTop = Math.max(8, headerBottom + 8);
        let top = rect.top;
        if (top < pinTop) top = pinTop;
        box.style.position = 'fixed';
        box.style.left = Math.round(left) + 'px';
        box.style.top = Math.round(top) + 'px';
        box.style.right = 'auto';
    }

    let livePkOpen = false;

    function setLivePkOpen(on) {
        livePkOpen = !!on;
        const panel = document.getElementById('tm500-live-pk');
        if (panel) panel.classList.toggle('tm500-open', livePkOpen);
        const btn = document.getElementById('tm500-live-pk-btn');
        if (btn) btn.classList.toggle('tm500-on', livePkOpen || Object.keys(livePkSelected).length > 0);
    }

    let liveLgOpen = false;
    const liveLgSelected = {};
    let liveLgNamesKey = '';
    const liveLgGroupLabels = ['五大联赛', '非五大 · 联赛', '非五大 · 杯赛'];
    const liveBig5Order = ['英超', '西甲', '意甲', '德甲', '法甲'];
    const liveCupNames = {
        '欧冠': 1, '欧罗巴': 1, '欧联': 1, '欧协联': 1, '欧协': 1, '欧会杯': 1,
        '世界杯': 1, '欧洲冠军联赛': 1, '欧罗巴联赛': 1, '欧洲协会联赛': 1, '欧国联': 1
    };

    function liveLeagueName(tr) {
        const gy = String((tr && tr.getAttribute('gy')) || '');
        const part = gy.split(',')[0].replace(/\s/g, '');
        if (part) return part;
        const a = tr && tr.querySelector('td.ssbox_01 a, td.revamp-league a');
        return String((a && a.textContent) || '').replace(/\s/g, '');
    }

    function liveLeagueIsBig5Menu(name) {
        if (!name) return false;
        if (liveBig5Order.indexOf(name) >= 0) return true;
        return name === '英格兰超级联赛' || name === '西班牙甲级联赛' ||
            name === '意大利甲级联赛' || name === '德国甲级联赛' || name === '法国甲级联赛';
    }

    function liveLeagueIsCup(name) {
        if (!name || liveLeagueIsBig5Menu(name)) return false;
        if (liveCupNames[name]) return true;
        return name.indexOf('杯') >= 0 || name.indexOf('欧国联') >= 0;
    }

    function liveLgCatalog() {
        const rows = document.querySelectorAll('#table_match tr[fid]');
        const seen = {};
        const order = [];
        let i;
        for (i = 0; i < rows.length; i++) {
            const name = liveLeagueName(rows[i]);
            if (!name || seen[name]) continue;
            seen[name] = 1;
            order.push(name);
        }
        const big5 = [];
        const leagues = [];
        const cups = [];
        for (i = 0; i < liveBig5Order.length; i++) {
            if (seen[liveBig5Order[i]]) big5.push(liveBig5Order[i]);
        }
        for (i = 0; i < order.length; i++) {
            const name = order[i];
            if (liveLeagueIsBig5Menu(name)) {
                if (big5.indexOf(name) < 0) big5.push(name);
            } else if (liveLeagueIsCup(name)) {
                cups.push(name);
            } else {
                leagues.push(name);
            }
        }
        return { big5: big5, leagues: leagues, cups: cups, key: big5.concat(leagues, cups).join('\n') };
    }

    function liveLgMembers(label) {
        const cat = liveLgCatalog();
        if (label === '五大联赛') return cat.big5;
        if (label === '非五大 · 联赛') return cat.leagues;
        if (label === '非五大 · 杯赛') return cat.cups;
        return [];
    }

    function liveLgIsGroup(value) {
        return liveLgGroupLabels.indexOf(value) >= 0;
    }

    function liveLgExpand(list) {
        const out = [];
        const seen = {};
        let i;
        let j;
        for (i = 0; i < list.length; i++) {
            const value = list[i];
            const items = liveLgIsGroup(value) ? liveLgMembers(value) : [value];
            for (j = 0; j < items.length; j++) {
                if (!items[j] || seen[items[j]]) continue;
                seen[items[j]] = 1;
                out.push(items[j]);
            }
        }
        return out;
    }

    function liveLgCollapse(list) {
        let next = list.slice();
        let g;
        let i;
        for (g = 0; g < liveLgGroupLabels.length; g++) {
            const members = liveLgMembers(liveLgGroupLabels[g]);
            if (!members.length) continue;
            let all = true;
            for (i = 0; i < members.length; i++) {
                if (next.indexOf(members[i]) < 0) {
                    all = false;
                    break;
                }
            }
            if (!all) continue;
            next = next.filter(function(value) {
                return members.indexOf(value) < 0;
            });
            next.push(liveLgGroupLabels[g]);
        }
        return next;
    }

    function liveLgSet(list) {
        const keys = Object.keys(liveLgSelected);
        let i;
        for (i = 0; i < keys.length; i++) delete liveLgSelected[keys[i]];
        for (i = 0; i < list.length; i++) {
            if (list[i]) liveLgSelected[list[i]] = 1;
        }
    }

    function liveLgGroupIsOn(label) {
        const keys = Object.keys(liveLgSelected);
        if (keys.indexOf(label) >= 0) return true;
        const members = liveLgMembers(label);
        if (!members.length) return false;
        const expanded = liveLgExpand(keys);
        let i;
        for (i = 0; i < members.length; i++) {
            if (expanded.indexOf(members[i]) < 0) return false;
        }
        return true;
    }

    function liveLgChipIsOn(name) {
        return liveLgExpand(Object.keys(liveLgSelected)).indexOf(name) >= 0;
    }

    function setLiveLgOpen(on) {
        liveLgOpen = !!on;
        const panel = document.getElementById('tm500-live-lg');
        if (panel) panel.classList.toggle('tm500-open', liveLgOpen);
        refreshLiveLgButton();
    }

    function refreshLiveLgButton() {
        const btn = document.getElementById('tm500-live-lg-btn');
        const n = Object.keys(liveLgSelected).length;
        if (btn) {
            btn.textContent = n ? ('联赛快选(' + n + ')') : '联赛快选';
            btn.classList.toggle('tm500-on', liveLgOpen || n > 0);
        }
        const heads = document.querySelectorAll('#tm500-live-lg button[data-lg-group]');
        const chips = document.querySelectorAll('#tm500-live-lg button[data-lg]');
        let i;
        for (i = 0; i < heads.length; i++) {
            heads[i].classList.toggle('tm500-on', liveLgGroupIsOn(heads[i].getAttribute('data-lg-group')));
        }
        for (i = 0; i < chips.length; i++) {
            chips[i].classList.toggle('tm500-on', liveLgChipIsOn(chips[i].getAttribute('data-lg')));
        }
    }

    function liveRowLeaguePass(tr) {
        const keys = Object.keys(liveLgSelected);
        if (!keys.length) return true;
        const name = liveLeagueName(tr);
        if (!name) return false;
        return liveLgExpand(keys).indexOf(name) >= 0;
    }

    function chooseLiveLg(name, exclusive) {
        if (!name) return;
        let next = liveLgExpand(Object.keys(liveLgSelected));
        if (exclusive) {
            const onlyThis = next.length === 1 && next[0] === name;
            next = onlyThis ? [] : [name];
        } else if (next.indexOf(name) >= 0) {
            next = next.filter(function(value) { return value !== name; });
        } else {
            next.push(name);
        }
        liveLgSet(liveLgCollapse(next));
        applyLivePkFilter();
    }

    function chooseLiveLgGroup(label, exclusive) {
        if (!label) return;
        const members = liveLgMembers(label);
        let next = liveLgExpand(Object.keys(liveLgSelected));
        if (exclusive) {
            next = liveLgGroupIsOn(label) ? next.filter(function(value) {
                return members.indexOf(value) < 0;
            }) : members.slice();
        } else if (liveLgGroupIsOn(label)) {
            next = next.filter(function(value) { return members.indexOf(value) < 0; });
        } else {
            let i;
            for (i = 0; i < members.length; i++) {
                if (next.indexOf(members[i]) < 0) next.push(members[i]);
            }
        }
        liveLgSet(liveLgCollapse(next));
        applyLivePkFilter();
    }

    function appendLiveLgGroup(box, label, names) {
        if (!names.length) return;
        const group = document.createElement('div');
        group.className = 'tm500-lg-group';
        const head = document.createElement('button');
        head.type = 'button';
        head.className = 'tm500-lg-head';
        head.setAttribute('data-lg-group', label);
        head.textContent = label;
        head.setAttribute('title', '左击选中或取消整组，右击已选则取消');
        group.appendChild(head);
        const chips = document.createElement('div');
        chips.className = 'tm500-lg-chips';
        let i;
        for (i = 0; i < names.length; i++) {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.setAttribute('data-lg', names[i]);
            chip.textContent = names[i];
            chip.setAttribute('title', '左击多选，右击只留此项');
            chips.appendChild(chip);
        }
        group.appendChild(chips);
        box.appendChild(group);
    }

    function refreshLiveLgChips() {
        const box = document.getElementById('tm500-live-lg');
        if (!box) return;
        const cat = liveLgCatalog();
        if (cat.key !== liveLgNamesKey) {
            liveLgNamesKey = cat.key;
            const opened = box.classList.contains('tm500-open');
            box.textContent = '';
            const title = document.createElement('div');
            title.className = 'tm500-live-pk-title';
            title.textContent = '多选，右击只留一项';
            box.appendChild(title);
            if (cat.big5.length) {
                appendLiveLgGroup(box, '五大联赛', cat.big5);
                appendLiveLgGroup(box, '非五大 · 联赛', cat.leagues);
                appendLiveLgGroup(box, '非五大 · 杯赛', cat.cups);
            } else {
                const flat = document.createElement('div');
                flat.className = 'tm500-lg-chips';
                const names = cat.leagues.concat(cat.cups);
                let i;
                for (i = 0; i < names.length; i++) {
                    const chip = document.createElement('button');
                    chip.type = 'button';
                    chip.setAttribute('data-lg', names[i]);
                    chip.textContent = names[i];
                    chip.setAttribute('title', '左击多选，右击只留此项');
                    flat.appendChild(chip);
                }
                box.appendChild(flat);
            }
            if (opened) box.classList.add('tm500-open');
        }
        refreshLiveLgButton();
    }

    const livePkSelected = {};
    let livePkNamesKey = '';
    let livePkNumeric = false;

    function livePkNumberText(name) {
        const lines = {
            '平手': '0',
            '平手/半球': '-0/0.5',
            '半球': '-0.5',
            '半球/一球': '-0.5/1',
            '一球': '-1',
            '一球/球半': '-1/1.5',
            '球半': '-1.5',
            '球半/两球': '-1.5/2',
            '两球': '-2',
            '两球/两球半': '-2/2.5',
            '两球半': '-2.5',
            '两球半/三球': '-2.5/3',
            '受平手/半球': '+0/0.5',
            '受半球': '+0.5',
            '受半球/一球': '+0.5/1',
            '受一球': '+1',
            '受一球/球半': '+1/1.5',
            '受球半': '+1.5',
            '受球半/两球': '+1.5/2',
            '受两球': '+2',
            '受两球/两球半': '+2/2.5',
            '受两球半': '+2.5',
            '受两球半/三球': '+2.5/3'
        };
        return lines[name] || name;
    }

    function livePkDisplayName(name) {
        if (!name) return '';
        return livePkNumeric ? livePkNumberText(name) : name;
    }

    function livePkLabel(el) {
        if (!el) return '';
        const shown = String(el.textContent || '').replace(/\s+/g, '');
        if (shown) return shown;
        return String(el.getAttribute('data-pb') || el.getAttribute('data-ao') || '').replace(/\s+/g, '');
    }

    function livePkRank(name) {
        const defs = [
            ['受两球半/三球', -2.75], ['受两球/两球半', -2.25], ['受球半/两球', -1.75],
            ['受一球/球半', -1.25], ['受半球/一球', -0.75], ['受平手/半球', -0.25],
            ['受两球半', -2.5], ['受两球', -2], ['受球半', -1.5], ['受一球', -1], ['受半球', -0.5],
            ['两球半/三球', 2.75], ['两球/两球半', 2.25], ['球半/两球', 1.75],
            ['一球/球半', 1.25], ['半球/一球', 0.75], ['平手/半球', 0.25],
            ['两球半', 2.5], ['两球', 2], ['球半', 1.5], ['一球', 1], ['半球', 0.5],
            ['平手', 0]
        ];
        let i;
        for (i = 0; i < defs.length; i++) {
            if (name === defs[i][0]) return defs[i][1];
        }
        return 99;
    }

    function collectLivePkNames() {
        const seen = {};
        const out = [];
        const links = document.querySelectorAll('#table_match .pk a[data-ao]');
        let i;
        for (i = 0; i < links.length; i++) {
            const name = livePkLabel(links[i]);
            if (!name || seen[name]) continue;
            seen[name] = 1;
            out.push(name);
        }
        out.sort(function(a, b) {
            return livePkRank(a) - livePkRank(b);
        });
        return out;
    }

    function applyLivePkFilter() {
        const keys = Object.keys(livePkSelected);
        const active = keys.length > 0;
        const rows = document.querySelectorAll('#table_match tr[fid]');
        let i;
        for (i = 0; i < rows.length; i++) {
            const tr = rows[i];
            const a = tr.querySelector('.pk a[data-ao]');
            const name = a ? livePkLabel(a) : '';
            const on = !!(name && livePkSelected[name]);
            if (a) {
                a.classList.toggle('tm500-pk-on', on);
                a.setAttribute('title', '左击多选，右击单选');
            }
            const pkPass = !active || on;
            tr.style.display = (pkPass && liveRowLeaguePass(tr) && liveRowSpSidePass(tr)) ? '' : 'none';
        }
        refreshLiveLgButton();
        const chips = document.querySelectorAll('#tm500-live-pk button[data-pk]');
        for (i = 0; i < chips.length; i++) {
            const name = chips[i].getAttribute('data-pk');
            chips[i].classList.toggle('tm500-on', !!livePkSelected[name]);
        }
        const pkBtn = document.getElementById('tm500-live-pk-btn');
        if (pkBtn) {
            const n = keys.length;
            pkBtn.textContent = n ? ('亚盘(' + n + ')') : '亚盘';
            pkBtn.classList.toggle('tm500-on', livePkOpen || n > 0);
        }
    }

    function livePkRows(present) {
        const ladder = [
            { mid: '平手' },
            { left: '平手/半球', right: '受平手/半球' },
            { left: '半球', right: '受半球' },
            { left: '半球/一球', right: '受半球/一球' },
            { left: '一球', right: '受一球' },
            { left: '一球/球半', right: '受一球/球半' },
            { left: '球半', right: '受球半' },
            { left: '球半/两球', right: '受球半/两球' },
            { left: '两球', right: '受两球' },
            { left: '两球/两球半', right: '受两球/两球半' },
            { left: '两球半', right: '受两球半' },
            { left: '两球半/三球', right: '受两球半/三球' }
        ];
        const used = {};
        const rows = [];
        let i;
        for (i = 0; i < ladder.length; i++) {
            const row = ladder[i];
            if (row.mid) {
                if (!present[row.mid]) continue;
                used[row.mid] = 1;
                rows.push(row);
                continue;
            }
            if (!present[row.left] && !present[row.right]) continue;
            used[row.left] = 1;
            used[row.right] = 1;
            rows.push(row);
        }
        return { rows: rows, used: used };
    }

    function appendLivePkButton(parent, name, enabled) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = livePkDisplayName(name);
        if (enabled && name) btn.setAttribute('data-pk', name);
        else btn.className = 'tm500-pk-empty';
        parent.appendChild(btn);
    }

    function refreshLivePkChips() {
        const box = document.getElementById('tm500-live-pk');
        if (!box) return;
        const names = collectLivePkNames();
        const present = {};
        let i;
        for (i = 0; i < names.length; i++) present[names[i]] = 1;
        const built = livePkRows(present);
        const extra = [];
        for (i = 0; i < names.length; i++) {
            if (!built.used[names[i]]) extra.push(names[i]);
        }
        const key = (livePkNumeric ? 'n:' : 'c:') + names.join('\n');
        if (key !== livePkNamesKey) {
            livePkNamesKey = key;
            const opened = box.classList.contains('tm500-open');
            box.textContent = '';
            const title = document.createElement('div');
            title.className = 'tm500-live-pk-title';
            const titleText = document.createElement('span');
            titleText.textContent = '让球在左，受让在右';
            const fmt = document.createElement('button');
            fmt.type = 'button';
            fmt.className = 'tm500-live-pk-fmt';
            fmt.textContent = livePkNumeric ? '中文' : '数字';
            fmt.setAttribute('title', '切换盘口写法。平半对应 -0/0.5');
            fmt.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                livePkNumeric = !livePkNumeric;
                livePkNamesKey = '';
                refreshLivePkChips();
        refreshLiveLgChips();
            });
            title.appendChild(titleText);
            title.appendChild(fmt);
            box.appendChild(title);
            for (i = 0; i < built.rows.length; i++) {
                const row = built.rows[i];
                const line = document.createElement('div');
                line.className = 'tm500-pk-row' + (row.mid ? ' tm500-pk-mid' : '');
                if (row.mid) {
                    appendLivePkButton(line, row.mid, true);
                } else {
                    appendLivePkButton(line, row.left, !!present[row.left]);
                    appendLivePkButton(line, row.right, !!present[row.right]);
                }
                box.appendChild(line);
            }
            for (i = 0; i < extra.length; i++) {
                const line = document.createElement('div');
                line.className = 'tm500-pk-row tm500-pk-mid';
                appendLivePkButton(line, extra[i], true);
                box.appendChild(line);
            }
            if (opened) box.classList.add('tm500-open');
        }
        applyLivePkFilter();
    }

    function livePkNameFromEvent(e) {
        const t = e.target;
        if (!t || !t.closest) return '';
        const chip = t.closest('#tm500-live-pk button[data-pk]');
        if (chip) return chip.getAttribute('data-pk') || '';
        const a = t.closest('#table_match .pk a[data-ao]');
        return a ? livePkLabel(a) : '';
    }

    function chooseLivePk(name, exclusive) {
        if (!name) return;
        if (exclusive) {
            const keys = Object.keys(livePkSelected);
            const onlyThis = keys.length === 1 && keys[0] === name;
            let i;
            for (i = 0; i < keys.length; i++) delete livePkSelected[keys[i]];
            if (!onlyThis) livePkSelected[name] = 1;
        } else if (livePkSelected[name]) {
            delete livePkSelected[name];
        } else {
            livePkSelected[name] = 1;
        }
        applyLivePkFilter();
    }

    function onLivePkPointer(e) {
        const t = e.target;
        const lgGroup = t && t.closest ? t.closest('#tm500-live-lg button[data-lg-group]') : null;
        if (lgGroup) {
            const groupName = lgGroup.getAttribute('data-lg-group') || '';
            if (e.type === 'contextmenu') {
                e.preventDefault();
                e.stopPropagation();
                chooseLiveLgGroup(groupName, true);
                return;
            }
            if (e.type !== 'click' || e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            chooseLiveLgGroup(groupName, false);
            return;
        }
        const lgChip = t && t.closest ? t.closest('#tm500-live-lg button[data-lg]') : null;
        if (lgChip) {
            const lgName = lgChip.getAttribute('data-lg') || '';
            if (e.type === 'contextmenu') {
                e.preventDefault();
                e.stopPropagation();
                chooseLiveLg(lgName, true);
                return;
            }
            if (e.type !== 'click' || e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            chooseLiveLg(lgName, false);
            return;
        }
        const name = livePkNameFromEvent(e);
        if (!name) return;
        if (e.type === 'contextmenu') {
            e.preventDefault();
            e.stopPropagation();
            chooseLivePk(name, true);
            return;
        }
        if (e.type !== 'click' || e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        chooseLivePk(name, false);
    }

    function removeLiveSideAds() {
        document.querySelectorAll(
            '.home2026-right-float, #pc_ad_hf, #pc_ad_cc, .qqsdBanner, .floatLayer-container,' +
            '.external-promotion-container__fixed'
        ).forEach(function(el) {
            el.remove();
        });
        const nodes = document.body ? document.body.querySelectorAll('div, iframe, section, aside') : [];
        let i;
        for (i = 0; i < nodes.length; i++) {
            const el = nodes[i];
            if (!el || !el.parentNode || el.id === 'tm500-live-sort' || el.id === 'table_match') continue;
            if (el.closest && el.closest('#table_match, #ft, .footer')) continue;
            let pos = '';
            try {
                pos = window.getComputedStyle(el).position;
            } catch (err) {
                pos = '';
            }
            if (pos !== 'fixed' && pos !== 'absolute') continue;
            const text = (el.innerText || el.getAttribute('title') || '').replace(/\s/g, '');
            if (text.indexOf('您还未登录') !== -1 ||
                text.indexOf('1388') !== -1 ||
                text.indexOf('新人礼包') !== -1 ||
                text.indexOf('下载APP') !== -1 && text.indexOf('客服') !== -1) {
                el.remove();
                continue;
            }
            if (el.tagName === 'IFRAME') {
                const rect = el.getBoundingClientRect();
                if (rect.width > 40 && rect.width < 480 && rect.height > 40 && rect.height < 720) {
                    el.remove();
                }
            }
        }
    }

    function stepLiveExpect(dir) {
        const control = document.querySelector('.revamp-date-control');
        if (control) {
            const link = control.querySelector(dir < 0 ? 'a.revamp-date-previous' : 'a.revamp-date-next');
            if (link) link.click();
            return;
        }
        const sel = document.getElementById('sel_expect');
        if (!sel || sel.disabled) return;
        const current = sel.value;
        let pick = '';
        let i;
        for (i = 0; i < sel.options.length; i++) {
            const value = sel.options[i].value;
            if (!value || value === current || sel.options[i].disabled) continue;
            if (dir < 0) {
                if (value < current && (!pick || value > pick)) pick = value;
            } else if (value > current && (!pick || value < pick)) {
                pick = value;
            }
        }
        if (!pick) return;
        sel.value = pick;
        if (window.jQuery) window.jQuery(sel).trigger('change');
        else sel.dispatchEvent(new Event('change', { bubbles: true }));
    }

    const TOUZHU_CHART_LEGEND_TIP = '左击多选，右击单选';
    const TOUZHU_CHART_LEGEND_LABELS = { '主胜': 1, '平局': 1, '客胜': 1, '买入': 1, '卖出': 1 };

    function isTouzhuChartLegendButton(el) {
        if (!el || el.tagName !== 'BUTTON' || !el.closest) return false;
        if (!el.closest('.touzhu-v2 .bif-chart-legend')) return false;
        const label = String(el.textContent || '').replace(/\s+/g, '');
        return !!TOUZHU_CHART_LEGEND_LABELS[label];
    }

    function touzhuChartFromLegendButton(btn) {
        const card = btn.closest('.bif-chart-card');
        if (!card) return null;
        const dom = card.querySelector('.chartList2.bif-chart');
        if (!dom || !window.echarts || !window.echarts.getInstanceByDom) return null;
        return window.echarts.getInstanceByDom(dom);
    }

    function touzhuSeriesNameFromLegendButton(btn, chart) {
        if (!chart) return '';
        const idx = btn.getAttribute('data-series-index');
        if (idx == null || idx === '') return '';
        const opt = chart.getOption();
        const series = opt && opt.series;
        if (!series || !series[idx]) return '';
        return series[idx].name || '';
    }

    function syncTouzhuChartLegendPressed(chart) {
        if (!chart) return;
        const dom = chart.getDom();
        if (!dom || !dom.closest) return;
        const card = dom.closest('.bif-chart-card');
        if (!card) return;
        const opt = chart.getOption();
        const series = opt && opt.series;
        if (!series || !series.length) return;
        const selected = (opt.legend && opt.legend[0] && opt.legend[0].selected) || {};
        const buttons = card.querySelectorAll('.bif-chart-legend button[data-series-index]');
        let i;
        for (i = 0; i < buttons.length; i++) {
            const btn = buttons[i];
            if (!isTouzhuChartLegendButton(btn)) continue;
            const name = touzhuSeriesNameFromLegendButton(btn, chart);
            if (!name) continue;
            const on = selected[name] !== false;
            btn.classList.toggle('tm500-on', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        }
    }

    function touzhuLegendExclusive(chart, name) {
        const opt = chart.getOption();
        const series = opt.series || [];
        const selected = (opt.legend && opt.legend[0] && opt.legend[0].selected) || {};
        const names = [];
        let i;
        for (i = 0; i < series.length; i++) {
            if (series[i] && series[i].name) names.push(series[i].name);
        }
        let visible = 0;
        let onlyThis = true;
        for (i = 0; i < names.length; i++) {
            if (selected[names[i]] === false) continue;
            visible++;
            if (names[i] !== name) onlyThis = false;
        }
        const next = {};
        if (visible === 1 && onlyThis) {
            for (i = 0; i < names.length; i++) next[names[i]] = true;
        } else {
            for (i = 0; i < names.length; i++) next[names[i]] = names[i] === name;
        }
        chart.setOption({ legend: [{ selected: next }] });
        syncTouzhuChartLegendPressed(chart);
    }

    function markTouzhuChartLegendTips(root) {
        const scope = root && root.querySelectorAll ? root : document;
        const buttons = scope.querySelectorAll('.touzhu-v2 .bif-chart-legend button[data-series-index]');
        let i;
        for (i = 0; i < buttons.length; i++) {
            const btn = buttons[i];
            if (!isTouzhuChartLegendButton(btn)) continue;
            btn.setAttribute('title', TOUZHU_CHART_LEGEND_TIP);
        }
    }

    function onTouzhuChartLegendPointer(e) {
        if (!isTouzhuFenxiPage()) return;
        const btn = e.target && e.target.closest ?
            e.target.closest('.touzhu-v2 .bif-chart-legend button[data-series-index]') : null;
        if (!btn || !isTouzhuChartLegendButton(btn)) return;
        const chart = touzhuChartFromLegendButton(btn);
        const name = touzhuSeriesNameFromLegendButton(btn, chart);
        if (!chart || !name) return;
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        if (e.type === 'contextmenu') {
            touzhuLegendExclusive(chart, name);
            return;
        }
        if (e.type !== 'click' || e.button !== 0) return;
        chart.dispatchAction({ type: 'legendToggleSelect', name: name });
        syncTouzhuChartLegendPressed(chart);
    }

    function startTouzhuChartLegendTools() {
        if (!isTouzhuFenxiPage()) return;
        if (document.documentElement.dataset.tm500TouzhuBsLegend) return;
        document.documentElement.dataset.tm500TouzhuBsLegend = '1';
        const boot = function() { markTouzhuChartLegendTips(document); };
        boot();
        window.addEventListener('load', boot);
        document.addEventListener('click', onTouzhuChartLegendPointer, true);
        document.addEventListener('contextmenu', onTouzhuChartLegendPointer, true);
    }

    function onLiveDateKey(e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        const t = e.target;
        if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
        if (document.querySelector('.revamp-select-menu:not([hidden]), .revamp-date-panel:not([hidden])')) return;
        e.preventDefault();
        stepLiveExpect(e.key === 'ArrowLeft' ? -1 : 1);
    }

    function startLiveBoardTools() {
        if (!isLiveScorePage()) return;
        if (document.documentElement.dataset.tm500LiveBoard) return;
        document.documentElement.dataset.tm500LiveBoard = '1';
        injectLiveBoardStyle();
        const boot = function() {
            ensureLiveSortButtons();
            paintLiveSpfOdds();
            refreshLivePkChips();
        refreshLiveLgChips();
            removeLiveSideAds();
        };
        boot();
        window.addEventListener('load', boot);
        window.addEventListener('scroll', placeLiveSortBar, true);
        window.addEventListener('resize', placeLiveSortBar);
        document.addEventListener('keydown', onLiveDateKey, true);
        document.addEventListener('click', onLivePkPointer, true);
        document.addEventListener('contextmenu', onLivePkPointer, true);
        document.addEventListener('pointerdown', function(e) {
            if (!livePkOpen && !liveLgOpen) return;
            const t = e.target;
            if (t && t.closest && t.closest('#tm500-live-sort')) return;
            if (livePkOpen) setLivePkOpen(false);
            if (liveLgOpen) setLiveLgOpen(false);
        }, true);
        const sel = document.getElementById('sel_odds');
        if (sel) sel.addEventListener('change', function() {
            setTimeout(function() {
                paintLiveSpfOdds();
                resortLiveBoardIfNeeded();
                applyLivePkFilter();
            }, 0);
        });
        const table = document.getElementById('table_match');
        if (table) {
            const deb = debounce(function() {
                paintLiveSpfOdds();
                refreshLivePkChips();
        refreshLiveLgChips();
            }, 80);
            new MutationObserver(deb).observe(table, { childList: true, subtree: true });
        }
        setInterval(function() {
            ensureLiveSortButtons();
            refreshLivePkChips();
        refreshLiveLgChips();
            placeLiveSortBar();
            removeLiveSideAds();
        }, 1500);
    }

    function executeRemoval() {
        removeTableRows();
        removeBannerContainer();
        removeFloatLayer();
        removeRevampAds();
    }

    function tm500BootWhenDomReady() {
        startTencentHumanVerifyAutoCheck();
        startLiansaiSeasonTools();
        startLiveBoardTools();
        startTouzhuChartLegendTools();
        if (isShujuFenxiPage() && !isTencentHumanVerifyPage()) {
            hookJiaozhanTableRefresh();
            startJiaozhanQuickFiltersPolling();
            startJiaozhanSaiguoStripPolling();
            startJiaozhanChupanRemarkPolling();
            startZhanjiSameLeaguePolling();
            startStandingsMarks();
        }
        initCheckboxTextClick();
        injectShujuSectionNavLeftStyle();
        injectHideRightFloatStyle();
        executeRemoval();
    }

    /** 点击勾选框旁文字时触发该勾选框（与站点 jQuery live 逻辑一致，适用于 mar_right15 / label） */
    function initCheckboxTextClick() {
        if (document.documentElement.dataset.tm500CheckboxText) return;
        document.documentElement.dataset.tm500CheckboxText = '1';
        document.addEventListener('click', function(e) {
            let el = e.target;
            if (el.nodeType !== 1) el = el.parentElement;
            if (!el || typeof el.closest !== 'function') return;
            if (el.closest('a')) return;
            if (el.closest('button,select,textarea')) return;
            if (el.tagName === 'INPUT' && el.type === 'checkbox') return;

            let cb = null;
            const span = el.closest('span.mar_right15');
            if (span) {
                cb = span.querySelector('input[type="checkbox"]');
            }
            if (!cb) {
                const label = el.closest('label');
                if (label) {
                    cb = label.querySelector('input[type="checkbox"]');
                    if (!cb && label.htmlFor) {
                        const linked = document.getElementById(label.htmlFor);
                        if (linked && linked.type === 'checkbox') cb = linked;
                    }
                }
            }
            if (!cb || cb.disabled) return;
            if (el === cb) return;
            cb.click();
        }, false);
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', tm500BootWhenDomReady);
    } else {
        tm500BootWhenDomReady();
    }
    // 页面加载完成后执行
    window.addEventListener('load', function() {
        executeRemoval();
        // 定时检查动态加载内容
        setInterval(executeRemoval, config.checkInterval);
    });
})();
