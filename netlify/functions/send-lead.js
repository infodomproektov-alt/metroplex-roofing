function isLeadPhone(value) {
  if (typeof value !== 'string' || !value || value.length > 48 ||
      !/^\+?[0-9 \t\u00a0\u202f().-]+$/.test(value)) return false;
  const compact = value.replace(/[ \t\u00a0\u202f().-]/g, '');
  if (/^0[1-9][0-9]{8}$/.test(compact)) return true;
  const international = compact.startsWith('00') ? '+' + compact.slice(2) : compact;
  if (international.startsWith('+380')) return /^\+380[0-9]{9}$/.test(international);
  return /^\+[1-9][0-9]{7,14}$/.test(international);
}

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json; charset=utf-8'
  };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: JSON.stringify({ ok: false, error: 'method_not_allowed' }) };

  try {
    const data = JSON.parse(event.body || '{}');
    if (data.website) return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
    const phone = typeof data.phone === 'string' ? data.phone.trim() : '';
    if (data.phone != null && typeof data.phone !== 'string') {
      return { statusCode: 400, headers, body: JSON.stringify({ ok: false, error: 'phone_invalid' }) };
    }
    if (!phone) return { statusCode: 400, headers, body: JSON.stringify({ ok: false, error: 'phone_required' }) };
    if (!isLeadPhone(phone)) return { statusCode: 400, headers, body: JSON.stringify({ ok: false, error: 'phone_invalid' }) };

    const token = process.env.TG_BOT_TOKEN;
    const chatId = process.env.TG_CHAT_ID;
    if (!token || !chatId) return { statusCode: 500, headers, body: JSON.stringify({ ok: false, error: 'env_not_configured' }) };

    const text = [
      'Новая заявка METROPLEX',
      `Телефон: ${phone}`,
      data.name ? `Имя: ${data.name}` : '',
      data.object_type ? `Тип объекта: ${data.object_type}` : '',
      data.service ? `Задача: ${data.service}` : '',
      data.message ? `Сообщение: ${data.message}` : '',
      data.page ? `Страница: ${data.page}` : '',
      data.language ? `Язык: ${data.language}` : '',
      data.utm ? `UTM: ${data.utm}` : ''
    ].filter(Boolean).join('\n');

    const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true })
    });
    const tgData = await tgRes.json().catch(() => null);
    if (!tgRes.ok || !tgData || tgData.ok !== true || !tgData.result || !tgData.result.message_id) {
      return { statusCode: 502, headers, body: JSON.stringify({ ok: false, error: 'telegram_failed' }) };
    }
    return { statusCode: 200, headers, body: JSON.stringify({ ok: true, delivered: true }) };
  } catch (error) {
    return { statusCode: 500, headers, body: JSON.stringify({ ok: false, error: 'server_error' }) };
  }
};
