import { Pair } from "./link.js?v=flight-school";
import {
  openStage,
  Chimes,
  Wings,
  paintHands,
} from "./stage.js?v=flight-school";
const $ = (id) => document.getElementById(id),
  canvas = $("sea"),
  audio = new Chimes(),
  wings = new Wings();
const names = ["The Paper Marsh", "The Bellwater Reach", "The Lantern Spire"];
const lights = [
  [0.37, 0.56],
  [0.68, 0.68],
  [0.46, 0.39],
  [0.64, 0.53],
  [0.39, 0.65],
  [0.56, 0.43],
  [0.67, 0.65],
  [0.44, 0.51],
  [0.78, 0.52],
];
const keys = new Set(),
  aim = [
    [0.3, 0.46],
    [0.39, 0.4],
  ];
const voiceButton = document.createElement("button");
voiceButton.textContent = "Record bird call";
voiceButton.title = "Record a one-second sound on this device for your bird";
$("camera").after(voiceButton);
let voiceStream,
  voiceSession = 0;
voiceButton.onclick = async () => {
  const token = ++voiceSession;
  voiceButton.disabled = true;
  let mic;
  try {
    mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (token !== voiceSession) return;
    voiceStream = mic;
    const recording = new MediaRecorder(mic);
    const chunks = [];
    recording.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const done = new Promise((resolve, reject) => {
      recording.onstop = resolve;
      recording.onerror = reject;
    });
    recording.start();
    say("Make your bird call now!");
    setTimeout(() => {
      if (recording.state === "recording") recording.stop();
    }, 1200);
    await done;
    if (token !== voiceSession) return;
    const data = await new Blob(chunks, {
      type: recording.mimeType,
    }).arrayBuffer();
    const buffer = await audio.ctx.decodeAudioData(data);
    if (token !== voiceSession) return;
    audio.voice = buffer;
    audio.chirp();
    voiceButton.textContent = "Redo bird call";
    say("Your call is ready. Catch a light to hear it.");
  } catch {
    if (token === voiceSession)
      say("Microphone unavailable. The bird keeps its chimes.");
  } finally {
    mic?.getTracks().forEach((t) => t.stop());
    if (token === voiceSession) {
      voiceStream = null;
      voiceButton.disabled = false;
    }
  }
};
let role = "solo",
  screen = "home",
  s,
  render,
  last = performance.now(),
  clock = 0,
  sent = 0,
  hintUntil = 0,
  dwell = 0;
let trail = [],
  sample = 0,
  reel = null,
  recorder = null,
  clipUrl = "",
  room = "",
  camToken = 0,
  lastRemote = 0;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
