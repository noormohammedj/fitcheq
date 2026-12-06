/* Fitcheq site bar: one thin navigation strip shared by the demo and trial pages that have no menu of their own
   (demo/member.html, demo/admin.html, start/). Add <script src="../js/sitenav.js"></script> to a page to get it.
   Links are built from this script's own address, so it works from any folder and on GitHub Pages. */
(function () {
  const me = document.currentScript, root = new URL('../', me.src).href;
  const LINKS = [['Website', 'demo/index.html', 'demo/index.html'], ['Trial app', '', ''], ['Member', 'demo/member.html', 'demo/member.html'], ['Owner', 'demo/admin.html', 'demo/admin.html'], ['Walkthrough', 'start/', 'start/']];
  const here = location.pathname.replace(/index\.html$/, '');
  const on = (p) => !!p && here.endsWith(p.replace(/index\.html$/, ''));
  const css = document.createElement('style');
  css.textContent = 'body.has-sitenav{box-sizing:border-box;padding-top:calc(42px + env(safe-area-inset-top))}' +
    '.sitenav{position:fixed;top:0;left:0;right:0;z-index:40;height:calc(42px + env(safe-area-inset-top));box-sizing:border-box;padding:env(safe-area-inset-top) max(10px,env(safe-area-inset-right)) 0 max(10px,env(safe-area-inset-left));display:flex;align-items:center;gap:4px;background:rgba(255,255,255,.96);border-bottom:1px solid #e5e5ea;font:600 13.5px/1 Inter,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}' +
    '.sitenav .sn-brand{flex:none;position:sticky;left:0;padding:0 8px 0 4px;font-weight:800;font-size:17px;letter-spacing:-.03em;color:#161616;text-decoration:none;background:inherit}' +
    '.sitenav .sn-brand span{color:#2a9d4a}' +
    '.sitenav .sn-links{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;min-width:0}.sitenav .sn-links::-webkit-scrollbar{display:none}' +
    '.sitenav a.sn{flex:none;white-space:nowrap;padding:9px 10px;border-radius:8px;color:#6e6e73;text-decoration:none}' +
    '.sitenav a.sn:hover{background:#f2f2f7;color:#161616}.sitenav a.sn[aria-current=page]{background:#f2f2f7;color:#161616}';
  document.head.appendChild(css);
  const bar = document.createElement('nav');
  bar.className = 'sitenav'; bar.setAttribute('aria-label', 'Fitcheq');
  bar.innerHTML = '<a class="sn-brand" href="' + root + 'demo/index.html" aria-label="Fitcheq home">fitcheq<span>.</span></a><div class="sn-links">' +
    LINKS.map((l) => '<a class="sn" href="' + root + l[1] + '"' + (on(l[2]) ? ' aria-current="page"' : '') + '>' + l[0] + '</a>').join('') + '</div>';
  document.body.classList.add('has-sitenav');
  document.body.prepend(bar);
  const sc = bar.querySelector('.sn-links'), cur = bar.querySelector('[aria-current]'); if (cur && cur.offsetLeft + cur.offsetWidth > sc.clientWidth) sc.scrollLeft = cur.offsetLeft + cur.offsetWidth - sc.clientWidth + 8; // only scroll if the current page is cut off
})();
