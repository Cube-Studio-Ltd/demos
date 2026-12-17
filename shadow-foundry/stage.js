export async function openStage(canvas, onLost, shaderPath="coast.wgsl?v=phoenix") {
  if (!navigator.gpu)
    throw Error(
      "WebGPU is unavailable. Open this page in a recent Edge or Chrome with graphics acceleration enabled.",
    );
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter)
    throw Error(
      "No WebGPU adapter found. Enable graphics acceleration or update your graphics driver.",
    );
  const device = await adapter.requestDevice();
  device.lost.then(onLost);
  const ctx = canvas.getContext("webgpu"),
    format = navigator.gpu.getPreferredCanvasFormat();
  const response = await fetch(shaderPath);
  if (!response.ok)
    throw Error("The coast could not load. Reload to try again.");
  const module = device.createShaderModule({ code: await response.text() });
  const info = await module.getCompilationInfo();
  const error = info.messages.find((x) => x.type === "error");
  if (error) throw Error(error.message);
  const pipeline = await device.createRenderPipelineAsync({
    layout: "auto",
    vertex: { module, entryPoint: "vert" },
    fragment: { module, entryPoint: "frag", targets: [{ format }] },
    primitive: { topology: "triangle-list" },
  });
  const buffer = device.createBuffer({
    size: 112,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer } }],
  });
  const values = new Float32Array(28);
  let configured = false;
  return (s, mode, time) => {
    const scale = Math.min(
      window.devicePixelRatio || 1,
      1.35,
      1600 / innerWidth,
      960 / innerHeight,
    );
    const w = Math.max(1, Math.round(innerWidth * scale)),
      h = Math.max(1, Math.round(innerHeight * scale));
    if (canvas.width !== w || canvas.height !== h || !configured) {
      canvas.width = w;
      canvas.height = h;
      ctx.configure({ device, format, alphaMode: "opaque" });
      configured = true;
    }
    values.set([
      w,
      h,
      time,
      0,
      ...s.b,
      s.g[0],
      s.g[1],
      s.owner,
      Math.min(2, Math.floor(s.n / 3)),
      mode,
      s.players,
      0,
      s.n / 9,
      ...s.fx,
      0,
      ...s.pulse,
      0,
      0,
      s.rite.phase,
      s.rite.power,
      s.rite.age,
      s.rite.held,
    ]);
    device.queue.writeBuffer(buffer, 0, values);
    const encoder = device.createCommandEncoder(),
      pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: ctx.getCurrentTexture().createView(),
            clearValue: { r: 0, g: 0, b: 0, a: 1 },
            loadOp: "clear",
            storeOp: "store",
          },
        ],
      });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, group);
    pass.draw(3);
    pass.end();
    device.queue.submit([encoder.finish()]);
  };
}
export class Chimes {
  constructor() {
    this.enabled = true;
  }
  start() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.gain = this.ctx.createGain();
      this.gain.gain.value = this.enabled ? 0.25 : 0;
      this.gain.connect(this.ctx.destination);
      this.out = this.ctx.createMediaStreamDestination();
      this.gain.connect(this.out);
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  }
  toggle() {
    this.enabled = !this.enabled;
    if (this.ctx)
      this.gain.gain.setTargetAtTime(
        this.enabled ? 0.25 : 0,
        this.ctx.currentTime,
        0.02,
      );
    return this.enabled;
  }
  tone(f, d, delay = 0, volume = 0.45, type = "sine") {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay,
      o = this.ctx.createOscillator(),
      g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g);
    g.connect(this.gain);
    o.start(t);
    o.stop(t + d + 0.03);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  }
  collect(n) {
    const root = [261.63, 293.66, 329.63, 392, 440, 523.25][n % 6];
    [1, 1.25, 1.5, 2].forEach((m, i) =>
      this.tone(root * m, 0.8, i * 0.065, 0.3),
    );
    this.chirp();
  }
  chirp() {
    if (!this.voice || !this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.voice;
    src.connect(this.gain);
    src.start();
    src.onended = () => src.disconnect();
  }
  cast() {
    this.tone(196, 0.24, 0, 0.16, "triangle");
    this.tone(392, 0.28, 0.045, 0.12);
  }
  charge(power) {
    if (!this.ctx) return;
    if (!this.drone && power > 0) {
      this.drone = this.ctx.createOscillator();
      this.drone.type = "triangle";
      this.swell = this.ctx.createGain();
      this.swell.gain.value = 0;
      this.drone.connect(this.swell);
      this.swell.connect(this.gain);
      this.drone.start();
    }
    if (!this.drone) return;
    const t = this.ctx.currentTime;
    if (power <= 0) {
      const o = this.drone,
        g = this.swell;
      g.gain.setTargetAtTime(0, t, 0.045);
      o.stop(t + 0.2);
      o.onended = () => {
        o.disconnect();
        g.disconnect();
      };
      this.drone = null;
      return;
    }
    this.drone.frequency.setTargetAtTime(82 + power * 158, t, 0.07);
    this.swell.gain.setTargetAtTime(power * 0.42, t, 0.08);
  }
  readySpell() {
    [392, 587.33, 783.99].forEach((f, i) => this.tone(f, 1, 0.1 * i, 0.32));
  }
  phoenix(chapter) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime,
      root = [130.81, 146.83, 196][chapter] || 196;
    const boom = this.ctx.createOscillator(),
      env = this.ctx.createGain();
    boom.frequency.setValueAtTime(135, t);
    boom.frequency.exponentialRampToValueAtTime(38, t + 0.65);
    env.gain.setValueAtTime(0.001, t);
    env.gain.exponentialRampToValueAtTime(0.95, t + 0.035);
    env.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
    boom.connect(env);
    env.connect(this.gain);
    boom.start(t);
    boom.stop(t + 1.55);
    boom.onended = () => {
      boom.disconnect();
      env.disconnect();
    };
    [1, 1.5, 2, 2.5, 3, 4, 5, 6].forEach((m, i) =>
      this.tone(root * m, 1.8 - i * 0.12, 0.08 + i * 0.073, 0.32, "triangle"),
    );
    // Filtered wind opens with the wings and fades into the return chime.
    const noise = this.ctx.createBuffer(
      1,
      Math.floor(this.ctx.sampleRate * 1.7),
      this.ctx.sampleRate,
    );
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] =
        (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / data.length) ** 2;
    const gust = this.ctx.createBufferSource(),
      filter = this.ctx.createBiquadFilter();
    gust.buffer = noise;
    filter.type = "bandpass";
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(450, t);
    filter.frequency.exponentialRampToValueAtTime(3200, t + 0.85);
    filter.frequency.exponentialRampToValueAtTime(700, t + 1.65);
    gust.connect(filter);
    filter.connect(this.gain);
    gust.start();
    gust.onended = () => {
      gust.disconnect();
      filter.disconnect();
    };
  }
  finale() {
    [261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach((f, i) =>
      this.tone(f, 1.6, 0.18 * i, 0.38),
    );
  }
}
// Landmark coordinates are normalized to the uncropped camera frame.
export function paintHands(canvas, video, slots, pressed, jade) {
  const w = video.videoWidth,
    h = video.videoHeight;
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  const chains = [
    [0, 1, 2, 3, 4],
    [0, 5, 6, 7, 8],
    [5, 9, 13, 17, 0],
    [9, 10, 11, 12],
    [13, 14, 15, 16],
    [17, 18, 19, 20],
  ];
  slots.forEach((hand, slot) => {
    if (!hand) return;
    ctx.strokeStyle = slot === 1 || jade ? "#69f9e4" : "#ffcf71";
    ctx.lineWidth = w * 0.009;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (const chain of chains) {
      chain.forEach((n, i) => {
        const x = hand[n].x * w,
          y = hand[n].y * h;
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
    }
    ctx.stroke();
    for (const [i, pt] of hand.entries()) {
      ctx.fillStyle =
        pressed[slot] && [4, 8].includes(i) ? "#ffab26" : "#fffbe6";
      ctx.beginPath();
      ctx.arc(
        pt.x * w,
        pt.y * h,
        w * ([4, 8].includes(i) ? 0.014 : 0.009),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  });
}
export class Wings {
  async enable(
    video,
    move,
    cast,
    shared = false,
    preview = () => {},
    cameraReady = () => {},
    existingStream = null,
    twin = false,
  ) {
    this.stop();
    const token = this.token;
    const stream = existingStream || await navigator.mediaDevices.getUserMedia({
      video: { width: 320, height: 240, facingMode: "user" },
      audio: false,
    });
    if (token !== this.token) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    this.stream = stream;
    video.srcObject = stream;
    cameraReady();
    await video.play();
    const { FilesetResolver, HandLandmarker } = await import(
      "./lib/vision.mjs"
    );
    const files = await FilesetResolver.forVisionTasks("./lib");
    const model = await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: "./lib/hand.task" },
      runningMode: "VIDEO",
      numHands: shared || twin ? 2 : 1,
    });
    if (token !== this.token) {
      model.close();
      return;
    }
    this.model = model;
    const pressed = [false, false];
    this.timer = setInterval(() => {
      if (video.readyState < 2) return;
      const hands = model.detectForVideo(video, performance.now()).landmarks;
      const slots = [null, null];
      if(twin){
        // Keep both hands even when they occupy the same half of the frame.
        hands.sort((a,b)=>b[9].x-a[9].x);
        hands.forEach((hand,i)=>slots[i]=hand);
      } else for (const hand of hands) {
        const slot = shared && 1 - hand[9].x >= 0.5 ? 1 : 0;
        slots[slot] = hand;
      }
      slots.forEach((hand, slot) => {
        if (!hand) {
          if (pressed[slot]) cast(slot, "lost");
          pressed[slot] = false;
          return;
        }
        move(1 - hand[9].x, 1 - hand[9].y, slot);
        const dist = (a, b) =>
          Math.hypot(hand[a].x - hand[b].x, hand[a].y - hand[b].y);
        const pinch = dist(4, 8) < dist(0, 9) * 0.32;
        if (pinch && !pressed[slot]) {
          cast(slot, "hold");
          pressed[slot] = true;
        } else if (pressed[slot] && dist(4, 8) > dist(0, 9) * 0.56) {
          cast(slot, "open");
          pressed[slot] = false;
        }
      });
      preview(slots, pressed);
    }, 75);
  }
  stop() {
    this.token = (this.token || 0) + 1;
    clearInterval(this.timer);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.model?.close();
    this.model = null;
  }
}
