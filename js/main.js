import { CONFIG, LINES } from './config.js';
import { colourOf, randomPocketIndex, returnFor, betName, oddsText, betNumbers, WHEEL_ORDER } from './rules.js';
import { Stage } from './scene.js';
import { Board, chipSVG } from './board.js';
import { sound } from './audio.js';
import { WIN_ANIMS, LOSE_ANIMS } from './characters.js';

const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (arr, not) => {
  const options = arr.filter((a) => a !== not);
  return options[Math.floor(Math.random() * options.length)];
};
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const SAVE_KEY = 'johns-casino-v1';

const stage = new Stage($('#scene'));
stage.wheel.onClack = (v) => sound.clack(v);
stage.shot('title', 0.01);

const S = {
  mode: null,
  players: [],
  turn: 0,
  phase: 'title',
  round: 0,
  history: [],
  stack: [],
  lastPlaced: null,
  streaks: {},
};

// ---------- saving ----------
function save() {
  localStorage.setItem(
    SAVE_KEY,
    JSON.stringify({ mode: S.mode, round: S.round, history: S.history, players: S.players.map((p) => ({ id: p.id, balance: p.balance, lastBets: p.lastBets, chip: p.chip })) })
  );
}
function loadSave() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY));
  } catch {
    return null;
  }
}

function makePlayers(mode) {
  const { john, yaz } = CONFIG.people;
  if (mode === 'together') return [{ id: 'team', name: `${john.name} & ${yaz.name}`, short: 'J&Y', colour: '#f3cd6b', chars: ['john', 'yaz'] }];
  return [
    { id: 'john', name: john.name, short: 'J', colour: john.colour, chars: ['john'] },
    { id: 'yaz', name: yaz.name, short: 'Y', colour: yaz.colour, chars: ['yaz'] },
  ];
}

function startGame(mode, saved = null) {
  S.mode = mode;
  S.players = makePlayers(mode).map((p) => {
    const s = saved?.players.find((q) => q.id === p.id);
    return { ...p, balance: s ? s.balance : CONFIG.startingChips, bets: {}, lastBets: s?.lastBets || {}, chip: s?.chip || 5 };
  });
  S.history = saved?.history || [];
  S.streaks = {};
  S.round = saved?.round || 0;
  save();
  $('#title').classList.add('hidden');
  board.showMarker(S.history[0] ?? null);
  renderHistory();
  enterBetting(true);
}

// ---------- dealer talk ----------
const dealer = () => CONFIG.dealers[S.round % 2];
let captionTimer;
function say(line, text = LINES[line], who = dealer()) {
  const others = CONFIG.dealers.filter((d) => d.id !== who.id).map((d) => d.id);
  const played = sound.voice(who.id, line, others);
  const speaker = played ? CONFIG.dealers.find((d) => d.id === played.who) : who;
  const secs = played ? played.seconds : 1.6;
  stage.people[speaker.id].talk(Math.min(secs, 3));
  const cap = $('#caption');
  cap.innerHTML = `<b>${speaker.name}:</b> ${text}`;
  cap.classList.remove('hidden');
  cap.style.animation = 'none';
  void cap.offsetWidth;
  cap.style.animation = '';
  clearTimeout(captionTimer);
  captionTimer = setTimeout(() => cap.classList.add('hidden'), Math.max(2200, secs * 1000 + 600));
  return secs;
}

// ---------- betting ----------
const board = new Board($('#board-wrap'), placeBet);
const current = () => S.players[S.turn];

function panelLift() {
  const panel = $('#panel');
  if (panel.classList.contains('hidden') || panel.classList.contains('down')) return 0;
  return panel.getBoundingClientRect().height * 0.5 - 20;
}

function enterBetting(first = false) {
  S.phase = 'betting';
  S.turn = 0;
  S.stack = [];
  for (const p of S.players) p.bets = {};
  hideBanner();
  const panel = $('#panel');
  panel.classList.remove('hidden', 'down');
  for (const id of ['john', 'yaz']) stage.people[id].play('idle');
  requestAnimationFrame(() => stage.shot('bet', first ? 2.2 : 1.8, { lift: panelLift() }));
  stage.people[dealer().id].play('wave');
  if (first && S.round === 0) {
    say('merry-christmas', LINES['merry-christmas'], CONFIG.dealers[1]);
    setTimeout(() => S.phase === 'betting' && say('welcome'), 2300);
    setTimeout(() => S.phase === 'betting' && turnPrompt(), 4900);
  } else turnPrompt();
  updateUI();
}

