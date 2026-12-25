// Snack Rally's loading page (the web build's intro shell, setting IntroShellScript): the four racers at the start
// gate. Point at a racer, click one, or use the arrow keys to meet them while the game downloads; the page's own
// loader is hidden and its progress is shown here in the game's style.
(() => {
  const base = new URL('.', document.currentScript.src).href;
  // where each racer is in scene.jpg (share of its width and height), and what the menu says about them
  const RACERS = [
    { name: 'Zippy', kind: 'Rabbit', kart: 'Carrot Rocket', line: 'Point it straight and hold on to your ears.', x: 0.185, y: 0.5, r: 0.085, color: '#ff8a2a' },
    { name: 'Gembul', kind: 'Hippo', kart: 'Melon Crusher', line: 'Why go around when you can go through?', x: 0.385, y: 0.49, r: 0.115, color: '#5fd35f' },
    { name: 'Bloop', kind: 'Frog', kart: 'Lily Hover', line: 'Floats over everything. Stopping is optional.', x: 0.625, y: 0.53, r: 0.11, color: '#35d6c8' },
    { name: 'Chiko', kind: 'Mouse', kart: 'Cheese Kart', line: 'Small wheels, huge heart. First out of every corner.', x: 0.825, y: 0.52, r: 0.085, color: '#ffd21f' },
  ];
  const ASPECT = 1.5;   // scene.jpg is 3:2

  const css = `
@font-face{font-family:SRBlack;src:url(${base}BarlowCondensed-BlackItalic.ttf);font-display:swap}
@font-face{font-family:SRSemi;src:url(${base}BarlowCondensed-SemiBold.ttf);font-display:swap}
#sr{position:absolute;inset:0;overflow:hidden;background:#161a3a;font-family:SRSemi,'Arial Narrow',Arial,sans-serif;color:#fff;user-select:none;-webkit-user-select:none}
#sr-stage{position:absolute;left:50%;top:50%;transform-origin:50% 50%;transition:transform .9s cubic-bezier(.2,.8,.2,1);will-change:transform}
#sr-img{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
#sr-shade{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .5s;background:radial-gradient(circle at var(--sx,50%) var(--sy,50%),rgba(22,26,58,0) 0,rgba(22,26,58,0) var(--sr,12%),rgba(22,26,58,.58) calc(var(--sr,12%) + 16%))}
#sr.focus #sr-shade{opacity:1}
.sr-spot{position:absolute;border-radius:50%;cursor:pointer;transform:translate(-50%,-50%);border:3px solid transparent;transition:border-color .25s,box-shadow .25s}
.sr-spot::after{content:'';position:absolute;left:50%;top:14%;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:var(--c);box-shadow:0 0 0 4px rgba(255,255,255,.9);animation:sr-bob 1.4s ease-in-out infinite}
.sr-spot.on{border-color:var(--c);box-shadow:0 0 0 6px rgba(255,255,255,.25),0 0 40px var(--c)}
.sr-spot.on::after{display:none}
@keyframes sr-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
#sr-top{position:absolute;left:0;right:0;top:0;height:30%;pointer-events:none;background:linear-gradient(rgba(22,26,58,.78),rgba(22,26,58,0))}
#sr-bottom{position:absolute;left:0;right:0;bottom:0;height:42%;pointer-events:none;background:linear-gradient(rgba(22,26,58,0),rgba(22,26,58,.92) 62%)}
#sr-logo{position:absolute;left:4.5vw;top:4.5vh;font-family:SRBlack,Impact,sans-serif;font-style:italic;line-height:.84;font-size:clamp(44px,9.5vh,120px);letter-spacing:-.01em;text-shadow:.06em .06em 0 #161a3a;pointer-events:none}
#sr-logo b{display:block;color:#ffd21f;font-weight:normal}
#sr-logo i{display:block;color:#fff;padding-left:.28em}
#sr-tag{position:absolute;left:4.7vw;top:calc(4.5vh + clamp(44px,9.5vh,120px)*1.78);background:#ff6b3d;font-size:clamp(12px,1.9vh,20px);letter-spacing:.14em;padding:.3em 1em;transform:skewX(-10deg);pointer-events:none}
#sr-card{position:absolute;left:4.5vw;bottom:17vh;max-width:min(560px,80vw);pointer-events:none;transition:opacity .3s,transform .3s}
#sr-card.swap{opacity:0;transform:translateY(12px)}
#sr-name{font-family:SRBlack,Impact,sans-serif;font-style:italic;font-size:clamp(40px,8vh,92px);line-height:.9;text-shadow:.05em .05em 0 #161a3a}
#sr-kind{font-size:clamp(15px,2.6vh,28px);letter-spacing:.1em;text-transform:uppercase;margin-top:.2em}
#sr-line{font-size:clamp(14px,2.3vh,24px);opacity:.92;margin-top:.35em}
#sr-pick{position:absolute;right:4.5vw;bottom:17.5vh;display:flex;gap:10px}
#sr-pick button{font:inherit;font-size:clamp(13px,2vh,20px);letter-spacing:.08em;text-transform:uppercase;color:#fff;background:rgba(22,26,58,.82);border:2px solid rgba(255,255,255,.35);padding:.45em 1em;transform:skewX(-10deg);cursor:pointer;transition:background .2s,border-color .2s,color .2s}
#sr-pick button.on,#sr-pick button:hover{background:var(--c);border-color:#fff;color:#161a3a}
#sr-load{position:absolute;left:4.5vw;right:4.5vw;bottom:5vh;pointer-events:none}
#sr-track{height:clamp(10px,1.6vh,16px);background:rgba(255,255,255,.16);transform:skewX(-18deg);overflow:hidden}
#sr-fill{height:100%;width:0;background:repeating-linear-gradient(-60deg,#ffd21f 0 18px,#ffb300 18px 36px);transition:width .3s}
#sr-status{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:.5em;font-size:clamp(14px,2.2vh,22px);letter-spacing:.08em;text-transform:uppercase}
#sr-hint{opacity:.75}
#sr-go{position:absolute;left:50%;bottom:11vh;transform:translateX(-50%) skewX(-10deg);font-family:SRBlack,Impact,sans-serif;font-style:italic;font-size:clamp(30px,6vh,64px);color:#161a3a;background:#ffd21f;padding:.12em .9em;box-shadow:.12em .12em 0 #161a3a;display:none;pointer-events:none;animation:sr-pulse 1s ease-in-out infinite}
#sr.ready #sr-go{display:block}
#sr.ready #sr-track,#sr.ready #sr-pick{visibility:hidden}
@keyframes sr-pulse{0%,100%{transform:translateX(-50%) skewX(-10deg) scale(1)}50%{transform:translateX(-50%) skewX(-10deg) scale(1.07)}}
#sr.out{transition:opacity .45s;opacity:0}
@media (max-width:760px){#sr-pick{left:4.5vw;right:auto;bottom:calc(17vh + 190px)}}
@media (prefers-reduced-motion:reduce){#sr-stage{transition:none}.sr-spot::after,#sr-go{animation:none}}`;

  let root = null;

  function show(container) {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    container.innerHTML = '<div id="sr"><div id="sr-stage"><img id="sr-img" alt="" src="' + base + 'scene.jpg"><div id="sr-shade"></div></div>'
      + '<div id="sr-top"></div><div id="sr-bottom"></div>'
      + '<div id="sr-logo"><b>SNACK</b><i>RALLY</i></div><div id="sr-tag">ANIMAL KART MAYHEM</div>'
      + '<div id="sr-card"><div id="sr-name"></div><div id="sr-kind"></div><div id="sr-line"></div></div>'
      + '<div id="sr-pick"></div><div id="sr-go">CLICK TO START</div>'
      + '<div id="sr-load"><div id="sr-status"><span id="sr-text">Loading...</span><span id="sr-hint">Meet the racers: point, click or use the arrow keys</span></div>'
      + '<div id="sr-track"><div id="sr-fill"></div></div></div></div>';
    root = container.querySelector('#sr');
    const stage = root.querySelector('#sr-stage'), shade = root.querySelector('#sr-shade'), card = root.querySelector('#sr-card');
    const pick = root.querySelector('#sr-pick');
    const cover = document.getElementById('cover');
    let current = -1, held = false, idle = 0, mx = 0, my = 0, stageW = 0, stageH = 0;

    const spots = RACERS.map((racer, i) => {
      const spot = document.createElement('div');
      spot.className = 'sr-spot';
      spot.style.cssText = 'left:' + racer.x * 100 + '%;top:' + racer.y * 100 + '%;width:' + racer.r * 200 + '%;aspect-ratio:1;--c:' + racer.color;
      spot.title = racer.name;
      stage.appendChild(spot);
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = racer.name;
      button.style.setProperty('--c', racer.color);
      pick.appendChild(button);
      for (const el of [spot, button]) {
        el.addEventListener('pointerenter', () => { held = true; focus(i); });
        el.addEventListener('pointerleave', () => { held = false; idle = 0; });
        // before the game is ready a click only picks the racer; once it is ready every click starts the game
        el.addEventListener('click', (event) => { if (!root.classList.contains('ready')) event.stopPropagation(); focus(i); idle = 0; });
      }
      return { spot, button };
    });

    function layout() {
      const w = root.clientWidth, h = root.clientHeight;
      if (!w || !h) return;
      stageW = Math.max(w, h * ASPECT) * 1.04;
      stageH = stageW / ASPECT;
      stage.style.width = stageW + 'px';
      stage.style.height = stageH + 'px';
      stage.style.marginLeft = -stageW / 2 + 'px';
      stage.style.marginTop = -stageH / 2 + 'px';
      place();
    }

    // the stage zooms towards the chosen racer and drifts a little with the pointer
    function place() {
      const w = root.clientWidth, h = root.clientHeight;
      let scale = 1, tx = 0, ty = 0;
      if (current >= 0) {
        const racer = RACERS[current];
        scale = 1.22;
        tx = (0.5 - racer.x) * stageW * 0.55;
        ty = (0.5 - racer.y) * stageH * 0.3;
      }
      tx += -mx * 14;
      ty += -my * 9;
      const maxX = Math.max(0, (stageW * scale - w) / 2), maxY = Math.max(0, (stageH * scale - h) / 2);
      tx = Math.max(-maxX, Math.min(maxX, tx));
      ty = Math.max(-maxY, Math.min(maxY, ty));
      stage.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')';
    }

    function focus(i) {
      if (i === current) return;
      current = i;
      const racer = RACERS[i];
      spots.forEach((s, k) => { s.spot.classList.toggle('on', k === i); s.button.classList.toggle('on', k === i); });
      shade.style.setProperty('--sx', racer.x * 100 + '%');
      shade.style.setProperty('--sy', racer.y * 100 + '%');
      shade.style.setProperty('--sr', racer.r * 100 + '%');
      root.classList.add('focus');
      card.classList.add('swap');
      setTimeout(() => {
        card.querySelector('#sr-name').textContent = racer.name;
        card.querySelector('#sr-name').style.color = racer.color;
        card.querySelector('#sr-kind').textContent = racer.kind + '  ·  ' + racer.kart;
        card.querySelector('#sr-line').textContent = racer.line;
        card.classList.remove('swap');
      }, 180);
      place();
    }

    root.addEventListener('pointermove', (event) => {
      mx = event.clientX / root.clientWidth * 2 - 1;
      my = event.clientY / root.clientHeight * 2 - 1;
      place();
    });
    const onKey = (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      focus((current + (event.key === 'ArrowRight' ? 1 : RACERS.length - 1) + (current < 0 ? (event.key === 'ArrowRight' ? 0 : 1) : 0)) % RACERS.length);
      idle = 0;
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', layout);
    // nobody pointing: walk through the racers
    const timer = setInterval(() => {
      if (held || !root.isConnected) return;
      idle += 1;
      if (idle >= 4 || current < 0) { idle = 0; focus((current + 1) % RACERS.length); }
    }, 1000);

    // the page's own loader is hidden (hideLoader): mirror its bar and its text
    const bar = document.getElementById('progressbar'), text = document.getElementById('progress-text');
    const fill = root.querySelector('#sr-fill'), status = root.querySelector('#sr-text');
    const sync = () => {
      if (bar) fill.style.width = Math.max(0, Math.min(100, Number(bar.getAttribute('aria-valuenow')) || 0)) + '%';
      if (text && text.textContent) status.textContent = text.textContent;
      if (cover && cover.classList.contains('click')) { root.classList.add('ready'); fill.style.width = '100%'; status.textContent = 'Ready'; root.querySelector('#sr-hint').textContent = 'Click anywhere to start'; }
    };
    const observer = new MutationObserver(sync);
    if (bar) observer.observe(bar, { attributes: true });
    if (text) observer.observe(text, { childList: true, characterData: true, subtree: true });
    if (cover) observer.observe(cover, { attributes: true, attributeFilter: ['class'] });
    sync();
    layout();
    focus(3);
    root.srStop = () => { clearInterval(timer); observer.disconnect(); window.removeEventListener('keydown', onKey); window.removeEventListener('resize', layout); };
  }

  function handoff() {
    if (!root) return Promise.resolve();
    root.srStop();
    root.classList.add('out');
    return new Promise((resolve) => setTimeout(resolve, 450));
  }

  window.ue.shell.register({ show, handoff, hideLoader: true });
})();
