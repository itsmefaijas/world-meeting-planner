(function () {
  'use strict';
  var P = window.Planner, $ = function (id) { return document.getElementById(id); }, st = P.decode(location.hash), pickMs = null;
  if (!st.cities.length) st.cities = ['muscat', 'kochi', 'london'];
  if (!st.date) { var d = new Date(); st.date = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  if (st.work) $('work').value = st.work.join('-'); $('date').value = st.date;
  var o0 = document.createElement('option'); o0.value = ''; o0.textContent = 'Choose…'; $('add').appendChild(o0);
  P.CITIES.forEach(function (c) { var o = document.createElement('option'); o.value = c.id; o.textContent = c.name; $('add').appendChild(o); });
  function cities() { return st.cities.map(P.byId); }
  function work() { return $('work').value.split('-').map(Number); }
  function timeIn(c, ms) { return new Date(ms).toLocaleString(undefined, { timeZone: c.tz, weekday: 'short', hour: '2-digit', minute: '2-digit' }); }
  function describe(ms) { return cities().map(function (c) { return c.name + ': ' + timeIn(c, ms); }).join(' · '); }
  function render() {
    st.date = $('date').value || st.date; st.work = work(); var hh = P.encode(st); try { history.replaceState(null, '', hh); } catch (e) { location.hash = hh; }
    var chips = $('chips'); chips.textContent = '';
    cities().forEach(function (c, i) { var s = document.createElement('span'); s.textContent = c.name + (i === 0 ? ' (base)' : ''); var x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'Remove ' + c.name); x.disabled = st.cities.length < 2; x.onclick = function () { st.cities.splice(i, 1); render(); }; s.appendChild(x); chips.appendChild(s); });
    var cs = cities(), slots = P.grid(st.date, cs[0].tz, cs, { step: +$('step').value, work: st.work }), best = P.best(slots, 3), bestSet = best.map(function (b) { return b.ms; }), tb = $('grid'); tb.textContent = '';
    cs.forEach(function (c, ci) {
      var tr = document.createElement('tr'), th = document.createElement('th'); th.textContent = c.name; th.title = c.tz; tr.appendChild(th);
      slots.forEach(function (s) { var cell = s.cells[ci], td = document.createElement('td'); td.textContent = cell.label; td.className = cell.state + (bestSet.indexOf(s.ms) >= 0 ? ' best' : '') + (s.ms === pickMs ? ' pick' : ''); td.title = c.name + ' ' + cell.date + ' ' + cell.label; td.onclick = function () { pickMs = s.ms; render(); }; tr.appendChild(td); });
      tb.appendChild(tr);
    });
    var allWork = best.length && best[0].allWork;
    $('best').textContent = !best.length ? 'No overlap on this day. Try another date or wider hours.' : (allWork ? 'Best time (inside working hours for everyone): ' : 'No time is inside working hours for everyone. Closest: ') + describe(best[0].ms);
    $('pick').textContent = pickMs ? 'Picked: ' + describe(pickMs) : 'Tap any column to pick a time.';
  }
  $('add').onchange = function () { var v = $('add').value; if (v && st.cities.indexOf(v) < 0 && st.cities.length < 8) st.cities.push(v); $('add').value = ''; render(); };
  ['date', 'work', 'step'].forEach(function (id) { $(id).onchange = function () { pickMs = null; render(); }; });
  function copy(text, ok) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { $('msg').textContent = ok; }, function () { $('msg').textContent = text; }); }
  $('copy').onclick = function () { copy(location.href, 'Link copied. It opens with the same cities and date.'); };
  $('copyText').onclick = function () { var ms = pickMs || (P.best(P.grid(st.date, cities()[0].tz, cities(), { step: +$('step').value, work: work() }), 1)[0] || {}).ms; if (!ms) return; copy('Meeting time\n' + cities().map(function (c) { return '• ' + c.name + ': ' + timeIn(c, ms); }).join('\n'), 'Times copied, ready to paste in a message.'); };
  render();
})();
