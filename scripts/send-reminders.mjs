// ============================================================================
// scripts/send-reminders.mjs
// يعمل يومياً عبر GitHub Actions (الساعة 9 صباحاً السعودية):
//   1) Ping إلى Supabase لمنع الخمول.
//   2) تذكير المناسبات الخاصة.
//   3) إشعار الرسالة اليومية.
// جميع الرسائل تُرسل إلى قائمة يدوية (app_settings.notifications.email_to).
// ============================================================================

import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';
import tls from 'node:tls';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const GMAIL_USER = process.env.GMAIL_USER;
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD;
const FALLBACK_TO = process.env.REMINDER_EMAIL_TO || '';
const SITE_URL = process.env.SITE_URL || 'https://yehya-chat.yehyaa.workers.dev';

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

function resolveRecipients(notif) {
  let recipients = Array.isArray(notif.email_to) ? notif.email_to.filter(Boolean) : [];
  if (!recipients.length && FALLBACK_TO) {
    recipients = FALLBACK_TO.split(',').map(s => s.trim()).filter(Boolean);
  }
  if (!recipients.length) recipients = [GMAIL_USER];
  return recipients;
}

/* ===== 1) تذكيرات المناسبات الخاصة ===== */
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

  const recipientKey = recipients.join(',');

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
      .eq('recipient', recipientKey)
      .maybeSingle();

    if (existing) {
      console.log('Already sent special_date:', row.title);
      continue;
    }

    const whenTxt = diff === 1 ? 'غداً' : `بعد ${diff} أيام`;
    const subject = `🎂 تذكير: ${row.title} - ${whenTxt}`;
    const html = `
      <div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; background:#faf7ff; padding:20px;">
        <div style="max-width:560px; margin:0 auto; background:#fff; border-radius:16px; padding:24px; border:1px solid #ede9fe;">
          <h2 style="color:#7c3aed; margin-top:0;">✨ تذكير بمناسبة قادمة</h2>
          <p style="font-size:16px; color:#1e1b4b;"><strong>${escHtml(row.title)}</strong></p>
          <p style="color:#444;">📅 التاريخ القادم: <strong>${escHtml(formatArabicDate(next))}</strong></p>
          <p style="color:#444;">⏳ الموعد: <strong>${escHtml(whenTxt)}</strong></p>
          ${row.description ? `<p style="color:#444; white-space:pre-wrap;">${escHtml(row.description)}</p>` : ''}
          <p style="margin:22px 0; text-align:center;">
            <a href="${escHtml(SITE_URL)}" style="display:inline-block; background:linear-gradient(90deg,#8b5cf6,#7c3aed); color:#fff; text-decoration:none; padding:12px 24px; border-radius:12px; font-weight:800;">🌐 زيارة الموقع</a>
          </p>
          <p style="color:#6b7280; font-size:12px; margin-top:24px;">أُرسلت تلقائياً من ChatPro 💗</p>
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
      console.log('Sent special_date:', row.title);
    } catch (err) {
      console.error('FAILED to send special_date reminder:', row.title, err.message);
      throw new Error(`Email send failed (special_date "${row.title}"): ${err.message}`);
    }
  }
}

/* ===== 2) إشعار الرسالة اليومية (إلى القائمة اليدوية فقط) ===== */
async function sendDailyMessageNotifications(transporter, recipients, todayStr) {
  if (!recipients.length) {
    console.log('No recipients configured, skipping daily message notification');
    return;
  }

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
    console.log('No daily message scheduled for today');
    return;
  }

  const msg = todayMessages[0];
  const recipientKey = recipients.join(',');

  // هل قرأ الرسالة جميع المستخدمين (غير الكاتب)؟
  let anyUnread = false;
  try {
    const { data: reads } = await supabase
      .from('daily_message_reads')
      .select('user_id')
      .eq('message_id', msg.id);
    const readUids = new Set((reads || []).map(r => r.user_id));

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id')
      .eq('is_banned', false)
      .eq('is_deleted', false);

    for (const p of (profiles || [])) {
      if (p.id === msg.author_id) continue;
      if (!readUids.has(p.id)) { anyUnread = true; break; }
    }
  } catch (err) {
    console.warn('Cannot check reads:', err.message);
    anyUnread = true;
  }

  if (!anyUnread) {
    console.log('All recipients already read the daily message');
    return;
  }

  // منع التكرار
  const { data: existing } = await supabase
    .from('notification_log')
    .select('id')
    .eq('event_kind', 'daily_message')
    .eq('event_id', msg.id)
    .eq('target_date', todayStr)
    .eq('sent_for_date', todayStr)
    .eq('channel', 'email')
    .eq('recipient', recipientKey)
    .maybeSingle();

  if (existing) {
    console.log('Already sent daily_message notification');
    return;
  }

  const subject = '💌 لديك رسالة جديدة اليوم في ChatPro';
  const html = `
    <div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; background:#faf7ff; padding:20px;">
      <div style="max-width:560px; margin:0 auto; background:#fff; border-radius:16px; padding:24px; border:1px solid #ede9fe; text-align:center;">
        <div style="font-size:42px; margin-bottom:8px;">💌</div>
        <h2 style="color:#7c3aed; margin-top:0;">لديك رسالة جديدة بانتظارك!</h2>
        <p style="color:#444; font-size:15px; line-height:1.7;">
          هناك رسالة يومية جديدة في <strong>عالمنا المشترك</strong>.
        </p>
        <p style="margin:22px 0;">
          <a href="${escHtml(SITE_URL)}" style="display:inline-block; background:linear-gradient(90deg,#8b5cf6,#7c3aed); color:#fff; text-decoration:none; padding:14px 26px; border-radius:14px; font-weight:800; font-size:15px;">
            🌐 زيارة موقعنا الآن
          </a>
        </p>
        <p style="color:#6b7280; font-size:12px; margin-top:24px; word-break:break-all;">
          رابط الموقع: <a href="${escHtml(SITE_URL)}" style="color:#7c3aed;">${escHtml(SITE_URL)}</a>
        </p>
        <p style="color:#6b7280; font-size:11px; margin-top:8px;">أُرسلت تلقائياً من ChatPro 💗</p>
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
      event_kind: 'daily_message',
      event_id: msg.id,
      target_date: todayStr,
      sent_for_date: todayStr,
      channel: 'email',
      recipient: recipientKey,
      status: 'sent'
    });
    console.log('Sent daily_message notification to:', recipientKey);
  } catch (err) {
    console.error('FAILED to send daily_message notification:', err.message);
    throw new Error(`Email send failed (daily_message): ${err.message}`);
  }
}

