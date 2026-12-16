export async function openStage(canvas, onLost) {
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
  const response = await fetch("coast.wgsl");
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
    size: 96,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer } }],
  });
  const values = new Float32Array(24);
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
  finale() {
    [261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach((f, i) =>
      this.tone(f, 1.6, 0.18 * i, 0.38),
    );
  }
}
export class Wings {
  async enable(video, move, cast) {
    this.stop();
    const token = this.token;
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 320, height: 240, facingMode: "user" },
      audio: false,
    });
    if (token !== this.token) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    this.stream = stream;
    video.srcObject = stream;
    await video.play();
    const { FilesetResolver, HandLandmarker } = await import(
      "./lib/vision.mjs"
    );
    const files = await FilesetResolver.forVisionTasks("./lib");
    const model = await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: "./lib/hand.task" },
      runningMode: "VIDEO",
      numHands: 1,
    });
    if (token !== this.token) {
      model.close();
      return;
    }
    this.model = model;
    let pressed = false;
    this.timer = setInterval(() => {
      if (video.readyState < 2) return;
      const hand = model.detectForVideo(video, performance.now()).landmarks[0];
      if (!hand) {
        pressed = false;
        return;
      }
      move(1 - hand[9].x, 1 - hand[9].y);
      const dist = (a, b) =>
        Math.hypot(hand[a].x - hand[b].x, hand[a].y - hand[b].y);
      const pinch = dist(4, 8) < dist(0, 9) * 0.32;
      if (pinch && !pressed) cast();
      pressed = pinch;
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
