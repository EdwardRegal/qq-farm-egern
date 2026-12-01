/**
 * Egern 脚本：抓取 QQ 经典农场登录 code
 * 匹配请求中的 code 参数，保存至本地存储、输出日志并发送系统通知
 */

const STORAGE_KEY = 'qq_farm_last_code';
const STORAGE_TIME_KEY = 'qq_farm_last_notify_at';
// 同一 code 在 5 秒内不重复弹窗，避免单次连接重试刷屏，同时保证重新进入游戏能正常通知
const DEDUP_WINDOW_MS = 5000;

/**
 * 从请求 URL 中提取指定查询参数
 * @param {string} url - 完整请求 URL
 * @param {string} name - 参数名
 * @returns {string} 提取到的参数值，未找到则返回空字符串
 */
function getQueryParam(url, name) {
  const regex = new RegExp(`[?&]${name}=([^&#]*)`);
  const match = url.match(regex);
  return match ? decodeURIComponent(match[1]) : '';
}

export default async function (ctx) {
  const url = ctx.request?.url || '';
  const code = getQueryParam(url, 'code');

  // 未携带 code 参数的请求直接放行
  if (!code) {
    return;
  }

  const uin = getQueryParam(url, 'uin');
  const now = Date.now();
  const lastCode = ctx.storage.get(STORAGE_KEY);
  const lastNotifyAt = Number(ctx.storage.get(STORAGE_TIME_KEY) || '0');

  // 打印日志，方便在 Egern 脚本日志中直接复制
  console.log(`[QQ农场] 捕获到 code: ${code}${uin ? ` | uin: ${uin}` : ''}`);

  // 仅在短时间窗口内对相同 code 去重，避免因握手重试重复弹窗
  if (code === lastCode && now - lastNotifyAt < DEDUP_WINDOW_MS) {
    console.log('[QQ农场] 短时间内重复捕获相同 code，跳过本次通知');
    return;
  }

  ctx.storage.set(STORAGE_KEY, code);
  ctx.storage.set(STORAGE_TIME_KEY, String(now));

  // 仅在存在 uin 时传递 subtitle，避免传入 undefined 导致原生通知桥接异常
  // Egern 通知支持通过 action.type = 'clipboard' 在点击通知时直接复制 code 到剪贴板
  const notifyOptions = {
    title: '已抓到 QQ 农场 Code',
    body: `${code}\n点击通知即可直接复制 code`,
    sound: true,
    action: {
      type: 'clipboard',
      text: code,
    },
  };
  if (uin) {
    notifyOptions.subtitle = `账号: ${uin}`;
  }

  try {
    await ctx.notify(notifyOptions);
    console.log('[QQ农场] 系统通知已发送');
  } catch (err) {
    console.log(`[QQ农场] 系统通知发送失败: ${err?.message || err}`);
  }

  // 如配置了自定义 Webhook，则将抓取结果异步推送出去
  const webhookUrl = (ctx.env?.WEBHOOK_URL || '').trim();
  if (webhookUrl) {
    try {
      await ctx.http.post(webhookUrl, {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, uin, timestamp: Date.now() }),
      });
      console.log('[QQ农场] Webhook 推送成功');
    } catch (err) {
      console.log(`[QQ农场] Webhook 推送失败: ${err?.message || err}`);
    }
  }
}
