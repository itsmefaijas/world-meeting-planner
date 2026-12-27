/* Meeting time planner across time zones. Browser: window.Planner. Node: require('./planner.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Planner = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // id, name, IANA zone, typical office weekend (0 = Sunday ... 6 = Saturday)
  var CITIES = [
    ['muscat', 'Muscat', 'Asia/Muscat', [5, 6]], ['sohar', 'Sohar', 'Asia/Muscat', [5, 6]], ['dubai', 'Dubai', 'Asia/Dubai', [6, 0]], ['abudhabi', 'Abu Dhabi', 'Asia/Dubai', [6, 0]],
    ['riyadh', 'Riyadh', 'Asia/Riyadh', [5, 6]], ['doha', 'Doha', 'Asia/Qatar', [5, 6]], ['kuwait', 'Kuwait City', 'Asia/Kuwait', [5, 6]], ['manama', 'Manama', 'Asia/Bahrain', [5, 6]],
    ['kochi', 'Kochi', 'Asia/Kolkata', [6, 0]], ['kozhikode', 'Kozhikode', 'Asia/Kolkata', [6, 0]], ['mumbai', 'Mumbai', 'Asia/Kolkata', [6, 0]], ['karachi', 'Karachi', 'Asia/Karachi', [6, 0]],
    ['dhaka', 'Dhaka', 'Asia/Dhaka', [5, 6]], ['manila', 'Manila', 'Asia/Manila', [6, 0]], ['singapore', 'Singapore', 'Asia/Singapore', [6, 0]], ['cairo', 'Cairo', 'Africa/Cairo', [5, 6]],
    ['istanbul', 'Istanbul', 'Europe/Istanbul', [6, 0]], ['london', 'London', 'Europe/London', [6, 0]], ['berlin', 'Berlin', 'Europe/Berlin', [6, 0]], ['newyork', 'New York', 'America/New_York', [6, 0]],
    ['toronto', 'Toronto', 'America/Toronto', [6, 0]], ['sf', 'San Francisco', 'America/Los_Angeles', [6, 0]], ['sydney', 'Sydney', 'Australia/Sydney', [6, 0]], ['tokyo', 'Tokyo', 'Asia/Tokyo', [6, 0]],
    ['salalah', 'Salalah', 'Asia/Muscat', [5, 6]], ['sharjah', 'Sharjah', 'Asia/Dubai', [6, 0]], ['jeddah', 'Jeddah', 'Asia/Riyadh', [5, 6]], ['dammam', 'Dammam', 'Asia/Riyadh', [5, 6]],
    ['delhi', 'New Delhi', 'Asia/Kolkata', [6, 0]], ['bengaluru', 'Bengaluru', 'Asia/Kolkata', [6, 0]], ['chennai', 'Chennai', 'Asia/Kolkata', [6, 0]], ['hyderabad', 'Hyderabad', 'Asia/Kolkata', [6, 0]], ['trivandrum', 'Thiruvananthapuram', 'Asia/Kolkata', [6, 0]],
    ['colombo', 'Colombo', 'Asia/Colombo', [6, 0]], ['kathmandu', 'Kathmandu', 'Asia/Kathmandu', [6]], ['lahore', 'Lahore', 'Asia/Karachi', [6, 0]], ['kualalumpur', 'Kuala Lumpur', 'Asia/Kuala_Lumpur', [6, 0]], ['jakarta', 'Jakarta', 'Asia/Jakarta', [6, 0]],
    ['hongkong', 'Hong Kong', 'Asia/Hong_Kong', [6, 0]], ['shanghai', 'Shanghai', 'Asia/Shanghai', [6, 0]], ['seoul', 'Seoul', 'Asia/Seoul', [6, 0]], ['amman', 'Amman', 'Asia/Amman', [5, 6]], ['baghdad', 'Baghdad', 'Asia/Baghdad', [5, 6]],
    ['beirut', 'Beirut', 'Asia/Beirut', [6, 0]], ['tehran', 'Tehran', 'Asia/Tehran', [5]], ['nairobi', 'Nairobi', 'Africa/Nairobi', [6, 0]], ['lagos', 'Lagos', 'Africa/Lagos', [6, 0]], ['johannesburg', 'Johannesburg', 'Africa/Johannesburg', [6, 0]],
    ['paris', 'Paris', 'Europe/Paris', [6, 0]], ['amsterdam', 'Amsterdam', 'Europe/Amsterdam', [6, 0]], ['madrid', 'Madrid', 'Europe/Madrid', [6, 0]], ['zurich', 'Zurich', 'Europe/Zurich', [6, 0]], ['moscow', 'Moscow', 'Europe/Moscow', [6, 0]],
    ['chicago', 'Chicago', 'America/Chicago', [6, 0]], ['houston', 'Houston', 'America/Chicago', [6, 0]], ['mexico', 'Mexico City', 'America/Mexico_City', [6, 0]], ['saopaulo', 'São Paulo', 'America/Sao_Paulo', [6, 0]], ['perth', 'Perth', 'Australia/Perth', [6, 0]], ['auckland', 'Auckland', 'Pacific/Auckland', [6, 0]]
  ].map(function (c) { return { id: c[0], name: c[1], tz: c[2], weekend: c[3] }; });
  function byId(id) { return CITIES.filter(function (c) { return c.id === id; })[0]; }
  var WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  /** wall clock in tz at UTC ms */
  function local(tz, ms) {
    var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
    return { date: p.year + '-' + p.month + '-' + p.day, hour: +p.hour % 24, minute: +p.minute, weekday: WD[p.weekday], label: ('0' + (+p.hour % 24)).slice(-2) + ':' + p.minute };
  }
  function offset(tz, ms) { var l = local(tz, ms), d = l.date.split('-'); return Math.round((Date.UTC(+d[0], +d[1] - 1, +d[2], l.hour, l.minute) - Math.floor(ms / 60000) * 60000) / 60000); }
  /** midnight of date in tz, as UTC ms */
  function startOfDay(date, tz) { var d = date.split('-'), g = Date.UTC(+d[0], +d[1] - 1, +d[2]), o = offset(tz, g), ms = g - o * 60000, o2 = offset(tz, ms); return o === o2 ? ms : g - o2 * 60000; }
  /** status for a local time: 'work' inside work hours on a work day, 'edge' 2h either side, 'off' otherwise; weekend flagged */
  function status(l, city, work) {
    var h = l.hour + l.minute / 60, wk = city.weekend.indexOf(l.weekday) >= 0;
    var s = h >= work[0] && h < work[1] ? 'work' : (h >= work[0] - 2 && h < work[0]) || (h >= work[1] && h < work[1] + 3) ? 'edge' : 'off';
    return { state: wk && s === 'work' ? 'weekend' : s, weekend: wk };
  }
  /** 24h of slots for date in baseTz, step minutes */
  function grid(date, baseTz, cities, opts) {
    opts = opts || {}; var step = opts.step || 30, work = opts.work || [9, 17], t0 = startOfDay(date, baseTz), n = Math.round((startOfDay(nextDate(date), baseTz) - t0) / (step * 60000)), out = [];
    for (var i = 0; i < n; i++) {
      var ms = t0 + i * step * 60000, cells = cities.map(function (c) { var l = local(c.tz, ms), st = status(l, c, (opts.hours && opts.hours[c.id]) || work); return { city: c.id, label: l.label, date: l.date, state: st.state }; });
      var score = cells.reduce(function (s, c) { return s + (c.state === 'work' ? 2 : c.state === 'edge' ? 1 : 0); }, 0);
      out.push({ ms: ms, cells: cells, score: score, allWork: cells.every(function (c) { return c.state === 'work'; }) });
    }
    return out;
  }
  function nextDate(date) { var d = date.split('-'); return new Date(Date.UTC(+d[0], +d[1] - 1, +d[2] + 1)).toISOString().slice(0, 10); }
  /** best slots: highest score, earliest first, up to n */
  function best(slots, n) { var max = Math.max.apply(null, slots.map(function (s) { return s.score; })); return slots.filter(function (s) { return s.score === max && max > 0; }).slice(0, n || 3); }
  function encode(o) { var h = Object.keys(o.hours || {}).filter(function (k) { return o.cities.indexOf(k) >= 0; }).map(function (k) { return k + ':' + o.hours[k].join('-'); }), n = Object.keys(o.names || {}).filter(function (k) { return o.cities.indexOf(k) >= 0 && o.names[k]; }).map(function (k) { return k + ':' + encodeURIComponent(o.names[k]); });
    return '#c=' + o.cities.join(',') + '&d=' + o.date + (o.work ? '&w=' + o.work.join('-') : '') + (o.len && o.len !== 30 ? '&l=' + o.len : '') + (h.length ? '&h=' + h.join(';') : '') + (n.length ? '&n=' + n.join(';') : '') + (o.title ? '&t=' + encodeURIComponent(o.title) : ''); }
  function decode(h) {
    var q = {}; String(h || '').replace(/^#/, '').split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) q[kv.slice(0, i)] = kv.slice(i + 1); });
    var cities = (q.c || '').split(',').filter(function (id) { return byId(id); }).slice(0, 8), w = /^(\d{1,2})-(\d{1,2})$/.exec(q.w || ''), work = w && +w[1] < +w[2] && +w[2] <= 24 ? [+w[1], +w[2]] : null;
    var out = { cities: cities, date: /^\d{4}-\d\d-\d\d$/.test(q.d || '') ? q.d : null, work: work };
    if ([30, 60, 90, 120].indexOf(+q.l) >= 0) out.len = +q.l;
    if (q.h) { out.hours = {}; q.h.split(';').forEach(function (p) { var m = /^([a-z]+):(\d{1,2})-(\d{1,2})$/.exec(p); if (m && cities.indexOf(m[1]) >= 0 && +m[2] < +m[3] && +m[3] <= 24) out.hours[m[1]] = [+m[2], +m[3]]; }); }
    if (q.n) { out.names = {}; q.n.split(';').forEach(function (p) { var i = p.indexOf(':'), k = p.slice(0, i); if (i > 0 && cities.indexOf(k) >= 0) { try { out.names[k] = decodeURIComponent(p.slice(i + 1)).slice(0, 30); } catch (e) {} } }); }
    if (q.t) { try { out.title = decodeURIComponent(q.t).slice(0, 80); } catch (e) {} }
    return out;
  }
  /** windows of k slots in a row; a window is as good as its weakest slot. Returns the best few, earliest first */
  function bestRun(slots, k, n) { k = Math.max(1, k || 1); var runs = []; for (var i = 0; i + k <= slots.length; i++) { var w = slots.slice(i, i + k), score = Math.min.apply(null, w.map(function (s) { return s.score; })); runs.push({ ms: w[0].ms, end: w[k - 1].ms, score: score, allWork: w.every(function (s) { return s.allWork; }), cells: w[0].cells }); } var max = Math.max.apply(null, runs.map(function (r) { return r.score; }).concat([0])); return max ? runs.filter(function (r) { return r.score === max; }).slice(0, n || 3) : []; }
  /** best window for each of the next days */
  function week(date, baseTz, cities, opts, days) { var out = [], d = date; for (var i = 0; i < (days || 7); i++) { var g = grid(d, baseTz, cities, opts), b = bestRun(g, Math.round((opts.len || 30) / (opts.step || 30)), 1)[0] || null; out.push({ date: d, best: b, weekday: local(baseTz, startOfDay(d, baseTz) + 12 * 36e5).weekday }); d = nextDate(d); } return out; }
  function to12(label) { var p = label.split(':'), h = +p[0]; return ((h + 11) % 12 + 1) + ':' + p[1] + (h < 12 ? ' am' : ' pm'); }
  function ics(ms, mins, title, desc) { var f = function (x) { return new Date(x).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }, esc = function (t) { return String(t || '').replace(/[\\;,]/g, function (c) { return '\\' + c; }).replace(/\n/g, '\\n'); }; return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//itsmefaijas//world-meeting-planner//EN', 'BEGIN:VEVENT', 'UID:' + f(ms) + '-meeting@itsmefaijas.github.io', 'DTSTAMP:' + f(Date.now()), 'DTSTART:' + f(ms), 'DTEND:' + f(ms + mins * 60000), 'SUMMARY:' + esc(title || 'Meeting'), 'DESCRIPTION:' + esc(desc), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n'; }
  function gcal(ms, mins, title, desc) { var f = function (x) { return new Date(x).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }; return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title || 'Meeting') + '&dates=' + f(ms) + '/' + f(ms + mins * 60000) + '&details=' + encodeURIComponent(desc || ''); }
  return { bestRun: bestRun, week: week, to12: to12, ics: ics, gcal: gcal, CITIES: CITIES, byId: byId, local: local, offset: offset, startOfDay: startOfDay, status: status, grid: grid, best: best, encode: encode, decode: decode, nextDate: nextDate };
});
