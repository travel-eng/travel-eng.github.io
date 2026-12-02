// 🧩 빈칸 채워 말하기: 문장 틀은 그대로, 빈칸에 아는 단어만 바꿔 넣어 말하기
// 한 틀로 여러 번 말하면 틀이 입에 붙어요. (말하기 탭 안의 세 번째 모드)
window.FILLS = [
  { f: "Can I have ___?", fk: "~ 주시겠어요? / ~ 주세요", items: [
    ["the bill", "계산서", "계산서 주세요."], ["some water", "물", "물 좀 주세요."], ["the menu", "메뉴판", "메뉴판 주세요."], ["a receipt", "영수증", "영수증 주세요."], ["a map", "지도", "지도 하나 주세요."]] },
  { f: "Where is the ___?", fk: "~는 어디예요?", items: [
    ["restroom", "화장실", "화장실이 어디예요?"], ["exit", "출구", "출구가 어디예요?"], ["station", "역", "역이 어디예요?"], ["elevator", "엘리베이터", "엘리베이터가 어디예요?"], ["pharmacy", "약국", "약국이 어디예요?"]] },
  { f: "Do you have ___?", fk: "~ 있어요?", items: [
    ["a bigger size", "더 큰 사이즈", "더 큰 사이즈 있어요?"], ["a room", "방", "방 있어요?"], ["a map", "지도", "지도 있어요?"], ["an umbrella", "우산", "우산 있어요?"], ["a charger", "충전기", "충전기 있어요?"]] },
  { f: "I'd like ___, please.", fk: "~ 주세요 (공손하게)", items: [
    ["a coffee", "커피", "커피 한 잔 주세요."], ["a window seat", "창가 자리", "창가 자리로 주세요."], ["two tickets", "표 두 장", "표 두 장 주세요."], ["some tea", "차", "차 좀 주세요."]] },
  { f: "How much is ___?", fk: "~ 얼마예요?", items: [
    ["this", "이거", "이거 얼마예요?"], ["the ticket", "표", "표가 얼마예요?"], ["the room", "방", "방이 얼마예요?"], ["a taxi to the airport", "공항까지 택시", "공항까지 택시 얼마예요?"]] },
  { f: "How do I get to the ___?", fk: "~에 어떻게 가요?", items: [
    ["airport", "공항", "공항에 어떻게 가요?"], ["hotel", "호텔", "호텔에 어떻게 가요?"], ["beach", "해변", "해변에 어떻게 가요?"], ["museum", "박물관", "박물관에 어떻게 가요?"]] },
  { f: "What time is ___?", fk: "~는 몇 시예요?", items: [
    ["breakfast", "아침 식사", "아침 식사는 몇 시예요?"], ["check-in", "체크인", "체크인은 몇 시예요?"], ["checkout", "체크아웃", "체크아웃은 몇 시예요?"], ["the last bus", "막차(마지막 버스)", "마지막 버스는 몇 시예요?"]] },
  { f: "Could you ___?", fk: "~해 주시겠어요?", items: [
    ["help me", "저를 도와", "저 좀 도와주시겠어요?"], ["say that again", "다시 말해", "다시 말해 주시겠어요?"], ["take a photo", "사진을 찍어", "사진 좀 찍어 주시겠어요?"], ["speak slowly", "천천히 말해", "천천히 말해 주시겠어요?"]] },
  { f: "Is ___ included?", fk: "~ 포함인가요?", items: [
    ["breakfast", "아침 식사", "아침 식사 포함인가요?"], ["tax", "세금", "세금 포함인가요?"], ["the tip", "팁", "팁 포함인가요?"]] },
  { f: "Here is my ___.", fk: "여기 제 ~ 있어요.", items: [
    ["passport", "여권", "여기 제 여권이요."], ["ticket", "표", "여기 제 표요."], ["key", "열쇠", "여기 제 열쇠요."]] },
  { f: "Where can I buy ___?", fk: "어디서 ~ 살 수 있어요?", items: [
    ["a ticket", "표", "표는 어디서 살 수 있어요?"], ["water", "물", "물은 어디서 살 수 있어요?"], ["a SIM card", "유심(심카드)", "유심은 어디서 살 수 있어요?"]] },
  { f: "___, please.", fk: "~ 주세요 (제일 쉬운 부탁)", items: [
    ["Water", "물", "물 주세요."], ["The bill", "계산서", "계산서 주세요."], ["To the airport", "공항으로", "공항으로 가 주세요."], ["One ticket", "표 한 장", "표 한 장 주세요."]] }
];