function fresh(players) {
  return {
    b: [0.3, 0.46, 0.39, 0.4],
    players,
    n: 0,
    owner: 0,
    g: [...lights[0]],
    pulse: [9, 9],
    fx: [0.5, 0.5, 9],
    time: 0,
    seed: Math.random() * 6,
    duets: 0,
    perfect: 0,
    summons: 0,
    rite: { phase: 0, held: 0, opened: 0, power: 0, age: 0 },
    done: false,
  };
}
s = fresh(1);
function show(id) {
  screen = id;
  for (const name of ["home", "hud", "end", "lobby"])
    $(name).hidden = name !== id;
  $("status").textContent = "";
}
function say(text) {
  $("toast").textContent = text;
  hintUntil = clock + 3;
}
function ui() {
  const i = Math.min(2, Math.floor(s.n / 3));
  $("chapter").textContent = "CHAPTER 0" + (i + 1) + " / 03";
  $("place").textContent = names[i];
  $("count").textContent = s.n + " / 9 lights";
  const who =
    s.players === 1 ? "" : s.owner === 0 ? "Amber bird · " : "Jade bird · ";
  $("objective").textContent =
    who +
    (i === 0
      ? "Glide into the gold or jade halo. Stay there or pulse to catch the light."
      : i === 1
        ? "Follow the drifting lantern. Pulse as it passes your wings."
        : "Catch the dancing sparks to relight the beacon.");
  $("controls").textContent =
    role === "local"
      ? "Amber: WASD + F · Jade: arrows + Enter"
      : role === "guest"
        ? "Jade bird · Mouse / touch or arrows · Space to pulse"
        : "Mouse / touch or arrows to fly · Space or click to pulse";
  if (s.rite.phase) ritualHud();
}
const phoenix = ["Emberwing", "Tidewing", "The Dawn Phoenix"];
function ritualHud() {
  const r = s.rite,
    name = phoenix[s.summons] || phoenix[2];
  const hands = r.phase === 2 ? r.opened : r.held;
  const text =
    r.phase === 1
      ? "Pinch and hold together · " +
        Math.floor(r.power * 10) * 10 +
        "% · " +
        (hands & 1 ? "Amber ✓" : "Amber …") +
        "  " +
        (hands & 2 ? "Jade ✓" : "Jade …")
      : r.phase === 2
        ? "Spread both hands to release! · " +
          (hands & 1 ? "Amber ✓" : "Amber …") +
          "  " +
          (hands & 2 ? "Jade ✓" : "Jade …")
        : name + " takes flight!";
  if ($("objective").textContent !== text) $("objective").textContent = text;
  const help =
    role === "local"
      ? "Hold F + Enter, then release · camera: one hand on each side"
      : "Pinch then spread · or hold then release Space / touch";
  if ($("controls").textContent !== help) $("controls").textContent = help;
}
function beginRite() {
  if (s.players === 2 && [0, 4, 8].includes(s.n)) {
    s.rite = { phase: 1, held: 0, opened: 0, power: 0, age: 0 };
    say("Summon " + phoenix[s.summons] + " together");
  }
}
function gesture(i, action, remote = false) {
  const r = s.rite;
  if (screen !== "hud" || !r.phase || r.phase === 3) return;
  if (role === "guest" && !remote) {
    pair.send?.({ k: "gesture", n: s.n, action });
    return;
  }
  const bit = 1 << i;
  if (action === "hold") r.held |= bit;
  else {
    if (action === "open" && r.phase === 2 && r.held & bit) r.opened |= bit;
    r.held &= ~bit;
  }
}
function advanceRite(dt) {
  const r = s.rite;
  if (r.phase === 1) {
    r.power = clamp(r.power + dt * (r.held === 3 ? 0.85 : -0.65), 0, 1);
    if (r.power === 1) r.phase = 2;
  } else if (r.phase === 2 && r.opened === 3) {
    r.phase = 3;
    r.age = 0;
  } else if (r.phase === 3) {
    r.age += dt;
    if (r.age >= 3.6) {
      s.summons++;
      r.phase = 0;
      s.g = [0.52, 0.55];
      caught();
    }
  }
}
let soundPhase = 0;
function riteSound(state) {
  const phase = state.rite.phase;
  if (phase !== soundPhase) {
    if (phase === 2) audio.readySpell();
    if (phase === 3) audio.phoenix(state.summons);
    soundPhase = phase;
  }
  audio.charge(phase === 1 ? state.rite.power : 0);
}
function stopCam() {
  if (wings.stream) {
    gesture(role === "guest" ? 1 : 0, "lost");
    if (role === "local") gesture(1, "lost");
  }
  camToken++;
  wings.stop();
  $("cam").srcObject = null;
  $("handView").hidden = true;
  $("bones")
    .getContext("2d")
    .clearRect(0, 0, $("bones").width, $("bones").height);
  $("camera").textContent = "Use hand";
  $("camera").disabled = false;
}
function stopVoice() {
  voiceSession++;
  voiceStream?.getTracks().forEach((t) => t.stop());
  voiceStream = null;
  voiceButton.disabled = false;
}
let lessonStep = 0,
  priorLesson = "",
  lessonFromLobby = false;
