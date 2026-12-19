import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const GMAIL_USER = process.env.GMAIL_USER;
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD;
const FALLBACK_TO = process.env.REMINDER_EMAIL_TO || '';

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

async function pingSupabase() {
  const url = `${SUPABASE_URL}/rest/v1/app_settings?select=key&limit=1`;
  const res = await fetch(url, {
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`
    }
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Ping failed: ${res.status} ${txt}`);
  }
  console.log('Supabase ping OK', new Date().toISOString());
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false }
});

function todayKSA() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());
}
function parseYMD(s) {
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
function fmtYMD(dt) {
  return dt.toISOString().slice(0, 10);
}
function makeDate(year, month, day) {
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, last)));
}
function nextYearlyOccurrence(dateStr, todayDate) {
  const base = parseYMD(dateStr);
  const y = todayDate.getUTCFullYear();
  const m = base.getUTCMonth();
  const d = base.getUTCDate();
  let cand = makeDate(y, m, d);
  if (cand < todayDate) cand = makeDate(y + 1, m, d);
  return cand;
}
function nextOccurrence(row, todayDate) {
  if (row.is_yearly) return nextYearlyOccurrence(row.date, todayDate);
  return parseYMD(row.date);
}
function escHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
function formatArabicDate(dt) {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      timeZone: 'Asia/Riyadh',
      year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
    }).format(dt);
  } catch (_) {
    return fmtYMD(dt);
  }
}

async function main() {
  await pingSupabase();

  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
    console.log('Skip email: GMAIL_USER or GMAIL_APP_PASSWORD missing');
    return;
  }

  const todayStr = todayKSA();
  const todayDate = parseYMD(todayStr);
  console.log('Today (KSA):', todayStr);

  const { data: settingRows, error: setErr } = await supabase
    .from('app_settings')
    .select('key,value')
    .in('key', ['notifications', 'engagement']);
  if (setErr) throw setErr;

  const settings = {};
  (settingRows || []).forEach(r => { settings[r.key] = r.value || {}; });

  const notif = settings.notifications || {};
  if (notif.enabled === false) {
    console.log('Notifications disabled in app_settings');
    return;
  }

  let recipients = Array.isArray(notif.email_to) ? notif.email_to.filter(Boolean) : [];
  if (!recipients.length && FALLBACK_TO) {
    recipients = FALLBACK_TO.split(',').map(s => s.trim()).filter(Boolean);
  }
  if (!recipients.length) recipients = [GMAIL_USER];
  console.log('Recipients:', recipients.join(', '));

  let dates = [];
  try {
    const { data, error } = await supabase
      .from('special_dates')
      .select('*')
      .eq('reminder_enabled', true);
    if (error) throw error;
    dates = data || [];
  } catch (err) {
    console.warn('Cannot read special_dates:', err.message);
    return;
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD }
  });

  let sentCount = 0;

  for (const row of dates) {
    const next = nextOccurrence(row, todayDate);
    if (!next) continue;

    const diff = Math.round((next.getTime() - todayDate.getTime()) / 86400000);
    const daysBefore = Number(row.reminder_days_before || 1);
    if (diff !== daysBefore) continue;

    const targetStr = fmtYMD(next);

    const { data: existing } = await supabase
      .from('notification_log')
      .select('id')
      .eq('event_kind', 'special_date')
      .eq('event_id', row.id)
      .eq('target_date', targetStr)
      .eq('sent_for_date', todayStr)
      .eq('channel', 'email')
      .maybeSingle();

    if (existing) {
      console.log('Already sent today:', row.title);
      continue;
    }

    const orig = parseYMD(row.date);
    const sinceDays = Math.round((todayDate.getTime() - orig.getTime()) / 86400000);
    let yearsSince = 0;
    if (orig <= todayDate) {
      yearsSince = todayDate.getUTCFullYear() - orig.getUTCFullYear();
      const mDiff = todayDate.getUTCMonth() - orig.getUTCMonth();
      const dDiff = todayDate.getUTCDate() - orig.getUTCDate();
      if (mDiff < 0 || (mDiff === 0 && dDiff < 0)) yearsSince--;
      if (yearsSince < 0) yearsSince = 0;
    }

    const whenTxt = diff === 1 ? 'غداً' : `بعد ${diff} أيام`;
    const subject = `تذكير: ${row.title} - ${whenTxt}`;

    const html = `
      <div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; background:#faf7ff; padding:20px;">
        <div style="max-width:560px; margin:0 auto; background:#fff; border-radius:16px; padding:24px; border:1px solid #ede9fe;">
          <h2 style="color:#7c3aed; margin-top:0;">✨ تذكير بمناسبة قادمة</h2>
          <p style="font-size:16px; color:#1e1b4b;"><strong>${escHtml(row.title)}</strong></p>
          <p style="color:#444;">📅 التاريخ القادم: <strong>${escHtml(formatArabicDate(next))}</strong></p>
          <p style="color:#444;">⏳ الموعد: <strong>${escHtml(whenTxt)}</strong></p>
          ${row.is_yearly ? '<p style="color:#444;">🔁 مناسبة سنوية</p>' : ''}
          ${yearsSince >= 1 ? `<p style="color:#444;">🏆 مرّ عليها: <strong>${yearsSince} سنة</strong></p>` : ''}
          <p style="color:#444;">💞 مضى منذ هذا التاريخ: <strong>${sinceDays} يوم</strong></p>
          ${row.description ? `<p style="color:#444; white-space:pre-wrap;">${escHtml(row.description)}</p>` : ''}
          ${row.photo_url ? `<p><img src="${escHtml(row.photo_url)}" style="max-width:100%; border-radius:12px;" /></p>` : ''}
          <p style="color:#6b7280; font-size:12px; margin-top:24px;">أُرسلت هذه الرسالة تلقائياً من ChatPro — Our World Together 💗</p>
        </div>
      </div>
    `;

    try {
      await transporter.sendMail({
        from: `ChatPro <${GMAIL_USER}>`,
        to: recipients.join(','),
        subject,
        html
      });

      await supabase.from('notification_log').insert({
        event_kind: 'special_date',
        event_id: row.id,
        target_date: targetStr,
        sent_for_date: todayStr,
        channel: 'email',
        recipient: recipients.join(','),
        status: 'sent'
      });

      sentCount++;
      console.log('Sent:', row.title);
    } catch (err) {
      console.error('Failed:', row.title, err.message);
    }
  }

  console.log('Done. sent =', sentCount);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
