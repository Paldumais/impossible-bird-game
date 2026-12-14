const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const F = vm.runInNewContext(fs.readFileSync('flight.js','utf8') + '\nFlight');
const course = (bonus = true) => F.create('daily','2026-12-14',bonus);
const a = course(), b = course(false);
assert.deepEqual(a.gates, b.gates);
assert.notDeepEqual(a.gates, F.create('daily','2026-12-15',true).gates);

function fly(run) {
  // Aim slightly below the next opening's center. Use only discrete flaps.
  for (let i=0; i<18000 && !run.over && run.passed < 60; i++) {
    const target = run.gates.find(g => !g.cleared);
    if (run.y > target.center + 21 && run.velocity > 0) F.flap(run);
    F.step(run);
  }
  return run.passed;
}
assert.equal(fly(a), fly(b));
assert.ok(a.passed >= 10, a.passed);
assert.equal(b.score, b.passed);
assert.ok(a.score >= b.score);
assert.deepEqual(a.gates,b.gates);

const crash = course();
crash.gates[0].x = F.x;
crash.y = 50;
F.step(crash);
assert.ok(crash.over);
assert.equal(crash.score,0);

const near = course();
near.gates[0].x = F.x - F.gateWidth - 10;
near.y = near.gates[0].center + near.gates[0].gap/2 - 18;
near.velocity = 0;
F.step(near);
assert.equal(near.score,0);
F.step(near);
assert.equal(near.score,2);
F.step(near);
assert.equal(near.score,2);

const idle = F.create('practice','',true);
for (let i=0; i<240; i++) F.step(idle);
assert.ok(idle.over);
console.log('Passed. Daily gates cleared:', a.passed);
