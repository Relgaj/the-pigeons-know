const $ = s => document.querySelector(s);
const view = $('#view'), g = view.getContext('2d');
const card = $('#card'), ledger = $('#ledger'), count = $('#count');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- screen ----
let scale = 1, side = 0, back, houseFront;
function fit() {
  const w = innerWidth, h = innerHeight, upright = w / h <= .8, dpr = Math.min(2, devicePixelRatio || 1);
  const s = upright ? w / W : Math.min(w / W, h / H), ch = H * s;
  side = Math.min(PAD, (w / s - W) / 2);
  const cw = (W + side * 2) * s;
  view.style.width = cw + 'px';
  view.style.height = ch + 'px';
  view.style.left = (w - cw) / 2 + 'px';
  view.style.top = upright ? '0px' : (h - ch) + 'px';
  view.width = Math.round(cw * dpr);
  view.height = Math.round(ch * dpr);
  scale = s * dpr;
  const root = document.documentElement.style;
  root.setProperty('--u', (upright ? Math.max(7.6, Math.min(w / 45, (h - ch) / 56)) : Math.max(6.4, Math.min(w / 128, h / 80))) + 'px');
  root.setProperty('--under', ch + 'px');
  back = sheet(W + PAD * 2, H, scale, c => { c.translate(PAD, 0); backdrop(c); });
  houseFront = sheet(W, H, scale, frame);
}
addEventListener('resize', fit);

// a bit of grain so it feels like paper
{
  const n = document.createElement('canvas');
  n.width = n.height = 256;
  const c = n.getContext('2d'), d = c.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 214 + Math.random() * 41;
    d.data[i] = v; d.data[i + 1] = v - 2; d.data[i + 2] = v - 7; d.data[i + 3] = 255;
  }
  c.putImageData(d, 0, 0);
  $('#paper').style.background = `url(${n.toDataURL()})`;
}

// ---- sound ----
// Files live in audio/. A missing one just stays silent.
const AUDIO = window.AUDIO || {};
const clips = {}, played = {};
let muted = false, speaker, master, tune;
async function load(src) {
  const bytes = src.startsWith('data:')
    ? Uint8Array.from(atob(src.split(',')[1]), c => c.charCodeAt(0)).buffer
    : await (await fetch(src)).arrayBuffer();
  clips[src] = await speaker.decodeAudioData(bytes);
}
function sound(src, vol, rate = 1) {
  const a = speaker.createBufferSource(), v = speaker.createGain();
  a.buffer = clips[src];
  a.playbackRate.value = rate;
  v.gain.value = vol;
  a.connect(v).connect(master);
  a.start();
}
function sfx(name, vol = .7, gap = 60) {
  const files = AUDIO[name];
  if (!speaker || !files || performance.now() - (played[name] || -1e9) < gap) return;
  const src = files[Math.floor(Math.random() * files.length)];
  if (!clips[src]) return;
  played[name] = performance.now();
  sound(src, vol, name === 'finale' ? 1 : .92 + Math.random() * .16);
}
// Called from a click, which is when browsers allow sound to start.
async function startSound() {
  const all = Object.values(AUDIO).flat();
  if (!all.length) return;
  speaker = new AudioContext();
  speaker.resume();
  master = speaker.createGain();
  master.gain.value = 1.7;
  const limit = speaker.createDynamicsCompressor();
  master.connect(limit).connect(speaker.destination);
  $('#mute').hidden = false;
  await Promise.all(all.map(src => load(src).catch(() => {})));
  if (!AUDIO.music) return;
  tune = { src: speaker.createBufferSource(), wall: speaker.createBiquadFilter(), vol: speaker.createGain() };
  tune.src.buffer = clips[AUDIO.music[0]];
  tune.src.loop = true;
  tune.src.loopStart = .1;
  tune.src.loopEnd = .1 + 24.88889;
  tune.wall.type = 'lowpass';
  tune.wall.frequency.value = 18000;
  tune.vol.gain.value = .3;
  tune.src.connect(tune.wall).connect(tune.vol).connect(master);
  tune.src.start(0, .2);
}
// The music plays inside the house, so a closed curtain muffles it.
function muffle(on) {
  if (tune) tune.wall.frequency.setTargetAtTime(on ? 420 : 18000, speaker.currentTime, .15);
}
function endMusic() {
  if (!tune) return;
  tune.vol.gain.setTargetAtTime(0, speaker.currentTime, .08);
  tune.src.stop(speaker.currentTime + .6);
  tune = null;
  setTimeout(() => sfx('finale', .45), 350);
}
addEventListener('pointerdown', () => { if (speaker && speaker.state !== 'running') speaker.resume(); });
$('#mute').onclick = () => {
  muted = !muted;
  master.gain.value = muted ? 0 : 1.7;
  $('#mute').textContent = muted ? 'Sound off' : 'Sound on';
};

