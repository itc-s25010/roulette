// マイセット（登録・一覧・編集・削除・切り替え）

// マイセット名のチェック。問題があればエラー文、なければ空文字を返す
function validateMysetName(name) {
  if (name === "") {
    return "マイセット名を入力してください。";
  }
  if ([...name].length > MAX_MYSET_NAME_LENGTH) {
    return (
      "マイセット名は" + MAX_MYSET_NAME_LENGTH + "文字以内で入力してください。"
    );
  }
  return "";
}

// ---- 保存状態（手動保存） ----

// 今開いているマイセットを返す（登録していないルーレットならnull）
function getCurrentMyset() {
  if (currentMysetId === null) return null;
  return mysets.find((m) => m.id === currentMysetId) || null;
}

// 保存していない変更があるか（タスクの内容・順番が、保存済みと違うか）
function hasUnsavedChanges() {
  const myset = getCurrentMyset();
  if (!myset) return false;
  if (myset.tasks.length !== items.length) return true;
  return items.some(
    (item, i) =>
      item.id !== myset.tasks[i].id || item.text !== myset.tasks[i].text,
  );
}

// 「変更を保存」ボタンと、ルーレット上のマイセット表示を更新する
function updateMysetUi() {
  const myset = getCurrentMyset();
  const unsaved = hasUnsavedChanges();

  // マイセットのルーレットに未保存の変更があるときだけ表示する
  mysetUpdateBtn.classList.toggle("hidden", !unsaved);
  mysetUpdateBtn.disabled = isSpinning; // 回っている間は押せない（薄く表示）

  if (rouletteCreated && myset) {
    mysetStatus.textContent =
      "マイセット：" + myset.name + (unsaved ? "（未保存の変更あり）" : "");
  } else {
    mysetStatus.textContent = "";
  }
  mysetStatus.classList.toggle("unsaved", unsaved);
}

// 保存できない理由があれば文を返す（なければ空文字）
function getSaveBlockMessage() {
  if (items.length === 0) {
    return "タスクが1件もないため保存できません。\nマイセットを削除したい場合は、マイセット一覧から削除してください。";
  }
  return "";
}

// 今のタスクの内容を、開いているマイセットに上書き保存する。成功したらtrue
function saveCurrentMyset() {
  const myset = getCurrentMyset();
  if (!myset) return false;

  const nextList = mysets.map((m) =>
    m.id === myset.id
      ? { ...m, tasks: items.map((item) => ({ id: item.id, text: item.text })) }
      : m,
  );
  if (!saveMysets(nextList)) {
    showSaveFailed();
    return false;
  }

  mysets = nextList;
  updateMysetUi();
  return true;
}

// 「変更を保存」ボタンを押したとき
function onUpdateButtonClick() {
  if (isSpinning || !hasUnsavedChanges()) return;

  const blockMessage = getSaveBlockMessage();
  if (blockMessage) {
    showDialog(blockMessage, [{ label: "OK" }]);
    return;
  }

  const name = getCurrentMyset().name;
  if (saveCurrentMyset()) {
    showDialog("『" + name + "』の変更を保存しました。", [{ label: "OK" }]);
  }
}

// ---- 登録 ----

// 「マイセット登録」ボタンを押したとき
function openMysetSave() {
  if (isSpinning) return;

  // ルーレットがない（タスクが1件もない）とき
  if (items.length === 0) {
    showDialog("ルーレットを作成してください", [{ label: "OK" }]);
    return;
  }

  // すでに登録済みのルーレットは、ここからは登録しない
  if (currentMysetId !== null) {
    showDialog("このルーレットはすでにマイセットに登録されています。", [
      { label: "OK" },
    ]);
    return;
  }

  mysetNameInput.value = "";
  mysetNameError.textContent = "";
  mysetSaveOverlay.classList.remove("hidden");
  mysetNameInput.focus();
}

function closeMysetSave() {
  mysetSaveOverlay.classList.add("hidden");
}

// 登録画面で「登録」を押したとき
function submitMysetSave() {
  const name = mysetNameInput.value.trim(); // 前後の空白は自動で削除
  const error = validateMysetName(name);
  if (error) {
    mysetNameError.textContent = error;
    return;
  }

  // 同じ名前は登録できるが、警告を出す
  if (mysets.some((m) => m.name === name)) {
    showDialog(
      "同じ名前のマイセットがすでにあります。\nこのまま登録しますか？",
      [
        { label: "登録する", onClick: () => registerMyset(name) },
        { label: "キャンセル", className: "secondary-btn" },
      ],
    );
    return;
  }

  registerMyset(name);
}

// 今のルーレットをマイセットとして保存する
function registerMyset(name) {
  const myset = {
    id: generateId(),
    name: name,
    method: rouletteMethod,
    tasks: items.map((item) => ({ id: item.id, text: item.text })),
  };

  const nextList = [...mysets, myset];
  if (!saveMysets(nextList)) {
    showSaveFailed();
    return;
  }

  mysets = nextList;
  currentMysetId = myset.id;
  updateMysetUi();
  closeMysetSave();
  showDialog("『" + name + "』をマイセットに登録しました。", [{ label: "OK" }]);
}

