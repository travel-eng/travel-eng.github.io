// 📻 듣기만 하기: 배운 단어·문장을 자동으로 계속 들려주기 (영어 → 영어 천천히, 뜻은 화면에만)
// 오늘 배운 것 먼저, 그다음 예전 것을 섞어서. 하루 5분 들으면 그날 도장.
(function () {
  var TE = window.TE, $ = TE.$, esc = TE.esc, state = TE.state;
  var GOAL = 300; // 5분
  var synth = window.speechSynthesis;
  if (!$("lsnMain")) return;

  function rec() { var k = TE.dateKey(); return state.cal[k] = state.cal[k] || {}; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---------- 들을 거리 모으기 (배운 것만) ----------
  function build(mode) {
    var today = TE.dateKey(), R = state.cal[today] || {}, W = window.WORDS || [];
    var seen = {}, first = [], rest = [];
    function put(list, en, ko) { if (!en || seen[en]) return; seen[en] = true; list.push({ en: en, ko: ko || "" }); }
    var wantW = mode !== "s", wantS = mode !== "w";
    // 오늘 것
    if (wantS) {
      ((state.daily[today] || {}).ids || []).forEach(function (id) { var s = TE.byId(id); if (s) put(first, s.en, s.ko); });
      var G = window.GROW, b = state.blk;
      if (G && b && b.date === today && G[b.chain]) G[b.chain].slice(0, Math.max(b.pos, 0)).forEach(function (x) { put(first, x[0], x[1]); });
    }
    if (wantW) (R.words || []).concat(R.rev || []).forEach(function (i) { var w = W[i]; if (w) put(first, w.en, w.ko); });
    // 예전 것
    if (wantS) {
      Object.keys(state.sentOk || {}).concat(Object.keys(state.sRev || {})).forEach(function (id) { var s = TE.byId(id); if (s) put(rest, s.en, s.ko); });
      Object.keys(state.daily || {}).forEach(function (k) { (state.daily[k].ids || []).forEach(function (id) { var s = TE.byId(id); if (s && state.daily[k].done) put(rest, s.en, s.ko); }); });
      var G2 = window.GROW, n = Math.min(state.blkN || 0, G2 ? G2.length : 0);
      for (var c = 0; c < n; c++) if (!(state.blk && state.blk.chain === c && state.blk.date === today)) G2[c].forEach(function (x) { put(rest, x[0], x[1]); });
    }
    if (wantW) Object.keys(state.learned || {}).forEach(function (i) { var w = W[+i]; if (w) put(rest, w.en, w.ko); });
    var list = first.concat(shuffle(rest));
    // 아직 배운 게 거의 없으면 쉬운 것으로 채우기
    if (list.length < 5) {
      if (wantW) W.slice(0, 10).forEach(function (w) { put(list, w.en, w.ko); });
      if (wantS) TE.allSentences().filter(function (s) { return s.level === 1 && s.cat !== "mine"; }).slice(0, 10).forEach(function (s) { put(list, s.en, s.ko); });
    }
    return { list: list, todayN: first.length };
  }

  // ---------- 재생 ----------
  var P = { on: false, i: 0, list: [], todayN: 0, step: 0, tok: 0 };
  var lock = null;
  function voice(re) {
    var vs = synth ? synth.getVoices() : [];
    var m = vs.filter(function (v) { return re.test(v.lang); });
    if (re.source.indexOf("en") >= 0) return m.filter(function (v) { return v.name === state.voice; })[0] || m.filter(function (v) { return /en[-_]US/i.test(v.lang); })[0] || m[0];
    return m[0];
  }
  function say(text, lang, rate, done) {
    var tok = ++P.tok, fired = false;
    function next() { if (fired || tok !== P.tok) return; fired = true; done(); }
    var u = new SpeechSynthesisUtterance(text);
    var v = voice(lang === "ko" ? /^ko/i : /^en[-_]/i);
    u.lang = lang === "ko" ? "ko-KR" : "en-US"; if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = rate;
    // 끝나고 따라 말할 틈 (문장이 길수록 조금 더 길게)
    var gap = lang === "ko" ? 700 : 1200 + text.length * 70;
    u.onend = function () { setTimeout(next, gap); };
    u.onerror = function () { setTimeout(next, 300); };
    synth.speak(u);
    // 끝 신호가 안 오는 폰을 위해 시간 넘으면 다음으로
    setTimeout(next, gap + 2500 + text.length * (lang === "ko" ? 260 : 160) / rate);
  }
  function play() {
    if (!P.on) return;
    if (P.i >= P.list.length) { var b = build(state.lsnMode || "m"); P.list = b.list.slice(b.todayN).length ? shuffle(b.list) : b.list; P.i = 0; }
    var it = P.list[P.i];
    show();
    // 2026-12-07: 한국어 뜻은 소리로 안 읽고 화면에만 (영어 → 영어 천천히)
    var steps = [[it.en, "en", 1.0], [it.en, "en", 1.0]]; // 같은 원어민 속도로 두 번, 사이사이 따라 말할 틈
    (function run(k) {
      if (!P.on) return;
      if (k >= steps.length) { P.i++; setTimeout(play, 600); return; }
      P.step = k; show();
      say(steps[k][0], steps[k][1], steps[k][2], function () { run(k + 1); });
    })(0);
  }
  function start() {
    if (!synth) { $("lsnNow").innerHTML = '<div class="result info">이 브라우저는 읽어주기를 지원하지 않아요. 크롬에서 열어 주세요.</div>'; return; }
    var b = build(state.lsnMode || "m");
    P.list = b.list; P.todayN = b.todayN; P.i = 0; P.on = true;
    synth.cancel();
    try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (l) { lock = l; }).catch(function () {}); } catch (e) {}
    render(); setTimeout(play, 150);
  }
  function stop() {
    P.on = false; P.tok++; if (synth) synth.cancel();
    try { if (lock) lock.release(); } catch (e) {} lock = null;
    render();
  }
  function skip() { if (!P.on) return; P.tok++; synth.cancel(); P.i++; setTimeout(play, 200); }

  // 들은 시간 세기 (재생 중이고 화면이 보일 때만)
  var tick = 0;
  setInterval(function () {
    if (!P.on || document.hidden) return;
    var r = rec(); var before = r.lsn || 0; r.lsn = before + 1; tick++;
    if (tick % 5 === 0) TE.save();
    if (before < GOAL && r.lsn >= GOAL) { TE.save(); if (TE.checkDay) TE.checkDay(); }
    var t = $("lsnTime"); if (t) t.innerHTML = timeText();
  }, 1000);
  document.addEventListener("visibilitychange", function () { if (document.hidden && P.on) { TE.save(); } else if (!document.hidden && P.on && lock === null && navigator.wakeLock) { navigator.wakeLock.request("screen").then(function (l) { lock = l; }).catch(function () {}); } });

  function mmss(s) { return Math.floor(s / 60) + "분 " + ("0" + (s % 60)).slice(-2) + "초"; }
  function timeText() {
    var s = rec().lsn || 0;
    return "오늘 들은 시간 <b>" + mmss(s) + "</b>" + (s >= GOAL ? " · ✅ 5분 채웠어요!" : " / 5분 · 채우면 도장 💮");
  }
  TE.lsnMinutes = function (key) { var r = state.cal[key || TE.dateKey()] || {}; return Math.floor((r.lsn || 0) / 60); };

  // ---------- 화면 ----------
  function show() {
    var box = $("lsnNow"); if (!box) return;
    if (!P.on) { box.innerHTML = '<div class="small">▶ 시작을 누르면 배운 단어와 문장을 계속 들려줘요. 화면은 안 봐도 돼요.</div>'; return; }
    var it = P.list[P.i]; if (!it) return;
    box.innerHTML = '<div class="lsn-en">' + esc(it.en) + "</div>" +
      '<div class="lsn-ko">' + esc(it.ko) + "</div>" +
      '<div class="small">' + (P.i < P.todayN ? "⭐ 오늘 배운 것 · " : "") + ["🔊 듣고 따라 말해요", "🔊 한 번 더, 따라 말해요"][P.step] + "</div>";
  }
  function render() {
    var m = state.lsnMode || "m";
    $("lsnMain").innerHTML =
      '<div class="subhead"><button class="back" data-lb="todo">◀ 할 일</button><div class="label" style="margin:0">📻 듣기만 하기</div></div>' +
      '<div class="seg mini" id="lsnSeg"><button data-m="w"' + (m === "w" ? ' class="on"' : "") + '>단어만</button><button data-m="s"' + (m === "s" ? ' class="on"' : "") + '>문장만</button><button data-m="m"' + (m === "m" ? ' class="on"' : "") + ">섞어서</button></div>" +
      '<div id="lsnNow" class="lsn-now"></div>' +
      '<div class="row">' + (P.on ? '<button class="big" id="lsnStop">⏸ 멈춤</button><button class="big" id="lsnSkip">⏭ 다음</button>' : '<button class="big primary" id="lsnStart">▶ 시작</button>') + "</div>" +
      '<div class="small" id="lsnTime">' + timeText() + "</div>" +
      '<div class="small" style="margin-top:4px">같은 원어민 속도로 두 번 들려주고, 사이마다 따라 말할 틈이 있어요. 뜻은 화면에만 나와요. 오늘 배운 것이 먼저 나오고, 그다음 예전에 배운 것이 섞여 나와요. 소리를 듣는 동안 화면이 꺼지지 않게 해 둬요.</div>';
    show();
    Array.prototype.forEach.call($("lsnMain").querySelectorAll("[data-lb]"), function (b) { b.onclick = function () { stop(); TE.showTab("todo"); }; });
    Array.prototype.forEach.call($("lsnSeg").querySelectorAll("button"), function (b) {
      b.onclick = function () { state.lsnMode = b.dataset.m; TE.save(); var was = P.on; if (was) { P.tok++; synth.cancel(); } render(); if (was) start(); };
    });
    if (P.on) { $("lsnStop").onclick = stop; $("lsnSkip").onclick = skip; }
    else $("lsnStart").onclick = start;
  }
  TE.renderLsn = render;
  TE.stopLsn = function () { if (P.on) stop(); };
  if (TE.renderTodo) TE.renderTodo();
})();
