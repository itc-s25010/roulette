// タスク管理（追加・編集・削除）

// タスク名のチェック。問題があればエラー文、なければ空文字を返す
// ignoreId: 重複チェックから除くタスク（編集中の自分自身）
function validateTaskName(name, ignoreId) {
  if (name === "") {
    return "タスク名を入力してください。";
  }
  if ([...name].length > MAX_TASK_LENGTH) {
    return "タスク名は" + MAX_TASK_LENGTH + "文字以内で入力してください。";
  }
  if (items.some((item) => item.id !== ignoreId && item.text === name)) {
    return "同じ名前のタスクがすでに登録されています。";
  }
  return "";
}

// タスク一覧を描き直す
function renderTaskList() {
  itemList.innerHTML = "";
  let editInput = null;

  items.forEach((item) => {
    const li = document.createElement("li");
    li.className = "task-row";

    if (item.id === editingId) {
      // 編集中の行：入力欄と「保存」「キャンセル」
      const input = document.createElement("input");
      input.type = "text";
      input.value = item.text;
      input.addEventListener("keydown", (e) => {
        if (isEnter(e)) saveEdit(item.id, input.value.trim());
        if (e.key === "Escape") cancelEdit();
      });

      li.appendChild(input);
      li.appendChild(
        makeButton("保存", "task-btn", () =>
          saveEdit(item.id, input.value.trim()),
        ),
      );
      li.appendChild(
        makeButton("キャンセル", "task-btn secondary-btn", cancelEdit),
      );
      editInput = input;
    } else {
      // 通常の行：タスク名と「編集」「削除」
      const name = document.createElement("span");
      name.className = "task-name";
      name.textContent = item.text;

      li.appendChild(name);
      li.appendChild(makeButton("編集", "task-btn", () => startEdit(item.id)));
      li.appendChild(
        makeButton("削除", "task-btn danger-btn", () => confirmDelete(item)),
      );
    }

    itemList.appendChild(li);
  });

  // 編集に入ったら入力欄にカーソルを置く
  if (editInput) {
    editInput.focus();
    editInput.select();
  }

  updateMysetUi();
}

// タスクを追加する
function addItem() {
  if (isSpinning) return; // 回っている間は追加できない

  const text = itemInput.value.trim(); // 前後の空白は自動で削除
  const error = validateTaskName(text, null);
  if (error) {
    showError(error);
    return;
  }

  showError("");

  // 最初のタスクを追加したとき＝ルーレットを作成したとき。ここで方式が確定する
  if (!rouletteCreated) {
    createRoulette();
  }

  items.push({ id: nextId++, text: text });

  itemInput.value = "";
  itemInput.focus();
  resultText.textContent = ""; // 項目が変わったので前回の結果は消す

  showRouletteLayout();
  renderTaskList();
  drawRoulette();
  updateSpinButton();
}

// 編集を始める
function startEdit(id) {
  if (isSpinning) return;
  editingId = id;
  showError("");
  renderTaskList();
}

// 編集をやめる
function cancelEdit() {
  editingId = null;
  showError("");
  renderTaskList();
}

// 編集した名前を保存する（並び順はそのまま）
function saveEdit(id, newName) {
  if (isSpinning) return;

  const error = validateTaskName(newName, id);
  if (error) {
    showError(error);
    return;
  }

  const item = items.find((it) => it.id === id);
  item.text = newName;

  editingId = null;
  showError("");
  resultText.textContent = "";
  renderTaskList();
  drawRoulette();
}

// 削除の確認ダイアログを出す
function confirmDelete(item) {
  if (isSpinning) return;

  showDialog("『" + item.text + "』を削除しますか？", [
    {
      label: "削除",
      className: "danger-btn",
      onClick: () => deleteItem(item.id),
    },
    { label: "キャンセル", className: "secondary-btn" },
  ]);
}

// タスクを削除する
function deleteItem(id) {
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) return;

  items.splice(index, 1);
  if (editingId === id) editingId = null;

  showError("");
  resultText.textContent = "";
  renderTaskList();
  drawRoulette();
  updateSpinButton();
}
