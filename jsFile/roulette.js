// ルーレットの作成・作り直し・回転

// 「回す」ボタンを押せるかどうかを更新する
function updateSpinButton() {
  spinBtn.disabled = isSpinning || items.length === 0;
  updateMysetUi(); // 保存ボタンとマイセット表示も合わせて更新する
}

// フォームで選ばれている方式を返す
function getSelectedMethod() {
  return document.querySelector('input[name="method"]:checked').value;
}

// 方式を画面に反映する（選択欄を隠して、方式の表示を出す）
function applyMethod(method) {
  methodChoices.classList.add("hidden"); // 方式は作成後に変更できないので、選択欄は隠す
  methodRadios.forEach((radio) => {
    radio.checked = radio.value === method;
  });
  methodNote.classList.remove("hidden");
  newRouletteBtn.classList.remove("hidden");
}

// ルーレットを作成済みにして、方式を確定する
function createRoulette() {
  rouletteCreated = true;
  rouletteMethod = getSelectedMethod();
  applyMethod(rouletteMethod);
}

// ルーレットを左に表示し、作成ボタンをルーレット下の左側へ移す
function showRouletteLayout() {
  rouletteArea.classList.remove("hidden");
  appContainer.classList.add("has-roulette");

  if (createTrigger.parentElement !== rouletteControls) {
    rouletteControls.prepend(createTrigger);
  }
}

// 一時保存したルーレットを元に戻す（統計画面から戻ってきたときなど）
function restoreRoulette() {
  const saved = loadSession();
  if (!saved || !saved.method || !Array.isArray(saved.items)) return;

  items.length = 0;
  saved.items.forEach((task) => items.push({ id: task.id, text: task.text }));
  nextId = saved.nextId || 1;
  rotation = saved.rotation || 0;
  rouletteCreated = true;
  rouletteMethod = saved.method;

  // 開いていたマイセットが、今も存在するときだけ結びつける
  currentMysetId = mysets.some((m) => m.id === saved.currentMysetId)
    ? saved.currentMysetId
    : null;

  applyMethod(rouletteMethod);
  resultText.textContent = saved.result || "";

  showRouletteLayout();
  renderTaskList();
  drawRoulette();
  updateSpinButton();
}

// 今のルーレットを破棄して、最初の状態に戻す
function resetRoulette() {
  items.length = 0;
  nextId = 1;
  editingId = null;
  rotation = 0;
  rouletteCreated = false;
  rouletteMethod = null;
  currentMysetId = null; // マイセットとの結びつきも外す（保存済みの内容は残る）

  resultText.textContent = "";
  methodBadge.textContent = "";
  itemInput.value = "";
  showError("");
  renderTaskList();

  // 方式の選択欄をもう一度表示して、選び直せるようにする（最初の選択はC型）
  methodChoices.classList.remove("hidden");
  methodRadios.forEach((radio) => {
    radio.checked = radio.value === "C";
  });
  methodNote.classList.add("hidden");
  newRouletteBtn.classList.add("hidden");

  // ルーレットを隠して、最初の画面の配置に戻す
  rouletteArea.classList.add("hidden");
  appContainer.classList.remove("has-roulette");
  sideArea.prepend(createTrigger); // 作成ボタンを右側（最初の位置）に戻す

  updateSpinButton();
}

// 作り直しの確認ダイアログを出す
function confirmNewRoulette() {
  if (isSpinning) return;

  let message;
  if (currentMysetId === null) {
    message =
      "今のルーレットを破棄して、新しく作成しますか？\nタスクはすべて消えます。";
  } else if (hasUnsavedChanges()) {
    message =
      "今のルーレットを閉じて、新しく作成しますか？\n未保存の変更は失われます。（登録済みのマイセットは残ります）";
  } else {
    message =
      "今のルーレットを閉じて、新しく作成しますか？\n（登録済みのマイセットは残ります）";
  }

  showDialog(message, [
    {
      label: "破棄して新規作成",
      className: "danger-btn",
      onClick: resetRoulette,
    },
    { label: "キャンセル", className: "secondary-btn" },
  ]);
}

// 回っているルーレットを止める（結果は無効）
function cancelSpin() {
  spinId++; // 動いている回転を無効にする
  isSpinning = false;
  resultText.textContent = "";
  updateSpinButton();
}

// ルーレットを回す
function spin() {
  // 0件のときは実行できない
  if (isSpinning || items.length === 0) return;

  isSpinning = true;
  const mySpinId = ++spinId;
  updateSpinButton();
  resultText.textContent = ""; // 回し始めたら前回の結果を消す

  const startRotation = rotation;
  const totalRotation = TWO_PI * (3 + Math.random() * 2); // 3〜5回転（止まる位置はランダム）
  const duration = 2000 + Math.random() * 1000; // 2〜3秒
  const startTime = performance.now();

  function frame(now) {
    if (mySpinId !== spinId) return; // 切り替えなどで中止された

    const t = Math.min((now - startTime) / duration, 1); // 進み具合 0〜1
    const eased = 1 - Math.pow(1 - t, 3); // 最初は速く、だんだん遅くなる

    rotation = startRotation + totalRotation * eased;
    drawRoulette();

    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      rotation = rotation % TWO_PI; // 角度が増え続けないよう1周以内に戻す
      isSpinning = false;

      // 針の下で止まったタスク
      const winnerIndex = getResultIndex();
      const winner = items[winnerIndex];
      resultText.textContent = winner.text;

      let message = "『" + winner.text + "』に決まりました！";

      // A型：選ばれたタスクを自動で削除する（確認画面は出さない）
      if (rouletteMethod === "A") {
        items.splice(winnerIndex, 1);
        message += "\n（A型のため、このタスクはルーレットから削除されました）";

        // マイセットに登録済みなら、マイセット本体からも削除して保存する
        if (currentMysetId !== null) {
          const mysetDeleted = removeTaskFromMyset(currentMysetId, winner.id);
          if (mysetDeleted) {
            message += "\n最後のタスクだったため、マイセットも削除されました。";
          }
        }
      }

      // C型：マイセットに登録済みなら、選出回数を記録する（統計）
      if (rouletteMethod === "C" && currentMysetId !== null) {
        if (!recordStats(currentMysetId, winner)) {
          message += "\n統計を保存できませんでした。";
        }
      }

      // 結果をポップアップで表示。「OK」を押したら画面を更新する
      showDialog(message, [
        {
          label: "OK",
          onClick: () => {
            renderTaskList();
            drawRoulette();
            updateSpinButton();
            refreshMysetListIfOpen();
          },
        },
      ]);
    }
  }

  requestAnimationFrame(frame);
}
