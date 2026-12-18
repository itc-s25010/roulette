// 統計の計算（メイン画面と統計画面の両方で使う）
//
// 統計は、マイセットの中の stats に保存する。
//   stats: [{ id: タスクのid, name: タスク名, count: 選出回数 }]
// stats がない（undefined）マイセットは、統計を開始していない。

// 統計を開始しているマイセットか
function hasStats(myset) {
  return Array.isArray(myset.stats);
}

// 選ばれたタスクの選出回数を1つ増やす（なければ作る）
// task: { id, text }
function recordSelection(myset, task) {
  if (!hasStats(myset)) myset.stats = [];

  let entry = myset.stats.find((e) => e.id === task.id);
  if (!entry) {
    entry = { id: task.id, count: 0 };
    myset.stats.push(entry);
  }

  entry.count += 1;
}

// マイセットを保存するときに、統計をタスクの内容に合わせる
// ・マイセットにないタスク（削除されたタスク）の統計は消す
// ・名前を変更しただけのタスクは、idが同じなので統計はそのまま引き継がれる
function syncStats(myset) {
  if (!hasStats(myset)) return;

  const liveIds = new Set(myset.tasks.map((t) => t.id));
  myset.stats = myset.stats.filter((entry) => liveIds.has(entry.id));
}

// 統計画面に表示する行を作る
// 戻り値: { rows: [{ rank, name, count, percent }], total: 合計選出回数 }
function buildStatsRows(myset) {
  const stats = hasStats(myset) ? myset.stats : [];

  // 今あるタスク（選出0回も含む）
  const rows = myset.tasks.map((task) => {
    const entry = stats.find((e) => e.id === task.id);
    return { name: task.text, count: entry ? entry.count : 0 };
  });

  const total = rows.reduce((sum, row) => sum + row.count, 0);

  // 選出回数の多い順に並べる（同じ回数は元の順番のまま）
  rows.sort((a, b) => b.count - a.count);

  rows.forEach((row) => {
    // 同順位あり（1位、2位、2位、4位）
    row.rank = 1 + rows.filter((other) => other.count > row.count).length;

    // 選出割合：小数点以下1桁まで、四捨五入
    row.percent =
      total === 0
        ? "0.0"
        : (Math.round((row.count * 1000) / total) / 10).toFixed(1);
  });

  return { rows: rows, total: total };
}
