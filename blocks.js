// 🌱 문장 늘리기: 짧은 문장에서 시작해 단어를 하나씩 붙여 가며, 한국어 뜻을 보고 영어 단어 블록을 순서대로 누르기
// 말하지 않아도 되는 쉬운 문장 연습 + 어순 익히기. 하루 사슬 하나 (4~5단계).
(function () {
  var TE = window.TE, $ = TE.$, esc = TE.esc, state = TE.state;
  var PER_DAY = 5;

  function words(en) { return en.split(/\s+/).map(function (w) { return w.replace(/[,.!?]+$/, ""); }).filter(Boolean); }
  function endMark(en) { var m = en.match(/[.!?]$/); return m ? m[0] : ""; }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // 문장 늘리기 사슬: 짧은 문장에서 시작해 단어를 하나씩 붙여 가요 (어순 익히기)
  var CHAINS = window.GROW = [
    [["I want coffee.", "커피를 원해요."], ["I want a hot coffee.", "따뜻한 커피를 원해요."], ["I want a hot coffee, please.", "따뜻한 커피 주세요."], ["I want a large hot coffee, please.", "큰 사이즈 따뜻한 커피 주세요."], ["I want a large hot coffee to go, please.", "큰 사이즈 따뜻한 커피, 포장으로 주세요."]],
    [["I am a student.", "나는 학생이에요."], ["I am a good student.", "나는 좋은 학생이에요."], ["I am a good and kind student.", "나는 좋고 친절한 학생이에요."], ["I am a good and kind student from Korea.", "나는 한국에서 온 좋고 친절한 학생이에요."]],
    [["Where is the station?", "역이 어디예요?"], ["Where is the subway station?", "지하철역이 어디예요?"], ["Where is the nearest subway station?", "가장 가까운 지하철역이 어디예요?"], ["Where is the nearest subway station from here?", "여기서 가장 가까운 지하철역이 어디예요?"]],
    [["Can I have water?", "물 주실 수 있어요?"], ["Can I have some water?", "물 좀 주실 수 있어요?"], ["Can I have some cold water?", "차가운 물 좀 주실 수 있어요?"], ["Can I have some cold water, please?", "차가운 물 좀 주시겠어요?"]],
    [["I have a reservation.", "예약했어요."], ["I have a hotel reservation.", "호텔 예약했어요."], ["I have a hotel reservation for two nights.", "호텔 2박 예약했어요."], ["I have a hotel reservation for two nights under Kim.", "김(Kim) 이름으로 호텔 2박 예약했어요."]],
    [["I need a taxi.", "택시가 필요해요."], ["I need a taxi now.", "지금 택시가 필요해요."], ["I need a taxi to the airport now.", "지금 공항 가는 택시가 필요해요."], ["I need a taxi to the airport now, please.", "지금 공항 가는 택시 좀 불러 주세요."]],
    [["I lost my bag.", "가방을 잃어버렸어요."], ["I lost my black bag.", "검은 가방을 잃어버렸어요."], ["I lost my black bag on the bus.", "버스에서 검은 가방을 잃어버렸어요."], ["I lost my black bag on the bus today.", "오늘 버스에서 검은 가방을 잃어버렸어요."]],
    [["I like this.", "이거 좋아요."], ["I like this shirt.", "이 셔츠 좋아요."], ["I like this blue shirt.", "이 파란 셔츠 좋아요."], ["I like this blue shirt very much.", "이 파란 셔츠 정말 좋아요."]],
    [["I am tired.", "피곤해요."], ["I am very tired.", "아주 피곤해요."], ["I am very tired today.", "오늘 아주 피곤해요."], ["I am very tired and hungry today.", "오늘 아주 피곤하고 배고파요."]],
    [["The room is clean.", "방이 깨끗해요."], ["The room is very clean.", "방이 아주 깨끗해요."], ["The hotel room is very clean.", "호텔 방이 아주 깨끗해요."], ["The hotel room is very clean and quiet.", "호텔 방이 아주 깨끗하고 조용해요."]]
  ];
  // 오늘의 사슬 하나 (날마다 다음 사슬, 그날 안에서는 같은 사슬)
  function todaySet() {
    var t = TE.dateKey();
    if (state.blk && state.blk.date === t && state.blk.chain !== undefined) return state.blk;
    var n = state.blkN || 0;
    state.blk = { date: t, chain: n % CHAINS.length, pos: 0, ok: 0 };
    state.blkN = n + 1;
    TE.save();
    return state.blk;
  }
  function steps() { return CHAINS[todaySet().chain]; }
  // 앞 문장에 없던 단어 (새로 붙은 단어) 표시용
  function newMask(cur, prev) {
    var left = {};
    (prev ? words(prev) : []).forEach(function (w) { var k = w.toLowerCase(); left[k] = (left[k] || 0) + 1; });
    return words(cur).map(function (w) { var k = w.toLowerCase(); if (left[k]) { left[k]--; return false; } return true; });
  }
  TE.blkLabel = function () { var s = todaySet(); return " (" + Math.min(s.pos, steps().length) + "/" + steps().length + ")"; };

  var C = null; // 지금 문제 { id, pool:[{w,used}], placed:[idx], tries, state: "play"|"ok"|"show" }
  function newCard(sen, prev) {
    var w = words(sen.en), nm = newMask(sen.en, prev), p = shuffle(w.map(function (x, i) { return i; }));
    // 섞었는데 그대로면 한 번 더 섞기
    if (w.length > 1 && p.every(function (x, i) { return x === i; })) p = p.slice(1).concat(p[0]);
    return { id: sen.id, ans: w, pool: p.map(function (i) { return { w: w[i], used: false, nw: nm[i] }; }), nm: nm, placed: [], tries: 0, st: "play", bad: [] };
  }

  function render() {
    var S = todaySet(), box = $("blkMain"), ST = steps();
    var top = '<div class="subhead"><button class="back" data-bk="todo">◀ 할 일</button><div class="label" style="margin:0">🌱 문장 늘리기</div></div>';
    if (S.pos >= ST.length) {
      box.innerHTML = top + '<div style="text-align:center"><div style="font-size:36px">🌱</div><div class="en">오늘 문장 늘리기 끝!</div>' +
        '<div class="ko">한 번에 맞힌 단계: ' + S.ok + " / " + ST.length + "</div></div>" +
        '<div class="blk-sum">' + ST.map(function (x, k) { return '<div><span class="small">' + (k + 1) + '.</span> ' + hl(x[0], k ? ST[k - 1][0] : null) + ' <button data-say="' + esc(x[0]) + '">🔊</button></div>'; }).join("") + "</div>" +
        '<div class="small">짧은 문장에 단어를 하나씩 붙이면서 영어 순서가 몸에 익어요. 내일은 다른 문장이에요.</div>' +
        '<div class="row"><button class="big" id="blkAgain">🔁 한 번 더</button><button class="big primary" data-bk="todo">할 일로 ▶</button></div>';
      bind(); Array.prototype.forEach.call(box.querySelectorAll("[data-say]"), function (b) { b.onclick = function () { TE.speak(b.dataset.say); }; });
      $("blkAgain").onclick = function () { S.pos = 0; S.ok = 0; C = null; TE.save(); render(); };
      return;
    }
    var prev = S.pos ? ST[S.pos - 1][0] : null;
    var sen = { id: S.chain + "-" + S.pos, en: ST[S.pos][0], ko: ST[S.pos][1] };
    if (!C || C.id !== sen.id) C = newCard(sen, prev);
    var dots = '<div class="sr-dots">' + ST.map(function (x, k) { return '<i class="' + (k < S.pos ? "on" : "") + '"></i>'; }).join("") + "</div>";
    var line = C.st === "show"
      ? C.ans.map(function (w, k) { return '<span class="blk-chip set' + (C.nm[k] ? " nw" : "") + '">' + esc(w) + "</span>"; }).join("")
      : C.placed.map(function (pi, k) { return '<button class="blk-chip set' + (C.bad[k] ? " bad" : "") + (C.st === "ok" ? " good" : "") + (C.pool[pi].nw ? " nw" : "") + '" data-out="' + k + '">' + esc(C.pool[pi].w) + "</button>"; }).join("");
    var h = top + dots +
      '<div class="small">' + (S.pos + 1) + "단계 / " + ST.length + " · 뜻에 맞게 단어를 순서대로 눌러요" + (prev ? " · <b class=\"nwt\">노란 단어</b>가 새로 붙은 말" : "") + "</div>" +
      (prev ? '<div class="small blk-prev">앞 문장: ' + esc(prev) + "</div>" : "") +
      '<div class="sr-ko">' + esc(sen.ko) + "</div>" +
      '<div class="blk-line">' + (line || '<span class="small">여기에 문장이 만들어져요</span>') + '<span class="blk-end">' + esc(endMark(sen.en)) + "</span></div>";
    if (C.st === "play") {
      h += '<div class="blk-pool">' + C.pool.map(function (c, i) { return c.used ? "" : '<button class="blk-chip' + (c.nw && prev ? " nw" : "") + '" data-in="' + i + '">' + esc(c.w) + "</button>"; }).join("") + "</div>" +
        '<div id="blkMsg">' + (C.msg || "") + "</div>" +
        '<div class="row"><button id="blkHear">🔊 정답 듣기</button><button id="blkReset">↺ 처음부터</button><button id="blkShow">👀 정답 보기</button></div>';
    } else {
      h += '<div id="blkMsg">' + (C.st === "ok" ? '<div class="result ok">🎉 맞았어요!' + (S.pos + 1 < ST.length ? " 이제 단어를 더 붙여 볼까요?" : "") + "</div>" : '<div class="result info">이렇게 만들어요. 한 번 들어 보고 다음으로 가요.</div>') + "</div>" +
        '<div class="row"><button id="blkHear">🔊 듣기</button><button id="blkSlow">🐢 천천히</button><button id="blkMic">🎤 따라 말하기</button></div><div id="blkRes"></div>' +
        '<div class="row"><button class="big primary" id="blkNext">다음 ▶</button></div>';
    }
    box.innerHTML = h;
    bind();
    $("blkHear").onclick = function () { TE.speak(sen.en); };
    if (C.st === "play") {
      Array.prototype.forEach.call(box.querySelectorAll("[data-in]"), function (b) {
        b.onclick = function () {
          var i = +b.dataset.in; C.pool[i].used = true; C.placed.push(i); C.bad = []; C.msg = "";
          if (C.placed.length === C.ans.length) check(sen); else render();
        };
      });
      Array.prototype.forEach.call(box.querySelectorAll("[data-out]"), function (b) {
        b.onclick = function () {
          var k = +b.dataset.out; C.pool[C.placed[k]].used = false; C.placed.splice(k, 1); C.bad = []; C.msg = ""; render();
        };
      });
      $("blkReset").onclick = function () { C.pool.forEach(function (c) { c.used = false; }); C.placed = []; C.bad = []; C.msg = ""; render(); };
      $("blkShow").onclick = function () { C.st = "show"; render(); TE.speak(sen.en); };
    } else {
      $("blkSlow").onclick = function () { TE.speak(sen.en, true); };
      $("blkMic").onclick = function () { TE.listen($("blkMic"), sen.en, $("blkRes")); };
      $("blkNext").onclick = function () {
        if (C.st === "ok" && C.tries === 0) S.ok++;
        S.pos++; C = null;
        if (S.pos >= ST.length) finish();
        TE.save(); render();
        if (S.pos >= ST.length && TE.checkDay) TE.checkDay();
      };
    }
  }
  function check(sen) {
    var got = C.placed.map(function (pi) { return C.pool[pi].w; });
    C.bad = got.map(function (w, k) { return w !== C.ans[k]; });
    if (!C.bad.some(Boolean)) { C.st = "ok"; render(); TE.speak(sen.en); return; }
    C.tries++;
    if (C.tries >= 3) { C.st = "show"; render(); TE.speak(sen.en); return; }
    C.msg = '<div class="result info">순서가 조금 달라요. <b>빨간 단어</b>를 눌러 빼고 다시 넣어 봐요.' + (C.tries >= 2 ? " (🔊 정답 듣기를 눌러 들어 봐도 좋아요)" : "") + "</div>";
    render();
  }
  function hl(en, prev) {
    var m = newMask(en, prev), i = 0;
    return en.split(/\s+/).map(function (w) { var x = m[i++]; return x && prev ? '<b class="nwt">' + esc(w) + "</b>" : esc(w); }).join(" ");
  }
  function finish() {
    var r = state.cal[TE.dateKey()] = state.cal[TE.dateKey()] || {};
    r.blk = true;
  }
  function bind() {
    Array.prototype.forEach.call($("blkMain").querySelectorAll("[data-bk]"), function (b) { b.onclick = function () { TE.showTab(b.dataset.bk); }; });
  }

  TE.renderBlk = render;
  if (TE.renderTodo) TE.renderTodo();
})();
