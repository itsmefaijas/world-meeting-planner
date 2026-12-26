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
