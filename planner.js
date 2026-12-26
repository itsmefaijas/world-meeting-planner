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
    ['toronto', 'Toronto', 'America/Toronto', [6, 0]], ['sf', 'San Francisco', 'America/Los_Angeles', [6, 0]], ['sydney', 'Sydney', 'Australia/Sydney', [6, 0]], ['tokyo', 'Tokyo', 'Asia/Tokyo', [6, 0]]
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
      var ms = t0 + i * step * 60000, cells = cities.map(function (c) { var l = local(c.tz, ms), st = status(l, c, work); return { city: c.id, label: l.label, date: l.date, state: st.state }; });
      var score = cells.reduce(function (s, c) { return s + (c.state === 'work' ? 2 : c.state === 'edge' ? 1 : 0); }, 0);
      out.push({ ms: ms, cells: cells, score: score, allWork: cells.every(function (c) { return c.state === 'work'; }) });
    }
    return out;
  }
  function nextDate(date) { var d = date.split('-'); return new Date(Date.UTC(+d[0], +d[1] - 1, +d[2] + 1)).toISOString().slice(0, 10); }
  /** best slots: highest score, earliest first, up to n */
  function best(slots, n) { var max = Math.max.apply(null, slots.map(function (s) { return s.score; })); return slots.filter(function (s) { return s.score === max && max > 0; }).slice(0, n || 3); }
  function encode(o) { return '#c=' + o.cities.join(',') + '&d=' + o.date + (o.work ? '&w=' + o.work.join('-') : ''); }
  function decode(h) {
    var q = {}; String(h || '').replace(/^#/, '').split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) q[kv.slice(0, i)] = kv.slice(i + 1); });
    var cities = (q.c || '').split(',').filter(function (id) { return byId(id); }).slice(0, 8), w = /^(\d{1,2})-(\d{1,2})$/.exec(q.w || ''), work = w && +w[1] < +w[2] && +w[2] <= 24 ? [+w[1], +w[2]] : null;
    return { cities: cities, date: /^\d{4}-\d\d-\d\d$/.test(q.d || '') ? q.d : null, work: work };
  }
  return { CITIES: CITIES, byId: byId, local: local, offset: offset, startOfDay: startOfDay, status: status, grid: grid, best: best, encode: encode, decode: decode, nextDate: nextDate };
});