function lessonHud() {
  const step = lessonStep;
  const byHand = !!wings.model;
  const hint = [
    byHand
      ? "Move your palm until the amber bird reaches the glowing ring."
      : "Move the bird into the glowing ring with your pointer, a touch, or arrow keys.",
    byHand
      ? "Touch your thumb and index finger together inside the ring."
      : "Inside the ring, click, tap, or press Space to send a pulse.",
    byHand
      ? "Pinch and hold. Your jade guide will hold with you."
      : "Hold Space or press and hold the coast. Your jade guide joins you.",
    byHand
      ? "Open your pinched fingers to release the phoenix."
      : "Release Space or lift your finger to summon the phoenix.",
    "You flew, pulsed and summoned a phoenix. Ready to take flight?",
  ][step];
  const percent = Math.floor(s.rite.power * 10) * 10;
  const text =
    s.rite.phase === 3
      ? "You summoned Emberwing with your guide!"
      : step === 2
        ? hint + " " + percent + "%"
        : hint;
  if (priorLesson === text) return;
  priorLesson = text;
  $("chapter").textContent =
    "FLIGHT SCHOOL · " + Math.min(step + 1, 4) + " / 4";
  $("place").textContent = [
    "Find the light",
    "Send a pulse",
    "Join the wings",
    "Open your hand",
    "Ready to fly",
  ][step];
  $("count").textContent = "Practice";
  $("objective").textContent = text;
  $("controls").textContent = byHand
    ? "Camera on · follow your fingertips in the preview"
    : "Try Use hand for camera controls";
  $("lessonProgress").value = step;
  $("skipLesson").textContent = lessonFromLobby
    ? "Return to room →"
    : step === 4
      ? "Fly solo →"
      : "Skip practice →";
  $("lessonDuo").hidden = step !== 4 || lessonFromLobby;
}
function markPracticed() {
  try {
    localStorage.setItem("sf-flight-school", "1");
  } catch {}
}
function practiceTick(dt) {
  if (lessonStep === 0 && near(0, 0.07)) {
    lessonStep = 1;
    audio.tone(523, 0.4);
  }
  if (lessonStep === 2 || lessonStep === 3) {
    s.rite.held |= 2;
    if (s.rite.phase === 2) {
      lessonStep = 3;
      s.rite.opened |= 2;
    }
    if (s.rite.phase === 3 && s.rite.age + dt >= 3.45) {
      lessonStep = 4;
      s.rite.phase = 0;
      markPracticed();
    } else advanceRite(dt);
  }
  lessonHud();
}
function start(which) {
  role = which;
  keys.clear();
  s = fresh(which === "solo" ? 1 : 2);
  dwell = 0;
  lastRemote = clock;
  trail = [];
  sample = 0;
  reel = null;
  for (let i = 0; i < 2; i++) {
    aim[i][0] = s.b[i * 2];
    aim[i][1] = s.b[i * 2 + 1];
  }
  if (clipUrl) {
    URL.revokeObjectURL(clipUrl);
    clipUrl = "";
  }
  audio.start();
  show("hud");
  soundPhase = 0;
  $("lesson").hidden = which !== "practice";
  if (which === "practice") {
    lessonStep = 0;
    priorLesson = "";
    s.g = [0.57, 0.55];
    s.b[2] = aim[1][0] = 0.68;
    s.b[3] = aim[1][1] = 0.53;
    $("toast").textContent = "";
    lessonHud();
    return;
  }
  beginRite();
  ui();
  if (!s.rite.phase)
    say(
      which === "guest"
        ? "You are the jade bird."
        : which === "host"
          ? "Your friend is the jade bird."
          : "Fly into the glowing halo.",
    );
}
function end() {
  if (screen === "end") return;
  stopCam();
  stopVoice();
  show("end");
  audio.finale();
  $("result").textContent =
    "Nine lights returned in " +
    Math.ceil(s.time) +
    " seconds. " +
    s.perfect +
    " perfect pulses." +
    (s.players === 2
      ? " You summoned " + s.summons + " phoenixes together."
      : " Your shadow bird brings the lighthouse back to life.");
  $("filmstatus").textContent = "";
  $("film").disabled = !(
    canvas.captureStream &&
    window.MediaRecorder &&
    trail.length > 2
  );
  if ($("film").disabled)
    $("filmstatus").textContent =
      "Flight recording is unavailable in this browser.";
}
function home() {
  audio.charge(0);
  if (recorder?.state === "recording") recorder.stop();
  reel = null;
  pair.close();
  stopCam();
  stopVoice();
  audio.voice = null;
  voiceButton.textContent = "Record bird call";
  role = "solo";
  s = fresh(1);
  keys.clear();
  show("home");
}
function target() {
  const i = Math.min(8, s.n),
    a = lights[i],
    t = s.time + s.seed;
  s.owner = s.players === 2 ? i % 2 : 0;
  s.g = [
    a[0] + (i >= 3 ? 0.054 * Math.sin(t * (i >= 6 ? 1.2 : 0.7)) : 0),
    a[1] + (i >= 3 ? 0.042 * Math.cos(t * 0.94) : 0),
  ];
}
function caught(precise = false) {
  const duet = s.players === 2 && near(1 - s.owner, 0.16);
  if (duet) s.duets++;
  if (precise) s.perfect++;
  s.fx = [...s.g, 0];
  s.n++;
  dwell = 0;
  audio.collect(s.n);
  if (duet) audio.tone(987.77, 1.3, 0.2, 0.27);
  if (s.n === 9) {
    s.done = true;
    pair.send?.({ k: "state", s });
    end();
    return;
  }
  target();
  beginRite();
  ui();
  if (!s.rite.phase)
    say(
      s.n % 3 === 0
        ? "A new reach opens. Follow the light."
        : duet
          ? "Harmony! Both wings shared the light."
          : precise
            ? "Perfect pulse!"
            : "Lantern lit!",
    );
}
function near(i, limit) {
  return (
    Math.hypot((s.b[i * 2] - s.g[0]) * 1.55, s.b[i * 2 + 1] - s.g[1]) < limit
  );
}
function pulse(i) {
  if (screen !== "hud" || s.rite.phase || s.pulse[i] < 0.36) return;
  s.pulse[i] = 0;
  audio.cast();
  if (role === "practice") {
    if (lessonStep === 1 && near(0, 0.12)) {
      lessonStep = 2;
      s.rite = { phase: 1, held: 2, opened: 0, power: 0, age: 0 };
      audio.collect(1);
      lessonHud();
    }
    return;
  }
  if (role === "guest") {
    pair.send?.({ k: "pulse" });
    return;
  }
  if (i === s.owner && near(i, 0.118)) caught(near(i, 0.045));
}
function point(x, y) {
  const i = role === "guest" ? 1 : 0;
  aim[i] = [clamp(x, 0.045, 0.955), clamp(y, 0.13, 0.88)];
}
function steering(dt) {
  function steer(i, left, right, up, down) {
    const x = Number(keys.has(right)) - Number(keys.has(left)),
      y = Number(keys.has(up)) - Number(keys.has(down));
    if (x || y)
      aim[i] = [
        clamp(aim[i][0] + x * dt * 0.45, 0.045, 0.955),
        clamp(aim[i][1] + y * dt * 0.64, 0.13, 0.88),
      ];
  }
  const mine = role === "guest" ? 1 : 0;
  steer(mine, "KeyA", "KeyD", "KeyW", "KeyS");
  steer(
    role === "local" ? 1 : mine,
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
  );
  for (let i = 0; i < s.players; i++) {
    if (role === "guest" && i === 0) continue;
    for (let a = 0; a < 2; a++)
      s.b[i * 2 + a] += (aim[i][a] - s.b[i * 2 + a]) * (1 - Math.exp(-dt * 7));
  }
}
function valid(state) {
  return (
    state &&
    Array.isArray(state.b) &&
    state.b.length === 4 &&
    state.b.every(Number.isFinite) &&
    [state.g, state.pulse, state.fx].every(
      (a) => Array.isArray(a) && a.every(Number.isFinite),
    ) &&
    state.g.length === 2 &&
    state.fx.length === 3 &&
    state.pulse.length === 2 &&
    Number.isInteger(state.n) &&
    state.n >= 0 &&
    state.n <= 9 &&
    Number.isFinite(state.time) &&
    state.players === 2 &&
    state.rite &&
    [0, 1, 2, 3].includes(state.rite.phase) &&
    Number.isFinite(state.rite.power) &&
    Number.isFinite(state.rite.age) &&
    (state.owner === 0 || state.owner === 1)
  );
}
const pair = new Pair(
  (host) => {
    if (screen === "lobby") start(host ? "host" : "guest");
  },
  (m) => {
    if (!m || screen !== "hud") return;
    lastRemote = clock;
    if (role === "host") {
      if (m.k === "aim" && Number.isFinite(m.x) && Number.isFinite(m.y))
        aim[1] = [clamp(m.x, 0.045, 0.955), clamp(m.y, 0.13, 0.88)];
      if (m.k === "pulse") pulse(1);
      if (
        m.k === "gesture" &&
        m.n === s.n &&
        ["hold", "open", "lost"].includes(m.action)
      )
        gesture(1, m.action, true);
    }
    if (role === "guest" && m.k === "state" && valid(m.s)) {
      const prev = s.n,
        oldPulse = s.pulse[0];
      s = m.s;
      if (prev !== s.n) {
        audio.collect(s.n);
        ui();
      } else if (s.pulse[0] < oldPulse - 0.25) audio.cast();
      if (s.done) end();
    }
  },
  () => {
    if (screen === "hud") {
      home();
      $("status").textContent =
        "Your partner left the flight. Open a new room to fly together again.";
    } else if (screen === "lobby")
      $("roomstatus").textContent =
        "Connection closed. Create or join a new room.";
  },
  (msg, id, state) => {
    $("roomstatus").textContent = msg;
    $("practiceDuo").disabled = !!id || state === "busy";
    $("retry").hidden = state !== "failed";
    $("join").disabled = $("host").disabled = state === "busy";
    if (state === "failed") $("copy").hidden = true;
    if (id) {
      room = id;
      $("copy").hidden = false;
    }
  },
);
function frame(now) {
  const dt = Math.min(0.085, (now - last) / 1000);
  last = now;
  clock += dt;
  if (screen === "hud") {
    steering(dt);
    s.pulse = s.pulse.map((v) => Math.min(9, v + dt));
    s.fx[2] += dt;
    if (role === "practice") {
      s.time += dt;
      practiceTick(dt);
    } else if (role !== "guest") {
      s.time += dt;
      target();
      dwell = near(s.owner, 0.068) ? dwell + dt : 0;
      if (s.rite.phase) {
        dwell = 0;
        advanceRite(dt);
      } else if (dwell > 0.55) caught();
    }
    riteSound(s);
    if (s.rite.phase && role !== "practice") ritualHud();
    if (screen === "hud" && clock - sample > 0.09) {
      sample = clock;
      trail.push({ s: structuredClone(s), t: clock });
      if (trail.length > 105) trail.shift();
    }
    if (clock - sent > 0.06 && screen === "hud") {
      sent = clock;
      if (role === "host") pair.send?.({ k: "state", s });
      if (role === "guest")
        pair.send?.({ k: "aim", x: aim[1][0], y: aim[1][1] });
    }
    if (clock > hintUntil) $("toast").textContent = "";
    if ((role === "host" || role === "guest") && clock - lastRemote > 12) {
      home();
      $("status").textContent =
        "Your partner stopped responding. Reopen the room to reconnect.";
    }
  }
  if (screen === "home" || screen === "lobby") {
    s.b[0] = 0.59 + 0.055 * Math.sin(clock * 0.39);
    s.b[1] = 0.55 + 0.036 * Math.sin(clock * 0.58);
    s.fx[2] = 9;
  }
  if (screen === "end" && !reel) {
    s.b[0] = 0.65 + 0.066 * Math.sin(clock * 0.61);
    s.b[1] = 0.56 + 0.052 * Math.sin(clock * 0.74);
    s.b[2] = s.b[0] + 0.09;
    s.b[3] = s.b[1] + 0.045;
    s.fx[2] += dt;
  }
  if (reel) {
    const pos = performance.now() / 1000 - reel.start,
      at = trail[0].t + pos;
    while (reel.i + 1 < trail.length && trail[reel.i + 1].t <= at) reel.i++;
    const f = trail[reel.i];
    if (pos <= reel.duration) {
      riteSound(f.s);
      if (f.s.n !== reel.n) {
        audio.collect(f.s.n);
        reel.n = f.s.n;
      }
      render(f.s, 1, f.t);
    } else {
      if (!reel.ending) {
        audio.finale();
        reel.ending = true;
      }
      render(s, 2, clock);
    }
    if (pos >= reel.duration + 1.2 && recorder?.state === "recording")
      recorder.stop();
  } else render(s, screen === "hud" ? 1 : screen === "end" ? 2 : 0, clock);
  requestAnimationFrame(frame);
}
canvas.addEventListener("pointermove", (e) => {
  if (screen === "hud")
    point(e.clientX / innerWidth, 1 - e.clientY / innerHeight);
});
canvas.addEventListener("pointerdown", (e) => {
  if (screen === "hud") {
    point(e.clientX / innerWidth, 1 - e.clientY / innerHeight);
    if (s.rite.phase) {
      canvas.setPointerCapture(e.pointerId);
      gesture(role === "guest" ? 1 : 0, "hold");
      return;
    }
    pulse(role === "guest" ? 1 : 0);
  }
});
canvas.addEventListener("pointerup", () =>
  gesture(role === "guest" ? 1 : 0, "open"),
);
canvas.addEventListener("pointercancel", () =>
  gesture(role === "guest" ? 1 : 0, "lost"),
);
window.addEventListener("keydown", (e) => {
  if (screen !== "hud" || e.target.tagName === "INPUT") return;
  if (
    ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
      e.code,
    )
  )
    e.preventDefault();
  keys.add(e.code);
  if (!e.repeat) {
    if (s.rite.phase) {
      if (["KeyF", "Space"].includes(e.code))
        gesture(role === "guest" ? 1 : 0, "hold");
      if (e.code === "Enter" && role === "local") {
        e.preventDefault();
        gesture(1, "hold");
      }
      return;
    }
    if (["Space", "KeyF"].includes(e.code)) pulse(role === "guest" ? 1 : 0);
    if (e.code === "Enter" && role === "local") pulse(1);
  }
});
window.addEventListener("keyup", (e) => {
  if (!keys.delete(e.code)) return;
  if (["KeyF", "Space"].includes(e.code))
    gesture(role === "guest" ? 1 : 0, "open");
  if (e.code === "Enter" && role === "local") gesture(1, "open");
});
window.addEventListener("blur", () => {
  keys.clear();
  gesture(role === "guest" ? 1 : 0, "lost");
  if (role === "local") gesture(1, "lost");
});
$("learn").onclick = () => {
  lessonFromLobby = false;
  start("practice");
};
$("practiceDuo").onclick = () => {
  pair.close();
  lessonFromLobby = true;
  start("practice");
};
$("solo").onclick = () => {
  lessonFromLobby = false;
  let seen = false;
  try {
    seen = localStorage.getItem("sf-flight-school") === "1";
  } catch {}
  start(seen ? "solo" : "practice");
};
$("skipLesson").onclick = () => {
  markPracticed();
  if (lessonFromLobby) {
    home();
    lobby();
  } else start("solo");
};
$("lessonDuo").onclick = () => {
  home();
  lobby();
};
$("local").onclick = () => {
  pair.close();
  start("local");
};
function lobby() {
  show("lobby");
  audio.start();
  $("roomstatus").textContent = "";
  $("copy").hidden = true;
  $("practiceDuo").disabled = false;
  $("retry").hidden = true;
  $("join").disabled = $("host").disabled = false;
  $("manual").open = false;
}
$("duo").onclick = lobby;
$("back").onclick = home;
$("leave").onclick = home;
$("again").onclick = home;
$("sound").onclick = () => {
  audio.start();
  $("sound").textContent = audio.toggle() ? "Sound on" : "Sound off";
};
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {}
};
$("host").onclick = () => {
  $("copy").hidden = true;
  $("roomstatus").textContent = "Opening a free room…";
  pair.room();
};
$("retry").onclick = () => {
  if (pair.host) $("host").click();
  else $("joinform").requestSubmit();
};
$("joinform").onsubmit = (e) => {
  e.preventDefault();
  const code = $("code").value.trim().toUpperCase();
  if (!/^[A-Z2-9]{6}$/.test(code)) {
    $("roomstatus").textContent = "Enter the six-character room code.";
    return;
  }
  $("copy").hidden = true;
  $("roomstatus").textContent = "Looking for your partner…";
  pair.room(code);
};
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
$("copy").onclick = async () => {
  const url = new URL(location.href);
  url.searchParams.set("room", room);
  $("roomstatus").textContent = (await copy(url.href))
    ? "Invite copied. Keep this page open."
    : url.href;
};
for (const name of ["offer", "answer", "accept"])
  $(name).onclick = async () => {
    try {
      $("retry").hidden = $("copy").hidden = true;
      $("join").disabled = $("host").disabled = false;
      $("roomstatus").textContent = "Preparing direct connection…";
      const result = await pair.direct(name, $("signal").value);
      if (result) $("signal").value = result;
      if (screen === "lobby")
        $("roomstatus").textContent =
          name === "offer"
            ? "Send this invitation code to your friend."
            : name === "answer"
              ? "Send this reply back to the host."
              : "Reply accepted. Connecting…";
    } catch (e) {
      $("roomstatus").textContent = e.message;
    }
  };
