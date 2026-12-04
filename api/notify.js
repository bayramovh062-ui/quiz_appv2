// Vercel serverless function: nəticəni Telegram-a göndərir.
// Bot tokeni və chat id Vercel -> Settings -> Environment Variables bölməsində saxlanır,
// brauzerə və GitHub-a heç vaxt düşmür.

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    res.status(500).json({ ok: false, error: 'Server not configured' });
    return;
  }

  let b = req.body;
  if (typeof b === 'string') {
    try { b = JSON.parse(b); } catch (e) { b = {}; }
  }
  b = b || {};

  const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
  const num = (x) => (Number.isFinite(+x) ? Math.max(0, Math.min(100000, Math.round(+x))) : 0);

  const name = clean(b.name, 80);
  if (!name) {
    res.status(400).json({ ok: false, error: 'Missing name' });
    return;
  }
  const mode = b.mode === 'random' ? 'Random' : 'Normal';
  const round = num(b.round) || 1;
  const total = num(b.total);
  const correct = num(b.correct);
  const wrong = num(b.wrong);
  const pct = total ? Math.round((correct / total) * 100) : 0;
  const wrongIds = Array.isArray(b.wrongIds) ? b.wrongIds.slice(0, 400).map(num).join(', ') : '';

  const lines = [
    '📝 Quiz nəticəsi',
    '👤 ' + name,
    '🎯 Mod: ' + mode + (round > 1 ? ' (səhvlərin təkrarı, raund ' + round + ')' : ''),
    '✅ Düz: ' + correct + ' / ' + total + '   ❌ Səhv: ' + wrong + '   📊 ' + pct + '%',
  ];
  if (wrongIds) lines.push('Səhv sual nömrələri: ' + wrongIds);
  lines.push('🕒 ' + new Date().toLocaleString('az-AZ', { timeZone: 'Asia/Baku' }));

  try {
    const r = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: lines.join('\n').slice(0, 4000) }),
    });
    if (!r.ok) {
      res.status(502).json({ ok: false, error: 'Telegram error' });
      return;
    }
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(502).json({ ok: false, error: 'Network error' });
  }
};
