/**
 * POND FEAST · 池塘盛宴 · 波次与难度数值表
 * ------------------------------------------------------------------
 * 原作为单一 30 秒街机回合；本表把一回合切成三个阶段（Phase），
 * 实现「开局温和 → 中段加速 → 结尾狂欢」的平滑难度曲线，
 * 并为昼夜主题各配一份微调数值。改难度只改这里。
 */

export const LEVELS = {
  /* 阶段定义：t0/t1 为该阶段起止（占回合进度 0~1） */
  phases: [
    {
      id: "warmup",
      t0: 0.0,
      t1: 0.35,
      /** 出怪间隔（秒） */
      spawnEvery: 1.0,
      /** 苍蝇横穿速度倍率 */
      speedMul: 0.85,
      /** 金蝇概率加成 */
      goldBonus: 0.02,
      /** 黄蜂概率加成（开局不出黄蜂，保护新手） */
      waspBonus: -0.08,
      /** 同屏上限 */
      maxFlies: 4,
      /** 引导期：第一阶段苍蝇停留更久，方便瞄准 */
      lingerBonus: 0.5
    },
    {
      id: "rally",
      t0: 0.35,
      t1: 0.72,
      spawnEvery: 0.72,
      speedMul: 1.0,
      goldBonus: 0.0,
      waspBonus: 0.0,
      maxFlies: 5,
      lingerBonus: 0
    },
    {
      id: "frenzy",
      t0: 0.72,
      t1: 1.0,
      spawnEvery: 0.5,
      speedMul: 1.18,
      goldBonus: 0.03,
      waspBonus: 0.03,
      maxFlies: 6,
      lingerBonus: -0.08
    }
  ],

  /* 昼夜主题微调：夜晚视野暗，出怪稍慢但黄蜂更多 */
  nightMod: {
    spawnEveryMul: 1.08,
    waspBonus: 0.04,
    goldBonus: 0.01,
    speedMul: 0.96
  },

  /* 结算评级门槛（按原作 30s 内普通苍蝇 ≈ 20+ 的能力曲线标定） */
  grades: [
    { min: 0, id: "tadpole", en: "Tadpole", zh: "小蝌蚪" },
    { min: 8, id: "sprout", en: "Sprout Frog", zh: "初出茅庐" },
    { min: 14, id: "angler", en: "Angler", zh: "捕虫能手" },
    { min: 20, id: "master", en: "Tongue Master", zh: "弹舌大师" },
    { min: 27, id: "legend", en: "Pond Legend", zh: "池塘传说" }
  ],

  /** 记分牌保留条数（与原作一致：前 10 名） */
  scoreboardSize: 10,

  /** 按 0~1 回合进度取当前阶段 */
  phaseAt(p) {
    for (const ph of this.phases) {
      if (p >= ph.t0 && p < ph.t1) return ph;
    }
    return this.phases[this.phases.length - 1];
  }
};

/** 便捷取阶段 */
export function phaseAt(progress) {
  return LEVELS.phaseAt(progress);
}
