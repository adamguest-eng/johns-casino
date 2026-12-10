import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

// ---------- small helpers ----------
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, ...extra });
const sphereGeo = new THREE.SphereGeometry(1, 40, 28);

function blob(parent, material, [x, y, z], [rx, ry, rz], rot = null, geo = sphereGeo) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.scale.set(rx, ry, rz);
  if (rot) m.rotation.set(...rot);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function capsule(parent, material, r, len, y) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 20), material);
  m.position.y = y;
  m.castShadow = true;
  parent.add(m);
  return m;
}

function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  return t;
}

// John's pink polo with the black band across the chest and shoulders.
const poloTex = () =>
  canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#f7a8c8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1b22';
    g.fillRect(0, h * 0.1, w, h * 0.27);
    g.fillStyle = '#f7a8c8'; // pink collar point at the front
    g.beginPath();
    g.moveTo(w * 0.25 - 40, 0);
    g.lineTo(w * 0.25 + 40, 0);
    g.lineTo(w * 0.25, h * 0.12);
    g.fill();
    g.fillStyle = '#1b1b22'; // placket
    g.fillRect(w * 0.25 - 7, 0, 14, h * 0.2);
    g.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 400; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  });

// Yaz's black dress with lilac roses, pink buds, teal leaves and yellow birds.
const floralTex = (vneck, skin) =>
  canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#141216';
    g.fillRect(0, 0, w, h);
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < 70; i++) {
      // branches
      g.strokeStyle = '#cfe8c8';
      g.globalAlpha = 0.65;
      g.lineWidth = 2;
      const x = rnd(0, w),
        y = rnd(0, h);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + rnd(-60, 60), y + rnd(-60, 60), x + rnd(-90, 90), y + rnd(-90, 90));
      g.stroke();
      g.globalAlpha = 1;
      g.fillStyle = '#5cc4b4';
      g.beginPath();
      g.ellipse(x + rnd(-30, 30), y + rnd(-30, 30), 9, 4, rnd(0, 3), 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 26; i++) {
      // roses
      const x = rnd(0, w),
        y = rnd(0, h),
        r = rnd(22, 36);
      g.fillStyle = '#c9a6e8';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#f2eaf8';
      g.beginPath();
      g.arc(x - r * 0.25, y - r * 0.2, r * 0.45, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#d070b0';
      g.beginPath();
      g.arc(x + r * 0.1, y + r * 0.05, r * 0.3, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = '#ef8fb8';
      g.beginPath();
      g.arc(rnd(0, w), rnd(0, h), rnd(6, 11), 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 16; i++) {
      // birds
      const x = rnd(0, w),
        y = rnd(0, h);
      g.fillStyle = '#e8a92a';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 26, y - 22);
      g.lineTo(x - 6, y + 4);
      g.lineTo(x + 26, y - 20);
      g.closePath();
      g.fill();
    }
    if (vneck) {
      g.fillStyle = skin;
      g.beginPath();
      g.moveTo(w * 0.25 - 110, 0);
      g.lineTo(w * 0.25 + 110, 0);
      g.lineTo(w * 0.25, h * 0.27);
      g.fill();
    }
  });

