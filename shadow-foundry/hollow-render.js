import { grassMesh } from "./meadow.mjs?v=bloom";
export async function renderer(canvas, lost) {
  const T = globalThis.THREE,
    adapter = await navigator.gpu?.requestAdapter();
  if (!adapter)
    throw Error(
      "WebGPU unavailable. Try Edge or Chrome with graphics acceleration.",
    );
  const device = await adapter.requestDevice();
  device.lost.then(lost);
  const context = canvas.getContext("webgpu"),
    format = navigator.gpu.getPreferredCanvasFormat();
  const res = await fetch("hollow.wgsl?v=bloom");
  if (!res.ok) throw Error("Could not load the sky.");
  const module = device.createShaderModule({ code: await res.text() });
  const errors = (await module.getCompilationInfo()).messages.filter(
    (m) => m.type === "error",
  );
  if (errors.length) throw Error(errors[0].message);
  const uniform = device.createBuffer({
    size: 96,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const cap = 25000,
    data = new Float32Array(cap * 20),
    instances = device.createBuffer({
      size: data.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });
  const depths = {
    format: "depth24plus",
    depthWriteEnabled: true,
    depthCompare: "less",
  };
  const pipeline = await device.createRenderPipelineAsync({
    layout: "auto",
    vertex: {
      module,
      entryPoint: "vert",
      buffers: [
        {
          arrayStride: 24,
          attributes: [
            { shaderLocation: 0, offset: 0, format: "float32x3" },
            { shaderLocation: 1, offset: 12, format: "float32x3" },
          ],
        },
      ],
    },
    fragment: { module, entryPoint: "frag", targets: [{ format }] },
    primitive: { topology: "triangle-list" },
    depthStencil: depths,
  });
  const sky = await device.createRenderPipelineAsync({
    layout: "auto",
    vertex: { module, entryPoint: "skyV" },
    fragment: { module, entryPoint: "skyF", targets: [{ format }] },
    depthStencil: {
      ...depths,
      depthWriteEnabled: false,
      depthCompare: "always",
    },
  });
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: uniform } },
      { binding: 1, resource: { buffer: instances } },
    ],
  });
  const skyGroup = device.createBindGroup({
    layout: sky.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: uniform } }],
  });
  const roof = new T.Shape();
  roof.moveTo(-0.5, -0.5);
  roof.lineTo(0, 0.5);
  roof.lineTo(0.5, -0.5);
  roof.closePath();
  const geometries = [
    new T.BoxGeometry(),
    new T.ConeGeometry(0.65, 1, 4),
    new T.OctahedronGeometry(0.65),
    new T.CylinderGeometry(0.5, 0.5, 1, 10),
    new T.TorusGeometry(0.5, 0.035, 4, 40),
    grassMesh(T),
    new T.SphereGeometry(0.5, 16, 10),
    new T.ConeGeometry(0.5, 1, 8),
    new T.ExtrudeGeometry(roof, { depth: 1, bevelEnabled: false }).translate(
      0,
      0,
      -0.5,
    ),
    new T.LatheGeometry(
      [
        [0.5, -0.5],
        [0.36, -0.2],
        [0.23, 0.12],
        [0.14, 0.35],
        [0.083, 0.46],
        [0.045, 0.49],
        [0, 0.5],
      ].map(([x, y]) => new T.Vector2(x, y)),
      20,
    ),
    new T.LatheGeometry(
      [
        [0.205, 0.2],
        [0.15, 0.35],
        [0.091, 0.46],
        [0.053, 0.495],
        [0, 0.51],
      ].map(([x, y]) => new T.Vector2(x, y)),
      20,
    ),
  ];
  const buffers = geometries.map((g) => {
    const geo = g.index ? g.toNonIndexed() : g,
      verts = geo.attributes.position,
      norm = geo.attributes.normal,
      arr = new Float32Array(verts.count * 6);
    for (let i = 0; i < verts.count; i++)
      arr.set(
        [
          verts.getX(i),
          verts.getY(i),
          verts.getZ(i),
          norm.getX(i),
          norm.getY(i),
          norm.getZ(i),
        ],
        i * 6,
      );
    const buf = device.createBuffer({
      size: arr.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(buf, 0, arr);
    return { buf, count: verts.count };
  });
  const camera = new T.PerspectiveCamera(56, 1, 0.15, 740),
    matrix = new T.Matrix4(),
    proj = new T.Matrix4(),
    clip = new T.Matrix4().set(
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0.5,
      0.5,
      0,
      0,
      0,
      1,
    );
  const pos = new T.Vector3(),
    scale = new T.Vector3(),
    quat = new T.Quaternion(),
    rot = new T.Euler(),
    ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), -0.4);
  const palette = new Map(),
    bins = Array.from({ length: geometries.length }, () => []);
  const post = await device.createRenderPipelineAsync({
    layout: "auto",
    vertex: { module, entryPoint: "skyV" },
    fragment: { module, entryPoint: "bloomF", targets: [{ format }] },
  });
  const sampler = device.createSampler({
    minFilter: "linear",
    magFilter: "linear",
  });
  let scene, postGroup;
  let depth,
    w = 0,
    h = 0;
  function put(
    mesh,
    x,
    y,
    z,
    sx,
    sy,
    sz,
    color,
    glow = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    bins[mesh].push(x, y, z, sx, sy, sz, color, glow, rx, ry, rz);
  }
  function pick(u, v) {
    ray.setFromCamera({ x: u * 2 - 1, y: 1 - v * 2 }, camera);
    const p = new T.Vector3();
    if (!ray.ray.intersectPlane(plane, p)) return null;
    return { x: p.x, z: p.z };
  }
  function render(f, t, draw) {
    const ratio = Math.min(
        devicePixelRatio || 1,
        1.4,
        1500 / innerWidth,
        950 / innerHeight,
      ),
      nw = Math.max(2, Math.round(innerWidth * ratio)),
      nh = Math.max(2, Math.round(innerHeight * ratio));
    if (nw !== w || nh !== h) {
      w = canvas.width = nw;
      h = canvas.height = nh;
      context.configure({ device, format, alphaMode: "opaque" });
      depth?.destroy();
      scene?.destroy();
      scene = device.createTexture({
        size: [w, h],
        format,
        usage:
          GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      });
      postGroup = device.createBindGroup({
        layout: post.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uniform } },
          { binding: 2, resource: scene.createView() },
          { binding: 3, resource: sampler },
        ],
      });
      depth = device.createTexture({
        size: [w, h],
        format: "depth24plus",
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });
    }
    const dist = f.zoom,
      shake = f.shake || 0;
    camera.fov = 56 + (f.boost || 0) * 9;
    camera.aspect = w / h;
    camera.position.set(
      f.x + Math.sin(f.yaw) * dist + shake * Math.sin(t * 71),
      (f.y || 0) + dist * 0.42 + 3 + shake * Math.sin(t * 61),
      f.z + Math.cos(f.yaw) * dist,
    );
    camera.lookAt(f.x, (f.y || 0) + 4.6 + (f.lift || 0), f.z);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    proj
      .multiplyMatrices(clip, camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse);
    device.queue.writeBuffer(
      uniform,
      0,
      new Float32Array([
        ...proj.elements,
        ...camera.position.toArray(),
        t,
        w / h,
        f.yaw,
        f.meadow ? 1 : 0,
        0,
      ]),
    );
    bins.forEach((b) => (b.length = 0));
    draw(put);
    let count = 0;
    const ranges = [];
    for (const b of bins) {
      const start = count;
      for (let j = 0; j < b.length && count < cap; j += 11) {
        let col = palette.get(b[j + 6]);
        if (!col) {
          const n = b[j + 6];
          col = [
            ((n >> 16) & 255) / 255,
            ((n >> 8) & 255) / 255,
            (n & 255) / 255,
          ];
          palette.set(n, col);
        }
        const i = count++ * 20;
        pos.set(b[j], b[j + 1], b[j + 2]);
        scale.set(b[j + 3], b[j + 4], b[j + 5]);
        quat.setFromEuler(rot.set(b[j + 8], b[j + 9], b[j + 10]));
        matrix.compose(pos, quat, scale);
        matrix.toArray(data, i);
        data.set(col, i + 16);
        data[i + 19] = b[j + 7];
      }
      ranges.push([start, count - start]);
    }
    if (count)
      device.queue.writeBuffer(instances, 0, data.buffer, 0, count * 80);
    const enc = device.createCommandEncoder(),
      pass = enc.beginRenderPass({
        colorAttachments: [
          {
            view: scene.createView(),
            clearValue: { r: 0, g: 0, b: 0, a: 1 },
            loadOp: "clear",
            storeOp: "store",
          },
        ],
        depthStencilAttachment: {
          view: depth.createView(),
          depthClearValue: 1,
          depthLoadOp: "clear",
          depthStoreOp: "store",
        },
      });
    pass.setPipeline(sky);
    pass.setBindGroup(0, skyGroup);
    pass.draw(3);
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, group);
    buffers.forEach(({ buf, count }, i) => {
      if (ranges[i][1]) {
        pass.setVertexBuffer(0, buf);
        pass.draw(count, ranges[i][1], 0, ranges[i][0]);
      }
    });
    pass.end();
    const fx = enc.beginRenderPass({
      colorAttachments: [
        {
          view: context.getCurrentTexture().createView(),
          loadOp: "clear",
          storeOp: "store",
        },
      ],
    });
    fx.setPipeline(post);
    fx.setBindGroup(0, postGroup);
    fx.draw(3);
    fx.end();
    device.queue.submit([enc.finish()]);
  }
  function sight(u, v, objects) {
    ray.setFromCamera({ x: u * 2 - 1, y: 1 - v * 2 }, camera);
    const hit = new T.Vector3(),
      box = new T.Box3();
    let nearest = Infinity,
      chosen = null;
    for (const o of objects) {
      box.min.set(o.x - o.w / 2, o.y || 0, o.z - o.d / 2);
      box.max.set(o.x + o.w / 2, (o.y || 0) + o.h, o.z + o.d / 2);
      if (ray.ray.intersectBox(box, hit)) {
        const n = hit.distanceToSquared(camera.position);
        if (n < nearest) {
          nearest = n;
          chosen = o;
        }
      }
    }
    return chosen;
  }
  function project(point) {
    const v = new T.Vector3(point.x, point.y, point.z).project(camera);
    return { u: (v.x + 1) / 2, v: (1 - v.y) / 2, behind: v.z > 1 || v.z < -1 };
  }
  return { render, pick, sight, project };
}
