// 起動時の処理と、ボタンのイベント登録

// 保存されているマイセットを読み込む
mysets = loadMysets();

// 統計画面などから戻ってきたときに、ルーレットを元の状態に戻す
restoreRoulette();

// ページを離れるとき（統計画面への移動・再読み込みなど）に、ルーレットの状態を一時保存する
window.addEventListener("pagehide", saveSession);

// ルーレットの作成・タスク追加
createTrigger.addEventListener("click", () => {
  createTrigger.classList.add("hidden");
  spinBtn.classList.add("hidden"); // 項目追加中は「回す」ボタンを隠す
  formContainer.classList.remove("hidden");
});

cancelBtn.addEventListener("click", () => {
  itemInput.value = "";
  editingId = null;
  showError("");
  renderTaskList();
  formContainer.classList.add("hidden");
  createTrigger.classList.remove("hidden");
  spinBtn.classList.remove("hidden"); // フォームを閉じたら「回す」ボタンを戻す
});

newRouletteBtn.addEventListener("click", confirmNewRoulette);
addBtn.addEventListener("click", addItem);
itemInput.addEventListener("keydown", (e) => {
  if (isEnter(e)) addItem();
});
spinBtn.addEventListener("click", spin);

// マイセット
mysetSaveBtn.addEventListener("click", openMysetSave);
mysetSaveOk.addEventListener("click", submitMysetSave);
mysetSaveCancel.addEventListener("click", closeMysetSave);
mysetNameInput.addEventListener("keydown", (e) => {
  if (isEnter(e)) submitMysetSave();
});
mysetListBtn.addEventListener("click", openMysetList);
mysetListClose.addEventListener("click", closeMysetList);
mysetSearchInput.addEventListener("input", renderMysetList);
mysetUpdateBtn.addEventListener("click", onUpdateButtonClick);

statusBtn.addEventListener("click", goToStatus);