// ---------- the people ----------
export const PEOPLE = {
  john: {
    skin: '#efb49b',
    nose: '#e8998a',
    iris: '#4f6f92',
    hair: '#f3f2ee',
    scale: 1.0,
    headScale: 1.0,
    body: { r: 0.32, s: [1.12, 1.08, 0.98] },
    top: () => mat('#ffffff', { map: poloTex(), roughness: 0.75 }),
    sleeve: () => mat('#f7a8c8', { roughness: 0.75 }),
    legs: '#2a3245',
    shoes: '#1a1a1a',
    defaultMood: 'neutral',
  },
  yaz: {
    skin: '#f3c6aa',
    nose: '#eeb29a',
    iris: '#4a2a18',
    hair: '#9a5230',
    scale: 0.94,
    headScale: 1.0,
    body: { r: 0.3, s: [1.06, 1.08, 0.95] },
    top: (p) => mat('#ffffff', { map: floralTex(true, p.skin), roughness: 0.7 }),
    sleeve: () => mat('#ffffff', { map: floralTex(false), roughness: 0.7 }),
    skirt: true,
    legs: '#f3c6aa',
    shoes: '#222',
    defaultMood: 'happy',
  },
  elsie: {
    skin: '#f1c6ab',
    nose: '#f1bba4',
    iris: '#4b3a2a',
    hair: '#86643f',
    scale: 0.8,
    headScale: 1.06,
    body: { r: 0.24, s: [1.05, 1.25, 0.95] },
    top: () => mat('#8f4f95', { roughness: 0.9 }),
    sleeve: () => mat('#8f4f95', { roughness: 0.9 }),
    hoodie: '#8f4f95',
    legs: '#8f4f95',
    shoes: '#2a2a2a',
    longHair: true,
    toothy: true,
    defaultMood: 'happy',
  },
  edith: {
    skin: '#f2c9b0',
    nose: '#f2bea8',
    iris: '#5a7a96',
    hair: '#977550',
    scale: 0.74,
    headScale: 1.08,
    body: { r: 0.24, s: [1.05, 1.25, 0.95] },
    top: () => mat('#c27286', { roughness: 0.9 }),
    sleeve: () => mat('#c27286', { roughness: 0.9 }),
    hoodie: '#c27286',
    legs: '#1d1d22',
    shoes: '#2a2a2a',
    longHair: true,
    fringe: true,
    defaultMood: 'neutral',
  },
};

const HEAD_R = 0.24;

