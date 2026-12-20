// ============================================================================
// scripts/send-reminders.mjs
// يعمل يومياً عبر GitHub Actions (الساعة 9 صباحاً السعودية):
//   1) Ping إلى Supabase لمنع الخمول.
//   2) تذكير المناسبات الخاصة (special_dates).
//   3) إشعار الرسالة اليومية (daily_messages): إذا لم يفتح المستخدم الموقع اليوم
//      ولم يقرأ رسالة اليوم، يُرسل له بريداً يخبره بوجود رسالة ورابط الموقع.
// ============================================================================

import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const GMAIL_USER = process.env.GMAIL_USER;
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD;
const FALLBACK_TO = process.env.REMINDER_EMAIL_TO || '';
const SITE_URL = process.env.SITE_URL || 'https://yehyaismail.github.io';

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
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
function fmtYMD(dt) { return dt.toISOString().slice(0, 10); }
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
  } catch (_) { return fmtYMD(dt); }
}

async function pingSupabase() {
  const url = `${SUPABASE_URL}/rest/v1/app_settings?select=key&limit=1`;
  const res = await fetch(url, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` }
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Ping failed: ${res.status} ${txt}`);
  }
  console.log('Supabase ping OK', new Date().toISOString());
}

async function getSettings() {
  const { data } = await supabase
    .from('app_settings')
    .select('key,value')
    .in('key', ['notifications', 'engagement']);
  const settings = {};
  (data || []).forEach(r => { settings[r.key] = r.value || {}; });
  return settings;
}

// ===== 1) تذكيرات المناسبات الخاصة =====
async function sendSpecialDateReminders(transporter, recipients, todayStr, todayDate) {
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

  for (const row of dates) {
    const next = nextOccurrence(row, todayDate);
    if (!next) continue;
    const diff = Math.round((next.getTime() - todayDate.getTime()) / 86400000);
    const daysBefore = Number(row.reminder_days_before || 1);
    if (diff !== daysBefore) continue;

    const targetStr = fmtYMD(next);
    const recipientKey = recipients.join(',');

    const { data: existing } = await supabase
      .from('notification_log')
      .select('id')
      .eq('event_kind', 'special_date')
      .eq('event_id', row.id)
      .eq('target_date', targetStr)
      .eq('sent_for_date', todayStr)
      .eq('channel', 'email')
      .eq('recipient', recipientKey)
      .maybeSingle();

    if (existing) {
      console.log('Already sent special_date reminder:', row.title);
      continue;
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
          ${row.description ? `<p style="color:#444; white-space:pre-wrap;">${escHtml(row.description)}</p>` : ''}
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
        recipient: recipientKey,
        status: 'sent'
      });
      console.log('Sent special_date reminder:', row.title);
    } catch (err) {
      console.error('Failed to send special_date:', row.title, err.message);
    }
  }
}

