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
  charge(tier, seed, note) {
    seed %= 5;
    this.silence();
    if (!this.ctx) return;
    const c = this.ctx,
      now = c.currentTime,
      gain = c.createGain(),
      filter = c.createBiquadFilter();
    gain.gain.setValueAtTime(0.0001, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(140, now);

    filter.connect(gain);
    gain.connect(this.master);
    const nodes = [];
    const root = note ? note * 0.55 : [59, 123, 41, 174, 48][seed];
    const partials = [
      [1, 1.502, 3.01],
      [1, 2.03, 6.01],
      [1, 1.01, 2.5],
      [1, 2.01, 4.5],
      [1, 1.012, 1.5, 3.003],
    ][seed];
    for (const mult of partials) {
      const o = c.createOscillator();
      o.type = mult === 1 ? "sine" : seed === 1 ? "sawtooth" : "triangle";
      o.frequency.value = root * mult;
      o.connect(filter);
      o.start();
      nodes.push(o);
    }
    const pulse = c.createOscillator(),
      depth = c.createGain(),
      pan = c.createStereoPanner();
    gain.disconnect();
    gain.connect(pan);
    pan.connect(this.master);
    depth.gain.value = 0.025;
    pulse.frequency.value = 2;
    pulse.connect(depth);
    depth.connect(gain.gain);
    pulse.start();
    nodes.push(pulse);
    const rush = c.createBufferSource(),
      air = c.createBiquadFilter(),
      wind = c.createGain();
    const buffer = c.createBuffer(1, c.sampleRate, c.sampleRate),
      samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    rush.buffer = buffer;
    rush.loop = true;
    air.type = "bandpass";
    air.Q.value = 2;
    wind.gain.value = 0;
    rush.connect(air);
    air.connect(wind);
    wind.connect(pan);
    rush.start();
    nodes.push(rush);
    const tune = (param, value) =>
      param.setTargetAtTime(value, c.currentTime, 0.035);
    this.modulate = ({ u, v, power, roll, speed, span, lift }) => {
      const energy = power * 0.48 + lift * 0.23 + span * 0.29;
      const pitch =
        root * (0.86 + energy * 0.84 + (1 - v) * 0.31 + speed * 0.16);
      partials.forEach((n, i) =>
        tune(nodes[i].frequency, pitch * n * (1 + roll * i * 0.016)),
      );
      tune(pan.pan, (u - 0.5) * 1.44);
      tune(filter.frequency, 260 + energy * 1650 + speed * 1850);
      tune(gain.gain, 0.075 + energy * 0.103 + speed * 0.035);
      tune(depth.gain, 0.019 + energy * 0.032);
      tune(pulse.frequency, 1.7 + energy * 9 + speed * 6);
      tune(
        air.frequency,
        270 + lift * 940 + speed * 2150 + Math.abs(roll) * 160,
      );
      tune(wind.gain, 0.012 + speed * 0.53 + energy * 0.048);
    };
    this.endCharge = () => {
      const at = c.currentTime;
      wind.gain.setTargetAtTime(0, at, 0.018);
      gain.gain.cancelScheduledValues(at);
      gain.gain.setTargetAtTime(0, at, 0.023);
      depth.gain.setTargetAtTime(0, at, 0.023);
      for (const o of nodes) o.stop(at + 0.14);
      pulse.onended = () => {
        gain.disconnect();
        filter.disconnect();
        depth.disconnect();
        pan.disconnect();
        wind.disconnect();
        air.disconnect();
      };
    };
  }
  follow(m) {
    this.modulate?.(m);
  }
  silence() {
    this.modulate = null;
    this.endCharge?.();
    this.endCharge = null;
  }
  detonate(rank) {
    this.hiss(0.14, 0.34, 6800);
    this.tone(1060, 53, 0.13, 0.32, "triangle");
    if (rank < 2) return;
    this.tone(94, 28, 1.45, 0.86, "sine", 0.085);
    for (let j = 0; j < rank; j++)
      this.tone(260 + j * 70, 34, 0.38, 0.29, "triangle", 0.14 + j * 0.097);
    if (rank === 3) {
      this.tone(48, 23, 2.4, 0.78, "sine", 0.38);
      this.tone(1280, 167, 1.86, 0.14, "triangle", 0.28);
      this.hiss(1.65, 0.32, 1150);
    }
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
  fracture(stage, type) {
    if (stage === "prime") {
      this.hiss(0.13, 0.45, 5900);
      this.tone(162, 46, 0.28, 0.52);
      for (const freq of [660, 982, 1480])
        this.tone(freq, freq * 1.24, 0.58, 0.12, "triangle");
      return;
    }
    if (type === "Eclipse Orrery") {
      if (stage < 2) {
        const f = stage ? 92 : 45;
        this.tone(f, f * 3, stage ? 0.85 : 1.6, 0.34, "sawtooth");
        this.tone(f * 2, f * 6, stage ? 0.82 : 1.54, 0.21, "triangle");
        return;
      }
      this.blast(stage === 2 ? 88 : 64, stage === 2, true);
      this.tone(116, 23, 0.95, 0.72);
    } else if (type === "Choir Gate") {
      const notes = [196, 247, 294, 392, 494, 587, 659, 784, 880, 988],
        f = notes[stage];
      this.hiss(0.12, 0.46, 7900);
      this.tone(f * 2, f, 0.32, 0.26, "triangle");
      this.tone(f, f * 1.5, 0.45, 0.16, "sine", 0.085);
      if (stage === 0 || stage === 9) this.tone(99, 32, 0.55, 0.62);
    } else {
      if (stage === 0) {
        for (let i = 0; i < 3; i++)
          this.tone(
            780 + 150 * i,
            135,
            1 + i * 0.55,
            0.13,
            "sawtooth",
            0.04 * i,
          );
        return;
      }
      this.blast(240 - stage * 36, stage === 3, true);
      this.hiss(0.4, 0.32, 4400);
    }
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
