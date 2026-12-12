/* CATSO MEGA MATH 2026 quiz: update countdown + hidden random background music.
   - 20:00 countdown that restarts every time the visitor comes back
   - at 0 it shows GET OUT and reloads the page
   - random bgm1.mp3 ... bgm7.mp3 in the background, no title or controls shown
   Works on its own (<script src="overlay.js"></script>) or through shell.html. */
(function () {
  "use strict";
  var TOTAL = 20 * 60 * 1000;   // countdown length
  var REBOOT_MS = 3200;         // how long GET OUT stays on screen before the refresh
  var VOL = 0.3;                // music volume
  var TRACKS = ["bgm1.mp3", "bgm2.mp3", "bgm3.mp3", "bgm4.mp3", "bgm5.mp3", "bgm6.mp3", "bgm7.mp3"];

  var CSS =
    ".cd,.cdb,.cdd{font-family:Orbitron,'Segoe UI',ui-monospace,Menlo,Consolas,monospace}" +
    ".cd{--c:#4df3ff;--g:rgba(77,243,255,.5);position:fixed;left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483000;pointer-events:none;min-width:156px;padding:8px 14px 10px 12px;color:var(--c);background:linear-gradient(135deg,rgba(3,14,20,.86),rgba(4,8,14,.78));border:1px solid rgba(77,243,255,.28);box-shadow:0 0 18px -4px var(--g),inset 0 0 14px -8px var(--g);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);overflow:hidden}" +
    ".cd:before,.cd:after{content:'';position:absolute;width:10px;height:10px;border:2px solid var(--c);pointer-events:none}" +
    ".cd:before{top:-1px;left:-1px;border-right:0;border-bottom:0}" +
    ".cd:after{right:-1px;bottom:-1px;border-left:0;border-top:0}" +
    ".cd .sc{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.05) 0 1px,transparent 1px 3px);animation:cdScan 6s linear infinite;pointer-events:none}" +
    ".cd .tp{position:relative;display:flex;align-items:center;gap:7px;font-size:9px;font-weight:700;letter-spacing:.28em;opacity:.9}" +
    ".cd .dt{width:6px;height:6px;border-radius:50%;background:var(--c);box-shadow:0 0 8px var(--c);animation:cdBlink 1s steps(2) infinite}" +
    ".cd .sy{margin-left:auto;opacity:.45;letter-spacing:.12em}" +
    ".cd .tm{position:relative;font-size:30px;font-weight:900;line-height:1.1;letter-spacing:.06em;margin-top:3px;text-shadow:0 0 10px var(--g),0 0 24px var(--g);font-variant-numeric:tabular-nums}" +
    ".cd .br{position:relative;height:3px;margin-top:6px;background:rgba(77,243,255,.14)}" +
    ".cd .br b{display:block;height:100%;width:100%;background:var(--c);box-shadow:0 0 8px var(--c);transition:width .25s linear}" +
    ".cd.low{--c:#ff3b5c;--g:rgba(255,59,92,.55);border-color:rgba(255,59,92,.45);animation:cdPulse 1s ease-in-out infinite}" +
    ".cd.low .br{background:rgba(255,59,92,.18)}" +
    ".cdb{position:fixed;inset:0;z-index:2147483001;display:none;flex-direction:column;align-items:center;justify-content:center;gap:6px;pointer-events:none;background:radial-gradient(circle at 50% 50%,rgba(255,59,92,.14),transparent 62%)}" +
    ".cdb.on{display:flex}" +
    ".cdb .n{font-size:clamp(110px,34vw,300px);font-weight:900;color:#ff3b5c;line-height:1;text-shadow:0 0 28px rgba(255,59,92,.8),0 0 80px rgba(255,59,92,.55)}" +
    ".cdb .n.pop{animation:cdPop .9s ease-out}" +
    ".cdb .l{font-size:clamp(10px,2.6vw,16px);letter-spacing:.5em;text-indent:.5em;color:#ff8da0;font-weight:700}" +
    ".cdd{position:fixed;inset:0;z-index:2147483002;display:none;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center;background:radial-gradient(circle at 50% 45%,#4a0612,#0a0206 72%)}" +
    ".cdd:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.35) 0 2px,transparent 2px 4px);pointer-events:none}" +
    ".cdd.on{display:flex;animation:cdFlash .6s steps(3)}" +
    ".cdd .go{position:relative;font-size:clamp(46px,16vw,160px);font-weight:900;letter-spacing:.05em;color:#fff;text-shadow:0 0 22px #ff2b4d,0 0 70px #ff2b4d;animation:cdShake .45s infinite}" +
    ".cdd .go:before,.cdd .go:after{content:attr(data-t);position:absolute;left:0;top:0;width:100%;height:100%}" +
    ".cdd .go:before{color:#4df3ff;text-shadow:none;clip-path:inset(0 0 58% 0);animation:cdG1 .8s infinite steps(2)}" +
    ".cdd .go:after{color:#ff2b4d;text-shadow:none;clip-path:inset(56% 0 0 0);animation:cdG2 .6s infinite steps(2)}" +
    ".cdd .sb{position:relative;font-size:clamp(10px,2.8vw,16px);letter-spacing:.42em;text-indent:.42em;color:#ff8da0;font-weight:700}" +
    "@keyframes cdScan{to{background-position:0 60px}}" +
    "@keyframes cdBlink{50%{opacity:.15}}" +
    "@keyframes cdPulse{50%{box-shadow:0 0 28px 0 var(--g),inset 0 0 18px -6px var(--g)}}" +
    "@keyframes cdPop{0%{transform:scale(1.5);opacity:.2}30%{opacity:1}100%{transform:scale(1);opacity:.85}}" +
    "@keyframes cdFlash{0%{background:#fff}50%{background:#ff2b4d}}" +
    "@keyframes cdShake{0%,100%{transform:translate(0)}25%{transform:translate(-5px,2px)}50%{transform:translate(4px,-3px)}75%{transform:translate(-3px,-2px)}}" +
    "@keyframes cdG1{0%{transform:translate(-6px,0)}50%{transform:translate(5px,-2px);clip-path:inset(20% 0 40% 0)}100%{transform:translate(-3px,1px)}}" +
    "@keyframes cdG2{0%{transform:translate(6px,0)}50%{transform:translate(-5px,2px);clip-path:inset(40% 0 20% 0)}100%{transform:translate(3px,-1px)}}" +
    "@media (prefers-reduced-motion:reduce){.cd,.cd *,.cdb *,.cdd,.cdd *{animation:none!important}}";

  /* ---------------- countdown ---------------- */
  var deadline = 0, dead = false, last = -1, lastTick = Date.now();
  var hud, tm, br, big, bigN, deadEl;

  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    e.className = cls;
    e.innerHTML = html;
    return e;
  }

  function build() {
    var st = document.createElement("style");
    st.textContent = CSS;
    document.head.appendChild(st);
    var fl = document.createElement("link");
    fl.rel = "stylesheet";
    fl.href = "https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&display=swap";
    document.head.appendChild(fl);

    hud = el("div", "cd", '<span class="sc"></span><div class="tp"><i class="dt"></i><span>UPDATE IN</span><span class="sy">SYS//01</span></div><div class="tm">20:00</div><div class="br"><b></b></div>');
    hud.setAttribute("role", "timer");
    hud.setAttribute("aria-live", "off");
    big = el("div", "cdb", '<div class="n"></div><div class="l">SYSTEM UPDATE IMMINENT</div>');
    big.setAttribute("aria-hidden", "true");
    deadEl = el("div", "cdd", '<div class="go" data-t="GET OUT">GET OUT</div><div class="sb">SESSION TERMINATED \u00b7 REBOOTING</div>');
    document.body.appendChild(hud);
    document.body.appendChild(big);
    document.body.appendChild(deadEl);
    tm = hud.querySelector(".tm");
    br = hud.querySelector(".br b");
    bigN = big.querySelector(".n");
  }

  function render(force) {
    var ms = Math.max(0, deadline - Date.now()), s = Math.ceil(ms / 1000);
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
    deadline = Date.now() + TOTAL;
    last = -1;
    render(true);
  }

  function die() {
    dead = true;
    want = false;
    hud.style.display = "none";
    big.classList.remove("on");
    deadEl.classList.add("on");
    fadeTo(0, 800, function () { audio.pause(); });
    setTimeout(function () { location.reload(); }, REBOOT_MS);
  }

  function tick() {
    var now = Date.now(), gap = now - lastTick;
    lastTick = now;
    if (dead || document.hidden) return;
    if (gap > 3000) { reset(); return; } // timers were frozen (sleep / background): treat as coming back
    if (now >= deadline) { die(); return; }
    render(false);
  }

  /* ---------------- hidden random music ---------------- */
  var audio = new Audio();
  audio.preload = "auto";
  audio.volume = 0;
  var bag = [], current = -1, failed = {}, want = true, started = false, resumeAfter = false, docs = [], fadeT;
  var EV = ["pointerdown", "click", "keydown", "touchend"];

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  // every song plays once (shuffled) before any song repeats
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
  function loadNext() {
    var i = nextIndex();
    if (i < 0) { want = false; detach(); return false; } // no working files: stay silent
    current = i;
    audio.src = TRACKS[i];
    return true;
  }
  function fadeTo(v, ms, done) {
    clearInterval(fadeT);
    var from = audio.volume, t0 = Date.now();
    fadeT = setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / ms);
      audio.volume = Math.max(0, Math.min(1, from + (v - from) * k));
      if (k === 1) { clearInterval(fadeT); if (done) done(); }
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
    started = true;
    detach();
    if (audio.volume < VOL && !fadeT) fadeTo(VOL, 1500);
    else if (audio.volume < VOL) fadeTo(VOL, 1500);
  });
  audio.addEventListener("ended", function () {
    if (loadNext()) audio.play().catch(function () {});
  });
  audio.addEventListener("error", function () {
    if (current < 0) return;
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
  function focusFrame() { try { if (window.CATSO_FRAME) window.CATSO_FRAME.contentWindow.focus(); } catch (e) {} }

  /* ---------------- start ---------------- */
  function init() {
    build();
    reset();
    setInterval(tick, 250);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { pauseMusic(); return; }
      reset();        // visitor came back: countdown starts over
      resumeMusic();
      focusFrame();
    });
    window.addEventListener("pageshow", function (e) { if (e.persisted) { reset(); resumeMusic(); } });
    attach(document);
    start();
  }

  window.CATSO = { attach: attach };
  if (document.body) init(); else document.addEventListener("DOMContentLoaded", init);
})();