function turnPrompt() {
  if (S.mode === 'versus') say(S.turn === 0 ? 'john-turn' : 'yaz-turn');
  else say('place-bets');
}

function info(text, warn = false) {
  const el = $('#bet-info');
  el.textContent = text;
  el.style.color = warn ? '#ff9a9a' : '';
  if (warn) {
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }
}

function placeBet(key) {
  if (S.phase !== 'betting') return;
  sound.unlock();
  const p = current();
  let v = p.chip;
  if (p.balance <= 0) return info('No chips left to bet', true);
  if (p.balance < v) v = p.balance;
  p.bets[key] = (p.bets[key] || 0) + v;
  p.balance -= v;
  S.stack.push({ pi: S.turn, key, v });
  S.lastPlaced = key;
  sound.chip(0.9 + Math.random() * 0.2);
  board.flash(key);
  info(`${betName(key)} · pays ${oddsText(key)}`);
  updateUI(key);
}

const actions = {
  undo() {
    const i = S.stack.findLastIndex((s) => s.pi === S.turn);
    if (i < 0) return info('Nothing to undo', true);
    const { key, v } = S.stack.splice(i, 1)[0];
    const p = current();
    p.bets[key] -= v;
    if (p.bets[key] <= 0) delete p.bets[key];
    p.balance += v;
    sound.chip(0.8);
    info('');
  },
  clear() {
    const p = current();
    p.balance += sum(p.bets);
    p.bets = {};
    S.stack = S.stack.filter((s) => s.pi !== S.turn);
    sound.chip(0.7);
    info('');
  },
  repeat() {
    const p = current();
    const total = sum(p.lastBets);
    if (!total) return info('No bets from last time yet', true);
    if (total > p.balance) return info(`You need ${total} chips for that`, true);
    for (const [key, v] of Object.entries(p.lastBets)) {
      p.bets[key] = (p.bets[key] || 0) + v;
      S.stack.push({ pi: S.turn, key, v });
    }
    p.balance -= total;
    sound.chip();
    info(`Same again: ${total} chips`);
  },
  double() {
    const p = current();
    const total = sum(p.bets);
    if (!total) return info('Place a bet first', true);
    if (total > p.balance) return info('Not enough chips to double', true);
    for (const [key, v] of Object.entries(p.bets)) {
      p.bets[key] += v;
      S.stack.push({ pi: S.turn, key, v });
    }
    p.balance -= total;
    sound.chip(1.1);
    info(`Doubled: ${total * 2} chips on the table`);
  },
};

document.querySelectorAll('.act').forEach((b) =>
  b.addEventListener('click', () => {
    if (S.phase !== 'betting') return;
    actions[b.dataset.act]();
    updateUI();
  })
);

$('#go').addEventListener('click', () => {
  if (S.phase !== 'betting') return;
  sound.unlock();
  if (S.mode === 'versus' && S.turn === 0) {
    S.turn = 1;
    sound.button();
    info('');
    turnPrompt();
    updateUI();
    return;
  }
  if (!S.players.some((p) => sum(p.bets) > 0)) return info('Tap the board to place a bet first', true);
  spin();
});

function topUp() {
  const p = current();
  p.balance += CONFIG.topUp;
  sound.fanfare();
  info(`The bank gave ${p.name} ${CONFIG.topUp} chips`);
  save();
  updateUI();
}

function buildChipTray() {
  const tray = $('#chips');
  tray.replaceChildren();
  for (const v of CONFIG.chipValues) {
    const b = document.createElement('button');
    b.className = 'chip-btn';
    b.dataset.v = v;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '-25 -25 50 50');
    chipSVG(svg, 0, -2, v, null, 22);
    b.appendChild(svg);
    b.addEventListener('click', () => {
      current().chip = v;
      sound.chip(1.2);
      updateUI();
    });
    tray.appendChild(b);
  }
}
buildChipTray();

