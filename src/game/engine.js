/**
 * POND FEAST · 游戏引擎
 * ------------------------------------------------------------------
 * 还原原作核心循环：30 秒回合内，苍蝇从两侧飞入 6 条泳道悬停/掠过，
 * 玩家移动瞄准（青蛙眼睛跟随），点击弹舌命中即得分。
 * 扩展玩法：金苍蝇（+3）、黄蜂（蜇麻舌头 1.2s）、连击统计。
 * 状态机：idle → countdown(GO) → playing → ended；demo 模式供教学使用。
 */

import { GAME_CONFIG, FROG, WAVES } from "../../config/game.config.js";
import { LEVELS, phaseAt } from "../../config/levels.js";

const D = GAME_CONFIG.render.designWidth;
const H = GAME_CONFIG.render.designHeight;

/** 青蛙嘴部锚点（与 painter 中嘴的相对位置一致） */
function mouthAnchor(fx, fy) {
  return { x: fx, y: fy - 58 };
}

export class Engine {
  /**
   * @param {Renderer} renderer  渲染器
   * @param {AudioMgr} audio    音频
   * @param {object}   hooks    { onTick, onScore, onCombo, onEnd, onHint, onStrike }
   */
  constructor(renderer, audio, hooks) {
    this.renderer = renderer;
    this.audio = audio;
    this.hooks = hooks;

    this.theme = "day";
    this.state = "idle";          // idle | go | playing | ended
    this.demo = false;            // 教学演示模式：不计时不判分
    this.time = 0;                // 全局动画时钟
    this.roundLeft = GAME_CONFIG.round.duration;
    this.inputEnabled = false;

    // 运行时实体
    this.bugs = [];
    this.particles = [];
    this.ripples = [];
    this.halos = [];
    this.spawnTimer = 0;
    this.lanes = [];

    // 统计
    this.stats = this.resetStats();

    // 青蛙状态
    this.frog = {
      x: D * FROG.x, y: H * FROG.y,
      lookX: D / 2, lookY: 200,
      blink: 0, mouthOpen: 0, squash: 0, stun: 0, lean: 0,
      blinkTimer: 2.4,
    };

    // 舌头
    this.tongue = { active: false, phase: "out", t: 0, mx: 0, my: 0, sx: 0, sy: 0, tx: 0, ty: 0, w: 22, carry: [], hitKinds: new Set() };

    // 引导
    this.idleTime = 0;
    this.firstFlyShown = false;
    this.hintTimer = 0;

    // 输入绑定
    this._bindInput();
  }

  resetStats() {
    return { score: 0, caught: 0, gold: 0, strikes: 0, misses: 0, streak: 0, bestStreak: 0, waspStings: 0 };
  }

  /* ================================================== 输入 */