$("copySignal").onclick = async () => {
  if (!(await copy($("signal").value))) $("signal").select();
};
$("camera").onclick = async () => {
  if (wings.stream) {
    stopCam();
    say("Hand control off.");
    return;
  }
  const token = ++camToken;
  $("camera").disabled = true;
  say("Allow camera access. Loading hand tracking…");
  try {
    await wings.enable(
      $("cam"),
      (x, y, slot) => {
        if (role === "local" && slot === 1) aim[1] = [x, y];
        else point(x, y);
      },
      (slot, action) => {
        const i = role === "guest" ? 1 : slot;
        if (s.rite.phase) gesture(i, action);
        else if (action === "hold") pulse(i);
      },
      role === "local",
      (slots, pressed) => {
        if (token !== camToken) return;
        paintHands($("bones"), $("cam"), slots, pressed, role === "guest");
        const labels = slots.flatMap((hand, i) =>
          hand
            ? [
                (role === "local" ? (i ? "Jade · " : "Amber · ") : "") +
                  (pressed[i] ? "Pinching" : "Hand tracked"),
              ]
            : [],
        );
        const hint = labels.join(" / ") || "Show your palm to the camera";
        if ($("handStatus").textContent !== hint)
          $("handStatus").textContent = hint;
      },
      () => {
        if (token === camToken) {
          $("handView").hidden = false;
          $("handStatus").textContent = "Camera on · loading hand tracking…";
        }
      },
    );
    if (token === camToken) {
      $("camera").textContent = "Hand on · stop";
      $("handView").hidden = false;
      say("Move your palm to fly. Pinch thumb and index to pulse.");
    }
  } catch {
    if (token === camToken) {
      stopCam();
      say("Camera unavailable. Mouse, touch and keyboard are ready.");
    }
  } finally {
    if (token === camToken) $("camera").disabled = false;
  }
};
$("film").onclick = () => {
  if (clipUrl) {
    saveClip();
    return;
  }
  let stream;
  try {
    stream = canvas.captureStream(30);
    const out = audio.out?.stream.getAudioTracks()[0];
    if (out) stream.addTrack(out.clone());
    const mime = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/mp4",
    ].find((m) => MediaRecorder.isTypeSupported(m));
    recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const duration = trail.at(-1).t - trail[0].t;
    reel = {
      start: performance.now() / 1000,
      i: 0,
      duration,
      n: trail[0].s.n,
      ending: false,
    };
    $("film").disabled = true;
    $("again").disabled = true;
    $("filmstatus").textContent = "Rendering your flight film…";
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      reel = null;
      clipUrl = URL.createObjectURL(
        new Blob(chunks, { type: recorder.mimeType }),
      );
      $("film").disabled = $("again").disabled = false;
      $("filmstatus").textContent =
        "Film ready. Save another copy at any time.";
      saveClip();
    };
    recorder.start(250);
  } catch {
    stream?.getTracks().forEach((t) => t.stop());
    reel = null;
    $("film").disabled = $("again").disabled = false;
    $("filmstatus").textContent = "This device could not record the film.";
  }
};
function saveClip() {
  const a = document.createElement("a");
  a.href = clipUrl;
  a.download =
    "Shadow-Foundry." + (recorder.mimeType.includes("mp4") ? "mp4" : "webm");
  a.click();
}
try {
  render = await openStage(canvas, () => {
    home();
    $("learn").disabled = $("solo").disabled = $("duo").disabled = true;
    $("status").textContent =
      "Graphics device disconnected. Reload to play again.";
  });
  $("learn").disabled = $("solo").disabled = $("duo").disabled = false;
  $("status").textContent = "";
  requestAnimationFrame(frame);
  const code = new URL(location.href).searchParams.get("room");
  if (code) {
    show("lobby");
    $("code").value = code.slice(0, 6);
    $("roomstatus").textContent =
      "Your friend invited you. Select Join room to fly.";
  }
} catch (e) {
  $("status").textContent = e.message;
}
