/**
 * POND FEAST · 启动流程与总装配
 * ------------------------------------------------------------------
 * 1) i18n 初始化（默认英文） → 2) SDK 初始化 + 域名锁 → 3) 开屏三段动画
 * （站点网址 → 健康忠告 → 加载进度，音频/图片并行预载）→ 4) 主菜单
 * → 5) 首次进入播放分步教学 → 6) 游戏回合 → 结算/存档/分享。
 */

import { GAME_CONFIG } from "../config/game.config.js";
import { initI18n, applyI18n, t, lang } from "./core/i18n.js";
import { Save } from "./core/save.js";
import { AudioMgr } from "./core/audio.js";
import { guardDomain } from "./core/domain.js";
import { showInterstitial, showRewarded, adsAvailable } from "./core/ads.js";
import { Renderer } from "./art/renderer.js";
import { Engine } from "./game/engine.js";
import { UI } from "./ui/ui.js";
import { ShareCtl } from "./ui/share.js";

const $ = (id) => document.getElementById(id);

/* ============================================================ 全局对象 */

const audioManifest = {};
for (const k of Object.values(GAME_CONFIG.audio.bgm)) audioManifest[k] = k + ".wav";
for (const k of Object.values(GAME_CONFIG.audio.sfx)) audioManifest[k] = k + ".wav";

const audio = new AudioMgr(audioManifest);
const renderer = new Renderer($("game-canvas"));

const ui = new UI(audio);
let engine = null;
let shareCtl = null;
let running = false;
let lastTs = 0;

/* ============================================================ SDK */

function initSDK() {
  const cfg = {
    appId: "pond-feast",
    appName: "Pond Feast: Frog Tongue Frenzy",
    version: GAME_CONFIG.meta.version,
    domain: {
      enabled: true,
      allowedHosts: ["localhost", "127.0.0.1", "::1", "pipygames.com", "www.pipygames.com"],
      redirectUrl: "https://" + GAME_CONFIG.meta.site,
      redirectDelayMs: 3000,
      allowFileProtocol: true,
      allowIframe: true,
      debug: false,
    },
    ads: {
      enabled: false,
      provider: "mock",
      testMode: true,
    },
    debug: false,
  };
  try {
    if (window.GameSDK && window.GameSDK.init) {
      window.GameSDK.init(cfg);
      window.GameSDK.trackLoad("start");
    }
  } catch (e) {
    console.warn("[sdk] init fail:", e);
  }
}

/* ============================================================ 开屏 */

async function splash() {
  const el = $("loading");
  const phases = el.querySelectorAll(".loading-phase");
  const show = (i) => phases.forEach((p, k) => { p.style.display = k === i ? "" : "none"; });

  // ?fast=1：跳过开屏长驻时间（截图 / 自动化测试用）
  const fast = new URLSearchParams(location.search).has("fast");

  // 阶段 1：站点网址（1.4s）
  show(0);
  await wait(fast ? 150 : 1400);
  // 阶段 2：健康忠告 + 加载进度同页显示（忠告为页脚小字，进度条与真实资源加载联动）
  show(1);

  let assetsDone = false;
  const preload = preloadAssets((p) => {
    $("loading-fill").style.width = Math.round(p * 100) + "%";
    $("loading-pct").textContent = Math.round(p * 100) + "%";
    if (p >= 1) assetsDone = true;
  });

  // 进度条最长等 12 秒（网络差也要进菜单）
  await Promise.race([preload, wait(12000)]);
  if (!assetsDone) {
    $("loading-fill").style.width = "100%";
    $("loading-pct").textContent = "100%";
  }
  await wait(420);

  // 淡出开屏
  el.classList.add("done");
  setTimeout(() => el.remove(), 900);
  ui.showScreen("menu");
  ui.refreshMenuStats();
  tryMenuBgm();
  window.GameSDK && window.GameSDK.trackLoad && window.GameSDK.trackLoad("loaded");
  window.POND && (window.POND.ready = true); // 通知自动化脚本：可以开始采集了
}