// ---- the world ----
const world = {
  t: 0, pigeons: [], ducks: [], boxes: [], coins: [], says: [], flashes: [],
  curtain: 0, peek: 0, post: 0, letter: null, secret: null, shorts: null, bear: null, rope: 0, pull: 0, swing: 0,
  man: { x: 664, left: 1.75, right: 1.35, bend: .1, shy: 0, lookX: 0, lookY: 0, hop: 0, happy: false }
};
const me = world.man;
const wait = ms => new Promise(r => setTimeout(r, calm ? ms * .6 : ms));
const ease = k => k * k * (3 - 2 * k);
const tweens = new Set();
function move(o, to, ms, f = ease) {
  return new Promise(done => tweens.add({ o, to, from: Object.fromEntries(Object.keys(to).map(k => [k, o[k]])), k: 0, ms, f, done }));
}

// Where pigeons like to stand, best seats first.
const seats = [];
{
  const roof = (k, s) => [HOUSE.apexX + s * k * 424, HOUSE.apexY + k * 190 + 1];
  const row = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const front = row(11, i => [366 + i * 79, 868 + (i * 37) % 30 + 10 * Math.sin(i), .95, 3]);
  const left = row(12, i => [292 - (i % 4) * 76 - (i > 3 && i < 8 ? 34 : 0), 742 + Math.floor(i / 4) * 52 + (i % 4) * 9, .86 + Math.floor(i / 4) * .06, 1 + Math.floor(i / 4)]);
  const right = row(12, i => [1204 + (i % 4) * 80 + (i > 3 && i < 8 ? 36 : 0), 742 + Math.floor(i / 4) * 52 + (i % 4) * 9, .86 + Math.floor(i / 4) * .06, 1 + Math.floor(i / 4)]);
  const top = row(10, i => { const s = i % 2 ? 1 : -1, k = .16 + Math.floor(i / 2) * .185; return s < 0 && k > .6 && k < .86 ? [434, 111, .7, 3] : [...roof(k, s), .74, 3]; });
  const wire = row(6, i => { const x = 1210 + i * 56, k = (x - 1158) / 378; return [x, (1 - k) ** 2 * 316 + 2 * k * (1 - k) * 356 + k * k * 326, .68, 3]; });
  const pools = [right, left, front, top, wire], turn = [0, 2, 1, 3, 0, 1, 2, 4, 3, 2, 0, 1];
  for (let i = 0; pools.some(p => p.length); i++) { const p = pools[turn[i % turn.length]]; if (p.length) seats.push(p.shift()); }
}
const gaze = { x: me.x, y: 420 };

function land(n) {
  for (let i = 0; i < n; i++) {
    const seat = seats.find(s => !s.taken);
    if (!seat) return;
    const [x, y, s, z] = seat, from = x < W / 2 ? -1 : 1, seed = Math.random() * 9;
    const p = { x: from < 0 ? -PAD - i * 30 : W + PAD + i * 30, y: 60 + Math.random() * 260, s, z, seat, seed, mode: 'fly', face: -from, look: gaze, hop: 0, step: 0, wow: 0 };
    seat.taken = p;
    world.pigeons.push(p);
    arrive(p, 900 + Math.random() * 700 + i * 60);
  }
  sfx('wings', .5);
}
async function arrive(p, ms) {
  const [x, y] = p.seat;
  p.mode = 'fly';
  p.face = x > p.x ? 1 : -1;
  await move(p, { x, y }, ms, k => 1 - (1 - k) ** 2);
  p.mode = 'stand';
  p.face = gaze.x >= p.x ? 1 : -1;
  p.step = .4;
  p.hop = 9;
  move(p, { hop: 0 }, 180);
}
async function leave(p) {
  p.seat.taken = null;
  p.mode = 'fly';
  sfx('wings', .45, 260);
  const side = Math.random() < .5 ? -1 : 1;
  p.face = side;
  await move(p, { x: side < 0 ? -PAD - 80 : W + PAD + 80, y: 40 + Math.random() * 240 }, 1100 + Math.random() * 900, k => k * k);
  world.pigeons.splice(world.pigeons.indexOf(p), 1);
}
const standing = () => world.pigeons.filter(p => p.mode === 'stand' && !p.away);
const watching = () => world.pigeons.filter(p => p.seat.taken === p).length;

let shooed = 0, friends = 0, canShoo = false, onShoo = null;
async function shoo(p) {
  if (!canShoo || p.away) return;
  p.away = true;
  shooed++;
  sfx('wings', .7);
  p.mode = 'fly';
  const side = p.x < W / 2 ? -1 : 1;
  p.face = side;
  await move(p, { x: p.x + side * 330, y: p.y - 260 }, 520);
  arrive(p, 760).then(() => (p.away = false));
  if (friends < 8) { friends++; land(1); }
  if (onShoo) onShoo();
}

