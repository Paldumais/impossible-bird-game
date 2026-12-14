// The course uses a fixed height and a fixed simulation step on every screen.
const Flight = (() => {
  const height = 540, x = 108, radius = 13, gateWidth = 58;
  const tick = 1 / 120;

  function dailyRandom(date) {
    let seed = Number(date.replaceAll('-', ''));
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function create(mode, date, bonus) {
    const practice = mode === 'practice';
    const random = mode === 'daily' ? dailyRandom(date) : Math.random;
    const gates = [];
    let center = 262;
    for (let i = 0; i < 9; i++) {
      gates.push({ x: 350 + i * 232, center, gap: practice ? 224 : 186 });
      center = Math.max(154, Math.min(386, center + (random() - .5) * (practice ? 96 : 166)));
    }
    return {
      mode, date, bonus, practice, random, gates, center,
      y: 280, velocity: -235, score: 0, passed: 0, combo: 0,
      age: 0, distance: 0, over: false, reward: 0, rewardTime: 0
    };
  }

  function flap(run) {
    run.velocity = run.practice ? -290 : -338;
  }

  function step(run) {
    if (run.over) return;
    const speed = run.practice ? 145 : Math.min(298, 182 + 3 * run.passed);
    const distance = speed * tick;
    run.distance += distance;
    run.age += tick;
    run.rewardTime -= tick;
    run.velocity = Math.min(620, run.velocity + (run.practice ? 1000 : 1290) * tick);
    run.y += run.velocity * tick;
    if (run.y < radius) { run.y = radius; run.velocity = 0; }
    if (run.y + radius >= height) { run.over = true; return; }

    for (const gate of run.gates) {
      gate.x -= distance;
      if (gate.cleared) continue;
      const right = gate.x + gateWidth;
      if (right < x - radius) {
        gate.cleared = true;
        run.passed++;
        run.combo = gate.near && run.bonus ? Math.min(3, run.combo + 1) : 0;
        run.reward = 1 + run.combo;
        run.score += run.reward;
        run.rewardTime = .6;
      } else if (gate.x <= x + radius) {
        const margin = gate.gap / 2 - Math.abs(run.y - gate.center) - radius;
        if (margin < 0) { run.over = true; return; }
        if (margin < 17) gate.near = true;
      }
    }
    if (run.gates[0].x < -gateWidth) {
      run.gates.shift();
      const last = run.gates[run.gates.length - 1];
      run.gates.push({
        x: last.x + 232,
        center: run.center,
        gap: run.practice ? 224 : Math.max(128, 186 - run.passed * 2)
      });
      const delta = (run.random() - .5) * (run.practice ? 96 : 166);
      run.center = Math.max(154, Math.min(386, run.center + delta));
    }
  }
  return {height, x, gateWidth, tick, create, step, flap};
})();
