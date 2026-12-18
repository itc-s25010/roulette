// 定数と、アプリの状態（変数）

// 円盤の色。並んでいる順に、上から順番に使う
const COLORS = [
  "#ef4444", // 1. 赤
  "#ea580c", // 2. 橙
  "#e9e500", // 3. 黄
  "#16a34a", // 4. 緑
  "#3b82f6", // 5. 青
  "#8b5cf6", // 6. 紫
  "#d946ef", // 7. マゼンタ
];

const TWO_PI = Math.PI * 2;
const MAX_TASK_LENGTH = 30; // タスク名の最大文字数
const MAX_MYSET_NAME_LENGTH = 20; // マイセット名の最大文字数
const STORAGE_KEY = "taskRoulette.mysets"; // LocalStorageの保存先の名前
const SESSION_KEY = "taskRoulette.session"; // 今のルーレットを一時保存する場所（タブを閉じると消える）

// タスクのリスト。中身は { id: 識別番号, text: タスク名 }
const items = [];
let nextId = 1; // 次のタスクに付ける識別番号
let editingId = null; // 編集中のタスクのid（編集していなければnull）

let rouletteCreated = false; // ルーレットが作成済みか（最初のタスクを追加すると作成済みになる）
let rouletteMethod = null; // ルーレットの方式。"A" か "C"

let rotation = 0; // 円盤の現在の回転角度（ラジアン）
let isSpinning = false; // 回っている最中かどうか
let spinId = 0; // 回転ごとの番号（切り替えで回転を止めるのに使う）

// マイセットのリスト。中身は { id, name, method, tasks: [{ id, text }] }
// 起動時にmain.jsで読み込む
let mysets = [];
let currentMysetId = null; // 今のルーレットが登録されているマイセットのid（未登録ならnull）
let editingMysetId = null; // 名前を編集中のマイセットのid
