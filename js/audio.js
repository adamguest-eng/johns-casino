// All sound effects are made in code (no files). Dealer voices are optional recordings.
class SoundBoard {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('jc-muted') === '1';
    this.voices = {}; // voices[dealer][line] = AudioBuffer
  }

  // Must be called from a tap (iPad rule).
  unlock() {
    // Play through the iPad's silent switch / silent mode, like a music app does.
    try {
      if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
    } catch (e) {}
    this._silentTrick();
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(this.ctx.destination);
      this.noise = this._makeNoise();
      this._loadVoices();
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  // Older iPads: a looping silent <audio> element switches the page into "media playback",
  // which stops the ringer switch muting the game.
  _silentTrick() {
    if (this.silentEl) {
      if (this.silentEl.paused) this.silentEl.play().catch(() => {});
      return;
    }
    const rate = 8000, n = rate / 2;
    const buf = new ArrayBuffer(44 + n * 2);
    const v = new DataView(buf);
    const str = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, n * 2, true);
    const el = document.createElement('audio');
    el.src = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    el.loop = true;
    el.setAttribute('playsinline', '');
    el.setAttribute('x-webkit-airplay', 'deny');
    el.play().catch(() => {});
    this.silentEl = el;
  }

  setMuted(m) {
    this.muted = m;
    localStorage.setItem('jc-muted', m ? '1' : '0');
    if (this.master) this.master.gain.value = m ? 0 : 0.9;
  }

  _makeNoise() {
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  async _loadVoices() {
    try {
      const res = await fetch('audio/manifest.json', { cache: 'no-cache' });
      if (!res.ok) return;
      const manifest = await res.json(); // { edith: { "place-bets": "audio/edith/place-bets.m4a", ... }, ... }
      for (const [dealer, lines] of Object.entries(manifest)) {
        this.voices[dealer] = {};
        for (const [line, url] of Object.entries(lines)) {
          fetch(url)
            .then((r) => r.arrayBuffer())
            .then((ab) => new Promise((ok, fail) => this.ctx.decodeAudioData(ab, ok, fail)))
            .then((buf) => (this.voices[dealer][line] = buf))
            .catch(() => {});
        }
      }
    } catch (e) {
      /* no recordings yet */
    }
  }

  // Plays a recorded line. Returns its length in seconds, or 0 if there's no recording.
  voice(dealer, line, others = []) {
    if (!this.ctx) return 0;
    for (const who of [dealer, ...others]) {
      const buf = this.voices[who]?.[line];
      if (buf) {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const g = this.ctx.createGain();
        g.gain.value = 1.4;
        src.connect(g).connect(this.master);
        src.start();
        return { seconds: buf.duration, who };
      }
    }
    return 0;
  }

  _env(node, t, attack, peak, decay) {
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(peak, t + attack);
    node.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  // Clay chip landing on felt.
  chip(pitch = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [2300, 3650, 5200].forEach((f, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = f * pitch * (0.97 + Math.random() * 0.06);
      this._env(g, t + i * 0.004, 0.002, 0.12 / (i + 1), 0.07);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 0.15);
    });
    this._tick(t, 0.25, 1800);
  }

  _tick(t, vol, freq) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 1.5;
    const g = this.ctx.createGain();
    this._env(g, t, 0.001, vol, 0.03);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random());
    s.stop(t + 0.06);
  }

  // Ball hitting a fret or diamond.
  clack(vol = 0.5) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tick(t, Math.max(0.02, vol), 3200 + Math.random() * 1500);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.value = 1900 + Math.random() * 600;
    this._env(g, t, 0.001, vol * 0.08 + 0.001, 0.04);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.06);
  }

  // Continuous rolling rumble; level 0-1.
  rollStart() {
    if (!this.ctx || this.roll) return;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.value = 700;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    s.connect(f).connect(g).connect(this.master);
    s.start();
    this.roll = { s, f, g };
  }
  rollLevel(level, speed = 1) {
    if (!this.roll) return;
    const t = this.ctx.currentTime;
    this.roll.g.gain.setTargetAtTime(level * 0.22, t, 0.05);
    this.roll.f.frequency.setTargetAtTime(350 + speed * 900, t, 0.05);
  }
  rollStop() {
    if (!this.roll) return;
    const { s, g } = this.roll;
    g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    s.stop(this.ctx.currentTime + 0.5);
    this.roll = null;
  }

  _note(freq, start, dur, type = 'triangle', vol = 0.15, slideTo = null) {
    const t = this.ctx.currentTime + start;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 2600;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.linearRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.setValueAtTime(vol, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  }

  fanfare(big = false) {
    if (!this.ctx) return;
    const seq = big ? [523, 659, 784, 1047, 784, 1047, 1319] : [523, 659, 784, 1047];
    seq.forEach((f, i) => {
      this._note(f, i * 0.12, i === seq.length - 1 ? 0.6 : 0.16, 'square', 0.06);
      this._note(f / 2, i * 0.12, i === seq.length - 1 ? 0.6 : 0.16, 'triangle', 0.1);
    });
    this.applause(big ? 3 : 1.8);
  }

  // Wah, wah, wah, waaah.
  sadTrombone() {
    if (!this.ctx) return;
    const notes = [392, 370, 349];
    notes.forEach((f, i) => this._note(f, i * 0.42, 0.38, 'sawtooth', 0.07, f * 0.97));
    const o = this._note(330, 1.26, 1.2, 'sawtooth', 0.07, 300);
    const lfo = this.ctx.createOscillator();
    const lg = this.ctx.createGain();
    lfo.frequency.value = 6;
    lg.gain.value = 9;
    lfo.connect(lg).connect(o.frequency);
    lfo.start(this.ctx.currentTime + 1.4);
    lfo.stop(this.ctx.currentTime + 2.5);
  }

  applause(seconds = 2) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const claps = Math.floor(seconds * 28);
    for (let i = 0; i < claps; i++) {
      const t = now + Math.random() * seconds;
      const fade = 1 - (t - now) / (seconds * 1.15);
      this._tick(t, 0.12 * fade + 0.01, 1100 + Math.random() * 1600);
    }
  }

  button() {
    if (!this.ctx) return;
    this._note(880, 0, 0.06, 'sine', 0.05);
  }
}

export const sound = new SoundBoard();
