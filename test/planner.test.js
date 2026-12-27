const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../planner.js');
const C = id => P.byId(id);
test('local time and weekends', () => {
  const ms = Date.UTC(2027, 0, 4, 6, 0); // Monday 06:00 UTC
  assert.equal(P.local('Asia/Muscat', ms).label, '10:00'); assert.equal(P.local('Asia/Kolkata', ms).label, '11:30');
  assert.equal(P.startOfDay('2027-01-04', 'Asia/Muscat'), Date.UTC(2027, 0, 3, 20, 0));
  const fri = P.local('Asia/Muscat', Date.UTC(2027, 0, 8, 7)); assert.equal(fri.weekday, 5);
  assert.equal(P.status(fri, C('muscat'), [9, 17]).state, 'weekend'); assert.equal(P.status(fri, C('dubai'), [9, 17]).state, 'work');
});
test('grid and best slot Muscat + Kochi + London', () => {
  const g = P.grid('2027-01-04', 'Asia/Muscat', [C('muscat'), C('kochi'), C('london')]);
  assert.equal(g.length, 48); const b = P.best(g, 3);
  assert.ok(b.length >= 1 && b.every(s => s.allWork), 'some all-work slot');
  assert.equal(b[0].cells[0].label, '13:00'); // 09:00 London = 13:00 Muscat = 14:30 Kochi
  assert.equal(b[0].cells[1].label, '14:30');
});
test('DST day has 46 or 50 slots, link round trip', () => {
  assert.equal(P.grid('2027-03-28', 'Europe/London', [C('london')]).length, 46);
  const o = { cities: ['muscat', 'dubai'], date: '2027-01-04', work: [8, 16] };
  assert.deepEqual(P.decode(P.encode(o)), o); assert.deepEqual(P.decode('#c=muscat,evil,dubai&d=x&w=20-9'), { cities: ['muscat', 'dubai'], date: null, work: null });
});
test('more cities, per-person hours, link extras', () => {
  assert.ok(P.CITIES.length >= 58); assert.equal(P.local('Asia/Kathmandu', Date.UTC(2027, 0, 4, 6, 0)).label, '11:45');
  const g = P.grid('2027-01-04', 'Asia/Muscat', [C('muscat'), C('london')], { hours: { muscat: [8, 14] } });
  const at = g.find(s => s.cells[0].label === '13:00'); assert.equal(at.cells[0].state, 'work'); assert.equal(g.find(s => s.cells[0].label === '15:00').cells[0].state, 'edge');
  const o = { cities: ['muscat', 'london'], date: '2027-01-04', work: [9, 17], len: 60, hours: { muscat: [8, 14] }, names: { london: 'Sara; HQ' }, title: 'Weekly sync' };
  assert.deepEqual(P.decode(P.encode(o)), o); assert.deepEqual(P.decode('#c=muscat&d=2027-01-04&h=muscat:9-3;evil:1-2&l=45').hours, {}); assert.equal(P.decode('#c=muscat&l=45').len, undefined);
});
test('meeting length windows, week view, formats', () => {
  const g = P.grid('2027-01-04', 'Asia/Muscat', [C('muscat'), C('kochi'), C('london')]);
  const r = P.bestRun(g, 2, 5); assert.ok(r.length >= 1 && r.every(x => x.allWork)); assert.equal(r[0].cells[0].label, '13:00'); assert.equal(r[r.length - 1].end - r[r.length - 1].ms, 30 * 60000);
  const wk = P.week('2027-01-04', 'Asia/Muscat', [C('muscat'), C('dubai')], { step: 60, len: 60 }, 7); assert.equal(wk.length, 7); assert.equal(wk[0].weekday, 1);
  assert.ok(wk[4].best && !wk[4].best.allWork, 'Friday: Muscat weekend'); assert.ok(wk[0].best.allWork);
  assert.equal(P.to12('00:30'), '12:30 am'); assert.equal(P.to12('13:05'), '1:05 pm');
  assert.match(P.ics(Date.UTC(2027, 0, 4, 9), 60, 'Sync, weekly', 'a\nb'), /DTSTART:20270104T090000Z\r\nDTEND:20270104T100000Z\r\nSUMMARY:Sync\\, weekly\r\nDESCRIPTION:a\\nb/);
  assert.match(P.gcal(Date.UTC(2027, 0, 4, 9), 30, 'A'), /dates=20270104T090000Z\/20270104T093000Z/);
});
