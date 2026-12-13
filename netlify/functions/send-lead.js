// Keep this closed vocabulary identical in forms.js and send-lead.js.
// Free-form tracking values can contain personal data.
function safeUtm(raw) {
  if (typeof raw !== 'string' || raw.length > 2048) return '';
  const params = new URLSearchParams(raw);
  const safe = new URLSearchParams();
  const allowed = {
    utm_source: ['google', 'bing', 'facebook', 'instagram', 'telegram', 'youtube', 'meta', 'linkedin', 'newsletter'],
    utm_medium: ['cpc', 'ppc', 'organic', 'social', 'paid_social', 'referral', 'email', 'display'],
    utm_campaign: ['brand', 'roofing', 'pvh', 'pvc', 'commercial', 'kharkiv', 'metroplex']
  };
  for (const [key, values] of Object.entries(allowed)) {
    const entries = params.getAll(key);
    if (entries.length === 1 && values.includes(entries[0].toLowerCase())) {
      safe.set(key, entries[0].toLowerCase());
    }
  }
  return safe.toString();
}

function safePage(raw) {
  if (typeof raw !== 'string') return '';
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    if (!/^(?:metroplex-krovlya\.kh\.ua|(?:[a-z0-9-]+--)?metroplex-roofing\.netlify\.app)$/.test(url.hostname)) return '';
    if (!/^\/(?:ru|uk)\/(?:uslugi\/|posluhy\/)?(?:[a-z-]+(?:\.html)?)?$/.test(url.pathname)) return '';
    return url.origin + url.pathname;
  } catch {
    return '';
  }
}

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

    const page = safePage(data.page);
    const utm = safeUtm(data.utm);
    const text = [
      'Новая заявка METROPLEX',
      `Телефон: ${phone}`,
      data.name ? `Имя: ${data.name}` : '',
      data.object_type ? `Тип объекта: ${data.object_type}` : '',
      data.service ? `Задача: ${data.service}` : '',
      data.message ? `Сообщение: ${data.message}` : '',
      page ? `Страница: ${page}` : '',
      data.language ? `Язык: ${data.language}` : '',
      utm ? `UTM: ${utm}` : ''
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