export class Character {
  constructor(id) {
    const p = (this.p = PEOPLE[id]);
    this.id = id;
    this.root = new THREE.Group();
    this.root.scale.setScalar(p.scale);
    this.facing = 0;
    this.t = 0;
    this.anim = 'idle';
    this.animT = 0;
    this.talkUntil = 0;
    this.nextBlink = 2 + Math.random() * 3;
    this.blinkT = 0;
    this.cur = null;

    const skin = mat(p.skin, { roughness: 0.55 });
    const hair = mat(p.hair, { roughness: 0.8 });
    const top = p.top(p);
    const sleeve = p.sleeve(p);
    this.mats = { skin, hair };

    // Hips and legs
    this.hips = new THREE.Group();
    this.hips.position.y = 0.62;
    this.root.add(this.hips);
    this.legs = [1, -1].map((s) => {
      const leg = new THREE.Group();
      leg.position.set(0.1 * s, 0, 0);
      capsule(leg, mat(p.legs, { roughness: 0.85 }), 0.078, 0.4, -0.27);
      const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.09, 0.25, 3, 0.04), mat(p.shoes, { roughness: 0.4 }));
      shoe.position.set(0, -0.575, 0.04);
      shoe.castShadow = true;
      leg.add(shoe);
      this.hips.add(leg);
      return leg;
    });

    // Torso
    this.torso = new THREE.Group();
    this.hips.add(this.torso);
    const { r, s } = p.body;
    blob(this.torso, top, [0, 0.3, 0], [r * s[0], r * s[1], r * s[2]]);
    if (p.skirt) {
      const pts = [
        [0.27, 0.18],
        [0.3, 0.0],
        [0.35, -0.22],
        [0.38, -0.34],
        [0.36, -0.36],
      ].map(([a, b]) => new THREE.Vector2(a, b));
      const skirt = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), top.clone());
      skirt.material.side = THREE.DoubleSide;
      skirt.castShadow = true;
      this.torso.add(skirt);
    }
    if (p.hoodie) {
      const dark = mat(new THREE.Color(p.hoodie).multiplyScalar(0.8), { roughness: 0.9 });
      blob(this.torso, dark, [0, 0.12, 0.2], [0.17, 0.08, 0.06]); // front pocket
      const hood = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.06, 12, 24), mat(p.hoodie, { roughness: 0.9 }));
      hood.position.set(0, 0.56, -0.08);
      hood.rotation.x = Math.PI / 2.4;
      hood.castShadow = true;
      this.torso.add(hood);
      // dealer's bow tie and badge
      const black = mat('#111', { roughness: 0.5 });
      blob(this.torso, black, [-0.045, 0.56, 0.2], [0.05, 0.03, 0.02], [0, 0, 0.2]);
      blob(this.torso, black, [0.045, 0.56, 0.2], [0.05, 0.03, 0.02], [0, 0, -0.2]);
      blob(this.torso, black, [0, 0.56, 0.21], [0.018, 0.018, 0.018]);
      const badge = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.04, 0.012, 2, 0.006), mat('#e2b65a', { metalness: 1, roughness: 0.25 }));
      badge.position.set(0.12, 0.42, 0.22);
      badge.rotation.y = 0.35;
      this.torso.add(badge);
    }
    if (this.id === 'john') {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 10, 28), mat('#f7a8c8', { roughness: 0.75 }));
      collar.position.set(0, 0.6, 0.02);
      collar.rotation.x = Math.PI / 2 - 0.25;
      this.torso.add(collar);
    }

    // Arms
    const shoulderX = r * s[0] * 0.92;
    this.arms = [1, -1].map((sd) => {
      const sh = new THREE.Group();
      sh.position.set(shoulderX * sd, 0.5, 0);
      capsule(sh, skin, 0.058, 0.18, -0.14);
      capsule(sh, sleeve, 0.074, 0.1, -0.07);
      const el = new THREE.Group();
      el.position.y = -0.27;
      sh.add(el);
      capsule(el, p.hoodie ? sleeve : skin, 0.056, 0.16, -0.1);
      blob(el, skin, [0, -0.25, 0.01], [0.07, 0.075, 0.065]);
      if (this.id === 'yaz' && sd === 1) {
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.013, 8, 20), mat('#e8c2b4'));
        strap.rotation.x = Math.PI / 2;
        strap.position.y = -0.18;
        el.add(strap);
        blob(el, mat('#d9a05a', { metalness: 1, roughness: 0.3 }), [0, -0.18, 0.06], [0.026, 0.026, 0.01]);
      }
      this.torso.add(sh);
      return { sh, el, side: sd };
    });

    // Head
    this.neck = new THREE.Group();
    this.neck.position.y = 0.6;
    this.torso.add(this.neck);
    capsule(this.neck, skin, 0.08, 0.08, 0.02);
    this.head = new THREE.Group();
    this.head.position.y = 0.24;
    this.head.scale.setScalar(p.headScale);
    this.neck.add(this.head);
    blob(this.head, skin, [0, 0, 0], [HEAD_R, HEAD_R * 1.02, HEAD_R * 0.98]);
    for (const sd of [1, -1]) blob(this.head, skin, [0.235 * sd, -0.01, 0], [0.03, 0.06, 0.045]);
    blob(this.head, mat(p.nose, { roughness: 0.5 }), [0, -0.03, 0.235], [0.042, 0.038, 0.035]);
    this._face();
    this._hair();
  }

  _face() {
    const p = this.p;
    const h = this.head;
    const white = mat('#ffffff', { roughness: 0.3 });
    const dark = mat('#1a0d0d', { roughness: 0.5 });
    const iris = mat(p.iris, { roughness: 0.3 });
    const shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.eyes = [1, -1].map((sd) => {
      const g = new THREE.Group();
      g.position.set(0.085 * sd, 0.03, 0.212);
      h.add(g);
      blob(g, white, [0, 0, 0], [0.05, 0.056, 0.03]);
      const pupil = new THREE.Group();
      g.add(pupil);
      blob(pupil, iris, [0, 0, 0.026], [0.03, 0.032, 0.012]);
      blob(pupil, dark, [0, 0, 0.034], [0.016, 0.017, 0.008]);
      blob(pupil, shine, [0.01, 0.012, 0.041], [0.008, 0.008, 0.004]);
      // closed "happy" eye arc
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 16, Math.PI), dark);
      arc.position.z = 0.025;
      arc.visible = false;
      g.add(arc);
      return { g, pupil, arc };
    });
    const browMat = mat(this.id === 'john' ? '#cfcac2' : new THREE.Color(p.hair).multiplyScalar(0.75));
    this.brows = [1, -1].map((sd) => {
      const b = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.02, 0.02, 2, 0.008), browMat);
      b.position.set(0.085 * sd, 0.105, 0.205);
      b.userData.side = sd;
      h.add(b);
      return b;
    });

    const mouth = (this.mouth = new THREE.Group());
    mouth.position.set(0, -0.1, 0.212);
    mouth.rotation.x = 0.42;
    h.add(mouth);
    const lip = mat('#7a2020', { roughness: 0.5 });
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.011, 8, 20, Math.PI), lip);
    smile.rotation.z = Math.PI;
    smile.position.y = 0.03;
    const frown = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.011, 8, 20, Math.PI), lip);
    frown.position.y = -0.035;
    const open = new THREE.Group();
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.075, 24, Math.PI, Math.PI), mat('#4a0f12'));
    hole.position.z = 0.004;
    const teeth = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.022), white);
    teeth.position.set(0, -0.012, 0.006);
    const tongue = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16, Math.PI, Math.PI), mat('#d9606a'));
    tongue.position.set(0, -0.045, 0.006);
    tongue.scale.y = 0.7;
    open.add(hole, teeth, tongue);
    const oh = new THREE.Mesh(new THREE.CircleGeometry(0.035, 20), mat('#4a0f12'));
    oh.scale.y = 1.25;
    oh.position.set(0, -0.015, 0.004);
    mouth.add(smile, frown, open, oh);
    this.mouthParts = { smile, frown, open, oh };

    const blush = new THREE.MeshStandardMaterial({ color: '#ff7f8f', transparent: true, opacity: 0, roughness: 0.6 });
    this.blushMat = blush;
    for (const sd of [1, -1]) blob(h, blush, [0.14 * sd, -0.06, 0.18], [0.045, 0.028, 0.02]);

    if (this.id === 'john') {
      // Goatee and moustache
      const beard = mat('#eeeeea', { roughness: 0.95 });
      blob(h, beard, [0, -0.168, 0.15], [0.085, 0.065, 0.07]);
      blob(h, beard, [0, -0.07, 0.222], [0.078, 0.02, 0.028]);
      for (const sd of [1, -1]) blob(h, beard, [0.06 * sd, -0.12, 0.19], [0.02, 0.05, 0.03], [0, 0, 0.3 * sd]);
      // Glasses
      const frame = mat('#1b2133', { roughness: 0.3, metalness: 0.2 });
      const shape = new THREE.Shape();
      const rr = (s, w, hh, rad) => {
        s.moveTo(-w / 2 + rad, -hh / 2);
        s.lineTo(w / 2 - rad, -hh / 2);
        s.quadraticCurveTo(w / 2, -hh / 2, w / 2, -hh / 2 + rad);
        s.lineTo(w / 2, hh / 2 - rad);
        s.quadraticCurveTo(w / 2, hh / 2, w / 2 - rad, hh / 2);
        s.lineTo(-w / 2 + rad, hh / 2);
        s.quadraticCurveTo(-w / 2, hh / 2, -w / 2, hh / 2 - rad);
        s.lineTo(-w / 2, -hh / 2 + rad);
        s.quadraticCurveTo(-w / 2, -hh / 2, -w / 2 + rad, -hh / 2);
      };
      rr(shape, 0.14, 0.1, 0.02);
      const holePath = new THREE.Path();
      rr(holePath, 0.115, 0.076, 0.012);
      shape.holes.push(holePath);
      const fg = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false });
      const lens = new THREE.MeshPhysicalMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.2 });
      for (const sd of [1, -1]) {
        const f = new THREE.Mesh(fg, frame);
        f.position.set(0.088 * sd, 0.035, 0.245);
        h.add(f);
        const l = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.076), lens);
        l.position.set(0.088 * sd, 0.035, 0.252);
        h.add(l);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.012, 0.24), frame);
        arm.position.set(0.163 * sd, 0.06, 0.13);
        arm.rotation.y = 0.12 * sd;
        h.add(arm);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.012), frame);
      bridge.position.set(0, 0.06, 0.252);
      h.add(bridge);
    }
    if (this.id === 'yaz') {
      const stud = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#bbccff', emissiveIntensity: 0.6, metalness: 1, roughness: 0.05 });
      for (const sd of [1, -1]) blob(h, stud, [0.24 * sd, -0.07, 0.02], [0.014, 0.014, 0.014]);
    }
    this.setMood(this.p.defaultMood);
  }

  _hair() {
    const h = this.head;
    const m = this.mats.hair;
    const cap = (radius, theta, tilt) => {
      const c = new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 20, 0, Math.PI * 2, 0, theta), m);
      c.rotation.x = tilt;
      c.castShadow = true;
      h.add(c);
      return c;
    };
    if (this.id === 'john') {
      cap(HEAD_R * 1.05, 1.25, -0.42);
      blob(h, m, [0, 0.17, 0.07], [0.19, 0.08, 0.16], [-0.3, 0, 0]);
      blob(h, m, [0.05, 0.2, 0.0], [0.15, 0.07, 0.16], [-0.2, 0, 0.2]);
      for (const sd of [1, -1]) blob(h, m, [0.205 * sd, 0.07, -0.05], [0.055, 0.1, 0.15]);
    } else if (this.id === 'yaz') {
      cap(HEAD_R * 1.07, 1.45, -0.28);
      blob(h, m, [0, -0.03, -0.07], [0.265, 0.27, 0.21]);
      blob(h, m, [0.07, 0.2, 0.13], [0.15, 0.05, 0.09], [0.35, 0, 0.42]); // side-swept front
      blob(h, m, [-0.2, 0.02, 0.06], [0.07, 0.17, 0.1], [0, 0, -0.1]);
      blob(h, m, [0.205, -0.02, -0.06], [0.06, 0.16, 0.11]); // tucked behind the ear
    } else {
      cap(HEAD_R * 1.06, 1.4, -0.2);
      blob(h, m, [0, -0.2, -0.1], [0.25, 0.44, 0.12]); // long back
      for (const sd of [1, -1]) blob(h, m, [0.21 * sd, -0.16, 0.03], [0.07, 0.32, 0.08], [0, 0, 0.06 * sd]);
      if (this.p.fringe) {
        blob(h, m, [0, 0.165, 0.16], [0.2, 0.072, 0.1], [0.35, 0, 0]);
        for (const b of this.brows) b.position.y = 0.085;
      } else {
        // centre parting
        for (const sd of [1, -1]) blob(h, m, [0.08 * sd, 0.19, 0.12], [0.11, 0.05, 0.08], [0.3, 0, -0.45 * sd]);
      }
    }
  }

  setMood(mood) {
    if (this.mood === mood) return;
    this.mood = mood;
    const { smile, frown, open, oh } = this.mouthParts;
    smile.visible = mood === 'neutral' || (mood === 'happy' && !this.p.toothy);
    open.visible = mood === 'ecstatic' || (mood === 'happy' && this.p.toothy);
    frown.visible = mood === 'sad' || mood === 'grumpy';
    oh.visible = mood === 'shock';
    smile.scale.set(mood === 'neutral' ? 0.75 : 1.05, mood === 'neutral' ? 0.6 : 1, 1);
    open.scale.set(1, mood === 'ecstatic' ? 1.15 : 0.8, 1);
    this.blushMat.opacity = mood === 'happy' || mood === 'ecstatic' ? 0.45 : 0;
    const happyEyes = mood === 'ecstatic';
    for (const e of this.eyes) {
      e.arc.visible = happyEyes;
      e.g.children[0].visible = !happyEyes;
      e.pupil.visible = !happyEyes;
    }
    this.browTarget = { sad: [0.4, 0.02], grumpy: [-0.35, -0.015], shock: [0, 0.035], ecstatic: [0.1, 0.03], happy: [0.05, 0.01], neutral: [0, 0] }[mood];
  }

  play(name, opts = {}) {
    if (this.cur) {
      const tau = Math.PI * 2;
      this.cur.spin = ((this.cur.spin % tau) + tau) % tau;
      if (this.cur.spin > Math.PI) this.cur.spin -= tau;
    }
    this.anim = name;
    this.animT = 0;
    this.animOpts = opts;
  }

  talk(seconds) {
    this.talkUntil = this.t + seconds;
  }

  update(dt) {
    this.t += dt;
    this.animT += dt;
    const P = neutralPose();
    const t = this.animT;
    // breathing and a gentle sway
    P.torsoScale = 1 + 0.012 * Math.sin(this.t * 2.1);
    P.headY = 0.12 * Math.sin(this.t * 0.4 + this.id.length);
    let mood = this.p.defaultMood;
    const fn = ANIMS[this.anim];
    if (fn) mood = fn(P, t, this.animOpts) || mood;
    if (this.anim === 'flick' && t > 1.4) this.anim = 'idle';
    if (this.anim === 'wave' && t > 2.4) this.anim = 'idle';

    // Smooth towards the pose so changes never snap.
    if (!this.cur) this.cur = P;
    const k = 1 - Math.exp(-dt * 14);
    for (const key in P) {
      if (Array.isArray(P[key])) for (let i = 0; i < 3; i++) this.cur[key][i] += (P[key][i] - this.cur[key][i]) * k;
      else this.cur[key] += (P[key] - this.cur[key]) * k;
    }
    const C = this.cur;
    this.hips.position.set(C.hipsX, 0.62 + C.hipsY, 0);
    this.hips.rotation.set(0, C.hipsRotY, C.hipsRotZ);
    this.root.rotation.y = this.facing + C.spin;
    this.torso.rotation.set(C.torsoX, 0, C.torsoZ);
    this.torso.scale.set(1, C.torsoScale, 1);
    this.neck.rotation.set(C.headX, C.headY, C.headZ);
    const [L, Rr] = this.arms;
    L.sh.rotation.set(...C.lSh);
    L.el.rotation.set(...C.lEl);
    Rr.sh.rotation.set(...C.rSh);
    Rr.el.rotation.set(...C.rEl);
    L.sh.position.y = Rr.sh.position.y = 0.5 + C.shrug;
    this.legs[0].rotation.x = C.lLeg;
    this.legs[1].rotation.x = C.rLeg;

    // Face
    const talking = this.t < this.talkUntil;
    this.setMood(talking ? 'ecstatic' : mood);
    if (talking) {
      const o = 0.35 + 0.65 * Math.abs(Math.sin(this.t * 13));
      this.mouthParts.open.scale.y = o;
      for (const e of this.eyes) {
        e.arc.visible = false;
        e.g.children[0].visible = e.pupil.visible = true;
      }
    }
    const [bz, by] = this.browTarget;
    for (const b of this.brows) {
      b.rotation.z = -bz * b.userData.side;
      b.position.y += ((this.p.fringe ? 0.085 : 0.105) + by - b.position.y) * k;
    }
    // Blink
    this.nextBlink -= dt;
    if (this.nextBlink < 0) {
      this.blinkT = 0.14;
      this.nextBlink = 2.5 + Math.random() * 3.5;
    }
    this.blinkT -= dt;
    const lid = this.blinkT > 0 ? 0.1 : mood === 'shock' ? 1.15 : 1;
    const look = mood === 'sad' ? -0.012 : 0;
    for (const e of this.eyes) {
      e.g.scale.y = lid;
      e.pupil.position.y = look;
    }
  }
}

