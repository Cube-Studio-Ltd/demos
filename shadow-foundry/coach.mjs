import { paths } from "./weave.mjs";
const lessons = [
  [
    ["ok", "Aim", "Trace a circle with thumb and index. Move it over a roof."],
    ["fist", "Lock", "Close your fist to lock the target."],
    [
      "pull",
      "Pull back",
      "Pull your fist toward your shoulder. Watch the fireball grow.",
    ],
    ["open", "Open", "Spread all five fingers to drop the meteor."],
  ],
  [
    ["pair", "Together", "Hold two fingers together in front of your face."],
    ["up", "Lift", "Lift both fingers straight up to gather lightning."],
    ["down", "Strike", "Chop downward in one quick stroke."],
  ],
  [
    ["pair", "Together", "Hold two fingers together, pointing up."],
    ["side", "Sweep", "Sweep sideways to pick up rocks."],
    ["turn", "Twist", "Roll your wrist to spin the debris."],
    ["fist", "Crush", "Close your fist to slam the rocks down."],
  ],
  [
    ["v", "V sign", "Spread your index and middle finger into a V."],
    ["tilt", "Tilt", "Turn your wrist to set the blade angle."],
    ["slash", "Slash", "Slash sideways quickly to cut through buildings."],
  ],
  [
    ["both", "Palms", "Show both palms, shoulder width apart."],
    ["join", "Join", "Bring your palms together at chest height."],
    ["apart", "Spread", "Pull them apart to grow the sphere."],
    ["raise", "Lift", "Raise both hands, keeping them in frame."],
    ["high", "Join high", "Press palms together above eye level."],
  ],
];
const results = [
  "Drop a burning meteor",
  "Call a chain of lightning",
  "Lift and smash the ground",
  "Cut a path through buildings",
  "Pull everything into a black sun",
];
const motions = {
  pull: "↖",
  up: "↑",
  down: "↓",
  side: "→",
  turn: "↻",
  tilt: "↷",
  slash: "→",
  raise: "↑",
  apart: "↔",
  join: "→←",
  high: "→←",
};
function hand(type) {
  const fist = ["fist", "pull"].includes(type),
    pair = [
      "pair",
      "up",
      "down",
      "side",
      "turn",
      "v",
      "tilt",
      "slash",
    ].includes(type);
  const v = ["v", "tilt", "slash"].includes(type);
  const fingers = [0, 1, 2, 3]
    .map((i) => {
      const x = 18 + i * 8,
        fold = fist || (pair && i > 1);
      const dx = v && i < 2 ? (i === 0 ? -7 : 5) : pair ? 0 : [-4, 0, 3, 6][i];
      return (
        '<path d="M' +
        x +
        " 35 l" +
        (fold ? 0 : dx) +
        " -" +
        (fold ? 6 : [21, 25, 22, 16][i]) +
        '" stroke-width="7" stroke-linecap="round"/>'
      );
    })
    .join("");
  if (type === "ok")
    return '<path fill="currentColor" fill-rule="evenodd" d="M22 57L12 47Q3 38 10 28Q14 23 21 24L18 10Q18 4 24 7L29 22L30 5Q34 0 37 6L37 23L43 10Q49 7 49 14L45 32Q48 44 40 57ZM23 30A7 7 0 1 0 23 44A7 7 0 1 0 23 30"/>';
  return (
    '<g stroke="currentColor">' +
    fingers +
    '<path fill="currentColor" d="M14 34 Q28 30 46 34 L45 47 L39 57 H22 L12 44 Q5 37 7 33 Q10 31 17 39Z"/><path d="M14 37Q20 41 20 46" stroke="#513846" fill="none" stroke-width="1.8"/>' +
    (fist
      ? '<path stroke="#513846" stroke-width="2" d="M16 35H44 M22 28V35 M30 27V35 M38 27V35"/>'
      : "") +
    "</g>"
  );
}
function icon(type) {
  const twin = ["both", "join", "apart", "raise", "high"].includes(type),
    offset = ["join", "high"].includes(type) ? 14 : 0;
  const body = twin
    ? '<g transform="translate(' +
      offset +
      ' 10) scale(.58)">' +
      hand("open") +
      '</g><g transform="translate(' +
      (72 - offset) +
      ' 10) scale(-.58 .58)">' +
      hand("open") +
      "</g>"
    : '<g transform="translate(1 3) scale(.93) rotate(' +
      ({ tilt: 32, down: 168, slash: 70, turn: -37 }[type] || 0) +
      ' 28 32)">' +
      hand(type) +
      "</g>";
  return (
    '<svg viewBox="0 0 74 66" aria-hidden="true">' +
    body +
    (motions[type]
      ? '<text x="' +
        (twin ? 36 : 60) +
        '" y="' +
        (twin ? 16 : 30) +
        '" fill="#ffbf70" text-anchor="middle" font-size="22" font-weight="bold">' +
        motions[type] +
        "</text>"
      : "") +
    "</svg>"
  );
}
function steps(i, keys) {
  return keys
    ? [
        ["N", "Magic", "Press N to open Magic."],
        [
          String(i + 1),
          "Select",
          "Press " + (i + 1) + " or choose " + paths[i].name + ".",
        ],
        ["◎", "Aim", "Move the cursor over a house, then hold Space."],
        ["Space", "Hold", "Hold to build power. Release Space to cast."],
      ]
    : lessons[i];
}
function tiles(i, keys = false) {
  return steps(i, keys)
    .map(
      ([type, title]) =>
        '<span class="pose">' +
        (keys ? "<kbd>" + type + "</kbd>" : icon(type)) +
        "<span>" +
        title +
        "</span></span>",
    )
    .join("<em>›</em>");
}
export function comboCard(path) {
  return (
    "<b>" +
    path.name +
    '</b><div class="combo">' +
    tiles(path.index) +
    "</div><small>" +
    results[path.index] +
    "</small>"
  );
}
export function progress(index, phase, motion, keys, keyAt) {
  if (keys)
    return phase === "keys"
      ? keyAt === null
        ? 2
        : 3
      : phase === "menu"
        ? 1
        : 0;
  switch (index) {
    case 0:
      return { aim: 1, lock: 2, pull: 3 }[phase] || 0;
    case 1:
      return { fork: 1, storm: 2 }[phase] || 0;
    case 2:
      return phase === "rock"
        ? Math.abs(motion.roll) > 0.22
          ? 3
          : 2
        : phase === "fork"
          ? 1
          : 0;
    case 3:
      return phase === "blade" ? (Math.abs(motion.roll) > 0.17 ? 2 : 1) : 0;
    case 4:
      return phase === "rise"
        ? motion.lift > 0.55
          ? 4
          : 3
        : phase === "spread"
          ? 2
          : phase === "join"
            ? 1
            : 0;
  }
}
export function createCoach($, seal, cancel, hasCamera) {
  let index = 0,
    keys = false,
    done = false,
    demo = 0,
    playing = false,
    shown = "",
    furthest = 0,
    began = 0,
    manual = false;
  const panel = $("coach");
  function render() {
    $("spellTitle").textContent = index + 1 + " / 5  ·  " + paths[index].name;
    $("effect").textContent = results[index];
    $("device").textContent = keys ? "Use hands" : "Use keys";
    $("chain").className = "combo";
    $("chain").innerHTML = tiles(index, keys);
    shown = "";
    furthest = 0;
    update();
  }
  function stop() {
    clearInterval(demo);
    playing = false;
    $("demoMove").textContent = "Show me ▷";
  }
  function select(i) {
    stop();
    cancel();
    index = (i + 5) % 5;
    done = false;
    render();
  }
  function close() {
    stop();
    panel.hidden = true;
  }
  function open(i = 0) {
    manual = false;
    keys = !hasCamera();
    panel.hidden = false;
    select(i);
  }
  function paint(n, tip) {
    const sig = n + tip;
    if (shown === sig) return;
    shown = sig;
    panel
      .querySelectorAll(".pose")
      .forEach(
        (el, j) =>
          (el.className =
            "pose " + (j < n ? "passed" : j === n ? "current" : "")),
      );
    $("tip").textContent = tip;
    $("advance").hidden = !done;
    $("advance").textContent = index === 4 ? "Finish ✓" : "Next spell →";
  }
  function update() {
    if (panel.hidden) return;
    if (!manual && !playing && !seal.mode && !done && keys === hasCamera()) {
      keys = !keys;
      render();
      return;
    }
    if (playing && (seal.mode || $("book").open)) stop();
    if (playing) return;
    const list = steps(index, keys);
    if (done)
      return paint(list.length, "✓ Spell landed. Try again or move on.");
    if (
      seal.path &&
      seal.path.index !== index &&
      !(index === 2 && seal.phase === "fork")
    ) {
      paint(
        0,
        "Detected " + seal.path.name + ". Finish it or restart this move.",
      );
      return;
    }
    if (seal.mode) manual = true;
    if (seal.mode && keys !== (seal.mode === "keys")) {
      keys = seal.mode === "keys";
      render();
      return;
    }
    const phase = seal.mode && !seal.path ? "menu" : seal.phase;
    if (!phase) furthest = 0;
    const n = progress(index, phase, seal.m, keys, seal.keyAt);
    furthest = Math.max(furthest, n);
    paint(furthest, list[furthest][2]);
  }
  function success(id) {
    if (panel.hidden || paths[index].id !== id) return;
    stop();
    done = true;
    update();
  }
  $("hideCoach").onclick = close;
  $("device").onclick = () => {
    manual = true;
    keys = !keys;
    select(index);
  };
  $("again").onclick = () => select(index);
  $("prevSpell").onclick = () => select(index - 1);
  $("advance").onclick = () => (index === 4 ? close() : select(index + 1));
  $("nextSpell").onclick = () => select(index + 1);
  $("demoMove").onclick = () => {
    if (playing) {
      stop();
      update();
      return;
    }
    cancel();
    done = false;
    furthest = 0;
    playing = true;
    began = performance.now();
    let n = 0;
    const list = steps(index, keys);
    $("demoMove").textContent = "Stop";
    function tick() {
      if (n > list.length) {
        stop();
        update();
        return;
      }
      paint(n, "Demo · " + (list[n]?.[2] || results[index]));
      n++;
    }
    tick();
    demo = setInterval(tick, 1450);
  };
  function example() {
    if (!playing) return null;
    const path = paths[index],
      n = steps(index, keys).length,
      step = (performance.now() - began) / 1450;
    const power = Math.min(1, step / n);
    const lift = Math.min(1, Math.max(0, (step - (n - 2)) * 0.9));
    const span =
      index === 4
        ? Math.max(
            0.05,
            Math.min(1, Math.abs(step - 1.5) * 0.9, (n - step) * 1.25),
          )
        : 0.5;
    return {
      path,
      m: {
        power,
        speed: power,
        roll: power * 2,
        dir: 1,
        lift,
        span,
        u: 0.5,
        v: 0.5,
      },
      flight: step < n ? null : ((step - n) * 1.45) / path.flight,
    };
  }
  return { open, close, update, success, example };
}
