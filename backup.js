// 💾 공부 기록 백업
// 1) 파일로 저장/불러오기: 설정 없이 바로 쓸 수 있어요.
// 2) 클라우드 자동 백업(Firebase Firestore): cloud-config.js에 projectId가 있으면 켜져요.
//    백업 코드(길고 무작위) 하나로 저장하고, 다른 폰에서는 그 코드로 받아와요.
// 안전 규칙: 되살리기 전에는 항상 확인을 받고, 지금 기록은 "travelEnglish.v1.before-restore"에 남겨 둬요.
(function () {
  var TE = window.TE, $ = TE.$, esc = TE.esc, state = TE.state;
  var KEY = "travelEnglish.v1", PREV = "travelEnglish.v1.before-restore";
  var CFG = window.CLOUD || {};
  var cloudOn = !!CFG.projectId;
  if (!state._bk) state._bk = {};
  var B = state._bk;

  // ---------- 기록 요약 ----------
  function summary(s) {
    s = s || {};
    var words = Object.keys(s.learned || {}).length;
    var stamps = Object.keys(s.cal || {}).filter(function (k) { return s.cal[k] && s.cal[k].stamp; }).length;
    var days = Object.keys(s.cal || {}).length;
    return { words: words, stamps: stamps, days: days, score: words + stamps * 5 + days };
  }
  function sumText(s, when) {
    var m = summary(s);
    return "배운 단어 " + m.words + "개 · 도장 " + m.stamps + "일 · 공부한 날 " + m.days + "일" + (when ? " · " + fmt(when) + " 저장" : "");
  }
  function fmt(iso) {
    var d = new Date(iso); if (isNaN(d)) return "";
    return (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + d.getHours() + ":" + ("0" + d.getMinutes()).slice(-2);
  }

  // ---------- 되살리기 (공통) ----------
  function restore(data) {
    try { localStorage.setItem(PREV, localStorage.getItem(KEY) || "{}"); } catch (e) {}
    window.__noSave = true;
    data._bk = data._bk || {};
    if (B.code && !data._bk.code) data._bk.code = B.code;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { window.__noSave = false; panel('<div class="result bad">저장 공간이 부족해서 되살리지 못했어요.</div>'); return; }
    panel('<div class="result ok">기록을 되살렸어요. 앱을 다시 열게요…</div>');
    setTimeout(function () { location.reload(); }, 800);
  }
  function askRestore(data, when, from) {
    var now = summary(state), inc = summary(data);
    panel('<div class="result info"><b>' + from + ' 기록으로 바꿀까요?</b><br>' +
      "가져올 기록: " + esc(sumText(data, when)) + "<br>지금 이 폰: " + esc(sumText(state)) +
      (inc.score < now.score ? '<br><b>⚠️ 가져올 기록이 지금보다 적어요.</b>' : "") +
      '<div class="small">지금 기록은 따로 한 번 남겨 둬요.</div></div>' +
      '<div class="row"><button id="bkYes" class="primary">바꾸기</button><button id="bkNo">그만두기</button></div>');
    $("bkYes").onclick = function () { restore(data); };
    $("bkNo").onclick = function () { panel(""); };
  }
  function panel(h) { $("bkPanel").innerHTML = h; }

  // ---------- 파일 ----------
  function saveFile() {
    var d = new Date(), name = "shushu-english-backup-" + TE.dateKey(d) + ".json";
    var body = JSON.stringify({ app: "shushu-english", ver: TE.version, savedAt: d.toISOString(), data: state });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "application/json" }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    B.file = d.toISOString(); TE.save(); render();
    panel('<div class="result ok">"' + esc(name) + '" 파일로 저장했어요. 휴대폰의 <b>다운로드</b> 폴더에 있어요. 카카오톡 나에게 보내기나 드라이브에 올려 두면 더 안전해요.</div>');
  }
  function loadFile(file) {
    var r = new FileReader();
    r.onload = function () {
      var j; try { j = JSON.parse(r.result); } catch (e) { j = null; }
      var data = j && j.data && typeof j.data === "object" ? j.data : null;
      if (!data || (!data.learned && !data.cal)) { panel('<div class="result bad">이 앱의 백업 파일이 아니에요.</div>'); return; }
      askRestore(data, j.savedAt, "백업 파일");
    };
    r.readAsText(file);
  }

  // ---------- 클라우드 ----------
  var ABC = "abcdefghjkmnpqrstuvwxyz23456789";
  function newCode() {
    var a = new Uint32Array(20), s = "";
    (window.crypto || window.msCrypto).getRandomValues(a);
    for (var i = 0; i < 20; i++) s += ABC[a[i] % ABC.length];
    return s;
  }
  function pretty(c) { return c.replace(/(.{4})(?=.)/g, "$1-"); }
  function clean(c) { return (c || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  function url(code) {
    return "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(CFG.projectId) +
      "/databases/(default)/documents/backups/" + code + (CFG.apiKey ? "?key=" + encodeURIComponent(CFG.apiKey) : "");
  }
  var busy = false, timer = null;
  function upload(force) {
    if (!cloudOn || busy || !B.code) return Promise.resolve(false);
    if (!navigator.onLine) return Promise.resolve(false);
    var sm = summary(state); if (!sm.words && !sm.stamps) return Promise.resolve(false); // 빈 기록은 올리지 않아요
    busy = true;
    var now = new Date().toISOString();
    var body = { fields: { data: { stringValue: JSON.stringify(state) }, savedAt: { stringValue: now }, ver: { stringValue: String(TE.version) } } };
    return fetch(url(B.code), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) {
        busy = false;
        if (!r.ok) throw new Error("HTTP " + r.status);
        B.cloud = now; B.err = ""; quietSave(); render(); return true;
      }).catch(function (e) { busy = false; B.err = String(e.message || e); quietSave(); render(); if (force) panel('<div class="result bad">클라우드에 올리지 못했어요 (' + esc(B.err) + '). 인터넷을 확인해 주세요.</div>'); return false; });
  }
  // 백업 시각만 바뀐 저장은 다시 업로드를 부르지 않게
  function quietSave() { var f = window.__afterSave; window.__afterSave = null; TE.save(); window.__afterSave = f; }
  function fetchCode(code) {
    panel('<div class="small">클라우드에서 찾는 중…</div>');
    fetch(url(code)).then(function (r) {
      if (r.status === 404) throw new Error("none");
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (j) {
      var f = j.fields || {}, data = JSON.parse(f.data.stringValue);
      data._bk = data._bk || {}; data._bk.code = code;
      askRestore(data, f.savedAt && f.savedAt.stringValue, "클라우드");
    }).catch(function (e) {
      panel('<div class="result bad">' + (e.message === "none" ? "이 코드로 저장된 기록이 없어요. 코드를 다시 확인해 주세요." : "받아오지 못했어요 (" + esc(e.message) + "). 인터넷을 확인해 주세요.") + "</div>");
    });
  }
  if (cloudOn) {
    if (!B.code) { B.code = newCode(); quietSave(); }
    window.__afterSave = function () { clearTimeout(timer); timer = setTimeout(upload, 15000); };
    setTimeout(upload, 5000);
    window.addEventListener("online", function () { upload(); });
  }

  // ---------- 화면 (더보기 맨 위 카드) ----------
  var card = document.createElement("div");
  card.className = "card"; card.id = "bkCard";
  var set = $("tab-settings"); set.insertBefore(card, set.firstChild);
  function render() {
    var h = '<div class="label">💾 공부 기록 백업</div>';
    if (cloudOn) {
      h += '<div class="small">☁️ 자동 백업 켜짐 · ' + (B.cloud ? "마지막 " + fmt(B.cloud) : "아직 안 올림") + (B.err ? ' · <span style="color:var(--bad)">마지막 시도 실패</span>' : "") + "</div>" +
        '<div class="small">백업 코드: <b id="bkCode" style="letter-spacing:.5px">' + esc(pretty(B.code)) + '</b> <button id="bkCopy" style="min-height:26px;padding:1px 8px;font-size:12px">복사</button></div>' +
        '<div class="small">새 폰에서는 이 코드로 기록을 받아와요. 코드를 카톡 나에게 보내기 등에 적어 두세요.</div>';
    } else {
      h += '<div class="small">☁️ 클라우드 자동 백업은 준비 중이에요. 지금은 파일로 저장해 두세요.</div>';
    }
    h += '<div class="small">' + (B.file ? "📤 마지막 파일 저장: " + fmt(B.file) : "📤 아직 파일로 저장한 적 없어요") + "</div>" +
      '<div class="row bk-row"><button id="bkSave">📤 파일로 저장</button><button id="bkLoad">📥 파일 불러오기</button>' +
      (cloudOn ? '<button id="bkNow">☁️ 지금 올리기</button><button id="bkGet">☁️ 코드로 받아오기</button>' : "") + "</div>" +
      '<input type="file" id="bkFile" accept=".json,application/json" class="hidden"><div id="bkPanel"></div>';
    var keep = $("bkPanel") ? $("bkPanel").innerHTML : "";
    card.innerHTML = h;
    $("bkPanel").innerHTML = keep;
    $("bkSave").onclick = saveFile;
    $("bkLoad").onclick = function () { $("bkFile").value = ""; $("bkFile").click(); };
    $("bkFile").onchange = function () { if (this.files[0]) loadFile(this.files[0]); };
    if (cloudOn) {
      $("bkCopy").onclick = function () {
        var t = pretty(B.code);
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { panel('<div class="result ok">백업 코드를 복사했어요.</div>'); })
          .catch(function () { panel('<div class="result info">코드를 길게 눌러 복사해 주세요: <b>' + esc(t) + "</b></div>"); });
      };
      $("bkNow").onclick = function () { panel('<div class="small">올리는 중…</div>'); upload(true).then(function (ok) { if (ok) panel('<div class="result ok">클라우드에 올렸어요.</div>'); }); };
      $("bkGet").onclick = function () {
        panel('<div class="small">다른 폰(또는 예전 폰)의 백업 코드를 넣어 주세요.</div><input type="text" id="bkIn" placeholder="xxxx-xxxx-xxxx-xxxx-xxxx" autocomplete="off" autocapitalize="off">' +
          '<div class="row"><button id="bkGo" class="primary">받아오기</button><button id="bkNo">그만두기</button></div>');
        $("bkNo").onclick = function () { panel(""); };
        $("bkGo").onclick = function () {
          var c = clean($("bkIn").value);
          if (c.length !== 20) { panel('<div class="result bad">코드는 20글자예요 (빼기표 빼고). 다시 확인해 주세요.</div>'); return; }
          fetchCode(c);
        };
      };
    }
  }
  render();
  TE.backupRender = render;
})();