function say(text, ms = 2600, who) {
  const free = standing().filter(p => p.y > 250 && !world.says.some(s => s.p === p) && !world.says.some(s => Math.abs(s.p.x - p.x) < 260 && Math.abs(s.p.y - p.y) < 130));
  const p = who || free[Math.floor(Math.random() * free.length)];
  if (!p) return Promise.resolve();
  const s = { p, text, k: 0 };
  p.wow = 1;
  sfx('coo', .7);
  world.says.push(s);
  move(s, { k: 1 }, 160);
  return wait(ms).then(() => { p.wow = 0; world.says.splice(world.says.indexOf(s), 1); });
}

// ---- words ----
function tell(html, ...buttons) {
  card.className = '';
  card.innerHTML = `<p>${html}</p>`;
  card.hidden = false;
  card.style.animation = 'none';
  void card.offsetWidth;
  card.style.animation = '';
  if (!buttons.length) return Promise.resolve();
  return new Promise(done => {
    const side = document.createElement('div');
    side.className = 'side';
    buttons.forEach((b, i) => {
      const e = document.createElement('button');
      e.innerHTML = b.text || b;
      if (b.kind) e.className = b.kind;
      e.onclick = () => done(i);
      side.append(e);
    });
    card.append(side);
  });
}
const quiet = () => (card.hidden = true);
function write(html) {
  ledger.hidden = false;
  const li = document.createElement('li');
  li.innerHTML = html;
  ledger.querySelector('ol').append(li);
}

// ---- buying things ----
async function coin(from, to) {
  const c = { x: from[0], y: from[1], h: 0 };
  world.coins.push(c);
  sfx('cash', .6);
  await move(c, { x: to[0], y: to[1] }, 620, k => k);
  world.coins.splice(world.coins.indexOf(c), 1);
}
async function deliver(x) {
  const b = { x, y: 330, k: .9, open: 0 };
  world.boxes.push(b);
  await move(b, { y: 772 }, 420, k => k * k);
  await move(b, { k: 1.02 }, 80);
  await wait(320);
  await move(b, { open: 1 }, 200);
  return b;
}
const drop = b => move(b, { k: 0 }, 180).then(() => world.boxes.splice(world.boxes.indexOf(b), 1));

function spillDucks(x) {
  const spots = [];
  for (let i = 0; i < 40; i++) {
    const r = i % 3, px = 372 + ((i * 197) % 748);
    if (Math.abs(px - me.x) < 66 && r === 2) continue;
    spots.push([px, 742 + r * 16, r]);
  }
  spots.sort((a, b) => a[2] - b[2]).forEach(([tx, ty, r], i) => {
    const d = { x, y: 690, s: .52 + (i % 5) * .05, f: i % 2 ? 1 : -1, a: 0, z: r };
    world.ducks.push(d);
    if (i % 11 === 0) setTimeout(() => sfx('duck', .8), 650 + i * 26);
    const up = 180 + Math.random() * 220, x0 = x, y0 = 690;
    setTimeout(() => {
      const o = { k: 0 };
      const run = { o, to: { k: 1 }, from: { k: 0 }, k: 0, ms: 700 + Math.random() * 380, f: k => k, done() { d.a = (i % 7 - 3) * .05; } };
      Object.defineProperty(o, 'k', { set(v) { d.x = x0 + (tx - x0) * v; d.y = y0 + (ty - y0) * v - 4 * up * v * (1 - v); d.a = v * 6.283 * d.f; }, get: () => 0 });
      tweens.add(run);
    }, i * 26);
  });
}

function flash() {
  const p = standing();
  sfx('camera', .4, 420);
  if (p.length) { const q = p[Math.floor(Math.random() * p.length)]; world.flashes.push({ x: q.x + q.face * 20 * q.s, y: q.y - 90 * q.s, k: 1 }); }
}

const YOU = '0x9a5…you';
const SEALED = '<mark>AnomaPay</mark> settled a shielded transaction. From <b>?</b> To <b>?</b> Amount <b>?</b>';

// ---- the letterbox ----
let address = null;
const sdk = new Promise(done => {
  const e = document.createElement('script');
  e.src = 'sdk.js';
  e.onload = () => done(true);
  e.onerror = () => done(false);
  if (window.Anoma) done(true); else document.head.append(e);
});
async function newPayAddress() {
  try { return (await sdk) ? await Anoma.payAddress() : null; } catch { return null; }
}
async function post() {
  const l = world.letter = { x: -PAD * .4, y: 300, a: -.3, k: 1 };
  sfx('wings', .4);
  move(l, { y: BOX.y - 128, a: .1 }, 1500, k => k * k);
  await move(l, { x: BOX.x - 40 }, 1500, k => k);
  sfx('letter', .8);
  await move(l, { x: BOX.x, k: .1 }, 200);
  world.letter = null;
  world.post = 1.12;
  move(world, { post: 1 }, 240);
}