// A型：選ばれたタスクをマイセット本体からも削除して保存する
// マイセット自体を削除したらtrueを返す
function removeTaskFromMyset(mysetId, taskId) {
  const myset = mysets.find((m) => m.id === mysetId);
  if (!myset) return false;

  myset.tasks = myset.tasks.filter((task) => task.id !== taskId);

  let deleted = false;
  if (myset.tasks.length === 0) {
    // 最後のタスクを消化したら、マイセット自体を削除する
    mysets = mysets.filter((m) => m.id !== mysetId);
    currentMysetId = null;
    deleted = true;
  }

  saveMysets(mysets);
  return deleted;
}

// ---- 一覧 ----

// 一覧に「該当なし」などの文を出す
function appendMysetMessage(text) {
  const li = document.createElement("li");
  li.className = "myset-empty";
  li.textContent = text;
  mysetList.appendChild(li);
}

// マイセット一覧を描き直す
function renderMysetList() {
  mysetList.innerHTML = "";

  if (mysets.length === 0) {
    appendMysetMessage(
      "マイセットはまだありません。ルーレットを作成して「マイセット登録」を押してください。",
    );
    return;
  }

  // 部分一致で検索（大文字・小文字は区別しない。空欄なら全部表示）
  const word = mysetSearchInput.value.trim().toLowerCase();
  const matched = mysets.filter((m) => m.name.toLowerCase().includes(word));

  if (matched.length === 0) {
    appendMysetMessage("検索結果がありません");
    return;
  }

  let editInput = null;

  matched.forEach((myset) => {
    const li = document.createElement("li");
    li.className = "myset-row";

    if (myset.id === editingMysetId) {
      // 名前の編集中：入力欄と「保存」「キャンセル」
      const input = document.createElement("input");
      input.type = "text";
      input.value = myset.name;

      const errorEl = document.createElement("p");
      errorEl.className = "form-error";

      const submit = () => saveMysetName(myset.id, input.value.trim(), errorEl);
      input.addEventListener("keydown", (e) => {
        if (isEnter(e)) submit();
        if (e.key === "Escape") cancelMysetEdit();
      });

      const actions = document.createElement("div");
      actions.className = "myset-actions";
      actions.appendChild(makeButton("保存", "task-btn", submit));
      actions.appendChild(
        makeButton("キャンセル", "task-btn secondary-btn", cancelMysetEdit),
      );

      li.appendChild(input);
      li.appendChild(actions);
      li.appendChild(errorEl);
      editInput = input;
    } else {
      // 通常の行：上段は名前と情報、下段はボタン
      const main = document.createElement("div");
      main.className = "myset-main";

      const name = document.createElement("span");
      name.className = "myset-name";
      name.textContent = myset.name;

      const info = document.createElement("span");
      info.className = "myset-info";
      info.textContent = myset.method + "型・" + myset.tasks.length + "件";

      main.appendChild(name);
      main.appendChild(info);

      const actions = document.createElement("div");
      actions.className = "myset-actions";

      if (myset.id === currentMysetId) {
        const current = document.createElement("span");
        current.className = "myset-current";
        current.textContent = "表示中";
        actions.appendChild(current);
      } else {
        // 切り替えは回転中でも押せる
        actions.appendChild(
          makeButton("切り替え", "task-btn", () => requestSwitch(myset)),
        );
      }

      // 編集・削除は回転中は押せない
      const editBtn = makeButton("編集", "task-btn", () =>
        startMysetEdit(myset.id),
      );
      editBtn.disabled = isSpinning;
      const deleteBtn = makeButton("削除", "task-btn danger-btn", () =>
        confirmDeleteMyset(myset),
      );
      deleteBtn.disabled = isSpinning;
      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);

      li.appendChild(main);
      li.appendChild(actions);
    }

    mysetList.appendChild(li);
  });

  // 編集に入ったら入力欄にカーソルを置く
  if (editInput) {
    editInput.focus();
    editInput.select();
  }
}

// 一覧が開いているときだけ描き直す
function refreshMysetListIfOpen() {
  if (!mysetListOverlay.classList.contains("hidden")) {
    renderMysetList();
  }
}

// 「マイセット一覧」ボタンを押したとき
function openMysetList() {
  mysetSearchInput.value = "";
  editingMysetId = null;
  renderMysetList();
  mysetListOverlay.classList.remove("hidden");
}

function closeMysetList() {
  editingMysetId = null;
  mysetListOverlay.classList.add("hidden");
}

// ---- 名前の編集・削除 ----

// 名前の編集を始める・やめる
function startMysetEdit(id) {
  if (isSpinning) return;
  editingMysetId = id;
  renderMysetList();
}

function cancelMysetEdit() {
  editingMysetId = null;
  renderMysetList();
}

