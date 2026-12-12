/* JUMPSCARES. Loaded after overlay.js.

   Files this uses (put them next to index.html, same names):
     jumpscaresound1.mp3 ... jumpscaresound4.mp3   (keeps counting up to 12 if you add more, no gaps)
     jumpscare1.png, jumpscare2.jpeg, ...           (jumpscare3 ... jumpscare12; .png .jpeg .jpg or .webp all work, no gaps)

   What plays when:
     - the timer hits 0 (GET OUT):  jumpscare2 picture + jumpscaresound1  (always these two)
     - at random, now and then:     any OTHER picture + any OTHER sound (shuffled, so nothing repeats until all were used)
   Change the numbers and timings below if you want. */
(function () {
  "use strict";
  var C = window.CATSO;
  if (!C) return;

  /* ---------- settings ---------- */
  var OUT_IMAGE = 2;                 // picture used when the timer hits 0
  var OUT_SOUND = 1;                 // sound used when the timer hits 0
  var FIRST_MIN = 3 * 60 * 1000;     // first random scare comes between 3 and 8 minutes after the page opens
  var FIRST_MAX = 8 * 60 * 1000;
  var NEXT_MIN = 5 * 60 * 1000;      // after that, one every 5 to 12 minutes (so it never feels constant)
  var NEXT_MAX = 12 * 60 * 1000;
  var SHOW_MS = 1400;                // how long a random scare picture stays
  var OUT_MS = 2600;                 // how long the GET OUT scare picture stays
  var EXTS = [".png", ".jpeg", ".jpg", ".webp"];
  var MAX = 12;                      // highest number it looks for

  var images = [], sounds = [];

  /* ---------- style ---------- */
  var st = document.createElement("style");
  st.textContent =
    ".cdj2{position:fixed;inset:0;z-index:2147483500;background:#000;display:flex;align-items:center;justify-content:center;pointer-events:none;animation:cdjShake .07s infinite}" +
    ".cdj2 img{width:100%;height:100%;object-fit:cover;animation:cdjZoom 2.6s ease-out forwards}" +
    "@keyframes cdjShake{0%{transform:translate(0,0)}25%{transform:translate(-7px,4px)}50%{transform:translate(6px,-5px)}75%{transform:translate(-4px,-3px)}100%{transform:translate(0,0)}}" +
    "@keyframes cdjZoom{from{transform:scale(1)}to{transform:scale(1.18)}}";
  document.head.appendChild(st);

  /* ---------- sound: Web Audio, so it still plays on phones after the first tap ---------- */
  var AC = window.AudioContext || window.webkitAudioContext, ctx = null;
  try { if (AC) ctx = new AC(); } catch (e) { ctx = null; }
  function unlock() {
    if (ctx && ctx.state !== "running") { var p = ctx.resume(); if (p && p.catch) p.catch(function () {}); }
  }
  ["pointerdown", "touchend", "click", "keydown"].forEach(function (n) { document.addEventListener(n, unlock, true); });

  function play(s) {
    if (!ctx || !s || ctx.state !== "running") return; // sound is still locked until the visitor has tapped once
    try {
      var src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = s.buf;
      g.gain.value = 1;
      src.connect(g);
      g.connect(ctx.destination);
      src.start(0);
    } catch (e) {}
  }

  /* ---------- find and preload everything that was uploaded ---------- */
  function tryImg(i, k, cb) {
    if (k >= EXTS.length) { cb(null); return; }
    var im = new Image(), src = "/jumpscare" + i + EXTS[k];
    im.onload = function () { if (im.naturalWidth > 0) cb({ n: i, src: src, img: im }); else tryImg(i, k + 1, cb); };
    im.onerror = function () { tryImg(i, k + 1, cb); };
    im.src = src;
  }
  function nextImg(i) {
    if (i > MAX) return;
    tryImg(i, 0, function (f) { if (f) { images.push(f); nextImg(i + 1); } });
  }
  function nextSound(i) {
    if (i > MAX || !ctx) return;
    fetch("/jumpscaresound" + i + ".mp3").then(function (r) {
      if (!r.ok) throw new Error("missing");
      return r.arrayBuffer();
    }).then(function (b) {
      return new Promise(function (res, rej) { ctx.decodeAudioData(b, res, rej); });
    }).then(function (buf) {
      sounds.push({ n: i, buf: buf });
      nextSound(i + 1);
    }).catch(function () { /* first number with no file: stop looking */ });
  }
  nextImg(1);
  nextSound(1);

  /* ---------- picking ---------- */
  function find(list, n) {
    for (var i = 0; i < list.length; i++) if (list[i].n === n) return list[i];
    return null;
  }
  // random picks never include the GET OUT picture / sound, and nothing repeats until all have been used
  function picker(getList, skipN) {
    var bag = [], lastN = -1;
    return function () {
      var list = getList(), all = list.filter(function (x) { return x.n !== skipN; });
      if (!all.length) all = list.slice();
      if (!all.length) return null;
      bag = bag.filter(function (x) { return all.indexOf(x) >= 0; });
      if (!bag.length) {
        bag = all.slice().sort(function () { return Math.random() - 0.5; });
        if (bag.length > 1 && bag[0].n === lastN) bag.push(bag.shift());
      }
      var it = bag.shift();
      lastN = it.n;
      return it;
    };
  }
  var pickImg = picker(function () { return images; }, OUT_IMAGE);
  var pickSnd = picker(function () { return sounds; }, OUT_SOUND);

  /* ---------- the scare ---------- */
  function show(item, ms) {
    if (!item) return;
    var box = document.createElement("div"), im = document.createElement("img");
    box.className = "cdj2";
    im.src = item.src;
    im.alt = "";
    box.appendChild(im);
    document.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, ms);
  }
  // kind: "out" = the GET OUT scare, anything else = a random one
  function scare(kind) {
    var out = kind === "out";
    var img = out ? (find(images, OUT_IMAGE) || pickImg()) : pickImg();
    var snd = out ? (find(sounds, OUT_SOUND) || pickSnd()) : pickSnd();
    if (!img && !snd) { if (C.placeholder) C.placeholder(); return; } // nothing uploaded yet
    unlock();
    show(img, out ? OUT_MS : SHOW_MS);
    play(snd);
    C.log("scare " + (out ? "OUT" : "random") + ": picture " + (img ? img.n : "-") + ", sound " + (snd ? snd.n : "-"));
  }
  C.jumpscare = scare;
  C.jsInfo = function () { return images.length + " pic \u00b7 " + sounds.length + " snd" + (ctx && ctx.state !== "running" ? " \u00b7 sound locked" : ""); };

  /* ---------- random scares, not too often ---------- */
  function randomScare() {
    if (document.hidden || (C.busy && C.busy())) return; // never while the tab is hidden, GET OUT is showing, or a menu is open
    scare("rand");
  }
  function schedule(min, max) {
    setTimeout(function () { randomScare(); schedule(NEXT_MIN, NEXT_MAX); }, min + Math.random() * (max - min));
  }
  schedule(FIRST_MIN, FIRST_MAX);
})();
