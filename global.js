/* GLOBAL DEBUG: lets the debug menu control EVERYONE who has the site open, live.
   How it works:
   - every visitor's page listens to a private channel (a secret topic on ntfy.sh, a free public message relay)
   - a command is only obeyed if it carries a valid digital signature (ECDSA P-256) made with the ADMIN KEY
   - the ADMIN KEY is not in this code (only the matching public key is), so nobody else can send commands
   Use it: open the debug menu, paste the admin key once per device, press SAVE KEY,
   then switch SEND TO EVERYONE to ON. Every menu button now runs on every open page. */
(function () {
  "use strict";
  var TOPIC = "catso-22a93e903ee03eb500675131";   // secret channel name
  var BASE = "https://ntfy.sh/";
  var PUB = { kty: "EC", crv: "P-256", x: "tHchdhevwP9DF4pFUKundvVfnZW5354JJdail3mPocg", y: "XfmGAp_vnyrD8WTMF9vfA8ihUEIwxoIToVINKgVLqrw" };
  var STORE = "catso-admin-key";
  var ALG = { name: "ECDSA", namedCurve: "P-256" }, SIG = { name: "ECDSA", hash: "SHA-256" };

  if (!window.crypto || !crypto.subtle || !window.EventSource || !window.fetch) return; // very old browser: no global mode

  var C, live = false, globalOn = false, priv = null, pub = null, seen = {}, es = null, enc = new TextEncoder();

  function toB64(buf) {
    var s = "", b = new Uint8Array(buf);
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s);
  }
  function fromB64(s) {
    var bin = atob(s), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }

  /* ---------- receiving: every visitor ---------- */
  function handle(ev) {
    try {
      var d = JSON.parse(ev.data);
      if (d.event !== "message" || !d.message) return;
      var m = JSON.parse(d.message);
      if (!m || typeof m.p !== "string" || typeof m.s !== "string") return;
      var cmd = JSON.parse(m.p);
      if (!cmd || !cmd.id || seen[cmd.id] || typeof cmd.a !== "string") return;
      if (Math.abs((d.time || 0) * 1000 - cmd.ts) > 90000) return; // stale or replayed command
      crypto.subtle.verify(SIG, pub, fromB64(m.s), enc.encode(m.p)).then(function (ok) {
        if (!ok || seen[cmd.id]) return; // forged commands are ignored
        seen[cmd.id] = 1;
        C.log("global: " + cmd.a);
        C.run(cmd.a, cmd.v);
      }).catch(function () {});
    } catch (e) { /* ignore anything that is not a proper command */ }
  }
  function connect() {
    try { es = new EventSource(BASE + TOPIC + "/sse"); } catch (e) { setTimeout(connect, 5000); return; }
    es.onopen = function () { live = true; };
    es.onmessage = handle;
    es.onerror = function () {
      live = false;
      if (es.readyState === 2) { es.close(); setTimeout(connect, 4000); } // closed for good: reconnect by hand
    };
  }

  /* ---------- sending: admin only ---------- */
  function send(a, v) {
    var payload = JSON.stringify({ a: a, v: v === undefined ? null : v, ts: Date.now(), id: Math.random().toString(36).slice(2) + Date.now().toString(36) });
    return crypto.subtle.sign(SIG, priv, enc.encode(payload)).then(function (sig) {
      return fetch(BASE + TOPIC, { method: "POST", body: JSON.stringify({ p: payload, s: toB64(sig) }) });
    }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); });
  }
  function loadKey() {
    var raw = null;
    try { raw = localStorage.getItem(STORE); } catch (e) {}
    if (!raw) return;
    crypto.subtle.importKey("jwk", JSON.parse(raw), ALG, false, ["sign"]).then(function (k) { priv = k; }).catch(function () { priv = null; });
  }
  function saveKey(text) {
    var jwk;
    try { jwk = JSON.parse(text); } catch (e) { C.log("key is not valid JSON"); return; }
    if (!jwk || !jwk.d) { C.log("that is not a private admin key"); return; }
    crypto.subtle.importKey("jwk", jwk, ALG, false, ["sign"]).then(function (k) {
      priv = k;
      try { localStorage.setItem(STORE, JSON.stringify(jwk)); } catch (e) {}
      C.log("admin key saved");
    }).catch(function () { C.log("admin key rejected"); });
  }

  /* ---------- menu section ---------- */
  function ui() {
    var st = document.createElement("style");
    st.textContent = ".dbg textarea{width:100%;min-height:46px;resize:vertical;margin:6px 0 0;padding:6px;background:rgba(0,0,0,.45);color:#8fdcea;border:1px solid rgba(77,243,255,.35);font:500 10px/1.4 ui-monospace,Menlo,Consolas,monospace}" +
      ".dbg button.g-on{background:#ff3b5c;color:#fff;border-color:#ff3b5c}";
    document.head.appendChild(st);

    var box = document.createElement("div");
    box.innerHTML =
      '<div class="sec">GLOBAL<span class="g-st"></span></div>' +
      '<div class="r"><button type="button" class="g-send" data-g="send">SEND TO EVERYONE: OFF</button></div>' +
      '<textarea class="g-key" rows="2" placeholder="paste admin key here (once per device)" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea>' +
      '<div class="r"><button type="button" data-g="save">SAVE KEY</button><button type="button" data-g="clear">REMOVE KEY</button></div>';
    var hd = C.dbg.querySelector(".hd");
    hd.parentNode.insertBefore(box, hd.nextSibling);

    var stEl = box.querySelector(".g-st"), sendBtn = box.querySelector(".g-send"), keyEl = box.querySelector(".g-key");
    box.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button") : null;
      if (!b) return;
      var g = b.getAttribute("data-g");
      if (g === "send") {
        if (!priv && !globalOn) { C.log("paste the admin key and press SAVE KEY first"); return; }
        globalOn = !globalOn;
        C.log(globalOn ? "GLOBAL ON: buttons now affect everyone" : "global off: buttons affect only this device");
      } else if (g === "save") {
        if (keyEl.value.trim()) { saveKey(keyEl.value.trim()); keyEl.value = ""; }
      } else if (g === "clear") {
        priv = null; globalOn = false;
        try { localStorage.removeItem(STORE); } catch (err) {}
        C.log("admin key removed from this device");
      }
    });
    setInterval(function () {
      if (!C.dbg.classList.contains("on")) return;
      stEl.textContent = (live ? "LIVE" : "OFFLINE") + " \u00b7 " + (priv ? "KEY OK" : "NO KEY");
      sendBtn.textContent = "SEND TO EVERYONE: " + (globalOn ? "ON" : "OFF");
      sendBtn.classList.toggle("g-on", globalOn);
    }, 400);
  }

  // the debug menu calls CATSO.act(...): in global mode it sends the signed command instead of running it only here.
  // Everyone (including this device) then runs it when the command comes back through the channel.
  function hook() {
    C.act = function (a, v) {
      if (globalOn && priv) {
        if (!live) { C.log("global channel offline: ran only here"); C.run(a, v); return; }
        send(a, v).then(function () { C.log("sent to everyone: " + a); }).catch(function (e) {
          C.log("send failed (" + (e && e.message) + "): ran only here");
          C.run(a, v);
        });
        return;
      }
      C.run(a, v);
    };
  }

  function go() {
    C = window.CATSO;
    if (!C || !C.dbg) { setTimeout(go, 100); return; } // wait until overlay.js has built the page
    crypto.subtle.importKey("jwk", PUB, ALG, false, ["verify"]).then(function (k) {
      pub = k;
      ui();
      hook();
      loadKey();
      connect();
    }).catch(function () {});
  }
  go();
})();