function updateUI(popKey = null) {
  // Player cards
  const wrap = $('#players');
  wrap.replaceChildren();
  S.players.forEach((p, i) => {
    const c = document.createElement('div');
    const betting = S.phase === 'betting';
    c.className = 'pcard' + (betting && S.mode === 'versus' ? (i === S.turn ? ' active' : ' waiting') : '');
    const onTable = sum(p.bets);
    c.innerHTML = `<div class="dot" style="background:${p.colour}">${p.short}</div><div><div class="name">${p.name}</div><div class="bal">${p.balance}<small> chips${onTable ? ` · ${onTable} bet` : ''}</small></div></div>`;
    wrap.appendChild(c);
  });
  if (S.phase !== 'betting') return;
  const p = current();
  // Chips on the board
  const chips = [];
  S.players.forEach((q, i) => {
    for (const [key, amount] of Object.entries(q.bets)) {
      chips.push({ key, amount, ring: S.mode === 'versus' ? q.colour : null, offset: S.mode === 'versus' ? (i === 0 ? -5 : 5) : 0, pop: i === S.turn });
    }
  });
  board.render(chips, popKey);
  // Chip tray
  document.querySelectorAll('.chip-btn').forEach((b) => {
    const v = Number(b.dataset.v);
    b.classList.toggle('sel', v === p.chip);
    b.classList.toggle('off', v > p.balance && v !== p.chip);
  });
  // Turn text and the big button
  const go = $('#go');
  const lastTurn = S.mode !== 'versus' || S.turn === 1;
  go.textContent = lastTurn ? 'SPIN' : `${S.players[1].name}'s turn ›`;
  go.style.fontSize = lastTurn ? '' : '20px';
  const anyBets = S.players.some((q) => sum(q.bets) > 0);
  go.classList.toggle('pulse', lastTurn && anyBets);
  const tb = $('#turn');
  if (p.balance <= 0 && !sum(p.bets)) {
    tb.innerHTML = `${S.mode === 'versus' ? p.name + ' is' : "You're"} out of chips! <button class="gold-btn" id="topup" style="height:46px;font-size:18px;min-width:0">Get ${CONFIG.topUp} free chips</button>`;
    $('#topup').onclick = topUp;
  } else {
    tb.textContent = S.mode === 'versus' ? `${p.name}, place your bets` : 'Place your bets';
    tb.style.color = S.mode === 'versus' ? p.colour : '';
  }
}

function renderHistory() {
  $('#history').innerHTML = S.history
    .slice(0, window.innerWidth < 900 ? 6 : 10)
    .map((n) => `<div class="hnum ${colourOf(n)}">${n}</div>`)
    .join('');
}

// ---------- the spin ----------
async function spin() {
  S.phase = 'spinning';
  for (const p of S.players) if (sum(p.bets)) p.lastBets = { ...p.bets };
  $('#panel').classList.add('down');
  info('');
  sound.button();
  say('no-more-bets');
  const d = stage.people[dealer().id];
  d.play('flick');
  for (const id of ['john', 'yaz']) stage.people[id].play('watch');
  stage.shot('spin', 1.4, { lift: 0 });
  updateUI();
  await wait(500);
  const index = randomPocketIndex();
  sound.rollStart();
  const settle = stage.wheel.spin(index);
  const st = stage.wheel.spinState;
  setTimeout(() => {
    stage.followBall = true;
    stage.shot('result', 2.6);
  }, st.tDrop * 1000 - 300);
  const n = await settle;
  sound.rollStop();
  S.history.unshift(n);
  S.history = S.history.slice(0, 20);
  renderHistory();
  board.showMarker(n);
  showNumber(n);
  await wait(400);
  const colourWord = { red: 'red', black: 'black', green: 'green' }[colourOf(n)];
  say(`number-${n}`, `${n}, ${colourWord}!`);
  await wait(2300);
  stage.followBall = false;
  settleUp(n);
}

