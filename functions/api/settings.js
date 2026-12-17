export async function onRequest(context) {
  const { env } = context
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
  try {
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key='exchange_rate'").first()
    // 下单开关：settings 里没有这一行时默认开放，老库不受影响
    const flag = await env.DB.prepare("SELECT value FROM settings WHERE key='checkout_enabled'").first()
    return new Response(JSON.stringify({
      exchange_rate: parseFloat(row?.value || '1.2'),
      checkout_enabled: String(flag?.value ?? '1') !== '0'
    }), { headers })
  } catch(e) {
    return new Response(JSON.stringify({ exchange_rate: 1.2, checkout_enabled: true }), { headers })
  }
}