async function play() {
  $('#title').hidden = true;
  startSound();
  count.hidden = false;
  land(1);
  me.right = -1.1;
  await tell('This is your crypto wallet. Lovely light. No walls.', 'Settle in');
  me.right = 1.35;

  // 1. ducks
  await tell('You deserve something nice.<small class="price">40 rubber ducks · 12.00 USDT</small>', { text: 'Pay 12.00', kind: 'pay' });
  quiet();
  coin([me.x + 30, 520], [240, 130]).then(() => write(`${YOU} paid <b>12.00 USDT</b> to DuckDepot`));
  await wait(500);
  let b = await deliver(900);
  me.happy = true;
  spillDucks(900);
  await wait(500);
  drop(b);
  land(5);
  await wait(1500);
  say('Forty ducks.', 2400);
  await wait(1300);
  say('Twelve bucks.', 2300);
  await wait(1500);
  me.happy = false;
  me.lookX = 1;

  canShoo = true;
  let left = 3;
  await new Promise(done => {
    const text = () => `Those are pigeons. They read the ledger. Tap ${left === 3 ? 'three' : left === 2 ? 'two more' : 'one more'} to shoo ${left === 1 ? 'it' : 'them'} away.`;
    tell(text());
    onShoo = () => { if (--left > 0) card.querySelector('p').textContent = text(); else { onShoo = null; done(); } };
  });
  await wait(900);
  await tell('They came back. They brought friends.', 'Ignore them');

  // 2. the bear
  await tell('It gets lonely at night.<small class="price">1 teddy bear, your size · 35.00 USDT</small>', { text: 'Pay 35.00', kind: 'pay' });
  quiet();
  coin([me.x + 30, 520], [240, 170]).then(() => write(`${YOU} paid <b>35.00 USDT</b> to BigBearCo`));
  await wait(400);
  b = await deliver(1034);
  world.bear = { x: 1034, y: 772, k: 0 };
  drop(b);
  await move(world.bear, { k: 1.06 }, 260);
  await move(world.bear, { k: .94 }, 120);
  land(9);
  await wait(1700);
  say('He bought a bear.', 2500);
  await wait(1200);
  say('At 3 a.m.', 2300);
  await wait(1500);

  // 3. payday
  await tell('Good news. Payday.', 'Collect');
  quiet();
  await coin([240, 200], [me.x, 470]);
  write(`Acme Corp paid <b>1,850.00 USDT</b> to ${YOU}`);
  me.happy = true;
  land(8);
  await wait(900);
  for (const p of standing()) { p.wow = 1; p.hop = 14; move(p, { hop: 0 }, 260 + Math.random() * 200); }
  await wait(900);
  say('So THAT is what he makes.', 2800);
  await wait(1100);
  say('And he spends it on ducks?', 2500);
  await wait(1900);
  for (const p of world.pigeons) p.wow = 0;
  me.happy = false;
  me.shy = .3;

  // 4. the shorts
  await tell('Last one. Nobody will notice.<small class="price">Heart boxer shorts, size XXXXL · 19.00 USDT</small>', { text: 'Pay 19.00', kind: 'pay' });
  quiet();
  coin([me.x + 30, 520], [240, 240]).then(() => write(`${YOU} paid <b>19.00 USDT</b> to LoveShorts XXXXL`));
  await wait(400);
  b = await deliver(880);
  world.shorts = { x: 852, y: 640, k: .1, a: .4 };
  drop(b);
  gaze.x = 860;
  gaze.y = 500;
  me.right = -1.02;
  me.left = 1.9;
  me.lookX = 1;
  me.lookY = -1;
  await move(world.shorts, { y: 412, k: 1, a: 0 }, 620);
  me.left = 1.75;
  land(40);
  await wait(1500);
  move(me, { shy: 1 }, 500);
  me.lookX = -.4;
  me.lookY = 0;
  const flashing = setInterval(flash, 170);
  say('Oh my.', 1700);
  await wait(800);
  say('XXXXL!', 1900);
  await wait(900);
  say('Send it to the group chat.', 2300);
  await wait(1900);
  await tell('On a public chain every payment works like this. Who paid, who got it, how much, when. Anyone can look, forever.', 'I hate this');
  clearInterval(flashing);
  canShoo = false;

  // 5. the curtain
  tell('Luckily the house has a curtain. <b style="font-weight:400;color:var(--red)">Drag the rope down.</b>');
  move(world, { rope: 1 }, 400);
  await new Promise(done => (world.onClosed = done));
  world.onClosed = null;
  quiet();
  sfx('curtain', .8);
  muffle(true);
  await move(world, { curtain: 1, pull: 0 }, 620);
  move(world, { rope: 0 }, 300);
  write(`${YOU} deposited <b>100.00 USDT</b> into <mark>AnomaPay</mark>`);
  me.shy = 0;
  me.right = 1.35;
  await wait(700);
  say('Hey.', 1500);
  await wait(900);
  say('HEY.', 1500);
  await wait(900);
  await tell('That curtain is AnomaPay. The pigeons did see you carry 100 USDT behind it. That step is public. What you do in there is not.', 'Good');

  await tell('Payday again. But 0x9a5…you is how the pigeons found you. Give your boss something better.', { text: 'Make a Pay Address', kind: 'pay' });
  tell('Making it…');
  address = await newPayAddress();
  move(world, { post: 1.08 }, 260).then(() => move(world, { post: 1 }, 110));
  await tell(address
    ? `This is a real Pay Address, just made in your browser with the Anoma SDK. <code>${address.slice(0, 14)}…${address.slice(-10)}</code><small>Practice only. Its keys vanish when you close the page, so nobody should send it real money.</small>`
    : 'This is your new letterbox. In AnomaPay it’s called a Pay Address.<small>The Anoma SDK didn’t load here, so this one is only a drawing.</small>', 'Give it to Acme');
  quiet();
  await wait(300);
  await post();
  write(SEALED);
  await wait(500);
  say('Who sent that?', 2200);
  await wait(1200);
  say('Is it payday?', 2200);
  await wait(1200);
  say('I need to know.', 2200);
  await wait(1700);
  await tell('You got paid. You and Acme know how much. Fifty pigeons don’t.', 'So… shopping?');

  const goods = [['Karaoke machine', 'karaoke'], ['Trampoline', 'trampoline'], ['Twelve garden gnomes', 'gnomes']];
  const pick = await tell('Buy something. This time only you will know.', ...goods.map(x => ({ text: x[0], kind: 'pay' })));
  world.secret = goods[pick][1];
  world.ducks.length = Math.min(world.ducks.length, 40);
  quiet();
  await wait(500);
  write(SEALED);
  await wait(800);
  say('What did he buy?', 2200);
  await wait(1100);
  say('Is that the same one?', 2200);
  await wait(900);
  say('How much??', 2000);
  await wait(1500);

  // Only the owner can look inside.
  await new Promise(done => {
    tell('You still see everything. You have the keys.');
    const side = document.createElement('div'), e = document.createElement('button');
    side.className = 'side';
    e.textContent = 'Hold to peek';
    e.style.touchAction = 'none';
    let since = 0, seen = false;
    const down = ev => { ev.preventDefault(); since = performance.now(); move(world, { peek: 1 }, 260); muffle(false); };
    const up = () => {
      if (!since) return;
      seen = seen || performance.now() - since > 500;
      since = 0;
      move(world, { peek: 0 }, 260);
      muffle(true);
      if (seen) done(); else e.textContent = 'Hold it a bit longer';
    };
    e.addEventListener('pointerdown', down);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    e.addEventListener('keydown', ev => { if ((ev.key === ' ' || ev.key === 'Enter') && !since) down(ev); });
    e.addEventListener('keyup', up);
    e.oncontextmenu = ev => ev.preventDefault();
    side.append(e);
    card.append(side);
  });
  quiet();
  await wait(500);
  say('This is boring now.', 2300);
  await wait(1500);
  const crowd = standing().sort(() => Math.random() - .5), stays = crowd.find(p => p.seat[1] > 850 && Math.abs(p.x - 760) < 260) || crowd[0];
  for (const p of world.pigeons.filter(p => p !== stays)) { leave(p); await wait(28); }
  await wait(1500);

  // 6. be the pigeon
  await quiz(stays);
  endMusic();
  await ending();
}

