/* CATSO MEGA MATH 2026: sinister update countdown + hidden ambience + jumpscares + SECRET DEBUG / MUSIC MENUS.
   - 20:00 countdown that restarts every time the visitor comes back
   - at 0: GET OUT, then jumpscare (scare 2 + sound 1), then the page reloads
   - ambience1.mp3 / ambience2.mp3 play at random in the background, nothing on screen shows what they are
   - debug menu (secret): type  debug  or press the ` key, or tap the countdown 5 times, or hold it for 1.2 seconds
   - music menu (secret): type  music  or use the MUSIC MENU button inside the debug menu
   - every menu action goes through  CATSO.act(action, value)  so global.js can broadcast it to everyone
   Jumpscares live in jumpscare.js, public chat + global control live in global.js. */
(function () {
  "use strict";
  var TOTAL = 20 * 60 * 1000;   // countdown length
  var REBOOT_MS = 4600;         // how long GET OUT (and its jumpscare) stays before the refresh
  var SCARE_AT = 900;           // the GET OUT jumpscare fires this long after GET OUT appears
  var VOL = 0.35;               // ambience volume
  var TRACKS = ["ambience1.mp3", "ambience2.mp3"];
  var NAMES = ["AMBIENCE 1", "AMBIENCE 2"];

  var GRAIN = "url('data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22220%22 height=%22220%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%22.85%22 numOctaves=%222%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E')";

  var CSS = [
    ".cd,.cdd,.cdm,.cdb .l,.dbg{font-family:'Special Elite','Courier New',ui-monospace,Menlo,Consolas,monospace}",
    /* dark vignette, breathing blood glow and film grain over the whole page */
    ".cdv{position:fixed;inset:0;z-index:2147482990;pointer-events:none;overflow:hidden;background:radial-gradient(ellipse at 50% 118%,rgba(100,0,0,.55),transparent 62%),radial-gradient(ellipse at 50% 50%,transparent 36%,rgba(0,0,0,.93) 100%);animation:cdBreath 7s ease-in-out infinite}",
    ".cdv:after{content:'';position:absolute;inset:-12%;opacity:.14;filter:grayscale(1);background:" + GRAIN + ";animation:cdGrain .9s steps(6) infinite}",
    /* countdown */
    ".cd{--c:#d3c7ad;--g:rgba(170,10,10,.6);position:fixed;left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483000;pointer-events:none;min-width:156px;padding:10px 16px 12px 14px;color:var(--c);background:radial-gradient(ellipse at 50% -20%,rgba(70,0,0,.6),rgba(6,0,0,.93) 70%);border:1px solid #4d0a0a;box-shadow:0 0 36px -8px rgba(160,0,0,.7),inset 0 0 34px rgba(0,0,0,.95);animation:cdFlick 6s infinite;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}",
    ".cd .tp{position:relative;display:flex;align-items:center;gap:8px;font-size:10px;letter-spacing:.3em;text-transform:uppercase;opacity:.85}",
    ".cd .dt{width:7px;height:7px;border-radius:50%;background:#b30000;box-shadow:0 0 10px #d40000;animation:cdBlink 1.6s steps(2) infinite}",
    ".cd .sy{margin-left:auto;opacity:.35;letter-spacing:.1em}",
    ".cd .tm{position:relative;font-family:Creepster,Impact,'Arial Black',sans-serif;font-size:36px;font-weight:400;line-height:1.05;letter-spacing:.08em;margin-top:2px;color:var(--c);text-shadow:0 0 12px var(--g),2px 2px 0 #3a0000;font-variant-numeric:tabular-nums;animation:cdJit 3.1s steps(1) infinite}",
    ".cd .br{position:relative;height:4px;margin-top:8px;background:#1a0000}",
    ".cd .br b{display:block;height:100%;width:100%;background:linear-gradient(90deg,#4a0000,#b00000);box-shadow:0 0 10px #8a0000;transition:width .25s linear}",
    ".cd .dr{position:absolute;top:100%;width:3px;height:0;background:linear-gradient(#7a0000,#b50000);border-radius:0 0 3px 3px;animation:cdDrip 7s ease-in infinite}",
    ".cd .d1{left:18%}.cd .d2{left:52%;width:4px;animation-delay:2.6s;animation-duration:9s}.cd .d3{left:81%;animation-delay:4.4s;animation-duration:6s}",
    ".cd.low{--c:#ff2a2a;--g:rgba(255,20,20,.7);border-color:#8a0000;animation:cdFlick 1.4s infinite}",
    ".cd.low .tm{animation:cdBeat 1s ease-in-out infinite}",
    ".cd.low .br b{background:linear-gradient(90deg,#6a0000,#ff1a1a)}",
    /* last 10 seconds */
    ".cdb{position:fixed;inset:0;z-index:2147483001;display:none;flex-direction:column;align-items:center;justify-content:center;gap:6px;pointer-events:none;background:radial-gradient(circle at 50% 50%,rgba(120,0,0,.28),rgba(0,0,0,.55) 70%)}",
    ".cdb.on{display:flex}",
    ".cdb .n{font-family:Creepster,Impact,sans-serif;font-size:clamp(130px,38vw,340px);font-weight:400;color:#c40000;line-height:1;text-shadow:0 0 30px rgba(190,0,0,.9),0 0 90px rgba(150,0,0,.6),4px 4px 0 #260000}",
    ".cdb .n.pop{animation:cdPop .9s ease-out}",
    ".cdb .l{font-size:clamp(11px,2.8vw,18px);letter-spacing:.5em;text-indent:.5em;color:#8f1d1d;text-transform:uppercase}",
    /* GET OUT */
    ".cdd{position:fixed;inset:0;z-index:2147483002;display:none;flex-direction:column;align-items:center;justify-content:center;gap:22px;text-align:center;background:#020000}",
    ".cdd:before{content:'';position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,rgba(140,0,0,.65),transparent 65%);animation:cdFlicker .5s steps(2) infinite}",
    ".cdd.on{display:flex}",
    ".cdd .go{position:relative;font-family:Nosifer,Creepster,Impact,sans-serif;font-size:clamp(40px,13vw,140px);font-weight:400;letter-spacing:.04em;color:#c40000;text-shadow:0 0 22px #8a0000,0 0 70px #5a0000;animation:cdShake .35s infinite}",
    ".cdd .go:before,.cdd .go:after{content:attr(data-t);position:absolute;left:0;top:0;width:100%;height:100%}",
    ".cdd .go:before{color:#d8ccb4;mix-blend-mode:screen;opacity:.55;clip-path:inset(0 0 58% 0);animation:cdG1 .8s infinite steps(2)}",
    ".cdd .go:after{color:#600000;clip-path:inset(56% 0 0 0);animation:cdG2 .6s infinite steps(2)}",
    ".cdd .sb{position:relative;font-size:clamp(11px,2.8vw,18px);letter-spacing:.4em;text-indent:.4em;color:#8f1d1d;text-transform:uppercase}",
    /* message from the admin */
    ".cdm{position:fixed;left:0;right:0;top:16%;z-index:2147483300;padding:0 6vw;text-align:center;pointer-events:none;opacity:0;transition:opacity 1.2s ease;font-family:Creepster,Impact,sans-serif;font-size:clamp(26px,6.4vw,62px);letter-spacing:.06em;color:#d8ccb4;text-shadow:0 0 14px #8a0000,0 0 40px #5a0000,2px 2px 0 #2a0000;word-break:break-word}",
    ".cdm.on{opacity:1;animation:cdFlick 2.2s infinite}",
    /* placeholder scare (only used if jumpscare.js is missing) */
    ".cdj{position:fixed;inset:0;z-index:2147483500;display:none;align-items:center;justify-content:center;padding:20px;text-align:center;background:#000;color:#b30000;font-family:Nosifer,Impact,sans-serif;font-size:clamp(26px,8vw,90px);line-height:1.1}",
    ".cdj.on{display:flex}",
    /* debug + music menus */
    ".dbg{position:fixed;top:max(10px,env(safe-area-inset-top,0px));right:max(10px,env(safe-area-inset-right,0px));z-index:2147483640;display:none;width:min(92vw,360px);max-height:calc(100vh - 20px);overflow:auto;padding:12px;background:rgba(6,1,1,.97);border:1px solid #5a0b0b;color:#cdbf9e;font-size:12px;line-height:1.35;box-shadow:0 0 34px -6px rgba(150,0,0,.6);-webkit-overflow-scrolling:touch}",
    ".dbg.mus{right:auto;left:max(10px,env(safe-area-inset-left,0px));z-index:2147483641}",
    ".dbg.on{display:block}.dbg *{box-sizing:border-box}",
    ".dbg .hd{display:flex;align-items:center;gap:8px;letter-spacing:.2em;font-size:16px;color:#b30000;font-family:Creepster,Impact,sans-serif}",
    ".dbg .hd button{flex:0 0 auto;margin-left:auto;padding:6px 10px}",
    ".dbg .sec{margin:12px 0 4px;padding-top:8px;border-top:1px dashed #4a0b0b;letter-spacing:.18em;color:#b30000;display:flex;justify-content:space-between;gap:8px}",
    ".dbg .sec span{letter-spacing:.04em;color:#8f8470;text-align:right}",
    ".dbg .r{display:flex;gap:6px;margin:6px 0}",
    ".dbg button{flex:1 1 0;min-width:0;font:inherit;color:#cdbf9e;background:rgba(140,0,0,.14);border:1px solid #5a0b0b;padding:8px 4px;letter-spacing:.04em;cursor:pointer;touch-action:manipulation}",
    ".dbg button:active{background:rgba(190,0,0,.45)}",
    ".dbg button.w{color:#ff6a6a;border-color:#8a0000;background:rgba(160,0,0,.18)}",
    ".dbg button.on{background:#8b0000;color:#fff;border-color:#c40000}",
    ".dbg button:disabled{opacity:.3}",
    ".dbg .sg{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin:6px 0}",
    ".dbg input[type=range]{width:100%;margin:4px 0;accent-color:#b30000}",
    ".dbg .sk{display:flex;align-items:center;gap:6px}.dbg .sk span{flex:0 0 auto;font-variant-numeric:tabular-nums}.dbg .sk input{flex:1 1 auto;min-width:0}",
    ".dbg .vl{display:flex;align-items:center;gap:8px}.dbg .vl input{flex:1;min-width:0}",
    ".dbg pre{margin:6px 0 0;padding:6px;max-height:110px;overflow:auto;white-space:pre-wrap;word-break:break-word;background:rgba(0,0,0,.55);color:#a89d86;font:500 10px/1.4 ui-monospace,Menlo,Consolas,monospace}",
    "@keyframes cdBreath{0%,100%{opacity:.78}50%{opacity:1}}",
    "@keyframes cdGrain{0%{transform:translate(0,0)}20%{transform:translate(-3%,2%)}40%{transform:translate(2%,-3%)}60%{transform:translate(-2%,-1%)}80%{transform:translate(3%,3%)}100%{transform:translate(0,0)}}",
    "@keyframes cdFlick{0%,91%,100%{opacity:1}92%{opacity:.5}93%{opacity:1}95%{opacity:.72}96%{opacity:1}}",
    "@keyframes cdJit{0%,89%,100%{transform:none}90%{transform:translate(1px,0) skewX(-2deg)}92%{transform:translate(-2px,1px)}94%{transform:translate(1px,-1px) skewX(2deg)}96%{transform:none}}",
    "@keyframes cdBeat{0%,100%{transform:scale(1)}12%{transform:scale(1.07)}24%{transform:scale(.99)}36%{transform:scale(1.04)}48%{transform:scale(1)}}",
    "@keyframes cdDrip{0%{height:0;opacity:0;transform:none}8%{opacity:1}55%{height:34px;opacity:1;transform:none}85%{height:34px;opacity:.9;transform:translateY(24px)}100%{height:34px;opacity:0;transform:translateY(60px)}}",
    "@keyframes cdBlink{50%{opacity:.2}}",
    "@keyframes cdPop{0%{transform:scale(1.5);opacity:.2}30%{opacity:1}100%{transform:scale(1);opacity:.85}}",
    "@keyframes cdFlicker{0%{opacity:.5}50%{opacity:1}100%{opacity:.7}}",
    "@keyframes cdShake{0%,100%{transform:translate(0)}25%{transform:translate(-5px,2px)}50%{transform:translate(4px,-3px)}75%{transform:translate(-3px,-2px)}}",
    "@keyframes cdG1{0%{transform:translate(-6px,0)}50%{transform:translate(5px,-2px);clip-path:inset(20% 0 40% 0)}100%{transform:translate(-3px,1px)}}",
    "@keyframes cdG2{0%{transform:translate(6px,0)}50%{transform:translate(-5px,2px);clip-path:inset(40% 0 20% 0)}100%{transform:translate(3px,-1px)}}",
    "@media (prefers-reduced-motion:reduce){.cdv,.cdv:after,.cd,.cd *,.cdb *,.cdd,.cdd *,.cdm{animation:none!important}}"
  ].join("");

  /* ---------------- tiny log (shown in the debug menu) ---------------- */
  var logs = [];
  function log(m) {
    var d = new Date();
    logs.push(pad(d.getMinutes()) + ":" + pad(d.getSeconds()) + " " + m);
    if (logs.length > 12) logs.shift();
  }

  /* ---------------- countdown ---------------- */
  var deadline = 0, dead = false, last = -1, lastTick = Date.now(), paused = false, pausedMs = TOTAL;
  var hud, tm, br, big, bigN, deadEl, jsEl, msgEl, dbg, mus, dbgOpen = false, musOpen = false, uiTimer, msgT;

  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    e.className = cls;
    e.innerHTML = html;
    return e;
  }
  function remaining() { return paused ? pausedMs : Math.max(0, deadline - Date.now()); }

  function build() {
    var st = document.createElement("style");
    st.textContent = CSS;
    document.head.appendChild(st);
    var fl = document.createElement("link");
    fl.rel = "stylesheet";
    fl.href = "https://fonts.googleapis.com/css2?family=Creepster&family=Nosifer&family=Special+Elite&display=swap";
    document.head.appendChild(fl);

    var vg = el("div", "cdv", "");
    vg.setAttribute("aria-hidden", "true");
    hud = el("div", "cd", '<div class="tp"><i class="dt"></i><span>UPDATE IN</span><span class="sy">#13</span></div><div class="tm">20:00</div><div class="br"><b></b></div><i class="dr d1"></i><i class="dr d2"></i><i class="dr d3"></i>');
    hud.setAttribute("role", "timer");
    hud.setAttribute("aria-live", "off");
    hud.style.pointerEvents = "auto"; // the countdown is the secret debug handle (5 taps / long press)
    big = el("div", "cdb", '<div class="n"></div><div class="l">leave now</div>');
    big.setAttribute("aria-hidden", "true");
    deadEl = el("div", "cdd", '<div class="go" data-t="GET OUT">GET OUT</div><div class="sb">you were warned</div>');
    jsEl = el("div", "cdj", "JUMPSCARE SLOT EMPTY");
    jsEl.setAttribute("aria-hidden", "true");
    msgEl = el("div", "cdm", "");
    msgEl.setAttribute("aria-live", "polite");

    dbg = el("div", "dbg",
      '<div class="hd">DEBUG<button type="button" data-a="x">X</button></div>' +
      '<div class="sec">TIMER<span class="v-t"></span></div>' +
      '<div class="r"><button type="button" data-t="10000">0:10</button><button type="button" data-t="30000">0:30</button><button type="button" data-t="60000">1:00</button><button type="button" data-t="300000">5:00</button></div>' +
      '<div class="r"><button type="button" data-a="trst">RESET 20:00</button><button type="button" data-a="tpz" class="tpz">PAUSE TIMER</button></div>' +
      '<div class="sec">GET OUT</div>' +
      '<div class="r"><button type="button" data-a="dry" class="w">TEST (NO RELOAD)</button><button type="button" data-a="real" class="w">REAL (RELOADS)</button></div>' +
      '<div class="r"><button type="button" data-a="reload" class="w">RELOAD PAGE</button></div>' +
      '<div class="sec">JUMPSCARE<span class="v-j"></span></div>' +
      '<div class="r"><button type="button" data-a="jsr" class="w">RANDOM SCARE</button><button type="button" data-a="jso" class="w">GET OUT SCARE</button></div>' +
      '<div class="sec">MUSIC</div>' +
      '<div class="r"><button type="button" data-a="musmenu">OPEN MUSIC MENU</button></div>' +
      '<div class="sec">LOG</div><pre class="lg"></pre>');
    dbg.setAttribute("role", "dialog");
    dbg.setAttribute("aria-label", "Debug menu");

    var songs = TRACKS.map(function (t, i) { return '<button type="button" data-s="' + i + '">' + NAMES[i] + "</button>"; }).join("");
    mus = el("div", "dbg mus",
      '<div class="hd">MUSIC<button type="button" data-a="mx">X</button></div>' +
      '<div class="sec">NOW<span class="m-n"></span></div>' +
      '<div class="sec">CONTROLS AFFECT<span class="m-g"></span></div>' +
      '<div class="sk"><span class="tc">0:00</span><input class="sk-r" type="range" min="0" max="1000" value="0" aria-label="Seek"><span class="td">0:00</span></div>' +
      '<div class="r"><button type="button" data-a="prev">PREV</button><button type="button" data-a="pp" class="pp">PLAY</button><button type="button" data-a="next">NEXT</button></div>' +
      '<label class="vl">VOL<input class="mvo" type="range" min="0" max="100" value="35" aria-label="Volume"></label>' +
      '<div class="sg">' + songs + '</div>');
    mus.setAttribute("role", "dialog");
    mus.setAttribute("aria-label", "Music menu");

    document.body.appendChild(vg);
    document.body.appendChild(hud);
    document.body.appendChild(big);
    document.body.appendChild(deadEl);
    document.body.appendChild(jsEl);
    document.body.appendChild(msgEl);
    document.body.appendChild(dbg);
    document.body.appendChild(mus);
    tm = hud.querySelector(".tm");
    br = hud.querySelector(".br b");
    bigN = big.querySelector(".n");
  }

  function render(force) {
    var ms = remaining(), s = Math.ceil(ms / 1000);
    br.style.width = (ms / TOTAL * 100) + "%";
    if (s === last && !force) return;
    last = s;
    tm.textContent = pad(s / 60 | 0) + ":" + pad(s % 60);
    hud.classList.toggle("low", s <= 60);
    if (s <= 10 && s > 0) {
      bigN.textContent = s;
      big.classList.add("on");
      bigN.classList.remove("pop");
      void bigN.offsetWidth; // restart the pop animation every second
      bigN.classList.add("pop");
    } else {
      big.classList.remove("on");
    }
  }

  // the countdown starts over every time the visitor (re)appears
  function reset() {
    if (dead) return;
    if (paused) pausedMs = TOTAL; else deadline = Date.now() + TOTAL;
    last = -1;
    render(true);
  }
  function setRemaining(ms) {
    if (dead) return;
    ms = Math.max(1000, ms);
    if (paused) pausedMs = ms; else deadline = Date.now() + ms;
    last = -1;
    render(true);
    log("timer set to " + fmt(ms / 1000));
  }
  function setPaused(p) {
    if (p === paused || dead) return;
    if (p) { pausedMs = remaining(); paused = true; }
    else { deadline = Date.now() + pausedMs; paused = false; }
    log(paused ? "timer paused" : "timer running");
  }

  // real = true: GET OUT, jumpscare, then reload (normal behaviour). real = false: the same, but everything comes back
  function die(real) {
    if (dead) return;
    dead = true;
    want = false;
    hud.style.display = "none";
    big.classList.remove("on");
    deadEl.classList.add("on");
    fadeTo(0, 800, function () { audio.pause(); });
    log("GET OUT (" + (real ? "real, reloads" : "test") + ")");
    setTimeout(function () { if (dead) fireJumpscare("out"); }, SCARE_AT);
    setTimeout(function () {
      if (real) { location.reload(); return; }
      dead = false;
      deadEl.classList.remove("on");
      hud.style.display = "";
      want = true;
      audio.volume = 0;
      reset();
      start();
      log("back from GET OUT test");
    }, REBOOT_MS);
  }

  function tick() {
    var now = Date.now(), gap = now - lastTick;
    lastTick = now;
    if (dead || document.hidden) return;
    if (paused) { render(false); return; }
    if (gap > 3000) { reset(); return; } // timers were frozen (sleep / background): treat as coming back
    if (now >= deadline) { die(true); return; }
    render(false);
  }

  /* ---------------- text from the admin ---------------- */
  function say(text) {
    text = String(text == null ? "" : text).replace(/[\u0000-\u001f]/g, " ").slice(0, 200);
    if (!text.trim()) return;
    msgEl.textContent = text;
    msgEl.classList.add("on");
    clearTimeout(msgT);
    msgT = setTimeout(function () { msgEl.classList.remove("on"); }, 7000);
    log("message: " + text.slice(0, 40));
  }

  /* ---------------- hidden random ambience ---------------- */
  var audio = new Audio();
  audio.preload = "auto";
  audio.volume = 0;
  var bag = [], hist = [], current = -1, failed = {}, want = true, started = false, resumeAfter = false, docs = [], fadeT = null;
  var EV = ["pointerdown", "click", "keydown", "touchend"];

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  // every track plays once (shuffled) before any track repeats
  function refill() {
    var all = [];
    for (var i = 0; i < TRACKS.length; i++) if (!failed[i]) all.push(i);
    bag = shuffle(all);
    if (bag.length > 1 && bag[0] === current) { var t = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = t; }
  }
  function nextIndex() {
    while (true) {
      if (!bag.length) { refill(); if (!bag.length) return -1; }
      var i = bag.shift();
      if (!failed[i]) return i;
    }
  }
  function load(i, noPush) {
    if (!noPush && current >= 0 && current !== i) { hist.push(current); if (hist.length > 30) hist.shift(); }
    current = i;
    audio.src = TRACKS[i];
    log("track " + TRACKS[i]);
  }
  function loadNext() {
    var i = nextIndex();
    if (i < 0) { want = false; detach(); log("no working ambience files: staying silent"); return false; }
    load(i);
    return true;
  }
  function fadeTo(v, ms, done) {
    clearInterval(fadeT);
    var from = audio.volume, t0 = Date.now();
    fadeT = setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / ms);
      audio.volume = Math.max(0, Math.min(1, from + (v - from) * k));
      if (k === 1) { clearInterval(fadeT); fadeT = null; if (done) done(); }
    }, 50);
  }
  function start() {
    if (!want || dead) return;
    if (current < 0 && !loadNext()) return;
    var p = audio.play();
    if (p && p.catch) p.catch(function () { /* blocked until the visitor interacts */ });
  }
  audio.addEventListener("playing", function () {
    if (!want) return;
    detach();
    if (audio.volume < VOL && !fadeT) fadeTo(VOL, 2500);
  });
  audio.addEventListener("ended", function () {
    if (loadNext()) audio.play().catch(function () {});
  });
  audio.addEventListener("error", function () {
    if (current < 0) return;
    log(TRACKS[current] + " FAILED (missing or broken file?)");
    failed[current] = true;
    if (loadNext()) audio.play().catch(function () {});
  });

  function onGesture() { start(); }
  // browsers block sound until the visitor interacts: retry on every click, tap or key press until it plays
  function attach(doc) {
    if (!doc || started || docs.indexOf(doc) >= 0) return;
    docs.push(doc);
    EV.forEach(function (n) { doc.addEventListener(n, onGesture, true); });
  }
  function detach() {
    started = true;
    docs.forEach(function (d) { EV.forEach(function (n) { d.removeEventListener(n, onGesture, true); }); });
    docs = [];
  }
  function pauseMusic() { if (!audio.paused) { resumeAfter = true; audio.pause(); } }
  function resumeMusic() { if (resumeAfter && want) { resumeAfter = false; audio.play().catch(function () {}); } }

  // music controls used by the music menu
  function playIndex(i) {
    if (failed[i] || !(i >= 0 && i < TRACKS.length)) return;
    bag = bag.filter(function (x) { return x !== i; });
    want = true;
    load(i);
    start();
  }
  function nextTrack() { if (loadNext()) { want = true; start(); } }
  function prevTrack() {
    if (current < 0 || audio.currentTime > 3 || !hist.length) {
      if (current >= 0) audio.currentTime = 0;
      want = true; start();
    } else {
      load(hist.pop(), true);
      want = true; start();
    }
  }
  function setVol(n) {
    n = Math.max(0, Math.min(100, +n || 0));
    VOL = n / 100;
    if (!audio.paused && !dead) { clearInterval(fadeT); fadeT = null; audio.volume = VOL; }
    if (mus) { var vo = mus.querySelector(".mvo"); if (vo) vo.value = Math.round(VOL * 100); }
  }

  /* ---------------- jumpscare hook (the real one is in jumpscare.js) ---------------- */
  function placeholderJumpscare() {
    jsEl.classList.add("on");
    setTimeout(function () { jsEl.classList.remove("on"); }, 700);
  }
  function fireJumpscare(kind) {
    log("jumpscare: " + (kind || "rand"));
    try { window.CATSO.jumpscare(kind || "rand"); } catch (e) { log("jumpscare error: " + e.message); }
  }

  /* ---------------- actions ----------------
     run(action, value) does the thing on THIS device.
     act(action, value) is what the menus call; global.js swaps it so the action can be sent to everyone. */
  function run(a, v) {
    switch (a) {
      case "t": setRemaining(+v); break;
      case "trst": reset(); log("timer reset to 20:00"); break;
      case "tpz": setPaused(!!v); break;
      case "out": die(v === "real"); break;
      case "mus": if (v === "pause") audio.pause(); else { want = true; start(); } break;
      case "next": nextTrack(); break;
      case "prev": prevTrack(); break;
      case "song": playIndex(+v); break;
      case "vol": setVol(v); break;
      case "js": fireJumpscare(v === "out" ? "out" : "rand"); break;
      case "msg": say(v); break;
      case "reload": location.reload(); break;
      default:
        if (window.CATSO && window.CATSO.ext && typeof window.CATSO.ext[a] === "function") window.CATSO.ext[a](v);
    }
    paintAll();
  }

  /* ---------------- menus ---------------- */
  function fmt(s) {
    if (!isFinite(s) || s < 0) s = 0;
    s = Math.floor(s);
    return (s / 60 | 0) + ":" + pad(s % 60);
  }
  function qd(sel) { return dbg.querySelector(sel); }
  function qm(sel) { return mus.querySelector(sel); }
  var seeking = false;
  function paintDbg() {
    if (!dbgOpen) return;
    qd(".v-t").textContent = fmt(remaining() / 1000) + (paused ? " (paused)" : "") + (dead ? " (GET OUT)" : "");
    qd(".tpz").textContent = paused ? "RESUME TIMER" : "PAUSE TIMER";
    var C = window.CATSO;
    qd(".v-j").textContent = typeof C.jsInfo === "function" ? C.jsInfo() : "slot empty";
    var lg = qd(".lg");
    lg.textContent = logs.join("\n");
    lg.scrollTop = lg.scrollHeight;
  }
  function paintMus() {
    if (!musOpen) return;
    qm(".m-n").textContent = current >= 0 ? (NAMES[current] + " \u00b7 " + (audio.paused ? "paused" : "playing")) : "none yet";
    qm(".m-g").textContent = window.CATSO.isGlobal() ? "EVERYONE" : "THIS DEVICE";
    qm(".pp").textContent = audio.paused ? "PLAY" : "PAUSE";
    qm(".tc").textContent = fmt(audio.currentTime);
    qm(".td").textContent = fmt(audio.duration);
    if (!seeking) qm(".sk-r").value = audio.duration ? Math.round(audio.currentTime / audio.duration * 1000) : 0;
    var b = mus.querySelectorAll("[data-s]");
    for (var i = 0; i < b.length; i++) {
      b[i].classList.toggle("on", i === current);
      b[i].disabled = !!failed[i];
    }
  }
  function paintAll() { paintDbg(); paintMus(); }
  function refreshTimer() {
    clearInterval(uiTimer);
    if (dbgOpen || musOpen) { paintAll(); uiTimer = setInterval(paintAll, 300); }
  }
  function toggleDbg(force) {
    dbgOpen = typeof force === "boolean" ? force : !dbgOpen;
    dbg.classList.toggle("on", dbgOpen);
    refreshTimer();
  }
  function toggleMus(force) {
    musOpen = typeof force === "boolean" ? force : !musOpen;
    mus.classList.toggle("on", musOpen);
    refreshTimer();
  }
  function A(a, v) { window.CATSO.act(a, v); }
  function wireMenus() {
    dbg.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button") : null;
      if (!b || b.disabled) return;
      if (b.hasAttribute("data-t")) A("t", +b.getAttribute("data-t"));
      else {
        var a = b.getAttribute("data-a");
        if (a === "x") toggleDbg(false);
        else if (a === "trst") A("trst");
        else if (a === "tpz") A("tpz", !paused);
        else if (a === "dry") A("out", "test");
        else if (a === "real") A("out", "real");
        else if (a === "reload") A("reload");
        else if (a === "jsr") A("js", "rand");
        else if (a === "jso") A("js", "out");
        else if (a === "musmenu") toggleMus(true);
      }
      paintAll();
    });
    mus.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button") : null;
      if (!b || b.disabled) return;
      if (b.hasAttribute("data-s")) A("song", +b.getAttribute("data-s"));
      else {
        var a = b.getAttribute("data-a");
        if (a === "mx") toggleMus(false);
        else if (a === "pp") A("mus", audio.paused ? "play" : "pause");
        else if (a === "prev") A("prev");
        else if (a === "next") A("next");
      }
      paintAll();
    });
    var sk = qm(".sk-r"), vo = qm(".mvo");
    sk.addEventListener("pointerdown", function () { seeking = true; });
    document.addEventListener("pointerup", function () { seeking = false; });
    sk.addEventListener("input", function () {
      if (audio.duration) audio.currentTime = sk.value / 1000 * audio.duration; // seek is always local
    });
    vo.value = Math.round(VOL * 100);
    vo.addEventListener("input", function () { setVol(vo.value); });          // instant, local
    vo.addEventListener("change", function () { A("vol", +vo.value); });      // released: sent to everyone if global is on
  }

  // ways to open the secret menus: type "debug" or "music", press ` , tap the countdown 5 times, or hold it for 1.2 s
  function wireOpeners() {
    var buf = "";
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { if (musOpen) toggleMus(false); else if (dbgOpen) toggleDbg(false); return; }
      var t = e.target && e.target.tagName;
      if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT") return; // typing in a menu or the chat must not open menus
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === "`") { toggleDbg(); return; }
      if (e.key && e.key.length === 1) {
        buf = (buf + e.key.toLowerCase()).slice(-5);
        if (buf === "debug") { buf = ""; toggleDbg(); }
        else if (buf === "music") { buf = ""; toggleMus(); }
      }
    });
    var taps = [], holdT = null, hx = 0, hy = 0;
    function cancelHold() { clearTimeout(holdT); holdT = null; }
    hud.addEventListener("pointerdown", function (e) {
      var now = Date.now();
      taps = taps.filter(function (t) { return now - t < 2500; });
      taps.push(now);
      if (taps.length >= 5) { taps = []; cancelHold(); toggleDbg(); return; }
      hx = e.clientX; hy = e.clientY;
      cancelHold();
      holdT = setTimeout(function () {
        holdT = null; taps = [];
        try { if (navigator.vibrate) navigator.vibrate(40); } catch (err) {}
        toggleDbg();
      }, 1200);
    });
    hud.addEventListener("pointermove", function (e) {
      if (holdT && (Math.abs(e.clientX - hx) > 12 || Math.abs(e.clientY - hy) > 12)) cancelHold();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { hud.addEventListener(n, cancelHold); });
    hud.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }

  /* ---------------- start ---------------- */
  function init() {
    build();
    wireMenus();
    wireOpeners();
    window.CATSO.dbg = dbg;
    reset();
    setInterval(tick, 250);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { pauseMusic(); log("tab hidden"); return; }
      if (!paused) reset();   // visitor came back: countdown starts over
      log("visitor came back" + (paused ? " (timer paused, not reset)" : ": timer reset"));
      resumeMusic();
    });
    window.addEventListener("pageshow", function (e) { if (e.persisted) { reset(); resumeMusic(); } });
    attach(document);
    start();
    log("ready");
  }

  window.CATSO = {
    attach: attach,
    jumpscare: placeholderJumpscare, // jumpscare.js replaces this
    placeholder: placeholderJumpscare,
    jsInfo: null,                    // jumpscare.js sets this (status text for the debug menu)
    run: run,                        // do an action on this device
    act: run,                        // what the menus call (global.js can send it to everyone instead)
    ext: {},                         // extra actions registered by other files (global.js adds "chat")
    isGlobal: function () { return false; }, // global.js says whether menu actions are going to everyone
    busy: function () { return dead || dbgOpen || musOpen; }, // jumpscare.js skips random scares while true
    dbg: null,                       // the debug menu element (set when the page is ready)
    openDebug: function () { toggleDbg(true); },
    say: say,
    timeLeft: function () { return remaining(); },
    setTime: setRemaining,
    getOut: die,
    log: log
  };
  if (document.body) init(); else document.addEventListener("DOMContentLoaded", init);
})();