  _bindInput() {
    const cvs = this.renderer.canvas;
    const pos = (e) => {
      const p = e.touches ? e.touches[0] : e;
      return this.renderer.toDesign(p.clientX, p.clientY);
    };

    cvs.addEventListener("pointermove", (e) => {
      const p = pos(e);
      this.frog.lookX = p.x;
      this.frog.lookY = p.y;
      // 跟随的视线能轻微驱动嘴部预张（微表情）
    });

    cvs.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const p = pos(e);
      this.frog.lookX = p.x;
      this.frog.lookY = p.y;
      this.strike(p.x, p.y);
    }, { passive: false });
  }

  /* ================================================== 回合控制 */

  /** 开始回合（theme 由外部传入） */
  startRound(theme = "day") {
    this.theme = theme;
    this.bugs.length = 0;
    this.particles.length = 0;
    this.ripples.length = 0;
    this.halos.length = 0;
    this.stats = this.resetStats();
    this.roundLeft = GAME_CONFIG.round.duration;
    this.spawnTimer = 0.4;
    this.state = "go";
    this.inputEnabled = false;
    this.demo = false;
    this.idleTime = 0;
    this.firstFlyShown = false;
    this.frog.stun = 0;
    this.frog.mouthOpen = 0;
    this._closeTongue();
    this.croakTimer = this._nextCroakDelay();
    this.audio.play("pond_ambient", { volume: 0.5 });
    // 开场应一声蛙鸣，宣告"池塘营业中"
    this._playCroak();
    // GO! 提示 0.8 秒后正式开始
    this.hooks.onGo && this.hooks.onGo();
    setTimeout(() => {
      if (this.state === "go") {
        this.state = "playing";
        this.inputEnabled = true;
      }
    }, 800);
  }

  /** 教学演示模式：不计时、慢速出怪、可指定虫种 */
  startDemo(theme = "day") {
    this.startRound(theme);
    this.state = "playing";
    this.demo = true;
    this.inputEnabled = true;
    this.roundLeft = GAME_CONFIG.round.duration;
    this.spawnTimer = 999; // 停用自动出怪，由 spawnDemo 驱动
  }

  /** 教学用：生成一只指定类型的教学虫 */
  spawnDemo(kind, laneIdx = 2) {
    const lane = Math.max(0, Math.min(WAVES.lanes - 1, laneIdx));
    const bug = this._makeBug(kind, lane, Math.random() < 0.5 ? 1 : -1);
    bug.linger = 999;          // 教学虫常驻
    bug.lingerMax = 999;
    bug.demo = true;
    this.bugs.push(bug);
    return bug;
  }

  clearDemoBugs() {
    for (const b of this.bugs) b.exiting = true;
  }

  pause() {
    if (this.state === "playing") this.state = "paused";
  }
  resume() {
    if (this.state === "paused") this.state = "playing";
  }
  quit() {
    this.state = "idle";
    this._closeTongue();
    this.bugs.length = 0;
  }

  /* ================================================== 出怪 */

  _laneY(i) {
    const t = WAVES.laneTop + (i / (WAVES.lanes - 1)) * (WAVES.laneBottom - WAVES.laneTop);
    return H * t;
  }

  _makeBug(kind, lane, dir) {
    const y = this._laneY(lane) + (Math.random() - 0.5) * 26;
    const speed = WAVES.crossSpeedMin + Math.random() * (WAVES.crossSpeedMax - WAVES.crossSpeedMin);
    const hx = dir > 0 ? D * (0.24 + Math.random() * 0.52) : D * (0.24 + Math.random() * 0.52);
    return {
      kind, lane, dir,
      x: dir > 0 ? -40 : D + 40,
      y, hoverX: hx, hoverY: y,
      speed: kind === "gold" ? speed * 1.45 : kind === "wasp" ? speed * 0.9 : speed,
      state: "enter",
      linger: 0,
      lingerMax: WAVES.lingerMin + Math.random() * (WAVES.lingerMax - WAVES.lingerMin),
      wobbleSeed: Math.random() * 100,
      wingPhase: Math.random(),
      z: Math.random(),
      ang: dir > 0 ? 0 : Math.PI,
      r: 20, // 命中半径
      dead: false,
    };
  }

  _spawnAuto(progress) {
    const ph = phaseAt(progress);
    const nightMod = this.theme === "night" ? LEVELS.nightMod : {};
    const every = ph.spawnEvery * (nightMod.spawnEveryMul || 1) * (this.demo ? 2.2 : 1);
    if (this.spawnTimer > 0 || this.bugs.filter((b) => !b.dead).length >= ph.maxFlies) return;

    // 决定虫种：基础概率 + 阶段/昼夜修正
    let goldChance = WAVES.goldChance + ph.goldBonus + (nightMod.goldBonus || 0);
    let waspChance = (WAVES.waspChance + ph.waspBonus + (nightMod.waspBonus || 0)) * (this.demo ? 0 : 1);
    const roll = Math.random();
    let kind = "fly";
    if (roll < waspChance) kind = "wasp";
    else if (roll < waspChance + goldChance) kind = "gold";

    const lane = Math.floor(Math.random() * WAVES.lanes);
    const dir = Math.random() < 0.5 ? 1 : -1;
    const bug = this._makeBug(kind, lane, dir);
    bug.lingerMax += ph.lingerBonus;
    this.bugs.push(bug);
    this.spawnTimer = every * (0.75 + Math.random() * 0.5);
  }

  /* ================================================== 环境蛙鸣 */

  /** 下一次蛙叫的随机间隔（秒） */
  _nextCroakDelay() {
    const A = GAME_CONFIG.ambient;
    return A.croakMin + Math.random() * (A.croakMax - A.croakMin);
  }

  /** 播放一声蛙叫：音量/速率小幅随机，避免同一段循环感 */
  _playCroak() {
    const A = GAME_CONFIG.ambient;
    this.audio.play(GAME_CONFIG.audio.sfx.croak, {
      volume: A.croakVolume * (0.8 + Math.random() * 0.4),
      rate: A.rateMin + Math.random() * (A.rateMax - A.rateMin)
    });
  }

  /* ================================================== 弹舌 */

  strike(tx, ty) {
    if (!this.inputEnabled || this.frog.stun > 0 || this.tongue.active) return;
    // 出手即清除闲置引导
    this.idleTime = 0;
    this.halos = this.halos.filter((h) => h.tag !== "idle");
    const m = mouthAnchor(this.frog.x, this.frog.y);

    // 距离限制（原作舌头可达全屏，这里限制到 tongueRange）
    const range = Math.hypot(D, H) * FROG.tongueRange;
    const dx = tx - m.x, dy = ty - m.y;
    const dist = Math.hypot(dx, dy);
    if (dist > range) {
      tx = m.x + (dx / dist) * range;
      ty = m.y + (dy / dist) * range;
    }

    this.tongue.active = true;
    this.tongue.phase = "out";
    this.tongue.t = 0;
    this.tongue.mx = m.x; this.tongue.my = m.y;
    this.tongue.sx = m.x; this.tongue.sy = m.y;
    this.tongue.tx = tx; this.tongue.ty = ty;
    this.tongue.carry = [];
    this.tongue.hitKinds = new Set();

    this.stats.strikes += 1;
    this.frog.mouthOpen = 1;
    this.frog.squash = 0.22;
    // 身体朝弹舌方向倾斜（左右弹舌的方向感），update 中自动回正
    this.frog.lean = Math.max(-1, Math.min(1, (tx - m.x) / 260));
    this.audio.play("tongue_whip", { rate: 0.92 + Math.random() * 0.16 });
    this.hooks.onStrike && this.hooks.onStrike();
  }

  _closeTongue() {
    this.tongue.active = false;
    this.tongue.carry = [];
    this.frog.mouthOpen = 0;
  }

  /** 舌尖扫掠命中检测 */
  _tongueHits(tipX, tipY, isOutPhase) {
    const R = FROG.tipRadius;
    for (const b of this.bugs) {
      if (b.dead || b.exiting) continue;
      const d = Math.hypot(b.x - tipX, b.y - tipY);
      if (d < R + b.r * 0.8) {
        if (b.kind === "wasp") {
          if (!isOutPhase || this.tongue.hitKinds.has(b)) continue;
          this.tongue.hitKinds.add(b);
          this._onWasp(b);
        } else {
          if (this.tongue.hitKinds.has(b)) continue;
          this.tongue.hitKinds.add(b);
          b.dead = true;
          this.tongue.carry.push(b);
          this._onCatch(b);
        }
      }
    }
  }

  _onCatch(bug) {
    const isGold = bug.kind === "gold";
    const pts = isGold ? GAME_CONFIG.round.goldScore : GAME_CONFIG.round.flyScore;
    this.stats.score += pts;
    this.stats.caught += 1;
    if (isGold) this.stats.gold += 1;
    this.stats.streak += 1;
    this.stats.bestStreak = Math.max(this.stats.bestStreak, this.stats.streak);

    // 特效与音效
    this._burst(bug.x, bug.y, isGold ? "gold" : "leaf", isGold ? 16 : 10);
    this._ripple(this.frog.x, this.frog.y + 40, isGold ? 34 : 24);
    this.audio.play(isGold ? "catch_gold" : "catch_fly", { rate: 1 + Math.min(0.4, this.stats.streak * 0.03) });
    this.renderer.kick(isGold ? 6 : 3.5);

    this.hooks.onScore && this.hooks.onScore(this.stats.score, { x: bug.x, y: bug.y, pts, gold: isGold, streak: this.stats.streak });
    this.idleTime = 0;
    if (isGold) this.hooks.onHint && this.hooks.onHint("gold", 1.6);
  }

  _onWasp(bug) {
    bug.dead = true;
    bug.stung = true;
    this.stats.waspStings += 1;
    this.stats.streak = 0;
    this.frog.stun = FROG.stingStunTime;
    this.frog.mouthOpen = 0;
    this._closeTongue();
    this._burst(bug.x, bug.y, "sting", 14);
    this.renderer.kick(GAME_CONFIG.camera.stingShake);
    this.audio.play("wasp_sting");
    this.hooks.onHint && this.hooks.onHint("wasp", 2);
    this.hooks.onScore && this.hooks.onScore(this.stats.score, { x: bug.x, y: bug.y, pts: 0, wasp: true, streak: 0 });
  }

  /* ================================================== 特效工具 */

  _burst(x, y, type, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 160;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        life: 0.5 + Math.random() * 0.4, max: 0.9,
        r: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 8,
        shape: type === "gold" ? "star" : Math.random() < 0.5 ? "drop" : "glow",
        hue: type === "gold" ? "#ffd76e" : type === "sting" ? "#ff9277" : "#bfe86a",
      });
    }
  }

  _ripple(x, y, r) {
    this.ripples.push({ x, y, r, life: 1.1, max: 1.1 });
  }

  /* ================================================== 主循环 */

  /** 由 main.js 的 rAF 循环驱动；paused 时仍渲染但不推进逻辑 */
  update(dt) {
    this.time += dt;

    // 眨眼
    this.frog.blinkTimer -= dt;
    if (this.frog.blinkTimer <= 0) {
      this.frog.blinkTimer = 2.6 + Math.random() * 3.4;
      this._blinkT = 0.16;
    }
    if (this._blinkT > 0) {
      this._blinkT -= dt;
      const k = Math.max(0, this._blinkT / 0.16);
      this.frog.blink = Math.sin(k * Math.PI);
    } else this.frog.blink = 0;

    // 压扁恢复
    this.frog.squash = Math.max(0, this.frog.squash - dt / FROG.hopTime);
    // 弹舌倾斜回正（指数缓动，约 0.4s 归位）
    this.frog.lean *= Math.max(0, 1 - dt * 7);
    // 眩晕恢复
    if (this.frog.stun > 0) this.frog.stun = Math.max(0, this.frog.stun - dt);
    // 嘴随舌头状态开合
    if (!this.tongue.active) this.frog.mouthOpen = Math.max(0, this.frog.mouthOpen - dt * 6);

    if (this.state === "paused" || this.state === "idle") {
      this._updateParticles(dt);
      return;
    }

    // 计时（demo 不倒计时）
    if (this.state === "playing" && !this.demo) {
      this.roundLeft -= dt;
      const left = Math.max(0, this.roundLeft);
      this.hooks.onTick && this.hooks.onTick(left);
      // 最后 5 秒滴答
      if (left <= 5.02 && left > 0) {
        const cell = Math.ceil(left);
        if (cell !== this._lastTickCell) {
          this._lastTickCell = cell;
          this.audio.play("count_tick");
          if (cell === 5) this.hooks.onHint && this.hooks.onHint("time_low", 1.4);
        }
      }
      if (this.roundLeft <= 0) {
        this._endRound();
        return;
      }
      // 出怪（按回合进度取阶段）
      const progress = 1 - this.roundLeft / GAME_CONFIG.round.duration;
      this.spawnTimer -= dt;
      this._spawnAuto(progress);

      // 随机环境蛙鸣：间隔随机、音调速随机，模拟远处其他青蛙
      this.croakTimer -= dt;
      if (this.croakTimer <= 0) {
        this.croakTimer = this._nextCroakDelay();
        this._playCroak();
      }
    } else {
      this.spawnTimer -= dt;
    }

    // 闲置引导检测（仅正式回合）
    if (this.state === "playing" && !this.demo && this.inputEnabled) {
      this.idleTime += dt;
      if (!this.tongue.active && this.idleTime > GAME_CONFIG.tutorial.idleHintAfter && this.bugs.some((b) => !b.dead && !b.exiting)) {
        this._updateIdleHint(dt);
      } else if (this.tongue.active) {
        this.idleTime = 0;
        this.halos.length = 0;
      }
    }

    this._updateBugs(dt);
    this._updateTongue(dt);
    this._updateParticles(dt);
    this._updateHalos(dt);
  }

  /** 闲置提示：给最近的可捕虫挂光环 + 箭头 */
  _updateIdleHint(dt) {
    const alive = this.bugs.filter((b) => !b.dead && !b.exiting && b.kind !== "wasp");
    if (!alive.length) return;
    let best = alive[0];
    let bd = Infinity;
    for (const b of alive) {
      const d = Math.hypot(b.x - this.frog.x, b.y - this.frog.y);
      if (d < bd) { bd = d; best = b; }
    }
    // 光环常驻到玩家出手
    if (!this.halos.some((h) => h.tag === "idle")) {
      this.halos.push({ x: best.x, y: best.y, r: 30, t: 0, tag: "idle", follow: best });
      this.hooks.onHint && this.hooks.onHint("first_fly", 2.6);
    }
    const h = this.halos.find((h) => h.tag === "idle");
    if (h && h.follow) { h.x = h.follow.x; h.y = h.follow.y; }
  }

  _updateBugs(dt) {
    for (const b of this.bugs) {
      if (b.dead && !b.stung) continue;
      b.wingPhase = (b.wingPhase + dt * 9) % 1;

      // 金蝇拖尾
      if (b.kind === "gold") {
        if (!b.trail) b.trail = [];
        if (Math.random() < 0.5) {
          b.trail.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 0.5, max: 0.5, r: 2 + Math.random() * 2.5, rot: 0, spin: 6, shape: "glow", hue: "#ffe08a" });
        }
        for (const p of b.trail) p.life -= dt;
        b.trail = b.trail.filter((p) => p.life > 0);
      }

      if (b.exiting || b.stung) {
        // 离场：加速飞向最近的屏幕外
        const ex = b.dir > 0 ? D + 80 : -80;
        b.x += (ex > b.x ? 1 : -1) * Math.abs(b.speed) * 1.6 * dt;
        b.y += Math.sin(this.time * 3 + b.wobbleSeed) * 20 * dt;
        b.ang = ex > b.x ? 0 : Math.PI;
        if ((ex > b.x && b.x > D + 60) || (ex < b.x && b.x < -60)) b.gone = true;
        continue;
      }

      if (b.state === "enter") {
        // 飞向悬停点
        const dx = b.hoverX - b.x, dy = b.hoverY - b.y;
        const d = Math.hypot(dx, dy);
        if (d < 12) {
          b.state = "hover";
        } else {
          b.x += (dx / d) * b.speed * dt;
          b.y += (dy / d) * b.speed * dt;
          b.ang = dx > 0 ? 0 : Math.PI;
        }
      } else if (b.state === "hover") {
        b.linger += dt;
        // 悬停微动（八边形抖翅感：小幅随机漂移）
        const wob = Math.sin(this.time * 5.2 + b.wobbleSeed) * 8;
        const wob2 = Math.cos(this.time * 3.7 + b.wobbleSeed * 1.3) * 5;
        const tgtX = b.hoverX + wob * (b.kind === "gold" ? 2.1 : 1);
        const tgtY = b.hoverY + wob2;
        b.x += (tgtX - b.x) * Math.min(1, dt * 5);
        b.y += (tgtY - b.y) * Math.min(1, dt * 5);
        // 朝向玩家出舌方向看一眼（金蝇更机警）
        const lookA = Math.atan2(this.frog.y - 500 - b.y, this.frog.x - b.x);
        b.ang = Math.abs(lookA) < 1.4 && b.kind === "gold" ? (lookA > 0 ? 0 : Math.PI) : b.dir > 0 ? 0 : Math.PI;
        if (b.linger >= b.lingerMax && !b.demo) b.exiting = true;
      }
    }
    this.bugs = this.bugs.filter((b) => !b.gone && !(b.dead && !b.stung && !this.tongue.carry.includes(b)));
    // 被叼走的虫从列表移除（由 tongue.carry 引用绘制）
    this.bugs = this.bugs.filter((b) => !this.tongue.carry.includes(b) || !this.tongue.active);
  }

  _updateTongue(dt) {
    const tg = this.tongue;
    if (!tg.active) return;
    tg.t += dt;

    if (tg.phase === "out") {
      const k = Math.min(1, tg.t / FROG.tongueOutTime);
      const e = 1 - Math.pow(1 - k, 3); // easeOutCubic
      const cx = tg.sx + (tg.tx - tg.sx) * e;
      const cy = tg.sy + (tg.ty - tg.sy) * e;
      tg._tipX = cx; tg._tipY = cy;
      this._tongueHits(cx, cy, true);
      // 有猎物则锁定收舌；无猎物到达终点后收
      if (tg.carry.length || k >= 1) {
        if (tg.carry.length) {
          tg.tx = tg.carry[0].x; tg.ty = tg.carry[0].y; // 吸附到猎物位置
        }
        tg.phase = "back";
        tg.t = 0;
        if (!tg.carry.length) {
          this.stats.misses += 1;
          this.hooks.onCombo && this.hooks.onCombo(0);
        }
      }
    } else {
      const k = Math.min(1, tg.t / FROG.tongueBackTime);
      const e = 1 - Math.pow(1 - k, 2);
      // 收回：tip 从当前点回到嘴
      const fx = tg.sx, fy = tg.sy;
      tg._tipX = tg.tx + (fx - tg.tx) * e;
      tg._tipY = tg.ty + (fy - tg.ty) * e;
      // 猎物贴着舌尖
      for (const b of tg.carry) { b.x = tg._tipX; b.y = tg._tipY; }
      if (k >= 1) {
        // 吞咽：张嘴小动画
        this.frog.mouthOpen = 0.7;
        this._closeTongue();
        this.hooks.onCombo && this.hooks.onCombo(this.stats.streak);
      }
    }
  }

  _updateParticles(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt; // 重力
      p.rot += p.spin * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const r of this.ripples) r.life -= dt;
    this.ripples = this.ripples.filter((r) => r.life > 0);
  }

  _updateHalos(dt) {
    for (const h of this.halos) { h.t += dt; h.x = h.follow ? h.follow.x : h.x; h.y = h.follow ? h.follow.y : h.y; }
    this.halos = this.halos.filter((h) => !h.follow || (h.follow && !h.follow.dead && !h.follow.exiting));
  }

  _endRound() {
    this.state = "ended";
    this.inputEnabled = false;
    this._closeTongue();
    // 全部幸存虫飞走
    for (const b of this.bugs) b.exiting = true;
    this.audio.play("time_up");
    this.hooks.onEnd && this.hooks.onEnd({ ...this.stats });
  }

  /* ================================================== 渲染快照 */

  /** 汇总当前帧渲染状态给 renderer */
  snapshot() {
    const tg = this.tongue;
    return {
      theme: this.theme,
      time: this.time,
      quality: this.renderer.quality,
      frog: {
        x: this.frog.x, y: this.frog.y,
        lookX: this.frog.lookX, lookY: this.frog.lookY,
        blink: this.frog.blink, mouthOpen: this.frog.mouthOpen,
        squash: this.frog.squash, stun: this.frog.stun,
        lean: this.frog.lean,
      },
      tongue: tg.active ? {
        active: true,
        mx: tg.mx, my: tg.my,
        tx: tg._tipX ?? tg.tx, ty: tg._tipY ?? tg.ty,
        w: tg.w,
        carry: tg.carry,
      } : null,
      bugs: this.bugs,
      particles: this.particles,
      ripples: this.ripples,
      halos: this.halos,
      arrow: null,
    };
  }
}
