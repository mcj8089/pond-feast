/**
 * POND FEAST · 本地存档模块
 * ------------------------------------------------------------------
 * localStorage 封装：最高分、前十记分牌、累计统计、设置、教学记录。
 * 全部键位带 pond-feast 前缀；隐私模式读写失败时静默降级为内存存档。
 */

const PREFIX = "pond-feast:";
const KEY_BEST = PREFIX + "best";
const KEY_BOARD = PREFIX + "board";
const KEY_STATS = PREFIX + "stats";
const KEY_SETTINGS = PREFIX + "settings";
const KEY_TUTORIAL = PREFIX + "tutorial-seen";
const KEY_LANG = PREFIX + "lang";

/* 隐私模式兜底：内存对象 */
const mem = new Map();

function readRaw(key) {
  try { return localStorage.getItem(key); } catch (_) { return mem.get(key) ?? null; }
}
function writeRaw(key, val) {
  try { localStorage.setItem(key, val); } catch (_) { mem.set(key, val); }
}

function readJSON(key, fallback) {
  const raw = readRaw(key);
  if (!raw) return fallback;
  try { return JSON.parse(raw); } catch (_) { return fallback; }
}

export const Save = {
  /* ---------------- 最高分 ---------------- */
  getBest() {
    return readJSON(KEY_BEST, { score: 0, date: "" });
  },
  setBest(score) {
    writeRaw(KEY_BEST, JSON.stringify({ score, date: new Date().toISOString().slice(0, 10) }));
  },

  /* ---------------- 前十记分牌 ---------------- */
  getBoard() {
    const list = readJSON(KEY_BOARD, []);
    return Array.isArray(list) ? list : [];
  },
  /** 提交分数：返回 { rank }（未上榜返回 -1） */
  submitScore(score, meta = {}) {
    if (score <= 0) return { rank: -1 };
    const board = this.getBoard();
    const entry = { score, date: new Date().toISOString().slice(0, 10), gold: meta.gold || 0 };
    board.push(entry);
    board.sort((a, b) => b.score - a.score);
    const rank = board.findIndex((e) => e === entry) + 1;
    writeRaw(KEY_BOARD, JSON.stringify(board.slice(0, 10)));
    return { rank };
  },
  clearBoard() {
    writeRaw(KEY_BOARD, JSON.stringify([]));
  },

  /* ---------------- 累计统计 ---------------- */
  getStats() {
    return readJSON(KEY_STATS, { feasted: 0, gold: 0, rounds: 0, bestStreak: 0 });
  },
  addRound({ caught = 0, gold = 0, bestStreak = 0 } = {}) {
    const s = this.getStats();
    s.feasted += caught;
    s.gold += gold;
    s.rounds += 1;
    s.bestStreak = Math.max(s.bestStreak, bestStreak);
    writeRaw(KEY_STATS, JSON.stringify(s));
    return s;
  },

  /* ---------------- 设置 ---------------- */
  getSettings() {
    return readJSON(KEY_SETTINGS, {
      master: 85, sfx: 80, music: 60,
      quality: "auto", theme: "day", motion: true,
    });
  },
  setSettings(patch) {
    const s = Object.assign(this.getSettings(), patch);
    writeRaw(KEY_SETTINGS, JSON.stringify(s));
    return s;
  },

  /* ---------------- 教学 / 语言 ---------------- */
  isTutorialSeen() {
    return readRaw(KEY_TUTORIAL) === "1";
  },
  markTutorialSeen() {
    writeRaw(KEY_TUTORIAL, "1");
  },
  resetTutorial() {
    try { localStorage.removeItem(KEY_TUTORIAL); } catch (_) { mem.delete(KEY_TUTORIAL); }
  },
  getLang() { return readRaw(KEY_LANG); },
  setLang(lang) { writeRaw(KEY_LANG, lang); },

  /* ---------------- 全清 ---------------- */
  clearAll() {
    [KEY_BEST, KEY_BOARD, KEY_STATS].forEach((k) => {
      try { localStorage.removeItem(k); } catch (_) { mem.delete(k); }
    });
  },
};
