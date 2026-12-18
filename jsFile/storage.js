// LocalStorageへの保存・読み込み

// 保存されているマイセットを読み込む
function loadMysets() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return []; // 読めなかったときは空として扱う
  }
}

// マイセットを保存する。成功したらtrue
function saveMysets(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch (e) {
    return false; // 容量オーバー・保存が禁止されている、など
  }
}

// 保存に失敗したときのお知らせ
function showSaveFailed() {
  showDialog(
    "保存できませんでした。ブラウザの設定や空き容量を確認してください。",
    [{ label: "OK" }],
  );
}

// 今のルーレットの状態を一時保存する（統計画面へ移動するときなどに使う）
function saveSession() {
  try {
    // ルーレットがまだ作られていないときは、保存しない（前の内容も消す）
    if (!rouletteCreated) {
      sessionStorage.removeItem(SESSION_KEY);
      return;
    }

    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        method: rouletteMethod,
        items: items,
        nextId: nextId,
        currentMysetId: currentMysetId,
        rotation: rotation,
        result: resultText.textContent,
      }),
    );
  } catch (e) {
    // 保存できなくても、アプリの動きには影響しないので何もしない
  }
}

// 一時保存したルーレットの状態を読み込む（なければnull）
function loadSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}
