export class Score {
  start() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.33;
      const lim = this.ctx.createDynamicsCompressor();
      this.master.connect(lim);
      lim.connect(this.ctx.destination);
      this.step = 0;
      this.next = 0;
    }
    this.ctx.resume().catch(() => {});
  }
  toggle() {
    this.start();
    this.muted = !this.muted;
    this.master.gain.setTargetAtTime(
      this.muted ? 0 : 0.33,
      this.ctx.currentTime,
      0.05,
    );
    return this.muted;
  }
  tone(f, end, life, amp, type = "sine", delay = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx,
      t = ctx.currentTime + delay,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(18, end), t + life);
    g.gain.setValueAtTime(0.0005, t);
    g.gain.exponentialRampToValueAtTime(amp, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0005, t + life);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + life + 0.04);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  }
  hiss(life, amp, hz) {
    if (!this.ctx) return;
    const c = this.ctx;
    if (!this.noise) {
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const n = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      t = c.currentTime;
    n.buffer = this.noise;
    n.loop = true;
    f.type = "lowpass";
    f.frequency.setValueAtTime(hz, t);
    f.frequency.exponentialRampToValueAtTime(160, t + life);
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + life);
    n.connect(f);
    f.connect(g);
    g.connect(this.master);
    n.start();
    n.stop(t + life);
    n.onended = () => {
      n.disconnect();
      f.disconnect();
      g.disconnect();
    };
  }
  blast(pitch, big, heavy) {
    this.tone(heavy ? 170 : 110, 31, big ? 0.82 : 0.35, big ? 0.94 : 0.58);
    this.hiss(big ? 0.63 : 0.24, big ? 0.82 : 0.38, heavy ? 3600 : 6600);
    this.tone(pitch * 1.5, pitch * 0.48, 0.32, 0.22, "triangle");
    if (big) {
      this.tone(66, 32, 0.9, 0.8, "sine", 0.16);
      for (let i = 0; i < 3; i++)
        this.tone(
          pitch * (1 + i * 0.5),
          pitch * 0.75,
          0.7,
          0.16,
          "triangle",
          i * 0.085,
        );
    }
  }
  fracture(stage) {
    if (stage === "prime") {
      this.hiss(0.13, 0.45, 5900);
      this.tone(162, 46, 0.28, 0.52);
      for (const freq of [660, 982, 1480])
        this.tone(freq, freq * 1.24, 0.58, 0.12, "triangle");
      return;
    }
    if (stage === 0) {
      this.tone(510, 1260, 0.17, 0.19, "sawtooth");
      this.tone(152, 26, 1.05, 0.94, "sine", 0.1);
      this.tone(75, 37, 0.87, 0.65, "triangle", 0.23);
      this.hiss(0.76, 0.64, 6900);
      for (let i = 0; i < 5; i++)
        this.tone(
          1700 - i * 170,
          310 + i * 55,
          0.42,
          0.13,
          "triangle",
          0.08 * i,
        );
      return;
    }
    const root = [0, 110, 86, 66][stage];
    this.tone(root, 25, 0.48 + stage * 0.12, 0.74);
    this.hiss(0.16 + stage * 0.08, 0.45, 3800 - stage * 540);
    this.tone(root * 4, root, 0.34, 0.18, "sawtooth", 0.06);
    if (stage === 3) this.tone(54, 28, 1.25, 0.55, "sine", 0.23);
  }
  tick(intensity) {
    if (!this.ctx || this.ctx.state !== "running") return;
    const t = this.ctx.currentTime;
    if (t < this.next) return;
    const n = this.step++;
    this.next = t + (intensity > 0.48 ? 0.205 : 0.28);
    const bass = [55, 55, 58.27, 51.91][Math.floor(n / 16) % 4];
    if (n % 4 === 0) {
      this.tone(bass, bass * 0.987, 1.15, 0.22, "triangle");
      this.tone(105, 32, 0.23, 0.43);
    }
    if (n % 8 === 4) this.hiss(0.16, 0.21, 1600);
    if (n % 2 === 1 && intensity > 0.25) this.hiss(0.07, 0.13, 4400);
    if (n % 16 === 0) {
      this.tone(bass * 3, bass * 3.02, 2.5, 0.11);
      this.tone(bass * 4.24, bass * 4.19, 2.4, 0.095);
    }
    if (intensity > 0.48 && n % 3 === 0)
      this.tone(
        bass * [4, 6, 4.24, 8][n % 4],
        bass * 3,
        0.19,
        0.16,
        "triangle",
      );
  }
}