/* ===== 3) تنبيهات التقويم وجدول الأعمال عبر الإيميل ===== */
const CAL_MARK = '__CAL_ALERT__';
async function sendCalendarAlerts(transporter, todayStr) {
  let rows = [];
  try {
    const { data, error } = await supabase.from('calendar_events').select('*');
    if (error) throw error;
    rows = data || [];
  } catch (err) {
    console.warn('Cannot read calendar_events:', err.message);
    return;
  }
  // الآن بتوقيت الرياض بصيغة YYYY-MM-DDTHH:MM للمقارنة مع send_at
  const nowKSA = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).format(new Date()).replace(' ', 'T');
  for (const row of rows) {
    const desc = String(row.description || '');
    if (!desc.startsWith(CAL_MARK)) continue;
    let alert = null;
    try { alert = JSON.parse(desc.slice(CAL_MARK.length)).alert; } catch (_) {}
    if (!alert || !alert.email || !alert.send_at) continue;
    if (String(alert.send_at) > nowKSA) continue; // لم يحن وقت الإرسال بعد
    const { data: existing } = await supabase
      .from('notification_log').select('id')
      .eq('event_kind', 'calendar_alert').eq('event_id', row.id)
      .eq('channel', 'email').eq('recipient', alert.email).maybeSingle();
    if (existing) { console.log('Already sent calendar_alert:', row.title); continue; }
    const subject = alert.subject || `🔔 تنبيه: ${row.title}`;
    const bodyTxt = alert.body || row.title;
    const html = `
      <div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; background:#faf7ff; padding:20px;">
        <div style="max-width:560px; margin:0 auto; background:#fff; border-radius:16px; padding:24px; border:1px solid #ede9fe;">
          <h2 style="color:#7c3aed; margin-top:0;">🔔 تنبيه من تقويم ChatPro</h2>
          <p style="color:#444; white-space:pre-wrap; font-size:15px; line-height:1.8;">${escHtml(bodyTxt)}</p>
          <p style="color:#444;">📌 الحدث: <strong>${escHtml(row.title)}</strong></p>
          <p style="color:#444;">📅 التاريخ: <strong>${escHtml(String(row.event_date).slice(0, 10))}</strong>${row.event_time ? ` • 🕐 ${escHtml(String(row.event_time).slice(0, 5))}` : ''}</p>
          <p style="margin:22px 0; text-align:center;">
            <a href="${escHtml(SITE_URL)}" style="display:inline-block; background:linear-gradient(90deg,#8b5cf6,#7c3aed); color:#fff; text-decoration:none; padding:12px 24px; border-radius:12px; font-weight:800;">🌐 زيارة الموقع</a>
          </p>
          <p style="color:#6b7280; font-size:12px; margin-top:24px;">أُرسلت تلقائياً من ChatPro 💗</p>
        </div>
      </div>`;
    try {
      await transporter.sendMail({ from: `ChatPro <${GMAIL_USER}>`, to: alert.email, subject, html, text: bodyTxt });
      await supabase.from('notification_log').insert({
        event_kind: 'calendar_alert', event_id: row.id,
        target_date: String(row.event_date).slice(0, 10),
        sent_for_date: todayStr, channel: 'email',
        recipient: alert.email, status: 'sent'
      });
      console.log('Sent calendar_alert:', row.title, 'to', alert.email);
    } catch (err) {
      console.error('FAILED calendar_alert:', row.title, err.message);
      throw new Error(`Email send failed (calendar_alert "${row.title}"): ${err.message}`);
    }
  }
}



