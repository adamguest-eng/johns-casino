import * as THREE from 'three';
import { WHEEL_ORDER, colourOf } from './rules.js';

const STEP = (Math.PI * 2) / 37;
// Pocket i sits at this angle in the rotor's own frame (clockwise from 0, seen from above).
const pocketAngle = (i) => -i * STEP;

const R = {
  track: 0.49, // ball centre while rolling round the rim
  ringOuter: 0.335,
  ringInner: 0.285,
  pocketInner: 0.215,
  rest: 0.25,
};
const BALL_R = 0.0125;
const Y = { track: 0.107, ring: 0.062, pocket: 0.04 };

const polar = (r, a, y) => new THREE.Vector3(r * Math.cos(a), y, -r * Math.sin(a));
const smooth = (u) => u * u * (3 - 2 * u);
const clamp01 = (u) => Math.min(1, Math.max(0, u));

// Height of the bowl surface at a given radius (used while the ball drops in).
function surfaceY(r) {
  if (r >= 0.47) return 0.093 + (r - 0.47) * 0.6;
  if (r >= 0.355) return 0.058 + ((r - 0.355) / 0.115) * 0.03;
  if (r >= R.ringInner) return Y.ring + 0.003;
  return Y.pocket;
}

function rotorTexture() {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const cx = size / 2;
  const s = cx / R.ringOuter;
  const fills = { red: '#c4161c', black: '#15151a', green: '#0f8a3c' };
  const darks = { red: '#8e0e13', black: '#0a0a0d', green: '#0a6a2c' };
  for (let i = 0; i < 37; i++) {
    const n = WHEEL_ORDER[i];
    const col = colourOf(n);
    const a0 = i * STEP - STEP / 2;
    const a1 = i * STEP + STEP / 2;
    // pocket floor
    g.beginPath();
    g.arc(cx, cx, R.ringInner * s, a0, a1);
    g.arc(cx, cx, R.pocketInner * s * 0.95, a1, a0, true);
    g.closePath();
    g.fillStyle = darks[col];
    g.fill();
    // number ring
    g.beginPath();
    g.arc(cx, cx, R.ringOuter * s, a0, a1);
    g.arc(cx, cx, R.ringInner * s, a1, a0, true);
    g.closePath();
    g.fillStyle = fills[col];
    g.fill();
    g.strokeStyle = '#d8b25a';
    g.lineWidth = 3;
    g.stroke();
    g.save();
    g.translate(cx, cx);
    g.rotate(i * STEP);
    g.translate(((R.ringOuter + R.ringInner) / 2) * s, 0);
    g.rotate(Math.PI / 2);
    g.fillStyle = '#fff';
    g.font = `bold ${n > 9 ? 30 : 34}px Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(n), 0, 2);
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function woodTexture(base = '#5a2a14', streak = '#3a1808') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = streak;
    g.globalAlpha = 0.15 + Math.random() * 0.3;
    g.lineWidth = 1 + Math.random() * 2;
    const y = Math.random() * 64;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 60 + i) * 3);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Ring geometry whose UVs match a texture drawn for radius R.ringOuter.
function mappedRing(inner, outer) {
  const geo = new THREE.RingGeometry(inner, outer, 148, 2);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) / R.ringOuter + 1) / 2, (pos.getY(i) / R.ringOuter + 1) / 2);
  }
  geo.rotateX(-Math.PI / 2);
  return geo;
}

const lathe = (pts, segs = 96) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs);

export class Wheel {
  constructor() {
    this.group = new THREE.Group();
    this.rotor = new THREE.Group();
    this.group.add(this.rotor);
    this.angle = 0;
    this.speed = 0.35;
    this.idleSpeed = 0.35;
    this.resultIndex = 0;
    this.spinState = null;
    this.onClack = () => {};
    this.roll = { level: 0, speed: 0 };

    const wood = new THREE.MeshPhysicalMaterial({ map: woodTexture(), roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 });
    const trackWood = new THREE.MeshPhysicalMaterial({ map: woodTexture('#7a3d1c', '#4a220e'), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide });
    const apron = new THREE.MeshStandardMaterial({ color: '#1f2b24', roughness: 0.5, side: THREE.DoubleSide });
    const chrome = new THREE.MeshStandardMaterial({ color: '#e8e8ee', metalness: 1, roughness: 0.12 });
    const gold = new THREE.MeshStandardMaterial({ color: '#e2b65a', metalness: 1, roughness: 0.2 });

    const bowl = new THREE.Mesh(lathe([[0.6, 0], [0.625, 0.03], [0.625, 0.1], [0.605, 0.135], [0.56, 0.148], [0.53, 0.142], [0.515, 0.13]]), wood);
    const track = new THREE.Mesh(lathe([[0.515, 0.13], [0.505, 0.1], [0.47, 0.093]]), trackWood);
    const apronMesh = new THREE.Mesh(lathe([[0.47, 0.093], [0.355, 0.058], [0.35, 0.055]]), apron);
    for (const m of [bowl, track, apronMesh]) {
      m.castShadow = m.receiveShadow = true;
      this.group.add(m);
    }

    // Eight chrome diamonds that knock the ball about.
    const diamondGeo = new THREE.OctahedronGeometry(0.018);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.2;
      const d = new THREE.Mesh(diamondGeo, chrome);
      d.position.copy(polar(0.415, a, 0.083));
      d.scale.set(k % 2 ? 1.6 : 0.7, 0.55, k % 2 ? 0.7 : 1.6);
      d.rotation.y = a;
      this.group.add(d);
    }

    // Rotor
    const tex = rotorTexture();
    const ringMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.05 });
    const ring = new THREE.Mesh(mappedRing(R.ringInner, R.ringOuter), ringMat);
    ring.position.y = Y.ring;
    const floor = new THREE.Mesh(mappedRing(R.pocketInner, R.ringInner), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
    floor.position.y = Y.pocket;
    const rim = new THREE.Mesh(lathe([[0.352, 0.052], [0.348, 0.066], [0.335, 0.064]]), wood);
    const outerWall = new THREE.Mesh(new THREE.CylinderGeometry(R.ringInner, R.ringInner, Y.ring - Y.pocket, 96, 1, true), new THREE.MeshStandardMaterial({ color: '#222', side: THREE.DoubleSide }));
    outerWall.position.y = (Y.ring + Y.pocket) / 2;
    const cone = new THREE.Mesh(lathe([[R.pocketInner, Y.pocket], [R.pocketInner, 0.066], [0.17, 0.078], [0.09, 0.1], [0.04, 0.108], [0.001, 0.11]]), wood);
    for (const m of [ring, floor, rim, outerWall, cone]) {
      m.receiveShadow = true;
      this.rotor.add(m);
    }
    const fretGeo = new THREE.BoxGeometry(R.ringInner - R.pocketInner, 0.024, 0.004);
    for (let i = 0; i < 37; i++) {
      const a = pocketAngle(i) + STEP / 2;
      const f = new THREE.Mesh(fretGeo, chrome);
      f.position.copy(polar((R.ringInner + R.pocketInner) / 2, a, Y.pocket + 0.012));
      f.rotation.y = a;
      f.castShadow = true;
      this.rotor.add(f);
    }
    // Turret
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.1, 24), chrome);
    post.position.y = 0.16;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 16), chrome);
    knob.position.y = 0.215;
    this.rotor.add(post, knob);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.1, 4, 12), chrome);
      arm.rotation.z = Math.PI / 2;
      arm.position.set(0.06, 0, 0);
      const holder = new THREE.Group();
      holder.add(arm);
      const end = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 12), gold);
      end.position.set(0.12, 0, 0);
      holder.add(end);
      holder.position.y = 0.18;
      holder.rotation.y = a;
      this.rotor.add(holder);
    }

    this.ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 24, 16), new THREE.MeshPhysicalMaterial({ color: '#fbfbf6', roughness: 0.15, clearcoat: 1 }));
    this.ball.castShadow = true;
    this.group.add(this.ball);

    // Glow under the winning pocket.
    this.glow = new THREE.Mesh(
      new THREE.CircleGeometry(0.02, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.group.add(this.glow);
    this._placeBallInPocket();
  }

  _placeBallInPocket() {
    const a = this.angle + pocketAngle(this.resultIndex);
    this.ball.position.copy(polar(R.rest, a, Y.pocket + BALL_R));
    this.glow.position.copy(polar(R.rest, a, Y.pocket + 0.002));
  }

  // Ball lands in pocket `index` (position in WHEEL_ORDER). Resolves when it settles.
  spin(index) {
    this.resultIndex = index;
    this.speed = 1.9;
    this.glow.material.opacity = 0;
    const tDrop = 5.6 + Math.random() * 0.8;
    const tEnd = tDrop + 3.2 + Math.random() * 0.6;
    this.spinState = { t: 0, phi0: Math.PI / 2 + (Math.random() - 0.5) * 0.6, s0: 12.5 + Math.random() * 2, tau: 4, tDrop, tEnd, k: null, lastHop: -1 };
    return new Promise((resolve) => (this.spinState.resolve = resolve));
  }

  _free(st, t) {
    return st.phi0 - st.s0 * st.tau * (1 - Math.exp(-t / st.tau));
  }

  update(dt) {
    this.speed += (this.idleSpeed - this.speed) * (1 - Math.exp(-dt / 7));
    this.angle += this.speed * dt;
    this.rotor.rotation.y = this.angle;

    const st = this.spinState;
    if (!st) {
      this._placeBallInPocket();
      this.glow.material.opacity *= 0.995;
      return;
    }
    st.t += dt;
    const t = st.t;
    let phi, r, y;
    if (t < st.tDrop) {
      phi = this._free(st, t);
      r = R.track;
      y = Y.track;
      const v = st.s0 * Math.exp(-t / st.tau);
      this.roll = { level: Math.min(1, v / 8), speed: Math.min(1, v / 12) };
      this.ball.rotation.z -= v * dt * 3;
    } else if (t < st.tEnd) {
      const u = (t - st.tDrop) / (st.tEnd - st.tDrop);
      if (st.k === null) {
        // Pick which lap of the target pocket to aim for: just behind the ball's free path, so it slows naturally.
        const freeEnd = this._free(st, st.tEnd);
        const wheelEnd = this.angle + this.speed * (st.tEnd - t);
        const base = wheelEnd + pocketAngle(this.resultIndex);
        st.k = Math.ceil((freeEnd - base) / (Math.PI * 2));
        this.onClack(0.9);
      }
      const target = this.angle + this.speed * 0 + pocketAngle(this.resultIndex) + st.k * Math.PI * 2;
      const w = smooth(clamp01(u * 1.15));
      const decay = (1 - u) * (1 - u);
      const hop = Math.abs(Math.sin(u * Math.PI * 6));
      phi = (1 - w) * this._free(st, t) + w * target + 0.06 * Math.sin(u * Math.PI * 7) * decay;
      const fall = 1 - Math.pow(1 - clamp01(u * 1.6), 3);
      r = R.track + (R.rest - R.track) * fall + 0.035 * Math.sin(u * Math.PI * 5) * decay * (u > 0.12 ? 1 : 0);
      y = surfaceY(r) + BALL_R + 0.03 * hop * decay;
      const hopIndex = Math.floor(u * 6);
      if (hopIndex !== st.lastHop) {
        st.lastHop = hopIndex;
        if (hopIndex > 0) this.onClack(0.75 * decay + 0.05);
      }
      if (Math.random() < 0.25 * decay) this.onClack(0.15 * decay);
      this.roll = { level: 0.35 * decay, speed: 0.4 * decay };
      this.ball.rotation.z -= 6 * dt * decay;
    } else {
      this.spinState = null;
      this.roll = { level: 0, speed: 0 };
      this._placeBallInPocket();
      this.glow.material.opacity = 0.45;
      this.onClack(0.12);
      st.resolve(WHEEL_ORDER[this.resultIndex]);
      return;
    }
    this.ball.position.copy(polar(r, phi, y));
  }

  get worldBall() {
    return this.ball.getWorldPosition(new THREE.Vector3());
  }
}