const cards = [
  ['You put 100 USDT behind the curtain.', true, 'Seen. Moving money into AnomaPay happens on the public chain, with your address on it.'],
  ['Who you paid from inside, and how much.', false, 'Hidden. Only you and the person you paid know.'],
  ['You take money back out to a normal wallet.', true, 'Seen. Leaving is as public as walking in, so don’t do both on the same day with the same amount.']
];
async function quiz(p) {
  let right = 0;
  await tell('One pigeon is still here. Let’s see if you think like it does.', 'Coo');
  for (let i = 0; i < cards.length; i++) {
    const [q, seen, why] = cards[i];
    const a = await tell(`${q}<small>Can the pigeon see it? ${i + 1} of ${cards.length}</small>`, 'It sees that', 'It has no idea');
    const ok = (a === 0) === seen;
    right += ok;
    p.wow = seen ? 1 : 0;
    await tell(`${ok ? '' : 'Not quite. '}${why}`, i < cards.length - 1 ? 'Next' : 'Done');
  }
  p.wow = 0;
  world.score = right;
}

async function ending() {
  me.happy = true;
  const score = world.score === cards.length ? 'You think exactly like a pigeon.' : `You read the pigeon right ${world.score} out of ${cards.length} times.`;
  card.className = 'tall';
  ledger.hidden = true;
  card.hidden = false;
  card.innerHTML = `<p>${score} You shooed ${shooed} of them, and ${friends} more showed up. The curtain worked better.</p>
    <h3>Hang your own curtain</h3>
    <ol>
      <li>Open AnomaPay and sign in with a wallet or a passkey.</li>
      <li>Deposit a little USDT or USDC. The pigeons do see this part.</li>
      <li>Copy your Pay Address from the account menu and give it to a friend. Or paste theirs and pay them.</li>
    </ol>
    <div class="row"><a class="button pay" href="https://anomapay.app" target="_blank" rel="noopener">Open AnomaPay</a><button id="card-open">Make a postcard</button><button id="again" class="plain">Play again</button></div>
    <small>Small print: today AnomaPay’s proving service does see payment details while it builds the proof. It can’t spend your money. This game moves no real funds and isn’t made by Anoma.</small>`;
  $('#again').onclick = () => location.reload();
  $('#card-open').onclick = postcard;
}

