import { numberAt, cellOf, colourOf, insideKey, betNumbers, OUTSIDE } from './rules.js';

const NS = 'http://www.w3.org/2000/svg';
const CW = 66; // cell width
const CH = 74; // cell height
const ZW = 62; // zero width
const RH = 60; // outside row height
const PAD = 8;
const X0 = PAD + ZW;
const Y0 = PAD;
const W = X0 + 13 * CW + PAD;
const H = Y0 + 3 * CH + 2 * RH + PAD;
const EDGE = 0.24; // how close to a line counts as "on the line" (fraction of a cell)

const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
};

const gx = (x) => X0 + x * CW;
const gy = (y) => Y0 + y * CH;

const OUTSIDE_RECTS = {
  dozen1: [0, 3, 4, RH],
  dozen2: [4, 3, 4, RH],
  dozen3: [8, 3, 4, RH],
  low: [0, 'o', 2, RH],
  even: [2, 'o', 2, RH],
  red: [4, 'o', 2, RH],
  black: [6, 'o', 2, RH],
  odd: [8, 'o', 2, RH],
  high: [10, 'o', 2, RH],
};
const rectFor = (key) => {
  if (key.startsWith('col')) {
    const row = 3 - Number(key[3]); // col3 = top row
    return { x: gx(12), y: gy(row), w: CW, h: CH };
  }
  const [cx, r, cw, h] = OUTSIDE_RECTS[key];
  return { x: gx(cx), y: r === 'o' ? gy(3) + RH : gy(3), w: cw * CW, h };
};

// Where the chip sits for a bet.
export function anchorFor(key) {
  if (!key.startsWith('n:')) {
    const r = rectFor(key);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }
  const nums = betNumbers(key);
  const real = nums.filter((n) => n > 0);
  const centre = (n) => {
    const c = cellOf(n);
    return { x: c.col + 0.5, y: c.row + 0.5 };
  };
  if (nums.length === 1 && nums[0] === 0) return { x: PAD + ZW / 2, y: gy(1.5) };
  if (nums.includes(0)) {
    if (nums.length === 2) return { x: gx(0), y: gy(centre(real[0]).y) };
    if (nums.length === 4) return { x: gx(0), y: gy(3) };
    return { x: gx(0), y: gy(real.includes(1) ? 2 : 1) }; // trios
  }
  if (nums.length === 3) return { x: gx(centre(nums[0]).x), y: gy(3) };
  if (nums.length === 6) return { x: gx(cellOf(nums[0]).col + 1), y: gy(3) };
  const pts = nums.map(centre);
  return { x: gx(pts.reduce((a, p) => a + p.x, 0) / pts.length), y: gy(pts.reduce((a, p) => a + p.y, 0) / pts.length) };
}

// Work out which bet a tap on the number grid means. x, y are in cell units.
function insideBetAt(x, y) {
  const col = Math.min(11, Math.max(0, Math.floor(x)));
  const row = Math.min(2, Math.max(0, Math.floor(y)));
  const fx = x - Math.floor(x),
    fy = y - Math.floor(y);
  const nearV = fx < EDGE || fx > 1 - EDGE;
  const nearH = fy < EDGE || fy > 1 - EDGE;
  const lx = Math.round(x),
    ly = Math.round(y);
  const n = (c, r) => numberAt(c, r);
  if (nearV && nearH) {
    if (lx === 0) {
      if (ly === 3) return insideKey([0, 1, 2, 3]);
      if (ly === 0) return insideKey([0, 3]);
      return insideKey([0, n(0, ly - 1), n(0, ly)]);
    }
    if (lx === 12) return nearH && ly > 0 && ly < 3 ? insideKey([n(11, ly - 1), n(11, ly)]) : insideKey([n(11, row)]);
    if (ly === 3) return insideKey([lx - 1, lx].flatMap((c) => [n(c, 0), n(c, 1), n(c, 2)]));
    if (ly === 0) return insideKey([n(lx - 1, 0), n(lx, 0)]);
    return insideKey([n(lx - 1, ly - 1), n(lx, ly - 1), n(lx - 1, ly), n(lx, ly)]);
  }
  if (nearV) {
    if (lx === 0) return insideKey([0, n(0, row)]);
    if (lx === 12) return insideKey([n(11, row)]);
    return insideKey([n(lx - 1, row), n(lx, row)]);
  }
  if (nearH) {
    if (ly === 3) return insideKey([n(col, 0), n(col, 1), n(col, 2)]);
    if (ly === 0) return insideKey([n(col, 0)]);
    return insideKey([n(col, ly - 1), n(col, ly)]);
  }
  return insideKey([n(col, row)]);
}

