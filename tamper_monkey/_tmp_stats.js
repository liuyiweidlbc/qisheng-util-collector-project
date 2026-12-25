(function (){
    var require, on, https = 'https:' == document.location.protocol;
    require = function(src){
        var js = document.createElement('script'),
            head = document.getElementsByTagName('head')[0];
        js.type = 'text/javascript';
        js.async = true;
        head.insertBefore(js, head.firstChild);
        js.src = src;
    };
    on = function(el, type, fn) {
        el.attachEvent ? el.attachEvent('on' + type,function() {
            fn.call(el, event);
        }) : el.addEventListener(type, fn, false);
    };
    require('//www.500cache.com/public/js/500_log.js?_v=201504161520'); 
    _gaq = window._gaq || [];
    _gaq.push(['_setAccount', 'UA-36201743-1']);
    _gaq.push(['_setDomainName', '.500.com']);
    _gaq.push(['_trackPageview']);
    if (window.google_gaq && (google_gaq instanceof Array)) {
        _gaq = _gaq.concat(google_gaq);
        _gaq.push(['_trackTrans']);
    }
    on(window, 'load', function (){
        setTimeout(function() {
            require((https ? 'https://ssl' : 'http://www') + '.google-analytics.com/ga.js');
        }, 500);
    });
    var baidu = "//hm.baidu.com/hm.js?4f816d475bb0b9ed640ae412d6b42cab";
	require(baidu);
	window.bd_cpro_rtid="rjcdrjn";
    this._mvq = this._mvq || [];
    _mvq.push(['$setAccount', 'm-363-0']);
    _mvq.push(['$logConversion']);
    var mvq=https ? 'https://static-ssl.mediav.com/mvl.js' : 'http://static.mediav.com/mvl.js';
    if (!/^https?\W+(trade|passport)\./i.test(location.href)) {
        require(mvq);
    }	
    var cplm = location.protocol + "//cpro.baidu.com/cpro/ui/rt.js";
    require(cplm); 
	var pushjs = https ? 'https://zz.bdstatic.com/linksubmit/push.js' : 'http://push.zhanzhang.baidu.com/push.js';
    require(pushjs);
    require('//passport.500.com/js/user/deep.js');
}).call(window);
// referer record
(function() {
 
	function GetRegUrl() {
		var refUrl, refUrl1;
		refUrl1 = document.referrer;
        if (/datachart\.500\.com/.test(window.location.host)) {
            return false;
        }
        if (/^https?:\/\/[-\w\.]+\.500wan\.com\//.test(refUrl1)) {
            var script = document.createElement("script");
            var fname = '_regfrom_' + (new Date()).getTime().toString(32);
            script.src = "http://content.500wan.com/inter/checkRegFrom.php?f=" + fname;
            window[fname] = function(d) {
                for (var k in d) {
                    setCookie(k, d[k]);
                }
            };
            document.getElementsByTagName("head")[0].appendChild(script);
            return;
        }   
        
		
		if(getCookie('ck_regchanel') == "") {
			var refurllhost = refUrl1.match(/^(http:\/\/)?\w+\.(\w+)\.\w+/);
			if(refurllhost && refurllhost[2] && refurllhost[2] != "500") {
				var expires = new Date();
				expires.setTime(expires.getTime() + 86400000);
				setUrlCookie('ck_regchanel', refurllhost[2], expires);
			}
		}
		//hao123 begin
		var hao123 = refUrl1.match(/^http:\/\/(\w+)\.hao123\.com\//);
		if(hao123) {
			setCookie('regfrom', 'hao123com');
			setCookie('ck_regchanel', 'hao123com');
			var domain = location.hostname.match(/^(\w+)\./);
			if(domain) {
				setCookie('ck_Nextfrom', hao123[1] + '2' + domain[1]);
			}
		}
		//hao123 end
		refUrl = refUrl1 + "/";
		var r = /http:\/\/(\w.*?)\/.*?/i
		var cValue = getCookie('ck_RegUrl');
		if(cValue == '' && refUrl != '/' && refUrl.match(r) && refUrl.match(r)[1]) {
			setCookie('ck_RegUrl', refUrl.match(r)[1])
		}
		cValue = getCookie('ck_RegFromUrl');
		///以下得到注册用户来源保存在cookie中
		if(/500\.com/ig.test(refUrl) && cValue != '') return;
		if(refUrl1 && refUrl1 > "") {
			setUrlCookie('ck_RegFromUrl', refUrl1);
		}
	}
	var tmpdomain = location.hostname.split(".").slice(-2).join(".");
	function getCookie(Name) {
		var search = Name + "=";
		if(document.cookie.length > 0) {
			var offset = document.cookie.indexOf(search);
			if(offset != -1) {
				offset += search.length;
				var end = document.cookie.indexOf(";", offset);
				if(end == -1) end = document.cookie.length;
				return unescape(document.cookie.substring(offset, end));
			} else return('');
		} else return('');
	}
	function setCookie(name, value) {
		document.cookie = name + "=" + escape(value) + ";path=/" + ";domain=" + tmpdomain + ";"
	}
	function setUrlCookie(name, value, expires) {
		if(expires == undefined) {
			var expires = new Date();
			expires.setTime(expires.getTime() + 86400000 * 365);
		}
		document.cookie = name + "=" + escape(value) + ";path=/" + ";expires=" + expires.toUTCString() + ";domain=" + tmpdomain + ";"
	}
	function saveRegFrom() {
		var from = location.toString().replace(/#.*$/, "").match(/[\/\.]500\.com\/[^\?#]*\?([^=&]+)(?:&|$)/),
			new_cookie;
		if (from) {
			if(from[1]){
				from[1] = from[1].replace(/%7c/g, "|");
			}
			if (from[1].indexOf("_") > 0) {
				from[1] = from[1].replace(/_/g, "|");
			}
			if (from[1].indexOf("|") > 0) {
				new_cookie = from[1].split("|");
				if(new_cookie.length >= 3) { // 新规则兼容旧cookie
					setCookie('ck_regchanel', new_cookie[2]);
				}
				setCookie('regfrom', from[1]);
			} else {
				setCookie('ck_regchanel', from[1]);
			}
		}
	}
	saveRegFrom();
	GetRegUrl();
})();