// ---- the postcard ----
// Everything stays in the browser. The picture is drawn here and never uploaded.
function drawPostcard(pay, link) {
  const w = 1200, h = 675, c = document.createElement('canvas'), q = c.getContext('2d');
  c.width = w;
  c.height = h;
  const k = h / H, left = pay ? -170 : -10;
  q.fillStyle = C.cream;
  q.fillRect(0, 0, w, h);
  q.save();
  q.translate(left, 0);
  q.scale(k, k);
  backdrop(q);
  const flock = seats.slice(0, 34).map((s, i) => ({ x: s[0], y: s[1], s: s[2], z: s[3], face: s[0] < 760 ? 1 : -1, look: { x: 760, y: 480 }, mode: 'stand', seed: i, hop: 0, step: 0, wow: i % 5 === 0 ? 1 : 0 })).sort((a, b) => a.z - b.z || a.y - b.y);
  for (const p of flock) if (p.z < 2) pigeon(q, p, .4);
  q.drawImage(sheet(W, H, 1, room), 0, 0, W, H);
  curtains(q, 1, 0, 1);
  frame(q);
  for (const p of flock) if (p.z >= 2) pigeon(q, p, .4);
  letterbox(q, BOX.x, BOX.y, 1);
  sea(q, 0);
  q.restore();

  const x = pay ? 740 : 690, cw = w - x - 40;
  q.save();
  q.translate(x, pay ? 36 : 60);
  q.rotate(.012);
  poly(q, [0, 0], [cw, 0], [cw, pay ? 600 : 330], [0, pay ? 600 : 330]);
  cut(q, C.white, 0, 2);
  q.fillStyle = C.navy;
  q.textBaseline = 'top';
  const lines = pay ? ['Pay me', 'behind the curtain'] : ['I hung a curtain.', 'The pigeons', 'are furious.'];
  const size = pay ? 40 : 50;
  lines.forEach((t, i) => { q.font = `${size}px "Young Serif", Georgia, serif`; q.fillText(t, 28, 24 + i * size * 1.16); });
  q.font = pay ? '17px "Courier Prime", monospace' : '19px "Young Serif", Georgia, serif';
  if (pay) {
    const code = Anoma.qr(pay), n = code.getModuleCount(), px = Math.floor((cw - 56) / (n + 4)), full = px * (n + 4), ox = Math.round((cw - full) / 2), oy = 126;
    q.fillStyle = '#fff';
    q.fillRect(ox, oy, full, full);
    q.fillStyle = C.navy;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (code.isDark(i, j)) q.fillRect(ox + (j + 2) * px, oy + (i + 2) * px, px, px);
    q.textAlign = 'center';
    q.fillText(link ? 'Scan to open it in AnomaPay' : 'Scan for my AnomaPay address', cw / 2, oy + full + 16);
    q.fillText(link ? '' : `${pay.slice(0, 8)}…${pay.slice(-8)}`, cw / 2, oy + full + 44);
  } else {
    q.fillText('My crypto wallet was a glass house.', 28, 222);
    q.fillText('Now it has AnomaPay.', 28, 250);
    q.fillStyle = C.red;
    q.fillText('The Pigeons Know, a two minute game', 28, 286);
  }
  q.restore();
  return c;
}

