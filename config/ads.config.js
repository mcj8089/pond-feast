/**
 * POND FEAST · 池塘盛宴 · 广告位与渠道配置
 * ------------------------------------------------------------------
 * 预留广告 SDK 配置位：拿到广告账号后，把 enabled 改为 true、
 * 填入各广告位 id 与渠道参数即可快速接入，无需改动游戏代码。
 * （与公共 SDK 的 ads 段同构：SDK 存在时以 SDK 为准，本文件兜底。）
 */

export const ADS_CONFIG = {
  /** 广告总开关：false 时所有广告调用静默降级，不影响游玩 */
  enabled: false,

  /** 广告渠道：none | mock | poki | crazygames | custom */
  provider: "mock",

  /** 渠道测试模式 */
  testMode: true,

  /** 广告播放的全局行为 */
  global: {
    /** 播广告时暂停游戏 */
    pauseGameDuringAd: true,
    /** 播广告时静音 */
    muteAudioDuringAd: true,
    /** 广告填充超时（毫秒） */
    fillTimeoutMs: 9000,
    /** mock 模式模拟时长（毫秒） */
    simulateMs: 1200
  },

  /** 广告位定义 */
  placements: {
    /** 结算页「看广告成绩翻倍」激励位 */
    doubleScore: { format: "rewarded", id: "", enabled: true, maxPerRun: 1, cooldownMs: 0, sdk: "" },
    /** 回合结束后插屏 */
    roundOver: { format: "interstitial", id: "", enabled: true, everyNRounds: 3, cooldownMs: 45000, sdk: "" },
    /** 首次进入菜单插屏（一般关闭） */
    menuEntry: { format: "interstitial", id: "", enabled: false, everyNPlays: 1, cooldownMs: 300000, sdk: "" }
  },

  /** 各渠道接入参数 */
  providerConfig: {
    poki: {
      sdkUrl: "https://game-cdn.poki.com/scripts/v2/poki-sdk.js",
      gameId: ""
    },
    crazygames: {
      sdkUrl: "https://sdk.crazygames.com/crazygames-sdk-v3.js"
    },
    custom: {
      scriptUrl: "",
      adapterGlobal: "GameAdAdapter"
    }
  },

  /** mock/加载时遮罩文案 */
  mockText: "Advertisement"
};