(function () {
  var TE = window.TE, $ = TE.$, esc = TE.esc, state = TE.state;
  var FILLS = window.FILLS, PER = 3, FRAMES = 2;
  if (!$("pMode") || !$("repWrap")) return;

  // 말하기 탭에 세 번째 모드 버튼과 칸 붙이기
  var btn = document.createElement("button"); btn.dataset.m = "fill"; btn.textContent = "🧩 빈칸 채우기";
  $("pMode").appendChild(btn);
  var box = document.createElement("div"); box.id = "fillWrap"; box.className = "hidden";
  $("repWrap").parentNode.insertBefore(box, $("repWrap"));

  function full(f, w) { return f.replace("___", w); }
  function learnedSet() {
    var s = {};
    Object.keys(state.learned || {}).forEach(function (i) { var w = (window.WORDS || [])[+i]; if (w) s[w.en.toLowerCase()] = true; });
    return s;
  }
  function knows(w, L) { return w.toLowerCase().split(/\s+/).some(function (x) { return L[x]; }); }

  // 오늘의 묶음: 틀 2개 × 3문장 (날짜마다 틀이 바뀌고, 그날 안에서는 같은 묶음)
  var S = null;
  function makeSet() {
    var t = TE.dateKey(), L = learnedSet();
    if (state.fill && state.fill.date === t && state.fill.list && state.fill.list.length) return state.fill;
    var day = Math.floor(Date.now() / 864e5), list = [];
    for (var k = 0; k < FRAMES; k++) {
      var fi = (day * FRAMES + k) % FILLS.length, F = FILLS[fi];
      var its = F.items.map(function (x, n) { return n; });
      its.sort(function (a, b) { return (knows(F.items[b][0], L) ? 1 : 0) - (knows(F.items[a][0], L) ? 1 : 0); }); // 아는 단어 먼저
      its.slice(0, PER).forEach(function (n) { list.push([fi, n]); });
    }
    state.fill = { date: t, list: list, pos: 0, ok: 0 };
    TE.save();
    return state.fill;
  }

  var C = null; // 지금 문제 { shown, hint }
  function render() {
    S = makeSet();
    if (S.pos >= S.list.length) {
      box.innerHTML = '<div class="card" style="text-align:center"><div style="font-size:34px">🧩</div><div class="en">오늘 빈칸 채우기 끝!</div>' +
        '<div class="ko">말해 본 문장 ' + S.list.length + "개 · 바로 말한 문장 " + S.ok + "개</div>" +
        '<div class="small">틀 하나에 단어만 바꿔 여러 번 말하면, 그 틀이 입에 붙어요. 내일은 다른 틀이 나와요.</div>' +
        '<div class="row"><button class="big" id="fillAgain">🔁 한 번 더</button></div></div>';
      $("fillAgain").onclick = function () { S.pos = 0; S.ok = 0; TE.save(); C = null; render(); };
      return;
    }
    var it = S.list[S.pos], F = FILLS[it[0]], I = F.items[it[1]], en = full(F.f, I[0]);
    if (!C || C.k !== S.pos) C = { k: S.pos, shown: false, hint: false };
    var dots = '<div class="sr-dots">' + S.list.map(function (x, k) { return '<i class="' + (k < S.pos ? "on" : "") + '"></i>'; }).join("") + "</div>";
    var blank = esc(F.f).replace("___", '<span class="fill-blank">' + (C.shown ? esc(I[0]) : C.hint ? esc(I[0]) : "＿＿＿") + "</span>");
    var h = '<div class="card">' + dots +
      '<div class="small">' + (S.pos + 1) + " / " + S.list.length + " · 틀은 그대로, 빈칸에 아는 단어만 넣어 말해요</div>" +
      '<div class="fill-frame">' + blank + '</div><div class="small">틀 뜻: ' + esc(F.fk) + "</div>" +
      '<div class="sr-ko" style="margin-top:6px">' + esc(I[2]) + "</div>" +
      '<div class="small">빈칸 단어: <b>' + esc(I[1]) + "</b>" + (C.hint || C.shown ? " = " + esc(I[0]) : "") + "</div>";
    if (!C.shown) {
      h += '<div class="row"><button class="big mic primary" id="fillMic">🎤 말해 보기</button></div>' +
        '<div class="row"><button id="fillHint">💡 단어 힌트</button><button id="fillShow">👀 정답 보기</button></div><div id="fillRes"></div>';
    } else {
      h += '<div class="en" id="fillEn"></div>' +
        '<div class="row"><button id="fillPlay">🔊 듣기</button><button id="fillSlow">🐢 천천히</button><button id="fillMic2">🎤 다시 말하기</button></div>' +
        '<div id="fillRes">' + (C.heard || "") + '</div><div class="row"><button class="big primary" id="fillNext">다음 ▶</button></div>';
    }
    box.innerHTML = h + "</div>";
    if (!C.shown) {
      $("fillHint").onclick = function () { C.hint = true; render(); TE.speak(I[0]); };
      $("fillShow").onclick = function () { reveal(en); };
      $("fillMic").onclick = function () {
        TE.listen($("fillMic"), en, $("fillRes"), function (ok) {
          C.heard = $("fillRes").innerHTML; if (ok && !C.hint) C.good = true;
          setTimeout(function () { reveal(en); }, ok ? 600 : 1200);
        });
      };
    } else {
      $("fillEn").textContent = en;
      if (TE.decorate) TE.decorate($("fillEn"), null);
      $("fillPlay").onclick = function () { TE.speak(en); };
      $("fillSlow").onclick = function () { TE.speak(en, true); };
      $("fillMic2").onclick = function () { TE.listen($("fillMic2"), en, $("fillRes")); };
      $("fillNext").onclick = function () { if (C.good) S.ok++; S.pos++; C = null; TE.save(); render(); };
    }
  }
  function reveal(en) { C.shown = true; render(); TE.speak(en); }

  function setFill(on) {
    box.classList.toggle("hidden", !on);
    if (on) {
      Array.prototype.forEach.call($("pMode").querySelectorAll("button"), function (b) { b.classList.toggle("on", b.dataset.m === "fill"); });
      $("repWrap").classList.add("hidden");
      if ($("dlgWrap")) $("dlgWrap").classList.add("hidden");
      state.pMode = "fill"; TE.save();
      render();
    }
  }
  // 다른 모드 버튼을 누르면 빈칸 칸은 숨기기 (원래 동작은 dialog-app.js가 처리)
  Array.prototype.forEach.call($("pMode").querySelectorAll("button"), function (b) {
    if (b.dataset.m === "fill") b.onclick = function () { setFill(true); };
    else b.addEventListener("click", function () { setFill(false); });
  });
  var od = TE.openDialogs;
  if (od) TE.openDialogs = function () { setFill(false); od(); };
  TE.openFill = function () { TE.showTab("practice"); setFill(true); };
  if (state.pMode === "fill") setFill(true);
})();