async function postcard() {
  card.innerHTML = `<img id="pic" alt="A postcard of the house with its curtain closed and annoyed pigeons outside">
    <label for="own">Want to get paid with it? Paste your own Pay Address or payment request link from AnomaPay and it adds a QR code.</label>
    <input id="own" autocomplete="off" spellcheck="false" placeholder="Pay Address or anomapay.app link">
    <small id="note" role="status"></small>
    <div class="row"><button class="pay" id="save">Save postcard</button><button id="share" hidden>Share</button><button class="plain" id="back">Back</button></div>`;
  let pic, turn = 0;
  const show = (pay, link) => { pic = drawPostcard(pay, link); $('#pic').src = pic.toDataURL('image/png'); };
  const note = t => ($('#note').textContent = t);
  show();
  const file = () => new Promise(r => pic.toBlob(b => r(new File([b], 'the-pigeons-know.png', { type: 'image/png' }))));
  $('#own').oninput = async e => {
    const text = e.target.value.trim(), me = ++turn;
    let link = false;
    try { const u = new URL(text); link = u.protocol === 'https:' && /^(www\.)?anomapay\.app$/.test(u.hostname) && u.pathname.length > 1; } catch {}
    const good = link || (text && (await sdk) && await Anoma.isPayAddress(text));
    if (me !== turn) return;
    if (!text) { show(); note(''); }
    else if (text === address) { show(); note('That’s the practice one. Its keys vanish with this page, so money sent there would be lost. Use one from the AnomaPay app.'); }
    else if (good && (await sdk)) { show(text, link); note('Added. Scan it once yourself before you share it.'); }
    else { show(); note('That isn’t a complete Pay Address. Copy it again from AnomaPay.'); }
  };
  $('#save').onclick = async () => {
    const a = document.createElement('a'), url = URL.createObjectURL(await file());
    a.href = url;
    a.download = 'the-pigeons-know.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  const probe = await file();
  if (navigator.canShare && navigator.canShare({ files: [probe] }) && $('#share')) {
    $('#share').hidden = false;
    $('#share').onclick = async () => { try { await navigator.share({ files: [await file()], text: 'I hung a curtain. The pigeons are furious.' }); } catch {} };
  }
  $('#back').onclick = ending;
}

// ---- drawing ----
function bubble(s) {
  const p = s.p, size = Math.max(26, 12.5 / (scale / Math.min(2, devicePixelRatio || 1)));
  g.save();
  g.font = `${size}px "Young Serif", Georgia, serif`;
  const w = g.measureText(s.text).width + size * 1.3, h = size * 1.75;
  const x = Math.max(w / 2 + 12, Math.min(W - w / 2 - 12, p.x)), y = p.y - 150 * p.s - h * .4;
  g.translate(x, y);
  g.scale(s.k, s.k);
  const tail = Math.max(-w / 2 + 24, Math.min(w / 2 - 24, p.x - x));
  poly(g, [-w / 2, -h / 2], [w / 2, -h / 2 + 3], [w / 2 - 3, h / 2], [tail + 12, h / 2], [tail, h / 2 + 17], [tail - 10, h / 2], [-w / 2 + 2, h / 2 - 2]);
  cut(g, C.white, 0, 1.6);
  g.fillStyle = C.navy;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s.text, 0, size * .06);
  g.restore();
}

const ROPE = { x: 1096, y: 330 };
function rope() {
  if (world.rope <= 0) return;
  const y = ROPE.y + (120 + world.pull * 190) * world.rope;
  g.strokeStyle = C.navy;
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(ROPE.x, ROPE.y);
  g.lineTo(ROPE.x, y);
  g.stroke();
  blob(g, ROPE.x, y + 20, 24 + (world.grab ? 0 : Math.sin(world.t * 5) * 3), 27);
  cut(g, C.gold, 4);
}

function inside(t) {
  g.drawImage(roomSheet(), 0, 0, W, H);
  lamp(g, world.swing);
  for (const d of world.ducks) if (d.z < 2) duck(g, d);
  if (world.bear) bear(g, world.bear);
  if (world.shorts) { line(g); shorts(g, world.shorts, t); }
  if (world.secret && world.peek > 0) {
    if (world.secret === 'karaoke') karaoke(g, 900, 772, t);
    if (world.secret === 'trampoline') trampoline(g, me.x, 776);
    if (world.secret === 'gnomes') for (let i = 0; i < 12; i++) gnome(g, 400 + i * 62 + (i > 3 ? 20 : 0), 768 - Math.abs(Math.sin(t * 6 + i)) * 12, .72, Math.sin(t * 6 + i) * .1);
  }
  man(g, me, t);
  for (const b of world.boxes) box(g, b);
  for (const d of world.ducks) if (d.z === 2) duck(g, d);
}
let roomK = 0, roomC;
function roomSheet() {
  if (roomK !== scale) { roomC = sheet(W, H, scale, room); roomK = scale; }
  return roomC;
}

