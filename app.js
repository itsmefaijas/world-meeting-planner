(function () {
  'use strict';
  var P = window.Planner, $ = function (id) { return document.getElementById(id); }, st = P.decode(location.hash), pickMs = null;
  if (!st.cities.length) st.cities = ['muscat', 'kochi', 'london'];
  if (!st.date) { var d = new Date(); st.date = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  if (st.work) $('work').value = st.work.join('-'); $('date').value = st.date;
  var o0 = document.createElement('option'); o0.value = ''; o0.textContent = 'Choose…'; $('add').appendChild(o0);
  st.hours = st.hours || {}; st.names = st.names || {}; if (st.len) $('len').value = st.len; if (st.title) $('title').value = st.title;
  try { $('h12').checked = localStorage.getItem('wmp-12h') === '1'; } catch (e) {}
  P.CITIES.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (c) { var o = document.createElement('option'); o.value = c.id; o.textContent = c.name; $('add').appendChild(o); });
  function cities() { return st.cities.map(P.byId); }
  function work() { return $('work').value.split('-').map(Number); }
  function timeIn(c, ms) { return new Date(ms).toLocaleString('en-GB', { timeZone: c.tz, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: $('h12').checked }); }
  function who(c) { return st.names[c.id] ? st.names[c.id] + ' (' + c.name + ')' : c.name; }
  function describe(ms) { return cities().map(function (c) { return who(c) + ': ' + timeIn(c, ms); }).join(' · '); }
  function lab(l) { return $('h12').checked ? P.to12(l) : l; }
  function len() { return +$('len').value; }
  function opts() { return { step: +$('step').value, work: work(), hours: st.hours, len: len() }; }
  function chosen() { var cs = cities(), r = P.bestRun(P.grid(st.date, cs[0].tz, cs, opts()), Math.max(1, Math.round(len() / +$('step').value)), 1)[0]; return pickMs || (r && r.ms); }
  function textFor(ms) { return ($('title').value.trim() || 'Meeting') + ' (' + len() + ' min)\n' + cities().map(function (c) { return '• ' + who(c) + ': ' + timeIn(c, ms); }).join('\n'); }
  function clocks() { var box = $('clocks'); box.textContent = ''; cities().forEach(function (c) { var d = document.createElement('div'); d.appendChild(Object.assign(document.createElement('b'), { textContent: new Date().toLocaleTimeString('en-GB', { timeZone: c.tz, hour: '2-digit', minute: '2-digit', hour12: $('h12').checked }) })); d.appendChild(document.createTextNode(who(c))); box.appendChild(d); }); }
  function render() {
    st.date = $('date').value || st.date; st.work = work(); st.len = len(); st.title = $('title').value.trim(); var hh = P.encode(st); try { history.replaceState(null, '', hh); } catch (e) { location.hash = hh; }
    var chips = $('chips'); chips.textContent = '';
    cities().forEach(function (c, i) { var s = document.createElement('span'); s.textContent = who(c) + (i === 0 ? ' (base)' : '') + (st.hours[c.id] ? ' · ' + st.hours[c.id].join('–') + 'h' : '');
      var hb = document.createElement('button'); hb.type = 'button'; hb.textContent = '⏰'; hb.setAttribute('aria-label', 'Working hours for ' + c.name); hb.onclick = function () { var v = window.prompt('Working hours for ' + who(c) + ', like 8-14. Leave empty to use the general hours.', st.hours[c.id] ? st.hours[c.id].join('-') : ''); if (v == null) return; var m = /^\s*(\d{1,2})\s*-\s*(\d{1,2})\s*$/.exec(v); if (m && +m[1] < +m[2] && +m[2] <= 24) st.hours[c.id] = [+m[1], +m[2]]; else delete st.hours[c.id]; render(); }; s.appendChild(hb);
      var nb = document.createElement('button'); nb.type = 'button'; nb.textContent = '✎'; nb.setAttribute('aria-label', 'Name for ' + c.name); nb.onclick = function () { var v = window.prompt('Who is in ' + c.name + '?', st.names[c.id] || ''); if (v == null) return; if (v.trim()) st.names[c.id] = v.trim().slice(0, 30); else delete st.names[c.id]; render(); }; s.appendChild(nb);
      if (i > 0) { var bb = document.createElement('button'); bb.type = 'button'; bb.textContent = '★'; bb.setAttribute('aria-label', 'Make ' + c.name + ' the base city'); bb.onclick = function () { st.cities.unshift(st.cities.splice(i, 1)[0]); pickMs = null; render(); }; s.appendChild(bb); }
      var x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'Remove ' + c.name); x.disabled = st.cities.length < 2; x.onclick = function () { st.cities.splice(i, 1); render(); }; s.appendChild(x); chips.appendChild(s); });
    var cs = cities(), slots = P.grid(st.date, cs[0].tz, cs, opts()), k = Math.max(1, Math.round(len() / +$('step').value)), best = P.bestRun(slots, k, 3), bestSet = [], tb = $('grid'); tb.textContent = '';
    if (best[0]) slots.forEach(function (s) { if (s.ms >= best[0].ms && s.ms <= best[0].end) bestSet.push(s.ms); });
    cs.forEach(function (c, ci) {
      var tr = document.createElement('tr'), th = document.createElement('th'); th.textContent = c.name; th.title = c.tz; tr.appendChild(th);
      slots.forEach(function (s) { var cell = s.cells[ci], td = document.createElement('td'); td.textContent = lab(cell.label); td.className = cell.state + (bestSet.indexOf(s.ms) >= 0 ? ' best' : '') + (s.ms === pickMs ? ' pick' : ''); td.title = c.name + ' ' + cell.date + ' ' + cell.label; td.onclick = function () { pickMs = s.ms; render(); }; tr.appendChild(td); });
      tb.appendChild(tr);
    });
    var allWork = best.length && best[0].allWork;
    $('best').textContent = !best.length ? 'No overlap on this day. Try another date or wider hours.' : (allWork ? 'Best time (inside working hours for everyone): ' : 'No time is inside working hours for everyone. Closest: ') + describe(best[0].ms);
    $('pick').textContent = pickMs ? 'Picked: ' + describe(pickMs) : 'Tap any column to pick a time.';
    var ms = chosen(); if (ms) { var desc = textFor(ms); $('gcal').href = P.gcal(ms, len(), $('title').value.trim() || 'Meeting', desc); $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(desc); }
    var wk = $('week'); wk.textContent = ''; var DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    P.week(st.date, cs[0].tz, cs, opts(), 7).forEach(function (d) { var tr = document.createElement('tr'), a = document.createElement('th'), b = document.createElement('td'); a.textContent = DN[d.weekday] + ' ' + d.date.slice(8) + '/' + d.date.slice(5, 7); b.textContent = !d.best ? 'No good overlap' : (d.best.allWork ? '✅ ' : '⚠️ ') + cs.map(function (c, i) { return c.name + ' ' + lab(d.best.cells[i].label); }).join(' · ') + (d.best.allWork ? '' : ' (someone is off or outside hours)'); tr.className = d.best && d.best.allWork ? 'ok' : 'meh'; tr.tabIndex = 0; tr.onclick = function () { $('date').value = d.date; pickMs = null; render(); }; tr.onkeydown = function (e) { if (e.key === 'Enter') tr.onclick(); }; tr.appendChild(a); tr.appendChild(b); wk.appendChild(tr); });
    clocks();
  }
  $('add').onchange = function () { var v = $('add').value; if (v && st.cities.indexOf(v) < 0 && st.cities.length < 8) st.cities.push(v); $('add').value = ''; render(); };
  ['date', 'work', 'step', 'len'].forEach(function (id) { $(id).onchange = function () { pickMs = null; render(); }; });
  $('h12').onchange = function () { try { localStorage.setItem('wmp-12h', $('h12').checked ? '1' : '0'); } catch (e) {} render(); }; $('title').onchange = render;
  $('icsB').onclick = function () { var ms = chosen(); if (!ms) return; var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([P.ics(ms, len(), $('title').value.trim() || 'Meeting', textFor(ms))], { type: 'text/calendar' })); a.download = 'meeting.ics'; document.body.appendChild(a); a.click(); a.remove(); };
  setInterval(clocks, 30000);
  function copy(text, ok) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { $('msg').textContent = ok; }, function () { $('msg').textContent = text; }); }
  $('copy').onclick = function () { copy(location.href, 'Link copied. It opens with the same cities and date.'); };
  $('copyText').onclick = function () { var ms = chosen(); if (!ms) return; copy(textFor(ms), 'Times copied, ready to paste in a message.'); };
  render();
})();
