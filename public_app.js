/* Meridian Institution and Meridian Retail (10 Dec 2026; plans Pro and Premium Plus added 12 Dec). One code base, two modes: window.__MXMODE = 'retail' gives the friendlier version.
   Side navigation like Meridian Admin. Plain / Visual switch shows the same data as reading or as charts.
   Layers per market: summary, what moves it (and what does not), every widely used method, then full depth.
   Data: <base>core.js (window.__MX), <base>m/<key>.js, stocks.js, world.js, news.js. Released by mx_release.py. LOCAL ONLY (licensed data). */
(function () {
  'use strict';
  var M = window.__MX || {}, MK = {}, APP = document.getElementById('app'), NAV = document.getElementById('sidenav'), BASE = window.__MXBASE || 'mxd_', RT = window.__MXMODE === 'retail';
  (M.markets || []).forEach(function (m) { MK[m.k] = m; });
  // ---------- live prices (11 Dec): MT5 feed laid over the daily closes; local only ----------
  var LIVE0 = {};
  function liveAge() { var L = window.__MXL; if (!L || !L.t) return 1e9; return (Date.now() - Date.parse(L.t.replace(' ', 'T') + ':00Z')) / 60000; }
  function applyLive() {
    var L = window.__MXL, ch = 0; if (!L || !L.px) return 0;
    var now = Date.now();
    (M.markets || []).forEach(function (m) { var q = L.px[m.k]; if (!q || !q.prev) return; var tq = utcMs(q.ts); if (!(tq > 0) || now - tq > 30 * 60000 || (m.asof && String(q.ts).slice(0, 10) < String(m.asof).slice(0, 10))) return; /* 13 Dec: an old live price never replaces the daily close */ var d = Math.round((q.p / q.prev - 1) * 10000) / 100; if (m.last !== q.p) ch++; m.last = q.p; m.d1 = d; m.live = q.ts; });
    return ch;
  }
  // times: US Eastern first, the viewer's own region below it (BD for Bangladesh)
  var TZE = 'America/New_York', TZU = (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } })();
  var MONI = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  function zhm(ms, tz) { return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }).format(new Date(ms)); }
  function zday(ms, tz) { var p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short' }).formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; }); return p.weekday + ' ' + p.day + ' ' + p.month; }
  function zlab(tz) { if (tz === TZE) return 'ET'; if (tz === 'Asia/Dhaka') return 'BD'; if (tz === 'UTC' || tz === 'Etc/UTC') return 'UTC'; try { var f = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' }).formatToParts(new Date()); for (var i = 0; i < f.length; i++) if (f[i].type === 'timeZoneName') return f[i].value; } catch (e) { } return tz; }
  function zsame(ms) { return TZU === TZE || (zhm(ms, TZE) === zhm(ms, TZU) && zday(ms, TZE) === zday(ms, TZU)); }
  function utcMs(x) { var m = /(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)/.exec(String(x || '')); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) : NaN; }
  function bdMs(day, time) {
    var d = /(\d+)\s+([A-Za-z]{3})/.exec(day || ''), t = /(\d+):(\d\d)\s*(AM|PM)?/i.exec(time || ''); if (!d || !t || MONI[d[2]] == null) return NaN;
    var h = +t[1]; if (t[3]) h = (h % 12) + (/pm/i.test(t[3]) ? 12 : 0);
    var now = Date.now(), y = new Date(now + 6 * 3600000).getUTCFullYear(), ms = Date.UTC(y, MONI[d[2]], +d[1], h, +t[2]) - 6 * 3600000;
    if (ms - now > 200 * 864e5) ms = Date.UTC(y - 1, MONI[d[2]], +d[1], h, +t[2]) - 6 * 3600000; else if (now - ms > 200 * 864e5) ms = Date.UTC(y + 1, MONI[d[2]], +d[1], h, +t[2]) - 6 * 3600000;
    return ms;
  }
  function bdStr(x) { var m = /(\d+\s+[A-Za-z]{3}),?\s+(\d+:\d\d\s*(?:AM|PM)?)/i.exec(String(x || '')); return m ? bdMs(m[1], m[2]) : NaN; }
  function t2(ms, o) { if (isNaN(ms)) return ''; o = o || {}; var h = '<span class="t2"><b>' + (o.day ? zday(ms, TZE) + ' · ' : '') + zhm(ms, TZE) + ' ET</b>'; if (!zsame(ms)) h += '<i>' + (o.day ? zday(ms, TZU) + ' · ' : '') + zhm(ms, TZU) + ' ' + zlab(TZU) + '</i>'; return h + '</span>'; }
  function t1(ms, o) { if (isNaN(ms)) return ''; o = o || {}; return (o.day ? zday(ms, TZE) + ' ' : '') + zhm(ms, TZE) + ' ET' + (zsame(ms) ? '' : ' (' + (o.day ? zday(ms, TZU) + ' ' : '') + zhm(ms, TZU) + ' ' + zlab(TZU) + ')'); }
  function tn(x, o) { var ms = bdStr(x); return isNaN(ms) ? esc(x || '') : t2(ms, o); }
  function te(e, o) { var ms = bdMs(e.day, e.time); return isNaN(ms) ? esc((e.day || '') + ' ' + (e.time || '')) : t2(ms, o); }
  function pxlab(s, suffix) { if (s && s.live) return (liveAge() < 30 ? 'live ' : 'last price ') + (t1(utcMs(s.live)) || String(s.live).slice(11, 16) + ' UTC'); return day(s && s.asof) + (suffix || ''); }
  function pollLive() {
    if (window.__MXPUB) return; var sc = document.createElement('script'); sc.src = BASE + 'live.js?' + Date.now();
    sc.onload = function () { sc.remove(); var ch = applyLive(); var sec = (location.hash || '#today').slice(1).split('/')[0]; if (ch && /^(today|markets|m|)$/.test(sec)) route(true); else if (ch) renderNav(sec, (location.hash || '').split('/')[1], (location.hash || '').split('/')[2]); };
    sc.onerror = function () { sc.remove(); }; document.body.appendChild(sc);
  }
  var ST = { hz: get('mx-hz') || 'i', view: get(RT ? 'mxr-view' : 'mx-view') || (RT ? 'visual' : 'plain'), sq: '', ssec: '', spr: '', ssort: (window.__MXMODE === 'retail' ? 'st' : 'h'), wq: '', wex: '', wpage: 0, tsort: 'cls', ehz: 't' };
  // ---------- 12 Dec 2026 (Imran): two plans on each portal. Pro = the summary layer (about 40-45% of the sections);
  // Premium Plus = everything, with the Admin detail (insider names, fund holders, analyst actions, desk data) on the same page.
  // On this Mac the plan is picked with the switch in the top bar (admin preview). The public preview always shows Pro.
  var TIERK = RT ? 'mxr-tier' : 'mx-tier';
  var BELOW = !RT && !window.__MXPUB && /[?&]below=1/.test(location.search);   // 15 Dec: Professional dashboard embeds the market detail under the Admin-style header
  var PLUS = (function () { if (window.__MXPUB) return false; if (BELOW) return true; if (RT) return false;   /* 15 Dec (Imran): no Premium Plus; Retail and Professional only */ var q = /[?&]tier=(plus|pro)\b/.exec(location.search); if (q) put(TIERK, q[1]); return (get(TIERK) || 'pro') === 'plus'; })();
  var PLANCSS = '.gated{position:relative}.gated .gh{display:flex;gap:12px;align-items:flex-start;justify-content:space-between}.gated h2,.gated h3{margin:0 0 4px;font-size:17px}'
    + '.gpill{flex:none;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;padding:4px 9px;border-radius:999px;background:rgba(227,168,60,.16);color:#B9861F;white-space:nowrap}[data-theme=dark] .gpill{color:#F0C46C}'
    + '.gated .gw{margin:10px 0 0;padding:10px 12px;border-radius:10px;border:1px dashed var(--line);display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}.gated .gw span{color:var(--soft);font-size:13.5px}'
    + '.tierw{display:inline-flex;border:1px solid var(--line);border-radius:999px;padding:2px;margin-left:8px;background:var(--panel2)}.tierw button{border:0;background:none;color:var(--soft);font:600 12px/1 inherit;padding:6px 10px;border-radius:999px;cursor:pointer}.tierw button[aria-pressed=true]{background:var(--brand2);color:#fff}'
    + '.adm table{width:100%;border-collapse:collapse;font-size:13px;margin:6px 0}.adm th,.adm td{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top;font-variant-numeric:tabular-nums}.adm th{color:var(--mute);font-weight:600;font-size:12px}'
    + '.adm .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.adm .k{font-size:12px;color:var(--mute)}.adm .v{font-weight:700;font-size:16px}.adm .mut,.adm p{color:var(--soft);font-size:13px}.adm h2{font-size:17px;margin:0 0 8px}.adm svg{color:var(--brand2)}'
    + '.ptag{display:inline-block;font-size:10.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#B9861F;margin-left:8px;vertical-align:middle}[data-theme=dark] .ptag{color:#F0C46C}'
    + '.gated .upbtn{border:0;background:var(--ink);color:var(--panel);font:600 13px/1 inherit;padding:9px 14px;border-radius:999px;cursor:pointer}' + '.pdesk .dk{margin:0 0 16px;background:var(--panel);border-color:var(--line)}.pdesk .dk h2{font-size:17px}';
  (function () { var st = document.createElement('style'); st.textContent = PLANCSS; document.head.appendChild(st); })();
  function planName(p) { return 'Meridian ' + (RT ? 'Retail' : 'Institution') + ' ' + (p === 'plus' ? 'Premium Plus' : 'Pro'); }
  // sections that are Premium Plus only (title starts with ...), with one line on what they hold
  var GATE = RT ? {
    m: [[/^Do popular signals work/, 'Each popular signal tested on this market: how often it worked and whether that held up', 'p'], [/^What followed similar past/, 'Every past situation like today and what happened next'], [/^How big scheduled news days/, 'How much each data release has moved this market', 'p'], [/^Momentum detail/, 'Moves over 1, 3 and 12 months, with how reliable momentum has been', 'p'], [/^Returns by year/, 'Every calendar year, the best and worst years and long-run returns', 'p']],
    week: [[/^Which releases move/, 'Which data releases move which markets, and by how much', 'p'], [/^Gold: what to watch/, 'Real yields, the dollar, fund holdings, positioning and central-bank gold in one place', 'p']],
    news: [[/^Moving now/, 'Unusual moves as they happen, sized against a normal move', 'p'], [/^Latest headlines/, 'The full headline feed by market', 'p']],
    evidence: [[/^Company and positioning evidence/, 'What insider buying, fund positioning and company signals have been worth', 'p'], [/^Every method on every market/, 'Every method tested on every market in one grid', 'p'], [/^Rules traders and funds use/, 'Popular trading rules tested on our data', 'p'], [/^US stocks, pooled/, 'Stock signals tested across 500 companies at once', 'p']],
    world: [[/^World stocks/, '13,000+ stocks on world exchanges with returns and valuation', 'p']]
  } : {
    m: [[/^Positioning and flows/, 'Who holds the market and where the money is going: CFTC groups, fund flows, crowding', 'p'], [/^Risk and trade desk/, 'How hard it is moving, what could move it next, and the engine’s trade status', 'p'], [/^Every widely used method/, 'Every widely used method tested on this market, with hit rates', 'p'], [/^What followed similar past/, 'Every past situation like today and what followed'], [/^Moves before it/, 'Markets and data that have moved before this one, and whether that still holds', 'p'], [/^Long-term links/, 'Six- and twelve-month driver links'], [/^How big scheduled news days/, 'How much each data release has moved this market', 'p'], [/^Momentum detail/, 'Momentum over 1, 3 and 12 months with its test result', 'p'], [/^Returns by year/, 'Every calendar year, the best and worst years and long-run returns', 'p']],
    week: [[/^Liquidity/, 'Fed balance sheet, Treasury cash and reverse repos, with their link to markets', 'p'], [/^Currencies: positioning/, 'Hedge-fund positioning in every currency against five years', 'p'], [/^How much markets react/, 'Release-day move against a normal day, for every release and market', 'p']],
    news: [[/^Company news and filings/, 'Every 8-K filing and the earnings calendar for US companies', 'p']],
    evidence: [[/^Company and positioning evidence/, 'What insider buying, fund positioning and company signals have been worth', 'p'], [/^Rules traders and funds use/, 'Popular trading rules tested on our data', 'p'], [/^US stocks, pooled/, 'Stock signals tested across 500 companies at once', 'p']],
    world: [[/^World stocks/, '13,000+ stocks on world exchanges with returns and valuation', 'p']]
  };
  function gateHtml(title, what) {
    return '<section class="card gated" data-gated="1"><div class="gh"><div><h2>' + esc(title) + '</h2><div class="sub" style="margin:0">' + esc(what) + '</div></div><span class="gpill">🔒 Premium Plus</span></div>'
      + '<div class="gw"><span>Included in ' + esc(planName('plus')) + '.</span><button type="button" class="upbtn" data-up="' + esc(what) + '">See the plan</button></div></section>';
  }
  // 12 Dec (Imran): Pro is a paid plan (from $79 for institutions). Most Plus sections show Pro a real first part
  // (about 45%: the summary tiles, the first rows) and lock only the rest, instead of a blank lock card.
  function partGate(el, what) {
    if (el.getAttribute('data-part')) return true;
    var kids = [].filter.call(el.children, function (c) { return !c.matches('.secth, h2, h3, .sub, summary, .gp, style, script'); });
    var box = null;
    if (kids.length >= 3) box = { p: el, c: kids };
    else {
      var best = null; [].forEach.call(el.querySelectorAll('.sxg, .grid, .ptiles, tbody, .wcols, .chips, div'), function (n) {
        var cc = [].filter.call(n.children, function (c) { return c.tagName !== 'STYLE'; }); if (cc.length >= 3 && (!best || cc.length > best.c.length) && !n.closest('[data-part]')) best = { p: n, c: cc }; });
      box = best;
    }
    if (!box) return false;
    var keep = Math.max(1, Math.ceil(box.c.length * 0.45));
    box.c.slice(keep).forEach(function (c) { c.parentNode.removeChild(c); });
    var tw = el.querySelector('.tw'); if (tw && box.p.tagName === 'TBODY') tw.style.marginBottom = '0';
    var g = document.createElement('div'); g.className = 'gated'; g.style.marginTop = '12px';
    g.innerHTML = '<div class="gw"><span>🔒 <b>' + (box.c.length - keep) + ' more</b> in ' + esc(planName('plus')) + ': ' + esc(what) + '</span><button type="button" class="upbtn" data-up="' + esc(what) + '">See the plan</button></div>';
    el.appendChild(g); el.setAttribute('data-part', '1'); el.setAttribute('data-gated', '1');
    return true;
  }
  // 12 Dec (Imran): on the Institution stock page a thin line in the five brand colours sits in the gap between the big boxes.
  (function () { var st = document.createElement('style'); st.textContent = '.gapline{height:3px;margin:-11px 22px 8px;border-radius:3px;background:linear-gradient(90deg,#14655D 0 20%,#3A9C97 20% 40%,#E3A83C 40% 60%,#D9772E 60% 80%,#2C6E73 80% 100%);opacity:.9}'; document.head.appendChild(st); })();
  function gapLines() {
    if (RT || (location.hash || '').indexOf('#stocks/') !== 0) return;
    [].forEach.call(APP.querySelectorAll('section.card, section.hero ~ *'), function (e) { });
    var cards = [].filter.call(APP.querySelectorAll('section.card'), function (e) { return !e.parentElement.closest('section.card, section.hero'); });
    cards.forEach(function (e, i) {
      var pv = e.previousElementSibling; if (pv && pv.classList.contains('gapline')) return;
      if (pv && pv.tagName !== 'SECTION' && pv.id !== 'sxbox' && pv.id !== 'prodk') { /* fall through: still a card after another block */ }
      if (i === 0 && !APP.querySelector('section.hero')) return;
      var d = document.createElement('div'); d.className = 'gapline'; e.parentNode.insertBefore(d, e);
    });
  }
  (function () { var tt = 0; new MutationObserver(function () { clearTimeout(tt); tt = setTimeout(gapLines, 40); }).observe(APP, { childList: true, subtree: true }); })();
  // 12 Dec (Imran): the sector and exchange filters live in the page's own filter box, not in the menu.
  function pageFilters() {
    var hs = (location.hash || '#today').slice(1).split('/'), sec = hs[0];
    if ((sec === 'stocks' && hs[1]) || ['stocks', 'rank', 'world'].indexOf(sec) < 0) return;
    var tools = APP.querySelector('.tools'); if (!tools || tools.querySelector('#fsel')) return;
    var sel = document.createElement('select'); sel.className = 'inp'; sel.id = 'fsel'; var o = '';
    if (sec === 'world') {
      if (!window.__MXW) return;
      o = '<option value="">All exchanges</option>' + window.__MXW.markets.map(function (m) { return '<option value="' + esc(m.k) + '"' + (m.k === ST.wex ? ' selected' : '') + '>' + esc(m.l) + ' (' + m.n + ')</option>'; }).join('');
      sel.setAttribute('aria-label', 'Exchange'); sel.innerHTML = o; sel.onchange = function () { ST.wex = sel.value; ST.wpage = 0; world(); };
    } else {
      if (!window.__MXS) return;
      var secs = {}; window.__MXS.forEach(function (x) { secs[x.sec] = (secs[x.sec] || 0) + 1; });
      o = '<option value="">All sectors (' + window.__MXS.length + ')</option>' + Object.keys(secs).sort().map(function (x) { return '<option value="' + esc(x) + '"' + (x === ST.ssec ? ' selected' : '') + '>' + esc(x) + ' (' + secs[x] + ')</option>'; }).join('');
      sel.setAttribute('aria-label', 'Sector'); sel.innerHTML = o; sel.onchange = function () { ST.ssec = sel.value; if (sec === 'rank') ranking(); else stocks(); };
    }
    var first = tools.querySelector('input'); if (first && first.nextSibling) tools.insertBefore(sel, first.nextSibling); else tools.appendChild(sel);
  }
  (function () { var tt = 0; new MutationObserver(function () { clearTimeout(tt); tt = setTimeout(pageFilters, 30); }).observe(APP, { childList: true, subtree: true }); })();
  function tierPass() {
    if (PLUS) return;
    var sec = ((location.hash || '#today').slice(1).split('/')[0]) || 'today', G = GATE[sec]; if (!G) return;
    [].forEach.call(APP.querySelectorAll('section.card:not([data-gated]), details.layer'), function (el) {
      if (el.parentElement && el.parentElement.closest('section.card, details.layer')) return;
      var hd = el.querySelector('h2, h3'); if (!hd) return; var t = hd.textContent.trim();
      for (var i = 0; i < G.length; i++) if (G[i][0].test(t)) { if (G[i][2] === 'p') { if (partGate(el, G[i][1])) return; } var d = document.createElement('div'); d.innerHTML = gateHtml(t.replace(/\s+·.*$/, '').replace(/\?$/, ''), G[i][1]); el.parentNode.replaceChild(d.firstChild, el); return; }
    });
  }
  (function () { var tt = 0; new MutationObserver(function () { if (PLUS) return; clearTimeout(tt); tt = setTimeout(tierPass, 30); }).observe(APP, { childList: true, subtree: true }); })();
  // Premium Plus: the Admin desk data on market pages, the Admin company file on stock pages (local files, never public)
  var DESKK = { XAUUSD_fut: 'gold', XAGUSD_fut: 'silver', USOIL_fut: 'wti', BRENT_fut: 'brent', NATGAS_fut: 'natgas', EURUSD: 'eur', GBPUSD: 'gbp', USDJPY: 'jpy', EURJPY: 'eurjpy', BTCUSD: 'btc', SPX: 'spx', NAS100: 'nasdaq', DJI: 'dji' };
  function deskJs(cb) { if (window.__DESK_ASSET) return cb(); load('local' + '_desk.js', cb); }
  function plusMarket(s) {
    if (!PLUS || !DESKK[s.k]) return;
    deskJs(function () { var b = document.getElementById('pdesk'); if (!b || !window.__DESK_ASSET) return; var h = window.__DESK_ASSET(DESKK[s.k]); if (!h) return;
      b.className = 'pdesk'; b.innerHTML = h.replace('<h2>Desk data</h2>', '<h2>Desk data <span class="ptag">Premium Plus</span></h2>').replace(/ · local only/g, ''); });
  }
  function cleanAdmin(d) {
    [].forEach.call(d.querySelectorAll('.ph'), function (p) {
      var tr = p.closest('tr'); if (tr) { tr.remove(); return; }
      var pv = p.previousSibling; if (pv && pv.nodeType === 3) { var t = pv.nodeValue, k = t.lastIndexOf('. '); pv.nodeValue = k >= 0 ? t.slice(0, k + 1) : ''; }
      var nx = p.nextSibling; if (nx && nx.nodeType === 3) nx.nodeValue = nx.nodeValue.replace(/^[^.]*\.?/, '');
      p.remove();
    });
    [].forEach.call(d.querySelectorAll('h2'), function (h) { h.textContent = h.textContent.replace(/^\d+\.\s*/, ''); });
  }
  // 12 Dec (Imran): Institution Pro gets the first desk boxes for a stock (earnings surprises, estimate trend, liquidity and short interest); the rest is Premium Plus.
  function proStock(x) {
    deskJs(function () { var b = document.getElementById('prodk'); if (!b || !window.__DESK_STOCK) return; var h = window.__DESK_STOCK(x.t); if (!h) return;
      var d = document.createElement('div'); d.innerHTML = h; var g = d.querySelector('.dk-g'); if (!g) return;
      var cs = [].slice.call(g.children), keep = 3, names = cs.slice(keep).map(function (c) { var t = c.querySelector('.dk-t, h3, b'); return t ? t.textContent.trim() : ''; }).filter(Boolean);
      cs.slice(keep).forEach(function (c) { c.remove(); });
      var src = d.querySelector('.dk-src'); if (src) src.remove();
      b.innerHTML = '<section class="card pdesk">' + sect('▦', 'i4', 'Earnings, estimates and liquidity', 'Beat record, how analysts are moving their numbers, and how easy the stock is to trade.') + g.outerHTML
        + lockRow(names.length ? names : ['Strength vs sector', 'Factor exposures', 'Short-sale pressure', 'Margin check']) + '</section>';
    });
  }
  var CALMCSS = '.hero.calm .hero-top{background:none;color:var(--ink);padding-bottom:6px}.hero.calm .hero-top h1,.hero.calm .hero-top .px{color:var(--ink)}.hero.calm .hero-top .eyebrow{color:var(--mute)}.hero.calm .hero-top .muted{color:var(--mute)}.hero.calm .hero-top .read{color:var(--soft)}.hero.calm .hero-top .lnk{color:var(--ink);opacity:.8}.hero.calm .hero-top b.up{color:var(--up)}.hero.calm .hero-top b.dn{color:var(--dn)}'
    + '.hero.calm .ctiles{gap:12px;padding:10px 24px 0}.hero.calm .ct{background:none!important;color:var(--ink);border:1px solid var(--line);border-radius:12px;min-height:0;padding:14px 16px}.hero.calm .ct .b{font-size:26px}.hero.calm .ct .gauge{background:var(--line)}.hero.calm .ct .gauge i{background:var(--ink)}'
    + '.hero.calm .leanbar{background:none;color:var(--ink);border:1px solid var(--line)}.hero.calm .leanbar b{color:var(--ink)}.hero.calm .pt{background:none!important;color:var(--ink);border:1px solid var(--line);border-radius:12px}';
  (function () { var st = document.createElement('style'); st.textContent = CALMCSS; document.head.appendChild(st); })();
  function plusStock(x) {
    if (!PLUS || !x) return;
    var w = document.createElement('div'); w.id = 'padm'; APP.appendChild(w); var key = 'US_' + x.t;
    function draw() {
      var box = document.getElementById('padm'); if (!box) return;
      var rec = (window.__STK || {})[key], dk = window.__DESK_STOCK ? window.__DESK_STOCK(x.t) : '';
      if (!rec && !dk) { box.innerHTML = '<p class="foot">The full company file for ' + esc(x.t) + ' is not built yet.</p>'; return; }
      var d = document.createElement('div'); d.innerHTML = (rec && rec.html) || ''; var top = d.querySelector('.top'); if (top) top.remove(); cleanAdmin(d);
      var out = '';
      [].forEach.call(d.querySelectorAll('.card'), function (c) { var h = c.querySelector('h2'), t = h ? h.textContent : ''; if (/^(Verdict|Price, 5 years)/.test(t)) return; out += '<section class="card adm">' + c.innerHTML + '</section>'; });
      if (dk) out = '<section class="card adm pdesk">' + dk.replace(/^<div class="card dk">/, '<div class="dk" style="border:0;padding:0;margin:0">') + '</section>' + out;
      box.innerHTML = '<div class="eyebrow" style="margin:22px 0 10px">Full company file <span class="ptag">Premium Plus</span></div>' + out;
    }
    load('local' + '_stocks/' + encodeURIComponent(key) + '.js', function () { deskJs(draw); });
    setTimeout(function () { if (!(window.__STK || {})[key]) deskJs(draw); }, 2500);
  }
  function V() { return ST.view === 'visual'; }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function RS0() { return BASE.indexOf('stage') >= 0; }

  // ---------- helpers ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v, d) { if (v == null || isNaN(v)) return '–'; d = d == null ? 2 : d; return Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function sg(v, d) { if (v == null || isNaN(v)) return '–'; d = d == null ? 1 : d; return (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), d); }
  function pc(v, d) { return v == null ? '–' : sg(v, d) + '%'; }
  function cls(v) { return v == null ? '' : v > 0 ? 'up' : v < 0 ? 'dn' : ''; }
  function px(v) { if (v == null) return '–'; var a = Math.abs(v); return num(v, a >= 1000 ? 1 : a >= 10 ? 2 : 4); }
  function ord(x) { var k = Math.round(x), m = k % 100; return k + ((m > 10 && m < 14) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[k % 10] || 'th')); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function day(d) { if (!d) return '–'; var p = String(d).slice(0, 10).split('-'); return p.length < 3 ? d : (+p[2]) + ' ' + MON[+p[1] - 1] + (p[0] !== '2026' ? ' ' + p[0] : ''); }
  function nice(n) { return String(n || '').replace(/\s*\((% change|change|level)\)\s*$/i, '').replace(/\s*\(3-year percentile\)/, ' (3-yr percentile)'); }
  function load(src, cb) { var s = document.createElement('script'); s.src = src; s.onload = function () { cb(); }; s.onerror = function () { cb(new Error('missing ' + src)); }; document.body.appendChild(s); }
  function card(h, sub, body, id) { return '<section class="card"' + (id ? ' id="' + id + '"' : '') + '>' + (h ? '<h2>' + h + '</h2>' : '') + (sub ? '<p class="sub">' + sub + '</p>' : '') + body + '</section>'; }
  function layer(h, note, body, open) { return '<details class="layer"' + (open ? ' open' : '') + '><summary><div><h3>' + h + '</h3>' + (note ? '<div class="muted">' + note + '</div>' : '') + '</div></summary><div class="in">' + body + '</div></details>'; }
  function gauge(p, lo, hi, x) { return '<div class="gauge" aria-hidden="true"><i class="' + (x ? 'x' : '') + '" style="left:' + Math.max(0, Math.min(100, p)) + '%"></i></div>' + (lo || hi ? '<div class="gl"><span>' + lo + '</span><span>' + hi + '</span></div>' : ''); }
  function bar3(c) { if (!c || !c.n) return ''; return '<div class="bar3" aria-hidden="true"><i class="bp" style="width:' + c.pos / c.n * 100 + '%"></i><i class="bn" style="width:' + c.neu / c.n * 100 + '%"></i><i class="bd" style="width:' + c.neg / c.n * 100 + '%"></i></div>'; }
  function spark(w, wdt, hgt, col) {
    w = (w || []).filter(function (v) { return v != null; }); if (w.length < 3) return '';
    wdt = wdt || 120; hgt = hgt || 30; var mn = Math.min.apply(0, w), mx = Math.max.apply(0, w), sp = mx - mn || 1;
    var pts = w.map(function (v, i) { return (i / (w.length - 1) * wdt).toFixed(1) + ',' + (hgt - 2 - (v - mn) / sp * (hgt - 4)).toFixed(1); }).join(' ');
    return '<svg width="' + wdt + '" height="' + hgt + '" viewBox="0 0 ' + wdt + ' ' + hgt + '" preserveAspectRatio="none" aria-hidden="true" style="max-width:100%"><polyline fill="none" stroke="' + (col || (w[w.length - 1] >= w[0] ? 'var(--up)' : 'var(--dn)')) + '" stroke-width="1.6" points="' + pts + '"/></svg>';
  }
  function sect(icon, ic, title, sub) { return '<div class="secth"><span class="ico ' + ic + '" aria-hidden="true">' + icon + '</span><div><h2>' + title + '</h2>' + (sub ? '<div class="sub" style="margin:0">' + sub + '</div>' : '') + '</div></div>'; }
  var HZ = function () { return ST.hz === 't' ? (RT ? 'Weeks ahead' : 'Trade (weeks)') : (RT ? 'Months to years' : 'Invest (months to years)'); };
  var W = RT ? { trend: 'Direction', stretch: 'Price vs its normal', wild: 'How jumpy', crowd: 'What big traders hold', drivers: 'What usually moves it', methods: 'Popular chart signals' }
             : { trend: 'Trend', stretch: 'Stretch', wild: 'Wildness', crowd: 'Crowding', drivers: 'Drivers that matter', methods: 'Standard methods' };
  function wStretch(z) { return z <= -2 ? 'Far below its usual level' : z <= -1 ? 'Below its usual level' : z < 1 ? 'Near its usual level' : z < 2 ? 'Above its usual level' : 'Far above its usual level'; }
  function wWild(p) { return p > 80 ? (RT ? 'Much jumpier than usual' : 'Swinging much more than usual') : p < 20 ? 'Unusually calm' : (RT ? 'Normal day-to-day moves' : 'Normal swings'); }
  function wCrowd(p) { return p >= 90 ? 'Speculators heavily long' : p <= 10 ? 'Speculators heavily short' : p >= 60 ? 'Speculators leaning long' : p <= 40 ? 'Speculators leaning short' : 'Speculators balanced'; }
  function trendWord(t) { return !t ? '–' : t.state === 'up' ? '▲ Up' : t.state === 'down' ? '▼ Down' : '◆ Flat'; }
  var CAT_BX = { 'Metals': 'Me', 'Energy & grains': 'En', 'Currencies': 'Cu', 'Crypto': 'Cr', 'Indices': 'Ix', 'Rates & volatility': 'Rv', 'ETFs': 'Et' };
  function cats() { var o = [], g = {}; (M.markets || []).forEach(function (s) { if (!g[s.cls]) { g[s.cls] = []; o.push(s.cls); } g[s.cls].push(s); }); return { order: o, g: g }; }
  function slug(c) { return String(c).toLowerCase().replace(/[^a-z0-9]+/g, '-'); }

  // ---------- header controls ----------
  function segs() {
    [].forEach.call(document.querySelectorAll('[data-hz]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-hz') === ST.hz ? 'true' : 'false'); });
    [].forEach.call(document.querySelectorAll('[data-view]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-view') === ST.view ? 'true' : 'false'); });
  }
  [].forEach.call(document.querySelectorAll('[data-hz]'), function (b) { b.onclick = function () { ST.hz = b.getAttribute('data-hz'); put('mx-hz', ST.hz); segs(); route(true); }; });
  [].forEach.call(document.querySelectorAll('[data-view]'), function (b) { b.onclick = function () { ST.view = b.getAttribute('data-view'); put(RT ? 'mxr-view' : 'mx-view', ST.view); segs(); route(true); }; });
  document.getElementById('theme').onclick = function () { var r = document.documentElement, t = r.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; r.setAttribute('data-theme', t); put('mx-theme', t); };
  var MB = document.getElementById('menu'); if (MB) MB.onclick = function () { var o = document.body.classList.toggle('navopen'); MB.setAttribute('aria-expanded', o ? 'true' : 'false'); };
  (function () { var b = document.getElementById('backadm'), hn = location.hostname; if (b && !window.__MXPUB && (location.protocol === 'file:' || hn === 'localhost' || hn === '127.0.0.1')) b.hidden = false; })();
  segs();
  if (RS0()) { var bn = document.createElement('div'); bn.setAttribute('role', 'status'); bn.style.cssText = 'background:#E3A83C;color:#2A1D05;padding:10px 24px;font-size:13.5px;font-weight:600'; var r0 = window.__MXR_STAGE || {}; bn.textContent = 'Admin preview: this is the staged data, before release. ' + (r0.ok === false ? 'Release blocked: ' + (r0.problems || []).join('; ') : r0.held ? 'Releases are on hold.' : 'Checks passed' + (r0.released ? '; last released ' + r0.released : '') + '.'); document.body.insertBefore(bn, document.body.children[1]); }
  var R = window.__MXR || {};
  document.getElementById('ft').innerHTML = esc(M.note || '') + ' Data built ' + esc(M.data_built || '') + (R.released ? ' · released ' + esc(R.released) : '') + '. © 2026 IIA. All rights reserved. Do not copy or redistribute without written permission.';

  // ---------- side navigation ----------
  var NCAT = [['all', 'All news'], ['metals', 'Metals'], ['energy', 'Energy'], ['fx', 'Currencies'], ['indices', 'Stock indices'], ['crypto', 'Crypto'], ['rates', 'Rates and central banks']];
  var NC_COL = { metals: '#C98A16', energy: '#7A5CC4', fx: '#2B7FB0', indices: '#14806F', crypto: '#D9772E', rates: '#B5485C', all: '#6B7B79' };
  var BXC = { '◉': 'c-teal', Mc: 'c-pink', W: 'c-grey', N: 'c-blue', '✱': 'c-teal', Me: 'c-gold', En: 'c-purple', Cu: 'c-blue', Cr: 'c-orange', Ix: 'c-teal', Rv: 'c-red', Ra: 'c-red', Et: 'c-green', SM: 'c-green', Rk: 'c-gold', Wo: 'c-teal', '✓': 'c-green', '$': 'c-gold', St: 'c-gold', L: 'c-grey', H: 'c-grey' };
  function ni(href, bx, label, cur, ct, col) { return '<a class="ni" href="' + href + '"' + (cur ? ' aria-current="page"' : '') + '><span class="bx ' + (BXC[bx] || 'c-grey') + '"' + (col ? ' style="color:' + col + '"' : '') + '>' + bx + '</span>' + label + (ct != null ? '<span class="nct">' + ct + '</span>' : '') + '</a>'; }

  // ---------- top menu bar with dropdowns (11 Dec): replaces the side menu ----------
  var TOPEL = document.getElementById('topnav');
  function buildTop(sec, a1, C, mk) {
    if (!TOPEL) return;
    var emb = /[?&]embed=1/.test(location.search); if (emb) document.body.classList.add('emb');
    var local = !window.__MXPUB && (location.protocol === 'file:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1');
    function it(href, label, cur, ct, ex) { return '<a class="ti' + (cur ? ' on' : '') + '" href="' + href + '"' + (ex || '') + '><span>' + label + '</span>' + (ct != null ? '<small>' + ct + '</small>' : '') + '</a>'; }
    function dd(id, label, on, inner, wide) { return '<div class="tm' + (on ? ' cur' : '') + '" data-m="' + id + '"><button class="tb" aria-haspopup="true" aria-expanded="false">' + label + ' <i>▾</i></button><div class="tp' + (wide ? ' wide' : '') + '">' + inner + '</div></div>'; }
    var hd = it('#today', 'Today', sec === 'today') + it('#glance', 'Market at a glance', sec === 'glance') + it('#macro', 'Macro', sec === 'macro') + it('#week', 'Week ahead', sec === 'week') + it('#news', 'News', sec === 'news' && !a1);
    hd += '<div class="tsep">News by category</div>' + NCAT.filter(function (c) { return c[0] !== 'all'; }).map(function (c) { return it('#news/' + c[0], c[1], sec === 'news' && a1 === c[0]); }).join('');
    var out = dd('headl', 'Headlines', /^(today|glance|macro|week|news)$/.test(sec), hd);
    if (local) {
      var D = [['brief', 'Brief', '06:30'], ['house', 'House view', '07:00'], ['risk', 'Risk', '07:30'], ['eq', 'Stocks & ETFs', '14:30'], ['alerts', 'Alerts', 'intraday']];
      if (RT) D = [['brief', 'Start of day', '06:30'], ['house', 'Which way it leans', '07:00'], ['risk', 'Stay safe', '07:30'], ['eq', 'Stocks today', '14:30'], ['alerts', 'What changed', 'all day']];
      out += dd('desk', RT ? 'Daily Guide' : 'Desk Brief', sec === 'desk', D.map(function (d) { return it('#desk/' + d[0], d[1], sec === 'desk' && a1 === d[0], d[2] || null); }).join(''));
    }
    var mkx = '<div class="tcols">' + it('#markets', 'All markets', sec === 'markets' && !a1, (M.markets || []).length, ' style="font-weight:700"') + '</div><div class="tcols">' + C.order.map(function (c) {
      return '<div class="tcol"><a class="th" href="#markets/' + slug(c) + '">' + esc(c) + ' <small>' + C.g[c].length + '</small></a>' + C.g[c].map(function (s) { var t = s.tr || {}; return '<a class="ti' + (mk && mk.k === s.k ? ' on' : '') + '" href="#m/' + s.k + '"><span><i class="dot ' + (t.state === 'up' ? 'up' : t.state === 'down' ? 'dn' : '') + '"></i>' + esc(s.n) + '</span><small class="' + cls(s.d1) + '">' + pc(s.d1, 2) + '</small></a>'; }).join('') + '</div>';
    }).join('') + '</div>';
    if (RT) out += dd('setups', 'Setups', sec === 'setups', it('#setups', 'All setups', sec === 'setups' && !a1) + '<div class="tsep">By market</div>' + ['gold', 'nasdaq', 'eur', 'btc', 'stocks'].map(function (k) { return it('#setups/' + k, SETN[k][0], sec === 'setups' && a1 === k); }).join(''));
    out += dd('markets', 'Markets', sec === 'markets' || sec === 'm', mkx, true);
    var rs = it('#stocks', 'US stocks', sec === 'stocks', M.n_stocks) + it('#rank', 'Strength ranking', sec === 'rank') + it('#world', 'World stocks', sec === 'world', '13k');
    // 12 Dec: moved into the page (filter box above the table)
    // 12 Dec: moved into the page (filter box above the table)
    out += dd('research', 'Research', /^(stocks|rank|world)$/.test(sec), rs);
    out += dd('evid', RT ? 'Does it work?' : 'Evidence', /^(evidence|learn|health|size)$/.test(sec), it('#evidence', RT ? 'Does it work?' : 'Evidence', sec === 'evidence') + (RT ? it('#size', 'Position size', sec === 'size') : '') + it('#learn', RT ? 'How to use it' : 'How to read', sec === 'learn') + it('#health', 'Data health', sec === 'health'));
    var px = window.__MXL && !window.__MXPUB ? (liveAge() < 30 ? 'live ' : 'last ') + (t2(utcMs(window.__MXL.t)) || esc(String(window.__MXL.t).slice(11, 16)) + ' UTC') : esc(day((M.markets[0] || {}).asof));
    out += '<div class="tsp"></div><div class="tst">Prices <b>' + px + '</b> · Built <b>' + (t2(utcMs(M.data_built)) || esc(String(M.data_built || '').slice(11, 16)) + ' UTC') + '</b></div>' + (/[?&]embed=1/.test(location.search) ? '<button type="button" class="tth" id="tthm" aria-label="Switch dark or light mode">◐ Dark / light</button>' : '');
    out = '<a class="tback" id="tback" href="#today"' + (sec === 'today' ? ' hidden' : '') + '>← Back</a>' + out;
    if (local && !RT) out += '<div class="tierw" role="group" aria-label="Plan (admin preview)" title="Admin preview: see the page as each plan"><button type="button" data-tier="pro" aria-pressed="' + !PLUS + '">Pro</button><button type="button" data-tier="plus" aria-pressed="' + PLUS + '">Premium Plus</button></div>';
    TOPEL.innerHTML = out;
    [].forEach.call(TOPEL.querySelectorAll('[data-tier]'), function (b) { b.onclick = function () { put(TIERK, b.getAttribute('data-tier')); location.reload(); }; });
    var tth = document.getElementById('tthm'); if (tth) tth.onclick = function () { var r = document.documentElement, t = r.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; r.setAttribute('data-theme', t); put('mx-theme', t); };
    var tbk = document.getElementById('tback'); if (tbk) tbk.onclick = function (ev) { ev.preventDefault(); if (history.length > 1) history.back(); else location.hash = '#today'; };
    [].forEach.call(TOPEL.querySelectorAll('[data-desk]'), function (a) { a.addEventListener('click', function (ev) { if (emb && window.parent !== window) { ev.preventDefault(); window.parent.postMessage({ mxdesk: a.getAttribute('data-desk') }, '*'); } }); });
    [].forEach.call(TOPEL.querySelectorAll('.tb'), function (b) { b.onclick = function (ev) { ev.stopPropagation(); var m = b.parentNode, o = m.classList.contains('open'); closeTop(); if (!o) { m.classList.add('open'); b.setAttribute('aria-expanded', 'true'); var pp = m.querySelector('.tp'); if (pp && window.innerWidth <= 760) { pp.style.position = 'fixed'; pp.style.left = '6px'; pp.style.right = '6px'; pp.style.width = 'auto'; pp.style.top = Math.round(TOPEL.getBoundingClientRect().bottom + 2) + 'px'; } else if (pp) { pp.style.position = pp.style.left = pp.style.right = pp.style.width = pp.style.top = ''; } } }; });
    [].forEach.call(TOPEL.querySelectorAll('a'), function (a) { a.addEventListener('click', closeTop); });
    [].forEach.call(TOPEL.querySelectorAll('[data-act]'), function (b) { b.onclick = function (ev) { ev.preventDefault(); closeTop(); var a = b.getAttribute('data-act'); if (a === 'sec') { ST.ssec = b.getAttribute('data-v'); var rk = (location.hash || '').indexOf('#rank') === 0; if (rk) { ranking(); renderNav('rank'); } else { location.hash = '#stocks'; stocks(); renderNav('stocks'); } } else if (a === 'wex') { ST.wex = b.getAttribute('data-v'); ST.wpage = 0; location.hash = '#world'; world(); renderNav('world'); } }; });
  }
  function closeTop() { if (!TOPEL) return; [].forEach.call(TOPEL.querySelectorAll('.tm.open'), function (m) { m.classList.remove('open'); var b = m.querySelector('.tb'); if (b) b.setAttribute('aria-expanded', 'false'); }); }
  document.addEventListener('click', function (e) { if (TOPEL && !TOPEL.contains(e.target)) closeTop(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeTop(); });
  function renderNav(sec, a1, a2) {
    var C = cats(), mk = sec === 'm' ? MK[a1] : null, h = '';
    h += '<div class="ng">Overview</div>' + ni('#today', '◉', 'Today', sec === 'today') + ni('#macro', 'Mc', 'Macro', sec === 'macro') + ni('#week', 'W', 'Week ahead', sec === 'week') + ni('#news', 'N', 'News', sec === 'news');
    if (sec === 'news') { var ncnt = window.__NCNT || {}; h += '<div class="subn">' + NCAT.map(function (c) { return '<a href="#news/' + c[0] + '" class="' + ((a1 || 'all') === c[0] && a2 == null ? 'on' : '') + '"><span><i class="dot" style="background:' + NC_COL[c[0]] + '"></i>' + c[1] + '</span><span>' + (ncnt[c[0]] != null ? ncnt[c[0]] : '') + '</span></a>'; }).join('') + '</div>'; }
    h += '<div class="ng">Markets</div>' + ni('#markets', '✱', 'All markets', sec === 'markets' && !a1, (M.markets || []).length);
    C.order.forEach(function (c) {
      var on = (sec === 'markets' && a1 === slug(c)) || (mk && mk.cls === c);
      h += ni('#markets/' + slug(c), CAT_BX[c] || c.slice(0, 2), esc(c), sec === 'markets' && a1 === slug(c), C.g[c].length);
      if (on) h += '<div class="subn">' + C.g[c].map(function (s) { var t = s.tr || {}; return '<a href="#m/' + s.k + '" class="' + (mk && s.k === mk.k ? 'on' : '') + '"><span><i class="dot ' + (t.state === 'up' ? 'up' : t.state === 'down' ? 'dn' : '') + '"></i>' + esc(s.n) + '</span><span class="' + cls(s.d1) + '">' + pc(s.d1, 1) + '</span></a>'; }).join('') + '</div>';
    });
    h += '<div class="ng">Research</div>' + ni('#stocks', 'SM', 'US stocks', sec === 'stocks', M.n_stocks);
    // 12 Dec: moved into the page (filter box above the table)
    h += ni('#rank', 'Rk', 'Strength ranking', sec === 'rank') + ni('#world', 'Wo', 'World stocks', sec === 'world', '13k');
    // 12 Dec: moved into the page (filter box above the table)
    if (RT) h += '<div class="ng">Setups</div>' + ni('#setups', 'St', 'Trade setups', sec === 'setups');
    h += ni('#evidence', '✓', RT ? 'Does it work?' : 'Evidence', sec === 'evidence') + (RT ? ni('#size', '$', 'Position size', sec === 'size') : '') + ni('#learn', 'L', RT ? 'How to use it' : 'How to read', sec === 'learn') + ni('#health', 'H', 'Data health', sec === 'health');
    h += '<div class="nf"><div>Prices<b>' + (window.__MXL && !window.__MXPUB ? (liveAge() < 30 ? 'live ' : 'last ') + (t2(utcMs(window.__MXL.t)) || esc(String(window.__MXL.t).slice(11, 16)) + ' UTC') : esc(day((M.markets[0] || {}).asof))) + '</b></div><div>Data built<b>' + (t2(utcMs(M.data_built)) || esc(String(M.data_built || '').slice(11, 16)) + ' UTC') + '</b></div>' + (R.released ? '<div>Released<b>' + (t2(utcMs(R.released)) || esc(String(R.released).slice(11, 16)) + ' UTC') + '</b></div>' : '') + '</div>';
    NAV.innerHTML = h;
    try { buildTop(sec, a1, C, mk); } catch (e) { }
    [].forEach.call(NAV.querySelectorAll('[data-act]'), function (b) { b.onclick = function (ev) { ev.preventDefault(); var a = b.getAttribute('data-act'); if (a === 'sec') { ST.ssec = b.getAttribute('data-v'); var rk = (location.hash || '').indexOf('#rank') === 0; if (rk) { ranking(); renderNav('rank'); } else { location.hash = '#stocks'; stocks(); renderNav('stocks'); } } else if (a === 'wex') { ST.wex = b.getAttribute('data-v'); ST.wpage = 0; location.hash = '#world'; world(); renderNav('world'); } }; });
    [].forEach.call(NAV.querySelectorAll('a[href^="#"]'), function (a) { a.addEventListener('click', function () { document.body.classList.remove('navopen'); }); });
  }

  // ---------- layer 1: summary ----------
  function plainWords(s) {
    var t = s.tr || {}, L = s.lean || {}, top = (s.top || [])[0], nx = s.nx, out = [];
    out.push((t.state === 'up' ? 'Prices have been rising' : t.state === 'down' ? 'Prices have been falling' : 'Prices have gone sideways') + ' for about ' + (t.days || '?') + ' days' + (t.note ? ' (' + t.note + ')' : '') + '.');
    if (s.wd) out.push(s.wd.pct > 80 ? 'Daily moves are much bigger than normal right now, so a smaller position keeps the same risk.' : s.wd.pct < 20 ? 'Daily moves are unusually small right now. Quiet spells often end with a bigger move.' : 'Daily moves are about normal.');
    if (top) out.push('What has moved it most in the past: ' + nice(top.i) + (L.n ? '. Right now ' + L.dn + ' of ' + L.n + ' such drivers point down and ' + L.up + ' point up' : '') + '.');
    if (nx) out.push('Next thing to watch: ' + nx.ev + ' on ' + (t1(bdMs(nx.day, nx.time), { day: 1 }) || nx.day + ' at ' + nx.time + ' (Bangladesh time)') + '.');
    return '<div class="plain"><div class="ph">In plain words</div><ul>' + out.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><div class="small" style="opacity:.8">This describes what is happening and what usually mattered before. It is not advice to buy or sell.</div></div>';
  }
  function summary(s) {
    var t = s.tr || {}, st = s.st, wd = s.wd, cr = s.cr, c = (s.cons || {})[ST.hz], all = M.markets || [], ix = all.indexOf(s);
    var prev = all[(ix - 1 + all.length) % all.length], next = all[(ix + 1) % all.length], L = s.lean || {}, nx = s.nx, vx = s.volx, nr = s.near;
    var h = '<div class="hero-top"><div class="mhead" style="margin:0"><div><div class="eyebrow">' + esc(s.cls) + ' · summary, ' + (s.live ? pxlab(s) + ' · daily figures to ' + day(s.asof) : 'prices to ' + day(s.asof)) + '</div><h1>' + esc(s.n) + '</h1></div><div><span class="px">' + px(s.last) + '</span> <b class="' + cls(s.d1) + '">' + pc(s.d1, 2) + '</b> <span class="muted small">on the day</span></div><div style="flex:1"></div>'
      + '<a class="lnk" href="#m/' + prev.k + '">← ' + esc(prev.n) + '</a><a class="lnk" href="#m/' + next.k + '">' + esc(next.n) + ' →</a></div><p class="read">' + esc(s.read) + '</p></div>';
    h += '<div class="ctiles">'
      + '<div class="ct c1' + (t.state === 'down' ? ' dnt' : '') + '"><div class="l">' + W.trend + '</div><div class="b">' + trendWord(t) + '</div><div class="t">' + (t.days || '–') + ' days' + (t.note ? ' · ' + esc(t.note) : '') + '</div><div class="d">5d ' + pc(t.r5) + ' · 3m ' + pc(t.r3m) + ' · 12m ' + pc(t.r12m) + '</div></div>'
      + (st ? '<div class="ct c2"><div class="l">' + W.stretch + '</div><div class="b">' + sg(st.z, 1) + '</div><div class="t">' + wStretch(st.z) + '</div>' + gauge((st.z + 4) / 8 * 100, 'far below', 'far above', Math.abs(st.z) >= 2) + '<div class="d">' + pc(st.vs200) + ' vs 200-day average' + (st.range52 != null ? ' · ' + st.range52 + '% of 52-week range' : '') + '</div></div>' : '<div class="ct off"><div class="l">' + W.stretch + '</div><div class="b">–</div></div>')
      + (wd ? '<div class="ct c3"><div class="l">' + W.wild + '</div><div class="b">' + wd.pct + '<small>/100</small></div><div class="t">' + wWild(wd.pct) + '</div>' + gauge(wd.pct, 'calm', 'wild', wd.pct > 80) + '<div class="d">20-day volatility ' + num(wd.vol, 1) + '% a year</div></div>' : '<div class="ct off"><div class="l">' + W.wild + '</div><div class="b">–</div></div>')
      + (cr ? '<div class="ct c4"><div class="l">' + W.crowd + '</div><div class="b">' + cr.pct + '<small>/100</small></div><div class="t">' + wCrowd(cr.pct) + '</div>' + gauge(cr.pct, 'short', 'long', cr.pct >= 90 || cr.pct <= 10) + '<div class="d">Futures speculators, week of ' + day(cr.asof) + '</div></div>'
        : '<div class="ct off"><div class="l">' + W.crowd + '</div><div class="b">–</div><div class="t">No futures positioning for this market</div></div>') + '</div>';
    var tops = (s.top || []).map(function (d, i) { return '<div class="tl"><span class="ix">' + (i + 1) + '</span><span class="nm">' + esc(nice(d.i)) + '<small>' + esc(d.th) + ' · ' + (d.t === 'High' ? 'strong link' : 'moderate link') + '</small></span>' + (RT ? '' : '<span class="pill ' + (d.r < 0 ? 'dn' : 'up') + '">r ' + sg(d.r, 2) + '</span>') + (d.imp != null ? '<span class="pill ' + cls(d.imp) + '">' + (RT ? (d.imp < 0 ? 'pushes down' : 'pushes up') : pc(d.imp, 2) + ' implied') + '</span>' : '<span class="pill">no reading</span>') + '</div>'; }).join('');
    h += '<div class="hero-body">' + (RT ? plainWords(s) : '') + '<div class="toplinks"><h4>' + (RT ? 'What has moved it most' : 'Strongest measured drivers') + '</h4>' + (tops || '<p class="muted">No driver shows a reliable link for this market.</p>') + '</div>'
      + (L.n ? '<div class="leanbar"><b>' + L.dn + ' of ' + L.n + '</b> drivers that matter lean <u class="dn">down</u> for ' + esc(s.n) + ' right now, <b>' + L.up + '</b> lean <u class="up">up</u>. Past links only, not a forecast.</div>' : '')
      + '<div class="ptiles">'
      + '<div class="pt p1"><div class="l">' + W.methods + ' · ' + (ST.hz === 't' ? 'weeks' : 'months') + '</div><div class="b">' + (c ? c.neg + ' neg · ' + c.pos + ' pos' : '–') + '</div><div class="d">' + (c ? c.neu + ' neutral of ' + c.n + '. None passes the strict test.' : '') + '</div></div>'
      + '<div class="pt p2"><div class="l">Next event</div><div class="b">' + (nx ? (isNaN(bdMs(nx.day, nx.time)) ? esc(nx.day) : esc(zday(bdMs(nx.day, nx.time), TZE))) : '–') + '</div><div class="d">' + (nx ? (te(nx) || esc(nx.time)) + '<div>' + esc(nx.ev) + (nx.x ? ' · moves ' + num(nx.x, 2) + '× a normal day' : '') + '</div>' : '') + '</div></div>'
      + '<div class="pt p3"><div class="l">Expected range today</div><div class="b">' + (vx ? num(vx.exp_pct, 2) + '%' : '–') + '</div><div class="d">' + (vx ? 'high to low · ' + esc(vx.tag) + ' (usual ' + num(vx.usual_pct, 2) + '%)' : '') + '</div></div>'
      + '<div class="pt p4"><div class="l">Turn levels</div><div class="b">' + (nr ? nr.k + ' of ' + nr.n : '–') + '</div><div class="d">readings near the levels where past tops and bottoms formed</div></div></div>'
      + '<div class="foot">' + (s.chg && s.chg.items && s.chg.items.length ? '<b>Changed since the last data day:</b> ' + s.chg.items.map(esc).join(' · ') : 'Nothing flipped since the last recorded data day.') + ' History and statistics, not a forecast.</div></div>';
    return '<section class="hero">' + h + '</section>';
  }

  // ---------- layer 2: what moves it, and what does not ----------
  function driverCard(d) {
    var rr = Math.min(1, Math.abs(d.r || 0) / 0.5) * 100, dots = '', unit = d.u === '%' ? '%' : d.u === 'pt' ? ' pt' : '';
    if (d.ys != null) { var on = Math.round(d.ys / 10); for (var i = 0; i < 10; i++) dots += '<i class="' + (i < on ? 'on' : '') + '"></i>'; }
    return '<div class="dc"><span class="tg' + (d.t === 'High' ? '' : ' md') + '">' + (d.t === 'High' ? 'Strong link' : 'Moderate link') + '</span><div class="nm">' + esc(nice(d.i)) + '</div><div class="th">' + esc(d.th) + ' · ' + (d.r < 0 ? 'moves against' : 'moves with') + ' · ' + esc(d.k || '') + ' data since ' + esc(d.since || '–') + '</div>'
      + '<div class="big">' + (d.nv == null ? '–' : sg(d.nv, 2) + unit) + '</div><div class="bs">latest reading · ' + day(d.nd) + (d.nb != null ? ' · bigger than ' + Math.round(d.nb) + '% of recent moves' : '') + '</div>'
      + '<div class="mbar"><span>Link strength</span><span class="tr"><i style="width:' + rr + '%;background:' + (d.r < 0 ? '#FFB585' : '#7FE0C8') + '"></i></span><b class="' + (d.r < 0 ? 'dn' : 'up') + '">' + (RT ? (d.t === 'High' ? 'strong' : 'moderate') : 'r ' + sg(d.r, 2)) + '</b></div>'
      + (d.m1 != null ? '<div class="mbar"><span>Typical effect</span><span class="tr"><i style="width:' + Math.min(100, Math.abs(d.m1) / 1.5 * 100) + '%;background:#9FB3B0"></i></span><b>' + pc(d.m1, 2) + '</b></div>' : '')
      + (d.imp != null ? '<div class="mbar"><span>Latest implies</span><span class="tr"><i style="width:' + Math.min(100, Math.abs(d.imp) / 1.5 * 100) + '%;background:' + (d.imp < 0 ? '#FFB585' : '#7FE0C8') + '"></i></span><b class="' + cls(d.imp) + '">' + pc(d.imp, 2) + '</b></div>' : '')
      + (dots ? '<div class="yd" title="Same direction in ' + d.ys + '% of years">' + dots + '</div><div class="bs" style="margin-top:3px">same direction in ' + d.ys + '% of years</div>' : '') + '</div>';
  }
  function driverRowPlain(d) {
    return '<tr><td><b>' + esc(nice(d.i)) + '</b><div class="small muted">' + esc(d.th) + ' · ' + esc(d.k || '') + ' since ' + esc(d.since || '–') + '</div></td><td><span class="tier ' + d.t + '">' + (d.t === 'High' ? 'Strong' : 'Moderate') + '</span></td><td class="n">' + (RT ? (d.r < 0 ? 'against' : 'with') : 'r ' + sg(d.r, 2)) + '</td><td class="n">' + (d.ys != null ? d.ys + '%' : '–') + '</td><td class="n">' + (d.nv == null ? '–' : sg(d.nv, 2)) + ' <span class="muted small">' + day(d.nd) + '</span></td><td class="n">' + pc(d.m1, 2) + '</td><td class="n ' + cls(d.imp) + '">' + pc(d.imp, 2) + '</td></tr>';
  }
  function whatMoves(s, D) {
    var dr = D.drivers || [], hold = dr.filter(function (d) { return d.t === 'High' || d.t === 'Medium'; }), no = dr.filter(function (d) { return !(d.t === 'High' || d.t === 'Medium'); });
    var showAll = ST['no_' + s.k], nlist = showAll ? no : no.slice(0, 18), showH = ST['ho_' + s.k], hlist = (RT && !PLUS) ? hold.slice(0, 4) : showH ? hold : hold.slice(0, V() ? 8 : 40);
    var h = sect('★', 'i1', 'What moves ' + esc(s.n) + ', and what doesn’t', '<b>' + s.cnt.all + '</b> drivers tested · <b class="up">' + s.cnt.hi + ' strong</b> · <b>' + s.cnt.md + ' moderate</b> · <span class="muted">' + (s.cnt.lo + s.cnt.no) + ' weak or none</span>');
    h += '<div class="grp"><h3>Holds</h3><span class="cnt a">' + hold.length + '</span><span class="muted small">a strong or moderate link in the data, strongest first</span></div>';
    if (!hold.length) h += '<p class="muted">No driver shows a reliable link.</p>';
    else if (V()) h += '<div class="dgrid">' + hlist.map(driverCard).join('') + '</div>' + ((!RT || PLUS) && hold.length > 8 ? '<button class="lnk" data-act="hoall" data-k="' + s.k + '">' + (showH ? 'Show fewer' : 'Show all ' + hold.length + ' that hold') + '</button>' : '');
    else h += '<div class="tw"><table class="t"><thead><tr><th>Driver</th><th>Link</th><th class="n">' + (RT ? 'Moves' : 'r') + '</th><th class="n">Same way, years</th><th class="n">Latest</th><th class="n">Typical effect</th><th class="n">Latest implies</th></tr></thead><tbody>' + hlist.map(driverRowPlain).join('') + '</tbody></table></div>';
    if (RT && !PLUS) h += '<p class="small muted" style="margin:10px 0 0">The top ' + hlist.length + ' of ' + hold.length + ' drivers that hold are shown. ' + no.length + ' more were tested and have little or no link to ' + esc(s.n) + '.</p>' + lockRow(['All ' + hold.length + ' drivers that hold, with how strong each link is', 'The ' + no.length + ' that do not hold, so you can ignore the noise', 'What each one implies from its latest reading']);
    else {
      h += '<div class="grp"><h3>Tested, does not hold</h3><span class="cnt b">' + no.length + '</span><span class="muted small">watched by many traders, little or no link to ' + esc(s.n) + '</span></div><div class="nohold">'
      + nlist.map(function (d) { var w = Math.min(1, Math.abs(d.r || 0) / 0.5) * 100; return '<div class="nh"><span>' + esc(nice(d.i)) + ' <span class="muted small">· ' + esc(d.th) + '</span></span><span class="tr"><i style="width:' + w + '%"></i></span><span>' + (RT ? (d.r == null ? 'no link' : 'weak') : (d.r == null ? 'no link' : 'r ' + sg(d.r, 2))) + '</span></div>'; }).join('')
      + (no.length > 18 ? '<button class="lnk" data-act="noall" data-k="' + s.k + '">' + (showAll ? 'Show fewer' : 'Show all ' + no.length) + '</button>' : '') + '</div>';
    }
    h += '<p class="foot">Tested on weekly and monthly data. “Implies” is what the past link alone would mean from the latest reading. Past links only, not a forecast.' + ((D.gaps || []).length ? ' Not yet covered: ' + D.gaps.map(esc).join('; ') + '.' : '') + '</p>';
    return '<section class="card">' + h + '</section>';
  }
  var VD = { holds: [RT ? 'Works here' : 'Holds', 'holds'], faded: [RT ? 'Used to work' : 'Faded after 2015', 'faded'], weak: [RT ? 'Barely, not proven' : 'Weak, not significant', 'weak'], none: [RT ? 'Doesn’t work here' : 'No edge', 'none'] };
  var HZN = { d: 'next day', w: 'next week', t: 'next month', i: 'next 3 months' };
  function mhz(m, ehz) { return (m === 'tom' || m === 'monday') ? 'd' : m === 'season' ? 't' : ehz; }
  function allMethodsCard(s, D) {
    var mt = D.mt || {}, ms = (M.mt || {}).methods || {}, fams = {}, ehz = ST.ehz; if (!Object.keys(mt).length) return '';
    Object.keys(ms).forEach(function (m) { var f = ms[m].family; (fams[f] = fams[f] || []).push(m); });
    var cntv = { holds: 0, faded: 0, weak: 0, none: 0 }, tot = 0, body;
    if (V()) body = Object.keys(fams).map(function (f) {
      return '<div class="mfam"><div class="mfh">' + esc(f) + '</div><div class="mtiles">' + fams[f].map(function (m) {
        var hz = mhz(m, ehz), x = (mt[hz] || {})[m]; if (!x) return ''; var v = VD[x.v] || [x.v, 'none']; cntv[x.v] = (cntv[x.v] || 0) + 1; tot++;
        return '<div class="mtile ' + v[1] + '" title="' + esc(ms[m].claim) + '"><div class="mtn">' + esc(ms[m].name) + '</div><div class="mtv">' + v[0] + '</div><div class="mte">' + (RT ? '' : x.hit + '% vs ' + x.base + '% · ') + HZN[hz] + '</div><div class="hb"><div class="tr"><i style="width:' + x.hit + '%"></i><em style="left:' + x.base + '%"></em></div></div></div>';
      }).join('') + '</div></div>'; }).join('');
    else body = '<div class="tw"><table class="t"><thead><tr><th>Method</th><th>The claim</th><th>Result</th><th class="n">Matched</th><th class="n">Chance</th><th class="n">Before / after 2016</th></tr></thead><tbody>' + Object.keys(fams).map(function (f) {
      return '<tr><td colspan="6" class="famrow">' + esc(f) + '</td></tr>' + fams[f].map(function (m) { var hz = mhz(m, ehz), x = (mt[hz] || {})[m]; if (!x) return ''; var v = VD[x.v] || [x.v, 'none']; cntv[x.v] = (cntv[x.v] || 0) + 1; tot++;
        return '<tr><td><b>' + esc(ms[m].name) + '</b><div class="small muted">' + HZN[hz] + '</div></td><td class="small">' + esc(ms[m].claim) + '</td><td><span class="mcell ' + v[1] + '">' + v[0] + '</span></td><td class="n">' + x.hit + '%</td><td class="n">' + x.base + '%</td><td class="n">' + sg(x.el, 1) + ' / ' + sg(x.ll, 1) + '</td></tr>'; }).join(''); }).join('') + '</tbody></table></div>';
    var sw = '<div class="seg2" role="group" aria-label="Horizon">' + ['w', 't', 'i'].map(function (k) { return '<button data-act="ehz" data-h="' + k + '" aria-pressed="' + (ehz === k) + '">' + HZN[k] + '</button>'; }).join('') + '</div>';
    return '<section class="card">' + sect('◎', 'i3', (RT ? 'Do popular signals work on ' : 'Every widely used method on ') + esc(s.n) + '?', tot + ' methods tested · <b class="up">' + cntv.holds + ' hold</b> · ' + cntv.faded + ' faded · ' + cntv.weak + ' weak · <span class="muted">' + cntv.none + ' no edge</span>')
      + '<div class="tools" style="margin-top:8px">' + sw + '<span class="small muted">How often each signal matched the move over the ' + HZN[ehz] + ', against chance. Hover a tile for the claim tested.</span></div>' + body
      + (window.__MXPUB ? '<p class="foot">Strict test, corrected for testing many ideas at once. Members see the full method.</p></section>' : '<p class="foot">Strict test: one sample per horizon, before vs after 2016, corrected for testing ' + (((M.mt || {}).total || {}).tests || 0).toLocaleString() + ' combinations at once. Calendar rules use next-day moves.</p></section>');
  }
  function methodsCard(s, D) {
    var rows = ((D.methods || {})[ST.hz]) || [], gr = (D.grade || {})[ST.hz] || {};
    function row(m) {
      var rl = (m.rel || {})[ST.hz], rd = m.g > 0 ? '<span class="pill up">Reads positive</span>' : m.g < 0 ? '<span class="pill dn">Reads negative</span>' : '<span class="pill">Neutral</span>';
      var rel = rl && rl.hit != null ? '<div class="hb"><b>' + rl.hit + '%</b> matched vs <b>' + rl.base + '%</b> by chance<div class="tr"><i style="width:' + rl.hit + '%"></i><em style="left:' + rl.base + '%"></em></div>' + (rl.n ? 'about ' + rl.n + ' independent cases' : '') + '</div>' : '<div class="hb muted">Shown as context; tested in its own section</div>';
      var v = gr[m.id] ? VD[gr[m.id].verdict] || [gr[m.id].verdict, 'none'] : null;
      var nm = m.id === 'stretch' ? 'Stretch, in usual daily swings' : m.name, wh = m.id === 'stretch' ? m.what + ' (A different scale from the summary Stretch.)' : m.what;
      return '<div class="mrow ' + (m.g > 0 ? 'pos' : m.g < 0 ? 'neg' : '') + '"><div><div class="nm">' + esc(nm) + '</div><div class="w">' + esc(wh) + '</div></div><div>' + rd + '</div><div class="tx">' + esc(m.text) + '</div>' + rel + '<div>' + (v ? '<span class="mcell ' + v[1] + '">' + v[0] + '</span>' : '') + '</div></div>';
    }
    return '<section class="card">' + sect('◷', 'i4', 'What the main readings say today · ' + HZ(), 'Each reading today, with how it has done on this market. Switch the horizon at the top.') + rows.map(row).join('') + '</section>';
  }

  // ---------- layer 3: depth ----------
  function simCard(s, D) {
    var S = D.sit; if (!S || !S.rows) return '';
    var hs = ['1m', '3m', '6m', '12m'], lo = 0, hi = 0;
    hs.forEach(function (k) { [S.rows[k] || {}, (S.base || {})[k] || {}].forEach(function (a) { if (a.p10 != null) lo = Math.min(lo, a.p10); if (a.p90 != null) hi = Math.max(hi, a.p90); }); });
    var X = function (v) { return (v - lo) / ((hi - lo) || 1) * 100; };
    var r = hs.map(function (k) { var a = S.rows[k] || {}, b = (S.base || {})[k] || {};
      return '<tr><td><b>' + k.replace('m', ' month' + (k === '1m' ? '' : 's')) + '</b></td><td class="n">' + (a.n || '–') + '</td><td class="n ' + cls(a.med) + '"><b>' + pc(a.med) + '</b></td><td class="n">' + (a.up != null ? num(a.up, 0) + '%' : '–') + '</td>'
        + '<td style="min-width:220px">' + (a.p10 != null ? (V() ? '<div class="rng"><i style="left:' + X(a.p10) + '%;width:' + (X(a.p90) - X(a.p10)) + '%"></i><s style="left:' + X(0) + '%"></s><b style="left:' + X(a.med) + '%"></b></div>' : '') + '<div class="small muted" style="margin-top:4px">' + pc(a.p10) + ' to ' + pc(a.p90) + '</div>' : '–') + '</td>'
        + '<td class="n muted">' + pc(b.med) + ' · ' + (b.up != null ? num(b.up, 0) + '% up' : '') + '</td></tr>'; }).join('');
    return layer('What followed similar past situations', esc(S.desc || ''), '<p class="small muted">Matched on ' + esc(S.match || '') + ', since ' + (S.y0 || '') + ', at most one case a month.</p><div class="tw"><table class="t"><thead><tr><th>After</th><th class="n">Cases</th><th class="n">Median</th><th class="n">Went up</th><th>Range of outcomes, 10th to 90th' + (V() ? ' (dot = median, red line = zero)' : '') + '</th><th class="n">All days</th></tr></thead><tbody>' + r + '</tbody></table></div><p class="foot">A range of what happened, not a target. Small case counts are shown so they can be discounted.</p>', true);
  }
  function chartSvg(C, lv) {
    if (!C || !C.c || C.c.length < 5) return '';
    var Wd = 1100, H = 320, pad = 56, c = C.c, m = C.m || [], vals = c.concat(m.filter(function (v) { return v != null; }));
    if (lv) ['hi52', 'lo52'].forEach(function (k) { if (lv[k]) vals.push(lv[k]); });
    var mn = Math.min.apply(0, vals), mx = Math.max.apply(0, vals), sp = mx - mn || 1, X = function (i) { return pad + i / (c.length - 1) * (Wd - pad * 2); }, Y = function (v) { return 14 + (1 - (v - mn) / sp) * (H - 44); };
    var line = function (a, col, dash) { var p = []; a.forEach(function (v, i) { if (v != null) p.push(X(i).toFixed(1) + ',' + Y(v).toFixed(1)); }); return '<polyline fill="none" stroke="' + col + '" stroke-width="' + (dash ? 1.6 : 2) + '"' + (dash ? ' stroke-dasharray="6 5"' : '') + ' points="' + p.join(' ') + '"/>'; };
    var p0 = []; c.forEach(function (v, i) { p0.push(X(i).toFixed(1) + ',' + Y(v).toFixed(1)); }); var area = '<polygon fill="var(--brand2)" opacity=".08" points="' + X(0) + ',' + (H - 30) + ' ' + p0.join(' ') + ' ' + X(c.length - 1) + ',' + (H - 30) + '"/>';
    var g = '', ticks = ''; for (var i = 0; i <= 4; i++) { var v = mn + sp * i / 4; ticks += '<line x1="' + pad + '" x2="' + (Wd - pad) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="var(--line)" stroke-width=".6"/><text x="' + (pad - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + px(v) + '</text>'; }
    if (lv) [['hi52', '52w high'], ['lo52', '52w low']].forEach(function (x) { if (lv[x[0]]) g += '<line x1="' + pad + '" x2="' + (Wd - pad) + '" y1="' + Y(lv[x[0]]) + '" y2="' + Y(lv[x[0]]) + '" stroke="var(--mute)" stroke-dasharray="2 4"/><text x="' + (Wd - pad + 4) + '" y="' + (Y(lv[x[0]]) + 4) + '">' + x[1] + '</text>'; });
    var d = C.d || [];
    return '<svg viewBox="0 0 ' + Wd + ' ' + H + '" width="100%" role="img" aria-label="Price with 200-day average and 52-week range">' + ticks + area + g + line(m, 'var(--dn)', true) + line(c, 'var(--brand2)') + '<circle cx="' + X(c.length - 1) + '" cy="' + Y(c[c.length - 1]) + '" r="4.5" fill="var(--brand2)"/><text x="' + pad + '" y="' + (H - 8) + '">' + esc(d[0] || '') + '</text><text x="' + (Wd - pad) + '" y="' + (H - 8) + '" text-anchor="end">' + esc(d[d.length - 1] || '') + '</text></svg>'
      + '<div class="legend"><span><i style="background:var(--brand2)"></i>Price</span><span><i style="background:var(--dn)"></i>200-day average</span><span><i style="background:var(--mute)"></i>52-week high and low</span></div>';
  }
  function yearsChart(I) {
    var Y = I.years || []; if (!Y.length) return '';
    var Wd = 1100, H = 240, pad = 40, mx = Math.max.apply(0, Y.map(function (y) { return Math.abs(y[1]); })) || 1, bw = (Wd - pad * 2) / Y.length, Z = H / 2;
    var avg = Y.reduce(function (a, y) { return a + y[1]; }, 0) / Y.length, YY = function (v) { return Z - v / mx * (H / 2 - 26); };
    var bars = Y.map(function (y, i) { var x = pad + i * bw + bw * 0.18, w = bw * 0.64, top = Math.min(Z, YY(y[1])), h = Math.abs(YY(y[1]) - Z);
      return '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + Math.max(1, h) + '" rx="3" fill="' + (y[1] >= 0 ? 'var(--up)' : 'var(--dn)') + '"><title>' + y[0] + ': ' + pc(y[1]) + '</title></rect><text x="' + (x + w / 2) + '" y="' + (y[1] >= 0 ? top - 5 : top + h + 13) + '" text-anchor="middle" style="fill:' + (y[1] >= 0 ? 'var(--up)' : 'var(--dn)') + ';font-weight:700">' + Math.round(y[1]) + '</text><text x="' + (x + w / 2) + '" y="' + (H - 4) + '" text-anchor="middle">' + String(y[0]).slice(2) + '</text>'; }).join('');
    return '<svg viewBox="0 0 ' + Wd + ' ' + H + '" width="100%" role="img" aria-label="Return by calendar year"><line x1="' + pad + '" x2="' + (Wd - pad) + '" y1="' + Z + '" y2="' + Z + '" stroke="var(--line)"/><line x1="' + pad + '" x2="' + (Wd - pad) + '" y1="' + YY(avg) + '" y2="' + YY(avg) + '" stroke="#E3A83C" stroke-dasharray="6 5"/><text x="' + (pad + 4) + '" y="' + (YY(avg) - 6) + '" style="fill:#C98A16;font-weight:700">average ' + pc(avg) + '</text>' + bars + '</svg>';
  }
  function yearsRow(I) { var Y = (I.years || []).slice(-12); return '<div class="tw"><table class="t"><thead><tr>' + Y.map(function (y) { return '<th class="n">' + y[0] + '</th>'; }).join('') + '</tr></thead><tbody><tr>' + Y.map(function (y) { return '<td class="n ' + cls(y[1]) + '">' + pc(y[1], 0) + '</td>'; }).join('') + '</tr></tbody></table></div>'; }
  function whyMoved(D) {
    var w = D.wy && D.wy.windows; if (!w) return '';
    var col = function (k, lab) { var x = w[k]; if (!x) return ''; var mx = Math.max.apply(0, x.parts.map(function (p) { return Math.abs(p.c); }).concat([Math.abs(x.other || 0), 0.5]));
      var row = function (n, c) { return '<div class="wrow"><span>' + esc(n) + '</span>' + (V() ? '<span class="wbar"><i class="' + (c >= 0 ? 'pos' : 'neg') + '" style="width:' + Math.abs(c) / mx * 50 + '%;' + (c >= 0 ? 'left:50%' : 'right:50%') + '"></i></span>' : '<span></span>') + '<b class="' + cls(c) + '">' + pc(c, 1) + '</b></div>'; };
      return '<div class="wcol"><div class="wh">' + lab + ' <span class="' + cls(x.tot) + '">moved ' + pc(x.tot, 1) + '</span></div>' + (x.big ? '<div class="small muted">Biggest day the drivers miss: ' + day(x.big.d) + ' ' + pc(x.big.c, 1) + (x.big.news && x.big.news.length ? ' · news then: ' + esc(x.big.news[0].t) + ' (' + esc(x.big.news[0].s) + ')' : '') + '</div>' : '')
        + x.parts.map(function (p) { return row(p.n, p.c); }).join('') + (x.ev || []).map(function (e) { return row(e.n + ' ' + day(e.d), e.c); }).join('') + (x.other != null ? row('Other (news, flows, anything not listed)', x.other) : '') + '</div>'; };
    return '<section class="card">' + sect('↯', 'i2', 'Why it moved', 'History-based split of the last 5 and 20 days. Daily moves explained: about ' + Math.round((D.wy.r2 || 0) * 100) + '%.') + '<div class="grid g2">' + col('5', 'Last 5 days') + col('20', 'Last 20 days') + '</div><p class="foot">Each part = its tested sensitivity × its move in the window. Associations, not proof of cause.</p></section>';
  }
  var LS = { holds: ['Still holds', 'up'], weakened: ['Weaker lately', ''], failed: ['Failed lately', 'dn'], 'too little recent data': ['Too new', ''] };
  function leadCard(s, D) {
    var ld = D.ld || []; if (!ld.length) return '';
    var rows = ld.map(function (o) { var l = LS[o.s] || [o.s, '']; return '<tr><td>' + esc(nice(o.i)) + '<div class="small muted">' + esc(o.t) + ', grade ' + esc(o.g) + '</div></td><td><span class="chip ' + l[1] + '">' + l[0] + '</span></td><td class="n">' + (o.rh != null ? num(o.rh, 0) + '% vs ' + num(o.rb, 0) + '%' : '–') + '</td><td class="n">' + (o.rn || '–') + '</td><td>' + (o.now && o.now.p != null ? ord(o.now.p) + ' percentile' + (o.now.lean ? ', points ' + esc(o.now.lean) : '') : '–') + '</td></tr>'; }).join('');
    return layer('Moves before it · ' + s.lead.hold + ' of ' + s.lead.n + ' early links still hold', 'Drivers that used to move first, re-checked on recent years', '<div class="tw"><table class="t"><thead><tr><th>Driver</th><th>Recent years</th><th class="n">Hit vs chance</th><th class="n">Cases</th><th>Now</th></tr></thead><tbody>' + rows + '</tbody></table></div><p class="foot">Re-tested on 2025–26 only. Lead links are rare and fragile.</p>');
  }
  function depth(s, D) {
    var lv = D.lv || {}, I = D.inv || {}, h = '';
    h += '<section class="card">' + sect('⌁', 'i1', 'Price and standard levels', '200-day ' + px(lv.ma200) + ' · 50-day ' + px(lv.ma50) + ' · 52-week ' + px(lv.lo52) + ' to ' + px(lv.hi52))
      + (V() ? chartSvg(D.chart, lv) : '<div class="kv"><div><span>Last</span><b>' + px(s.last) + '</b></div><div><span>200-day average</span><b>' + px(lv.ma200) + '</b></div><div><span>50-day average</span><b>' + px(lv.ma50) + '</b></div><div><span>52-week range</span><b>' + px(lv.lo52) + ' – ' + px(lv.hi52) + '</b></div></div>') + '</section>';
    h += RT ? allMethodsCard(s, D) : '';
    if (I.years) h += '<section class="card">' + sect('▥', 'i3', 'Returns by year', 'Price change each calendar year.' + (V() ? ' Dashed line: average.' : '')) + (V() ? yearsChart(I) : yearsRow(I))
      + '<div class="stiles"><div><span>1 year</span><b class="' + cls(I.c1) + '">' + pc(I.c1) + '</b></div><div><span>3 years, a year</span><b class="' + cls(I.c3) + '">' + pc(I.c3) + '</b></div><div><span>5 years, a year</span><b class="' + cls(I.c5) + '">' + pc(I.c5) + '</b></div><div><span>10 years, a year</span><b class="' + cls(I.c10) + '">' + pc(I.c10) + '</b></div><div><span>Year to date</span><b class="' + cls(I.ytd) + '">' + pc(I.ytd) + '</b></div>'
      + '<div class="best"><span>Best year</span><b>' + pc(I.best) + '</b></div><div class="worst"><span>Worst year</span><b>' + pc(I.worst) + '</b></div><div><span>Years up</span><b>' + (I.upy != null ? num(I.upy, 0) + '%' : '–') + '</b></div></div></section>';
    h += '<div class="eyebrow" style="margin:22px 0 10px">More detail</div>' + simCard(s, D) + ((RT && !PLUS) ? '' : leadCard(s, D));
    if ((!RT || PLUS) && (D.lt || []).length) h += layer('Long-term links', 'Six- and twelve-month changes in each driver against ' + esc(s.n),
      '<div class="tw"><table class="t"><thead><tr><th>Driver</th><th class="n">Window</th><th class="n">Same period</th><th class="n">Leads next</th><th class="n">Latest</th></tr></thead><tbody>' + D.lt.map(function (o) { return '<tr><td>' + esc(nice(o.i)) + '<div class="small muted">' + esc(o.th) + ' · about ' + o.ne + ' periods since ' + o.since + '</div></td><td class="n">' + (o.h === 52 ? '12 months' : '6 months') + '</td><td class="n">r ' + sg(o.r, 2) + ' ' + esc(o.g) + '</td><td class="n">' + (o.rl != null ? 'r ' + sg(o.rl, 2) + ' ' + esc(o.gl) : '–') + '</td><td class="n">' + (o.now ? sg(o.now.v, 2) + (o.now.big != null ? ' · ' + ord(o.now.big) + ' pct' : '') : '–') + '</td></tr>'; }).join('') + '</tbody></table></div><p class="foot">Few independent periods: read the grades, not just the size of r.</p>');
    var E = D.events || {}, ek = Object.keys(E);
    if (ek.length) h += layer('How big scheduled news days have been', 'Move on release days compared with a normal day',
      '<div class="evg">' + ek.map(function (k) { var e = E[k]; if (e.day0) e = e.day0; var x = e.x || 1; return '<div class="evt ' + (e.v === 'real' ? 'real' : '') + '"><div class="l">' + esc(k) + '</div><div class="b">' + num(e.x, 2) + '×</div><div class="d">' + (e.v === 'real' ? 'Real: bigger moves' : e.v === 'weak' ? 'Weak difference' : 'About a normal day') + ' · ' + (e.n || '–') + ' cases</div><div class="tr"><i style="width:' + Math.min(100, x / 2 * 100) + '%"></i></div></div>'; }).join('') + '</div><p class="foot">Size of the move, not its direction. 1× = a normal day.</p>');
    var mo = D.mo; if (mo) h += layer('Momentum detail', 'Direction of the last 1, 3 and 12 months', '<div class="kv"><div><span>1 month</span><b class="' + cls(mo.r1) + '">' + pc(mo.r1) + '</b></div><div><span>3 months</span><b class="' + cls(mo.r3) + '">' + pc(mo.r3) + '</b></div><div><span>12 months</span><b class="' + cls(mo.r12) + '">' + pc(mo.r12) + '</b></div><div><span>Volatility</span><b>' + num(mo.vol, 1) + '%</b></div></div><p class="foot">Following this rule since ' + mo.since + ' was right ' + mo.hit + '% of the time the next month; yearly Sharpe ' + sg(mo.sh, 2) + ' (t ' + sg(mo.t, 1) + '). History only, before costs.</p>');
    if (RT) h += lockRow(['Which drivers lead ' + s.n + ' by weeks and months', 'Six- and twelve-month driver links', 'Every past setup like today, with outcomes']);
    var se = D.extras && D.extras.season; if (se && se.length) h += layer('Seasonality', 'This month and next', se.map(function (x) { return '<div class="no"><span>' + esc(x.month) + (x.now ? ' (now)' : '') + '</span><span>up in ' + x.up_pct + '% of ' + x.n + ' years · average ' + pc(x.avg, 2) + '</span></div>'; }).join('') + '<p class="foot">Seasonality shows no edge on most markets in the strict test.</p>');
    return h;
  }

  // ---------- Retail asset header: price, change pills, range bar and a weekly chart with numbered key events (same look as Meridian Admin, dark in both themes) ----------
  var HXEV = {
    XAUUSD_fut: [['2026.01.23','u','Record $5,000 run: weak USD, Goldman target'],['2026.01.30','d','Peak ~$5,600 then liquidation crash'],['2026.03.06','d','Iran war begins, Hormuz shut'],['2026.03.20','d','Hawkish Fed hold, forced selling'],['2026.04.17','u','Hormuz reopens, relief rally'],['2026.08.07','u','Payrolls -23k, hike bets fade'],['2026.11.06','u','Midterms, US-Iran peace hopes'],['2026.11.20','d','Higher real rates, strong USD']],
    XAGUSD_fut: [['2026.01.23','u','Tops $100 for the first time'],['2026.01.30','d','Record high $121 then crash'],['2026.03.20','d','Hawkish Fed hold, leveraged unwind'],['2026.08.07','u','Payrolls -23k, rate-hike bets fade'],['2026.11.20','d','Higher real rates, strong USD']],
    EURUSD: [['2026.01.23','u','USD slump, yen intervention rumours'],['2026.03.06','d','Iran war, USD safe-haven bid'],['2026.03.13','d','Oil shock keeps USD bid'],['2026.04.10','u','Iran ceasefire, USD weaker']],
    USDJPY: [['2026.01.23','d','Yen intervention rumours']],
    DXY: [['2026.01.23','d','USD slump: yen intervention rumours'],['2026.03.20','u','Hawkish Fed hold'],['2026.04.17','d','Peace hopes, USD sells off']],
    NAS100: [['2026.03.06','d','Iran war selloff'],['2026.04.17','u','Hormuz open, 13-day win streak'],['2026.10.09','u','Record high (Oct 6)'],['2026.11.13','d','Nvidia CEO departs'],['2026.11.20','d','AI rout, Nvidia accounting probe']],
    USOIL_fut: [['2026.03.06','u','Hormuz shut: record weekly gain'],['2026.04.17','d','Hormuz reopens'],['2026.04.24','u','Hormuz closed again'],['2026.08.07','d','Middle East peace deal'],['2026.11.06','d','Midterms, US-Iran peace hopes']],
    BTCUSD: [['2026.06.05','d','Record ETF outflows, Strategy sale'],['2026.08.21','u','Treasury buybacks, ETF inflows $1.9B'],['2026.11.13','d','ETF outflows, rate-hike bets']]
  };
  var HXCSS = '.hx{border-radius:14px;padding:20px 24px 16px;margin:0 0 16px;color:#F2F7F5;background:linear-gradient(135deg,#232427 0%,#1B1C1E 52%,#151617 100%)}'
    + '.hx-name{font-size:1.1rem;font-weight:700;letter-spacing:-.01em;color:#fff}.hx-sym{font-size:.76rem;color:#8D9A99;letter-spacing:.06em}'
    + '.hx-mid{display:grid;grid-template-columns:minmax(210px,.55fr) 2fr;gap:22px;align-items:center;margin:12px 0 4px}@media(max-width:820px){.hx-mid{grid-template-columns:1fr}}'
    + '.hx-big{font-family:MerHead,sans-serif;font-size:clamp(2.2rem,3.8vw,3.2rem);font-weight:700;letter-spacing:-.025em;line-height:1;font-variant-numeric:tabular-nums;color:#fff}'
    + '.hx-pills{display:flex;gap:8px;margin:12px 0 14px;flex-wrap:wrap}.hx-pill{display:inline-flex;align-items:baseline;gap:6px;font-size:.84rem;font-weight:700;padding:.26rem .6rem;border-radius:9px;font-variant-numeric:tabular-nums}.hx-pill em{font-style:normal;font-size:.66rem;letter-spacing:.08em;opacity:.75}.hx-pill.up{background:rgba(52,199,123,.2);color:#7BE5AE}.hx-pill.down{background:rgba(240,98,94,.22);color:#FFA29C}.hx-pill.flat{background:rgba(255,255,255,.12);color:#fff}'
    + '.hx-rng{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;font-size:.76rem;color:#8D9A99;font-variant-numeric:tabular-nums;max-width:320px}.hx-rb{position:relative;height:6px;border-radius:99px;background:linear-gradient(90deg,#F0625E,rgba(255,255,255,.22) 50%,#34C77B)}.hx-rb i{position:absolute;top:50%;width:13px;height:13px;border-radius:50%;background:#fff;border:2px solid #1B1C1E;transform:translate(-50%,-50%);box-shadow:0 0 0 3px color-mix(in srgb,var(--hxa) 55%,transparent)}'
    + '.hx-rl{font-size:.64rem;letter-spacing:.12em;text-transform:uppercase;color:#8D9A99;margin-top:5px;max-width:320px;text-align:center}'
    + '.hx-wk{position:relative;min-width:0}.hx-cap{font-size:.76rem;color:#8D9A99;text-align:right;margin-bottom:6px}.hx-chart{position:relative;height:140px;min-width:0}.hx-chart svg{width:100%;height:100%;display:block}'
    + '.hx-fl{position:absolute;width:0;z-index:2;outline:0;top:0}.hx-pole{position:absolute;left:0;top:10px;bottom:0;border-left:1px dashed var(--c);opacity:.75}.hx-flag{position:absolute;left:0;top:0;min-width:15px;height:14px;padding:0 4px;border-radius:0 3px 3px 0;background:var(--c);color:#0C0C0D;font:700 .62rem/14px system-ui,sans-serif;white-space:nowrap}'
    + '.hx-tip{display:none;position:absolute;left:8px;top:18px;z-index:5;width:max-content;max-width:230px;padding:.35rem .55rem;border-radius:8px;background:#161617;border:1px solid var(--c);color:#EAF4F1;font:500 .74rem/1.3 system-ui,sans-serif;font-style:normal;white-space:normal}.hx-fl:hover .hx-tip,.hx-fl:focus .hx-tip{display:block}.hx-fl:hover{z-index:6}'
    + '.hx-ev{display:flex;flex-wrap:wrap;gap:.35rem .5rem;margin-top:.7rem}.hx-chip{display:inline-flex;align-items:center;gap:.4rem;padding:.18rem .6rem .18rem .25rem;border-radius:999px;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.03);font-size:.74rem;color:#B4C0BF}.hx-chip b{display:inline-block;min-width:16px;height:16px;border-radius:50%;text-align:center;font:700 .62rem/16px system-ui,sans-serif;color:#0C0C0D}.hx-chip.u b{background:#34C77B}.hx-chip.d b{background:#F0625E}';
  function heroCard(s, D) {
    var C = (D || {}).chart; if (!C || !C.d || !C.c || C.c.length < 30) return '';
    var lv = D.lv || {}, wk = [], key = null, i;
    for (i = 0; i < C.d.length; i++) { var dt = new Date(C.d[i] + 'T00:00:00Z'), mon = new Date(dt.getTime() - ((dt.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
      if (mon !== key) { wk.push({ d: C.d[i], v: C.c[i] }); key = mon; } else { wk[wk.length - 1] = { d: C.d[i], v: C.c[i] }; } }
    wk = wk.slice(-53); if (wk.length < 8) return '';
    if (s.last != null && !window.__MXPUB) wk[wk.length - 1].v = s.last;
    var vals = wk.map(function (x) { return x.v; }), n = vals.length, mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), rg = (mx - mn) || 1;
    var cl = (s.cls || '').toLowerCase(), acc = /metal|commod/.test(cl) ? '#EDBE62' : /currenc|forex/.test(cl) ? '#8EC8E4' : /index|indic/.test(cl) ? '#74DCC8' : /crypto/.test(cl) ? '#F2A56E' : '#B3C0DF';
    var w = 600, h = 120, pts = vals.map(function (v, j) { return (j * w / (n - 1)).toFixed(1) + ',' + (h - 6 - (v - mn) / rg * (h - 14)).toFixed(1); }), lp = pts[pts.length - 1].split(','), gid = 'hxg' + String(s.k).replace(/\W/g, '');
    var svg = '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + gid + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + acc + '" stop-opacity=".35"/><stop offset="1" stop-color="' + acc + '" stop-opacity="0"/></linearGradient></defs><polygon fill="url(#' + gid + ')" points="0,' + h + ' ' + pts.join(' ') + ' ' + w + ',' + h + '"/><polyline fill="none" stroke="' + acc + '" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" points="' + pts.join(' ') + '"/><circle cx="' + lp[0] + '" cy="' + lp[1] + '" r="4" fill="' + acc + '" vector-effect="non-scaling-stroke"/></svg>';
    var mon3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], lab = function (d) { var a = d.split('.'); return mon3[+a[1] - 1] + ' ' + (+a[2]); };
    var ev = (HXEV[s.k] || []).map(function (e) { var ed = new Date(e[0].replace(/\./g, '-') + 'T00:00:00Z').getTime(), idx = -1; for (var j = 0; j < n; j++) { var wd = new Date(wk[j].d + 'T00:00:00Z').getTime(); if (wd >= ed - 864e5 && wd - ed <= 7 * 864e5) { idx = j; break; } } return { i: idx, d: e[0], t: e[1], x: e[2] }; }).filter(function (e) { return e.i >= 0; });
    var flags = ev.map(function (e, k) { var x = (e.i / (n - 1) * 100).toFixed(2), y = (100 - (6 + (vals[e.i] - mn) / rg * 106) / 120 * 100).toFixed(2), col = e.t === 'u' ? '#34C77B' : '#F0625E';
      return '<span class="hx-fl" style="left:' + x + '%;height:' + y + '%;--c:' + col + '" tabindex="0"><i class="hx-pole"></i><b class="hx-flag">' + (k + 1) + '</b><em class="hx-tip">' + esc(lab(e.d) + ' · ' + e.x) + '</em></span>'; }).join('');
    var chips = ev.map(function (e, k) { return '<span class="hx-chip ' + e.t + '"><b>' + (k + 1) + '</b>' + esc(lab(e.d) + ' · ' + e.x) + '</span>'; }).join('');
    var c5 = C.c.length > 6 && s.last != null ? (s.last / C.c[C.c.length - 6] - 1) * 100 : null;
    var pill = function (x, lb) { return x == null || isNaN(x) ? '' : '<span class="hx-pill ' + (x > 0.0001 ? 'up' : x < -0.0001 ? 'down' : 'flat') + '">' + (x > 0.0001 ? '▲ ' : x < -0.0001 ? '▼ ' : '') + num(Math.abs(x), 2) + '%<em>' + lb + '</em></span>'; };
    var pos = lv.lo52 != null && lv.hi52 > lv.lo52 && s.last != null ? Math.max(0, Math.min(100, (s.last - lv.lo52) / (lv.hi52 - lv.lo52) * 100)) : null;
    var f = function (v) { return px(v); };
    var d0 = wk[0].d.replace(/-/g, '.'), d1 = wk[n - 1].d.replace(/-/g, '.');
    return '<style>' + HXCSS + '</style><section class="hx" style="--hxa:' + acc + '" aria-label="' + esc(s.n) + ' price and key events"><div class="hx-name">' + esc(s.n) + '</div><div class="hx-sym">' + esc(String(s.k).replace(/_fut$/, '').replace(/^ETF_/, '')) + '</div>'
      + '<div class="hx-mid"><div><div class="hx-big">' + f(s.last) + '</div><div class="hx-pills">' + pill(s.d1, '1D') + pill(c5, '5D') + '</div>'
      + (pos != null ? '<div class="hx-rng"><span>' + f(lv.lo52) + '</span><div class="hx-rb"><i style="left:' + pos.toFixed(1) + '%"></i></div><span>' + f(lv.hi52) + '</span></div><div class="hx-rl">52-week range</div>' : '') + '</div>'
      + '<div class="hx-wk"><div class="hx-cap">Weekly closes, last 52 weeks (' + d0 + ' to ' + d1 + ')</div><div class="hx-chart">' + svg + flags + '</div>' + (chips ? '<div class="hx-ev">' + chips + '</div>' : '') + '</div></div></section>';
  }
  function marketPage(k) {
    var s = MK[k]; if (!s) { APP.innerHTML = card('Market not found', '', '<a href="#markets">Back to all markets</a>'); return; }
    var D = (window.__MXM || {})[k];
    if (!D) { APP.innerHTML = summary(s) + '<p class="muted">Loading detail…</p>'; load(BASE + 'm_' + k + '.js', function () { if (location.hash === '#m/' + k) marketPage(k); }); return; }
    var sm = summary(s), hxc = RT ? heroCard(s, D) : '', pi = sm.indexOf('<div class="plain">'); if (hxc) sm = pi >= 0 ? sm.slice(0, pi) + hxc + sm.slice(pi) : sm + hxc;
    APP.innerHTML = (BELOW ? '' : sm) + whyMoved(D) + (RT ? '' : '<div id="dxbox"></div>') + (PLUS && !RT ? '<div id="pdesk"></div>' : '') + whatMoves(s, D) + (RT ? '' : allMethodsCard(s, D)) + (PLUS && RT ? '<div id="pdesk"></div>' : '') + methodsCard(s, D) + (RT && !window.__MXPUB ? '<section class="card">' + sect('▦', 'i3', 'Full depth', 'Every method in detail, long-term links and history tables.') + lockRow(['Full depth for this market: all methods, long-term links, history tables']) + '</section>' : depth(s, D));
    bind(); if (!RT) dxFill(s, D); if (PLUS) plusMarket(s);
    if (BELOW) belowHeight();
  }


  // ---------- Desk read (Institution market pages): a synthesised read across positioning, macro links, volatility and the trade desk.
  // Counts, levels and verdicts only; setup prices, sizing, checks in full and intraday levels are Premium Plus.
  var CCY = { XAUUSD_fut: ['USD'], XAGUSD_fut: ['USD'], COPPER_fut: ['USD'], USOIL_fut: ['USD'], BRENT_fut: ['USD'], NATGAS_fut: ['USD'], WHEAT_fut: ['USD'], BTCUSD: ['USD'], SPX: ['USD'], NAS100: ['USD'], DJI: ['USD'], RUT: ['USD'], VIX: ['USD'], US10Y: ['USD'], DXY: ['USD'],
    DAX: ['EUR'], CAC40: ['EUR'], ESTX50: ['EUR'], FTSE: ['GBP'], NIKKEI: ['JPY'], HSI: ['CNY', 'HKD'], ASX200: ['AUD'] };
  function ccyOf(k) { if (CCY[k]) return CCY[k]; var m = /^([A-Z]{3})([A-Z]{3})$/.exec(k); if (m) return [m[1], m[2]]; return /^ETF_|GOLD_ETF/.test(k) ? ['USD'] : []; }
  function pairName(k) { var m = /^([A-Z]{3})([A-Z]{3})$/.exec(k); return m ? m[1] + '/' + m[2] : ''; }
  function wind(chg, r) { if (chg == null || r == null || Math.abs(r) < 0.15) return ['no clear push', '']; var x = chg * r; return x > 0 ? ['tailwind', 'up'] : x < 0 ? ['headwind', 'dn'] : ['neutral', '']; }
  function dxFill(s, D) {
    var box = document.getElementById('dxbox'); if (!box) return;
    if (window.__MXPUB) { box.innerHTML = '<section class="card">' + sect('🔒', 'i3', 'Desk read', 'Positioning, macro pressure, volatility regime and trade desk. Members only.') + '</section>'; return; }
    if (!window.__MXDX) { if (!dxFill.l) { dxFill.l = 1; load(BASE + 'dx.js', function () { dxFill.l = 0; if (document.getElementById('dxbox')) dxFill(s, D); }); } return; }
    var X = window.__MXDX[s.k] || {}, WA = M.wa || {}, cc = ccyOf(s.k), pn = pairName(s.k);
    function tile(l, b, d, c) { return '<div class="sxt ' + (c || '') + '"><div class="l">' + l + '</div><div class="b">' + b + '</div><div class="d">' + d + '</div></div>'; }
    var h = '', T1 = [], T2 = [], T3 = [];
    // 1. Positioning and flows
    var cot = X.cot, fx = ((WA.forex || {}).positioning || []).filter(function (p) { return cc.indexOf(p.ccy) >= 0 && p.ccy !== 'USD'; })[0];
    var P = cot ? { g: cot.group, v: cot.net_pct_oi, w: cot.week_change, p: cot.pctile_5y, inv: false } : fx ? { g: fx.group + ' in ' + fx.ccy, v: fx.net_pct_oi, w: fx.week_change, p: fx.pctile_5y, inv: s.k.indexOf(fx.ccy) === 3 } : null;
    if (P) { var crowd = P.p >= 85 ? 'crowded long' : P.p <= 15 ? 'crowded short' : P.p >= 65 ? 'leaning long' : P.p <= 35 ? 'leaning short' : 'balanced';
      T1.push(tile('Funds’ net position', sg(P.v, 1) + '% of open interest', esc(P.g) + ' · ' + sg(P.w, 1) + ' pts on the week · rank ' + P.p + ' of 100 over 5 years', P.p >= 85 || P.p <= 15 ? 'dn' : ''));
      T1.push(tile('Crowding read', crowd + (P.inv ? ' (quote currency, so inverse for this pair)' : ''), P.p >= 85 || P.p <= 15 ? 'One-sided positioning: moves against it tend to be sharp. Our tests found extremes do not time turns.' : 'Positioning is not at an extreme, so it adds little either way.')); }
    else if (s.cr) T1.push(tile('Speculator crowding', s.cr.pct + ' of 100', wCrowd(s.cr.pct)));
    var G = WA.gold || {};
    if (s.k === 'XAUUSD_fut' || s.k === 'GOLD_ETF_GLD') { var ef = G.etf_flows || {}, cbk = G.central_banks || {};
      if (ef.tonnes) T1.push(tile('Gold ETF holdings (GLD)', sg(ef.c1m, 1) + ' t in a month', num((ef.tonnes || {}).v, 0) + ' t held · ' + sg(ef.c3m, 1) + ' t over 3 months', ef.c1m > 0 ? 'up' : ef.c1m < 0 ? 'dn' : ''));
      if (cbk.change_12m != null) T1.push(tile('Central-bank gold', sg(cbk.change_12m, 0) + ' t in 12 months', 'official reserves to ' + esc(cbk.last_month || '') + ' (IMF, published late: context, not a trigger)', cbk.change_12m > 0 ? 'up' : 'dn')); }
    var mo = D.mo; if (mo && mo.sig != null) T1.push(tile('Trend-follower stance', mo.sig > 0 ? 'Long' : mo.sig < 0 ? 'Short' : 'Flat', 'how a 12-month trend fund would sit now · right ' + mo.hit + '% of months since ' + mo.since, mo.sig > 0 ? 'up' : mo.sig < 0 ? 'dn' : ''));
    // 2. Macro pressure
    var LD = X.link_dollar, LR = X.link_real, push = [];
    if (LD && LD.link) { var a = wind(LD.p1m, LD.link.r); push.push(a[1]); T2.push(tile('Dollar', sg(LD.p1m, 1) + '% in a month → ' + a[0], 'past link r ' + sg(LD.link.r, 2) + ' since ' + esc(LD.link.since) + ' · ' + esc(LD.link.verdict || ''), a[1])); }
    if (LR && LR.link) { var b2 = wind(LR.c1m, LR.link.r); push.push(b2[1]); T2.push(tile('Real 10-year yield', sg(LR.c1m, 2) + ' pts in a month → ' + b2[0], 'now ' + num((LR.now || {}).v, 2) + '% · past link r ' + sg(LR.link.r, 2), b2[1])); }
    ((WA.rates || {}).gaps || []).filter(function (g) { return g.pair === pn; }).slice(0, 1).forEach(function (g) { var L = g.link || {}, c3 = wind(g.c3m, L.r); push.push(c3[1]);
      T2.push(tile('Rate gap: ' + esc(g.name.replace(/ \(monthly data\)/, '')), num((g.now || {}).v, 2) + ' pts · ' + sg(g.c3m, 2) + ' in 3 months', '→ ' + c3[0] + ' for ' + pn + ' · past link r ' + sg(L.r, 2) + ' (' + esc(L.verdict || '') + ')', c3[1])); });
    var LQ = WA.liquidity || {}, lnm = { XAUUSD_fut: 'Gold', SPX: 'S&P 500', BTCUSD: 'Bitcoin' }[s.k], ll = (LQ.links || []).filter(function (x) { return x.asset === lnm; })[0];
    if (ll && LQ.net) { var c4 = wind(LQ.net.c13w, ll.r); push.push(c4[1]); T2.push(tile('US net liquidity', (Math.abs(LQ.net.c13w) < 1 ? 'flat' : sg(LQ.net.c13w, 0) + ' bn$') + ' over 13 weeks → ' + c4[0], 'past link r ' + sg(ll.r, 2) + ' since ' + esc(ll.since), c4[1])); }
    var wy5 = ((D.wy || {}).windows || {})['5'];
    if (wy5 && wy5.parts) { var top = wy5.parts.slice().sort(function (a, b) { return Math.abs(b.c) - Math.abs(a.c); })[0];
      T2.push(tile('Last 5 days, biggest driver', esc(top.n) + ' ' + sg(top.c, 2) + '%', 'its share of a ' + sg(wy5.tot, 2) + '% move · the model explains ' + num((D.wy.r2 || 0) * 100, 0) + '% of weekly moves', cls(top.c))); }
    var up = push.filter(function (x) { return x === 'up'; }).length, dn = push.filter(function (x) { return x === 'dn'; }).length;
    var net = !push.length ? '' : (up + dn === 0) ? 'No clear push' : (up > dn ? 'Net tailwind' : dn > up ? 'Net headwind' : 'Mixed') + ' (' + up + ' for, ' + dn + ' against)';
    // 3. Volatility and trade desk
    var VO = X.vol; if (VO) T3.push(tile('Volatility regime', num(VO.now, 1) + '% a year', 'higher than ' + VO.pctile_5y + '% of the last 5 years' + (VO.pctile_5y >= 80 ? ': size down, stops wider' : VO.pctile_5y <= 20 ? ': calm, breakouts more likely to fail' : ''), VO.pctile_5y >= 80 ? 'dn' : ''));
    if (s.trd && s.trd.usual) T3.push(tile('Usual daily move', num(s.trd.usual, 2) + '%', 'last day ' + pc(s.d1, 2) + ' = ' + num(Math.abs(s.d1 || 0) / s.trd.usual, 1) + '× usual'));
    var ek = Object.keys(D.events || {}).map(function (k) { return [k, D.events[k]]; }).filter(function (e) { return e[1] && e[1].x; }).sort(function (a, b) { return b[1].x - a[1].x; })[0];
    var nx = (((WA.events || {}).items) || []).filter(function (e) { return !e.done && e.impact === 'high' && cc.indexOf(e.ccy) >= 0; })[0];
    if (nx || ek) T3.push(tile('Event risk', nx ? esc(nx.event) : 'No high-impact event this week', (nx ? esc(t1(bdMs(nx.day, nx.time), { day: 1 }) || nx.day + ' ' + nx.time + ' BD') + ' · ' : '') + (ek ? esc(ek[0]) + ' days have moved it ' + num(ek[1].x, 2) + '× a normal day (' + ek[1].n + ' cases)' : ''), nx ? 'dn' : ''));
    if (X.setups) { var st = X.setups[0];
      T3.push(tile('Trade desk', st ? (st.side === 'BUY' ? 'Long' : 'Short') + ' setup ' + esc(st.stage || '') : 'No setup now', st ? 'rule check ' + esc(String(st.algo || '–').toLowerCase()) + ' · history check ' + esc(String(st.quant || '–').toLowerCase()) : 'the engine has no trade that meets its rules today', st ? (st.side === 'BUY' ? 'up' : 'dn') : '')); }
    if (T1.length) h += '<section class="card">' + sect('⇄', 'i2', 'Positioning and flows', 'Who holds the market and which way the money is moving. CFTC futures data, weekly.') + '<div class="sxg">' + T1.join('') + '</div>'
      + lockRow(['Positions by trader group (hedgers, funds, dealers) with weekly history', 'Raw CFTC and ETF tables', 'Alerts when positioning hits an extreme']) + '</section>';
    if (T2.length) h += '<section class="card">' + sect('≈', 'i4', 'Macro pressure' + (net ? ' · ' + net : ''), 'Each driver’s move over the last month, read through its past link with ' + esc(s.n) + '. A link under r 0.15 is treated as no push.') + '<div class="sxg">' + T2.join('') + '</div>'
      + lockRow(['Desk data: options, volatility, sessions, premiums and flows', 'Positioning and flows, and the risk and trade desk', 'Every widely used method, the markets that move first and long-term links']) + '</section>';
    if (T3.length) h += '<section class="card">' + sect('◎', 'i1', 'Risk and trade desk', 'How hard it is moving, what could move it next, and whether our engine has a trade.') + '<div class="sxg">' + T3.join('') + '</div>'
      + lockRow(['Entry, stop, targets, size and risk for each setup', 'Full rule, history and model checks behind each setup', 'Setup track record, scorecard and missed plans', 'Intraday charts and levels from the live feed']) + '</section>';
    box.innerHTML = h ? '<div class="dxhd"><h2 style="margin:0">Desk read</h2><span class="muted small">The professional read, summarised. ' + (PLUS ? 'The full detail is further down this page.' : 'Full detail in Premium Plus.') + '</span></div>' + h : '';
  }
  // ---------- Markets (category view) ----------
  function heat(p, rev, label) { if (p == null) return '<span class="muted">–</span>'; var x = Math.max(0, Math.min(100, p)), a = Math.abs(x - 50) / 50, col = rev ? (x >= 50 ? '217,119,46' : '58,156,151') : '227,168,60'; return '<span class="heat" style="background:rgba(' + col + ',' + (0.12 + a * 0.55).toFixed(2) + ')">' + (label != null ? label : Math.round(p)) + '</span>'; }
  // Institution glance: one-line desk read per market (macro push + positioning), from dx.js
  function DXC() { if (RT || window.__MXPUB) return false; if (!window.__MXDX && !DXC.l) { DXC.l = 1; load(BASE + 'dx.js', function () { route(true); }); } return true; }
  function dxCell(s) {
    var X = (window.__MXDX || {})[s.k]; if (!X) return '<td><span class="muted">–</span></td>';
    var push = [], LD = X.link_dollar, LR = X.link_real;
    if (LD && LD.link) push.push(wind(LD.p1m, LD.link.r)[1]); if (LR && LR.link) push.push(wind(LR.c1m, LR.link.r)[1]);
    var up = push.filter(function (x) { return x === 'up'; }).length, dn = push.filter(function (x) { return x === 'dn'; }).length;
    var mac = !push.length ? '' : up > dn ? '<span class="pill up">tailwind</span>' : dn > up ? '<span class="pill dn">headwind</span>' : up + dn ? '<span class="pill">mixed</span>' : '<span class="pill">no clear push</span>';
    var p = X.cot ? X.cot.pctile_5y : null, cw = p == null ? '' : p >= 85 ? 'crowded long' : p <= 15 ? 'crowded short' : p >= 65 ? 'leaning long' : p <= 35 ? 'leaning short' : 'balanced';
    return '<td style="min-width:120px">' + (mac || '<span class="muted">–</span>') + (cw ? '<div class="small muted">' + cw + '</div>' : '') + '</td>';
  }
  function glanceTable(rows) {
    return '<div class="tw"><table class="t"><thead><tr><th>Market</th><th class="n">Last</th><th class="n">Day</th><th>' + W.trend + '</th><th>' + W.stretch + '</th><th>' + W.wild + '</th><th>' + W.crowd + '</th><th>' + W.drivers + '</th><th>Methods</th>' + (DXC() ? '<th>Desk read</th>' : '') + (V() ? '<th>52 weeks</th>' : '') + '</tr></thead><tbody>'
      + rows.map(function (s) { var t = s.tr || {}, c = (s.cons || {})[ST.hz], L = s.lean || {};
        return '<tr class="go" data-go="#m/' + s.k + '"><td><a href="#m/' + s.k + '"><b>' + esc(s.n) + '</b></a><div class="small muted">' + esc(s.cls) + '</div></td><td class="n">' + px(s.last) + '</td><td class="n ' + cls(s.d1) + '"><b>' + pc(s.d1, 2) + '</b></td>'
          + '<td><span class="pill ' + (t.state === 'up' ? 'up' : t.state === 'down' ? 'dn' : '') + '">' + trendWord(t) + '</span><div class="small muted">' + (t.days || '') + ' days</div></td>'
          + '<td>' + (s.st ? heat((s.st.z + 4) / 8 * 100, true, sg(s.st.z, 1)) + '<div class="small muted">' + wStretch(s.st.z).replace(' its usual level', '') + '</div>' : '–') + '</td>'
          + '<td>' + (s.wd ? heat(s.wd.pct) + '<div class="small muted">' + (s.wd.pct > 80 ? 'wild' : s.wd.pct < 20 ? 'calm' : 'normal') + '</div>' : '–') + '</td>'
          + '<td>' + (s.cr ? heat(s.cr.pct, true) + '<div class="small muted">' + wCrowd(s.cr.pct).replace('Speculators ', '') + '</div>' : '<span class="muted">–</span>') + '</td>'
          + '<td>' + (L.n ? '<span class="pill dn">' + L.dn + ' down</span> <span class="pill up">' + L.up + ' up</span>' : '<span class="muted">–</span>') + '</td><td style="min-width:90px">' + bar3(c) + (c ? '<div class="small muted">' + c.pos + ' · ' + c.neu + ' · ' + c.neg + '</div>' : '') + '</td>' + (DXC() ? dxCell(s) : '') + (V() ? '<td>' + spark(s.spark, 90, 26) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function sessionChart(rows) {
    var r = rows.filter(function (s) { return s.trd && s.trd.usual && s.d1 != null; }).map(function (s) { return { s: s, x: Math.abs(s.d1) / s.trd.usual }; }).sort(function (a, b) { return b.x - a.x; });
    return '<section class="card">' + sect('▤', 'i4', 'Last session against a usual day', 'Size of the last daily move divided by the average daily move. Above 1.5× is unusual.')
      + '<div class="vsr" style="border-top:0;font-size:11.5px;color:var(--mute);font-weight:600;letter-spacing:.06em;text-transform:uppercase"><span>Market</span><span>Last day</span><span>Usual</span><span>Size vs usual</span><span></span><span class="hide">Week</span><span class="hide">52 weeks</span></div>'
      + r.map(function (o) { var s = o.s; return '<a class="vsr" href="#m/' + s.k + '"><span><b>' + esc(s.n) + '</b><div class="small muted">' + pxlab(s, ' close') + '</div></span><span class="' + cls(s.d1) + '">' + pc(s.d1, 2) + '</span><span>' + num(s.trd.usual, 2) + '%</span><span class="vb"><i class="' + (o.x >= 1.5 ? 'hot' : '') + '" style="width:' + Math.min(100, o.x / 2.5 * 100) + '%"></i></span><b>' + num(o.x, 1) + '×</b><span class="hide ' + cls(s.trd.w1) + '">' + pc(s.trd.w1, 2) + '</span><span class="hide">' + spark(s.spark, 100, 26, '#6FB3D2') + '</span></a>'; }).join('') + '</section>';
  }
  function markets(cs) {
    var C = cats(), cat = null; C.order.forEach(function (c) { if (slug(c) === cs) cat = c; });
    var rows = cat ? C.g[cat] : (M.markets || []), up = rows.filter(function (s) { return (s.tr || {}).state === 'up'; }).length, dn = rows.filter(function (s) { return (s.tr || {}).state === 'down'; }).length;
    var wild = rows.filter(function (s) { return s.wd && s.wd.pct > 80; }).length, avgd = rows.reduce(function (a, s) { return a + (s.d1 || 0); }, 0) / (rows.length || 1);
    var h = '<div class="cathead"><div><div class="eyebrow">' + (cat ? 'Category' : 'Overview') + '</div><h1>' + esc(cat || 'All markets') + '</h1></div></div><div class="hl">'
      + '<div class="hc h1"><div class="l">Markets</div><div class="b">' + rows.length + '</div><div class="d">click one for its full page</div></div><div class="hc h2"><div class="l">Trend up / down</div><div class="b">' + up + ' / ' + dn + '</div><div class="d">' + (rows.length - up - dn) + ' flat</div></div>'
      + '<div class="hc h3"><div class="l">' + (RT ? 'Jumpy right now' : 'Wild right now') + '</div><div class="b">' + wild + '</div><div class="d">wildness above 80</div></div><div class="hc h4"><div class="l">Average last day</div><div class="b">' + pc(avgd, 2) + '</div><div class="d">across these markets</div></div></div>';
    var TILE = function (s) { var t = s.tr || {};
      return '<a class="mk ' + (t.state === 'up' ? 'up' : t.state === 'down' ? 'dn' : '') + '" href="#m/' + s.k + '"><div class="r1"><b>' + esc(s.n) + '</b><span class="small ' + cls(s.d1) + '">' + pc(s.d1, 2) + '</span></div><div class="r2">' + trendWord(t) + ' ' + (t.days || '') + 'd · ' + (s.st ? wStretch(s.st.z).replace(' its usual level', '').toLowerCase() : '') + (s.wd && s.wd.pct > 80 ? ' · wild' : '') + '</div>' + spark(s.spark, 220, 34) + '</a>'; };
    if (V()) h += (RT && !cat ? C.order.map(function (c) { var g = C.g[c]; if (!g || !g.length) return ''; var u = g.filter(function (x) { return (x.tr || {}).state === 'up'; }).length, d = g.filter(function (x) { return (x.tr || {}).state === 'down'; }).length, av = g.reduce(function (a, x) { return a + (x.d1 || 0); }, 0) / g.length;
        return '<div class="cathd" style="display:flex;align-items:baseline;gap:12px;margin:22px 0 10px"><h2 style="margin:0;font-size:1.15rem">' + esc(c) + '</h2><span class="small muted">' + g.length + ' markets · ' + u + ' up · ' + d + ' down · average ' + pc(av, 2) + '</span></div><div class="grid g4" style="margin-bottom:6px">' + g.map(TILE).join('') + '</div>'; }).join('') + '<div style="height:12px"></div>'
      : '<div class="grid g4" style="margin-bottom:18px">' + rows.map(TILE).join('') + '</div>') + sessionChart(rows);
    h += (RT && !cat ? '' : card(cat ? esc(cat) + ' at a glance' : 'Every market at a glance', 'Click a market for its summary, what moves it and the full depth.', glanceTable(rows))) + returnsTable(rows);
    APP.innerHTML = h; bind();
  }
  function returnsTable(list) {
    var ms = (list || M.markets || []).filter(function (s) { return s.inv && s.inv.years; }); if (!ms.length) return '';
    var yrs = {}; ms.forEach(function (s) { s.inv.years.forEach(function (y) { yrs[y[0]] = 1; }); }); var Y = Object.keys(yrs).sort().slice(-10);
    var cell = function (v) { if (v == null) return '<td class="n muted">–</td>'; if (!V()) return '<td class="n ' + cls(v) + '">' + sg(v, 0) + '</td>'; var a = Math.min(1, Math.abs(v) / 40); return '<td class="n"><span class="heat" style="background:rgba(' + (v >= 0 ? '58,156,151' : '217,119,46') + ',' + (0.1 + a * 0.6).toFixed(2) + ')">' + sg(v, 0) + '</span></td>'; };
    return card('Returns by year', 'Price return each calendar year, %.', '<div class="tw"><table class="t"><thead><tr><th>Market</th>' + Y.map(function (y) { return '<th class="n">' + y + '</th>'; }).join('') + '<th class="n">Up years</th><th class="n">5 yrs, a year</th></tr></thead><tbody>'
      + ms.map(function (s) { var m = {}; s.inv.years.forEach(function (y) { m[y[0]] = y[1]; }); return '<tr class="go" data-go="#m/' + s.k + '"><td><b>' + esc(s.n) + '</b></td>' + Y.map(function (y) { return cell(m[y]); }).join('') + '<td class="n">' + (s.inv.upy != null ? num(s.inv.upy, 0) + '%' : '–') + '</td><td class="n ' + cls(s.inv.c5) + '">' + pc(s.inv.c5) + '</td></tr>'; }).join('') + '</tbody></table></div>');
  }

  // ---------- Today ----------
  function mapChart(all) {
    var pts = all.filter(function (s) { return s.st && s.wd; }); if (!pts.length) return '';
    var Wd = 1100, H = 380, pad = 46, X = function (z) { return pad + (Math.max(-3.5, Math.min(3.5, z)) + 3.5) / 7 * (Wd - pad * 2); }, Y = function (p) { return 16 + (1 - p / 100) * (H - 56); };
    var g = '<rect x="' + pad + '" y="' + Y(100) + '" width="' + (Wd - pad * 2) + '" height="' + (Y(80) - Y(100)) + '" fill="#8A8D93" opacity=".10"/><line x1="' + X(0) + '" x2="' + X(0) + '" y1="' + Y(100) + '" y2="' + Y(0) + '" stroke="var(--line)"/>'
      + '<text x="' + X(-3.4) + '" y="' + (H - 10) + '">far below usual level</text><text x="' + X(3.4) + '" y="' + (H - 10) + '" text-anchor="end">far above usual level</text><text x="' + (pad + 4) + '" y="' + (Y(100) + 14) + '">wild</text><text x="' + (pad + 4) + '" y="' + (Y(4)) + '">calm</text>';
    var placed = [], ord2 = pts.slice().sort(function (a, b) { return (Math.abs(b.st.z) + Math.abs(b.wd.pct - 50) / 25) - (Math.abs(a.st.z) + Math.abs(a.wd.pct - 50) / 25); });
    var lab = {}; ord2.forEach(function (s) { var x = X(s.st.z), y = Y(s.wd.pct), w = s.n.length * 6.2 + 12;
      if (!placed.some(function (q) { return x < q[0] + q[2] && x + w > q[0] && Math.abs(y - q[1]) < 15; }) && !pts.some(function (o) { return o !== s && Math.abs(X(o.st.z) - x - w / 2) < w / 2 && Math.abs(Y(o.wd.pct) - y) < 9 && X(o.st.z) > x + 4; })) { placed.push([x, y, w]); lab[s.k] = 1; } });
    var dots = pts.map(function (s) { var t = (s.tr || {}).state, col = t === 'up' ? 'var(--up)' : t === 'down' ? 'var(--dn)' : 'var(--nil)';
      return '<a href="#m/' + s.k + '"><circle cx="' + X(s.st.z) + '" cy="' + Y(s.wd.pct) + '" r="7" fill="' + col + '" opacity=".85" stroke="var(--panel)" stroke-width="1.5"><title>' + esc(s.n) + ': stretch ' + sg(s.st.z, 1) + ', wildness ' + s.wd.pct + '</title></circle>' + (lab[s.k] ? '<text x="' + (X(s.st.z) + 10) + '" y="' + (Y(s.wd.pct) + 4) + '" style="font-size:11px;fill:var(--soft)">' + esc(s.n) + '</text>' : '') + '</a>'; }).join('');
    return '<svg viewBox="0 0 ' + Wd + ' ' + H + '" width="100%" role="img" aria-label="Market map: stretch against wildness">' + g + dots + '</svg><div class="legend"><span><i style="background:var(--up)"></i>Uptrend</span><span><i style="background:var(--dn)"></i>Downtrend</span><span><i style="background:var(--nil)"></i>Flat</span><span><i style="background:#E3A83C;opacity:.4"></i>Wild zone</span></div>';
  }
  // Today: top unusual moves from the news feed (the "last session against a usual day" table lives in the Brief, not here)
  function topStories() {
    // 12 Dec (Imran): a story is a move bigger than the market's average daily move, not a 15-minute blip. Ranked by move ÷ average day.
    if (!window.__MXN && !topStories.l) { topStories.l = 1; load(BASE + 'news.js', function () { if ((location.hash || '#today') === '#today' && !RT) today(); }); }
    var CC = { Metals: 'metals', 'Energy & grains': 'energy', Currencies: 'fx', Indices: 'indices', Crypto: 'crypto', 'Rates & fear': 'rates' };
    var AL = { 'Japan 225': 'NIKKEI', 'Germany 40': 'DAX', 'UK 100': 'FTSE', 'US oil': 'USOIL_fut', 'Dow': 'DJI' }, NB = {};
    ((window.__MXN || {}).events || []).forEach(function (e) { var k = AL[e.asset] || ((M.markets || []).filter(function (m) { return m.n === e.asset; })[0] || {}).k; if (k && !NB[k] && e.causes && e.causes[0]) NB[k] = e.causes[0].text; });
    var L = (M.markets || []).filter(function (m) { return m.d1 != null && m.trd && m.trd.usual > 0 && !/^ETF_|GOLD_ETF/.test(m.k) && Math.abs(m.d1) > m.trd.usual; })
      .map(function (m) { return { m: m, x: Math.abs(m.d1) / m.trd.usual }; }).sort(function (a, b) { return b.x - a.x; });
    var top = L.slice(0, 6), mx = Math.max.apply(null, top.map(function (o) { return o.x; }).concat([2]));
    var body = top.length ? '<div class="ngrid">' + top.map(function (o) { var m = o.m, c = CC[m.cls] || 'all';
      return '<a class="story ' + (m.d1 >= 0 ? 'up' : 'dn') + '" href="#m/' + m.k + '"><div class="stt">' + ntag(c) + '<span class="muted small">' + (m.live ? pxlab(m) : 'close ' + day(m.asof)) + '</span></div><div class="sth">' + esc(m.n) + ' ' + (m.d1 >= 0 ? 'rises ' : 'falls ') + num(Math.abs(m.d1), 2) + '% on the day</div>'
        + '<div class="szm"><span>' + num(o.x, 1) + '× its average day (' + num(m.trd.usual, 2) + '%)</span><span class="szb"><i style="width:' + Math.min(100, o.x / mx * 100) + '%"></i></span></div>' + (NB[m.k] ? '<div class="small muted" style="margin-top:6px">' + esc(NB[m.k]) + '</div>' : '') + '</a>'; }).join('') + '</div>'
      : '<p class="muted" style="margin:0">No market moved more than its average day on the last session.</p>';
    return '<section class="card">' + sect('★', 'i4', 'Top stories', 'Markets that moved more than their average daily move on the last session, biggest first. ' + L.length + ' of ' + (M.markets || []).filter(function (m) { return !/^ETF_|GOLD_ETF/.test(m.k); }).length + ' markets did.') + body + '<p style="margin:12px 0 0"><a class="lnk" href="#news">All news →</a></p></section>';
  }

  function changesList(items) {
    // 12 Dec (Imran): was one very long list. Now: real flips only (no "no reading to no reading"), invest and trade merged when they flip the same way,
    // markets as cards in two columns, the first 12 shown and the rest folded away. Stocks are counted, not listed.
    var W = { '-1': 'negative', '0': 'neutral', '1': 'positive' }, G = {}, ord = [], skipped = 0, stk = {};
    if (RT) items = items.filter(function (c) { return c.v === (ST.hz === 't' ? 't' : 'i'); });
    items.forEach(function (c) {
      if (c.fr == null || c.to == null || c.fr === c.to) { skipped++; return; }
      if (!MK[c.k]) { stk[c.k] = 1; return; }
      if (!G[c.k]) { G[c.k] = { n: c.n, k: c.k, r: {} }; ord.push(c.k); }
      var key = c.m + '|' + c.fr + '|' + c.to; (G[c.k].r[key] = G[c.k].r[key] || { m: c.m, fr: c.fr, to: c.to, v: [] }).v.push(c.v);
    });
    var nst = Object.keys(stk).length;
    var card1 = function (k) {
      var g = G[k], rows = Object.keys(g.r).map(function (x) { var c = g.r[x]; var f = W[String(c.fr)] || 'no reading', t = W[String(c.to)] || 'no reading', up = c.to > c.fr || (W[String(c.fr)] == null && c.to === 1);
        return '<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px dashed var(--line);font-size:13px"><span>' + esc(c.m) + (RT ? '' : ' <span class="muted small">' + (c.v.length > 1 ? 'both horizons' : c.v[0] === 't' ? 'trade' : 'invest') + '</span>') + '</span><span style="white-space:nowrap">' + f + ' → <b class="' + (up ? 'up' : 'dn') + '">' + t + '</b></span></div>'; }).join('');
      return '<div style="border:1px solid var(--line);border-radius:12px;padding:10px 13px;min-width:0"><a href="#m/' + g.k + '"><b>' + esc(g.n) + '</b></a>' + rows + '</div>';
    };
    var grid = function (ks) { return '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:10px">' + ks.map(card1).join('') + '</div>'; };
    var head = '<p class="small muted" style="margin:0 0 12px">Readings that flipped since ' + day(M.changes && M.changes.since) + ': <b>' + ord.length + '</b> markets' + (nst ? ' and <b>' + nst + '</b> stocks' : '') + (RT ? ' (for ' + HZ().toLowerCase() + ')' : '') + '. Same wording as the market pages: negative · neutral · positive.</p>';
    if (!ord.length) return head + '<p class="muted" style="margin:0">No market reading flipped.</p>';
    var first = ord.slice(0, 12), rest = ord.slice(12);
    return head + grid(first) + (rest.length ? '<details style="margin-top:10px"><summary class="lnk" style="cursor:pointer">Show the other ' + rest.length + ' markets</summary><div style="margin-top:10px">' + grid(rest) + '</div></details>' : '')
      + (nst ? '<p class="small muted" style="margin:12px 0 0">' + nst + ' US stocks also changed their profile reading. Open any stock to see it.</p>' : '');
  }
  function glance() {
    var all = M.markets || [], rows = all.slice();
    var so = ST.tsort; if (so === 'st') rows.sort(function (a, b) { return Math.abs((b.st || {}).z || 0) - Math.abs((a.st || {}).z || 0); }); else if (so === 'wd') rows.sort(function (a, b) { return ((b.wd || {}).pct || 0) - ((a.wd || {}).pct || 0); }); else if (so === 'd1') rows.sort(function (a, b) { return Math.abs(b.d1 || 0) - Math.abs(a.d1 || 0); });
    var tb = '<div class="tools"><label class="small muted">Sort <select class="inp" id="tsort"><option value="cls">By market type</option><option value="d1">Biggest move today</option><option value="st">Most stretched</option><option value="wd">Wildest</option></select></label><span class="small muted">Darker cells = more extreme.</span></div>' + glanceTable(rows);
    APP.innerHTML = '<div class="cathead"><div><div class="eyebrow">Headlines</div><h1>Market at a glance</h1></div></div>' + card('Every market at a glance', 'Methods: positive · neutral · negative (' + HZ() + ').', tb);
    var so2 = document.getElementById('tsort'); so2.value = ST.tsort; so2.onchange = function () { ST.tsort = so2.value; glance(); }; bind();
  }
  // ---------- 12 Dec: Today in Headlines (Institution front page) as a morning desk sheet: cross-asset board, the four
  // standout readings, top stories, leaders and laggards, the backdrop, what flipped and what is coming. Numbers first.
  var TODCSS = '.xab{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:0 0 16px}@media(max-width:980px){.xab{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.xa{display:block;text-decoration:none;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:11px 13px 9px;min-width:0}.xa:hover{border-color:var(--brand2)}'
    + '.xa .n{font-size:12px;color:var(--mute);font-weight:600;display:flex;justify-content:space-between;gap:6px}.xa .p{font-family:MerHead,sans-serif;font-size:19px;font-weight:700;letter-spacing:-.01em;font-variant-numeric:tabular-nums;margin:2px 0 0}'
    + '.xa .c{font-size:12.5px;font-weight:700;font-variant-numeric:tabular-nums}.xa svg{display:block;width:100%;height:30px;margin-top:4px}'
    + '.tdh{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;margin:0 0 14px}.tdh h1{margin:2px 0 0}.tdh .bk{display:flex;gap:8px;flex-wrap:wrap}'
    + '.tdh .chipx{font-size:12px;font-weight:700;padding:5px 10px;border-radius:999px;border:1px solid var(--line);background:var(--panel)}'
    + '.ll{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media(max-width:820px){.ll{grid-template-columns:1fr}}.llr{display:grid;grid-template-columns:minmax(0,1fr) 90px 62px;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line);font-size:13.5px}'
    + '.llr a{color:inherit;text-decoration:none;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.llr .bb{height:7px;border-radius:4px;background:var(--line);overflow:hidden}.llr .bb i{display:block;height:100%;border-radius:4px}.llr b{text-align:right;font-variant-numeric:tabular-nums}';
  var XAK = ['SPX', 'NAS100', 'DXY', 'US10Y', 'VIX', 'XAUUSD_fut', 'BRENT_fut', 'EURUSD', 'USDJPY', 'BTCUSD'];
  function xaBoard() {
    return '<div class="xab">' + XAK.map(function (k) { var s = MK[k]; if (!s) return ''; var t = s.tr || {};
      return '<a class="xa" href="#m/' + k + '"><div class="n"><span>' + esc(s.n) + '</span><span class="' + (t.state === 'up' ? 'up' : t.state === 'down' ? 'dn' : 'muted') + '">' + (t.state === 'up' ? '▲' : t.state === 'down' ? '▼' : '◆') + '</span></div><div class="p">' + px(s.last) + '</div><div class="c ' + cls(s.d1) + '">' + pc(s.d1, 2) + (s.trd && s.trd.w1 != null ? ' <span class="muted" style="font-weight:500">· 1w ' + pc(s.trd.w1, 1) + '</span>' : '') + '</div>' + spark((s.spark || []).slice(-60), 160, 30) + '</a>'; }).join('') + '</div>';
  }
  function leadLag(all) {
    var L = all.filter(function (x) { return x.d1 != null && !/^ETF_|GOLD_ETF/.test(x.k); }), up = L.slice().sort(function (a, b) { return b.d1 - a.d1; }).slice(0, 6), dn = L.slice().sort(function (a, b) { return a.d1 - b.d1; }).slice(0, 6);
    var mx = Math.max.apply(null, L.map(function (x) { return Math.abs(x.d1); }).concat([0.01]));
    var row = function (x) { var u = (x.trd || {}).usual, z = u ? Math.abs(x.d1) / u : null; return '<div class="llr"><a href="#m/' + x.k + '">' + esc(x.n) + (z != null && z >= 1.5 ? ' <span class="chip ' + (x.d1 > 0 ? 'up' : 'dn') + '" style="font-size:10.5px">' + num(z, 1) + '× usual</span>' : '') + '</a><span class="bb"><i style="width:' + (Math.abs(x.d1) / mx * 100).toFixed(0) + '%;background:' + (x.d1 >= 0 ? 'var(--up)' : 'var(--dn)') + '"></i></span><b class="' + cls(x.d1) + '">' + pc(x.d1, 2) + '</b></div>'; };
    return '<section class="card">' + sect('⇅', 'i2', 'Leaders and laggards', 'Last session across ' + L.length + ' markets. The tag shows a move of 1.5 times its usual daily size or more.') + '<div class="ll"><div><div class="eyebrow" style="margin:0 0 4px">Up most</div>' + up.map(row).join('') + '</div><div><div class="eyebrow" style="margin:0 0 4px">Down most</div>' + dn.map(row).join('') + '</div></div></section>';
  }
  function todayInst() {
    var rg = M.rg || {}, fc = rg.fc || {}, ch = M.changes || {}, all = M.markets || [];
    var pick = function (f) { return all.filter(function (x) { return f(x) != null; }).sort(function (a, b) { return f(b) - f(a); })[0]; };
    var mv = pick(function (x) { return x.d1 == null ? null : Math.abs(x.d1); }), sx = pick(function (x) { return x.st ? Math.abs(x.st.z) : null; }), wx = pick(function (x) { return x.wd ? x.wd.pct : null; }), cx = pick(function (x) { return x.cr ? Math.abs(x.cr.pct - 50) : null; });
    var asof = (all[0] || {}).asof, built = M.data_built;
    var h = '<style>' + TODCSS + '</style><div class="tdh"><div><div class="eyebrow">Headlines · ' + esc(planName(PLUS ? 'plus' : 'pro')) + '</div><h1>Today in markets</h1><div class="small muted">Closes to ' + day(asof) + (window.__MXL && window.__MXL.t ? ' · live prices ' + (t1(utcMs(window.__MXL.t)) || '') : '') + ' · built ' + (t1(utcMs(built), { day: 1 }) || esc(built || '')) + '</div></div>'
      + '<div class="bk"><span class="chipx">Backdrop: <b class="' + (/stress/i.test(rg.label || '') ? 'dn' : 'up') + '">' + esc(rg.label || '–') + '</b></span><span class="chipx">VIX ' + num(rg.vix, 1) + ' at close' + ' · ' + ord(rg.pct || 0) + ' pct</span><span class="chipx">Conditions: ' + esc(fc.label || '–') + '</span></div></div>';
    h += xaBoard();
    if (mv && sx && wx && cx) h += '<div class="hl">'
      + '<a class="hc h1" href="#m/' + mv.k + '"><div class="l">Biggest move</div><div class="b">' + esc(mv.n) + ' ' + pc(mv.d1, 2) + '</div><div class="d">' + (mv.live ? 'today so far, ' + pxlab(mv) : 'on the last close, ' + day(mv.asof)) + '</div></a>'
      + '<a class="hc h2" href="#m/' + sx.k + '"><div class="l">Most stretched</div><div class="b">' + esc(sx.n) + ' ' + sg(sx.st.z, 1) + 'σ</div><div class="d">' + wStretch(sx.st.z) + ' · ' + pc(sx.st.vs200, 1) + ' vs 200-day</div></a>'
      + '<a class="hc h3" href="#m/' + wx.k + '"><div class="l">Wildest</div><div class="b">' + esc(wx.n) + ' ' + wx.wd.pct + '/100</div><div class="d">' + wWild(wx.wd.pct) + ' · vol ' + num(wx.wd.vol, 1) + '%</div></a>'
      + '<a class="hc h4" href="#m/' + cx.k + '"><div class="l">Most crowded</div><div class="b">' + esc(cx.n) + ' ' + cx.cr.pct + '/100</div><div class="d">' + wCrowd(cx.cr.pct) + ' · CFTC ' + day(cx.cr.asof) + '</div></a></div>';
    h += leadLag(all);
    h += '<div class="grid g4" style="margin-bottom:18px">'
      + '<div class="pt p2"><div class="l">Market backdrop</div><div class="b">' + esc(rg.label || '–') + '</div><div class="d">VIX ' + num(rg.vix, 1) + ' at close' + ' · ' + ord(rg.pct || 0) + ' percentile of 10 years</div></div>'
      + '<div class="pt p4"><div class="l">Financial conditions</div><div class="b">' + esc(fc.label || '–') + '</div><div class="d">Chicago Fed index ' + sg((fc.nfci || {}).v, 2) + ' · credit ' + esc(fc.credit || '–') + (fc.tp ? ' · term premium ' + num(fc.tp.v, 2) : '') + '</div></div>'
      + '<div class="pt p3"><div class="l">Coverage</div><div class="b">' + all.length + ' markets</div><div class="d">plus ' + (M.n_stocks || 0) + ' US stocks in depth and 13,000+ world stocks</div></div>'
      + '<div class="pt p1"><div class="l">Locked daily record</div><div class="b">' + ((M.record || {}).days || 0) + ' day' + (((M.record || {}).days || 0) === 1 ? '' : 's') + '</div><div class="d">since ' + day((M.record || {}).first) + (M.record && M.record.chain_ok ? ' · chain verified' : '') + '</div></div></div>';
    if (V()) h += '<section class="card">' + sect('◉', 'i2', 'Market map', 'Every market by how stretched it is (left to right) and how wild (bottom to top). Colour = trend. Hover a dot for its name; click to open it.') + mapChart(all) + '</section>';
    h += card('What changed since the last data day', '', (ch.items && ch.items.length ? changesList(ch.items) : '<p class="muted" style="margin:0">Nothing to compare yet: the daily record started on ' + day((M.record || {}).first) + '. From the next data day this lists every reading that flipped.</p>'));
    h += eventsCard(8) + topStories();
    APP.innerHTML = h; bind();
  }
  // ---------- 12 Dec: Setups (Retail). The engines' trade plans, checked every hour. Pro: what is open, which way, status and track record.
  // Premium Plus: entry, stop, targets, size and money at risk, drawn on a price ladder. Data: <base>setups.js (window.__MXSET).
  var SETN = { gold: ['Gold', 'XAU/USD'], nasdaq: ['Nasdaq 100', 'US Tech 100'], eur: ['Currencies', 'EUR/USD · USD/JPY · GBP/USD'], btc: ['Bitcoin', 'BTC/USD'], stocks: ['US stocks', 'Stock CFDs'] };
  var SETCSS = '.stm{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:16px}@media(max-width:860px){.stm{grid-template-columns:1fr}}.sst{display:inline-block;font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:var(--panel2);border:1px solid var(--line)}.sst.on{background:rgba(46,156,143,.15);color:var(--up);border-color:transparent}.sst.wt{background:rgba(227,168,60,.16);color:#B9861F;border-color:transparent}'
    + '.sside{font-weight:800;font-size:12px;padding:3px 8px;border-radius:6px;color:#fff}.sside.b{background:#2E9C8F}.sside.s{background:#D9772E}.srec{font-size:13px;line-height:1.5}.srec div{padding:5px 0;border-bottom:1px solid var(--line)}'
    + '.lad{position:relative;height:62px;margin:14px 6px 6px}.lad .ln{position:absolute;left:0;right:0;top:22px;height:4px;border-radius:2px;background:linear-gradient(90deg,rgba(217,119,46,.5),rgba(46,156,143,.5))}.lad .lmk{position:absolute;top:0;transform:translateX(-50%);text-align:center;font-size:10.5px;white-space:nowrap;font-variant-numeric:tabular-nums}.lad .lmk i{display:block;width:2px;height:16px;margin:2px auto 0;background:currentColor}.lad .lmk.px{top:24px}.lad .lmk.px i{height:12px;margin:0 auto 2px}'
    + '.skv{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-top:8px}.skv div{background:var(--panel2);border-radius:9px;padding:8px 10px}.skv span{display:block;font-size:11.5px;color:var(--mute)}.skv b{font-variant-numeric:tabular-nums}';
  SETCSS += '.sc2{padding:0;overflow:hidden}.sc2h{padding:16px 18px 0}.sc2t{display:flex;gap:12px;align-items:center}.sico{width:38px;height:38px;border-radius:10px;background:var(--brand2);color:#121213;display:grid;place-items:center;font-weight:800;font-size:13px}.sc2g{display:grid;grid-template-columns:minmax(260px,.9fr) minmax(0,2fr);gap:20px;padding:12px 18px 16px;align-items:center}.sc2g.nochart{grid-template-columns:1fr}@media(max-width:900px){.sc2g{grid-template-columns:1fr}}'
    + '.sbig{font-family:MerHead,sans-serif;font-size:46px;font-weight:700;line-height:1.05;letter-spacing:-.02em;font-variant-numeric:tabular-nums}.schs{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 12px}.sch{font-weight:700;font-size:14px;padding:6px 12px;border-radius:999px;background:var(--panel2);border:1px solid var(--line)}.sch.up{color:var(--up)}.sch.dn{color:var(--dn)}.sch small{font-size:10.5px;letter-spacing:.08em;opacity:.8;margin-left:3px}'
    + '.srg{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;font-size:13px;color:var(--soft);font-variant-numeric:tabular-nums}.srb{position:relative;height:6px;border-radius:4px;background:linear-gradient(90deg,#D9772E,#3A9C97)}.srb i{position:absolute;top:50%;width:14px;height:14px;border-radius:50%;background:var(--panel);border:3px solid var(--ink);transform:translate(-50%,-50%)}.stx{margin:14px 0 0;font-size:14.5px;line-height:1.5;color:var(--soft)}.stx b{color:var(--ink)}'
    + '.schart svg{width:100%;height:auto;display:block}.sstrip{display:grid;grid-template-columns:1fr 1fr 2fr auto;gap:0;border-top:1px solid var(--line);background:var(--panel2)}.sstrip>div{padding:14px 18px;border-left:1px solid var(--line)}.sstrip>div:first-child{border-left:0}.sstrip span{display:block;font-size:12px;color:var(--mute);margin-bottom:3px}.sstrip b{display:block;font-size:14px;font-weight:600}.sstrip .pill2{display:flex;align-items:center}@media(max-width:800px){.sstrip{grid-template-columns:1fr 1fr}.sstrip .rec{grid-column:1/-1;border-left:0;border-top:1px solid var(--line)}}';
  function candleSvg(cd, co, lines, pub, dp) {
    var W = 860, H = 290, pl = 6, pr = pub ? 6 : 64, pt = 8, pb = 22, n = cd.length, w = (W - pl - pr) / n, lo = Infinity, hi = -Infinity;
    cd.forEach(function (x) { if (x[3] < lo) lo = x[3]; if (x[2] > hi) hi = x[2]; });
    (lines || []).forEach(function (l) { if (l[1] < lo) lo = l[1]; if (l[1] > hi) hi = l[1]; });
    var sp = (hi - lo) || 1; lo -= sp * .04; hi += sp * .04; sp = hi - lo;
    var Y = function (v) { return pt + (hi - v) / sp * (H - pt - pb); }, X = function (i) { return pl + (i + .5) * w; }, g = '';
    if (!pub) for (var t = 0; t <= 4; t++) { var v = lo + sp * t / 4, y = Y(v); g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" stroke="var(--line)" stroke-width="1"/><text x="' + (W - pr + 6) + '" y="' + (y + 4) + '" font-size="11" fill="var(--mute)">' + num(v, dp) + '</text>'; }
    else for (var t2 = 1; t2 < 4; t2++) { var y2 = pt + (H - pt - pb) * t2 / 4; g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y2 + '" y2="' + y2 + '" stroke="var(--line)"/>'; }
    var idx = {}; cd.forEach(function (x, i) { idx[x[0]] = i; });
    var lastDay = '', lab = '';
    cd.forEach(function (x, i) { var d = String(x[0]).slice(0, 5); if (!pub && d && d !== lastDay) { lastDay = d; if (i > 2 && i < n - 6) lab += '<text x="' + X(i) + '" y="' + (H - 6) + '" font-size="11" fill="var(--mute)" text-anchor="middle">' + d.replace(/^(\d\d)-(\d\d)$/, '$1/$2') + '</text>'; } });
    var cs = cd.map(function (x, i) { var up = x[4] >= x[1], col = up ? '#2E9C8F' : '#D9772E', top = Y(Math.max(x[1], x[4])), bot = Y(Math.min(x[1], x[4])); return '<line x1="' + X(i) + '" x2="' + X(i) + '" y1="' + Y(x[2]) + '" y2="' + Y(x[3]) + '" stroke="' + col + '" stroke-width="1"/><rect x="' + (X(i) - w * .34) + '" y="' + top + '" width="' + (w * .68) + '" height="' + Math.max(1, bot - top) + '" fill="' + col + '"/>'; }).join('');
    var marks = ((co || {}).marks || []).filter(function (m) { return m.lv != null && (pub || true); }).slice(0, 2).map(function (m) {
      var i0 = idx[m.p], i1 = idx[m.b], lv = m.lv; if (pub) return ''; if (i0 == null) i0 = 0; if (i1 == null) i1 = n - 1; var y = Y(lv);
      return '<line x1="' + X(i0) + '" x2="' + X(i1) + '" y1="' + y + '" y2="' + y + '" stroke="var(--brand2)" stroke-width="1.2" stroke-dasharray="4 3"/><text x="' + ((X(i0) + X(i1)) / 2) + '" y="' + (y - 4) + '" font-size="10.5" fill="var(--brand2)" text-anchor="middle">CHoCH</text>'; }).join('');
    var ls = (lines || []).map(function (l) { var y = Y(l[1]); return '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" stroke="' + l[2] + '" stroke-width="1.2" stroke-dasharray="6 4"/><text x="' + (W - pr + 6) + '" y="' + (y + 4) + '" font-size="11" font-weight="700" fill="' + l[2] + '">' + l[0] + '</text>'; }).join('');
    return '<svg' + (pub ? ' class="sample"' : '') + ' viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (pub ? 'Sample price chart' : 'Price chart') + '">' + g + lab + cs + marks + ls + '</svg>';
  }
  var ENGW = /CORE|Module|Hybrid|S&S|engine [A-Z]\b/;
  function setLabel(x) { var m = /([A-Z][A-Z.]{0,5})\s+(BUY|SELL)\b/.exec(x.label || ''), nm = (SETN[x.market] || [x.market])[0]; return m && x.market === 'stocks' ? m[1] + ' · ' + (m[2] === 'SELL' ? 'short' : 'long') : nm + ' · ' + (/SELL/i.test(x.side || '') ? 'short' : 'long'); }
  function ladder(x) {
    var pts = [['Stop', x.sl, 'var(--dn)'], ['Entry', x.entry, 'var(--ink)'], ['Target 1', x.tp1, 'var(--up)'], ['Target 2', x.tp2, 'var(--up)']].filter(function (p) { return p[1] != null; });
    if (pts.length < 2) return '';
    var vals = pts.map(function (p) { return p[1]; }).concat(x.price != null ? [x.price] : []), lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), sp = (hi - lo) || 1, pos = function (v) { return (4 + (v - lo) / sp * 92).toFixed(1); };
    return '<div class="lad" aria-hidden="true"><div class="ln"></div>' + pts.map(function (p) { return '<div class="lmk" style="left:' + pos(p[1]) + '%;color:' + p[2] + '">' + p[0] + '<i></i></div>'; }).join('') + (x.price != null ? '<div class="lmk px" style="left:' + pos(x.price) + '%;color:var(--brand2)"><i></i>now ' + num(x.price, x.dp || 2) + '</div>' : '') + '</div>';
  }
  function setupRow(x) {
    var side = /SELL/i.test(x.side || x.label || '') ? 's' : 'b', d = x.dp == null ? 2 : x.dp;
    var h = '<div style="border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin:10px 0"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="sside ' + side + '">' + (side === 's' ? 'SELL' : 'BUY') + '</span><b>' + (window.__MXPUB ? '<span class="lk">••••••</span>' : esc(setLabel(x))) + '</b><span class="sst ' + (x.status === 'open' ? 'on' : 'wt') + '">' + esc(x.status_text || x.status || '') + '</span>' + (x.result && !window.__MXPUB ? '<span class="small"><b class="' + (/−|-/.test(x.result) ? 'dn' : 'up') + '">' + esc(x.result) + '</b> so far</span>' : '') + '</div>';
    if (window.__MXPUB) { var LK = function (l) { return '<div><span>' + l + '</span><b><span class="lk">••••</span></b></div>'; }; return h + '<div class="skv">' + LK('Entry') + LK('Stop') + LK('Target 1') + LK('Lots') + LK('Risk') + '</div></div>'; }
    if (PLUS) h += ladder(x) + '<div class="skv"><div><span>Entry</span><b>' + num(x.entry, d) + '</b></div><div><span>Stop</span><b class="dn">' + num(x.sl, d) + '</b></div><div><span>Target 1</span><b class="up">' + (x.tp1 != null ? num(x.tp1, d) : '–') + '</b></div><div><span>Target 2</span><b class="up">' + (x.tp2 != null ? num(x.tp2, d) : '–') + '</b></div><div><span>Size</span><b>' + esc(x.lots || '–') + ' lots</b></div><div><span>Money at risk</span><b>$' + num(x.risk_usd, 0) + ' (' + num(x.risk_pct, 1) + '%)</b></div></div>'
      + (x.tp_note ? '<p class="small muted" style="margin:8px 0 0">' + esc(x.tp_note) + (x.base ? ' · sized for a $' + num(x.base, 0) + ' account' : '') + '</p>' : '') + (x.note && !ENGW.test(x.note) ? '<p class="small" style="margin:6px 0 0">' + esc(x.note) + '</p>' : '');
    else h += lockRow(['Entry, stop and targets for this setup, drawn on a price ladder', 'Position size and the money at risk', 'The note behind the setup']);
    return h + '</div>';
  }
  function setupsPage(only) {
    var S = window.__MXSET;
    if (!S) { APP.innerHTML = '<p class="muted">Loading setups…</p>'; if (!setupsPage.l) { setupsPage.l = 1; load(BASE + 'setups.js', function () { setupsPage.l = 0; if ((location.hash || '').indexOf('#setups') === 0) setupsPage(only); }); setTimeout(function () { if (!window.__MXSET && (location.hash || '').indexOf('#setups') === 0) APP.innerHTML = card('Setups', '', '<p class="muted">Setups are not available on this copy yet.</p>'); }, 4000); } return; }
    var mk = (S.markets || []).filter(function (m) { return !only || m.market === only; }), sets = S.setups || [];
    var open = sets.filter(function (x) { return x.status === 'open'; }).length, wait = sets.length - open;
    var h = '<style>' + SETCSS + '</style><div class="cathead"><div><div class="eyebrow">Setups</div><h1>Trade setups</h1><div class="small muted">Plans from our engines, checked every hour' + (function () { var d = new Date(), w = d.getUTCDay(), h = d.getUTCHours(); return (w === 6 || (w === 0 && h < 22) || (w === 5 && h >= 22)) ? ' while markets are open. Markets are closed for the weekend; checks resume Sunday 22:00 UTC' : ''; })() + '. A setup is a plan with a stop, not advice: size it with Position size. Updated ' + esc(String(S.updated || S.built || '').replace(/^Updated\s*/, '')) + '.</div></div></div>';
    h += '<div class="grid g4" style="margin-bottom:16px"><div class="tile"><div class="l">Open now</div><div class="b">' + open + '</div><div class="d">filled and running</div></div><div class="tile"><div class="l">Waiting</div><div class="b">' + wait + '</div><div class="d">entry not reached yet</div></div><div class="tile"><div class="l">Markets checked</div><div class="b">' + (S.markets || []).length + '</div><div class="d">gold, Nasdaq, currencies, bitcoin, stocks</div></div><div class="tile"><div class="l">' + (window.__MXPUB ? 'You are viewing' : 'Your plan') + '</div><div class="b" style="font-size:17px">' + (window.__MXPUB ? 'Preview' : (PLUS ? 'Premium Plus' : 'Pro')) + '</div><div class="d">' + (PLUS ? 'levels and size shown' : 'levels and size in Premium Plus') + '</div></div></div>';
    h += mk.map(function (m) {
      var nm = SETN[m.market] || [m.market, ''], mine = sets.filter(function (x) { return x.market === m.market; }), st = mine.some(function (x) { return x.status === 'open'; }) ? ['Open', 'on'] : mine.length ? ['Waiting', 'wt'] : ['No setup', ''];
      var rec = String(m.record || '').split('\n').filter(Boolean), ch = (S.charts || []).filter(function (c) { return c.market === m.market; })[0], cd = ch && ch.candles || [], pub = !!(ch && ch.shape), dpp = m.dp != null ? m.dp : (ch && ch.dp != null ? ch.dp : 2);
      var last = cd.length ? cd[cd.length - 1][4] : null, price = m.price != null ? m.price : last, d24 = null, d5 = null, lo24 = null, hi24 = null;
      if (cd.length > 24 && !pub) { var c24 = cd[cd.length - 25][4]; d24 = (last / c24 - 1) * 100; var c5 = cd[Math.max(0, cd.length - 121)][4]; d5 = (last / c5 - 1) * 100; var w = cd.slice(-24); lo24 = Math.min.apply(null, w.map(function (x) { return x[3]; })); hi24 = Math.max.apply(null, w.map(function (x) { return x[2]; })); }
      var chip = function (v, l) { return v == null ? '' : '<span class="sch ' + (v >= 0 ? 'up' : 'dn') + '">' + (v >= 0 ? '▲ ' : '▼ ') + num(Math.abs(v), 2) + '% <small>' + l + '</small></span>'; };
      var rng = lo24 != null && price != null ? '<div class="srg"><span>' + num(lo24, dpp) + '</span><span class="srb"><i style="left:' + Math.max(0, Math.min(100, (price - lo24) / ((hi24 - lo24) || 1) * 100)).toFixed(1) + '%"></i></span><span>' + num(hi24, dpp) + '</span></div><div class="small muted" style="text-align:center;letter-spacing:.12em;font-size:10.5px">24H RANGE</div>' : '';
      var mylines = window.__MXPUB && !pub ? (ch && ch.lines || []) : PLUS && !pub ? mine.filter(function (x) { return x.status; }).reduce(function (a, x) { return a.concat([['Entry', x.entry, 'var(--ink)'], ['Stop', x.sl, 'var(--dn)'], ['Target', x.tp1, 'var(--up)']]); }, []).filter(function (l) { return l[1] != null; }) : [];
      var bigp = pub ? '<div class="sbig lk">••••••</div>' : price != null ? '<div class="sbig">' + num(price, dpp) + '</div>' : '';
      var left = '<div class="spx">' + bigp + (pub ? '' : '<div class="schs">' + chip(d24, '24H') + chip(d5, '5D') + '</div>' + rng) + '</div>';
      var mid = '<p class="stx"><b>' + esc(m.headline || '') + '.</b> ' + esc(m.detail || '') + '</p>';
      var chart = cd.length > 8 ? '<div class="schart">' + candleSvg(cd, ch.choch, mylines, pub, dpp) + '<div class="small muted" style="margin-top:2px">1-hour candles' + ((PLUS || window.__MXPUB) && mylines.length ? ' · lines show this setup’s entry, stop and target' : '') + (window.__MXPUB ? '.' : '. Dashed line = a change of character: the price broke its last swing the other way.') + '</div></div>' : '';
      var strip = '<div class="sstrip"><div><span>Last check</span><b>' + esc(m.last_check || '–') + '</b></div><div><span>Next check</span><b>' + esc(m.next_check || '–') + '</b></div><div class="rec"><span>Track record</span>' + (rec.length ? rec.map(function (r, i) { r = r.replace(/^★+\s*/, ''); var q = /^([^:]{1,40}):\s*(.*)$/.exec(r); if (q && ENGW.test(q[1])) r = (rec.length > 1 ? (i === 0 ? 'Main system: ' : 'Second system: ') : '') + q[2]; return '<b>' + esc(r) + '</b>'; }).join('') : '<b>No closed trades yet</b>') + '</div><div class="pill2"><span class="sst ' + st[1] + '">' + st[0] + '</span></div></div>';
      return '<section class="card sc2"><div class="sc2h"><div class="sc2t"><span class="sico">' + esc(nm[0].slice(0, 2)) + '</span><div><b>' + esc(nm[0]) + '</b><div class="small muted">' + esc(nm[1]) + '</div></div></div></div>'
        + '<div class="sc2g' + (chart ? '' : ' nochart') + '"><div>' + left + mid + '</div>' + chart + '</div>' + strip + (mine.length ? '<div style="padding:0 18px 14px">' + mine.map(setupRow).join('') + '</div>' : '') + '</section>';
    }).join('') || card('Setups', '', '<p class="muted">No markets in this list.</p>');
    h += '<p class="foot">Results are in R: 1R is the amount risked on the trade. Past results do not promise future ones.</p>';
    APP.innerHTML = window.__MXPUB ? '<div class="nolock">' + h + '</div>' : h; bind();
  }
  function today() {
    if (RT) return todayRT();
    return todayInst();
    var rg = M.rg || {}, fc = rg.fc || {}, ch = M.changes || {}, all = M.markets || [], rows = all.slice();
    var so = ST.tsort; if (so === 'st') rows.sort(function (a, b) { return Math.abs((b.st || {}).z || 0) - Math.abs((a.st || {}).z || 0); }); else if (so === 'wd') rows.sort(function (a, b) { return ((b.wd || {}).pct || 0) - ((a.wd || {}).pct || 0); }); else if (so === 'd1') rows.sort(function (a, b) { return Math.abs(b.d1 || 0) - Math.abs(a.d1 || 0); });
    var pick = function (f) { return all.filter(function (x) { return f(x) != null; }).sort(function (a, b) { return f(b) - f(a); })[0]; };
    var mv = pick(function (x) { return x.d1 == null ? null : Math.abs(x.d1); }), sx = pick(function (x) { return x.st ? Math.abs(x.st.z) : null; }), wx = pick(function (x) { return x.wd ? x.wd.pct : null; }), cx = pick(function (x) { return x.cr ? Math.abs(x.cr.pct - 50) : null; });
    var h = RT ? '<div class="start"><b>Start here.</b> 1) Find the market you care about below. 2) Open it for the summary in plain words. 3) Check the next event before you trade, and use Position size to set your risk.</div>' : '';
    h += '<div class="hl">'
      + '<a class="hc h1" href="#m/' + mv.k + '"><div class="l">Biggest move</div><div class="b">' + esc(mv.n) + ' ' + pc(mv.d1, 2) + '</div><div class="d">' + (mv.live ? 'today so far, ' + pxlab(mv) : 'on the last close, ' + day(mv.asof)) + '</div></a>'
      + '<a class="hc h2" href="#m/' + sx.k + '"><div class="l">Most stretched</div><div class="b">' + esc(sx.n) + ' ' + sg(sx.st.z, 1) + '</div><div class="d">' + wStretch(sx.st.z) + '</div></a>'
      + '<a class="hc h3" href="#m/' + wx.k + '"><div class="l">' + (RT ? 'Jumpiest' : 'Wildest') + '</div><div class="b">' + esc(wx.n) + ' ' + wx.wd.pct + '/100</div><div class="d">' + wWild(wx.wd.pct) + '</div></a>'
      + '<a class="hc h4" href="#m/' + cx.k + '"><div class="l">Most crowded</div><div class="b">' + esc(cx.n) + ' ' + cx.cr.pct + '/100</div><div class="d">' + wCrowd(cx.cr.pct) + '</div></a></div>';
    h += '<div class="grid g4" style="margin-bottom:18px">'
      + '<div class="pt p2"><div class="l">Market backdrop</div><div class="b">' + esc(rg.label || '–') + '</div><div class="d">VIX ' + num(rg.vix, 1) + ' at close' + ' · ' + ord(rg.pct || 0) + ' percentile of 10 years</div></div>'
      + '<div class="pt p4"><div class="l">Financial conditions</div><div class="b">' + esc(fc.label || '–') + '</div><div class="d">Chicago Fed index ' + sg((fc.nfci || {}).v, 2) + ' · credit ' + esc(fc.credit || '–') + '</div></div>'
      + '<div class="pt p3"><div class="l">Coverage</div><div class="b">' + all.length + ' markets</div><div class="d">plus ' + (M.n_stocks || 0) + ' US stocks in depth and 13,000+ world stocks</div></div>'
      + '<div class="pt p1"><div class="l">Locked daily record</div><div class="b">' + ((M.record || {}).days || 0) + ' day' + (((M.record || {}).days || 0) === 1 ? '' : 's') + '</div><div class="d">since ' + day((M.record || {}).first) + (M.record && M.record.chain_ok ? ' · chain verified' : '') + '</div></div></div>';
    if (V()) h += '<section class="card">' + sect('◉', 'i2', 'Market map', 'Every market by how stretched it is (left to right) and how wild (bottom to top). Colour = trend. Hover a dot for its name; click to open it.') + mapChart(all) + '</section>';
    h += card('What changed since the last data day', '', (ch.items && ch.items.length ? changesList(ch.items) : '<p class="muted" style="margin:0">Nothing to compare yet: the daily record started on ' + day((M.record || {}).first) + '. From the next data day this lists every reading that flipped.</p>'));
    h += eventsCard(8);
    APP.innerHTML = h; bind();
  }
  // 12 Dec (Imran): the week ahead also lists company earnings. US stocks reporting in the next 10 days, by day, biggest companies first.
  function earnCard() {
    if (!window.__MXS) { if (!earnCard.l) { earnCard.l = 1; load(BASE + 'stocks.js', function () { earnCard.l = 0; if ((location.hash || '').indexOf('#week') === 0) weekahead(); }); } return ''; }
    var t0 = new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10), t1 = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
    var L = window.__MXS.filter(function (x) { return x.ne && x.ne >= t0 && x.ne <= t1; }), by = {}, days = [];
    L.forEach(function (x) { (by[x.ne] = by[x.ne] || (days.push(x.ne), [])).push(x); }); days.sort();
    var DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var body = days.length ? days.map(function (d) {
      var dt = new Date(d + 'T12:00:00Z'), g = by[d].sort(function (a, b) { return (b.mcap || 0) - (a.mcap || 0); });
      return '<div style="font-weight:700;font-size:12.5px;letter-spacing:.04em;text-transform:uppercase;color:var(--mute);margin:14px 0 4px">' + DN[dt.getUTCDay()] + ' ' + dt.getUTCDate() + ' ' + MN[dt.getUTCMonth()] + ' <span class="small muted" style="text-transform:none;letter-spacing:0;font-weight:500">· ' + g.length + ' report' + (g.length > 1 ? 's' : '') + '</span></div>'
        + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:2px 18px">' + g.slice(0, 12).map(function (x) {
          return '<a href="#stocks/' + encodeURIComponent(x.t) + '" style="display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid var(--line);color:inherit;text-decoration:none"><span><b>' + esc(x.t) + '</b> <span class="small muted">' + esc(String(x.n || '').toLowerCase().replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }).slice(0, 26)) + '</span></span><span class="small muted">' + (x.mcap ? '$' + num(x.mcap, 0) + 'bn' : '') + '</span></a>'; }).join('') + '</div>'
        + (g.length > 12 ? '<div class="small muted" style="margin-top:4px">+ ' + (g.length - 12) + ' smaller companies</div>' : '');
    }).join('') : '<p class="muted" style="margin:0">No US company in our list reports in the next 10 days.</p>';
    return '<section class="card">' + sect('▤', 'i3', 'Company reports', 'US companies reporting earnings in the next 10 days, by day, largest first. Dates come from company calendars and can move.') + body + '</section>';
  }
  function eventsCard(lim) {
    var ev = (M.events || []).filter(function (e) { return !e.done; }).slice(0, lim || 50);
    return '<section class="card">' + sect('◷', 'i4', 'Coming up', 'US Eastern time first, your own region below. Past reaction: how much bigger moves have been on that release day (1× = normal).')
      + ev.map(function (e) { return '<div class="evrow"><div class="evd">' + te(e, { day: 1 }) + '</div><div class="evm"><div class="nm">' + esc(e.event) + ' ' + (e.impact === 'high' ? '<span class="chip dn">high impact</span>' : '') + '</div><div class="small muted">' + esc(e.ccy) + ' · forecast ' + esc(e.fcst || '–') + ' · previous ' + esc(e.prev || '–') + '</div></div><div class="evr">'
        + (e.reaction || []).slice(0, 4).map(function (x) { return '<span class="rx ' + (x.verdict === 'real' ? 'real' : '') + '">' + esc(x.asset) + ' <b>' + num(x.times_normal, 2) + '×</b></span>'; }).join('') + '</div></div>'; }).join('') + '</section>';
  }

  // ---------- Stocks ----------
  function stocks(t) {
    if (!window.__MXS) { APP.innerHTML = '<p>Loading stocks…</p>'; load(BASE + 'stocks.js', function () { renderNav('stocks'); stocks(t); }); return; }
    var S = window.__MXS; if (t) return stock(S.filter(function (x) { return x.t === t; })[0]);
    var q = ST.sq.toLowerCase(), list = S.filter(function (x) { return (!q || x.t.toLowerCase().indexOf(q) === 0 || (x.n || '').toLowerCase().indexOf(q) >= 0) && (!ST.ssec || x.sec === ST.ssec) && (!ST.spr || x.pr === ST.spr); });
    var key = ST.ssort; list.sort(function (a, b) { var f = key === 'st' ? function (x) { return x.rk ? x.rk.score : null; } : key === 'fv' ? function (x) { return x.fv && x.fv.mid != null && Math.abs(x.fv.gap) <= 60 ? x.fv.gap : null; } : key === 'h' ? function (x) { return x.h; } : key === 'y1' ? function (x) { return (x.inv || {}).c1; } : key === 'mc' ? function (x) { return x.mcap; } : function (x) { return (x.trd || {}).d1; }; return (f(b) == null ? -1e9 : f(b)) - (f(a) == null ? -1e9 : f(a)); });
    var P = M.profiles || {};
    var h = '<div class="tools"><input class="inp" id="sq" placeholder="Search ticker or name" value="' + esc(ST.sq) + '" aria-label="Search stocks"><select class="inp" id="spr" aria-label="Profile"><option value="">All profiles</option>' + Object.keys(P).map(function (k) { return '<option value="' + k + '"' + (k === ST.spr ? ' selected' : '') + '>' + esc(P[k][0]) + '</option>'; }).join('') + '</select><select class="inp" id="ssort" aria-label="Sort">' + (RT ? '<option value="st">Strongest business</option><option value="fv">Cheapest against fair value</option>' : '') + '<option value="h">Business health</option><option value="y1">1-year return</option><option value="mc">Market value</option><option value="d1">Today</option></select><span class="muted small">' + list.length + ' stocks' + (ST.ssec ? ' in ' + esc(ST.ssec) : '') + '</span></div>';
    var fvw = function (x) { var f = x.fv; if (!f || f.mid == null || Math.abs(f.gap) > 60) return '<span class="muted small">–</span>'; var rel = -f.gap; return '<span class="pill ' + (rel < -8 ? 'up' : rel > 8 ? 'dn' : '') + '">' + (rel < -8 ? 'below fair value' : rel > 8 ? 'above fair value' : 'near fair value') + '</span><div class="small muted">' + sg(rel, 0) + '% vs middle</div>'; };
    if (RT) h += '<div class="tw"><table class="t"><thead><tr><th>Stock</th><th class="n">Last</th><th class="n">Day</th><th class="n">1 year</th><th>Strength</th><th>Price vs fair value</th><th>Type</th><th class="n">Next earnings</th></tr></thead><tbody>' + list.slice(0, 200).map(function (x) {
      var sc = x.rk ? x.rk.score : x.h; return '<tr class="go" data-go="#stocks/' + encodeURIComponent(x.t) + '"><td><b>' + esc(x.t) + '</b><div class="small muted">' + esc(x.n) + '</div></td><td class="n">' + px(x.last) + '</td><td class="n ' + cls((x.trd || {}).d1) + '">' + pc((x.trd || {}).d1, 2) + '</td><td class="n ' + cls((x.inv || {}).c1) + '">' + pc((x.inv || {}).c1) + '</td><td style="min-width:150px">' + (sc != null ? '<div class="rkbar"><i style="width:' + Math.max(0, Math.min(100, sc)) + '%"></i></div><span class="small"><b>' + num(sc, 0) + '</b>/100' + (x.rk ? ' · #' + x.rk.rank : '') + '</span>' : '–') + '</td><td>' + fvw(x) + '</td><td class="small">' + esc((P[x.pr] || [''])[0]) + '</td><td class="n small">' + day(x.ne) + '</td></tr>'; }).join('') + '</tbody></table></div>' + (list.length > 200 ? '<p class="foot">Showing the first 200. Narrow with search.</p>' : '');
    else     h += '<div class="tw"><table class="t"><thead><tr><th>Stock</th><th>Sector</th><th class="n">Last</th><th class="n">Day</th><th class="n">1 year</th><th>Health</th><th>Profile</th><th class="n">Next earnings</th></tr></thead><tbody>' + list.slice(0, 200).map(function (x) {
      return '<tr class="go" data-go="#stocks/' + encodeURIComponent(x.t) + '"><td><b>' + esc(x.t) + '</b><div class="small muted">' + esc(x.n) + '</div></td><td class="small">' + esc(x.sec) + '</td><td class="n">' + px(x.last) + '</td><td class="n ' + cls((x.trd || {}).d1) + '">' + pc((x.trd || {}).d1, 2) + '</td><td class="n ' + cls((x.inv || {}).c1) + '">' + pc((x.inv || {}).c1) + '</td><td style="min-width:110px">' + (x.h != null ? (V() ? '<div class="hbar"><i style="width:' + x.h + '%"></i></div>' : '') + '<span class="small">' + num(x.h, 0) + ' ' + esc(x.grade || '') + '</span>' : '–') + '</td><td class="small">' + esc((P[x.pr] || [''])[0]) + '</td><td class="n small">' + day(x.ne) + '</td></tr>';
    }).join('') + '</tbody></table></div>' + (list.length > 200 ? '<p class="foot">Showing the first 200. Narrow with search or the sectors in the menu.</p>' : '');
    APP.innerHTML = card('US stocks in depth', (M.n_stocks || 0) + ' large US companies with business health from SEC filings, valuation, returns and profile. Filter by sector in the box below.', h);
    var sq = document.getElementById('sq'); sq.oninput = function () { ST.sq = sq.value; clearTimeout(sq._t); sq._t = setTimeout(function () { stocks(); var n = document.getElementById('sq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200); };
    var so = document.getElementById('ssort'); so.value = ST.ssort; so.onchange = function () { ST.ssort = so.value; stocks(); };
    document.getElementById('spr').onchange = function (e) { ST.spr = e.target.value; stocks(); };
    bind();
  }
  function stock(x) {
    if (!x) { APP.innerHTML = card('Stock not found', '', '<a href="#stocks">Back to stocks</a>'); return; }
    var P = M.profiles || {}, fv = x.fv || {}, I = x.inv || {}, pil = x.pil || {}, gap = fv.gap;
    var fvTxt = fv.mid == null ? 'Not available' : Math.abs(gap) > 100 ? '<span class="dn">Models disagree strongly with the price (' + pc(gap, 0) + ').</span> Treat as unreliable for this company.' : px(fv.lo) + ' to ' + px(fv.hi) + ' (mid ' + px(fv.mid) + ', price ' + pc(-gap, 0) + ' vs mid)';
    var h = '<div class="hero-top"><div class="mhead" style="margin:0"><div><div class="eyebrow">' + esc(x.sec) + ' · ' + esc(x.ind) + '</div><h1>' + esc(x.t) + '</h1><div class="muted">' + esc(x.n) + '</div></div><div><span class="px">' + px(x.last) + '</span> <b class="' + cls((x.trd || {}).d1) + '">' + pc((x.trd || {}).d1, 2) + '</b> <span class="muted small">' + day(x.asof) + '</span></div><div style="flex:1"></div><a class="lnk" href="#stocks">← All stocks</a></div>'
      + '<p class="read">' + esc((P[x.pr] || ['', ''])[0]) + (P[x.pr] ? ': ' + esc(P[x.pr][1]) : '') + '</p></div>';
    h += '<div class="ctiles"><div class="ct c2"><div class="l">Business health</div><div class="b">' + (x.h != null ? num(x.h, 0) : '–') + '<small>/100 ' + esc(x.grade || '') + '</small></div><div class="d">' + esc(x.hnote || '') + '</div></div>'
      + Object.keys(pil).slice(0, 3).map(function (k, i) { return '<div class="ct ' + ['c1', 'c3', 'c4'][i] + '"><div class="l">' + esc(k) + '</div><div class="b">' + num(pil[k], 0) + '<small>/100</small></div>' + gauge(pil[k], 'weak', 'strong') + '</div>'; }).join('') + '</div>';
    h += '<div class="hero-body">' + (x.rk ? '<div class="leanbar">Strength rank <b>#' + x.rk.rank + '</b> with a score of <b>' + num(x.rk.score, 1) + '</b>/100 · return on capital ' + pc(x.rk.roic, 1) + ' · free cash flow yield ' + pc(x.rk.fcfy, 1) + ' · growth priced in ' + pc(x.rk.gp, 1) + ' a year</div>' : '') + '<div class="ptiles"><div class="pt p1"><div class="l">Fair value range</div><div class="d" style="font-size:13.5px">' + fvTxt + '</div></div><div class="pt p2"><div class="l">Valuation</div><div class="b" style="font-size:17px">P/E ' + num(x.pe, 1) + ' · P/B ' + num(x.pb, 1) + '</div><div class="d">Dividend yield ' + num(x.dy, 1) + '%</div></div><div class="pt p3"><div class="l">Balance sheet</div><div class="b" style="font-size:17px">Debt/equity ' + num(x.de, 1) + '</div><div class="d">Balance-sheet safety ' + esc(x.az || '–') + ' · Quality checks ' + (x.pio != null ? num(x.pio, 0) : '–') + '/9</div></div><div class="pt p4"><div class="l">Next earnings</div><div class="b">' + day(x.ne) + '</div><div class="d">' + esc(x.macro || '') + '</div></div></div>'
      + '<p class="foot">' + esc((M.fvtrack || {}).note || '') + '</p></div>';
    APP.innerHTML = '<section class="hero' + (RT ? '' : ' calm') + '">' + h + '</section><div id="sxbox"></div>' + (RT || PLUS ? '' : '<div id="prodk"></div>') + '<section class="card">' + sect('▥', 'i3', 'Returns', '') + '<div class="stiles"><div><span>1 year</span><b class="' + cls(I.c1) + '">' + pc(I.c1) + '</b></div><div><span>3 years, a year</span><b class="' + cls(I.c3) + '">' + pc(I.c3) + '</b></div><div><span>5 years, a year</span><b class="' + cls(I.c5) + '">' + pc(I.c5) + '</b></div><div><span>Up years</span><b>' + (I.upy != null ? num(I.upy, 0) + '%' : '–') + '</b></div><div class="best"><span>Best year</span><b>' + pc(I.best) + '</b></div><div class="worst"><span>Worst year</span><b>' + pc(I.worst) + '</b></div></div>' + (I.years ? (V() ? yearsChart(I) : yearsRow(I)) : '') + (V() ? '<div style="margin-top:14px">' + spark(x.ch, 1100, 140) + '</div><div class="small muted">Weekly price since ' + day(x.chd) + '</div>' : '') + '</section>';
    if (RT) srFill(x); else sxFill(x);
    if (PLUS) plusStock(x); else if (!RT) proStock(x);
  }
  // ---------- stock summary for Institution: counts and totals only; names and detail lists are Meridian Admin (top tier) ----------
  function money(v) { if (v == null) return '–'; var a = Math.abs(v); return (v < 0 ? '−' : '') + '$' + (a >= 1e9 ? num(a / 1e9, 2) + 'B' : a >= 1e6 ? num(a / 1e6, 1) + 'M' : a >= 1e3 ? num(a / 1e3, 0) + 'K' : num(a, 0)); }
  function pct(v, d) { return v == null ? '–' : num(v * 100, d == null ? 1 : d) + '%'; }
  function lockRow(items) { if (PLUS) return ''; return '<div class="sxlock"><span class="lk-i">🔒</span><div class="lk-t"><b>In ' + tierName() + '</b><span>' + items.map(esc).join(' · ') + '</span></div><button type="button" class="upbtn" data-up="' + esc(items.join('|')) + '">Upgrade</button></div>'; }
  // Upgrade panel: lists what the top tier adds for the section that was clicked
  function upgradeOpen(list) {
    var old = document.getElementById('upmod'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'upmod'; m.className = 'upmod'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = '<div class="upbox"><button type="button" class="upx" aria-label="Close">×</button><h3>' + tierName() + '</h3>'
      + '<p class="muted small">Pro shows the summary. Premium Plus adds the detail behind it:</p>'
      + '<ul>' + list.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'
      + '<p class="muted small">Also in this plan: ' + (RT ? 'more history and detail on every stock and market.' : 'the full Admin view with every stock, market and data table in detail.') + '</p>'
      + (window.__MXUPGRADE ? '<a class="upgo" href="' + esc(window.__MXUPGRADE) + '" target="_blank" rel="noopener">Upgrade to Premium Plus</a>' : '<p class="small"><b>To upgrade, contact Meridian.</b> Online checkout is not set up yet.</p>')
      + '</div>';
    m.addEventListener('click', function (e) { if (e.target === m || e.target.classList.contains('upx')) m.remove(); });
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { m.remove(); document.removeEventListener('keydown', k); } });
    document.body.appendChild(m);
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.upbtn'); if (b) upgradeOpen((b.getAttribute('data-up') || '').split('|')); });
  function sxFill(x) {
    var box = document.getElementById('sxbox'); if (!box) return;
    if (window.__MXPUB) { box.innerHTML = '<section class="card">' + sect('🔒', 'i3', 'Who is buying, analysts, earnings, quality', 'Members only.') + '</section>'; return; }
    var D = (window.__MXSX || {})[x.t];
    if (!D) { box.innerHTML = '<p class="muted small">Loading company detail…</p>'; load('local' + '_sx/' + encodeURIComponent(x.t) + '.js', function () { if (document.getElementById('sxbox') && (window.__MXSX || {})[x.t]) sxFill(x); else if (document.getElementById('sxbox')) document.getElementById('sxbox').innerHTML = ''; }); return; }
    var I1 = D.ins.m1, Iy = D.ins.y1, O = D.own, A = D.an, E = D.earn, Q = D.q, V0 = D.evt;
    var net1 = I1.buy_val - I1.sell_val, nety = Iy.buy_val - Iy.sell_val, tt = A.tgt && x.last ? (A.tgt / x.last - 1) * 100 : null;
    function tile(l, b, d, c) { return '<div class="sxt ' + (c || '') + '"><div class="l">' + l + '</div><div class="b">' + b + '</div><div class="d">' + d + '</div></div>'; }
    var h = '';
    h += '<section class="card">' + sect('⇄', 'i2', 'Who is buying and selling', 'Insider trades from SEC Form 4 (open-market only; gifts, grants and tax withholding left out) and ownership.')
      + '<div class="sxg">' + tile('Insiders, last 30 days', (net1 === 0 && !I1.buys && !I1.sells) ? 'None' : (net1 >= 0 ? 'Net buying ' : 'Net selling ') + money(Math.abs(net1)), I1.buys + ' buys · ' + I1.sells + ' sells (' + I1.planned + ' planned in advance)', net1 > 0 ? 'up' : net1 < 0 ? 'dn' : '')
      + tile('Insiders, 12 months', (nety >= 0 ? 'Net buying ' : 'Net selling ') + money(Math.abs(nety)), Iy.buys + ' buys · ' + Iy.sells + ' sells (' + Iy.planned + ' planned)', nety > 0 ? 'up' : nety < 0 ? 'dn' : '')
      + tile('Ownership', pct(O.inst, 0) + ' funds', 'insiders ' + pct(O.insiders, 1) + ' · 5%-holder filings in a year: ' + (O.big13 || 0))
      + tile('Short interest', pct(O.short, 1) + ' of float', (O.short_prev != null ? (O.short_prev >= 0 ? '+' : '') + num(O.short_prev * 100, 1) + '% vs last month · ' : '') + (O.days_cover != null ? num(O.days_cover, 1) + ' days to cover' : '')) + '</div>'
      + lockRow(['Each insider trade by name, role, date and size', 'Top fund holders and their latest changes (13F)', 'Planned versus open-market selling and the cluster-buy check']) + '</section>';
    h += '<section class="card">' + sect('☰', 'i4', 'Analysts and earnings', 'Consensus, revisions in the last 30 days and what options price for the next report.')
      + '<div class="sxg">' + tile('Analysts (' + (A.n || 0) + ')', esc(String(A.key || '–').replace('_', ' ')), (A.buy || 0) + ' buy · ' + (A.hold || 0) + ' hold · ' + (A.sell || 0) + ' sell')
      + tile('Mean target', A.tgt ? px(A.tgt) : '–', tt != null ? (tt >= 0 ? '+' : '') + num(tt, 1) + '% from the last price' : '', tt > 0 ? 'up' : tt < 0 ? 'dn' : '')
      + tile('Estimate revisions, 30 days', (A.up30 || 0) + ' up · ' + (A.dn30 || 0) + ' down', A.eps_chg30 != null ? 'quarter estimate ' + (A.eps_chg30 >= 0 ? '+' : '') + num(A.eps_chg30, 1) + '%' : '', (A.up30 || 0) > (A.dn30 || 0) ? 'up' : (A.dn30 || 0) > (A.up30 || 0) ? 'dn' : '')
      + tile('Next earnings', E.next ? day(E.next) : '–', E.move != null ? 'options price ±' + num(E.move, 1) + '% by ' + day(E.by) : '') + '</div>'
      + lockRow(['Analyst actions by firm with targets', 'Target low and high', 'Beat / miss history and surprise size', 'How it moved after past reports', 'Put/call ratios']) + '</section>';
    h += '<section class="card">' + sect('◆', 'i1', 'Business quality and events', 'Margins and balance sheet from the latest reports, and company filings in the last 90 days.')
      + '<div class="sxg">' + tile('Margins', pct(Q.om, 0) + ' operating', 'gross ' + pct(Q.gm, 0) + ' · net ' + pct(Q.nm, 0))
      + tile('Growth and return', 'revenue ' + (Q.rg != null ? (Q.rg >= 0 ? '+' : '') + pct(Q.rg, 0) : '–'), 'return on equity ' + pct(Q.roe, 0))
      + tile('Cash vs debt', money(Q.cash) + ' / ' + money(Q.debt), (Q.cash != null && Q.debt != null ? (Q.cash >= Q.debt ? 'more cash than debt' : 'more debt than cash') : '') + (Q.beta != null ? ' · beta ' + num(Q.beta, 2) : ''))
      + tile('Company events, 90 days', (V0.n8k || 0) + ' filings (8-K)', (V0.exec || 0) + ' executive changes · ' + (V0.f144 || 0) + ' planned share-sale notices') + '</div>'
      + lockRow(['Revenue, cash flow and buybacks in dollars', 'Recent filings and company events', 'Comparison with its sector', 'Reaction to rates, credit and the dollar', 'When it looked like this before']) + '</section>';
    box.innerHTML = h + '<p class="foot">Company data as of ' + day(D.asof) + '. ' + (PLUS ? 'The full company file is below.' : 'Counts and totals only; names and detail are in Premium Plus.') + '</p>';
  }

  // ---------- Retail stock page: strength, price vs fair value, how the business has grown, price in perspective. Visual first.
  // Insider trades, filings and fund holdings are left out here on purpose (they stay in Institution and Admin).
  var UP = '#2E9C8F', DN = '#D9772E', MU = 'var(--line)';
  function tierName() { return RT ? 'Meridian Professional' : planName('plus'); }
  function brow(label, p, txt, col) { return '<div style="display:grid;grid-template-columns:130px 1fr 52px;gap:10px;align-items:center;margin:8px 0"><span class="small">' + esc(label) + '</span><span style="height:11px;border-radius:6px;background:var(--line);overflow:hidden;display:block"><i style="display:block;height:100%;width:' + Math.max(2, Math.min(100, p)) + '%;background:' + (col || UP) + ';border-radius:6px"></i></span><b class="small" style="text-align:right">' + txt + '</b></div>'; }
  function ring(score, big, sub) {
    var c = 2 * Math.PI * 52, o = c * (1 - Math.max(0, Math.min(100, score)) / 100), col = score >= 66 ? UP : score >= 40 ? '#E3A83C' : DN;
    return '<svg viewBox="0 0 130 130" width="150" height="150" role="img" aria-label="Strength score ' + num(score, 0) + ' out of 100"><circle cx="65" cy="65" r="52" fill="none" stroke="var(--line)" stroke-width="12"/><circle cx="65" cy="65" r="52" fill="none" stroke="' + col + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + o.toFixed(1) + '" transform="rotate(-90 65 65)"/><text x="65" y="68" text-anchor="middle" style="font-size:30px;font-weight:700;fill:var(--ink)">' + big + '</text><text x="65" y="88" text-anchor="middle" style="font-size:11px;fill:var(--mute)">' + sub + '</text></svg>';
  }
  function colSvg(vals, labels, fmt, title) {
    var W = 330, H = 150, pad = 22, n = vals.length, mx = Math.max.apply(null, vals.map(function (v) { return v == null ? 0 : v; }).concat([0])), mn = Math.min.apply(null, vals.map(function (v) { return v == null ? 0 : v; }).concat([0])), rg = (mx - mn) || 1;
    var Y = function (v) { return 14 + (mx - v) / rg * (H - 14 - pad); }, bw = (W - 12) / n, z = Y(0), g = '';
    vals.forEach(function (v, i) { if (v == null) return; var x = 6 + i * bw + bw * .15, h = Math.abs(Y(v) - z), y = v >= 0 ? Y(v) : z;
      g += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (bw * .7).toFixed(1) + '" height="' + Math.max(1.5, h).toFixed(1) + '" rx="3" fill="' + (v >= 0 ? UP : DN) + '"' + (i === n - 1 ? '' : ' opacity=".78"') + '><title>' + esc(labels[i]) + ': ' + esc(fmt(v)) + '</title></rect><text x="' + (x + bw * .35).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" style="font-size:9.5px;fill:var(--mute)">' + esc(String(labels[i]).slice(-2)) + '</text>'; });
    g += '<text x="' + (6 + (n - 1) * bw + bw * .5).toFixed(1) + '" y="10" text-anchor="middle" style="font-size:10.5px;font-weight:700;fill:var(--ink)">' + esc(fmt(vals[n - 1])) + '</text>';
    return '<div><div class="small muted" style="margin-bottom:2px"><b style="color:var(--ink)">' + esc(title) + '</b></div><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + esc(title) + '"><line x1="4" x2="' + (W - 4) + '" y1="' + z.toFixed(1) + '" y2="' + z.toFixed(1) + '" stroke="var(--line)"/>' + g + '</svg></div>';
  }
  function rangeSvg(lo, hi, band, price, lab) {   // a track from lo to hi, optional shaded band, a marker for the price
    var W = 700, S = function (v) { return 8 + (Math.max(lo, Math.min(hi, v)) - lo) / ((hi - lo) || 1) * (W - 16); }, g = '<rect x="8" y="30" width="' + (W - 16) + '" height="12" rx="6" fill="var(--line)"/>';
    if (band) g += '<rect x="' + S(band[0]).toFixed(1) + '" y="30" width="' + Math.max(4, S(band[1]) - S(band[0])).toFixed(1) + '" height="12" rx="6" fill="' + UP + '" opacity=".55"/><text x="' + ((S(band[0]) + S(band[1])) / 2).toFixed(1) + '" y="60" text-anchor="middle" style="font-size:10.5px;fill:var(--mute)">' + esc(band[2] || '') + '</text>';
    g += '<line x1="' + S(price).toFixed(1) + '" x2="' + S(price).toFixed(1) + '" y1="20" y2="52" stroke="var(--ink)" stroke-width="3"/><text x="' + S(price).toFixed(1) + '" y="14" text-anchor="' + (S(price) < 70 ? 'start' : S(price) > W - 70 ? 'end' : 'middle') + '" style="font-size:11.5px;font-weight:700;fill:var(--ink)">' + esc(lab) + '</text><text x="8" y="76" style="font-size:10.5px;fill:var(--mute)">' + esc(px(lo)) + '</text><text x="' + (W - 8) + '" y="76" text-anchor="end" style="font-size:10.5px;fill:var(--mute)">' + esc(px(hi)) + '</text>';
    return '<svg viewBox="0 0 ' + W + ' 82" width="100%" role="img" aria-label="Price against range">' + g + '</svg>';
  }
  function ddSvg(c) {
    if (!c || c.length < 8) return ''; var W = 700, H = 120, mn = Math.min.apply(null, c.concat([-5])), X = function (i) { return 8 + i / (c.length - 1) * (W - 16); }, Y = function (v) { return 8 + (v / mn) * (H - 22); };
    var pts = c.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); }).join(' ');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="How far below its peak the price has been, five years"><line x1="8" x2="' + (W - 8) + '" y1="8" y2="8" stroke="var(--line)"/><polygon points="8,8 ' + pts + ' ' + (W - 8) + ',8" fill="' + DN + '" opacity=".28"/><polyline points="' + pts + '" fill="none" stroke="' + DN + '" stroke-width="1.8"/><text x="10" y="' + (H - 4) + '" style="font-size:10.5px;fill:var(--mute)">Deepest in this window: ' + num(mn, 0) + '%</text><text x="' + (W - 8) + '" y="' + (H - 4) + '" text-anchor="end" style="font-size:10.5px;fill:var(--mute)">now ' + num(c[c.length - 1], 0) + '% from peak</text></svg>';
  }
  function chip(t, c) { return '<span class="pill ' + (c || '') + '" style="margin:3px 6px 3px 0;display:inline-block">' + t + '</span>'; }
  function srFill(x) {
    var box = document.getElementById('sxbox'); if (!box) return;
    if (window.__MXPUB) { box.innerHTML = '<section class="card">' + sect('🔒', 'i3', 'Strength, value and history', 'Members only.') + '</section>'; return; }
    var R = (window.__MXSR || {})[x.t];
    if (!R) { box.innerHTML = '<p class="muted small">Loading company history…</p>'; load('local' + '_sr/' + encodeURIComponent(x.t) + '.js', function () { if (document.getElementById('sxbox')) { if ((window.__MXSR || {})[x.t]) srFill(x); else document.getElementById('sxbox').innerHTML = ''; } }); return; }
    if (!window.__MXSX || !window.__MXSX[x.t]) { if (!srFill.l || srFill.l !== x.t) { srFill.l = x.t; load('local' + '_sx/' + encodeURIComponent(x.t) + '.js', function () { if (document.getElementById('sxbox') && (window.__MXSX || {})[x.t]) srFill(x); }); } }
    var A = ((window.__MXSX || {})[x.t] || {}).an || null, H = R.h || [], P = R.px, fv = x.fv || {}, pil = x.pil || {}, k = x.rk, h = '';
    function tile(l, b, d, c) { return '<div class="sxt ' + (c || '') + '"><div class="l">' + l + '</div><div class="b">' + b + '</div><div class="d">' + d + '</div></div>'; }
    // 1. Strength
    var score = k ? k.score : x.h, n = (window.__MXS || []).filter(function (s) { return s.rk && s.rk.rank != null; }).length, sb = '';
    if (score != null) {
      var pctl = k && n ? Math.round((1 - (k.rank - 1) / n) * 100) : null;
      sb = '<div style="display:grid;grid-template-columns:170px 1fr;gap:22px;align-items:center"><div style="text-align:center">' + ring(score, num(score, 0), 'out of 100') + '<div class="small muted">' + (k ? 'Rank #' + k.rank + ' of ' + n : '') + '</div></div><div>'
        + (pctl != null ? '<p style="margin:0 0 6px;font-size:15px"><b>Stronger than ' + pctl + '% of the ' + n + ' companies we rank.</b></p>' : '')
        + brow('Business health', x.h || 0, num(x.h, 0), UP) + Object.keys(pil).slice(0, 3).map(function (kk) { return brow(kk, pil[kk], num(pil[kk], 0), pil[kk] >= 66 ? UP : pil[kk] >= 40 ? '#E3A83C' : DN); }).join('')
        + (x.hnote ? '<p class="small muted" style="margin:8px 0 0">' + esc(x.hnote) + '</p>' : '') + '</div></div>';
    }
    if (sb) h += '<section class="card">' + sect('◆', 'i1', 'How strong is the business?', 'Scored 0 to 100 from the company’s own reports: how well it earns on its money, grows, and keeps its finances safe.') + sb
      + lockRow(['Business quality: returns, cash flow, buybacks and margins', 'Comparison with every company in its sector']) + '</section>';
    // 2. Value
    var vb = '';
    if (fv.mid != null && Math.abs(fv.gap) <= 60 && x.last) {
      var lo = Math.min(fv.lo, x.last) * 0.85, hi = Math.max(fv.hi, x.last) * 1.15, rel = (x.last / fv.mid - 1) * 100;
      vb += '<p style="margin:0 0 4px;font-size:15px"><b>' + (Math.abs(rel) < 8 ? 'Priced close to our fair range.' : rel > 0 ? 'Priced ' + num(rel, 0) + '% above the middle of our fair range.' : 'Priced ' + num(-rel, 0) + '% below the middle of our fair range.') + '</b></p>' + rangeSvg(lo, hi, [fv.lo, fv.hi, 'fair range'], x.last, 'price ' + px(x.last));
    } else vb += '<p class="muted">Our fair-value models disagree too much on this company to show a range.</p>';
    var gp = k ? k.gp : null;
    vb += '<div class="sxg" style="margin-top:6px">' + tile('Price to earnings', x.pe != null ? num(x.pe, 1) : '–', 'what you pay for each $1 of yearly profit') + tile('Dividend', num(x.dy, 1) + '%', 'a year, on the price today')
      + (k && k.fcfy != null ? tile('Cash it makes for you', pc(k.fcfy, 1), 'free cash flow as a share of the price', k.fcfy > 0 ? 'up' : 'dn') : '')
      + (gp != null ? tile('Growth the price assumes', pc(gp, 1) + ' a year', 'for 10 years. Lower is easier to meet.') : '')
      + (A && A.n ? tile('What analysts say (' + A.n + ')', esc(String(A.key || '–').replace('_', ' ')), (A.buy || 0) + ' buy · ' + (A.hold || 0) + ' hold · ' + (A.sell || 0) + ' sell' + (A.tgt && x.last ? ' · target ' + sg((A.tgt / x.last - 1) * 100, 0) + '%' : '')) : '') + '</div>';
    h += '<section class="card">' + sect('⚖', 'i2', 'Is the price fair?', 'The price against what the business looks worth. A guide, not a signal: our tests found fair value is about a coin flip for timing.') + vb
      + lockRow(['Fair value range and how it was built', 'Analyst targets low to high and recent rating changes']) + '</section>';
    // 3. Growth
    if (H.length >= 3) {
      var Y = H.map(function (r) { return r.y; }), rv = H.map(function (r) { return r.rev == null ? null : r.rev / 1e9; }), fc = H.map(function (r) { return r.fcf == null ? null : r.fcf / 1e9; }), om = H.map(function (r) { return r.om == null ? null : r.om * 100; });
      var fb = function (v) { return (v < 0 ? '−' : '') + '$' + num(Math.abs(v), Math.abs(v) >= 100 ? 0 : 1) + 'B'; }, ups = 0, nn = 0;
      for (var i = 1; i < H.length; i++) if (H[i].rev != null && H[i - 1].rev != null) { nn++; if (H[i].rev > H[i - 1].rev) ups++; }
      var fr = H.filter(function (r) { return r.fcf != null; }), fp = fr.filter(function (r) { return r.fcf > 0; }).length, cagr = (H[0].rev && H[H.length - 1].rev && H.length > 1) ? (Math.pow(H[H.length - 1].rev / H[0].rev, 1 / (H.length - 1)) - 1) * 100 : null;
      var oms = om.filter(function (v) { return v != null; }), cd = H.filter(function (r) { return r.cash != null && r.debt != null; }).pop(), ch = '';
      if (nn) ch += chip('Sales grew in ' + ups + ' of ' + nn + ' years', ups >= nn * 0.7 ? 'up' : ups <= nn * 0.4 ? 'dn' : '');
      if (cagr != null) ch += chip(sg(cagr, 0) + '% a year over ' + (H.length - 1) + ' years', cagr > 0 ? 'up' : 'dn');
      if (fr.length) ch += chip('Cash left over in ' + fp + ' of ' + fr.length + ' years', fp === fr.length ? 'up' : fp < fr.length * 0.6 ? 'dn' : '');
      if (oms.length > 2) ch += chip('Profit margin ' + (oms[oms.length - 1] >= oms[0] ? 'up' : 'down') + ' from ' + num(oms[0], 0) + '% to ' + num(oms[oms.length - 1], 0) + '%', oms[oms.length - 1] >= oms[0] ? 'up' : 'dn');
      if (cd) ch += chip(cd.cash >= cd.debt ? 'More cash than debt' : 'More debt than cash (' + num(cd.debt / Math.max(cd.cash, 1), 1) + '× its cash)', cd.cash >= cd.debt ? 'up' : 'dn');
      h += '<section class="card">' + sect('▥', 'i3', 'How has the business grown?', 'Yearly figures from its annual reports. Taller green bars are better.') + '<div style="margin-bottom:8px">' + ch + '</div>'
        + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:18px">' + colSvg(rv, Y, fb, 'Sales') + colSvg(fc, Y, fb, 'Cash left over after spending') + colSvg(om, Y, function (v) { return num(v, 0) + '%'; }, 'Profit margin') + '</div>'
        + lockRow(['Revenue, profit and cash for the last 12 months', 'Earnings surprises and how the stock moved after past reports']) + '</section>';
    }
    // 4. Price in perspective
    if (P) {
      var pc2 = '';
      pc2 += chip(num(Math.abs(P.from_hi), 0) + '% ' + (P.from_hi <= -0.5 ? 'below' : 'at') + ' its 52-week high', P.from_hi <= -25 ? 'dn' : P.from_hi >= -5 ? 'up' : '');
      pc2 += chip(num(Math.abs(P.vs200), 0) + '% ' + (P.vs200 >= 0 ? 'above' : 'below') + ' its 200-day average', P.vs200 >= 0 ? 'up' : 'dn');
      if (P.mdd != null) pc2 += chip('Worst fall on record: ' + num(P.mdd, 0) + '%' + (P.mdd_from ? ' (' + (P.mdd_from.slice(0, 4) === (P.mdd_to || '').slice(0, 4) ? P.mdd_from.slice(0, 4) : P.mdd_from.slice(0, 4) + '–' + (P.mdd_to || '').slice(0, 4)) + ')' : ''));
      h += '<section class="card">' + sect('⌁', 'i4', 'Where is the price in its own story?', 'Today’s price against its past year and its worst falls. Past behaviour, not a forecast.') + '<div style="margin-bottom:6px">' + pc2 + '</div>'
        + '<div class="small muted" style="margin:6px 0 0">One year: low to high, with the 200-day average (<b>' + px(P.ma200) + '</b>) marked</div>' + rangeSvg(P.lo52, P.hi52, [Math.min(P.ma200, P.hi52), Math.min(P.ma200 * 1.01, P.hi52), '200-day'], x.last || P.last, 'now ' + px(x.last || P.last))
        + '<div class="small muted" style="margin:10px 0 0">How far below its peak it has been, last five years</div>' + ddSvg(P.dd)
        + lockRow(['When it looked like this before, and what followed', 'How easy it is to trade: value traded each day and an order-size check']) + '</section>';
    }
    box.innerHTML = h + '<p class="foot">Company history to ' + day(R.asof) + ' from SEC filings. The extra detail is in ' + tierName() + '.</p>';
  }

  // ---------- Strength ranking (as on Meridian Admin) ----------
  function ranking() {
    if (!window.__MXS) { APP.innerHTML = '<p>Loading stocks…</p>'; load(BASE + 'stocks.js', function () { ranking(); }); return; }
    var L = window.__MXS.filter(function (x) { return x.rk && x.rk.rank != null; }).sort(function (a, b) { return a.rk.rank - b.rk.rank; }), q = ST.rq || '';
    var list = L.filter(function (x) { return (!q || x.t.toLowerCase().indexOf(q.toLowerCase()) === 0 || (x.n || '').toLowerCase().indexOf(q.toLowerCase()) >= 0) && (!ST.ssec || x.sec === ST.ssec); });
    var top = L.slice(0, 4).map(function (x, i) { return '<a class="hc ' + ['h1', 'h2', 'h3', 'h4'][i] + '" href="#stocks/' + encodeURIComponent(x.t) + '"><div class="l">#' + x.rk.rank + ' strength</div><div class="b">' + esc(x.t) + ' · ' + num(x.rk.score, 1) + '</div><div class="d">' + esc(x.n) + '</div></a>'; }).join('');
    var h = '<div class="cathead"><div><div class="eyebrow">US stocks</div><h1>Company strength ranking</h1><div class="small muted">' + (RT ? 'Every company scored 0 to 100 on how strong the business is: how well it earns, how safe its finances are, and whether the price already expects too much. Ranked every day.' : 'Every company scored on the strength of the business from its filings: returns on capital, free cash flow, buybacks and dilution, balance-sheet safety and what growth the price already assumes. Ranked every day.') + '</div></div><div class="hl">' + top + '</div>';
    if (RT && !PLUS) h += '<section class="card"><div class="tools"><input class="inp" id="rq" placeholder="Search ticker or name" value="' + esc(q) + '" aria-label="Search the ranking"><span class="small muted">' + list.length + ' ranked companies' + (ST.ssec ? ' in ' + esc(ST.ssec) : '') + '</span></div><div class="tw"><table class="t"><thead><tr><th class="n">Rank</th><th>Company</th><th>How strong is the business</th><th>Price vs fair value</th><th class="n">1 year</th><th>Finances</th></tr></thead><tbody>'
      + list.slice(0, PLUS ? 600 : 200).map(function (x) { var k = x.rk, f = x.fv, rel = f && f.mid != null && Math.abs(f.gap) <= 60 ? -f.gap : null, col = k.score >= 66 ? '#2E9C8F' : k.score >= 40 ? '#E3A83C' : '#D9772E';
        return '<tr class="go" data-go="#stocks/' + encodeURIComponent(x.t) + '"><td class="n"><span class="rknum">' + k.rank + '</span></td><td><b>' + esc(x.t) + '</b><div class="small muted">' + esc(x.n) + ' · ' + esc(x.sec) + '</div></td><td style="min-width:190px"><div class="rkbar"><i style="width:' + Math.max(0, Math.min(100, k.score || 0)) + '%;background:' + col + '"></i></div><span class="small"><b>' + num(k.score, 0) + '</b> / 100</span></td>'
          + '<td>' + (rel == null ? '<span class="muted small">–</span>' : '<span class="pill ' + (rel < -8 ? 'up' : rel > 8 ? 'dn' : '') + '">' + (rel < -8 ? 'below fair value' : rel > 8 ? 'above fair value' : 'near fair value') + '</span>') + '</td><td class="n ' + cls((x.inv || {}).c1) + '">' + pc((x.inv || {}).c1) + '</td><td><span class="chip ' + (k.az === 'safe' ? 'up' : k.az === 'distress' ? 'dn' : '') + '">' + (k.az === 'safe' ? 'safe' : k.az === 'distress' ? 'at risk' : esc(k.az || '–')) + '</span></td></tr>'; }).join('')
      + '</tbody></table></div>' + lockRow(['The full ranking: every company, not only the top 200', 'Return on capital, cash yield, buyback and dilution columns', 'Growth the price assumes, and the nine quality checks', 'Sort and filter by any of them']) + '<p class="foot">Strength is about the business, not a price forecast. Fair value is a guide: our tests found it is about a coin flip for timing.</p></section>';
    else     h += '<section class="card"><div class="tools"><input class="inp" id="rq" placeholder="Search ticker or name" value="' + esc(q) + '" aria-label="Search the ranking"><span class="small muted">' + list.length + ' ranked companies' + (ST.ssec ? ' in ' + esc(ST.ssec) : '') + '</span></div><div class="tw"><table class="t"><thead><tr><th class="n">Rank</th><th>Company</th><th>Sector</th><th>Strength score</th><th class="n">Return on capital</th><th class="n">FCF yield</th><th class="n">Buyback yield</th><th class="n">Dilution, 3y</th><th class="n">Growth priced in, 10y</th><th class="n">Quality checks</th><th>Balance-sheet safety</th></tr></thead><tbody>'
      + list.slice(0, PLUS ? 600 : 200).map(function (x) { var k = x.rk; return '<tr class="go" data-go="#stocks/' + encodeURIComponent(x.t) + '"><td class="n"><span class="rknum">' + k.rank + '</span></td><td><b>' + esc(x.t) + '</b><div class="small muted">' + esc(x.n) + '</div></td><td class="small">' + esc(x.sec) + '</td><td style="min-width:150px">' + (V() ? '<div class="rkbar"><i style="width:' + Math.max(0, Math.min(100, k.score || 0)) + '%"></i></div>' : '') + '<span class="small"><b>' + num(k.score, 1) + '</b> / 100</span></td>'
        + '<td class="n">' + pc(k.roic, 1) + '</td><td class="n">' + pc(k.fcfy, 1) + '</td><td class="n">' + pc(k.bb, 1) + '</td><td class="n ' + (k.dil > 0 ? 'dn' : 'up') + '">' + pc(k.dil, 1) + '</td><td class="n">' + pc(k.gp, 1) + '</td><td class="n">' + (k.pio != null ? num(k.pio, 0) + '/9' : '–') + '</td><td><span class="chip ' + (k.az === 'safe' ? 'up' : k.az === 'distress' ? 'dn' : '') + '">' + esc(k.az || '–') + '</span></td></tr>'; }).join('')
      + '</tbody></table></div>' + lockRow(['The full ranking: all ' + list.length + ' companies, not only the top 200', 'Search and sector filters across the whole list']) + '<p class="foot">Growth priced in: the yearly growth the current price needs over 10 years (reverse discounted cash flow). Lower can mean better value. Dilution: change in share count over 3 years (negative = buybacks). Business strength, not a price forecast.</p></section>';
    APP.innerHTML = h;
    var rq = document.getElementById('rq'); rq.oninput = function () { ST.rq = rq.value; clearTimeout(rq._t); rq._t = setTimeout(function () { ranking(); var n = document.getElementById('rq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200); };
    bind();
  }

  // ---------- World stocks ----------
  function world() {
    if (!window.__MXW) { APP.innerHTML = '<p>Loading the world stock list…</p>'; load(BASE + 'world.js', function () { renderNav('world'); world(); }); return; }
    var Wd = window.__MXW, q = ST.wq.toLowerCase(), rows = Wd.rows.filter(function (r) { return (!ST.wex || r[2] === ST.wex) && (!q || String(r[0]).toLowerCase().indexOf(q) === 0 || String(r[1]).toLowerCase().indexOf(q) >= 0); });
    var per = 100, pages = Math.max(1, Math.ceil(rows.length / per)); if (ST.wpage >= pages) ST.wpage = 0;
    var h = '<div class="tools"><input class="inp" id="wq" placeholder="Search symbol or name" value="' + esc(ST.wq) + '" aria-label="Search world stocks"><span class="muted small">' + rows.length.toLocaleString() + ' stocks</span></div>';
    h += '<div class="tw"><table class="t"><thead><tr><th>Symbol</th><th>Name</th><th>Market</th><th class="n">Price</th><th class="n">Day</th><th class="n">Market value, $bn</th><th>52-week range</th></tr></thead><tbody>' + rows.slice(ST.wpage * per, ST.wpage * per + per).map(function (r) {
      return '<tr><td><b>' + esc(r[0]) + '</b></td><td>' + esc(r[1]) + '</td><td class="small">' + esc((Wd.markets.filter(function (m) { return m.k === r[2]; })[0] || {}).l || r[2]) + '</td><td class="n">' + px(r[4]) + ' <span class="muted small">' + esc(r[3]) + '</span></td><td class="n ' + cls(r[5]) + '">' + pc(r[5], 2) + '</td><td class="n">' + num(r[6], 1) + '</td><td style="min-width:110px">' + (r[7] != null ? (V() ? gauge(r[7], 'low', 'high') : r[7] + '% of range') : '–') + '</td></tr>';
    }).join('') + '</tbody></table></div><div class="pager"><button class="inp" data-act="wprev"' + (ST.wpage ? '' : ' disabled') + '>Previous</button><span class="small muted">Page ' + (ST.wpage + 1) + ' of ' + pages + '</span><button class="inp" data-act="wnext"' + (ST.wpage < pages - 1 ? '' : ' disabled') + '>Next</button></div>';
    APP.innerHTML = card('World stocks', 'Every listed company above $' + Math.round((Wd.cutoff || 3e8) / 1e6) + 'M market value on ten exchanges (prices as of ' + esc(String(Wd.asof || '').slice(0, 10)) + '). Filter by exchange in the box below.', h);
    var wq = document.getElementById('wq'); wq.oninput = function () { ST.wq = wq.value; ST.wpage = 0; clearTimeout(wq._t); wq._t = setTimeout(function () { world(); var n = document.getElementById('wq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
    bind();
  }

  // ---------- Macro: short backdrop + detailed cards (as on Meridian Admin) ----------
  var MG = [['Who is buying', 'Funds, speculators and central banks', ['etf', 'cot', 'cb']], ['Rates and liquidity', 'What money costs and how much of it is around', ['yields', 'fed', 'liq']],
            ['Dollar, yen and oil', 'The big cross-market prices', ['dxy', 'jpy', 'wti', 'oilinv']], ['Risk and the calendar', 'Geopolitics, expiries and the next releases', ['geo', 'expiry', 'events']]];
  function mcard(c) {
    var b = c.body || {}, hero = b.hero || {}, tone = c.v === 'up' ? 'up' : c.v === 'down' ? 'dn' : '';
    var h = '<div class="mcard t-' + (c.v === 'up' ? 'up' : c.v === 'down' ? 'dn' : 'mid') + '"><div class="mch"><span class="mct">' + esc(c.title) + '</span><span class="pill ' + tone + '">' + esc(c.pill || '') + '</span></div><div class="small muted">' + esc(c.cap || '') + '</div>';
    if (hero.value) h += '<div class="mhero"><div><div class="mhv ' + (hero.dtone === 'up' ? 'up' : hero.dtone === 'down' ? 'dn' : hero.tone === 'up' ? 'up' : hero.tone === 'down' ? 'dn' : '') + '">' + esc(hero.value) + '</div><div class="small muted">' + esc(hero.label || '') + (hero.delta ? ' · ' + esc(hero.delta) : '') + (hero.avg ? ' · average ' + esc(hero.avg) : '') + '</div></div>' + (V() && hero.series && hero.series.length > 3 ? spark(hero.series, 150, 44, 'var(--brand2)') : '') + '</div>';
    if (b.range) h += '<div class="small" style="margin-top:8px">' + (V() ? gauge(b.range.pos, esc(b.range.lo_t), esc(b.range.hi_t)) : esc(b.range.lo_t) + ' · now ' + num(b.range.now, 2) + ' · ' + esc(b.range.hi_t)) + '</div>';
    if (b.gauge) h += '<div class="mhero"><div><div class="mhv">' + esc(b.gauge.txt) + '</div><div class="small muted">' + esc(b.gauge.sub || '') + '</div></div></div>';
    if (b.kind === 'cot' && b.rows) h += b.rows.map(function (r) { return '<div class="crow"><span><b>' + esc(r.n) + '</b> <span class="muted small">' + esc(r.sub) + '</span></span>' + (V() ? gauge(r.pct, '', '', r.pct >= 90 || r.pct <= 10) : '<span class="small muted">net ' + num(r.net, 0) + ' · ' + sg(r.wk, 0) + ' wk</span>') + '<b>' + ord(r.pct) + '</b></div>'; }).join('') + '<div class="small muted">Percentile of the last 3 years: low = most short, high = crowded long</div>';
    else if (b.rows) h += b.rows.map(function (r) { var f = r.frac || 0; return '<div class="frow"><span><b>' + esc(r.n) + '</b> <span class="muted small">' + esc(r.sub || '') + '</span></span>' + (V() ? '<span class="fbar"><i class="' + (f < 0 ? 'neg' : 'pos') + '" style="width:' + Math.min(50, Math.abs(f) * 50) + '%;' + (f < 0 ? 'right:50%' : 'left:50%') + '"></i></span>' : '<span></span>') + '<b class="' + (r.tone === 'down' || f < 0 ? 'dn' : 'up') + '">' + esc(r.txt) + '</b></div>'; }).join('');
    if (b.heat && V()) h += '<div class="heatstrip">' + b.heat.map(function (v) { return '<i style="opacity:' + (0.15 + v * 0.85).toFixed(2) + '"></i>'; }).join('') + '</div><div class="small muted">Last 30 days, darker = higher risk</div>';
    if (b.lanes && b.lanes.length) h += b.lanes.map(function (l) { return '<div class="frow"><span>' + esc(l.n) + '</span>' + (V() ? '<span class="fbar"><i class="pos" style="left:0;width:' + Math.max(2, 100 - l.days / (b.span || 60) * 100) + '%"></i></span>' : '<span class="small muted">' + day(l.d) + '</span>') + '<b>' + (l.days === 0 ? 'today' : 'in ' + l.days + 'd') + '</b></div>'; }).join('');
    if (b.mini) h += '<div class="minis">' + b.mini.map(function (m) { return '<div><b class="' + (m.tone === 'up' ? 'up' : m.tone === 'down' ? 'dn' : '') + '">' + esc(m.b) + '</b><span>' + esc(m.s) + '</span></div>'; }).join('') + '</div>';
    if (b.note) h += '<div class="small muted" style="margin-top:6px">' + esc(b.note) + '</div>';
    if (b.notes) h += '<ul class="notes">' + b.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' + (b.notes_asof ? '<div class="small muted">Notes as of ' + day(b.notes_asof) + '</div>' : '');
    return h + (c._lock ? mlockHtml(c._lock) : '') + '<div class="mcf">' + (c.asof ? 'data to ' + day(c.asof) : '') + (c.stale ? ' · <b class="dn">stale</b>' : '') + '</div></div>';
  }
  // Macro: same layout as Meridian Admin, but only the composite number of each card. The breakdowns (countries, funds, each market, week by week, full calendars) stay in Admin.
  var MLOCK = { etf: 'Flows fund by fund', cot: 'Position and weekly change for each market', cb: 'Purchases and sales country by country', fed: 'Odds for every meeting', oilinv: 'Week-by-week stock changes', dxy: 'Analyst notes behind the move', jpy: 'Analyst notes and the intervention history', expiry: 'Every expiry and roll date', events: 'The full event calendar' };
  function mlim(c) {
    if (PLUS || ['cb', 'cot', 'etf'].indexOf(c.id) < 0) return c;   // 12 Dec: macro is nearly full on Pro; country, market and fund breakdowns are Premium Plus
    var b = JSON.parse(JSON.stringify(c.body || {})), o = {}, k, hid = false;
    if (c.id === 'cot' && b.rows) { var n = b.rows.filter(function (r) { return r.pct >= 90 || r.pct <= 10; }).length; b.hero = { value: n + ' of ' + b.rows.length, label: 'markets at an extreme: top or bottom 10% of 3 years', tone: n ? 'down' : '' }; }
    if (b.rows) { delete b.rows; hid = true; }
    if (b.lanes && b.lanes.length > 1) { b.note = 'Next: ' + b.lanes[0].n + ' · in ' + b.lanes[0].days + ' days'; b.lanes = null; hid = true; }
    if (b.notes) { delete b.notes; hid = true; }
    for (k in c) o[k] = c[k]; o.body = b; o._lock = hid ? (MLOCK[c.id] || 'The detail behind this number') : '';
    return o;
  }
  function mlockHtml(s) { if (PLUS) return ''; return '<div class="sxlock" style="margin:10px 0 0;padding:9px 12px"><span class="lk-i">🔒</span><div class="lk-t"><b>In ' + tierName() + '</b><span>' + esc(s) + '</span></div><button type="button" class="upbtn" data-up="' + esc(s) + '">Upgrade</button></div>'; }
  function macro() {
    var rg = M.rg || {}, fc = rg.fc || {}, cards = {}, all = M.macro || [], PAIRS = ['Gold', 'BTC', 'EUR/USD', 'Oil'], sel = ST.mpair || 'all';
    all.forEach(function (c) { cards[c.id] = c; });
    var b = '<div class="kv"><div><span>Risk backdrop</span><b>' + esc(rg.label || '–') + '</b></div><div><span>VIX</span><b>' + num(rg.vix, 1) + ' at close' + ' · ' + ord(rg.pct || 0) + ' pct</b></div><div><span>Financial conditions</span><b>' + esc(fc.label || '–') + (fc.v != null ? ' (' + sg(fc.v, 2) + ')' : '') + '</b></div>' + (rg.tp != null ? '<div><span>Term premium</span><b>' + num(rg.tp, 2) + '%' + (rg.tp_pct != null ? ' · ' + ord(rg.tp_pct) + ' pct' : '') + '</b></div>' : '') + '</div><div class="small muted" style="margin-top:8px">Same for every market.</div>';
    var asof = String(M.data_built || M.built || '').replace('T', ' ').slice(0, 16);
    var h = '<div class="cathead"><div><div class="eyebrow">Macro</div><h1>Macro</h1><div class="small muted">What funds, rates, liquidity and risk are doing' + (V() ? ', as bars' : '') + '. Tap a pair to focus on it.' + (asof ? ' Updated ' + esc(t1(utcMs(asof), { day: 1 }) || asof + ' UTC') + '.' : '') + '</div></div></div>';
    if (!all.length) { APP.innerHTML = h + card('', '', '<p class="muted">The macro cards are being rebuilt. Check back after the next update.</p>'); bind(); return; }
    h += '<div class="seg2" role="group" aria-label="Pair" style="margin-bottom:14px">' + [['all', 'All']].concat(PAIRS.map(function (x) { return [x, x]; })).map(function (x) { return '<button type="button" data-act="mpair" data-v="' + esc(x[0]) + '" aria-pressed="' + (sel === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>';
    // one reading per pair: how the cards that name it lean
    var tiles = (sel === 'all' ? PAIRS : [sel]).map(function (pr) {
      var vs = all.filter(function (c) { return !c.stale; }).map(function (c) { return (c.pv || {})[pr]; }).filter(Boolean), u = vs.filter(function (v) { return v === 'up'; }).length, d = vs.filter(function (v) { return v === 'down'; }).length, n = vs.length - u - d;
      var lab = u > d ? 'Readings lean up' : d > u ? 'Readings lean down' : 'Mixed', tc = u > d ? 'up' : d > u ? 'dn' : '';
      return '<div class="tile" style="padding:14px 16px"><div class="l">' + esc(pr) + '</div><div class="b ' + tc + '" style="font-size:20px">' + lab + '</div>' + (V() ? '<div style="display:flex;gap:3px;margin:8px 0 6px">' + vs.map(function (v) { return '<i style="flex:1;height:5px;border-radius:3px;background:' + (v === 'up' ? 'var(--up)' : v === 'down' ? 'var(--dn)' : '#E3A83C') + '"></i>'; }).join('') + '</div>' : '') + '<div class="d">' + u + ' up · ' + d + ' down · ' + n + ' neutral</div></div>';
    }).join('');
    h += '<div class="grid g4" style="margin-bottom:6px">' + tiles + '</div>' + card('Market backdrop', '', b);
    var any = false;
    MG.forEach(function (g, i) {
      var cs = g[2].map(function (id) { return cards[id]; }).filter(function (c) { return c && (sel === 'all' || (c.pairs || []).indexOf(sel) >= 0); }); if (!cs.length) return; any = true;
      var live = cs.filter(function (c) { return !c.stale; }), up = live.filter(function (c) { return c.v === 'up'; }).length, dn = live.filter(function (c) { return c.v === 'down'; }).length;
      h += '<div class="mgrp mgr"><div class="mgl"><span class="mgn">0' + (i + 1) + '</span><h2>' + esc(g[0]) + '</h2><div class="small muted">' + esc(g[1]) + '</div><div class="small" style="margin-top:12px"><b>' + live.length + '</b> live · <b class="up">' + up + '</b> up · <b class="dn">' + dn + '</b> down</div></div><div class="mgrid mg2">' + cs.map(function (c) { return mcard(mlim(c)); }).join('') + '</div></div>';
    });
    if (!any) h += card('', '', '<p class="muted">No cards for ' + esc(sel) + ' yet.</p>');
    var cb = (M.cb || []).map(function (c) { return '<div class="no"><span><b>' + esc(c.bank) + '</b> · ' + esc(c.ccy) + '</span><span>decision ' + day(c.decision) + ' · in ' + c.days + ' days</span></div>'; }).join('');
    APP.innerHTML = h + card('Central bank decisions', '', cb || '<p class="muted">None scheduled.</p>') + (RT ? '' : eventsCard(40)); bind();
  }

  // ---------- Week ahead (as on Meridian Admin) ----------
  function weekahead() {
    if (RT) return weekRT();
    var A = M.wa || {}; if (!A.events) { APP.innerHTML = card('Week ahead', '', '<p class="muted">Not built yet.</p>'); return; }
    var lk = function (l) { return l ? '<span class="chip ' + (/usable/.test(l.verdict || '') ? 'up' : '') + '">' + esc(l.verdict || '') + ' · r ' + sg(l.r, 2) + (l.r3 != null ? ' (3m ' + sg(l.r3, 2) + ')' : '') + '</span>' : ''; };
    var h = eventsCard(30) + earnCard();
    var cbk = ((A.rates || {}).central_banks || []).map(function (c) { return '<div class="tile"><div class="l">' + esc(c.bank) + '</div><div class="b">' + num((c.rate || {}).v, 2) + '%</div><div class="d">' + esc((c.rate || {}).d || '') + (c.c3m != null ? ' · ' + sg(c.c3m, 2) + ' pt in 3 months' : '') + '</div></div>'; }).join('');
    var gaps = ((A.rates || {}).gaps || []).map(function (g) { return '<div class="wa-row"><div><b>' + esc(g.pair) + '</b> · ' + esc(g.name) + '</div><div class="n">' + num((g.now || {}).v, 2) + ' pt <span class="muted small">' + day((g.now || {}).d) + '</span></div><div class="n ' + cls(g.c1m) + '">' + sg(g.c1m, 2) + ' 1m</div><div class="n ' + cls(g.c3m) + '">' + sg(g.c3m, 2) + ' 3m</div><div>' + lk(g.link) + '</div></div>'; }).join('');
    h += card('Central bank rates and rate gaps', 'Rate gaps between countries are one of the steadier links for currencies.', '<div class="grid g4" style="margin-bottom:14px">' + cbk + '</div>' + gaps);
    var L = A.liquidity || {}, parts = Object.keys(L.parts || {});
    h += card('Liquidity', esc(L.note || ''), '<div class="grid g4">' + parts.map(function (p) { var x = L.parts[p]; return '<div class="tile"><div class="l">' + esc(p) + '</div><div class="b">' + num((x.now || {}).v, 0) + '<small> ' + esc(x.unit || '') + '</small></div><div class="d"><span class="' + cls(x.c4w) + '">' + sg(x.c4w, 0) + '</span> in 4 weeks · <span class="' + cls(x.c13w) + '">' + sg(x.c13w, 0) + '</span> in 13 weeks</div></div>'; }).join('') + '</div>'
      + ((L.links || []).length ? '<div style="margin-top:12px">' + L.links.map(function (l) { return '<div class="no"><span>Net liquidity vs ' + esc(l.asset) + '</span><span>r ' + sg(l.r, 2) + ' · since ' + esc(l.since) + '</span></div>'; }).join('') + '</div>' : ''));
    var G = A.gold || {};
    if (G.price) h += card('Gold: what to watch', '', '<div class="grid g3">'
      + (G.real_yield_10y ? '<div class="tile"><div class="l">Real yield 10y</div><div class="b">' + num((G.real_yield_10y.now || {}).v, 2) + '%</div><div class="d">' + sg(G.real_yield_10y.c1m, 2) + ' pt 1m · ' + sg(G.real_yield_10y.c3m, 2) + ' pt 3m</div>' + lk(G.real_yield_10y.link) + '</div>' : '')
      + (G.dollar ? '<div class="tile"><div class="l">Dollar index</div><div class="b">' + num((G.dollar.now || {}).v, 2) + '</div><div class="d">' + pc(G.dollar.p1m) + ' 1m · ' + pc(G.dollar.p3m) + ' 3m</div>' + lk(G.dollar.link) + '</div>' : '')
      + (G.etf_flows ? '<div class="tile"><div class="l">' + esc(G.etf_flows.fund) + '</div><div class="b">' + num((G.etf_flows.tonnes || {}).v, 0) + '<small> t</small></div><div class="d">' + sg(G.etf_flows.c1m, 1) + ' t 1m · ' + sg(G.etf_flows.c3m, 1) + ' t 3m</div>' + lk(G.etf_flows.link) + '</div>' : '')
      + (G.positioning ? '<div class="tile"><div class="l">' + esc(G.positioning.group) + '</div><div class="b">' + num(G.positioning.net_pct_oi, 1) + '%</div><div class="d">net of open interest · ' + sg(G.positioning.week_change, 1) + ' on the week · ' + day(G.positioning.asof) + '</div></div>' : '')
      + (G.central_banks ? '<div class="tile"><div class="l">Official gold reserves</div><div class="b">' + num(G.central_banks.tonnes_now, 0) + '<small> t</small></div><div class="d">' + sg(G.central_banks.change_12m, 0) + ' t in 12 months · to ' + esc(G.central_banks.last_month) + '</div></div>' : '') + '</div>');
    var F = A.forex || {};
    if (F.positioning) h += card('Currencies: positioning', 'Hedge funds’ net futures position, % of open interest, ranked against 5 years.', F.positioning.map(function (p) { return '<div class="crow"><span><b>' + esc(p.ccy) + '</b> <span class="muted small">' + esc(p.group) + ' · ' + num(p.net_pct_oi, 1) + '% · ' + sg(p.week_change, 1) + ' wk</span></span>' + (V() ? gauge(p.pctile_5y, '', '', p.pctile_5y >= 90 || p.pctile_5y <= 10) : '<span></span>') + '<b>' + ord(p.pctile_5y) + '</b></div>'; }).join(''));
    var RX = (F.reactions || {}).rows || [];
    if (RX.length) { var as = Object.keys(RX[0]).filter(function (k) { return k !== 'event'; });
      h += card('How much markets react to each release', 'Move on release day compared with a normal day. Green = a real difference.', '<div class="tw"><table class="t"><thead><tr><th>Release</th>' + as.map(function (a) { return '<th class="n">' + esc(a) + '</th>'; }).join('') + '</tr></thead><tbody>' + RX.map(function (r) { return '<tr><td><b>' + esc(r.event) + '</b></td>' + as.map(function (a) { var x = r[a] || {}; return '<td class="n">' + (x.x != null ? '<span class="heat" style="background:' + (x.v === 'real' ? 'var(--upbg);color:var(--up)' : x.v === 'weak' ? 'rgba(227,168,60,.2)' : 'var(--nilbg)') + '">' + num(x.x, 2) + '×</span>' : '–') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'); }
    APP.innerHTML = h + '<p class="foot">' + esc(A.rule || '') + '</p>';
  }

  // ---------- Retail: calendar-and-headline pages in the style of FXStreet / Forex Factory (impact dots, currency tags, one clock) ----------
  var IMPC = ['', '#9AA7A5', '#E3A83C', '#D9772E'];
  function impOf(t) {
    t = String(t || '');
    if (/\b(fomc|fed (?:hikes?|cuts?|raises|holds|signals)|rate (?:decision|hikes?|cuts?)|cpi|nfp|non-?farm|payrolls?|gdp|intervention|ceasefire|tariffs?|sanctions?|opec|default|crash|plunge|bankruptcy|attack|war)\b/i.test(t)) return 3;
    if (/\b(inflation|yields?|jobs?|unemployment|pmi|retail sales|central bank|ecb|boj|boe|rba|rbnz|snb|boc|fed|oil|treasury|bonds?|dollar|euro|sterling|yen|gold|bitcoin|selloff|rally)\b/i.test(t)) return 2;
    return 1;
  }
  function impHtml(n) { return '<span title="' + ['', 'low', 'medium', 'high'][n] + ' impact" style="letter-spacing:2px;font-size:13px;white-space:nowrap;color:' + IMPC[n] + '">' + new Array(n + 1).join('●') + '<span style="color:var(--line)">' + new Array(4 - n).join('●') + '</span></span>'; }
  function ccyTags(t) {
    var M2 = [['USD', /dollar|\busd\b|\bfed\b|fed's|treasur|u\.s\./i], ['EUR', /\beur\b|euro\b|\becb\b/i], ['GBP', /pound|sterling|\bgbp\b|\bboe\b|bank of england/i], ['JPY', /\byen\b|\bjpy\b|\bboj\b/i], ['AUD', /aussie|\baud\b|\brba\b/i], ['NZD', /\bnzd\b|rbnz|kiwi/i], ['CAD', /\bcad\b|canadian|\bboc\b|loonie/i], ['CHF', /swiss|\bchf\b|\bsnb\b/i],
      ['Gold', /\bgold\b|xau/i], ['Silver', /silver|xag/i], ['Oil', /\boil\b|crude|wti|brent|opec/i], ['BTC', /bitcoin|\bbtc\b/i], ['Stocks', /nasdaq|s&p|\bdow\b|equities|\bstocks?\b/i]], r = [];
    M2.forEach(function (m) { if (r.length < 3 && m[1].test(t)) r.push(m[0]); }); return r;
  }
  function tagHtml(a) { return a.map(function (x) { return '<span style="font-size:10.5px;font-weight:700;padding:2px 6px;border-radius:5px;background:var(--line);color:var(--ink);margin-right:4px">' + esc(x) + '</span>'; }).join(''); }
  function fxRow(x) { var im = impOf(x.title);
    return '<a class="hline" href="' + esc(x.url) + '" target="_blank" rel="noopener" style="display:grid;grid-template-columns:70px 52px 150px 1fr auto;gap:10px;align-items:center"><span class="small muted">' + ago(x.t) + '</span>' + impHtml(im) + '<span>' + tagHtml(ccyTags(x.title)) + '</span><span class="ht">' + esc(x.title) + '</span><span class="hs">' + esc(x.source || '') + '</span></a>'; }
  function calRows(list) {
    var by = {}, ord2 = []; list.forEach(function (e) { if (!by[e.day]) { by[e.day] = []; ord2.push(e.day); } by[e.day].push(e); });
    return ord2.map(function (d) { return '<div style="font-weight:700;font-size:12.5px;letter-spacing:.04em;text-transform:uppercase;color:var(--mute);margin:14px 0 2px">' + esc(d) + '</div>' + by[d].map(function (e) { var n = { high: 3, medium: 2, low: 1 }[e.impact] || 1;
      return '<div class="calr" style="display:grid;grid-template-columns:88px 48px 52px 1fr auto;gap:10px;align-items:center;padding:9px 0;border-top:1px solid var(--line)' + (e.done ? ';opacity:.6' : '') + '"><span class="small">' + te(e) + '</span><span>' + tagHtml([e.ccy]) + '</span>' + impHtml(n)
        + '<span><b>' + esc(e.event) + '</b><div class="small muted">forecast ' + esc(e.fcst || '–') + ' · previous ' + esc(e.prev || '–') + '</div></span><span class="small">' + (e.actual ? 'actual <b>' + esc(e.actual) + '</b>' : e.done ? '' : '<span class="muted">to come</span>') + '</span></div>'; }).join(''); }).join('');
  }
  function movers(list, n, ev) {
    var mx = Math.max.apply(null, list.map(function (s) { return Math.abs(s.d1 || 0); }).concat([0.1]));
    return list.slice(0, n).map(function (s) { var v = s.d1 || 0, w = Math.abs(v) / mx * 50;
      return '<a href="#m/' + s.k + '" style="display:grid;grid-template-columns:150px 1fr 70px;gap:10px;align-items:center;padding:6px 0;color:inherit;text-decoration:none"><span class="small"><b>' + esc(s.n) + '</b></span><span style="position:relative;height:12px;background:var(--line);border-radius:6px;display:block"><i style="position:absolute;top:0;height:100%;border-radius:6px;background:' + (v >= 0 ? UP : DN) + ';width:' + w.toFixed(1) + '%;' + (v >= 0 ? 'left:50%' : 'right:50%') + '"></i></span><b class="small ' + cls(v) + '" style="text-align:right">' + pc(v, 2) + '</b></a>'; }).join('');
  }
  function newsRT(cat, ev, hd) {
    var Hh = hd.filter(function (x) { return cat === 'all' || x.c === cat; }).slice().sort(function (a, b) { return String(b.t).localeCompare(String(a.t)); });
    var E = ev.filter(function (x) { return (cat === 'all' || x.c === cat) && Math.abs(x.move || 0) >= 0.5; }).sort(function (a, b) { return (b.z || 0) - (a.z || 0); }).slice(0, 6);
    var hi = Hh.filter(function (x) { return impOf(x.title) === 3; }).slice(0, 8), up = (M.events || []).filter(function (e) { return !e.done; }).slice(0, 6);
    var title = (NCAT.filter(function (c) { return c[0] === cat; })[0] || [0, 'News'])[1];
    var h = '<div class="cathead"><div><div class="eyebrow">Market news</div><h1>' + esc(title.replace('All news', 'Market news')) + '</h1><div class="small muted">Headlines from FXStreet, Investing.com, CNBC and others, tagged by currency and how much they usually matter. Times show US Eastern first, then your own region. Updated ' + esc(t1(utcMs((window.__MXN || {}).updated), { day: 1 }) || String((window.__MXN || {}).updated || '').replace('T', ' ').slice(0, 16) + ' UTC') + '.</div></div></div>';
    h += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(420px,100%),1fr));gap:18px">';
    h += '<section class="card" style="margin:0">' + sect('⚡', 'i2', 'Moving now', 'The biggest unusual moves. The bar shows how many times a normal move for this time of day.')
      + (E.length ? E.map(function (x) { return '<a href="#news/' + cat + '/' + x.i + '" style="display:grid;grid-template-columns:1fr 84px 70px;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line);color:inherit;text-decoration:none"><span><b>' + esc(x.asset) + '</b><div class="small muted">' + esc(x.window) + ' · ' + tn(x.time) + '</div></span><span style="height:10px;border-radius:5px;background:var(--line);display:block;overflow:hidden"><i style="display:block;height:100%;width:' + Math.min(100, (x.z || 0) / 6 * 100) + '%;background:' + (x.move >= 0 ? UP : DN) + '"></i></span><b class="' + cls(x.move) + '" style="text-align:right">' + pc(x.move, 2) + '</b></a>'; }).join('') : '<p class="muted">No unusual moves in this category.</p>') + '</section>';
    h += '<section class="card" style="margin:0">' + sect('◷', 'i4', 'Economic calendar', 'Next events. Dots show how much a release usually matters.') + (up.length ? calRows(up) : '<p class="muted">No events listed.</p>') + '<p style="margin:12px 0 0"><a class="lnk" href="#week">Full week ahead →</a></p></section></div>';
    h += '<section class="card" style="margin-top:18px">' + sect('★', 'i1', 'High-impact headlines', hi.length + ' that name a central bank, inflation, jobs, tariffs, sanctions or a similar driver') + (hi.map(fxRow).join('') || '<p class="muted">Nothing high-impact in this category right now.</p>') + '</section>';
    h += '<section class="card" style="margin-top:18px">' + sect('✎', 'i3', 'Latest headlines', Hh.length + ' · links open the original source') + (Hh.slice(0, 40).map(fxRow).join('') || '<p class="muted">No headlines.</p>')
      + lockRow(['Unusual moves as they happen, sized against a normal move', 'The full headline feed by market']) + '</section>';
    APP.innerHTML = h; bind();
  }
  // Institution news: company events from SEC 8-K filings and who reports next
  function cnFill() {
    var box = document.getElementById('cnbox'); if (!box) return;
    if (window.__MXPUB) { box.innerHTML = '<section class="card">' + sect('🔒', 'i3', 'Company news and filings', 'Members only.') + '</section>'; return; }
    if (!window.__MXCN) { if (!cnFill.l) { cnFill.l = 1; load(BASE + 'cnews.js', function () { cnFill.l = 0; if (document.getElementById('cnbox')) cnFill(); }); } return; }
    var C = window.__MXCN, K = C.counts || {};
    function tile(l, b, d, c) { return '<div class="sxt ' + (c || '') + '"><div class="l">' + l + '</div><div class="b">' + b + '</div><div class="d">' + d + '</div></div>'; }
    var lab = { 'executive/director change': 'Executive change', 'major agreement': 'Major agreement', 'acquisition/sale completed': 'Deal completed', 'restructuring/layoffs': 'Restructuring', 'delisting notice': 'Delisting notice', 'impairment': 'Write-down', 'auditor change': 'Auditor change', 'past results unreliable': 'Results unreliable', 'new debt': 'New debt' };
    var h = '<section class="card">' + sect('▤', 'i2', 'Company news and filings', 'What US companies told the SEC in the 7 days to ' + day(C.asof) + ' (8-K filings), and who reports next. Counts and a short list; the full feed is in Meridian Pro Premium Plus.')
      + '<div class="sxg">' + tile('Filings, 7 days', C.n_filings, 'from ' + C.n_cos + ' companies')
      + tile('Results released', K.results || 0, (K['guidance/presentation'] || 0) + ' guidance or investor presentations')
      + tile('Executive changes', K['executive/director change'] || 0, 'officers and directors joining or leaving')
      + tile('Deals and restructurings', (K['acquisition/sale completed'] || 0) + (K['restructuring/layoffs'] || 0) + (K['delisting notice'] || 0), (K['acquisition/sale completed'] || 0) + ' completed · ' + (K['restructuring/layoffs'] || 0) + ' restructuring · ' + (K['delisting notice'] || 0) + ' delisting notices', (K['delisting notice'] || 0) ? 'dn' : '')
      + tile('Reporting in 10 days', C.earn_n, 'US companies with an earnings date') + '</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(340px,100%),1fr));gap:22px;margin-top:14px"><div><h4 class="nsec" style="margin-top:0">Reporting next (largest first)</h4>'
      + C.earn.slice(0, 10).map(function (x) { return '<a style="display:flex;justify-content:space-between;gap:14px;padding:8px 0;border-top:1px solid var(--line);color:inherit;text-decoration:none" href="#stocks/' + encodeURIComponent(x.t) + '"><span><b>' + esc(x.t) + '</b> <span class="muted small">' + esc(x.n) + '</span></span><span class="small muted" style="text-align:right;white-space:nowrap">' + day(x.d) + '</span></a>'; }).join('')
      + '</div><div><h4 class="nsec" style="margin-top:0">Notable filings (largest companies first)</h4>'
      + C.notable.slice(0, 10).map(function (x) { return '<a style="display:flex;justify-content:space-between;gap:14px;padding:8px 0;border-top:1px solid var(--line);color:inherit;text-decoration:none" href="#stocks/' + encodeURIComponent(x.t) + '"><span><b>' + esc(x.t) + '</b> <span class="muted small">' + esc(x.n) + '</span>' + (x.h ? '<span class="small" style="display:block;margin-top:2px">' + esc(x.h) + '</span>' : '') + '</span><span class="small muted" style="text-align:right;white-space:nowrap">' + x.k.map(function (k) { return lab[k] || k; }).join(', ') + ' · ' + day(x.d) + '</span></a>'; }).join('') + '</div></div>'
      + ((C.sums && C.sums.length) ? '<h4 class="nsec">What the latest filings say <span class="muted small" style="font-weight:400">· short summaries; every number checked against the filing</span></h4>' + C.sums.slice(0, 8).map(function (x) { return '<a style="display:block;padding:9px 0;border-top:1px solid var(--line);color:inherit;text-decoration:none" href="#stocks/' + encodeURIComponent(x.t) + '"><div style="display:flex;justify-content:space-between;gap:14px"><span><b>' + esc(x.t) + '</b> ' + esc(x.h || '') + '</span><span class="small muted" style="white-space:nowrap">' + day(x.d) + '</span></div><div class="small muted" style="margin-top:3px">' + esc(x.w || '') + '</div></a>'; }).join('') + '<p class="small muted" style="margin-top:8px">Written by AI from SEC filings, then checked: any summary with a number not found in the filing is not shown. Educational, not advice.</p>' : '')
      + lockRow(['Every filing with its SEC link', 'Full earnings calendar with expected moves and consensus', 'Filing alerts by ticker and sector', 'Insider and holder changes behind each filing']) + '</section>';
    box.innerHTML = h; bind();
  }
  // Retail week ahead: a calendar first, then the few things that move currencies and gold
  function weekRT() {
    var A = M.wa || {}; if (!A.events) { APP.innerHTML = card('Week ahead', '', '<p class="muted">Not built yet.</p>'); return; }
    var ev = (M.events || []).slice(), up = ev.filter(function (e) { return !e.done; }), hi = up.filter(function (e) { return e.impact === 'high'; });
    var h = '<div class="cathead"><div><div class="eyebrow">Headlines</div><h1>Week ahead</h1><div class="small muted">What is scheduled, in US Eastern time with your own region below (days are grouped by your region), and how much each release usually matters. Dots: ●●● high, ●● medium, ● low.</div></div></div>';
    var DD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MM = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], strip = '';
    for (var i = 0; i < 7; i++) { var dd = new Date(Date.now() + 6 * 36e5 + i * 864e5), lb = DD[dd.getUTCDay()] + ' ' + dd.getUTCDate() + ' ' + MM[dd.getUTCMonth()], es = ev.filter(function (e) { return e.day === lb; }), top = es.reduce(function (a, e) { return Math.max(a, { high: 3, medium: 2, low: 1 }[e.impact] || 1); }, 0);
      strip += '<div style="padding:12px;border-radius:12px;background:var(--panel);border:1px solid var(--line);text-align:center"><div class="small muted">' + DD[dd.getUTCDay()] + '</div><div style="font-size:20px;font-weight:700">' + dd.getUTCDate() + '</div><div class="small">' + (es.length ? es.length + ' event' + (es.length > 1 ? 's' : '') : '<span class="muted">quiet</span>') + '</div><div style="margin-top:4px">' + (top ? impHtml(top) : '') + '</div></div>'; }
    h += '<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:10px;margin-bottom:18px">' + strip + '</div>';
    if (hi.length) h += '<div class="start" style="margin-bottom:18px"><b>Biggest this week:</b> ' + hi.map(function (e) { return esc(e.event) + ' (' + esc(e.day) + ')'; }).join(' · ') + '. Many traders trade smaller or wait around these.</div>';
    h += '<section class="card">' + sect('◷', 'i4', 'Economic calendar', 'Past events are dimmed and show the actual number.') + calRows(ev) + '</section>';
    var cbk = ((A.rates || {}).central_banks || []).map(function (c) { var ch = c.c3m; return '<div class="tile"><div class="l">' + esc(c.bank.replace(' (effective)', '')) + '</div><div class="b">' + num((c.rate || {}).v, 2) + '%</div><div class="d">' + (ch == null ? '' : '<b class="' + (ch > 0 ? 'up' : ch < 0 ? 'dn' : '') + '">' + (ch > 0.01 ? '▲ raised' : ch < -0.01 ? '▼ cut' : '■ steady') + '</b> ' + sg(ch, 2) + ' pt in 3 months') + '</div></div>'; }).join('');
    h += card('Central bank rates', 'Higher rates usually support a currency. The next decisions are in the calendar above.', '<div class="grid g4">' + cbk + '</div>' );
    var G = A.gold || {};
    if (G.price) h += card('Gold: what to watch', 'Gold has usually moved against the dollar and against real yields (what bonds pay after inflation).', '<div class="grid g3">'
      + (G.real_yield_10y ? '<div class="tile"><div class="l">Real yield 10y</div><div class="b">' + num((G.real_yield_10y.now || {}).v, 2) + '%</div><div class="d">' + sg(G.real_yield_10y.c1m, 2) + ' pt in a month</div></div>' : '')
      + (G.dollar ? '<div class="tile"><div class="l">Dollar index</div><div class="b">' + num((G.dollar.now || {}).v, 2) + '</div><div class="d">' + pc(G.dollar.p1m) + ' in a month</div></div>' : '')
      + (G.etf_flows ? '<div class="tile"><div class="l">' + esc(G.etf_flows.fund) + ' holdings</div><div class="b">' + num((G.etf_flows.tonnes || {}).v, 0) + '<small> t</small></div><div class="d">' + sg(G.etf_flows.c1m, 1) + ' t in a month</div></div>' : '') + '</div>');
    var RX = ((A.forex || {}).reactions || {}).rows || [];
    if (RX.length) { var as = Object.keys(RX[0]).filter(function (k) { return k !== 'event'; });
      h += card('Which releases move which markets', 'Move on release day against a normal day. 1.5× or more means the release really matters for that market.', '<div class="tw"><table class="t"><thead><tr><th>Release</th>' + as.map(function (a) { return '<th class="n">' + esc(a) + '</th>'; }).join('') + '</tr></thead><tbody>' + RX.map(function (r) { return '<tr><td><b>' + esc(r.event) + '</b></td>' + as.map(function (a) { var x = r[a] || {}; return '<td class="n">' + (x.x != null ? '<span class="heat" style="background:' + (x.v === 'real' ? 'rgba(46,156,143,.35)' : x.v === 'weak' ? 'rgba(227,168,60,.2)' : 'transparent') + '">' + num(x.x, 2) + '×</span>' : '–') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'); }
    APP.innerHTML = h + '<p class="foot">These are how things moved before. Not forecasts, not trade advice.</p>'; bind();
  }
  // Retail today: mood, who moved, what is next, top headlines, a 30-second routine
  function todayRT() {
    var rg = M.rg || {}, fc = rg.fc || {}, all = M.markets || [], ch = M.changes || {}, DD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MM = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], bd = new Date(Date.now() + 6 * 36e5);
    var mv = all.filter(function (s) { return s.d1 != null; }).sort(function (a, b) { return Math.abs(b.d1) - Math.abs(a.d1); }), upn = all.filter(function (s) { return (s.tr || {}).state === 'up'; }).length, dnn = all.filter(function (s) { return (s.tr || {}).state === 'down'; }).length, flat = all.length - upn - dnn;
    var jump = all.filter(function (s) { return s.wd; }).sort(function (a, b) { return b.wd.pct - a.wd.pct; }).slice(0, 3);
    var h = '<div class="cathead"><div><div class="eyebrow">' + DD[bd.getUTCDay()] + ' ' + bd.getUTCDate() + ' ' + MM[bd.getUTCMonth()] + '</div><h1>Today</h1><div class="small muted">Everything below is in plain words. Click any market to open it.</div></div></div>';
    h += '<div class="grid g4" style="margin-bottom:18px"><div class="pt p2"><div class="l">Market mood</div><div class="b">' + esc(rg.label || '–') + '</div><div class="d">Fear index (VIX) ' + num(rg.vix, 1) + ' at close' + '</div>' + gauge(rg.pct || 0, 'calm', 'stressed', (rg.pct || 0) >= 80) + '</div>'
      + '<div class="pt p4"><div class="l">Money conditions</div><div class="b">' + esc(fc.label || '–') + '</div><div class="d">Credit ' + esc(fc.credit || '–') + '</div></div>'
      + '<div class="pt p3"><div class="l">Trends today</div><div class="b">' + upn + ' up · ' + dnn + ' down</div><div style="display:flex;height:10px;border-radius:5px;overflow:hidden;margin-top:8px"><i style="background:' + UP + ';width:' + upn / all.length * 100 + '%"></i><i style="background:var(--line);width:' + flat / all.length * 100 + '%"></i><i style="background:' + DN + ';width:' + dnn / all.length * 100 + '%"></i></div><div class="d">' + flat + ' flat, of ' + all.length + ' markets</div></div>'
      + '<div class="pt p1"><div class="l">Jumpiest right now</div>' + jump.map(function (s) { return '<a href="#m/' + s.k + '" class="small" style="display:block;color:inherit"><b>' + esc(s.n) + '</b> ' + s.wd.pct + '/100</a>'; }).join('') + '</div></div>';
    h += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(440px,100%),1fr));gap:18px;margin-bottom:18px"><section class="card" style="margin:0">' + sect('▲', 'i1', 'Who moved most', 'Last day, biggest changes first. Right of centre = up, left = down.') + movers(mv, 9) + '<p style="margin:10px 0 0"><a class="lnk" href="#glance">All markets →</a></p></section>'
      + '<section class="card" style="margin:0">' + sect('◷', 'i4', 'Next up', 'US Eastern time, with your own region below.') + calRows((M.events || []).filter(function (e) { return !e.done; }).slice(0, 5)) + '<p style="margin:10px 0 0"><a class="lnk" href="#week">Full week ahead →</a></p></section></div>';
    if (!window.__MXN) { if (!todayRT.l) { todayRT.l = 1; load(BASE + 'news.js', function () { todayRT.l = 0; if ((location.hash || '#today') === '#today') today(); }); } }
    else { var hl = (window.__MXN.headlines || []).map(function (x) { return x; }).sort(function (a, b) { return String(b.t).localeCompare(String(a.t)); }).sort(function (a, b) { return impOf(b.title) - impOf(a.title); }).slice(0, 6);
      h += '<section class="card">' + sect('★', 'i3', 'Headlines that matter', 'The highest-impact news of the day.') + hl.map(fxRow).join('') + '<p style="margin:10px 0 0"><a class="lnk" href="#news">All news →</a></p></section>'; }
    if (V()) h += '<section class="card">' + sect('◉', 'i2', 'Market map', 'Every market by how stretched it is (left to right) and how jumpy (bottom to top). Colour = trend. Click a dot to open it.') + mapChart(all) + '</section>';
    h += '<section class="card">' + sect('✓', 'i4', 'Your 30-second routine', 'Before any trade.') + '<div class="grid g3"><div class="tile"><div class="l">1 · Mood</div><div class="d">Is the market calm or stressed? On stressed days many traders trade smaller.</div></div><div class="tile"><div class="l">2 · Next event</div><div class="d">Is a big release close? Many wait until it has passed.</div></div><div class="tile"><div class="l">3 · Size</div><div class="d">Let your stop set the size so one loss stays small. <a class="lnk" href="#size">Position size →</a></div></div></div></section>';
    if (ch.items && ch.items.length) h += '<section class="card"><details><summary style="cursor:pointer;font-weight:700">What changed since the last data day (' + (changesList(ch.items).split('class="no"').length - 1) + ' markets)</summary><div style="margin-top:10px">' + changesList(ch.items) + '</div></details></section>';
    APP.innerHTML = h; bind();
  }

  // ---------- News: categories in the menu, stories, detail ----------
  function ncat(text) {
    var t = String(text || '').toLowerCase();
    if (/gold|silver|copper|platinum|xau/.test(t)) return 'metals'; if (/oil|crude|wti|brent|opec|natural gas|eia/.test(t)) return 'energy';
    if (/bitcoin|btc|crypto|ether/.test(t)) return 'crypto'; if (/\bfed\b|ecb|boj|boe|rate|yield|treasury|bond|inflation|cpi|ppi|hike|cut/.test(t)) return 'rates';
    if (/eur|usd|yen|jpy|gbp|dollar|aud|cad|chf|rupee|yuan|fx|forex|sterling/.test(t)) return 'fx'; if (/dow|s&p|nasdaq|russell|stocks|equit|dax|ftse|nikkei|hang seng|germany 40|uk 100|index/.test(t)) return 'indices';
    return 'all';
  }
  function ago(t) { var d = (Date.now() - new Date(String(t).replace(' ', 'T') + (/Z|\+/.test(String(t)) ? '' : 'Z')).getTime()) / 60000; if (!isFinite(d)) return ''; return d < 60 ? Math.round(d) + ' min ago' : d < 1440 ? Math.round(d / 60) + ' h ago' : Math.round(d / 1440) + ' d ago'; }
  function storyHead(x) { var w = { '1 hour': 'in an hour', '15 min': 'in 15 minutes' }[x.window] || ('in ' + x.window); return x.asset + (x.move >= 0 ? ' rises ' : ' falls ') + num(Math.abs(x.move), 2) + '% ' + w; }
  function alsoMoving(f) { var m = /Moving too: (.*?)\. /.exec(f || ''); if (!m) return []; return m[1].split(', ').map(function (p) { var mm = /^(.*) ([+-]?[\d.]+)%$/.exec(p.trim()); return mm ? [mm[1], +mm[2]] : null; }).filter(Boolean); }
  function ntag(c) { return '<span class="ntag" style="background:' + NC_COL[c] + '">' + (NCAT.filter(function (x) { return x[0] === c; })[0] || [0, 'Markets'])[1].replace('All news', 'Markets') + '</span>'; }
  function hline(x) { return '<a class="hline" href="' + esc(x.url) + '" target="_blank" rel="noopener"><span class="ntag" style="background:' + NC_COL[x.c] + '"></span><span class="ht">' + esc(x.title) + '</span><span class="hs">' + esc(x.source || '') + ' · ' + ago(x.t) + '</span></a>'; }
  function news(cat, id) {
    if (!window.__MXN) { APP.innerHTML = '<p>Loading news…</p>'; load(BASE + 'news.js', function () { news(cat, id); renderNav('news', cat, id); }); return; }
    var N = window.__MXN, ev = (N.events || []).map(function (x, i) { return Object.assign({ i: i, c: ncat(x.asset) }, x); }), hd = (N.headlines || []).map(function (x, i) { return Object.assign({ i: i, c: ncat(x.title) }, x); });
    cat = cat || 'all'; var cnt = { all: ev.length + hd.length }; ev.concat(hd).forEach(function (x) { if (x.c !== 'all') cnt[x.c] = (cnt[x.c] || 0) + 1; }); window.__NCNT = cnt;
    if (id != null && ev[id]) {
      var x = ev[id], am = alsoMoving(x.flash), rel = hd.filter(function (hh) { return hh.c === x.c; }).slice(0, 6);
      APP.innerHTML = '<section class="hero"><div class="hero-top">' + ntag(x.c) + '<h1 style="margin-top:10px">' + esc(storyHead(x)) + '</h1><div class="muted small" style="margin-top:6px">' + tn(x.time) + '</div></div><div class="hero-body">'
        + '<div class="ptiles"><div class="pt ' + (x.move >= 0 ? 'p4' : 'p1') + '"><div class="l">Move</div><div class="b">' + pc(x.move, 2) + '</div><div class="d">over ' + esc(x.window) + '</div></div><div class="pt p3"><div class="l">Size</div><div class="b">' + num(x.z, 1) + '× usual</div><div class="d">for this time of day</div></div><div class="pt p2"><div class="l">Also moving</div><div class="b">' + am.length + '</div><div class="d">markets in the same window</div></div><div class="pt p4"><div class="l">Data release</div><div class="b">' + (/No major data release/.test(x.flash || '') ? 'None' : 'Yes') + '</div><div class="d">in the last hour</div></div></div>'
        + '<p class="read" style="color:var(--ink);margin-top:16px">' + esc((x.flash || '').replace(/ Data only\. Not trade advice\./, '')) + '</p>'
        + (am.length ? '<h4 class="nsec">Also moving</h4><div class="chips">' + am.map(function (a) { return '<span class="pill ' + cls(a[1]) + '">' + esc(a[0]) + ' ' + pc(a[1], 2) + '</span>'; }).join('') + '</div>' : '')
        + ((x.causes || []).length ? '<h4 class="nsec">Likely causes found in the data</h4>' + x.causes.map(function (c) { return '<div class="cause"><span class="ctype">' + esc(c.type || 'news') + '</span>' + esc(c.text) + '</div>'; }).join('') : '')
        + (rel.length ? '<h4 class="nsec">Related headlines</h4>' + rel.map(hline).join('') : '') + '<p class="foot">Data only. Not trade advice.</p><a class="lnk" href="#news/' + cat + '">← Back to news</a></div></section>';
      return;
    }
    if (RT) { newsRT(cat, ev, hd); return; }
    var UD = {}; (M.markets || []).forEach(function (m) { if (m.trd && m.trd.usual > 0) UD[m.n] = m.trd.usual; });
    var E = ev.filter(function (x) { return (cat === 'all' || x.c === cat) && Math.abs(x.move || 0) >= (UD[x.asset] || 0.5); }), Hh = hd.filter(function (x) { return cat === 'all' || x.c === cat; });
    var top = E.slice().sort(function (a, b) { return (b.z || 0) - (a.z || 0); })[0], h = '';
    h += '<div class="cathead"><div><div class="eyebrow">News</div><h1>' + esc((NCAT.filter(function (c) { return c[0] === cat; })[0] || [0, 'News'])[1]) + '</h1><div class="small muted">Noteworthy headlines first, then only the moves that are bigger than a market’s average daily move (small moves are left out), then regular headlines from news portals split into noteworthy and regular. Updated ' + esc(t1(utcMs(N.updated), { day: 1 }) || String(N.updated || '').replace('T', ' ').slice(0, 16) + ' UTC') + '. Categories are in the menu.</div></div></div>';
    h += '<!--NW-->'; if (cat === 'all') h += '<div id="cnbox"></div>';
    if (top) h += '<a class="topstory" href="#news/' + cat + '/' + top.i + '">' + ntag(top.c) + '<div class="tsh">' + esc(storyHead(top)) + '</div><div class="tss">' + esc((top.flash || '').split('. Moving too')[0]) + '.</div><div class="tsm"><span class="pill ' + cls(top.move) + '">' + pc(top.move, 2) + '</span><span class="pill">' + num(top.z, 1) + '× usual</span><span class="muted small">' + tn(top.time) + '</span></div></a>';
    h += '<div class="ngrid">' + E.filter(function (x) { return x !== top; }).map(function (x) {
      var am = alsoMoving(x.flash).slice(0, 3);
      return '<a class="story ' + (x.move >= 0 ? 'up' : 'dn') + '" href="#news/' + cat + '/' + x.i + '"><div class="stt">' + ntag(x.c) + '<span class="muted small">' + tn(x.time) + '</span></div><div class="sth">' + esc(storyHead(x)) + '</div>'
        + '<div class="szm"><span>' + num(x.z, 1) + '× usual move</span><span class="szb"><i style="width:' + Math.min(100, (x.z || 0) / 6 * 100) + '%"></i></span></div>'
        + ((x.causes || [])[0] ? '<div class="small muted">' + esc(x.causes[0].text) + '</div>' : '') + (am.length ? '<div class="chips">' + am.map(function (a) { return '<span class="pill ' + cls(a[1]) + '">' + esc(a[0]) + ' ' + pc(a[1], 2) + '</span>'; }).join('') + '</div>' : '') + '</a>';
    }).join('') + '</div>';
    if (!E.length) h += '<p class="muted">No move bigger than the market’s average day in this category recently.</p>';
    var why = {}, cz = {}; ev.forEach(function (x) { (x.causes || []).forEach(function (c) { cz[String(c.text || '').toLowerCase()] = x.asset; }); });
    var KW = /\b(fomc|fed|rate hikes?|rate cuts?|hike|cpi|inflation|payrolls?|nfp|jobs report|jobs|unemployment|gdp|central bank|ecb|boj|boe|boc|rba|snb|opec|tariffs?|sanctions?|ceasefire|de-escalation|default|crash|plunge|liquidation|shutdown|intervention|bankruptcy|yields?|treasury)\b/i;
    function noteOf(x) { var r = []; var lc = String(x.title || '').toLowerCase(); var m = KW.exec(x.title || ''); if (m) r.push(m[1].toLowerCase()); return r; }
    var NW = [], RG = []; Hh.forEach(function (x) { var r = noteOf(x); if (r.length) { x.nr = r; NW.push(x); } else RG.push(x); });
    function nline(x) { return hline(x).replace('</span><span class="hs">', ' <em class="why">' + esc(x.nr.join(' · ')) + '</em></span><span class="hs">'); }
    var nws = '<section class="card" style="margin-bottom:18px">' + sect('★', 'i3', 'Noteworthy headlines', NW.length + ' of ' + Hh.length + ' · they name a central bank, inflation, jobs, GDP, tariffs, sanctions or a similar market driver') + (NW.slice(0, 14).map(nline).join('') || '<p class="muted">Nothing stands out in this category.</p>') + '</section>';
    APP.innerHTML = h.replace('<!--NW-->', nws) + '<section class="card" style="margin-top:18px">' + sect('✎', 'i3', 'Regular headlines', RG.length + ' · links open the original source') + (RG.map(hline).join('') || '<p class="muted">No other headlines.</p>') + '</section>';
    cnFill();
  }

  // ---------- Evidence ----------
  function stripChart(T, ehz) {
    var ms = Object.keys(T.methods || {}), rows = ms.map(function (m) { var hz = mhz(m, ehz), g = (T.grid || {})[hz] || {}, pts = [];
      Object.keys(g).forEach(function (k) { var c = g[k][m]; if (c) pts.push({ k: k, v: c[0], e: c[1] }); }); return { m: m, pts: pts }; }).filter(function (r) { return r.pts.length; });
    var Wd = 1100, rh = 26, H = rows.length * rh + 40, lw = 300, X = function (e) { return lw + (Math.max(-20, Math.min(20, e)) + 20) / 40 * (Wd - lw - 20); };
    var col = { holds: 'var(--up)', faded: 'var(--dn)', weak: '#E3A83C', none: 'var(--nil)' }, seed = 1, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    var g = '<line x1="' + X(0) + '" x2="' + X(0) + '" y1="10" y2="' + (H - 24) + '" stroke="var(--ink)" opacity=".3"/>' + [-20, -10, 10, 20].map(function (v) { return '<line x1="' + X(v) + '" x2="' + X(v) + '" y1="10" y2="' + (H - 24) + '" stroke="var(--line)"/><text x="' + X(v) + '" y="' + (H - 8) + '" text-anchor="middle">' + sg(v, 0) + ' pts</text>'; }).join('') + '<text x="' + X(0) + '" y="' + (H - 8) + '" text-anchor="middle">chance</text>';
    rows.forEach(function (r, i) { var y = 20 + i * rh; g += '<text x="0" y="' + (y + 4) + '" style="font-size:12px;fill:var(--soft)">' + esc(T.methods[r.m].name) + '</text>' + r.pts.map(function (p) { return '<circle cx="' + X(p.e) + '" cy="' + (y + (rnd() - 0.5) * 9) + '" r="' + (p.v === 'holds' ? 5.5 : 3.6) + '" fill="' + col[p.v] + '" opacity="' + (p.v === 'none' ? .45 : .9) + '"><title>' + esc((MK[p.k] || {}).n || p.k) + ': ' + sg(p.e, 1) + ' pts, ' + p.v + '</title></circle>'; }).join(''); });
    return '<svg viewBox="0 0 ' + Wd + ' ' + H + '" width="100%" role="img" aria-label="Edge of every method on every market">' + g + '</svg><div class="legend"><span><i style="background:var(--up)"></i>Holds</span><span><i style="background:#E3A83C"></i>Weak</span><span><i style="background:var(--dn)"></i>Faded after 2015</span><span><i style="background:var(--nil)"></i>No edge</span></div>';
  }

  // ---------- Evidence: company and positioning tests, set against published research ----------
  var LIT = {
    pead: [['Martineau (2022), Critical Finance Review', 'https://econpapers.repec.org/RePEc:now:jnlcfr:104.00000122'], ['UCLA Anderson review of the debate', 'https://anderson-review.ucla.edu/is-post-earnings-announcement-drift-a-thing-again']],
    cot: [['Sanders, Irwin and Merrin (2009)', 'https://ageconsearch.umn.edu/record/54547/files/JARE_Aug09__04R_pp276-296.pdf']],
    ins: [['Cohen, Malloy and Pomorski (2012), Journal of Finance', 'https://www.nber.org/papers/w16454']],
    rv2: [['Analyst forecast revisions and later returns', 'https://hub.hku.hk/bitstream/10722/182132/1/Content.pdf']],
    tsm: [['Moskowitz, Ooi and Pedersen (2012)', 'https://papers.ssrn.com/abstract=2089463'], ['Huang and Li (2020), "Is it there?"', 'https://core.ac.uk/download/287750773.pdf'], ['Hurst, Ooi and Pedersen (2017), 137 years', 'https://fairmodel.econ.yale.edu/ec439/hurst.pdf']],
    vwap: [['Bloomberg: VWAP can be misleading', 'https://www.bloomberg.com/professional/insights/trading/vwap-can-misleading'], ['VWAP as an institutional benchmark (EFMA paper)', 'https://efmaefm.org/0efmameetings/efma%20annual%20meetings/2012-Barcelona/papers/EFMA2012_0609_fullpaper.pdf']],
    vol: [['Gervais, Kaniel and Mingelgrin (2001)', 'https://sites.duke.edu/sgervais/?p=64']],
    flow: [['Cont, Cucuringu and Zhang: order flow imbalance', 'https://arxiv.org/abs/2112.13213v1'], ['Retail order imbalance, recent period', 'https://arxiv.org/html/2403.17095v1']],
    cta: [['CTA survey: most common engine is trend', 'https://thehedgefundjournal.com/common-denominators-portfolio-construction-and-fees/'], ['CTA trend horizons, CFA Institute', 'https://blogs.cfainstitute.org/investor/2026/01/28/decoding-cta-allocations-by-trend-horizon']],
    rev: [['Short-term reversal and liquidity, NY Fed', 'https://www.newyorkfed.org/medialibrary/media/research/staff_reports/sr513.html'], ['Reversal profits vs trading costs', 'https://users.nber.org/~confer/2004/mmsu04/goyal.pdf']],
    ta: [['6,406 technical rules on 41 stock indices', 'https://link.springer.com/content/pdf/10.1007/s11408-023-00433-2.pdf']]
  };
  function lits(k) { return (LIT[k] || []).map(function (l) { return '<a href="' + l[1] + '" target="_blank" rel="noopener">' + esc(l[0]) + '</a>'; }).join(' · '); }
  function verdict(v) { var c = { holds: 'up', faded: 'dn', none: '', weak: '', thin: '', na: '' }[v] || ''; var t = { holds: 'Holds', faded: 'Faded', none: 'No edge', weak: 'Weak, not proven', thin: 'Too early to test', na: 'Not testable with our data' }[v] || v; return '<b class="' + c + '">' + t + '</b>'; }
  function evxFill() {
    var box = document.getElementById('evx'); if (!box) return;
    var E = window.__MXE;
    if (!E) { box.innerHTML = '<p class="muted small">Loading company and positioning tests…</p>'; load(BASE + 'evid.js', function (err) { if (!err && window.__MXE && document.getElementById('evx')) evxFill(); else if (document.getElementById('evx')) document.getElementById('evx').innerHTML = ''; }); return; }
    var P = (E.pead || {})['next 3 months'] || {}, P1 = (E.pead || {})['next month'] || {}, pa = P.all || {}, bq = P.by_q || [];
    var cot = (E.cot || []).filter(function (r) { return r.sig.indexOf('Fade') === 0; });
    var c4 = cot.filter(function (r) { return r.h === 4; })[0] || {};
    var rows = [];
    rows.push(['Earnings surprise, then drift', 'Stocks that beat estimates keep rising for weeks', 'About ' + (P.events || 0).toLocaleString() + ' US earnings reports, 2020 to now. Best fifth versus worst fifth, next 3 months: ' + sg(pa.mean, 1) + ' pts (' + pa.pos + ' of ' + pa.n + ' quarters positive, t ' + num(pa.t, 1) + '). Next month: ' + sg((P1.all || {}).mean, 1) + ' pts.', verdict('none'), 'The drift was real in older data. Studies find it gone from large stocks since about 2006.', lits('pead')]);
    rows.push(['Extreme speculator positions (CFTC)', 'When funds are very long, the market turns down; very short, up', cot.length ? 'Gold, silver, oil, gas, 4 currencies, 2 stock indices, ' + (c4.n || 0).toLocaleString() + ' weekly cases. 4 weeks ahead: before 2016 ' + sg(c4.is_m, 2) + '% a trade (t ' + num(c4.is_t, 1) + '), since 2016 ' + sg(c4.oos_m, 2) + '% (t ' + num(c4.oos_t, 1) + ').' : '–', verdict('faded'), 'Studies find positions follow price rather than lead it.', lits('cot')]);
    rows.push(['Fair value against price', 'Cheap by the model means it rises', '18 years, 7,083 stock-years: about a coin flip. Shown as information only.', verdict('none'), '', '']);
    rows.push(['Driver links (what moves what)', 'Top-graded links keep working on new data', 'Top grade held ' + num((M.wf || {}).hold, 0) + '% on data after ' + esc((M.wf || {}).split || '') + ', against ' + num((M.wf || {}).chance, 0) + '% for the lowest grade.', verdict('none'), '', '']);
    rows.push(['Insider buying', 'Insiders buying their own stock is a bullish sign', 'We hold about 12 months of insider trades, too few buys to test fairly. The record grows daily; first result when there is enough.', verdict('thin'), 'Research finds the value is in unusual, non-routine trades. Routine ones carry no information.', lits('ins')]);
    rows.push(['Analyst estimate revisions', 'Rising estimates lead the price', 'We only have today’s snapshot of revisions. We are saving it daily so it can be tested later.', verdict('thin'), 'Older studies find prices adjust slowly after revisions.', lits('rv2')]);
    var VO = E.vol || {}, vs = VO.shock || {}, vt = VO.trend_up || {}, vd = VO.delta || {};
    var vtxt = function (o, what) { var a = o.all || {}; return what + ' About ' + (VO.stocks || 0) + ' US stocks, ' + (a.n || 0) + ' months. Best fifth minus worst fifth, next month: ' + sg(a.mean, 1) + ' pts (' + (a.pos || 0) + ' of ' + (a.n || 0) + ' months positive, t ' + num(a.t, 1) + '). First half ' + sg((o.early || {}).mean, 1) + ', second half ' + sg((o.late || {}).mean, 1) + '.'; };
    rows.push(['Unusual volume', 'A stock trading on unusually high volume goes on to rise', vtxt(vs, 'Last 5 days against the prior 60.'), verdict('none'), 'A 2001 study found stocks on unusually high volume rose over the next month. We do not find it in 2019 to now.', lits('vol')]);
    rows.push(['Volume trend with price', 'A rising price on rising volume is a stronger trend', vtxt(vt, 'Among stocks that rose over 20 days, rising against falling volume.'), verdict('none'), '', '']);
    rows.push(['Delta (buying vs selling volume)', 'More volume on up moves than down moves means buyers are in control', vtxt(vd, 'Proxy from daily bars: volume on up days minus down days, 20 days.'), verdict('weak'), 'Tick-level order flow predicts moves over seconds to minutes. For daily and weekly horizons the evidence is weak, and for large US stocks retail order imbalance stopped predicting in recent years.', lits('flow')]);
    rows.push(['True delta (trade-by-trade)', 'Aggressive buying against aggressive selling, from the tape', 'Needs trade-by-trade data (who hit the bid or lifted the offer). We hold daily and 15-minute bars only, so a fair test is not possible yet.', verdict('na'), 'Order flow imbalance is a short-horizon effect.', lits('flow')]);
    rows.push(['VWAP', 'Price above VWAP is bullish, below is bearish', 'Needs long intraday history with volume. The bar files we hold cover only the last 600 bars, so a fair test is not possible yet.', verdict('na'), 'Institutions mainly use VWAP as an execution benchmark (to judge their fills), not as a directional signal, and the benchmark has known weaknesses.', lits('vwap')]);
    rows.push(['What funds and CTAs run', 'Professionals trade trend and momentum', 'Our rules table above covers trend and momentum.', '', 'In a CTA industry survey, trend or momentum was the most common engine, ahead of anything else. Funds hold these signals over many weeks to months, not days.', lits('cta')]);
    rows.push(['Short-term reversal', 'What fell this week or month bounces', 'See the 5-day reversal and 1-month rules above.', '', 'Documented since 1990 and linked to liquidity shocks, but studies find profits can be smaller than trading costs.', lits('rev')]);
    rows.push(['Trend across markets', 'What went up keeps going up', 'See the rules table above for our own result by market.', '', 'Published work finds trend profits in 58 futures markets and over 137 years, but asset-by-asset tests are weak, and costs matter.', lits('tsm')]);
    rows.push(['Chart indicators in general', 'Standard indicators predict direction', 'See the rules table above.', '', 'A test of 6,406 common technical rules on 41 stock indices finds markets became less predictable in recent years, and costs remove much of the rest.', lits('ta')]);
    var th = '<div class="tw" style="max-height:none"><table class="t"><thead><tr><th>Question</th><th>The claim</th><th>Our data and result</th><th>Verdict</th><th>What published research says</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td><b>' + esc(r[0]) + '</b></td><td class="small">' + esc(r[1]) + '</td><td class="small">' + esc(r[2]) + '</td><td>' + r[3] + '</td><td class="small">' + esc(r[4]) + (r[5] ? '<div class="small muted" style="margin-top:4px">' + r[5] + '</div>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    box.innerHTML = card('Company and positioning evidence', 'Beyond price rules: what our own company, positioning and volume data say, set next to what published research found. How to read a row: the claim is what people say; our data and result is what we measured; the verdict is Holds, Faded (worked once, not now), No edge, Weak or Too early to test; the right column is what outside studies found. Results built ' + esc(E.built || '') + '. Where it fails, it is shown as evidence, not as a signal.', th);
  }
  function evidence() {
    var T0 = M.mt || {}, T = T0;
    if (!RT) {   // Institution: leave out the retail-style rules (they stay in the Retail view)
      var OUT = { mid: 1, ma20: 1, macd: 1, macd0: 1, monday: 1, season: 1, mom1: 1 }, mm = {};
      Object.keys(T0.methods || {}).forEach(function (k) { if (!OUT[k]) mm[k] = T0.methods[k]; });
      T = Object.assign({}, T0, { methods: mm, passes: (T0.passes || []).filter(function (x) { return !OUT[x.m]; }) });
    }
    var tot = T.total || {}, S = (M.stats || {}).summary || {}, i3 = S.i || {}, rec = M.record || {}, wf = M.wf || {}, ehz = ST.ehz, BM = T.by_method || {}, ms = T.methods || {};
    var h = '<div class="hl"><div class="hc h1"><div class="l">Tests run</div><div class="bt">' + (tot.tests || 0).toLocaleString() + '</div><div class="d">' + (tot.methods || 0) + ' methods × ' + (tot.markets || 0) + ' markets × up to 3 horizons</div></div>'
      + '<div class="hc h4"><div class="l">Pass the strict test</div><div class="bt">' + (tot.survive || 0) + '</div><div class="d">after correction; about ' + Math.round(tot.expected_false || 0) + ' would look like winners by luck without it</div></div>'
      + '<div class="hc h2"><div class="l">Early edge that lasted</div><div class="bt">' + (i3.early_edge ? Math.round(i3.early_edge.late_pos / i3.early_edge.n * 100) : '–') + '%</div><div class="d">of core methods with an edge before 2016 stayed positive after, vs ' + (i3.early_none ? Math.round(i3.early_none.late_pos / i3.early_none.n * 100) : '–') + '% with none</div></div>'
      + '<div class="hc h3"><div class="l">Driver links re-tested</div><div class="bt">' + num(wf.hold, 0) + '%</div><div class="d">of top-graded links held on ' + esc(wf.split || '') + '+ data, vs ' + num(wf.chance, 0) + '% for the lowest grade</div></div></div>'
      + '<p class="read">Most of what traders believe does not survive a fair test. Meridian tests it, keeps the few things that hold for each market, and shows where they stand today. What fails is published as openly as what works.</p>';
    h += '<p class="read" style="font-size:15px"><b>' + (window.__MXPUB ? '' : '7 of 11') + '</b>' + (window.__MXPUB ? '' : ' company, positioning and volume ideas below could be tested on our data; none holds up. The rest need more history or trade-by-trade data.') + '</p>';
    h += '<div id="evx"></div>';
    var P = (T.passes || []).map(function (p) { return '<div class="pass"><div class="pm">' + esc((ms[p.m] || {}).name || p.m) + '</div><div class="pk"><a href="#m/' + p.k + '">' + esc((MK[p.k] || {}).n || p.k) + '</a> · ' + HZN[p.h] + '</div><div class="pe">' + p.hit + '% vs ' + p.base + '% · ' + sg(p.e, 1) + ' pts</div><div class="small muted">before 2016 ' + sg(p.el, 1) + ' · after ' + sg(p.ll, 1) + ' · ' + p.n + ' cases since ' + p.y0 + '</div></div>'; }).join('');
    h += '<section class="card">' + sect('✓', 'i1', 'What passes our strict test', (T.passes || []).length + ' combinations hold up, before and after 2016. How to read a card: the first number is how often the rule was right on that market, the second is how often chance alone would be right; the gap in points is the edge. Before 2016 and after show the edge in each half of the history.') + '<div class="passes">' + (P || '<p class="muted">Nothing passes.</p>') + '</div><p class="foot">Turn of the month on stock indices is a well-documented effect; mean reversion on the VIX reflects how the fear index behaves (it is not directly tradable). Everything else did not pass.</p></section>';
    var sw = '<div class="seg2" role="group" aria-label="Horizon">' + ['w', 't', 'i'].map(function (k) { return '<button data-act="ehz" data-h="' + k + '" aria-pressed="' + (ehz === k) + '">' + HZN[k] + '</button>'; }).join('') + '</div>';
    if (V() && RT) h += '<section class="card">' + sect('⁙', 'i3', 'Every method on every market', 'Each dot is one market for one rule. Right of the centre line means better than chance, left means worse. Large green dots hold up, amber are weak, orange faded after 2015, grey have no edge. Dots bunched on the line mean the rule adds nothing.') + '<div class="tools">' + sw + '</div>' + stripChart(T, ehz) + '</section>';
    var fams = {}; Object.keys(ms).forEach(function (m) { (fams[ms[m].family] = fams[ms[m].family] || []).push(m); });
    var tb = '<div class="tools">' + sw + '</div><div class="rfam">' + Object.keys(fams).map(function (f) {
      return '<div class="rf"><h3>' + esc(f) + '</h3>' + fams[f].map(function (m) { var hz = mhz(m, ehz), b = (BM[m] || {})[hz]; if (!b) return '';
        var n = b.markets || 1, seg = function (k, c) { return b[k] ? '<i style="width:' + b[k] / n * 100 + '%;background:' + c + '" title="' + b[k] + ' ' + k + '"></i>' : ''; };
        var chip = b.holds > 0 ? '<span class="vc up">Holds in ' + b.holds + ' of ' + n + ' markets</span>' : b.faded > 0 && b.weak + b.faded > n / 3 ? '<span class="vc dn">No lasting edge</span>' : '<span class="vc">No edge</span>';
        return '<div class="rl"><div class="rn"><b>' + esc(ms[m].name) + '</b><div class="small muted">Claim: ' + esc(ms[m].claim) + '</div></div><div class="rv">' + chip + (V() ? '<div class="stack">' + seg('holds', 'var(--up)') + seg('weak', '#E3A83C') + seg('faded', 'var(--dn)') + seg('none', 'var(--nil)') + '</div>' : '') + '<div class="small muted">' + b.holds + ' hold · ' + b.weak + ' weak · ' + b.faded + ' faded · ' + b.none + ' none · ' + HZN[hz] + '</div></div><div class="re small"><span class="' + cls(b.avg_edge) + '">' + sg(b.avg_edge, 1) + ' pts</span> vs chance<div class="muted">beats chance in ' + b.pos_share + '% of cases</div></div></div>'; }).join('') + '</div>';
    }).join('') + '</div>';
    h += card('Rules traders and funds use, tested', 'Each card is a rule that traders, funds and CTAs commonly use (the claim is shown on each). The result is our own test of that claim on our price data. Average edge = hit rate minus chance, in points, across markets.', tb);
    var sr = M.srel || {}, names = (M.stats || {}).names || {}, srh = Object.keys(sr).map(function (k) { var x = (sr[k] || {})[ST.hz] || {}; return '<div class="no"><span>' + esc(names[k] || k) + '</span><span>' + (x.hit != null ? x.hit + '% vs ' + x.base + '% · ' + (x.grade === 'none' ? 'no edge' : esc(x.grade)) : '–') + '</span></div>'; }).join('');
    h += '<div class="grid g2">' + card('US stocks, pooled', 'The core rules across about 500 US stocks, one sample a month. Each line shows how often the rule was right against how often chance would be, and the grade. "No edge" means the gap is too small to tell from luck.', srh + '<p class="foot">' + esc((M.fvtrack || {}).note || '') + '</p>')
      + card('Locked daily record', 'Proof that nothing was changed after the fact. Each day is saved once, with a fingerprint that also covers the day before.', '<div class="kv" style="grid-template-columns:1fr 1fr"><div><span>Days recorded</span><b>' + (rec.days || 0) + '</b></div><div><span>Since</span><b>' + day(rec.first) + '</b></div><div><span>Latest fingerprint</span><b>' + esc(rec.hash || '–') + '</b></div><div><span>Chain check</span><b class="' + (rec.chain_ok ? 'up' : 'dn') + '">' + (rec.chain_ok ? 'Verified' : 'Broken') + '</b></div></div><p class="foot">Each day is saved read-only with the previous day’s fingerprint, so nothing can be changed later without it showing.</p>') + '</div>';
    h += card('Coming next', 'What we cannot test yet, and what would let us.', '<p style="margin:0">Insider buying and analyst revisions need more saved history; they are being recorded daily. VWAP and true delta need trade-by-trade data. Still to run: interest-rate carry and value for currencies, futures curve shape for commodities, quality factors and candlestick patterns. Same strict test, results published here.</p>');
    APP.innerHTML = h; bind(); if (!window.__MXPUB) evxFill();
  }

  // ---------- Learn, health, position size ----------
  function learn() {
    APP.innerHTML = card(RT ? 'How to use Meridian' : 'How to read Meridian', 'Three layers for every market. Start at the top; go deeper only when you need to. Plain shows the reading; Visual shows the same data as charts.',
      '<div class="grid g3"><div class="tile"><div class="l">1 · Summary</div><p>Where the market stands: direction, how far from normal, how jumpy, how crowded. What has moved it most and which way it points now. The next event. One minute.</p></div>'
      + '<div class="tile"><div class="l">2 · What moves it, and what doesn’t</div><p>Every driver we tested, split into the few that hold and the many that do not. Every popular signal, tested the same way.</p></div>'
      + '<div class="tile"><div class="l">3 · Full depth</div><p>Price and levels, why it moved, returns by year, similar past situations, news-day sizes.</p></div></div>')
      + card('Words used on every page', '', ['<b>Stretch / price vs its normal</b>: how far price is from its 200-day average, in its own usual swings. Beyond ±2 is rare.', '<b>Wildness / how jumpy</b>: today’s volatility ranked against the last five years (0 calm, 100 wild).', '<b>Crowding / what big traders hold</b>: futures speculators’ net position ranked against three years (0 heavily short, 100 heavily long).', '<b>Strong / moderate link</b>: a driver that has moved with this market consistently across years.', '<b>Leans / pushes up or down</b>: what the past link alone would imply from the latest reading. Not a forecast.', '<b>Holds / works here</b>: passed the strict test before and after 2016. <b>Faded</b>: worked before, not since.'].map(function (x) { return '<p style="margin:6px 0">' + x + '</p>'; }).join(''))
      + card('Reading the Evidence page', 'From the top down.', ['<b>The four tiles</b>: how many tests we ran, how many pass the strict test, whether early edges lasted, and whether our driver links held on new data.', '<b>Company and positioning evidence</b> (first section): earnings, positioning, volume and fair value, next to what published research found.', '<b>What passes</b>: the few rule-and-market pairs that held both before and after 2016, after allowing for the luck you get from running thousands of tests.', (RT ? '<b>Every method on every market</b> (Visual view): each dot is one market. Dots right of the centre line beat chance.' : ''), '<b>Rules traders and funds use, tested</b>: popular rules, each tested across every market. The chip is the verdict; the bar splits markets into hold, weak, faded and no edge.', '<b>Locked daily record</b>: a tamper-evident daily log of what we published.'].filter(Boolean).map(function (x) { return '<p style="margin:0 0 8px">' + x + '</p>'; }).join(''))
      + card('Using it well', '', ['Read the summary before you trade, not after.', 'Size from your risk, not your conviction. Trade smaller when the market is jumpy.', 'A stretched or crowded market can stay that way for weeks. Extremes show where we are, not when it turns.', 'When a driver you watch is in “does not hold”, stop reacting to it.', 'Most popular chart signals do not work on their own. Treat them as context.', 'Meridian gives context. The decision stays yours.'].map(function (x) { return '<p style="margin:6px 0">• ' + x + '</p>'; }).join(''));
  }
  function health() {
    APP.innerHTML = card('Data freshness', 'Each line is a data source and the date of its latest value. "Behind" means it is older than it should be.', (M.fresh || []).map(function (f) { return '<div class="no"><span>' + esc(f.n) + ' <span class="muted small">· ' + esc(f.src) + '</span></span><span class="' + (f.ok ? 'up' : 'dn') + '">' + day(f.asof) + (f.ok ? '' : ' · behind') + '</span></div>'; }).join(''))
      + card('Open problems', 'From the daily self-check.', (M.doctor || []).length ? M.doctor.map(function (d) { return '<div class="no"><span>' + esc(d) + '</span></div>'; }).join('') : '<p class="muted">None.</p>')
      + card('Build', '', '<p class="small muted" style="margin:0">Page data built ' + esc(M.built || '') + ' from the data run of ' + esc(M.data_built || '') + '.</p>');
  }
  function calc() {
    var opts = (M.markets || []).map(function (s) { return '<option value="' + s.k + '">' + esc(s.n) + '</option>'; }).join('');
    APP.innerHTML = card('Position size', 'Decide how much you can lose first; the size follows. Educational tool, not advice.',
      '<div class="grid g2"><div><label class="fl">Market<select class="inp" id="cm">' + opts + '</select></label><label class="fl">Account size<input class="inp" id="ca" type="number" value="10000" min="0"></label><label class="fl">Risk per trade, % of account<input class="inp" id="cr" type="number" value="1" step="0.25" min="0"></label>'
      + '<label class="fl">Entry price<input class="inp" id="ce" type="number" step="any"></label><label class="fl">Stop price<input class="inp" id="cs" type="number" step="any"></label><button class="inp" id="csug" style="margin-top:6px">Suggest a stop from the usual daily move</button></div>'
      + '<div><div class="hc h1" style="margin-bottom:12px"><div class="l">You can lose</div><div class="bt" id="o1">–</div><div class="d">if the stop is hit</div></div><div class="hc h2" style="margin-bottom:12px"><div class="l">Position size</div><div class="bt" id="o2">–</div><div class="d">units</div></div><div class="hc h3"><div class="l">Position value</div><div class="bt" id="o3">–</div><div class="d" id="o3d"></div></div></div></div>'
      + '<p class="foot">Size = (account × risk %) ÷ (entry − stop). A stop closer than the usual daily move is often hit by normal noise. Check contract size and leverage with your broker.</p>');
    var $ = function (id) { return document.getElementById(id); };
    // 13 Dec: markets priced in another currency: the stop distance is converted to dollars (was 150x off for yen markets)
    var QC = { USDJPY: 'JPY', EURJPY: 'JPY', GBPJPY: 'JPY', NIKKEI: 'JPY', HSI: 'HKD', DAX: 'EUR', CAC40: 'EUR', ESTX50: 'EUR', FTSE: 'GBP', EURGBP: 'GBP', ASX200: 'AUD', USDCAD: 'CAD', USDCHF: 'CHF' };
    var FB = { JPY: 1 / 155, EUR: 1.08, GBP: 1.27, AUD: 0.66, CAD: 1 / 1.37, CHF: 1 / 0.88, HKD: 1 / 7.8 };   // fallback $ per unit, used only when the live rate is missing or off
    function usdPer(c) { var f = FB[c], v = null, L = function (k) { var s = MK[k]; return s && +s.last > 0 ? +s.last : null; };
      if (!window.__MXPUB) { if (c === 'JPY' && L('USDJPY')) v = 1 / L('USDJPY'); if (c === 'EUR') v = L('EURUSD'); if (c === 'GBP') v = L('GBPUSD'); if (c === 'AUD') v = L('AUDUSD'); if (c === 'CAD' && L('USDCAD')) v = 1 / L('USDCAD'); if (c === 'CHF' && L('USDCHF')) v = 1 / L('USDCHF'); }
      return (v && v > f * 0.6 && v < f * 1.6) ? v : f; }
    function upd() { var a = +$('ca').value, r = +$('cr').value, e = +$('ce').value, st = +$('cs').value, risk = a * r / 100, qc = QC[$('cm').value], fx = qc ? usdPer(qc) : 1;
      $('o1').textContent = isFinite(risk) ? '$' + num(risk, 0) : '–';
      if (e > 0 && st <= 0) { $('o2').textContent = '–'; $('o3').textContent = '–'; $('o3d').textContent = 'the stop must be above 0'; return; }
      if (e && st && e !== st) { var u = risk / (Math.abs(e - st) * fx), pv = u * e * fx; $('o2').textContent = num(u, u < 10 ? 3 : 1); $('o3').textContent = '$' + num(pv, 0); $('o3d').textContent = (pv / a * 100 > 100 ? 'more than your account: needs leverage' : num(pv / a * 100, 0) + '% of the account') + ' · stop ' + num(Math.abs(e - st) / e * 100, 2) + '% away' + (qc ? ' · priced in ' + qc + ', converted at 1 ' + qc + ' = $' + (fx < 0.1 ? fx.toFixed(5) : fx.toFixed(4)) : ''); }
      else { $('o2').textContent = '–'; $('o3').textContent = '–'; $('o3d').textContent = 'enter a stop price'; } }
    function setM() { var s = MK[$('cm').value]; if (s) { $('ce').value = window.__MXPUB ? '' : s.last; $('cs').value = ''; if (window.__MXPUB) $('ce').placeholder = 'type your entry price'; } upd(); }
    $('csug').onclick = function () { var s = MK[$('cm').value], e = +$('ce').value; if (s && e) { var u = Math.min(0.06, Math.max(0.001, ((s.trd || {}).usual || 1) / 100)); $('cs').value = (e * (1 - 1.5 * u)).toPrecision(6); upd(); } };
    $('cm').onchange = setM; ['ca', 'cr', 'ce', 'cs'].forEach(function (id) { $(id).oninput = upd; }); setM();
  }

  // ---------- routing ----------
  function bind() {
    [].forEach.call(APP.querySelectorAll('tr.go'), function (tr) { tr.onclick = function (e) { if (e.target.closest('a')) return; location.hash = tr.getAttribute('data-go'); }; });
    [].forEach.call(APP.querySelectorAll('[data-act]'), function (b) { b.onclick = function () { var a = b.getAttribute('data-act');
      if (a === 'noall' || a === 'hoall') { var k = b.getAttribute('data-k'), y = window.scrollY, f = (a === 'noall' ? 'no_' : 'ho_') + k; ST[f] = !ST[f]; marketPage(k); window.scrollTo(0, y); }
      else if (a === 'ehz') { var y2 = window.scrollY; ST.ehz = b.getAttribute('data-h'); route(true); window.scrollTo(0, y2); }
      else if (a === 'mpair') { ST.mpair = b.getAttribute('data-v'); macro(); } else if (a === 'wprev') { ST.wpage--; world(); } else if (a === 'wnext') { ST.wpage++; world(); } }; });
  }
  applyLive(); window.setInterval(pollLive, 60000); pollLive();
  // ---------- desk screens (Brief, House view, Risk, Stocks & ETFs, Alerts, Scorecard) drawn inside this page ----------
  var DESKN = { brief: ['Brief', '06:30'], house: ['House view', '07:00'], risk: ['Risk', '07:30'], eq: ['Stocks & ETFs', '14:30'], alerts: ['Alerts', 'intraday'], score: ['Scorecard', 'setup'] };
  var DLOCK = { brief: ['Expected size of each market\'s day, in %', 'Live moves through the day', 'How big past releases moved each market'], house: ['The tested drivers behind each view, with grades', 'The size of the expected move for the week', 'Track record of past views'], risk: ['The full grid of how every market moves with every other', 'What each shock would do to your own ideas', 'A weekly risk summary'], eq: ['Every sector over 1 and 3 months', 'The full earnings calendar with expected moves', 'The full list of strong companies and fair values'], alerts: ['Phone alerts for the markets you follow', 'The full alert history', 'A heads-up when a leaning flips'] };
  // 12 Dec (Imran): Pro gets about 40-45% of each desk screen; the rest is a lock. Retail Pro sees the plain-words screens.
  function proDesk(html, tab) {
    var KEEP = { house: [0, 1, 2, 6], risk: [0, 3], eq: [0, 1] }, d = document.createElement('div'); d.innerHTML = html;
    var g = d.querySelector('.v3-g'); if (!g) return html;
    var cs = [].slice.call(g.children), cut = 0;
    cs.forEach(function (c, i) { if (KEEP[tab].indexOf(i) < 0) { c.parentNode.removeChild(c); cut++; } });
    var what = { house: 'Views for the other 3 markets · the tested drivers behind each view, with grades · weekly expected-move size · track record', risk: 'Shock test · the full grid of how every market moves with every other', eq: 'Sector rotation · earnings in the next 14 days · strong companies below fair value' }[tab];
    var gt = document.createElement('div'); gt.className = 'v3-c s12'; gt.innerHTML = gateHtml(DESKN[tab][0] + ': the rest of the screen', what); g.appendChild(gt);
    return d.innerHTML;
  }
  function deskPage(tab) {
    if (!DESKN[tab]) tab = 'brief';
    function draw() {
      var S = window.__V3S; if (!S) { APP.innerHTML = '<p class="muted">The desk data is not available on this copy.</p>'; return; }
      S.css();
      var body = ''; try { if (!PLUS && !RT && ['house', 'risk', 'eq'].indexOf(tab) >= 0) body = proDesk(S[tab](), tab); else { body = S[RT && tab !== 'score' ? 'r' + tab : tab](); if (RT && PLUS && tab !== 'score' && S[tab]) body += '<h2 style="margin:26px 0 8px">Full desk view <span class="ptag">Premium Plus</span></h2>' + S[tab](); else if (RT) body += lockRow(DLOCK[tab] || []); } } catch (e) { body = '<p class="muted">This screen could not be drawn: ' + esc(e.message) + '</p>'; }
      APP.innerHTML = '<div id="v3" class="v3-inline"><div class="v3-panel"><div class="v3-wrap">' + body + '</div></div></div>';
    }
    APP.innerHTML = '<p class="muted">Loading…</p>';
    if (window.__V3S) { draw(); return; }
    window.__V3SCREENS = 1; window.__V3PUB = 0;
    var L = 'local' + '_v3_data.js', L2 = 'local' + '_v3.js', L3 = 'local' + '_v3_dash.js';
    load(L3, function () { var Dd = window.__V3D || {}; if (!window.dash) window.dash = { data: function (id) { var d = Dd[id]; return d === undefined ? { status: 'missing', data: [], rows: [] } : { status: 'ok', data: d, rows: d }; } };
      load(L, function () { load(L2, function () { draw(); renderNav('desk', tab); }); }); });
  }
  function route(keep) {
    var h = (location.hash || '#today').slice(1).split('/'), sec = h[0] || 'today';
    var t = { glance: 'Market at a glance', rank: 'Strength ranking', news: 'News', today: 'Today', markets: 'Markets', stocks: 'US stocks', world: 'World stocks', macro: 'Macro', week: 'Week ahead', evidence: RT ? 'Does it work?' : 'Evidence', learn: 'How to read', health: 'Data health', size: 'Position size' };
    document.title = (sec === 'm' && MK[h[1]] ? MK[h[1]].n : t[sec] || 'Meridian') + (RT ? ' · Meridian Retail' : ' · Meridian Institution');
    renderNav(sec, h[1], h[2]);
    if (sec === 'm') marketPage(decodeURIComponent(h[1] || '')); else if (sec === 'markets') markets(h[1]); else if (sec === 'stocks') stocks(h[1] ? decodeURIComponent(h[1]) : null);
    else if (sec === 'desk') deskPage(h[1]); else if (sec === 'glance') glance(); else if (sec === 'rank') ranking(); else if (sec === 'world') world(); else if (sec === 'news') news(h[1], h[2] != null ? +h[2] : null); else if (sec === 'macro') macro(); else if (sec === 'week') weekahead(); else if (sec === 'evidence') evidence();
    else if (sec === 'learn') learn(); else if (sec === 'health') health(); else if (sec === 'size' && RT) calc(); else if (sec === 'setups' && RT) setupsPage(h[1]); else today();
    if (!keep) window.scrollTo(0, 0);
    tierPass();
    if (window.__MXPUB) lockPass();
  }
  // ---------- public preview: blur every number (the data behind it is already placeholder values) ----------
  function lockPass() {   // 13 Dec: numbers become "••" (no fake figures left in the text); dates, times, years and small help numbers stay readable
    var sec = ((location.hash || '#today').slice(1).split('/')[0]) || 'today';
    if (sec === 'health' || sec === 'size' || sec === 'learn') return;   // freshness dates, the user's own inputs and the glossary are not locked
    var NUM = /([+\u2212\-]?\$?\d[\d.,]*(?:\s?(?:%|\u00d7|bp|pts?|bn|x))?)/g;
    var LIVEOK = {}; (M.markets || []).forEach(function (m) { if (m.live && m.last != null) { LIVEOK[px(m.last)] = 1; if (m.d1 != null) { LIVEOK[pc(m.d1, 2)] = 1; LIVEOK[pc(m.d1, 2).replace('\u2212', '-')] = 1; } } });   // 15 Dec: live price and day change of the price-feed markets stay readable
    var need = function (tok, s, at) {
      if (LIVEOK[tok] || LIVEOK[tok.replace(/\s/g, '')]) return false;
      var d = tok.replace(/[^\d]/g, '');
      if (s.charAt(at - 1) === ':' || s.charAt(at + tok.length) === ':') return false;                      // times
      if (/^(19|20)\d\d$/.test(tok)) return false;                                                         // years
      return /[.,%$\u00d7]|bp|bn|pts?/.test(tok) || d.length >= 3;                                          // prices, moves, ratios, counts
    };
    var run = function () { [APP, NAV].forEach(function (root) { if (!root) return; var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, todo = [];
      while ((n = w.nextNode())) { var p = n.parentNode; if (!p || (p.closest && p.closest('.lk,script,style,.eyebrow,option,select,input,textarea,.nolock'))) continue;
        NUM.lastIndex = 0; var s = n.nodeValue, hit = s.indexOf('\u2592') >= 0, mm; while (!hit && (mm = NUM.exec(s))) { if (need(mm[1], s, mm.index)) { hit = true; break; } } if (hit) todo.push(n); }
      todo.forEach(function (t) { var s = t.nodeValue, sp = document.createElement('span');
        sp.innerHTML = esc(s).replace(NUM, function (tok, g, at) { return need(tok, s, at) ? '<span class="lk" title="Members see the number">\u2022\u2022</span>' : tok; }).replace(/\u2592+/g, function (m) { return '<span class="lkb" title="Members see this" style="width:' + Math.min(14, m.length * .5).toFixed(1) + 'em"></span>'; });
        t.parentNode.replaceChild(sp, t); }); }); };
    var badge = function () { [].forEach.call(APP.querySelectorAll('svg'), function (sv) {
      if (sv.__chb || !sv.getBoundingClientRect || (sv.closest && sv.closest('.nolock'))) return; var r = sv.getBoundingClientRect(); if (r.width < 320 || r.height < 110) return; sv.__chb = 1;
      var p = sv.parentNode; if (!p || p.querySelector(':scope > .chb')) return; if (getComputedStyle(p).position === 'static') p.style.position = 'relative';
      var b = document.createElement('div'); b.className = 'chb'; b.textContent = sv.classList.contains('sample') ? 'Sample chart shape \u00b7 the real chart, levels and size are in ' + tierName() : 'Sample data in this preview \u00b7 members see the real chart'; p.appendChild(b); var pr = p.getBoundingClientRect(), pv = p.previousElementSibling, above = pr.top - (pv ? pv.getBoundingClientRect().bottom : p.parentNode.getBoundingClientRect().top); b.style.left = '10px'; b.style.right = 'auto'; b.style.top = 'auto'; b.style.bottom = '6px'; b.title = b.textContent; if (!sv.classList.contains('sample')) b.textContent = 'Sample data in this preview'; }); };   /* 15 Dec: the tag sits above the chart when there is room, so it never covers the caption or markers */
    run(); badge(); setTimeout(function () { run(); badge(); }, 400); setTimeout(function () { run(); badge(); }, 1200);
  }
  (function () { var m = document.createElement('style'); m.textContent = '@media(max-width:760px){html,body{overflow-x:hidden;max-width:100vw}.pubbar{padding:6px 10px;font-size:11.5px;gap:6px;line-height:1.25}.pubbar b{font-size:11px}header.top{padding:8px 10px;gap:8px}header.top h1,header.top .t1{font-size:17px}header.top .sub,header.top small{display:none}.top .seg{font-size:12px;order:0}.top .seg button{padding:5px 9px}.tnav{flex-wrap:wrap!important;overflow:visible!important;padding:4px 6px;gap:2px}.tb{padding:8px 9px!important;font-size:13px!important;min-height:36px}.tp,.tp.wide{max-height:70vh;overflow-y:auto;left:6px!important;right:6px!important;z-index:60}#app{padding-left:10px;padding-right:10px}.schart svg,.hx-chart svg{max-width:100%}}'; document.head.appendChild(m); })();
  if (window.__MXPUB) { var _lst = document.createElement('style'); _lst.textContent = 'body.pub #app .nolock svg{filter:none!important}.lk{filter:none!important;display:inline-block;min-width:1.7em;padding:0 .32em;margin:0 .04em;border-radius:6px;background:rgba(128,128,128,.22);color:inherit;opacity:.9;letter-spacing:.1em;text-align:center;font-weight:600;line-height:1.2}.lkb{display:inline-block;height:.78em;border-radius:4px;vertical-align:-.04em;margin:0 .08em;background:repeating-linear-gradient(135deg,rgba(128,128,128,.36) 0 5px,rgba(128,128,128,.18) 5px 10px)}body.pub #app svg.sample{filter:none!important}.chb{position:absolute;top:8px;right:10px;z-index:3;font:600 11px/1.25 system-ui,sans-serif;padding:4px 10px;border-radius:999px;background:rgba(20,24,28,.78);color:#fff;border:1px solid rgba(255,255,255,.22);pointer-events:none;max-width:70%}'; document.head.appendChild(_lst); document.body.classList.add('pub'); if (!/[?&]embed=1/.test(location.search)) { var pb = document.createElement('div'); pb.className = 'pubbar'; pb.innerHTML = '<b>Preview</b> Every page and section is shown as it looks for members. Numbers, charts and the key findings are locked.<a href="index.html" style="margin-left:auto;color:#fff;font-weight:600">Switch view</a>'; document.body.insertBefore(pb, document.body.firstChild); }
    new MutationObserver(function () { clearTimeout(window.__lkT); window.__lkT = setTimeout(lockPass, 120); }).observe(APP, { childList: true, subtree: true }); }
  window.addEventListener('hashchange', function () { route(); });
  if (!M.markets) { APP.innerHTML = '<p>Data not built yet. Run mx_build.py.</p>'; return; }
  route();

  // 15 Dec (Imran): embedded market detail for the Professional dashboard (?below=1): no page chrome, height reported to the parent page
  function belowHeight() {
    var send = function () { try { window.parent.postMessage({ mxbelow: 1, h: Math.ceil(document.documentElement.scrollHeight) }, '*'); } catch (e) {} };
    if (!belowHeight.on) { belowHeight.on = 1; try { new ResizeObserver(send).observe(document.body); } catch (e) {} window.addEventListener('load', send); }
    send(); setTimeout(send, 600); setTimeout(send, 1800);
  }
  if (BELOW) { var _bs = document.createElement('style'); _bs.textContent = 'header.top,.tnav,#tback,.pubbar,.tierw,footer{display:none!important}body{padding-top:0!important;background:transparent!important}#app{padding-top:4px!important;margin:0 auto!important;max-width:none!important}main{margin:0!important;padding:0 !important}'; document.head.appendChild(_bs); }
  // 15 Dec: Retail has one plan (no Premium Plus): relabel the old plan name wherever the page draws it
  if (RT && !window.__MXPUB) { var _rl = function () { [document.body].forEach(function (root) { if (!root) return; var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n; while ((n = w.nextNode())) { if (n.nodeValue.indexOf('Premium Plus') >= 0) n.nodeValue = n.nodeValue.replace(/Meridian Retail Premium Plus/g, 'Meridian Professional').replace(/Premium Plus/g, 'Professional'); } }); };
    new MutationObserver(function () { clearTimeout(window.__rlT); window.__rlT = setTimeout(_rl, 60); }).observe(document.body, { childList: true, subtree: true }); setTimeout(_rl, 300); }
})();
