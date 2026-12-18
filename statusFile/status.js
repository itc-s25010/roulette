// 統計画面の動き

const STORAGE_KEY = "taskRoulette.mysets"; // メイン画面（state.js）と同じ保存先

const NO_STATS_MESSAGE =
  "統計結果がありません（統計機能を利用した場合、C型ルーレットをマイセットに登録、またはルーレットを回してください）";

const searchInput = document.getElementById("status-search-input");
const searchBtn = document.getElementById("status-search-btn");
const resultArea = document.getElementById("status-result");
const dialogOverlay = document.getElementById("dialog-overlay");
const dialogMessage = document.getElementById("dialog-message");
const dialogButtons = document.getElementById("dialog-buttons");

let mysets = [];

// ---- 共通の部品 ----
function loadMysets() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return []; // 読めなかったときは空として扱う
  }
}

function saveMysets(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch (e) {
    return false;
  }
}

function makeButton(label, className, onClick) {
  const btn = document.createElement("button");
  btn.textContent = label;
  btn.className = className;
  btn.addEventListener("click", onClick);
  return btn;
}

function isEnter(e) {
  return e.key === "Enter" && !e.isComposing && e.keyCode !== 229;
}

function showDialog(message, buttons) {
  dialogMessage.textContent = message;
  dialogButtons.innerHTML = "";
  buttons.forEach((b) => {
    dialogButtons.appendChild(
      makeButton(b.label, b.className || "", () => {
        dialogOverlay.classList.add("hidden");
        if (b.onClick) b.onClick();
      }),
    );
  });
  dialogOverlay.classList.remove("hidden");
}

// ---- 表示 ----
function appendMessage(text) {
  const div = document.createElement("div");
  div.className = "status-message";
  div.textContent = text;
  resultArea.appendChild(div);
}

// 統計がある場合のカード：ランキングと選出割合
function createStatsCard(myset) {
  const { rows, total } = buildStatsRows(myset);

  const card = document.createElement("div");
  card.className = "status-card";

  // 見出し：マイセット名と、リセットボタン
  const head = document.createElement("div");
  head.className = "status-card-head";

  const titleBox = document.createElement("div");
  const title = document.createElement("h2");
  title.className = "status-card-title";
  title.textContent = myset.name;
  const meta = document.createElement("p");
  meta.className = "status-card-meta";
  meta.textContent = myset.method + "型・合計 " + total + " 回";
  titleBox.appendChild(title);
  titleBox.appendChild(meta);

  head.appendChild(titleBox);
  head.appendChild(
    makeButton("統計をリセット", "task-btn danger-btn", () =>
      confirmReset(myset),
    ),
  );
  card.appendChild(head);

  // ランキングの表
  const wrap = document.createElement("div");
  wrap.className = "status-table-wrap";

  const table = document.createElement("table");
  table.className = "status-table";

  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  ["順位", "タスク", "回数", "割合"].forEach((label, i) => {
    const th = document.createElement("th");
    th.textContent = label;
    if (i >= 2) th.className = "num";
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  rows.forEach((row) => {
    const tr = document.createElement("tr");

    const rankTd = document.createElement("td");
    rankTd.textContent = row.rank + "位";

    const nameTd = document.createElement("td");
    nameTd.className = "task-cell";
    nameTd.textContent = row.name;

    const countTd = document.createElement("td");
    countTd.className = "num";
    countTd.textContent = row.count + " 回";

    const ratioTd = document.createElement("td");
    ratioTd.className = "num";
    ratioTd.textContent = row.percent + "%";
    const bar = document.createElement("div");
    bar.className = "ratio-bar";
    const fill = document.createElement("span");
    fill.className = "ratio-bar-fill";
    fill.style.width = row.percent + "%";
    bar.appendChild(fill);
    ratioTd.appendChild(bar);

    tr.appendChild(rankTd);
    tr.appendChild(nameTd);
    tr.appendChild(countTd);
    tr.appendChild(ratioTd);
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);

  wrap.appendChild(table);
  card.appendChild(wrap);
  return card;
}

// 統計がないマイセットのカード（検索で見つかったとき）
function createNoStatsCard(myset) {
  const card = document.createElement("div");
  card.className = "status-card";

  const title = document.createElement("h2");
  title.className = "status-card-title";
  title.textContent = myset.name;

  const message = document.createElement("p");
  message.className = "status-card-meta";
  message.textContent = NO_STATS_MESSAGE;

  card.appendChild(title);
  card.appendChild(message);
  return card;
}

// 画面全体を描き直す
function renderStatus() {
  resultArea.innerHTML = "";
  const word = searchInput.value.trim();

  let targets;
  if (word === "") {
    // 検索欄が空：統計があるマイセットをすべて表示
    targets = mysets.filter(hasStats);
    if (targets.length === 0) {
      appendMessage(NO_STATS_MESSAGE);
      return;
    }
  } else {
    // 検索：名前が完全一致するマイセットだけ（部分一致はしない）
    targets = mysets.filter((m) => m.name === word);
    if (targets.length === 0) {
      appendMessage("検索結果がありません");
      return;
    }
  }

  targets.forEach((myset) => {
    resultArea.appendChild(
      hasStats(myset) ? createStatsCard(myset) : createNoStatsCard(myset),
    );
  });
}

// ---- 統計のリセット ----
function confirmReset(myset) {
  showDialog(
    "『" +
      myset.name +
      "』の統計情報をリセットしますか？\n選出回数がすべて0になります。\nタスク一覧とマイセットの設定は残ります。この操作は元に戻せません。",
    [
      {
        label: "リセット",
        className: "danger-btn",
        onClick: () => resetStats(myset.id),
      },
      { label: "キャンセル", className: "secondary-btn" },
    ],
  );
}

function resetStats(id) {
  // stats を空にする（タスクは0回として表示され、削除済みタスクの記録は消える）
  const nextList = mysets.map((m) => (m.id === id ? { ...m, stats: [] } : m));

  if (!saveMysets(nextList)) {
    showDialog(
      "保存できませんでした。ブラウザの設定や空き容量を確認してください。",
      [{ label: "OK" }],
    );
    return;
  }

  mysets = nextList;
  renderStatus();
}

// ---- イベント ----
searchBtn.addEventListener("click", renderStatus);
searchInput.addEventListener("keydown", (e) => {
  if (isEnter(e)) renderStatus();
});
// 検索欄を空にしたら、全件表示に戻す
searchInput.addEventListener("input", () => {
  if (searchInput.value.trim() === "") renderStatus();
});

// 表示されたとき（戻るボタンで戻ってきたときも）、最新の保存内容を読み込んで表示する
window.addEventListener("pageshow", () => {
  mysets = loadMysets();
  renderStatus();
});
