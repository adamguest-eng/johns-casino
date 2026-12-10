import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { Wheel } from './wheel.js';
import { Character } from './characters.js';
import { numberAt, colourOf } from './rules.js';
import { CONFIG } from './config.js';

const TABLE_Y = 0.8;
export const WHEEL_POS = new THREE.Vector3(-1.05, TABLE_Y, 0);

function tex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

const SCRIPT_FONT = '"Snell Roundhand", "Apple Chancery", "Brush Script MT", Georgia, cursive';

function feltTexture() {
  // 3.2 x 1.36 m of felt.
  return tex(2048, 870, (g, W, H) => {
    const grad = g.createRadialGradient(W * 0.55, H * 0.45, 50, W * 0.55, H * 0.45, W * 0.7);
    grad.addColorStop(0, '#1f8a4a');
    grad.addColorStop(1, '#0d5a2e');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},0.05)`;
      g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
    }
    const px = W / 3.2; // pixels per metre
    const X = (x) => (x + 1.6) * px;
    const Z = (z) => (z + 0.68) * px;
    // Layout area
    const x0 = X(-0.28),
      cw = 0.135 * px,
      ch = 0.2 * px,
      z0 = Z(-0.42);
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 4;
    g.font = `bold ${ch * 0.42}px Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // zero
    g.beginPath();
    g.moveTo(x0, z0);
    g.lineTo(x0 - cw * 0.9, z0 + ch * 1.5);
    g.lineTo(x0, z0 + ch * 3);
    g.stroke();
    g.fillStyle = '#fff';
    g.fillText('0', x0 - cw * 0.4, z0 + ch * 1.5);
    for (let c = 0; c < 12; c++)
      for (let r = 0; r < 3; r++) {
        const n = numberAt(c, r);
        const x = x0 + c * cw,
          z = z0 + r * ch;
        g.strokeRect(x, z, cw, ch);
        g.fillStyle = colourOf(n) === 'red' ? '#d42a2a' : '#111';
        g.beginPath();
        g.ellipse(x + cw / 2, z + ch / 2, cw * 0.36, ch * 0.3, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fff';
        g.save();
        g.translate(x + cw / 2, z + ch / 2);
        g.fillText(String(n), 0, 0);
        g.restore();
      }
    for (let r = 0; r < 3; r++) {
      g.strokeRect(x0 + 12 * cw, z0 + r * ch, cw, ch);
      g.fillStyle = '#fff';
      g.font = `bold ${ch * 0.28}px Georgia, serif`;
      g.fillText('2 to 1', x0 + 12.5 * cw, z0 + (r + 0.5) * ch);
    }
    const labels = ['1st 12', '2nd 12', '3rd 12'];
    for (let d = 0; d < 3; d++) {
      g.strokeRect(x0 + d * 4 * cw, z0 + 3 * ch, 4 * cw, ch * 0.7);
      g.fillText(labels[d], x0 + (d * 4 + 2) * cw, z0 + 3.35 * ch);
    }
    const outs = ['1-18', 'EVEN', 'RED', 'BLACK', 'ODD', '19-36'];
    outs.forEach((l, i) => {
      const x = x0 + i * 2 * cw,
        z = z0 + 3.7 * ch;
      g.strokeRect(x, z, 2 * cw, ch * 0.7);
      if (l === 'RED' || l === 'BLACK') {
        g.fillStyle = l === 'RED' ? '#d42a2a' : '#111';
        g.beginPath();
        g.moveTo(x + cw, z + ch * 0.08);
        g.lineTo(x + cw * 1.6, z + ch * 0.35);
        g.lineTo(x + cw, z + ch * 0.62);
        g.lineTo(x + cw * 0.4, z + ch * 0.35);
        g.fill();
        g.fillStyle = '#fff';
      } else g.fillText(l, x + cw, z + ch * 0.35);
    });
    // Name in gold
    g.fillStyle = '#f3cd6b';
    g.shadowColor = 'rgba(0,0,0,0.5)';
    g.shadowBlur = 8;
    g.font = `${0.13 * px}px ${SCRIPT_FONT}`;
    g.fillText(CONFIG.title, X(-1.05), Z(0.56));
  });
}

