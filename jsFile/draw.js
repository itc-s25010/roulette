// ルーレットの描画

// ルーレットを描く
function drawRoulette() {
  const size = canvas.width;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 30; // 上に針を描く余白を残す

  ctx.clearRect(0, 0, size, size);

  // タスクが0件のときは、灰色の円盤を表示する
  if (items.length === 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TWO_PI);
    ctx.fillStyle = "#64748b";
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("タスクがありません", cx, cy);

    drawPointer(cx, cy, radius);
    return;
  }

  const angle = TWO_PI / items.length; // 1項目あたりの角度

  items.forEach((item, i) => {
    // 真上から時計回りに並べる。rotationの分だけ全体がずれる
    const start = -Math.PI / 2 + angle * i + rotation;

    // 扇形（色は並んでいる順番で決める）
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, start, start + angle);
    ctx.closePath();
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.fill();

    // 扇形の間の白い境目線（項目が1つだけのときは不要）
    if (items.length > 1) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 文字（扇形の中心線に沿って、外側に寄せて描く）
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(start + angle / 2);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1;
    ctx.fillText(item.text, radius - 20, 0, radius * 0.7);
    ctx.restore();
  });

  drawPointer(cx, cy, radius);
}

// 針（てっぺんで下向き）を描く。円盤が回っても針は動かない
function drawPointer(cx, cy, radius) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy - radius - 16); // 左上
  ctx.lineTo(cx + 14, cy - radius - 16); // 右上
  ctx.lineTo(cx, cy - radius + 14); // 先端（円盤に少し食い込む）
  ctx.closePath();

  ctx.fillStyle = "#1e293b";
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fill();

  ctx.shadowColor = "transparent"; // 縁取りには影を付けない
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

// 針の下にある項目の番号を返す
function getResultIndex() {
  const angle = TWO_PI / items.length;
  // 針は真上にある。円盤がrotationだけ時計回りに回ったので、
  // 針が指しているのは、元の位置から反時計回りにrotationの所
  const offset = ((-rotation % TWO_PI) + TWO_PI) % TWO_PI;
  return Math.floor(offset / angle) % items.length;
}
