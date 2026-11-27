/**
 * POND FEAST · DOM 界面管理
 * ------------------------------------------------------------------
 * 负责：屏幕切换、HUD、暂停/结算/设置/说明/记分牌面板、toast、
 * 游戏内情境提示、分步新手教学（含手指/鼠标演示动画与跳过/重看）。
 */

import { GAME_CONFIG } from "../../config/game.config.js";
import { LEVELS } from "../../config/levels.js";
import { t, applyI18n, lang } from "../core/i18n.js";
import { Save } from "../core/save.js";

const $ = (id) => document.getElementById(id);

export class UI {
  constructor(audio) {
    this.audio = audio;
    this.onPlay = null;          // 由 main 注入
    this.onReplayTutorial = null;
    this._hintTimer = null;
    this._bindStatic();
  }

  /* ================= 屏幕管理 ================= */

  showScreen(name) {
    document.body.dataset.screen = name;
    for (const s of document.querySelectorAll(".screen")) s.classList.remove("active");
    const el = $(name === "menu" ? "screen-menu" : name === "game" ? "screen-game" : "screen-scoreboard");
    if (el) el.classList.add("active");
  }

  /* ================= 面板开关 ================= */

  openOverlay(id) {
    const el = $(id);
    if (!el) return;
    el.classList.remove("hidden");
    requestAnimationFrame(() => el.classList.add("show"));
    this.audio.play("ui_open", { volume: 0.6 });
  }
  closeOverlay(id) {
    const el = $(id);
    if (!el) return;
    el.classList.remove("show");
    setTimeout(() => el.classList.add("hidden"), 340);
  }
  isOpen(id) {
    const el = $(id);
    return !!el && el.classList.contains("show");
  }

  toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => el.classList.remove("show"), 2200);
  }

  /* ================= 静态事件绑定 ================= */

  _bindStatic() {
    // 主菜单
    $("btn-play").addEventListener("click", () => this.onPlay && this.onPlay("round"));
    $("btn-scoreboard").addEventListener("click", () => { this.renderBoard(); this.showScreen("scoreboard"); });
    $("board-back").addEventListener("click", () => this.showScreen("menu"));
    $("btn-howto").addEventListener("click", () => this.openOverlay("overlay-howto"));
    $("howto-close").addEventListener("click", () => this.closeOverlay("overlay-howto"));
    $("howto-close-x").addEventListener("click", () => this.closeOverlay("overlay-howto"));
    $("howto-watch").addEventListener("click", () => {
      this.closeOverlay("overlay-howto");
      this.onReplayTutorial && this.onReplayTutorial();
    });
    $("btn-settings").addEventListener("click", () => this.openOverlay("overlay-settings"));
    $("settings-close").addEventListener("click", () => this.closeOverlay("overlay-settings"));
    $("settings-done").addEventListener("click", () => this.closeOverlay("overlay-settings"));
    $("btn-share").addEventListener("click", () => this.openShare());

    // 暂停
    $("btn-pause").addEventListener("click", () => this.onPauseRequest && this.onPauseRequest());
    $("pause-resume").addEventListener("click", () => this.onResumeRequest && this.onResumeRequest());
    $("pause-restart").addEventListener("click", () => { this.closeOverlay("overlay-pause"); this.onRestartRequest && this.onRestartRequest(); });
    $("pause-quit").addEventListener("click", () => { this.closeOverlay("overlay-pause"); this.onQuitRequest && this.onQuitRequest(); });

    // 结算
    $("results-replay").addEventListener("click", () => { this.closeOverlay("overlay-results"); this.onPlay && this.onPlay("round"); });
    $("results-menu").addEventListener("click", () => { this.closeOverlay("overlay-results"); this.showScreen("menu"); this.refreshMenuStats(); });
    $("results-share").addEventListener("click", () => this.openShare());

    // ESC 暂停
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (this.isOpen("overlay-settings")) { this.closeOverlay("overlay-settings"); return; }
        if (this.isOpen("overlay-howto")) { this.closeOverlay("overlay-howto"); return; }
        if (this.isOpen("overlay-share")) { this.closeOverlay("overlay-share"); return; }
        if (document.body.dataset.screen === "game") this.onPauseRequest && this.onPauseRequest();
      }
    });
  }

  /** 由 main 注入 share 面板控制器 */
  attachShare(shareCtl) {
    this._share = shareCtl;
    $("share-close").addEventListener("click", () => shareCtl.close());
    $("share-close-x").addEventListener("click", () => shareCtl.close());
  }

  openShare(stats) {
    if (!this._share) return;
    this.openOverlay("overlay-share");
    this._share.open(stats);
  }

  /* ================= 菜单统计 ================= */

  refreshMenuStats() {
    const best = Save.getBest();
    const st = Save.getStats();
    $("stat-best").textContent = best.score || 0;
    $("stat-total").textContent = st.feasted || 0;
    $("stat-rounds").textContent = st.rounds || 0;
  }

  /* ================= 记分牌 ================= */

  renderBoard() {
    const list = $("board-list");
    list.innerHTML = "";
    const board = Save.getBoard();
    if (!board.length) {
      const li = document.createElement("li");
      li.className = "board-empty";
      li.textContent = t("board_empty");
      list.appendChild(li);
      return;
    }
    board.forEach((e, i) => {
      const li = document.createElement("li");
      li.className = "board-item" + (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "");
      li.style.animationDelay = (i * 0.05) + "s";
      const rank = document.createElement("span");
      rank.className = "board-rank";
      rank.textContent = String(i + 1);
      const name = document.createElement("span");
      name.className = "board-name";
      name.innerHTML = `${e.score} <small>${e.date || ""}${e.gold ? " · " + e.gold + "× GOLD" : ""}</small>`;
      const score = document.createElement("span");
      score.className = "board-score";
      score.textContent = "#" + (i + 1);
      // 排版：名次圈 | 分数 | 日期
      li.appendChild(rank);
      li.appendChild(name);
      li.appendChild(score);
      list.appendChild(li);
    });
  }

  /* ================= HUD ================= */

  setHudTime(left) {
    const el = $("hud-time");
    el.textContent = String(Math.ceil(left));
    $("hud-time-wrap").classList.toggle("urgent", left <= 5.05 && left > 0);
  }
  setHudScore(score) {
    $("hud-score").textContent = String(score);
  }
  setHudCombo(n) {
    const wrap = $("hud-combo-wrap");
    if (n >= 3) {
      wrap.classList.remove("hidden");
      $("hud-combo").textContent = "×" + n;
    } else {
      wrap.classList.add("hidden");
    }
  }

  /** 游戏内情境提示条 */
  hint(key, dur = 2) {
    const el = $("game-hint");
    el.textContent = t("hint_" + key);
    el.classList.add("show");
    clearTimeout(this._hintTimer);
    this._hintTimer = setTimeout(() => el.classList.remove("show"), dur * 1000);
  }

  /** 浮动判定字（+1 / +3 / Ouch!） */
  judge(x, y, text, bad = false) {
    const el = $("judge");
    el.style.left = (x / GAME_CONFIG.render.designWidth * 100) + "%";
    el.style.top = (y / GAME_CONFIG.render.designHeight * 100) + "%";
    el.textContent = text;
    el.classList.remove("pop", "bad");
    void el.offsetWidth; // 重置动画
    el.classList.add("pop");
    if (bad) el.classList.add("bad");
  }

  /* ================= 暂停 ================= */

  showPause() { this.openOverlay("overlay-pause"); }
  hidePause() { this.closeOverlay("overlay-pause"); }

  /* ================= 结算 ================= */

  showResults(stats, { isBest, rank, doubled = false } = {}) {
    $("res-score").textContent = stats.score;
    const best = Save.getBest();
    $("res-best").textContent = best.score;
    $("res-caught").querySelector(".result-value").textContent = stats.caught;
    $("res-gold").querySelector(".result-value").textContent = stats.gold;
    const acc = stats.strikes ? Math.round((stats.caught / stats.strikes) * 100) : 0;
    $("res-accuracy").querySelector(".result-value").textContent = acc + "%";
    $("res-streak").querySelector(".result-value").textContent = stats.bestStreak;
    const grade = [...LEVELS.grades].reverse().find((g) => stats.score >= g.min) || LEVELS.grades[0];
    $("res-grade").querySelector(".result-value").textContent = grade[lang() === "zh" ? "zh" : "en"] || grade.en;

    $("results-title").textContent = t(stats.score > 0 ? "results_win_title" : "results_title");
    $("results-newbest").classList.toggle("hidden", !isBest);
    $("res-doubled").style.display = doubled ? "" : "none";
    if (doubled) $("res-doubled").querySelector(".result-value").textContent = stats.score * 2;
    $("res-doubled").querySelector(".result-label").textContent = t("results_score") + " ×2";

    // 激励位按钮：仅当广告可用且得分>0 展示
    const dbl = $("results-double");
    dbl.hidden = true;
    this.openOverlay("overlay-results");
    if (isBest && stats.score > 0) this.audio.play("new_high");
    if (rank > 0 && rank <= 10) setTimeout(() => this.renderBoard(), 400);
  }

  /** 展示/隐藏「看广告翻倍」按钮 */
  showDoubleBtn(show, onDouble) {
    const btn = $("results-double");
    btn.hidden = !show;
    if (show) {
      btn.textContent = t("results_double");
      btn.onclick = () => onDouble && onDouble();
    }
  }

  /** 广告翻倍成功后的结算刷新 */
  applyDoubled(score) {
    $("res-score").textContent = score;
    $("res-best").textContent = Save.getBest().score;
    const row = $("res-doubled");
    row.style.display = "";
    row.querySelector(".result-value").textContent = score;
    this.showDoubleBtn(false);
  }

  /* ================= 设置 ================= */

  bindSettings(get, set) {
    const s = get();
    const bind = (id, key, fmt = (v) => v) => {
      const el = $(id);
      el.value = s[key];
      const out = $(id + "-val");
      if (out) out.textContent = fmt(s[key]);
      el.addEventListener("input", () => {
        const v = Number(el.value);
        if (out) out.textContent = fmt(v);
        set({ [key]: v });
      });
    };
    bind("set-master", "master", (v) => v + "%");
    bind("set-sfx", "sfx", (v) => v + "%");
    bind("set-music", "music", (v) => v + "%");

    const q = $("set-quality");
    q.value = s.quality;
    q.addEventListener("change", () => set({ quality: q.value }));

    // 昼夜分段按钮
    const segs = document.querySelectorAll("#set-theme .seg-btn");
    const syncTheme = () => {
      segs.forEach((b) => b.classList.toggle("active", b.dataset.theme === get().theme));
    };
    syncTheme();
    segs.forEach((b) => b.addEventListener("click", () => {
      set({ theme: b.dataset.theme });
      syncTheme();
    }));

    // 特效开关
    const motion = $("set-motion");
    const syncMotion = () => {
      motion.dataset.on = String(!!get().motion);
      motion.textContent = get().motion ? t("on") : t("off");
    };
    syncMotion();
    motion.addEventListener("click", () => { set({ motion: !get().motion }); syncMotion(); });

    // 重看教学
    $("set-tutorial").addEventListener("click", () => {
      this.closeOverlay("overlay-settings");
      this.onReplayTutorial && this.onReplayTutorial();
    });

    // 清档
    $("settings-reset").addEventListener("click", () => {
      if (confirm(t("set_reset_ask"))) {
        Save.clearAll();
        this.refreshMenuStats();
        this.toast(t("set_done"));
      }
    });
  }

  /* ================= 新手分步教学 ================= */

  /**
   * 播放教学。demoCtl: { spawnDemo(kind, lane), clearDemoBugs() }
   * steps: 依次展示手指/鼠标演示动画 + 气泡文案。
   */
  async playTutorial(demoCtl, { desktop }) {
    const overlay = $("tutorial");
    const bubble = $("tut-bubble");
    const hand = $("tut-hand");
    const mouse = $("tut-mouse");
    const dim = $("tut-dim");
    const tag = $("tut-tag");
    const title = $("tut-title");
    const body = $("tut-body");
    const skip = $("tut-skip");
    const next = $("tut-next");

    overlay.classList.remove("hidden");
    overlay.classList.add("show"); // .overlay 基类默认 opacity:0，必须加 .show 才真正可见
    dim.style.opacity = "0.9";
    let cancelled = false;
    const cancel = () => { cancelled = true; };
    skip.addEventListener("click", cancel, { once: true });
    next.addEventListener("click", cancel, { once: true });

    // 指针图示：桌面显示鼠标，移动端显示手指
    hand.style.display = desktop ? "none" : "";
    mouse.style.display = desktop ? "" : "none";

    const canvas = $("game-canvas");
    const toScreen = (dx, dy) => {
      // 设计坐标 → 页面坐标
      const r = canvas.getBoundingClientRect();
      const kx = r.width / GAME_CONFIG.render.designWidth;
      const ky = r.height / GAME_CONFIG.render.designHeight;
      return { x: r.left + dx * kx, y: r.top + dy * ky };
    };

    // 手指/鼠标演示：缓动飞到目标点，带点击涟漪
    const movePointerTo = (dx, dy) => {
      const el = desktop ? mouse : hand;
      const { x, y } = toScreen(dx, dy);
      el.style.transition = "transform .9s cubic-bezier(.45,0,.25,1)";
      el.style.transform = `translate(${x}px, ${y}px)`;
    };
    const hidePointer = () => {
      hand.style.opacity = "0";
      mouse.style.opacity = "0";
    };
    const showPointer = () => {
      hand.style.opacity = "1";
      mouse.style.opacity = "1";
    };
    showPointer();

    const steps = [
      {
        spawn: null,
        title: "tut_step1_title", body: "tut_step1_body",
        pointer: null, lane: null,
      },
      {
        spawn: { kind: "fly", lane: 3 },
        title: "tut_step2_title", body: "tut_step2_body",
        pointer: { kind: "fly", lane: 3 },
      },
      {
        spawn: { kind: "gold", lane: 2 },
        title: "tut_step3_title", body: "tut_step3_body",
        pointer: { kind: "gold", lane: 2 },
      },
      {
        spawn: { kind: "wasp", lane: 4 },
        title: "tut_step4_title", body: "tut_step4_body",
        pointer: { kind: "wasp", lane: 4 },
      },
    ];

    for (let i = 0; i < steps.length; i++) {
      if (cancelled) break;
      const st = steps[i];
      tag.textContent = (i + 1) + " / " + steps.length;
      title.textContent = t(st.title);
      body.textContent = t(st.body);

      // 出演示虫
      let bug = null;
      if (st.spawn) bug = demoCtl.spawnDemo(st.spawn.kind, st.spawn.lane);

      next.textContent = t(i === steps.length - 1 ? "howto_close" : "ok");

      bubble.classList.add("show");
      // 气泡位置：底部居中（不遮虫）
      bubble.style.left = "50%";
      bubble.style.bottom = "8%";

      if (st.pointer && bug) {
        // 等 bug 飞到悬停位后，手指/鼠标演示点向它
        await wait(650);
        if (cancelled) break;
        movePointerTo(bug.hoverX, bug.hoverY - 40);
        await wait(1000);
        if (cancelled) break;
        // 点击涟漪（ripple span 已带 CSS 动画，重触发一次）
        const rip = hand.querySelector(".tut-ripple");
        if (rip) { rip.style.animation = "none"; void rip.offsetWidth; rip.style.animation = ""; }
      } else {
        hidePointer();
      }

      await waitNext(cancel, next, skip, 5200);
      if (cancelled) break;
      bubble.classList.remove("show");
      await wait(260);
      if (bug) demoCtl.clearDemoBugs();
    }

    // 收尾
    overlay.classList.add("hidden");
    overlay.classList.remove("show");
    hidePointer();
    demoCtl.clearDemoBugs();
    Save.markTutorialSeen();
    if (!cancelled) this.toast(t("tut_replay_done"));
  }
}

/* ---------------------------------------------------------------- 工具 */

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** 等待「点击下一步/跳过」或超时 */
function waitNext(cancel, next, skip, timeoutMs) {
  return new Promise((resolve) => {
    let done = false;
    const fin = () => {
      if (done) return;
      done = true;
      next.removeEventListener("click", fin);
      skip.removeEventListener("click", fin);
      resolve();
    };
    next.addEventListener("click", fin);
    skip.addEventListener("click", fin);
    setTimeout(fin, timeoutMs);
  });
}