function neonSign() {
  const t = tex(1600, 420, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.font = `bold 210px ${SCRIPT_FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const [blur, col] of [
      [60, '#ff3fa4'],
      [30, '#ff6fc0'],
      [10, '#ffd1ea'],
    ]) {
      g.shadowColor = col;
      g.shadowBlur = blur;
      g.fillStyle = col;
      g.fillText(CONFIG.title, W / 2, H / 2);
    }
    g.shadowBlur = 0;
    g.fillStyle = '#fff5fb';
    g.fillText(CONFIG.title, W / 2, H / 2);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  return m;
}

function carpet() {
  return tex(
    256,
    256,
    (g) => {
      g.fillStyle = '#4a0f1c';
      g.fillRect(0, 0, 256, 256);
      g.strokeStyle = '#a8792e';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(128, 20);
      g.lineTo(236, 128);
      g.lineTo(128, 236);
      g.lineTo(20, 128);
      g.closePath();
      g.stroke();
      g.fillStyle = '#2a0710';
      g.beginPath();
      g.arc(128, 128, 30, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#c59a3e';
      for (const [x, y] of [
        [0, 0],
        [256, 0],
        [0, 256],
        [256, 256],
      ]) {
        g.beginPath();
        g.arc(x, y, 14, 0, Math.PI * 2);
        g.fill();
      }
    },
    [14, 14]
  );
}

function wallpaper() {
  return tex(
    256,
    512,
    (g) => {
      g.fillStyle = '#3a0c16';
      g.fillRect(0, 0, 256, 512);
      g.fillStyle = '#4c1420';
      g.fillRect(0, 0, 128, 512);
      g.strokeStyle = 'rgba(214,170,80,0.5)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(128, 0);
      g.lineTo(128, 512);
      g.stroke();
    },
    [40, 1]
  );
}

function bokehTexture() {
  return tex(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });
}

class Confetti {
  constructor(scene) {
    this.n = 260;
    const geo = new THREE.PlaneGeometry(0.035, 0.022);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), this.n);
    this.mesh.frustumCulled = false;
    const cols = ['#ff4f8b', '#ffd23f', '#3fd0ff', '#7dff6a', '#b58cff', '#ffffff'];
    this.p = [];
    for (let i = 0; i < this.n; i++) {
      this.mesh.setColorAt(i, new THREE.Color(cols[i % cols.length]));
      this.p.push({ pos: new THREE.Vector3(0, -10, 0), vel: new THREE.Vector3(), rot: new THREE.Euler(), spin: new THREE.Vector3() });
    }
    this.dummy = new THREE.Object3D();
    scene.add(this.mesh);
  }
  burst(at) {
    for (const q of this.p) {
      q.pos.set(at.x + (Math.random() - 0.5) * 1.6, at.y + 1.2 + Math.random() * 0.8, at.z + (Math.random() - 0.5) * 0.8);
      q.vel.set((Math.random() - 0.5) * 0.8, Math.random() * 1.2, (Math.random() - 0.5) * 0.8);
      q.spin.set(Math.random() * 8, Math.random() * 8, Math.random() * 8);
    }
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const q = this.p[i];
      q.vel.y -= 1.6 * dt;
      q.vel.multiplyScalar(1 - 1.8 * dt);
      q.pos.addScaledVector(q.vel, dt);
      q.pos.x += Math.sin(q.pos.y * 6 + i) * 0.003;
      q.rot.x += q.spin.x * dt;
      q.rot.y += q.spin.y * dt;
      this.dummy.position.copy(q.pos);
      this.dummy.rotation.copy(q.rot);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// Moves the camera between shots, swinging round the table rather than cutting.
class Director {
  constructor(camera) {
    this.camera = camera;
    this.pivot = new THREE.Vector3(-0.3, 0, 0.1);
    this.pos = new THREE.Vector3(3, 2.4, 3.5);
    this.target = new THREE.Vector3(0, 1, 0);
    this.lift = 0;
    this.tween = null;
    this.orbit = 0;
  }
  _cyl(v) {
    const d = v.clone().sub(this.pivot);
    return { a: Math.atan2(d.x, d.z), r: Math.hypot(d.x, d.z), y: v.y };
  }
  go(shot, dur = 1.6) {
    const from = { pos: this.pos.clone(), target: this.target.clone(), lift: this.lift };
    this.tween = { from, to: shot, t: 0, dur, fromC: this._cyl(from.pos), toC: this._cyl(shot.pos) };
    this.orbit = shot.orbit || 0;
  }
  update(dt, extraTarget) {
    if (this.tween) {
      const tw = this.tween;
      tw.t += dt;
      const u = Math.min(1, tw.t / tw.dur);
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      let da = tw.toC.a - tw.fromC.a;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      const a = tw.fromC.a + da * e;
      const r = tw.fromC.r + (tw.toC.r - tw.fromC.r) * e;
      const y = tw.fromC.y + (tw.toC.y - tw.fromC.y) * e + Math.sin(u * Math.PI) * (tw.to.arcLift || 0);
      this.pos.set(this.pivot.x + Math.sin(a) * r, y, this.pivot.z + Math.cos(a) * r);
      this.target.lerpVectors(tw.from.target, tw.to.target, e);
      this.lift = tw.from.lift + ((tw.to.lift || 0) - tw.from.lift) * e;
      if (u >= 1) this.tween = null;
    } else if (this.orbit) {
      const c = this._cyl(this.pos);
      c.a += this.orbit * dt;
      this.pos.set(this.pivot.x + Math.sin(c.a) * c.r, c.y, this.pivot.z + Math.cos(c.a) * c.r);
    }
    this.camera.position.copy(this.pos);
    this.camera.lookAt(extraTarget || this.target);
  }
}

export class Stage {
  constructor(canvas) {
    const renderer = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color('#12060a');
    scene.fog = new THREE.Fog('#12060a', 7, 15);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.05, 60);
    this.director = new Director(this.camera);

    // Lights
    scene.add(new THREE.HemisphereLight('#ffe2c0', '#2a0a12', 0.7));
    const key = new THREE.SpotLight('#fff1dc', 30, 12, 0.8, 0.55, 1.6);
    key.position.set(-0.2, 4.2, 0.0);
    key.target.position.set(-0.2, 0.8, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    key.shadow.radius = 4;
    scene.add(key, key.target);
    const wheelLight = new THREE.SpotLight('#fff6e8', 5, 5, 0.4, 0.6, 1.5);
    wheelLight.position.set(-1.05, 2.8, 0.3);
    wheelLight.target.position.copy(WHEEL_POS);
    scene.add(wheelLight, wheelLight.target);
    const pinkRim = new THREE.PointLight('#ff5fb0', 6, 6, 1.6);
    pinkRim.position.set(0.5, 2.2, 2.6);
    const blueRim = new THREE.PointLight('#6fa8ff', 5, 6, 1.6);
    blueRim.position.set(-1.2, 2.2, -2.4);
    const playerFill = new THREE.PointLight('#ffe6cc', 2.2, 5, 1.5);
    playerFill.position.set(0.5, 2.0, -1.0);
    const dealerFill = new THREE.PointLight('#ffe6cc', 1.2, 4, 1.5);
    dealerFill.position.set(-1.0, 1.9, 0.6);
    scene.add(pinkRim, blueRim, playerFill, dealerFill);

    // Room
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: carpet(), roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const walls = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 7, 64, 1, true), new THREE.MeshStandardMaterial({ map: wallpaper(), side: THREE.BackSide, roughness: 0.9 }));
    walls.position.y = 3.5;
    scene.add(walls);
    const sign = neonSign();
    sign.position.set(-0.4, 3.1, -6.2);
    scene.add(sign);
    this.sign = sign;
    const bokeh = bokehTexture();
    this.bokeh = [];
    const cols = ['#ffcf6b', '#ff7a3d', '#ff4f9a', '#b58cff', '#ffe9a8'];
    for (let i = 0; i < 90; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bokeh, color: cols[i % cols.length], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.5 }));
      const a = Math.random() * Math.PI * 2;
      const r = 6 + Math.random() * 2.5;
      s.position.set(Math.sin(a) * r, 0.4 + Math.random() * 4.2, Math.cos(a) * r);
      const sc = 0.15 + Math.random() * 0.45;
      s.scale.set(sc, sc, sc);
      s.userData = { phase: Math.random() * 10, base: 0.25 + Math.random() * 0.45 };
      scene.add(s);
      this.bokeh.push(s);
    }
    // Hanging lamp
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.35, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#0f3a22', side: THREE.DoubleSide, roughness: 0.4, metalness: 0.3 }));
    shade.position.set(-0.2, 3.3, 0.1);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff3d0' }));
    bulb.position.set(-0.2, 3.18, 0.1);
    scene.add(shade, bulb);

    // Table
    const woodMat = new THREE.MeshPhysicalMaterial({ color: '#4a2412', roughness: 0.35, clearcoat: 0.8 });
    const base = new THREE.Mesh(new RoundedBoxGeometry(3.3, 0.74, 1.45, 4, 0.08), woodMat);
    base.position.y = 0.4;
    base.castShadow = base.receiveShadow = true;
    scene.add(base);
    const felt = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.36), new THREE.MeshStandardMaterial({ map: feltTexture(), roughness: 0.95 }));
    felt.rotation.x = -Math.PI / 2;
    felt.position.y = TABLE_Y + 0.001;
    felt.receiveShadow = true;
    scene.add(felt);
    const rr = (s, w, h, r) => {
      s.moveTo(-w / 2 + r, -h / 2);
      s.lineTo(w / 2 - r, -h / 2);
      s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
      s.lineTo(w / 2, h / 2 - r);
      s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
      s.lineTo(-w / 2 + r, h / 2);
      s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
      s.lineTo(-w / 2, -h / 2 + r);
      s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    };
    const railShape = new THREE.Shape();
    rr(railShape, 3.42, 1.58, 0.28);
    const hole = new THREE.Path();
    rr(hole, 3.2, 1.36, 0.18);
    railShape.holes.push(hole);
    const rail = new THREE.Mesh(
      new THREE.ExtrudeGeometry(railShape, { depth: 0.04, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 6, curveSegments: 16 }),
      new THREE.MeshPhysicalMaterial({ color: '#3a1a10', roughness: 0.45, clearcoat: 0.6 })
    );
    rail.rotation.x = -Math.PI / 2;
    rail.position.y = TABLE_Y - 0.01;
    rail.castShadow = true;
    scene.add(rail);

    // Wheel
    this.wheel = new Wheel();
    this.wheel.group.position.copy(WHEEL_POS);
    scene.add(this.wheel.group);

    // People
    this.people = {};
    const place = (id, x, y, z, facing) => {
      const c = new Character(id);
      c.root.position.set(x, y, z);
      c.facing = facing;
      scene.add(c.root);
      this.people[id] = c;
      return c;
    };
    place('john', 0.02, 0, 1.02, Math.PI + 0.08);
    place('yaz', 1.02, 0, 1.0, Math.PI - 0.1);
    // The girls stand on little steps behind the wheel.
    const step = new RoundedBoxGeometry(0.5, 0.2, 0.4, 2, 0.03);
    const stepMat = new THREE.MeshStandardMaterial({ color: '#6b3a1e', roughness: 0.6 });
    for (const [id, x, f] of [
      ['edith', -1.55, 0.3],
      ['elsie', -0.6, -0.25],
    ]) {
      const s = new THREE.Mesh(step, stepMat);
      s.position.set(x, 0.1, -1.0);
      s.castShadow = s.receiveShadow = true;
      scene.add(s);
      place(id, x, 0.2, -1.0, f);
    }

    this.confetti = new Confetti(scene);
    this.shots = {
      title: { pos: new THREE.Vector3(2.4, 2.1, 3.6), target: new THREE.Vector3(-0.3, 1.0, 0), orbit: 0.06, lift: 0 },
      bet: { pos: new THREE.Vector3(-3.95, 2.75, 2.1), target: new THREE.Vector3(-0.7, 1.2, -0.1) },
      spin: { pos: new THREE.Vector3(-1.0, 1.9, 0.85), target: new THREE.Vector3(-1.05, 0.83, -0.05), lift: 0 },
      result: { pos: new THREE.Vector3(-1.05, 1.5, 0.5), target: new THREE.Vector3(-1.05, 0.84, 0), lift: 0 },
      react: { pos: new THREE.Vector3(0.52, 1.5, -2.05), target: new THREE.Vector3(0.52, 1.18, 1.0), lift: 0, arcLift: 0.5 },
    };
    this.followBall = false;
    this.clock = new THREE.Clock();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  shot(name, dur, overrides = {}) {
    this.director.go({ ...this.shots[name], ...overrides }, dur);
  }

  resize() {
    const w = window.innerWidth,
      h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Portrait screens need a wider view.
    this.camera.fov = w < h ? 62 : 42;
    this.camera.updateProjectionMatrix();
  }

  // If the iPad is struggling, render at a lower resolution so it stays smooth.
  _adapt(raw) {
    const q = (this.quality ||= { frames: 0, total: 0, ratio: this.renderer.getPixelRatio() });
    if (document.hidden || raw > 0.5) return;
    q.frames++;
    q.total += raw;
    if (q.frames < 90) return;
    const avg = q.total / q.frames;
    q.frames = q.total = 0;
    if (avg > 1 / 42 && q.ratio > 1) {
      q.ratio = Math.max(1, q.ratio - 0.5);
      this.renderer.setPixelRatio(q.ratio);
      this.resize();
    }
  }

  frame() {
    const raw = this.clock.getDelta();
    this._adapt(raw);
    const dt = Math.min(0.05, raw);
    const t = this.clock.elapsedTime;
    this.wheel.update(dt);
    for (const c of Object.values(this.people)) c.update(dt);
    this.confetti.update(dt);
    for (const s of this.bokeh) s.material.opacity = s.userData.base * (0.7 + 0.3 * Math.sin(t * 1.3 + s.userData.phase));
    this.sign.material.opacity = 0.92 + 0.08 * Math.sin(t * 9) * (Math.sin(t * 0.7) > 0.95 ? 1 : 0);
    let look = null;
    if (this.followBall) {
      look = this.wheel.worldBall.lerp(WHEEL_POS.clone().setY(0.85), 0.55);
    }
    this.director.update(dt, look);
    // Shift the picture up so it sits above the betting panel.
    const w = window.innerWidth,
      h = window.innerHeight;
    if (this.director.lift > 0.5) this.camera.setViewOffset(w, h, 0, this.director.lift, w, h);
    else this.camera.clearViewOffset();
    this.renderer.render(this.scene, this.camera);
    return dt;
  }
}