// 編集した名前を保存する。同じ名前は登録できるが、警告を出す
function saveMysetName(id, newName, errorEl) {
  if (isSpinning) return;

  const error = validateMysetName(newName);
  if (error) {
    errorEl.textContent = error;
    return;
  }

  if (mysets.some((m) => m.id !== id && m.name === newName)) {
    showDialog(
      "同じ名前のマイセットがすでにあります。\nこのまま変更しますか？",
      [
        { label: "変更する", onClick: () => applyMysetName(id, newName) },
        { label: "キャンセル", className: "secondary-btn" },
      ],
    );
    return;
  }

  applyMysetName(id, newName);
}

function applyMysetName(id, newName) {
  const nextList = mysets.map((m) => {
    if (m.id !== myset.id) return m;

    const updated = {
      ...m,
      tasks: items.map((item) => ({ id: item.id, text: item.text })),
    };
    syncStats(updated); // 名前の変更・同名の再登録を統計に反映する
    return updated;
  });

  mysets = nextList;
  updateMysetUi();
  editingMysetId = null;
  renderMysetList();
}

// 削除の確認ダイアログを出す
function confirmDeleteMyset(myset) {
  if (isSpinning) return;

  showDialog(
    "『" +
      myset.name +
      "』を削除しますか？\n登録されているタスクと統計情報も削除されます。\nこの操作は元に戻せません。",
    [
      {
        label: "削除",
        className: "danger-btn",
        onClick: () => deleteMyset(myset.id),
      },
      { label: "キャンセル", className: "secondary-btn" },
    ],
  );
}

function deleteMyset(id) {
  const nextList = mysets.filter((m) => m.id !== id);
  if (!saveMysets(nextList)) {
    showSaveFailed();
    return;
  }

  mysets = nextList;
  if (editingMysetId === id) editingMysetId = null;

  // 表示中のマイセットを削除したら、画面のルーレットは一時ルーレット（未登録）になる
  if (currentMysetId === id) currentMysetId = null;
  updateMysetUi();

  renderMysetList();
}

// ---- 切り替え ----

// 切り替えを始める
function requestSwitch(myset) {
  // 回転中：確認画面なしで、回転を止めて切り替える（結果は無効。削除や記録もしない）
  if (isSpinning) {
    cancelSpin();
    loadMyset(myset.id);
    return;
  }

  // 未保存の変更があるとき：3つの選択肢を出す
  if (hasUnsavedChanges()) {
    const currentName = getCurrentMyset().name;
    showDialog(
      "『" +
        currentName +
        "』に未保存の変更があります。\n『" +
        myset.name +
        "』に切り替える前に、保存しますか？",
      [
        { label: "保存して切り替える", onClick: () => saveAndSwitch(myset.id) },
        {
          label: "保存せずに切り替える",
          className: "danger-btn",
          onClick: () => loadMyset(myset.id),
        },
        { label: "キャンセル", className: "secondary-btn" },
      ],
    );
    return;
  }

  // 通常時：確認画面を出す
  let message = "『" + myset.name + "』に切り替えますか？";
  if (currentMysetId === null && items.length > 0) {
    message +=
      "\n今のルーレットはマイセットに登録されていないため、タスクは消えます。";
  }

  showDialog(message, [
    { label: "切り替える", onClick: () => loadMyset(myset.id) },
    { label: "キャンセル", className: "secondary-btn" },
  ]);
}

// 保存してから切り替える（保存できなかったときは切り替えない）
function saveAndSwitch(targetId) {
  const blockMessage = getSaveBlockMessage();
  if (blockMessage) {
    showDialog(blockMessage, [{ label: "OK" }]);
    return;
  }

  if (saveCurrentMyset()) {
    loadMyset(targetId);
  }
}

// マイセットの内容をルーレットに読み込む
function loadMyset(id) {
  const myset = mysets.find((m) => m.id === id);
  if (!myset) return;

  items.length = 0;
  myset.tasks.forEach((task) => items.push({ id: task.id, text: task.text }));
  // 次のタスクのidは、タスクと統計の両方のidより大きくする
  const usedIds = [
    ...myset.tasks.map((task) => task.id),
    ...(myset.stats || []).map((entry) => entry.id),
  ];
  nextId = usedIds.reduce((max, id) => Math.max(max, Number(id)), 0) + 1;

  editingId = null;
  rotation = 0;
  rouletteCreated = true;
  rouletteMethod = myset.method;
  currentMysetId = myset.id;

  applyMethod(myset.method);
  resultText.textContent = "";
  itemInput.value = "";
  showError("");

  showRouletteLayout();
  renderTaskList();
  drawRoulette();
  updateSpinButton();
  closeMysetList();
}

// ---- 統計 ----

// C型：選ばれたタスクの選出回数を記録して、すぐ保存する。成功したらtrue
function recordStats(mysetId, task) {
  const myset = mysets.find((m) => m.id === mysetId);
  if (!myset) return false;

  recordSelection(myset, task);
  return saveMysets(mysets);
}

// 統計画面へ移動する
function goToStatus() {
  if (isSpinning) return;

  // ルーレットの状態は、戻ってきたときに自動で復元される
  location.href = "status.html";
}