/** 并行预载：背景图（渲染器）+ 音频解码，合并进度 */
async function preloadAssets(onProgress) {
  let imgP = 0, audP = 0;
  const bump = () => onProgress((imgP + audP) / 2);
  const bgTask = renderer.loadBackgrounds().then(() => { imgP = 1; bump(); }).catch(() => { imgP = 1; bump(); });
  const audTask = audio.preload((p) => { audP = p; bump(); });
  await Promise.all([bgTask, audTask]);
}

/* ============================================================ 音频解锁 */

function tryMenuBgm() {
  audio.playMusic(GAME_CONFIG.audio.bgm.menu, { volume: 0.9 });
}
function bindFirstGesture() {
  const unlock = () => {
    audio.unlock();
    if (document.body.dataset.screen === "menu") tryMenuBgm();
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
}

/* ============================================================ 游戏流程 */

function setupEngine() {
  engine = new Engine(renderer, audio, {
    onGo: () => ui.hint("go", 0.9),
    onTick: (left) => ui.setHudTime(left),
    onScore: (score, meta) => {
      ui.setHudScore(score);
      if (meta.wasp) {
        ui.judge(meta.x, meta.y, "Ouch!", true);
      } else {
        ui.judge(meta.x, meta.y, "+" + meta.pts, false);
        if (meta.streak >= 3) ui.setHudCombo(meta.streak);
      }
    },
    onCombo: (n) => { if (n < 3) ui.setHudCombo(0); },
    onHint: (key, dur) => ui.hint(key, dur),
    onStrike: () => {},
    onEnd: (stats) => endRound(stats),
  });
}

function startRound() {
  const theme = Save.getSettings().theme || "day";
  applyTheme(theme);
  ui.showScreen("game");
  ui.setHudScore(0);
  ui.setHudCombo(0);
  ui.setHudTime(GAME_CONFIG.round.duration);
  document.body.dataset.ingame = "1";

  // BGM 切换（昼夜不同曲）
  audio.playMusic(theme === "night" ? GAME_CONFIG.audio.bgm.night : GAME_CONFIG.audio.bgm.day);

  window.GameSDK && window.GameSDK.trackStart && window.GameSDK.trackStart({ mode: "classic" });
  engine.startRound(theme);
  running = true;
}

async function endRound(stats) {
  running = false;
  document.body.dataset.ingame = "";
  audio.stopMusic(0.8);

  // 存档
  const prevBest = Save.getBest().score;
  const isBest = stats.score > prevBest;
  if (isBest) Save.setBest(stats.score);
  const { rank } = Save.submitScore(stats.score, { gold: stats.gold });
  Save.addRound({ caught: stats.caught, gold: stats.gold, bestStreak: stats.bestStreak });

  window.GameSDK && window.GameSDK.trackWin && window.GameSDK.trackWin({ score: stats.score, best: Math.max(prevBest, stats.score) });

  ui.showResults(stats, { isBest, rank });
  ui.refreshMenuStats();

  // 激励位：成绩翻倍（广告可用且得分>0 时展示）
  if (adsAvailable() && stats.score > 0) {
    ui.showDoubleBtn(true, async () => {
      const r = await showRewarded("doubleScore");
      if (r && r.completed) {
        stats.score *= 2;
        if (stats.score > Save.getBest().score) Save.setBest(stats.score);
        Save.submitScore(stats.score, { gold: stats.gold });
        ui.applyDoubled(stats.score);
        window.GameSDK && window.GameSDK.trackCustom && window.GameSDK.trackCustom("ad_rewarded", { place: "doubleScore", ok: 1 });
      }
    });
  }

  // 插屏广告（每 3 回合一次，由 SDK/配置控频）
  try {
    const r = await showInterstitial("roundOver");
    if (r && r.shown && window.GameSDK) window.GameSDK.trackCustom && window.GameSDK.trackCustom("ad_interstitial", { place: "roundOver" });
  } catch (_) { /* 广告失败不影响流程 */ }
}

/* ---------- 教学流程 ---------- */

async function playWithTutorial() {
  const desktop = !("ontouchstart" in window) && !navigator.maxTouchPoints;
  if (!Save.isTutorialSeen()) {
    // 先进游戏画面，再叠教学
    ui.showScreen("game");
    ui.setHudTime(GAME_CONFIG.round.duration);
    document.body.dataset.ingame = "1";
    engine.startDemo(Save.getSettings().theme || "day");
    await ui.playTutorial(engine, { desktop });
    engine.quit();
    startRound();
  } else {
    startRound();
  }
}

/* ============================================================ 主题 */

function applyTheme(theme) {
  document.body.dataset.theme = theme;
  if (engine) engine.theme = theme;
  const segs = document.querySelectorAll("#set-theme .seg-btn");
  segs.forEach((b) => b.classList.toggle("active", b.dataset.theme === theme));
}

/* ============================================================ 设置 */

function setupSettings() {
  const get = () => Save.getSettings();
  const set = (patch) => {
    const s = Save.setSettings(patch);
    audio.setMaster(s.master / 100);
    audio.setSfx(s.sfx / 100);
    audio.setMusic(s.music / 100);
    if (patch.theme) {
      applyTheme(patch.theme);
      // 菜单里切昼夜同时换曲
      if (document.body.dataset.screen === "menu") {
        audio.playMusic(patch.theme === "night" ? GAME_CONFIG.audio.bgm.night : GAME_CONFIG.audio.bgm.menu);
      }
    }
    if (patch.quality) renderer.quality = patch.quality;
    if (patch.motion !== undefined) renderer.shakeScale = patch.motion ? 1 : 0;
  };

  ui.bindSettings(get, set);
  const s = get();
  audio.setMaster(s.master / 100);
  audio.setSfx(s.sfx / 100);
  audio.setMusic(s.music / 100);
  renderer.quality = s.quality || "auto";
  renderer.shakeScale = s.motion === false ? 0 : 1;
  applyTheme(s.theme || "day");
}

/* ============================================================ 主循环 */

function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;

  if (!engine) return;
  engine.update(dt);
  if (document.body.dataset.screen === "game") {
    renderer.render(engine.snapshot());
  }
}

