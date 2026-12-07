// ◀ 폰 뒤로가기: 바로 닫히지 않게
// - 팝업이 열려 있으면 팝업만 닫힘 (phonics-ui.js)
// - 할 일이 아닌 화면이면 할 일로 돌아감
// - 할 일 화면이면 "한 번 더 누르면 닫혀요" + 오늘 남은 할 일을 알려 주고, 바로 한 번 더 누르면 닫힘
// 크롬 규칙상 화면을 한 번이라도 누른 뒤에만 작동해요 (누르기 전 뒤로가기는 그냥 닫혀요).
(function () {
  var TE = window.TE, $ = TE.$;
  function guarded() { var s = history.state; return !!(s && (s.guard || s.modal)); }
  function arm() { if (!guarded()) { try { history.pushState({ guard: 1 }, ""); } catch (e) {} } }
  document.addEventListener("pointerdown", arm, true);

  var toastEl = null, hideT = null;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "back-toast"; document.body.appendChild(toastEl); }
    toastEl.innerHTML = msg; toastEl.classList.add("on");
    clearTimeout(hideT); hideT = setTimeout(function () { toastEl.classList.remove("on"); }, 2600);
  }
  function curTab() {
    var secs = document.querySelectorAll("main > section");
    for (var i = 0; i < secs.length; i++) if (!secs[i].classList.contains("hidden")) return secs[i].id.replace("tab-", "");
    return "todo";
  }
  window.addEventListener("popstate", function () {
    if (guarded()) return; // 팝업 닫기 등은 phonics-ui.js가 처리
    if (curTab() !== "todo") {
      TE.showTab("todo");
      arm();
      return;
    }
    // 할 일 화면: 안내만 하고 기록은 다시 넣지 않음 → 바로 한 번 더 누르면 닫힘
    var left = document.querySelectorAll("#todoList .todo:not(.done)").length;
    toast("한 번 더 누르면 닫혀요<br><span>" + (left ? "오늘 할 일이 " + left + "개 남았어요. 조금만 더 해 볼까요? 💪" : "오늘 할 일 다 했어요! 잘했어요 💮") + "</span>");
  });
})();
