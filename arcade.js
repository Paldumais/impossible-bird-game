'use strict';
const $ = id => document.getElementById(id);
const canvas = $('sky');
const ctx = canvas.getContext('2d');
const stage = $('stage');
const images = {};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const modes = {
  practice: 'Slower flight and wider gaps.',
  classic: 'Clear the gates as the pace picks up.',
  daily: 'One course worldwide. Resets at 00:00 UTC.'
};
const title = s => s[0].toUpperCase() + s.slice(1);
const today = () => new Date().toISOString().slice(0,10);
function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Private browsing */ }
}
let mode = read('birdMode') || (read('flappyDaily') === '1' ? 'daily' : 'classic');
if (!Object.keys(modes).includes(mode)) mode = 'classic';
let sound = read('flappySound') !== '0';
$('bonus').checked = read('flappyBonus') !== '0';
const records = new Map();
function recordKey(date) {
  if (mode === 'daily') return 'birdDaily-' + date;
  return mode === 'classic' ? 'flappyBest' : 'birdPractice';
}
function best(date) {
  const key = recordKey(date);
  return records.get(key) ?? (Number(read(key)) || 0);
}
function selectMode(value) {
  mode = value;
  for (const button of document.querySelectorAll('[data-mode]')) {
    button.setAttribute('aria-pressed', button.dataset.mode === mode);
  }
  $('description').textContent = modes[mode];
  $('best').textContent = best(today());
  write('birdMode', mode);
}
selectMode(mode);
for (const button of document.querySelectorAll('[data-mode]')) {
  button.onclick = () => selectMode(button.dataset.mode);
}
$('bonus').onchange = () => write('flappyBonus', $('bonus').checked ? '1' : '0');

let audio;
function tone(hz, end, length) {
  if (!sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t+length);
    gain.gain.setValueAtTime(.001, t);
    gain.gain.linearRampToValueAtTime(.12, t+.008);
    gain.gain.exponentialRampToValueAtTime(.001, t+length);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t+length);
  } catch { /* Audio is optional. */ }
}
$('sound').setAttribute('aria-pressed', sound);
$('sound').onclick = () => {
  sound = !sound;
  write('flappySound', sound ? '1' : '0');
  $('sound').setAttribute('aria-pressed', sound);
  tone(530, 800, .12);
};
const main = document.querySelector('main');
$('expand').hidden = !document.fullscreenEnabled;
$('expand').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await main.requestFullscreen();
  } catch { $('notice').textContent = 'Full screen unavailable.'; }
};
document.addEventListener('fullscreenchange', () => {
  $('expand').setAttribute('aria-pressed', !!document.fullscreenElement);
});

let state = 'menu', run, last = 0, accumulator = 0, frame, retryAt = 0;
function display(next) {
  state = next;
  $('ready').hidden = state !== 'ready';
  $('menu').hidden = state !== 'menu';
  $('hud').hidden = state !== 'flying';
  $('overlay').hidden = state !== 'paused' && state !== 'over';
  $('bonus').disabled = state !== 'menu';
  cancelAnimationFrame(frame);
  if (state === 'flying') {
    document.activeElement.blur();
    last = performance.now();
    accumulator = 0;
    frame = requestAnimationFrame(loop);
  }
  if (state === 'menu') {
    selectMode(mode);
    $('start').focus({preventScroll:true});
  }
  draw();
}
function start() {
  if ($('start').disabled || performance.now() < retryAt) return;
  run = Flight.create(mode, today(), $('bonus').checked);
  $('count').textContent = 0;
  $('best').textContent = best(run.date);
  $('mode').textContent = title(mode);
  if (state === 'menu') {
    document.activeElement.blur();
    display('ready');
    $('notice').textContent = 'Tap or press Space to flap through the gates.';
    return;
  }
  launch();
}
function launch() {
  $('notice').textContent = title(mode) + ' started. Space to flap, P to pause.';
  tone(360, 740, .14);
  display('flying');
}
function panel(paused, message) {
  $('round').textContent = title(mode) + (mode === 'daily' ? ' · ' + run.date : '');
  $('heading').textContent = paused ? 'Paused' : 'Flight over';
  $('result').textContent = 'Score ' + run.score + '   ·   Best ' + best(run.date);
  $('badge').textContent = message;
  $('again').textContent = paused ? 'Resume' : 'Try again';
  $('notice').textContent = $('heading').textContent + '. ' + $('result').textContent + '. ' + message;
  display(paused ? 'paused' : 'over');
  $('again').focus({preventScroll:true});
}
function end() {
  retryAt = performance.now() + 320;
  tone(300, 72, .27);
  const record = run.score > best(run.date);
  if (record) {
    records.set(recordKey(run.date), run.score);
    write(recordKey(run.date), String(run.score));
    $('best').textContent = run.score;
  }
  let achievements;
  try { achievements = JSON.parse(read('flappyAch')); } catch {}
  if (!achievements || typeof achievements !== 'object') achievements = {};
  let badge = '';
  function unlock(id, label) {
    if (achievements[id]) return;
    achievements[id] = true;
    badge = label;
  }
  if (run.score > 0 && !run.bonus) unlock('nobonus','Pure flight');
  for (const score of [10,25,50]) {
    if (run.score >= score) unlock('score'+score,score+' point club');
  }
  write('flappyAch', JSON.stringify(achievements));
  panel(false, badge || (record ? 'New personal best!' : run.passed ? run.passed + (run.passed === 1 ? ' gate cleared' : ' gates cleared') : 'Tap again before you fall.'));
}
function pause() {
  if (state === 'flying') panel(true, 'Resume when you’re ready.');
}
function resume() {
  if (state === 'paused') display('flying');
}
function act() {
  if (state === 'flying') {
    Flight.flap(run);
    tone(350, 670, .09);
  } else if (state === 'ready') launch();
  else if (state === 'paused') resume();
  else start();
}
$('start').onclick = start;
$('again').onclick = act;
$('back').onclick = $('home').onclick = () => display('menu');
$('pause').onclick = pause;
canvas.addEventListener('pointerdown', event => {
  if (event.isPrimary && event.button === 0 && (state === 'flying' || state === 'ready')) {
    event.preventDefault();
    act();
  }
});
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === 'Space' || event.code === 'ArrowUp') {
    if (event.code === 'Space' && event.target.matches('button, input, a') && state !== 'flying') return;
    event.preventDefault();
    if (!event.repeat) act();
  } else if (!event.repeat && (event.code === 'KeyP' || event.code === 'Escape')) {
    if (state === 'ready') display('menu');
    else if (state === 'paused') resume();
    else pause();
  }
});
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  else if (state === 'menu') selectMode(mode);
});