/* ============================================================ 启动 */

async function boot() {
  // 1) 语言（默认英文）
  const { lang: L } = initI18n(Save.getLang());
  if (Save.getLang() !== L) Save.setLang(L);
  applyI18n();
  $("menu-keys").textContent = t("menu_keys");

  // 2) 域名锁（SDK 优先，本地兜底）
  //    返回 true = 已放行；false/undefined = 已进入锁定跳转流程
  const allowed = (() => {
    const sdk = window.GameSDK;
    if (sdk && sdk.protect && sdk.protect.guardDomain) {
      // SDK 语义相反：true = 已拦截并开始强制跳转 → 视为「不放行」
      return !sdk.protect.guardDomain({
        allowedHosts: ["localhost", "127.0.0.1", "::1", "pipygames.com", "www.pipygames.com"],
        redirectUrl: "https://" + GAME_CONFIG.meta.site,
        redirectDelayMs: 3000,
      });
    }
    return guardDomain();
  })();
  if (!allowed) return; // 已进入跳转流程

  // 3) 装配
  initSDK();
  setupEngine();
  setupSettings();

  shareCtl = new ShareCtl(audio, () => ({
    score: engine ? engine.stats.score : 0,
    best: Save.getBest().score,
    snapshotCanvas: renderer.canvas,
  }));
  ui.attachShare(shareCtl);

  // 画质自动档：移动端降配保证 60fps
  const s0 = Save.getSettings();
  if (!s0.quality || s0.quality === "auto") {
    const coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    renderer.quality = coarse ? "balanced" : "high";
  }

  ui.onPlay = () => playWithTutorial();
  ui.onPauseRequest = () => {
    if (engine.state === "playing") { engine.pause(); ui.showPause(); }
  };
  ui.onResumeRequest = () => { engine.resume(); ui.hidePause(); };
  ui.onRestartRequest = () => startRound();
  ui.onQuitRequest = () => {
    engine.quit();
    audio.stopMusic(0.4);
    document.body.dataset.ingame = "";
    ui.showScreen("menu");
    ui.refreshMenuStats();
    tryMenuBgm();
  };
  ui.onReplayTutorial = async () => {
    ui.showScreen("game");
    document.body.dataset.ingame = "1";
    engine.startDemo(Save.getSettings().theme || "day");
    await ui.playTutorial(engine, { desktop: !("ontouchstart" in window) && !navigator.maxTouchPoints });
    engine.quit();
    ui.showScreen("menu");
    ui.refreshMenuStats();
  };

  // 4) 开屏 + 主循环
  bindFirstGesture();
  requestAnimationFrame((ts) => { lastTs = ts; requestAnimationFrame(loop); });
  await splash();
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/* 全局错误兜底 */
window.addEventListener("error", (e) => {
  console.error("[fatal]", e.error || e.message);
});

/* ============================================================ 调试钩子 */
/* 供截图 / 录屏 / 自动化测试使用（正常玩家不触碰）：
 *   POND.ready                → 开屏结束、进入主菜单后为 true
 *   POND.debug.startGame()    → 直接开一局（跳过教学）
 *   POND.debug.setTheme(t)    → 切昼夜主题（day / night）
 *   POND.debug.autoplay(on)   → 自动捕食（录 GIF 用）
 *   POND.debug.clearSave()    → 清空存档
 *   POND.state()              → 当前分数 / 剩余时间 / 虫况快照
 */
window.POND = {
  ready: false,
  get engine() { return engine; },
  get renderer() { return renderer; },
  get ui() { return ui; },
  save: Save,
  get audio() { return audio; },
  debug: {
    startGame() {
      if (!engine) return;
      document.body.dataset.ingame = "1";
      ui.showScreen("game");
      ui.setHudScore(0);
      ui.setHudCombo(0);
      ui.setHudTime(GAME_CONFIG.round.duration);
      applyTheme(Save.getSettings().theme || "day");
      engine.startRound(Save.getSettings().theme || "day");
    },
    setTheme(theme) {
      const s = Save.setSettings({ theme });
      applyTheme(s.theme);
    },
    autoplay(on) {
      clearInterval(window.POND._autoTimer);
      if (!on) { window.POND._autoTimer = 0; return; }
      // 每 0.45s 找一只最近的可捕虫直接出手（strike 内部自带舌程限位；黄蜂绕行）
      window.POND._autoTimer = setInterval(() => {
        if (!engine || engine.state !== "playing" || engine.demo) return;
        let best = null, bestD = 1e9;
        for (const b of engine.bugs) {
          if (b.dead || b.exiting || b.kind === "wasp") continue;
          const d = Math.hypot(b.x - engine.frog.x, b.y - engine.frog.y);
          if (d < bestD) { best = b; bestD = d; }
        }
        if (best) engine.strike(best.x, best.y);
      }, 450);
    },
    clearSave() { Save.clearAll(); },
  },
  state() {
    if (!engine) return null;
    return {
      state: engine.state, demo: !!engine.demo,
      score: engine.stats.score, caught: engine.stats.caught,
      gold: engine.stats.gold, streak: engine.stats.streak,
      left: Math.max(0, Math.ceil(engine.roundLeft || 0)),
      bugs: engine.bugs.filter((b) => !b.dead && !b.exiting).length,
    };
  },
};

boot();
