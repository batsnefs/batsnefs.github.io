/* GLOBAL CONTROL + PUBLIC CHAT.
   Global control: the debug menu can control EVERYONE who has the site open, live.
   - every visitor's page listens to a private channel (a secret topic on ntfy.sh, a free public message relay)
   - a command is only obeyed if it carries a valid digital signature (ECDSA P-256) made with the ADMIN KEY
   - the ADMIN KEY is not in this code (only the matching public key is), so nobody else can send commands
   Public chat: the admin switches it on or off for everyone (a signed command). While it is on, every visitor sees
   a small chat box. Messages go through a second (public) topic. Messages signed with the admin key show up as THE HOST. */
(function () {
  "use strict";
  var TOPIC = "catso-22a93e903ee03eb500675131";   // secret control channel
  var CHAT = TOPIC + "-chat";                      // chat channel
  var BASE = "https://ntfy.sh/";
  var PUB = { kty: "EC", crv: "P-256", x: "tHchdhevwP9DF4pFUKundvVfnZW5354JJdail3mPocg", y: "XfmGAp_vnyrD8WTMF9vfA8ihUEIwxoIToVINKgVLqrw" };
  var STORE = "catso-admin-key", NAMEKEY = "catso-name";
  var ALG = { name: "ECDSA", namedCurve: "P-256" }, SIG = { name: "ECDSA", hash: "SHA-256" };

  if (!window.crypto || !crypto.subtle || !window.EventSource || !window.fetch) return; // very old browser: no global mode

  var C, live = false, globalOn = false, priv = null, pub = null, seen = {}, es = null, enc = new TextEncoder();
  var chatOn = false, chatTs = 0, chatEs = null, chatSeen = {}, chatBox = null, lastSent = 0, name = null;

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
  function clean(s, n) { return String(s == null ? "" : s).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n); }

  /* ---------- receiving commands: every visitor ---------- */
  // replay = true while reading the channel's history (only the chat on/off state is restored from it)
  function process(d, replay) {
    try {
      if (d.event !== "message" || !d.message) return;
      var m = JSON.parse(d.message);
      if (!m || typeof m.p !== "string" || typeof m.s !== "string") return;
      var cmd = JSON.parse(m.p);
      if (!cmd || !cmd.id || typeof cmd.a !== "string" || seen[cmd.id]) return;
      var isState = cmd.a === "chat";
      if (isState) { if (!(cmd.ts > chatTs)) return; }                           // only newer chat on/off commands count
      else {
        if (replay) return;
        if (Math.abs((d.time || 0) * 1000 - cmd.ts) > 90000) return;              // stale or replayed command
      }
      crypto.subtle.verify(SIG, pub, fromB64(m.s), enc.encode(m.p)).then(function (ok) {
        if (!ok || seen[cmd.id]) return;                                          // forged commands are ignored
        if (isState && !(cmd.ts > chatTs)) return;
        seen[cmd.id] = 1;
        if (isState) chatTs = cmd.ts;
        C.log("global: " + cmd.a);
        C.run(cmd.a, cmd.v);
      }).catch(function () {});
    } catch (e) { /* ignore anything that is not a proper command */ }
  }
  function connect() {
    try { es = new EventSource(BASE + TOPIC + "/sse"); } catch (e) { setTimeout(connect, 5000); return; }
    es.onopen = function () { live = true; };
    es.onmessage = function (ev) { try { process(JSON.parse(ev.data), false); } catch (e) {} };
    es.onerror = function () {
      live = false;
      if (es.readyState === 2) { es.close(); setTimeout(connect, 4000); } // closed for good: reconnect by hand
    };
  }
  // a visitor who arrives later still learns whether the chat is currently on
  function bootstrap() {
    fetch(BASE + TOPIC + "/json?poll=1&since=all").then(function (r) { return r.text(); }).then(function (t) {
      t.split("\n").forEach(function (l) {
        if (!l.trim()) return;
        try { process(JSON.parse(l), true); } catch (e) {}
      });
    }).catch(function () {});
  }

  /* ---------- sending: admin only ---------- */
  function sign(text) { return crypto.subtle.sign(SIG, priv, enc.encode(text)).then(toB64); }
  function send(a, v) {
    var payload = JSON.stringify({ a: a, v: v === undefined ? null : v, ts: Date.now(), id: Math.random().toString(36).slice(2) + Date.now().toString(36) });
    return sign(payload).then(function (s) {
      return fetch(BASE + TOPIC, { method: "POST", body: JSON.stringify({ p: payload, s: s }) });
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

  /* ---------- public chat ---------- */
  function myName() {
    if (name) return name;
    try { name = localStorage.getItem(NAMEKEY); } catch (e) {}
    if (!name) name = "guest" + Math.floor(1000 + Math.random() * 9000);
    return name;
  }
  function addLine(n, t, adm) {
    var list = chatBox.querySelector(".cl"), row = document.createElement("div"), a = document.createElement("span"), b = document.createElement("span");
    row.className = "cr" + (adm ? " adm" : "");
    a.className = "cn";
    a.textContent = (adm ? "THE HOST" : n) + ":";
    b.className = "ct";
    b.textContent = t;
    row.appendChild(a);
    row.appendChild(b);
    list.appendChild(row);
    while (list.childNodes.length > 40) list.removeChild(list.firstChild);
    list.scrollTop = list.scrollHeight;
  }
  function chatMsg(ev) {
    try {
      var d = JSON.parse(ev.data);
      if (d.event !== "message" || !d.message) return;
      var body = JSON.parse(d.message), p = JSON.parse(body.p);
      var id = clean(p.id, 40), n = clean(p.n, 20), t = clean(p.t, 200);
      if (!id || !t || chatSeen[id]) return;
      chatSeen[id] = 1;
      if (typeof body.s === "string") {
        crypto.subtle.verify(SIG, pub, fromB64(body.s), enc.encode(body.p)).then(function (ok) { addLine(n || "?", t, !!ok); }).catch(function () { addLine(n || "?", t, false); });
      } else addLine(n || "?", t, false);
    } catch (e) { /* ignore junk */ }
  }
  function connectChat() {
    if (chatEs) return;
    try { chatEs = new EventSource(BASE + CHAT + "/sse"); } catch (e) { chatEs = null; return; }
    chatEs.onmessage = chatMsg;
    chatEs.onerror = function () {
      if (chatEs && chatEs.readyState === 2) { chatEs.close(); chatEs = null; if (chatOn) setTimeout(connectChat, 4000); }
    };
  }
  function setChat(on) {
    chatOn = !!on;
    chatBox.classList.toggle("on", chatOn);
    if (chatOn) connectChat();
    else if (chatEs) { chatEs.close(); chatEs = null; }
    C.log("public chat " + (chatOn ? "ON" : "OFF"));
  }
  function sendChat() {
    var input = chatBox.querySelector(".ci"), text = clean(input.value, 200);
    if (!text) return;
    if (text.indexOf("/nick ") === 0) {
      name = clean(text.slice(6), 20) || myName();
      try { localStorage.setItem(NAMEKEY, name); } catch (e) {}
      input.value = "";
      addLine("system", "you are now " + name, false);
      return;
    }
    var now = Date.now();
    if (now - lastSent < 1500) return; // slow down a little
    lastSent = now;
    var payload = JSON.stringify({ n: myName(), t: text, ts: now, id: Math.random().toString(36).slice(2) + now.toString(36) });
    var post = function (s) {
      var body = { p: payload };
      if (s) body.s = s;
      return fetch(BASE + CHAT, { method: "POST", body: JSON.stringify(body) });
    };
    input.value = "";
    (priv ? sign(payload).then(post) : post(null)).catch(function () { addLine("system", "message not sent", false); });
  }
  function chatUI() {
    var st = document.createElement("style");
    st.textContent =
      ".cdc{position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(94vw,420px);z-index:2147483200;display:none;font-family:'Special Elite','Courier New',monospace;color:#d3c7ad;background:rgba(6,0,0,.84);border:1px solid #4d0a0a;box-shadow:0 0 28px -6px rgba(150,0,0,.6)}" +
      ".cdc.on{display:block}" +
      ".cdc .cl{max-height:130px;overflow:auto;padding:8px 10px;font-size:12px;line-height:1.4;word-break:break-word;-webkit-overflow-scrolling:touch}" +
      ".cdc .cn{color:#8f1d1d;margin-right:6px}" +
      ".cdc .adm .cn{color:#ff2a2a;text-shadow:0 0 8px #a00000}.cdc .adm .ct{color:#ff6a6a}" +
      ".cdc .cf{display:flex;border-top:1px solid #3a0808}" +
      ".cdc input{flex:1;min-width:0;background:transparent;border:0;outline:0;color:#e6dcc4;padding:9px 10px;font:inherit;font-size:16px}" +
      ".cdc button{background:#2a0000;border:0;border-left:1px solid #3a0808;color:#c40000;padding:0 14px;font:inherit;cursor:pointer}" +
      ".dbg input[type=text]{width:100%;margin:6px 0 0;padding:8px;background:rgba(0,0,0,.55);color:#e6dcc4;border:1px solid #5a0b0b;font:inherit;font-size:13px;outline:0}" +
      ".dbg textarea{width:100%;min-height:46px;resize:vertical;margin:6px 0 0;padding:6px;background:rgba(0,0,0,.55);color:#a89d86;border:1px solid #5a0b0b;font:500 10px/1.4 ui-monospace,Menlo,Consolas,monospace}";
    document.head.appendChild(st);
    chatBox = document.createElement("div");
    chatBox.className = "cdc";
    chatBox.innerHTML = '<div class="cl"></div><div class="cf"><input class="ci" type="text" maxlength="200" placeholder="say something..." autocomplete="off" autocapitalize="off"><button type="button" class="cs">SEND</button></div>';
    document.body.appendChild(chatBox);
    chatBox.querySelector(".cs").addEventListener("click", sendChat);
    chatBox.querySelector(".ci").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); sendChat(); } });
  }

  /* ---------- debug menu section ---------- */
  function ui() {
    var box = document.createElement("div");
    box.innerHTML =
      '<div class="sec">GLOBAL<span class="g-st"></span></div>' +
      '<div class="r"><button type="button" class="g-send" data-g="send">SEND TO EVERYONE: OFF</button></div>' +
      '<textarea class="g-key" rows="2" placeholder="paste admin key here (once per device)" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea>' +
      '<div class="r"><button type="button" data-g="save">SAVE KEY</button><button type="button" data-g="clear">REMOVE KEY</button></div>' +
      '<div class="sec">MESSAGE<span>shown on every screen</span></div>' +
      '<input class="g-msg" type="text" maxlength="200" placeholder="type a message..." autocomplete="off" autocapitalize="off">' +
      '<div class="r"><button type="button" class="w" data-g="msg">SEND MESSAGE</button></div>' +
      '<div class="sec">PUBLIC CHAT<span>for everyone</span></div>' +
      '<div class="r"><button type="button" class="g-chat" data-g="chat">PUBLIC CHAT: OFF</button></div>';
    var hd = C.dbg.querySelector(".hd");
    hd.parentNode.insertBefore(box, hd.nextSibling);

    var stEl = box.querySelector(".g-st"), sendBtn = box.querySelector(".g-send"), keyEl = box.querySelector(".g-key");
    var msgEl = box.querySelector(".g-msg"), chatBtn = box.querySelector(".g-chat");
    function sendMsg() {
      var t = clean(msgEl.value, 200);
      if (!t) return;
      C.act("msg", t);
      msgEl.value = "";
    }
    msgEl.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); sendMsg(); } });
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
      } else if (g === "msg") {
        sendMsg();
      } else if (g === "chat") {
        C.act("chat", chatOn ? "off" : "on");
      }
    });
    setInterval(function () {
      if (!C.dbg.classList.contains("on")) return;
      stEl.textContent = (live ? "LIVE" : "OFFLINE") + " \u00b7 " + (priv ? "KEY OK" : "NO KEY");
      sendBtn.textContent = "SEND TO EVERYONE: " + (globalOn ? "ON" : "OFF");
      sendBtn.classList.toggle("on", globalOn);
      chatBtn.textContent = "PUBLIC CHAT: " + (chatOn ? "ON" : "OFF");
      chatBtn.classList.toggle("on", chatOn);
    }, 400);
  }

  // the menus call CATSO.act(...): in global mode it sends the signed command instead of running it only here.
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
    C.isGlobal = function () { return globalOn && !!priv; };
    C.ext.chat = function (v) { setChat(v === "on" || v === true); };
  }

  function go() {
    C = window.CATSO;
    if (!C || !C.dbg) { setTimeout(go, 100); return; } // wait until overlay.js has built the page
    crypto.subtle.importKey("jwk", PUB, ALG, false, ["verify"]).then(function (k) {
      pub = k;
      chatUI();
      ui();
      hook();
      loadKey();
      connect();
      bootstrap();
    }).catch(function () {});
  }
  go();
})();