function resize() {
  canvas.width = Math.round(Flight.height * stage.clientWidth / stage.clientHeight);
  canvas.height = Flight.height;
  ctx.imageSmoothingEnabled = false;
  draw();
}
function draw() {
  if (!images.dusk) return;
  const width = canvas.width;
  const h = canvas.height;
  const scale = Math.max(width/480, h/270);
  ctx.drawImage(images.dusk,(width-480*scale)/2,(h-270*scale)/2,480*scale,270*scale);
  if (state === 'menu') return;
  if (!reducedMotion.matches) {
    for (let i = 0; i < 28; i++) {
      const u = (i*107 - run.distance*.38) % width;
      ctx.fillStyle = '#fff3c399';
      ctx.fillRect(Math.floor((u+width)%width), 52+i*97%475, 5+(i%4)*3, 2);
    }
  }
  for (const gate of run.gates) {
    if (gate.x > width) continue;
    const x = Math.round(gate.x);
    const top = Math.round(gate.center - gate.gap/2);
    const bottom = Math.round(gate.center + gate.gap/2);
    ctx.drawImage(images.gate,x,bottom,Flight.gateWidth,h);
    ctx.save();
    ctx.translate(x,top);
    ctx.scale(1,-1);
    ctx.drawImage(images.gate,0,0,Flight.gateWidth,h);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(Flight.x, Math.round(run.y));
  ctx.rotate(Math.min(.78, run.velocity/790));
  const sprite = [0,1,2,1][Math.floor(run.age*12)%4];
  ctx.drawImage(images['swift'+sprite],-29,-20,50,40);
  ctx.restore();
  if (run.rewardTime > 0 && run.reward > 1) {
    ctx.font = 'bold 20px monospace';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#241834';
    ctx.fillStyle = '#ffe277';
    const text = '+' + run.reward;
    ctx.strokeText(text,Flight.x-15,run.y-34);
    ctx.fillText(text,Flight.x-15,run.y-34);
  }
}
function loop(now) {
  accumulator += Math.min(.1, Math.max(0,(now-last)/1000));
  last = now;
  const previous = run.score;
  while (accumulator >= Flight.tick && !run.over) {
    Flight.step(run);
    accumulator -= Flight.tick;
  }
  if (run.score !== previous) {
    $('count').textContent = run.score;
    tone(740,run.reward > 1 ? 1480 : 990,.16);
  }
  if (run.over) { end(); return; }
  draw();
  frame = requestAnimationFrame(loop);
}

Promise.all(['dusk','gate','swift0','swift1','swift2'].map(async name => {
  const image = new Image();
  image.src = 'art/' + name + '.png';
  await image.decode();
  return [name,image];
})).then(entries => {
  Object.assign(images, Object.fromEntries(entries));
  resize();
  new ResizeObserver(resize).observe(stage);
  $('start').disabled = false;
}).catch(() => { $('description').textContent = 'Art failed to load. Refresh to retry.'; });