function showNumber(n) {
  const c = colourOf(n);
  const b = $('#banner');
  b.className = '';
  b.innerHTML = `<div class="num ${c}">${n}</div><div class="word">${c.toUpperCase()}${n ? ` · ${n % 2 ? 'ODD' : 'EVEN'}` : ''}</div>`;
}
function hideBanner() {
  $('#banner').classList.add('hidden');
  $('#tap-on').classList.add('hidden');
}

let continueTimer = null;
async function settleUp(n) {
  S.phase = 'reacting';
  const results = S.players.map((p) => {
    const staked = sum(p.bets);
    let returned = 0;
    let straightHit = false;
    for (const [key, v] of Object.entries(p.bets)) {
      const r = returnFor(key, v, n);
      returned += r;
      if (r && betNumbers(key).length === 1) straightHit = true;
    }
    p.balance += returned;
    return { p, staked, returned, net: returned - staked, big: straightHit || returned - staked >= 100 };
  });
  const straights = S.players.flatMap((p) => Object.keys(p.bets).filter((k) => betNumbers(k).length === 1).map((k) => betNumbers(k)[0]));
  for (const p of S.players) p.bets = {};
  for (const r of results) if (r.staked) S.streaks[r.p.id] = r.net > 0 ? (S.streaks[r.p.id] || 0) + 1 : 0;
  S.round++;
  save();
  updateUI();

  // Swing round to John and Yaz.
  hideBanner();
  stage.shot('react', 2.2);
  await wait(1300);
  const netFor = (charId) => results.find((r) => r.p.chars.includes(charId));
  let lastWin = null,
    lastLose = null;
  for (const id of ['john', 'yaz']) {
    const r = netFor(id);
    const c = stage.people[id];
    if (!r || r.staked === 0) c.play(S.mode === 'versus' && results.some((x) => x.net > 0) ? 'clap' : 'shrug');
    else if (r.net > 0) c.play((lastWin = pick(WIN_ANIMS, lastWin)));
    else if (r.net < 0) c.play((lastLose = pick(LOSE_ANIMS, lastLose)));
    else c.play('shrug');
  }
  const anyWin = results.some((r) => r.net > 0);
  const big = results.some((r) => r.big && r.net > 0);
  for (const dl of CONFIG.dealers) stage.people[dl.id].play(anyWin ? 'clap' : 'idle');
  if (anyWin) {
    sound.fanfare(big);
    if (big) stage.confetti.burst(stage.people.john.root.position.clone().lerp(stage.people.yaz.root.position, 0.5));
    say(winLine(results, big));
  } else {
    sound.sadTrombone();
    // A single-number bet that missed by one pocket on the wheel.
    const i = WHEEL_ORDER.indexOf(n);
    const neighbours = [WHEEL_ORDER[(i + 1) % 37], WHEEL_ORDER[(i + 36) % 37]];
    say(straights.some((s) => neighbours.includes(s)) ? 'so-close' : 'unlucky');
  }

  // Message
  const line = (r) => {
    if (!r.staked) return `${r.p.name} sat this one out`;
    if (r.net > 0) return `<span class="win">${S.mode === 'versus' ? r.p.name : 'You'} won ${r.net} chips!</span>`;
    if (r.net < 0) return `<span class="lose">${S.mode === 'versus' ? r.p.name + ' lost' : 'Unlucky, you lost'} ${-r.net} chips</span>`;
    return `${S.mode === 'versus' ? r.p.name : 'You'} broke even`;
  };
  const b = $('#banner');
  b.className = 'result';
  b.innerHTML = `<div class="msg">${results.map(line).join('<br>')}<small>The ball landed on ${n} ${colourOf(n)}</small></div>`;
  await wait(1200);
  $('#tap-on').classList.remove('hidden');
  continueTimer = setTimeout(nextRound, 6500);
}

function winLine(results, big) {
  if (big) return 'big-winner';
  const winners = results.filter((r) => r.net > 0);
  if (S.mode === 'versus' && winners.length === 1) {
    const who = winners[0].p.id === 'john' ? 'papa' : 'yaz';
    const streak = S.streaks[winners[0].p.id] || 0;
    if (streak >= 3) return `${who}-on-fire`;
    if (streak === 2) return `${who}-wins-again`;
  }
  if (S.mode === 'together' && (S.streaks.team || 0) >= 3) return Math.random() < 0.5 ? 'papa-on-fire' : 'yaz-on-fire';
  return 'winner';
}

