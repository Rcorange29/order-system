import { getAdminUser, json, cors, readBody } from '../_utils.js'

export async function onRequest({ request, env }) {
  if (request.method === 'OPTIONS') return cors()
  if (!['GET', 'POST'].includes(request.method)) return json({ error: 'Method not allowed' }, 405)
  if (!await getAdminUser(request, env)) return json({ error: '需要管理员权限' }, 403)
  if (request.method === 'GET') {
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key='exchange_rate'").first()
    const flag = await env.DB.prepare("SELECT value FROM settings WHERE key='checkout_enabled'").first()
    return json({
      exchange_rate: Number(row?.value || 1.2),
      checkout_enabled: String(flag?.value ?? '1') !== '0'
    })
  }
  const body = await readBody(request)
  // 只改下单开关时可以不传汇率；传了就照旧校验
  const hasRate = body.exchange_rate !== undefined && body.exchange_rate !== null && body.exchange_rate !== ''
  let rate = null
  if (hasRate) {
    rate = Number(body.exchange_rate)
    if (!Number.isFinite(rate) || rate <= 0 || rate > 100) return json({ error: '汇率必须大于0且不超过100' }, 400)
  }
  const hasFlag = body.checkout_enabled !== undefined && body.checkout_enabled !== null
  if (!hasRate && !hasFlag) return json({ error: '没有需要保存的设置' }, 400)
  if (hasRate) {
    await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('exchange_rate', ?)").bind(String(rate)).run()
  }
  if (hasFlag) {
    const on = body.checkout_enabled === true || body.checkout_enabled === '1' || body.checkout_enabled === 1 || body.checkout_enabled === 'true'
    await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('checkout_enabled', ?)").bind(on ? '1' : '0').run()
  }
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key='exchange_rate'").first()
  const flag = await env.DB.prepare("SELECT value FROM settings WHERE key='checkout_enabled'").first()
  return json({
    ok: true,
    exchange_rate: Number(row?.value || 1.2),
    checkout_enabled: String(flag?.value ?? '1') !== '0'
  })
}