// ===== 2) إشعار الرسالة اليومية =====
async function sendDailyMessageNotifications(transporter, todayStr, todayDate) {
  // بداية اليوم بتوقيت السعودية (UTC+3)
  const startOfDayKSA = new Date(todayStr + 'T00:00:00+03:00');

  // جلب مستخدمي Auth مع بريدهم (صلاحية service_role)
  let authUsers = [];
  try {
    const { data, error } = await supabase.auth.admin.listUsers({ perPage: 200 });
    if (error) throw error;
    authUsers = (data && data.users) ? data.users : [];
  } catch (err) {
    console.warn('Cannot list auth users:', err.message);
    return;
  }
  const emailByUserId = {};
  authUsers.forEach(u => { if (u.email) emailByUserId[u.id] = u.email; });

  // جلب الرسائل المجدولة لليوم
  let todayMessages = [];
  try {
    const { data, error } = await supabase
      .from('daily_messages')
      .select('*')
      .eq('scheduled_for', todayStr);
    if (error) throw error;
    todayMessages = data || [];
  } catch (err) {
    console.warn('Cannot read daily_messages:', err.message);
    return;
  }

  if (!todayMessages.length) {
    console.log('No daily messages scheduled for today');
    return;
  }

  // جلب البروفايلات لمعرفة آخر ظهور (هل فتح الموقع اليوم؟)
  let profiles = [];
  try {
    const { data } = await supabase.from('profiles').select('id, display_name, is_banned, is_deleted, last_seen_at');
    profiles = data || [];
  } catch (_) {}
  const profileById = {};
  profiles.forEach(p => { profileById[p.id] = p; });

  for (const msg of todayMessages) {
    // تحديد المستلمين
    let targetUserIds = [];
    if (msg.recipient_id) {
      targetUserIds = [msg.recipient_id];
    } else {
      targetUserIds = profiles
        .filter(p => p.id !== msg.author_id && !p.is_banned && !p.is_deleted)
        .map(p => p.id);
    }

    for (const uid of targetUserIds) {
      const email = emailByUserId[uid];
      if (!email) continue;

      const profile = profileById[uid];

      // 1) هل قرأ الرسالة؟
      const { data: readRow } = await supabase
        .from('daily_message_reads')
        .select('message_id')
        .eq('message_id', msg.id)
        .eq('user_id', uid)
        .maybeSingle();
      if (readRow) {
        console.log('Already read daily message for:', email);
        continue;
      }

      // 2) هل فتح الموقع اليوم؟
      if (profile && profile.last_seen_at) {
        const lastSeen = new Date(profile.last_seen_at);
        if (lastSeen >= startOfDayKSA) {
          console.log('User already opened site today:', email);
          continue;
        }
      }

      // 3) هل أرسلنا له اليوم؟
      const { data: existing } = await supabase
        .from('notification_log')
        .select('id')
        .eq('event_kind', 'daily_message')
        .eq('event_id', msg.id)
        .eq('target_date', todayStr)
        .eq('sent_for_date', todayStr)
        .eq('channel', 'email')
        .eq('recipient', email)
        .maybeSingle();
      if (existing) {
        console.log('Already notified daily message:', email);
        continue;
      }

      // إرسال البريد: تنبيه فقط + رابط الموقع
      const displayName = (profile && profile.display_name) || '';
      const subject = '💌 لديك رسالة جديدة اليوم في ChatPro';
      const html = `
        <div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; background:#faf7ff; padding:20px;">
          <div style="max-width:560px; margin:0 auto; background:#fff; border-radius:16px; padding:24px; border:1px solid #ede9fe; text-align:center;">
            <div style="font-size:42px; margin-bottom:8px;">💌</div>
            <h2 style="color:#7c3aed; margin-top:0;">${displayName ? escHtml(displayName) + '، ' : ''}لديك رسالة جديدة بانتظارك!</h2>
            <p style="color:#444; font-size:15px; line-height:1.7;">
              لم تفتح الموقع اليوم، وهناك رسالة خاصة جديدة تنتظرك في <strong>عالمنا المشترك</strong>.
            </p>
            <p style="margin:22px 0;">
              <a href="${escHtml(SITE_URL)}" style="display:inline-block; background:linear-gradient(90deg,#8b5cf6,#7c3aed); color:#fff; text-decoration:none; padding:14px 26px; border-radius:14px; font-weight:800; font-size:15px;">
                🌐 زيارة موقعنا الآن
              </a>
            </p>
            <p style="color:#6b7280; font-size:12px; margin-top:24px; word-break:break-all;">
              رابط الموقع: <a href="${escHtml(SITE_URL)}" style="color:#7c3aed;">${escHtml(SITE_URL)}</a>
            </p>
            <p style="color:#6b7280; font-size:11px; margin-top:8px;">أُرسلت هذه الرسالة تلقائياً من ChatPro — Our World Together 💗</p>
          </div>
        </div>
      `;

      try {
        await transporter.sendMail({
          from: `ChatPro <${GMAIL_USER}>`,
          to: email,
          subject,
          html
        });
        await supabase.from('notification_log').insert({
          event_kind: 'daily_message',
          event_id: msg.id,
          target_date: todayStr,
          sent_for_date: todayStr,
          channel: 'email',
          recipient: email,
          status: 'sent'
        });
        console.log('Sent daily message notification to:', email);
      } catch (err) {
        console.error('Failed daily notification to', email, err.message);
      }
    }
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

  const settings = await getSettings();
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

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD }
  });

  await sendSpecialDateReminders(transporter, recipients, todayStr, todayDate);
  await sendDailyMessageNotifications(transporter, todayStr, todayDate);

  console.log('Done.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