const CHIP_COLOURS = [
  [100, '#1d1d24', '#f3cd6b'],
  [25, '#1f9a4a', '#fff'],
  [10, '#2c63d6', '#fff'],
  [5, '#d8282e', '#fff'],
  [1, '#f4f1ea', '#333'],
];
export const chipStyle = (v) => CHIP_COLOURS.find(([min]) => v >= min) || CHIP_COLOURS[4];

export function chipSVG(parent, x, y, amount, ring, r = 19) {
  const [, fill, ink] = chipStyle(amount);
  const g = el('g', { class: 'chip', transform: `translate(${x},${y})` }, parent);
  el('circle', { r: r + 2, cy: 3, fill: 'rgba(0,0,0,0.35)' }, g);
  el('circle', { r, fill, stroke: ring || 'none', 'stroke-width': ring ? 4 : 0 }, g);
  el('circle', { r: r - 4, fill: 'none', stroke: ink === '#333' ? '#c33' : '#fff', 'stroke-width': 4, 'stroke-dasharray': '5 6' }, g);
  el('circle', { r: r - 8, fill, stroke: 'rgba(255,255,255,0.35)', 'stroke-width': 1 }, g);
  const t = el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: ink, 'font-size': amount >= 100 ? 12 : 14, 'font-weight': 700 }, g);
  t.textContent = amount;
  return g;
}