function secretLife(t) {
  if (!world.secret) return;
  const on = world.peek > 0;
  me.hop = on && world.secret === 'trampoline' ? 36 + Math.abs(Math.sin(t * 4)) * 72 : 0;
  if (on) {
    me.happy = true;
    me.right = world.secret === 'karaoke' ? -2.3 + Math.sin(t * 8) * .12 : -1.1 + Math.sin(t * 8) * .25;
    me.left = -2 - Math.sin(t * 8) * .25;
    me.bend = world.secret === 'karaoke' ? -1 : 0;
  } else { me.right = 1.35; me.left = 1.75; me.bend = .1; }
}

let last = 0;
function frameLoop(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0);
  last = now;
  world.t += dt;
  const t = world.t;
  for (const w of [...tweens]) {
    w.k = Math.min(1, w.k + dt * 1000 / w.ms);
    const e = w.f(w.k);
    for (const k in w.to) w.o[k] = w.from[k] + (w.to[k] - w.from[k]) * e;
    if (w.k >= 1) { tweens.delete(w); w.done(); }
  }
  world.swing = Math.sin(t * 1.1) * .03;
  secretLife(t);
  for (const p of world.pigeons) {
    p.step = Math.max(0, p.step - dt);
    if (p.mode === 'stand' && Math.random() < dt * .16) { p.hop = 6; move(p, { hop: 0 }, 170); p.step = .3; }
  }

  g.setTransform(scale, 0, 0, scale, side * scale, 0);
  g.drawImage(back, -PAD, 0, W + PAD * 2, H);
  const birds = [...world.pigeons].sort((a, b) => a.z - b.z || a.y - b.y);
  for (const p of birds) if (p.z < 2 && p.mode === 'stand') pigeon(g, p, t);
  inside(t);
  curtains(g, world.curtain, t, 1 - world.peek * .94);
  g.drawImage(houseFront, 0, 0, W, H);
  rope();
  for (const p of birds) if (p.z >= 2 && p.mode === 'stand') pigeon(g, p, t);
  if (world.post > 0) letterbox(g, BOX.x, BOX.y, world.post);
  if (world.letter) envelope(g, world.letter);
  sea(g, calm ? 0 : t);
  for (const p of birds) if (p.mode === 'fly') pigeon(g, p, t);
  for (const f of world.flashes) {
    f.k -= dt * 5;
    g.save();
    g.globalAlpha = Math.max(0, f.k);
    g.translate(f.x, f.y);
    g.rotate(f.k);
    g.beginPath();
    for (let i = 0; i < 16; i++) g.lineTo(Math.cos(i * .393) * (i % 2 ? 14 : 46), Math.sin(i * .393) * (i % 2 ? 14 : 46));
    g.fillStyle = '#fff';
    g.fill();
    g.restore();
  }
  world.flashes = world.flashes.filter(f => f.k > 0);
  for (const c of world.coins) { blob(g, c.x, c.y, 21 * Math.abs(Math.cos(t * 9)) + 3, 21); cut(g, C.gold, 4, 2); }
  for (const s of world.says) bubble(s);

  const n = watching();
  if (count.dataset.n !== String(n)) {
    count.dataset.n = n;
    count.innerHTML = `<b>${n}</b> pigeon${n === 1 ? '' : 's'} watching`;
  }
  requestAnimationFrame(frameLoop);
}

// ---- hands ----
const at = e => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * (W + side * 2) - side, (e.clientY - r.top) / r.height * H]; };
view.addEventListener('pointerdown', e => {
  const [x, y] = at(e);
  if (world.rope > .5 && Math.abs(x - ROPE.x) < 90 && y > ROPE.y - 20 && y < ROPE.y + 240) {
    world.grab = y;
    view.setPointerCapture(e.pointerId);
    return;
  }
  const hit = standing().filter(p => Math.hypot(x - p.x, y - (p.y - 66 * p.s)) < 74 * p.s).sort((a, b) => b.z - a.z || b.y - a.y)[0];
  if (hit) shoo(hit);
});
view.addEventListener('pointermove', e => {
  const [x, y] = at(e);
  if (world.grab) {
    world.pull = Math.max(0, Math.min(1, (y - world.grab) / 190));
    world.curtain = Math.max(world.curtain, world.pull * .8);
    if (world.pull > .92 && world.onClosed) { world.grab = 0; world.onClosed(); }
  }
  view.style.cursor = world.rope > .5 && Math.abs(x - ROPE.x) < 90 ? 'grab' : canShoo && standing().some(p => Math.hypot(x - p.x, y - (p.y - 66 * p.s)) < 60 * p.s) ? 'pointer' : '';
});
addEventListener('pointerup', () => {
  if (!world.grab) return;
  world.grab = 0;
  move(world, { pull: 0, curtain: 0 }, 300);
});
addEventListener('keydown', e => { if (world.onClosed && (e.key === 'ArrowDown' || e.key === 'Enter')) world.onClosed(); });

$('#start').onclick = play;
document.fonts.ready.then(() => { fit(); requestAnimationFrame(frameLoop); });
