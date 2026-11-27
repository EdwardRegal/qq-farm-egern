/**
 * Egern 脚本：抓取 QQ 经典农场登录 code
 * 匹配请求中的 code 参数，保存至本地存储、输出日志并发送系统通知
 */

const STORAGE_KEY = 'qq_farm_last_code';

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
  const lastCode = ctx.storage.get(STORAGE_KEY);

  // 打印日志，方便在 Egern 脚本日志中直接复制
  console.log(`[QQ农场] 捕获到 code: ${code}${uin ? ` | uin: ${uin}` : ''}`);

  // 避免同一次会话因重试导致重复弹窗
  if (code === lastCode) {
    return;
  }

  ctx.storage.set(STORAGE_KEY, code);

  ctx.notify({
    title: 'QQ农场 Code 抓取成功',
    subtitle: uin ? `账号: ${uin}` : undefined,
    body: `code: ${code}\n（可在 Egern 日志中复制完整内容）`,
    sound: true,
  });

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