export class Board {
  constructor(container, onBet) {
    this.onBet = onBet;
    const svg = (this.svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'board' }));
    container.appendChild(svg);
    const defs = el('defs', {}, svg);
    const grad = el('radialGradient', { id: 'felt', cx: '50%', cy: '40%', r: '75%' }, defs);
    el('stop', { offset: '0%', 'stop-color': '#21924f' }, grad);
    el('stop', { offset: '100%', 'stop-color': '#0f5f31' }, grad);
    el('rect', { x: 0, y: 0, width: W, height: H, rx: 16, fill: 'url(#felt)' }, svg);

    const lines = { stroke: 'rgba(255,255,255,0.9)', 'stroke-width': 2.5, fill: 'transparent' };
    this.cells = {};
    // Zero
    const zp = `${gx(0)},${gy(0)} ${PAD + 10},${gy(0)} ${PAD},${gy(1.5)} ${PAD + 10},${gy(3)} ${gx(0)},${gy(3)}`;
    this.cells[0] = el('polygon', { points: zp, ...lines, fill: '#0f8a3c' }, svg);
    this._label(svg, '0', PAD + ZW / 2 + 2, gy(1.5), 30);
    for (let c = 0; c < 12; c++)
      for (let r = 0; r < 3; r++) {
        const n = numberAt(c, r);
        this.cells[n] = el('rect', { x: gx(c), y: gy(r), width: CW, height: CH, ...lines }, svg);
        el('ellipse', { cx: gx(c + 0.5), cy: gy(r + 0.5), rx: CW * 0.36, ry: CH * 0.3, fill: colourOf(n) === 'red' ? '#d42a2a' : '#141418' }, svg);
        this._label(svg, String(n), gx(c + 0.5), gy(r + 0.5), 26);
      }
    for (const key of [...Object.keys(OUTSIDE)]) {
      const r = rectFor(key);
      this.cells[key] = el('rect', { x: r.x, y: r.y, width: r.w, height: r.h, ...lines }, svg);
      const cx = r.x + r.w / 2,
        cy = r.y + r.h / 2;
      if (key === 'red' || key === 'black') {
        el('polygon', { points: `${cx},${cy - 20} ${cx + 36},${cy} ${cx},${cy + 20} ${cx - 36},${cy}`, fill: key === 'red' ? '#d42a2a' : '#141418', stroke: '#fff', 'stroke-width': 1.5 }, svg);
      } else {
        const text = { low: '1 to 18', high: '19 to 36', even: 'EVEN', odd: 'ODD', dozen1: '1st 12', dozen2: '2nd 12', dozen3: '3rd 12' }[key] || '2 to 1';
        this._label(svg, text, cx, cy, key.startsWith('col') ? 18 : 22);
      }
    }
    // Winning number marker, chips, and the invisible tap areas on top.
    this.marker = el('g', { class: 'marker', visibility: 'hidden' }, svg);
    el('ellipse', { cx: 0, cy: 6, rx: 15, ry: 6, fill: 'rgba(0,0,0,0.35)' }, this.marker);
    el('path', { d: 'M-11,4 L-8,-16 L8,-16 L11,4 Z', fill: '#f5f5f5', stroke: '#c9a24a', 'stroke-width': 2 }, this.marker);
    el('ellipse', { cx: 0, cy: -16, rx: 9, ry: 4, fill: '#f3cd6b' }, this.marker);
    this.chipLayer = el('g', {}, svg);
    this.highlightLayer = el('g', {}, svg);

    const hit = { fill: 'transparent', class: 'hit' };
    const grid = el('rect', { x: gx(0) - CW * 0.18, y: gy(0), width: 12 * CW + CW * 0.18, height: 3 * CH + CH * 0.22, ...hit }, svg);
    grid.addEventListener('pointerdown', (e) => {
      const p = this._pt(e);
      this._bet(insideBetAt(Math.max(0, (p.x - X0) / CW), Math.max(0, (p.y - Y0) / CH)), e);
    });
    const zero = el('polygon', { points: `${gx(0) - CW * 0.18},${gy(0)} ${PAD},${gy(0)} ${PAD},${gy(3)} ${gx(0) - CW * 0.18},${gy(3)}`, ...hit }, svg);
    zero.addEventListener('pointerdown', (e) => this._bet(insideKey([0]), e));
    for (const key of Object.keys(OUTSIDE)) {
      const r = rectFor(key);
      const top = key.startsWith('dozen') ? CH * 0.22 : 0;
      const a = el('rect', { x: r.x, y: r.y + top, width: r.w, height: r.h - top, ...hit }, svg);
      a.addEventListener('pointerdown', (e) => this._bet(key, e));
    }
  }

  _label(parent, text, x, y, size) {
    const t = el('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: '#fff', 'font-size': size, 'font-weight': 700, 'font-family': 'Georgia, serif', 'pointer-events': 'none' }, parent);
    t.textContent = text;
  }

  _pt(e) {
    const p = this.svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    return p.matrixTransform(this.svg.getScreenCTM().inverse());
  }

  _bet(key, e) {
    e.preventDefault();
    this.onBet(key);
  }

  // bets: [{ key, amount, ring, offset }]
  render(chips, popKey = null) {
    this.chipLayer.replaceChildren();
    for (const c of chips) {
      const a = anchorFor(c.key);
      const g = chipSVG(this.chipLayer, a.x + (c.offset || 0), a.y + (c.offset || 0), c.amount, c.ring);
      if (c.key === popKey && c.pop) g.classList.add('pop');
    }
  }

  // Briefly light up the numbers a bet covers.
  flash(key) {
    this.highlightLayer.replaceChildren();
    for (const n of betNumbers(key)) {
      const cell = this.cells[n];
      if (!cell) continue;
      const clone = cell.cloneNode();
      clone.setAttribute('fill', 'rgba(255,240,150,0.35)');
      clone.setAttribute('stroke', 'none');
      clone.setAttribute('class', 'flash');
      this.highlightLayer.appendChild(clone);
    }
    clearTimeout(this._ft);
    this._ft = setTimeout(() => this.highlightLayer.replaceChildren(), 700);
  }

  showMarker(n) {
    if (n == null) return this.marker.setAttribute('visibility', 'hidden');
    const a = n === 0 ? { x: PAD + ZW / 2 + 4, y: gy(0.55) } : { x: gx(cellOf(n).col + 0.5), y: gy(cellOf(n).row + 0.82) };
    this.marker.setAttribute('transform', `translate(${a.x},${a.y})`);
    this.marker.setAttribute('visibility', 'visible');
  }
}