function nextRound() {
  if (S.phase !== 'reacting') return;
  clearTimeout(continueTimer);
  for (const dl of CONFIG.dealers) stage.people[dl.id].play('idle');
  enterBetting();
}
$('#scene').addEventListener('pointerdown', () => {
  if (S.phase === 'reacting' && !$('#tap-on').classList.contains('hidden')) nextRound();
});
$('#banner').addEventListener('pointerdown', nextRound);
$('#tap-on').addEventListener('pointerdown', nextRound);

// ---------- title and menu ----------
function showTitle() {
  S.phase = 'title';
  clearTimeout(continueTimer);
  $('#panel').classList.add('hidden');
  hideBanner();
  $('#caption').classList.add('hidden');
  $('#players').replaceChildren();
  $('#history').replaceChildren();
  stage.shot('title', 2);
  $('#xmas').innerHTML = `${CONFIG.christmasMessage}<small>${CONFIG.christmasFrom}</small>`;
  const saved = loadSave();
  const btns = $('#title-buttons');
  btns.replaceChildren();
  const add = (cls, ico, big, small, fn) => {
    const b = document.createElement('button');
    b.className = 'mode-btn ' + cls;
    b.innerHTML = `<span class="ico">${ico}</span><span><span class="big">${big}</span><span class="small">${small}</span></span>`;
    b.addEventListener('click', () => {
      sound.unlock();
      sound.button();
      fn();
    });
    btns.appendChild(b);
  };
  if (saved?.mode) {
    const bal = saved.players.map((p) => `${p.id === 'team' ? '' : (p.id === 'john' ? 'John ' : 'Yaz ')}${p.balance}`).join(' · ');
    add('carry', '▶', 'Carry on playing', `${saved.mode === 'together' ? 'Playing together' : 'John v Yaz'} · ${bal} chips`, () => startGame(saved.mode, saved));
  }
  add('', '🤝', 'Play together', `John & Yaz share one pile of ${CONFIG.startingChips} chips`, () => startGame('together'));
  add('', '⚔️', 'John v Yaz', `${CONFIG.startingChips} chips each, take turns to bet`, () => startGame('versus'));
  $('#title').classList.remove('hidden');
}

$('#menu-btn').addEventListener('click', () => {
  sound.button();
  $('#m-sound').textContent = `Sound: ${sound.muted ? 'Off' : 'On'}`;
  $('#payouts').classList.add('hidden');
  $('#menu').classList.remove('hidden');
});
$('#m-sound').addEventListener('click', () => {
  sound.unlock();
  sound.setMuted(!sound.muted);
  $('#m-sound').textContent = `Sound: ${sound.muted ? 'Off' : 'On'}`;
});
$('#m-payouts').addEventListener('click', () => $('#payouts').classList.toggle('hidden'));
$('#m-close').addEventListener('click', () => $('#menu').classList.add('hidden'));
$('#m-new').addEventListener('click', () => {
  if (S.phase === 'spinning') return;
  $('#menu').classList.add('hidden');
  showTitle();
});

window.addEventListener('resize', () => {
  if (S.phase === 'betting') stage.shot('bet', 0.3, { lift: panelLift() });
  renderHistory();
});
document.addEventListener('gesturestart', (e) => e.preventDefault());
// iPads pause sound when you switch apps or lock the screen; any tap brings it back.
for (const ev of ['pointerdown', 'touchend', 'click']) document.addEventListener(ev, () => sound.unlock(), { capture: true, passive: true });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && sound.ctx) sound.ctx.resume().catch(() => {});
});

// ---------- main loop ----------
function loop() {
  stage.frame();
  sound.rollLevel(stage.wheel.roll.level, stage.wheel.roll.speed);
  requestAnimationFrame(loop);
}
showTitle();
loop();

// for testing
window.__jc = { S, stage, startGame, placeBet, spin, sound };
