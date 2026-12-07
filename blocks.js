// 🌱 문장 늘리기: 짧은 문장에서 시작해 단어를 하나씩 붙여 가며, 한국어 뜻을 보고 영어 단어 블록을 순서대로 누르기
// 오늘의 문장을 짧은 핵심부터 늘려 가요 (grow-sent.js). 다 하면 오늘의 문장 완료. "한 묶음 더"는 아래 연습 묶음.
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
    [["I want coffee.", "커피를 원해요."], ["I want hot coffee.", "뜨거운 커피를 원해요."], ["I want hot coffee, please.", "뜨거운 커피 주세요."], ["I want hot coffee and cake, please.", "뜨거운 커피랑 케이크 주세요."]],
    [["I am a student.", "나는 학생이에요."], ["I am a good student.", "나는 좋은 학생이에요."], ["I am a very good student.", "나는 아주 좋은 학생이에요."], ["I am a very good student, too.", "나도 아주 좋은 학생이에요."]],
    [["Where is the station?", "역이 어디예요?"], ["Where is the subway station?", "지하철역이 어디예요?"], ["Where is the nearest subway station?", "가장 가까운 지하철역이 어디예요?"], ["Where is the nearest subway station, please?", "가장 가까운 지하철역이 어디인가요?"]],
    [["Can I have water?", "물 주실 수 있어요?"], ["Can I have some water?", "물 좀 주실 수 있어요?"], ["Can I have some cold water?", "차가운 물 좀 주실 수 있어요?"], ["Can I have some cold water, please?", "차가운 물 좀 주시겠어요?"]],
    [["I have a ticket.", "표가 있어요."], ["I have a train ticket.", "기차표가 있어요."], ["I have two train tickets.", "기차표가 두 장 있어요."], ["I have two train tickets to Seoul.", "서울 가는 기차표가 두 장 있어요."]],
    [["I need a taxi.", "택시가 필요해요."], ["I need a big taxi.", "큰 택시가 필요해요."], ["I need a big taxi now.", "지금 큰 택시가 필요해요."], ["I need a big taxi now, please.", "지금 큰 택시 좀 불러 주세요."]],
    [["I lost my bag.", "가방을 잃어버렸어요."], ["I lost my black bag.", "검은 가방을 잃어버렸어요."], ["I lost my black bag today.", "오늘 검은 가방을 잃어버렸어요."], ["I lost my small black bag today.", "오늘 작은 검은 가방을 잃어버렸어요."]],
    [["I like this.", "이거 좋아요."], ["I like this shirt.", "이 셔츠 좋아요."], ["I like this blue shirt.", "이 파란 셔츠 좋아요."], ["I really like this blue shirt.", "이 파란 셔츠 정말 좋아요."]],
    [["I am tired.", "피곤해요."], ["I am very tired.", "아주 피곤해요."], ["I am very tired today.", "오늘 아주 피곤해요."], ["I am very tired and hungry today.", "오늘 아주 피곤하고 배고파요."]],
    [["The room is clean.", "방이 깨끗해요."], ["The room is very clean.", "방이 아주 깨끗해요."], ["The hotel room is very clean.", "호텔 방이 아주 깨끗해요."], ["My hotel room is very clean.", "내 호텔 방은 아주 깨끗해요."]]
  ];
  // 단계마다: [영어 순서대로 끊은 한국어, 왜 그 자리에 오는지]
  var GLOSS = [
    [["나는 / 원해요 / 커피(를)", "영어는 '누가 → 한다 → 무엇을' 순서예요. 원해요(want)가 커피보다 먼저 와요."], ["나는 / 원해요 / 뜨거운 커피(를)", "꾸며 주는 말(hot)은 한국어처럼 coffee 바로 앞."], ["나는 / 원해요 / 뜨거운 커피(를) / 부탁해요", "please는 문장 끝에 붙이면 공손한 부탁이 돼요."], ["나는 / 원해요 / 뜨거운 커피와 케이크(를) / 부탁해요", "두 가지를 원하면 and로 이어요. please는 그대로 끝."]],
    [["나는 / 이에요 / 학생", "am은 '~이다'. '나는 → 이다 → 학생' 순서예요."], ["나는 / 이에요 / 좋은 학생", "good(좋은)은 student 바로 앞."], ["나는 / 이에요 / 아주 좋은 학생", "very(아주)는 good 바로 앞."], ["나는 / 이에요 / 아주 좋은 학생 / ~도", "too(~도)는 문장 끝, 앞에 쉼표."]],
    [["어디에 / 있어요 / 그 역(이)?", "묻는 말은 Where(어디)가 맨 앞, 그다음 is."], ["어디에 / 있어요 / 그 지하철 역(이)?", "subway가 station 앞에서 '어떤 역'인지 알려 줘요."], ["어디에 / 있어요 / 가장 가까운 지하철역(이)?", "nearest(가장 가까운)도 이름 앞, the 바로 뒤."], ["어디에 / 있어요 / 가장 가까운 지하철역(이) / 부탁해요?", "please는 끝, 앞에 쉼표. 묻는 말이 더 공손해져요."]],
    [["~해도 되나요 / 제가 / 받다 / 물(을)?", "Can I ~? = 제가 ~해도 될까요? 묻는 말이라 Can이 맨 앞."], ["~해도 되나요 / 제가 / 받다 / 좀 물(을)?", "some(좀)은 water 앞."], ["~해도 되나요 / 제가 / 받다 / 좀 차가운 물(을)?", "cold는 some과 water 사이, 이름 바로 앞."], ["~해도 되나요 / 제가 / 받다 / 좀 차가운 물(을) / 부탁해요?", "please는 끝, 앞에 쉼표."]],
    [["나는 / 가지고 있어요 / 표(를)", "'있어요'를 영어로는 '가지고 있다'(have)라고 말해요."], ["나는 / 가지고 있어요 / 기차 표(를)", "train이 ticket 앞에서 '어떤 표'인지 알려 줘요."], ["나는 / 가지고 있어요 / 두 기차 표들(을)", "숫자(two)는 앞, 두 장이라 tickets에 s가 붙어요."], ["나는 / 가지고 있어요 / 두 기차 표들(을) / 서울로 가는", "'어디로 가는'(to Seoul)은 표(tickets) 뒤에 붙어요."]],
    [["나는 / 필요해요 / 택시(가)", "need(필요하다) 바로 뒤에 필요한 것."], ["나는 / 필요해요 / 큰 택시(가)", "big(큰)은 taxi 바로 앞."], ["나는 / 필요해요 / 큰 택시(가) / 지금", "시간(now)은 보통 문장 끝."], ["나는 / 필요해요 / 큰 택시(가) / 지금 / 부탁해요", "please는 맨 끝, 앞에 쉼표."]],
    [["나는 / 잃어버렸어요 / 내 가방(을)", "lost = 잃어버렸다. 동사 뒤에 잃어버린 것."], ["나는 / 잃어버렸어요 / 내 검은 가방(을)", "색깔(black)은 my와 bag 사이."], ["나는 / 잃어버렸어요 / 내 검은 가방(을) / 오늘", "시간(today)은 맨 끝."], ["나는 / 잃어버렸어요 / 내 작은 검은 가방(을) / 오늘", "크기(small)가 색깔(black)보다 앞에 와요."]],
    [["나는 / 좋아해요 / 이것(을)", "like(좋아하다) 뒤에 좋아하는 것."], ["나는 / 좋아해요 / 이 셔츠(를)", "this가 shirt 앞에 오면 '이 ~'가 돼요."], ["나는 / 좋아해요 / 이 파란 셔츠(를)", "색깔(blue)은 this와 shirt 사이."], ["나는 / 정말 / 좋아해요 / 이 파란 셔츠(를)", "really(정말)는 like 바로 앞."]],
    [["나는 / 이에요 / 피곤한", "상태도 am(~이다) 뒤에 써요. I tired.는 틀린 말이에요."], ["나는 / 이에요 / 아주 피곤한", "very는 tired 바로 앞."], ["나는 / 이에요 / 아주 피곤한 / 오늘", "시간(today)은 끝."], ["나는 / 이에요 / 아주 피곤하고 배고픈 / 오늘", "상태 두 개는 and로 잇고, today는 그대로 끝."]],
    [["그 방은 / 이에요 / 깨끗한", "'방은 → 이다 → 깨끗한' 순서예요."], ["그 방은 / 이에요 / 아주 깨끗한", "very는 clean 바로 앞."], ["그 호텔 방은 / 이에요 / 아주 깨끗한", "hotel이 room 앞에서 '어떤 방'인지 알려 줘요."], ["내 호텔 방은 / 이에요 / 아주 깨끗한", "The 대신 My(내)를 쓰면 '내 호텔 방'이 돼요."]]
  ];
  // ---- 오늘의 문장 늘리기 (오늘의 문장이 마지막 단계) + 원하면 "한 묶음 더"(위의 연습 묶음) ----
  var GS = window.GROW_S || {};
  function sentSteps(sid) {
    var s = TE.byId(sid); if (!s) return [];
    return GS[s.en] || [[s.en, s.ko, "", ""]];
  }
  function todaySet() {
    var t = TE.dateKey(), b = state.blk;
    var ids = TE.todayIds ? TE.todayIds() : [];
    if (b && b.date === t && b.sid && (b.sid === ids[0] || b.pos > 0)) return b;
    state.blk = { date: t, sid: ids[0], pos: 0, ok: 0 };
    TE.save();
    return state.blk;
  }
  var X = false; // true = "한 묶음 더" 연습 중
  function extraSet() {
    var t = TE.dateKey(), b = state.blkX;
    if (b && b.date === t && b.pos < CHAINS[b.chain].length) return b;
    var n = state.blkN || 0;
    state.blkX = { date: t, chain: n % CHAINS.length, pos: 0, ok: 0 };
    state.blkN = n + 1; TE.save();
    return state.blkX;
  }
  function cur() {
    if (X) { var E = state.blkX && state.blkX.date === TE.dateKey() ? state.blkX : extraSet(); return { S: E, ST: CHAINS[E.chain].map(function (x, k) { var g = (GLOSS[E.chain] || [])[k] || ["", ""]; return [x[0], x[1], g[0], g[1]]; }) }; }
    var S = todaySet(); return { S: S, ST: sentSteps(S.sid) };
  }
  // 앞 문장에 없던 단어 (새로 붙은 단어) 표시용
  function newMask(cur, prev) {
    var left = {};
    (prev ? words(prev) : []).forEach(function (w) { var k = w.toLowerCase(); left[k] = (left[k] || 0) + 1; });
    return words(cur).map(function (w) { var k = w.toLowerCase(); if (left[k]) { left[k]--; return false; } return true; });
  }
  TE.blkLabel = function () { var s = todaySet(), n = sentSteps(s.sid).length; return " (" + Math.min(s.pos, n) + "/" + n + ")"; };

  var C = null; // 지금 문제 { id, pool:[{w,used}], placed:[idx], tries, state: "play"|"ok"|"show" }
  function newCard(sen, prev) {
    var w = words(sen.en), nm = newMask(sen.en, prev), p = shuffle(w.map(function (x, i) { return i; }));
    // 섞었는데 그대로면 한 번 더 섞기
    if (w.length > 1 && p.every(function (x, i) { return x === i; })) p = p.slice(1).concat(p[0]);
    return { id: sen.id, ans: w, pool: p.map(function (i) { return { w: w[i], used: false, nw: nm[i] }; }), nm: nm, placed: [], tries: 0, st: "play", bad: [] };
  }

  function render() {
    var cs = cur(), S = cs.S, box = $("blkMain"), ST = cs.ST;
    var top = '<div class="subhead"><button class="back" data-bk="todo">◀ 할 일</button><div class="label" style="margin:0">🌱 ' + (X ? "문장 늘리기 (한 묶음 더)" : "오늘의 문장 늘리기") + '</div></div>';
    if (S.pos >= ST.length) {
      box.innerHTML = top + '<div style="text-align:center"><div style="font-size:36px">🌱</div><div class="en">오늘 문장 늘리기 끝!</div>' +
        '<div class="ko">한 번에 맞힌 단계: ' + S.ok + " / " + ST.length + "</div></div>" +
        '<div class="blk-sum">' + ST.map(function (x, k) { return '<div><span class="small">' + (k + 1) + '.</span> ' + hl(x[0], k ? ST[k - 1][0] : null) + ' <button data-say="' + esc(x[0]) + '">🔊</button></div>'; }).join("") + "</div>" +
        '<div class="small">' + (X ? "연습 묶음이에요. 기록에는 오늘의 문장만 남아요." : "마지막 문장이 오늘의 문장이에요. 문장 복습에도 들어가요.") + "</div>" +
        '<div class="row"><button id="blkAgain">🔁 한 번 더</button>' + (X ? "" : '<button id="blkMore">🌱 한 묶음 더</button><button id="blkDetail">📝 자세히</button>') + '</div>' +
        '<div class="row"><button class="big primary" data-bk="todo">할 일로 ▶</button></div>';
      bind(); Array.prototype.forEach.call(box.querySelectorAll("[data-say]"), function (b) { b.onclick = function () { TE.speak(b.dataset.say); }; });
      $("blkAgain").onclick = function () { S.pos = 0; S.ok = 0; C = null; TE.save(); render(); };
      if (!X) {
        $("blkMore").onclick = function () { X = true; C = null; extraSet(); render(); };
        $("blkDetail").onclick = function () { TE.showTab("today"); };
      }
      return;
    }
    var prev = S.pos ? ST[S.pos - 1][0] : null;
    var sen = { id: (X ? "x" + S.chain : S.sid) + "-" + S.pos, en: ST[S.pos][0], ko: ST[S.pos][1] };
    var G = [ST[S.pos][2] || "", ST[S.pos][3] || ""];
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
        '<div class="row"><button id="blkHear">🔊 정답 듣기</button>' + (G[0] ? '<button id="blkOrder">🧭 순서 힌트</button>' : "") + '<button id="blkReset">↺ 처음부터</button><button id="blkShow">👀 정답 보기</button></div>';
    } else {
      h += '<div id="blkMsg">' + (C.st === "ok" ? '<div class="result ok">🎉 맞았어요!' + (S.pos + 1 < ST.length ? " 이제 단어를 더 붙여 볼까요?" : "") + "</div>" : '<div class="result info">이렇게 만들어요. 한 번 들어 보고 다음으로 가요.</div>') + "</div>" +
        (G[0] ? '<div class="blk-why"><div>🧭 <b>영어 순서:</b> ' + esc(G[0]) + '</div><div>💡 ' + esc(G[1]) + '</div></div>' : "") +
        '<div class="en blk-en" id="blkEn"></div><div id="blkExp"></div>' +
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
      if ($("blkOrder")) $("blkOrder").onclick = function () { C.msg = '<div class="result info">🧭 영어 순서로: ' + esc(G[0]) + "</div>"; render(); };
      $("blkReset").onclick = function () { C.pool.forEach(function (c) { c.used = false; }); C.placed = []; C.bad = []; C.msg = ""; render(); };
      $("blkShow").onclick = function () { C.st = "show"; render(); TE.speak(sen.en); };
    } else {
      $("blkEn").textContent = sen.en;
      if (TE.decorate) TE.decorate($("blkEn"), $("blkExp"));
      $("blkSlow").onclick = function () { TE.speak(sen.en, true); };
      $("blkMic").onclick = function () { TE.listen($("blkMic"), sen.en, $("blkRes")); };
      $("blkNext").onclick = function () {
        if (C.st === "ok" && C.tries === 0) S.ok++;
        S.pos++; C = null;
        if (S.pos >= ST.length && !X) finish(S);
        TE.save(); render();
        if (S.pos >= ST.length && !X && TE.checkDay) TE.checkDay();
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
  function finish(S) {
    var r = state.cal[TE.dateKey()] = state.cal[TE.dateKey()] || {};
    r.blk = true;
    if (S.sid && TE.markSentDone) TE.markSentDone(S.sid);
  }
  function bind() {
    Array.prototype.forEach.call($("blkMain").querySelectorAll("[data-bk]"), function (b) { b.onclick = function () { X = false; C = null; TE.showTab(b.dataset.bk); }; });
  }

  TE.renderBlk = function () { render(); };
  TE.blkSteps = function () { return sentSteps(todaySet().sid); };
  if (TE.renderTodo) TE.renderTodo();
})();