// ردود الدعوات: من يرد على إيميل الدعوة يصل بريد التطبيق، نستورده يومياً
// إلى صندوق invite_replies في app_settings ليظهر للمدير داخل التطبيق.
async function importInviteReplies() {
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) return;
  const socket = tls.connect(993, 'imap.gmail.com', { servername: 'imap.gmail.com' });
  let buf = '';
  const waiters = [];
  socket.setEncoding('utf8');
  socket.on('data', d => { buf += d; for (let i = waiters.length - 1; i >= 0; i--) if (waiters[i]()) waiters.splice(i, 1); });
  const until = tag => new Promise((resolve, reject) => {
    const check = () => {
      const idx = buf.indexOf('\r\n' + tag + ' ');
      if (idx < 0) return false;
      const out = buf.slice(0, idx); const rest = buf.slice(idx + 2);
      const e = rest.indexOf('\r\n'); buf = e >= 0 ? rest.slice(e + 2) : '';
      resolve(out); return true;
    };
    if (!check()) waiters.push(check);
    setTimeout(() => reject(new Error('imap timeout')), 30000);
  });
  const cmd = async (tag, line) => { socket.write(tag + ' ' + line + '\r\n'); return until(tag); };
  try {
    await new Promise((res, rej) => { socket.once('secureConnect', res); socket.once('error', rej); });
    await new Promise(r => setTimeout(r, 500)); buf = '';
    await cmd('a1', `LOGIN "${GMAIL_USER}" "${GMAIL_APP_PASSWORD}"`);
    await cmd('a2', 'SELECT INBOX');
    const search = await cmd('a3', 'UID SEARCH SUBJECT "ChatPro"');
    const ids = ((search.match(/\* SEARCH([\d ]*)/) || [])[1] || '').trim().split(/\s+/).filter(Boolean).slice(-20);
    const items = [];
    for (const uid of ids) {
      const raw = await cmd('f' + uid, `UID FETCH ${uid} (ENVELOPE BODY.PEEK[TEXT]<0.6000>)`);
      const fm = raw.match(/\(\("([^"]*)" NIL "([^"]*)" "([^"]*)"\)\)/);
      const from = fm ? `${fm[1]} <${fm[2]}@${fm[3]}>` : '';
      if (from.toLowerCase().includes(GMAIL_USER.toLowerCase())) continue;
      let bodyRaw = raw;
      const lit = bodyRaw.match(/BODY\[TEXT\][^\r\n]*\{(\d+)\}\r\n/);
      if (lit) bodyRaw = bodyRaw.slice(lit.index + lit[0].length, lit.index + lit[0].length + Number(lit[1]));
      const text = bodyRaw.replace(/<[^>]+>/g, ' ').split(/\r?\n/).map(x => x.trim())
        .filter(x => x && !x.startsWith('>') && !/^\* |^f\d+ |ENVELOPE|BODY\[|FLAGS|INTERNALDATE|RFC822|UID \d/.test(x) && !/^(On .+ wrote:|From:|Subject:|Content-|MIME|--|أُرسلت تلقائياً|رابط الموقع|زيارة موقعنا)/.test(x))
        .join('\n').slice(0, 1000);
      items.push({ id: 'uid' + uid, from: from.slice(0, 120), subject: 'رد على الدعوة', date: '', text });
    }
    await cmd('a9', 'LOGOUT').catch(() => {});
    if (items.length) {
      await supabase.from('app_settings').upsert({ key: 'invite_replies', value: { items: items.reverse().slice(0, 50) } });
      console.log('Imported invite replies:', items.length);
    }
  } catch (err) { console.error('Invite replies import failed (non-fatal):', err.message); }
  finally { socket.destroy(); }
}

async function main() {
  await pingSupabase();

  const todayStr = todayKSA();
  const todayDate = parseYMD(todayStr);
  console.log('Today (KSA):', todayStr);

  const settings = await getSettings();
  const notif = settings.notifications || {};
  if (notif.enabled === false) {
    console.log('Notifications disabled in app_settings');
    return;
  }

  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
    // فشل واضح بدل التخطي الصامت: بدون أسرار Gmail لن تصل أي تذكيرات
    throw new Error('Missing GMAIL_USER or GMAIL_APP_PASSWORD secret in GitHub Actions — reminder emails cannot be sent. Add both secrets in repo Settings > Secrets and variables > Actions (GMAIL_APP_PASSWORD must be a Google App Password).');
  }

  const recipients = resolveRecipients(notif);
  console.log('Recipients:', recipients.join(', '));

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD }
  });

  // التحقق من بيانات Gmail مسبقاً حتى يظهر الخطأ فوراً ولا يمر بصمت
  try {
    await transporter.verify();
    console.log('Gmail transporter verified OK');
  } catch (err) {
    throw new Error(`Gmail login failed for GMAIL_USER (check GMAIL_APP_PASSWORD is a valid Google App Password): ${err.message}`);
  }

  await sendSpecialDateReminders(transporter, recipients, todayStr, todayDate);
  await sendDailyMessageNotifications(transporter, recipients, todayStr);
  await sendCalendarAlerts(transporter, todayStr);
  await importInviteReplies();

  console.log('Done.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
