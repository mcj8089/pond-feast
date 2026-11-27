/**
 * POND FEAST · 池塘盛宴 · 域名锁配置
 * ------------------------------------------------------------------
 * 游戏仅允许在本地 localhost 与 pipygames.com 域名下正常运行；
 * 其他域名加载完成后等待 redirectDelayMs 毫秒自动跳转到 redirectUrl。
 * （与公共 SDK 的 domain 段保持一致，SDK 存在时以 SDK 为准，本文件兜底。）
 */

export const DOMAIN_CONFIG = {
  /** 是否启用域名锁 */
  enabled: true,

  /** 授权域名白名单（含子域自动匹配） */
  allowedHosts: [
    "localhost",
    "127.0.0.1",
    "::1",
    "pipygames.com",
    "www.pipygames.com"
  ],

  /** 非授权域名跳转目标 */
  redirectUrl: "https://pipygames.com",

  /** 跳转前倒计时（毫秒），需求固定为等待 3 秒 */
  redirectDelayMs: 3000,

  /** 本地 file:// 协议放行（上线前改为 false） */
  allowFileProtocol: true,

  /** 允许被 iframe 嵌入（合作站点联运时保持 true） */
  allowIframe: true
};