function neutralPose() {
  return {
    hipsX: 0,
    hipsY: 0,
    hipsRotY: 0,
    hipsRotZ: 0,
    spin: 0,
    torsoX: 0,
    torsoZ: 0,
    torsoScale: 1,
    headX: 0,
    headY: 0,
    headZ: 0,
    lSh: [0.05, 0, 0.12],
    rSh: [0.05, 0, -0.12],
    lEl: [-0.15, 0, 0],
    rEl: [-0.15, 0, 0],
    lLeg: 0,
    rLeg: 0,
    shrug: 0,
  };
}

const easeIO = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

// Each animation edits the pose and returns the face to show.
const ANIMS = {
  idle: () => null,

  // ---- winning ----
  jump(P, t) {
    const s = Math.sin(t * 7);
    const air = Math.max(0, s);
    P.hipsY = 0.24 * air - 0.05 * Math.max(0, -s);
    P.lSh = [-0.2, 0, 2.55 + 0.25 * Math.sin(t * 14)];
    P.rSh = [-0.2, 0, -2.55 - 0.25 * Math.sin(t * 14)];
    P.lEl = [0, 0, 0.3];
    P.rEl = [0, 0, -0.3];
    P.lLeg = P.rLeg = -0.25 * air;
    P.headX = -0.15;
    return 'ecstatic';
  },
  fistPump(P, t) {
    const pump = 0.5 + 0.5 * Math.sin(t * 11);
    P.hipsY = 0.05 * Math.abs(Math.sin(t * 5.5));
    P.rSh = [-0.3, 0, -1.35];
    P.rEl = [0, 0, -1.3 - 0.5 * pump];
    P.lSh = [-0.2, 0, 0.35];
    P.lEl = [-0.6, 0, 0];
    P.torsoZ = 0.08;
    P.headX = -0.12;
    return 'ecstatic';
  },
  dance(P, t) {
    const s = Math.sin(t * 6.5);
    P.hipsX = 0.06 * s;
    P.hipsRotZ = 0.08 * s;
    P.torsoZ = -0.12 * s;
    P.headZ = 0.15 * Math.sin(t * 6.5 + 1);
    P.hipsY = 0.04 * Math.abs(s);
    const up = Math.floor(t * 1.6) % 2 === 0;
    P.lSh = up ? [-0.3, 0, 2.7] : [-0.2, 0, 0.5];
    P.rSh = up ? [-0.2, 0, -0.5] : [-0.3, 0, -2.7];
    P.lEl = up ? [0, 0, 0] : [-1.2, 0, 0];
    P.rEl = up ? [-1.2, 0, 0] : [0, 0, 0];
    P.lLeg = -0.25 * Math.max(0, s);
    P.rLeg = -0.25 * Math.max(0, -s);
    return 'happy';
  },
  spin(P, t) {
    const cycle = t % 2.4;
    P.spin = (Math.floor(t / 2.4) + easeIO(Math.min(1, cycle / 1.3))) * Math.PI * 2;
    P.lSh = [0, 0, 1.45];
    P.rSh = [0, 0, -1.45];
    P.hipsY = cycle > 1.3 && cycle < 1.9 ? 0.18 * Math.sin(((cycle - 1.3) / 0.6) * Math.PI) : 0;
    return 'ecstatic';
  },
  clap(P, t) {
    const c = 0.5 + 0.5 * Math.sin(t * 15);
    P.lSh = [-1.25, 0, 0.05 + 0.3 * c];
    P.rSh = [-1.25, 0, -0.05 - 0.3 * c];
    P.lEl = [-0.6, 0, 0];
    P.rEl = [-0.6, 0, 0];
    P.hipsY = 0.04 * Math.abs(Math.sin(t * 7.5));
    P.headZ = 0.1 * Math.sin(t * 3);
    return 'happy';
  },

  // ---- losing ----
  slump(P, t) {
    const sigh = Math.sin(t * 1.6);
    P.torsoX = 0.32;
    P.headX = 0.5 + 0.05 * sigh;
    P.hipsY = -0.04 + 0.015 * sigh;
    P.lSh = [-0.25, 0, 0.04];
    P.rSh = [-0.25, 0, -0.04];
    P.lEl = P.rEl = [-0.05, 0, 0];
    P.shrug = -0.03;
    return 'sad';
  },
  facepalm(P, t) {
    P.rSh = [-1.25, 0, 0.62];
    P.rEl = [-1.75, 0, 0];
    P.headX = 0.35;
    P.headY = 0.12 * Math.sin(t * 4);
    P.headZ = -0.1;
    P.torsoX = 0.1;
    return 'sad';
  },
  headShake(P, t) {
    const burst = Math.sin(t * 1.7) > -0.2 ? 1 : 0.15;
    P.headY = 0.45 * Math.sin(t * 10) * burst;
    P.lSh = [0.15, 0, 0.75];
    P.rSh = [0.15, 0, -0.75];
    P.lEl = [0, 0, -1.9];
    P.rEl = [0, 0, 1.9];
    return 'grumpy';
  },
  nooo(P, t) {
    const u = Math.min(1, t / 1.2);
    P.lSh = [-0.2, 0, 2.35];
    P.rSh = [-0.2, 0, -2.35];
    P.lEl = [0, 0, 2.0];
    P.rEl = [0, 0, -2.0];
    P.torsoX = -0.2 + 0.45 * u;
    P.headX = -0.35 + 0.6 * u;
    P.hipsY = -0.1 * u;
    return 'shock';
  },
  stomp(P, t) {
    const st = Math.max(0, Math.sin(t * 6));
    P.rLeg = -0.55 * st;
    P.hipsY = 0.03 * st;
    P.lSh = [0, 0, 0.3];
    P.rSh = [0, 0, -0.3];
    P.headY = 0.25 * Math.sin(t * 3);
    P.torsoX = 0.08;
    return 'grumpy';
  },

  // ---- other ----
  shrug(P, t) {
    const s = Math.max(0, Math.sin(t * 2.5));
    P.lSh = [-0.3, 0, 0.45];
    P.rSh = [-0.3, 0, -0.45];
    P.lEl = [-1.3, 0, 0.5];
    P.rEl = [-1.3, 0, -0.5];
    P.shrug = 0.05 * s;
    P.headZ = 0.18;
    return 'neutral';
  },
  wave(P, t) {
    P.rSh = [-0.1, 0, -2.5];
    P.rEl = [0, 0, -0.2 - 0.5 * Math.sin(t * 10)];
    P.headZ = 0.1;
    return 'happy';
  },
  flick(P, t) {
    const u = Math.min(1, t / 0.5);
    P.rSh = [-0.9 - 0.5 * Math.sin(u * Math.PI), 0, -0.25];
    P.rEl = [-0.9 + 0.6 * u, 0, 0];
    P.torsoX = 0.12;
    P.headX = 0.25;
    return 'happy';
  },
  watch(P) {
    P.torsoX = 0.1;
    P.headX = 0.35;
    P.lSh = [-0.5, 0, 0.1];
    P.lEl = [-1.2, 0, 0];
    P.rSh = [-0.5, 0, -0.1];
    P.rEl = [-1.2, 0, 0];
    return 'neutral';
  },
};

export const WIN_ANIMS = ['jump', 'fistPump', 'dance', 'spin', 'clap'];
export const LOSE_ANIMS = ['slump', 'facepalm', 'headShake', 'nooo', 'stomp'];
