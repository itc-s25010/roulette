// 共通の部品

// ボタンを1つ作る
function makeButton(label, className, onClick) {
  const btn = document.createElement("button");
  btn.textContent = label;
  btn.className = className;
  btn.addEventListener("click", onClick);
  return btn;
}

// Enterキーが押されたか（日本語入力の変換確定のEnterは除く）
function isEnter(e) {
  return e.key === "Enter" && !e.isComposing && e.keyCode !== 229;
}

// 重ならない識別用の文字列を作る
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// 確認ダイアログを表示する
// buttons: [{ label: 文字, className: 見た目のクラス, onClick: 押したときの処理 }]
function showDialog(message, buttons) {
  dialogMessage.textContent = message;
  dialogButtons.innerHTML = "";
  buttons.forEach((b) => {
    dialogButtons.appendChild(
      makeButton(b.label, b.className || "", () => {
        closeDialog();
        if (b.onClick) b.onClick();
      }),
    );
  });
  dialogOverlay.classList.remove("hidden");
}

function closeDialog() {
  dialogOverlay.classList.add("hidden");
}

// 入力エラーを表示する（空文字で消す）
function showError(message) {
  formError.textContent = message;
}
