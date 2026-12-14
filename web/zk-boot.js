/* boot: theme before paint + legacy route redirects */
(function(){try{var v=localStorage.getItem('zk.theme.v1');var d=v==='dark'||(!v&&window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches);document.documentElement.setAttribute('data-theme',d?'dark':'light');}catch(e){}})();
(function(){var h=location.hash||"";if(/^#\/learn/.test(h)){var m={"#/learn/sprint":"#/focus","#/learn/start":"#/start","#/learn/remind":"#/remind","#/learn/night":"#/night","#/learn/progress":"#/me"};location.replace(location.pathname+location.search+(m[h.split("?")[0]]||"#/"))}})();
