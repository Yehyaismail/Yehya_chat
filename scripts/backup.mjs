// ============================================================================
// scripts/backup.mjs — نسخ احتياطي أسبوعي كامل
// ============================================================================
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false }
});

const TABLES = [
  'profiles', 'app_settings', 'ui_strings', 'theme_tokens',
  'sections', 'roles', 'permissions', 'role_permissions',
  'user_roles', 'admin_audit_log',
  'conversations', 'conversation_members', 'messages',
  'message_reactions', 'message_reads', 'message_hides', 'media',
  'story_chapters', 'story_chapter_media',
  'memories', 'memory_media', 'memory_tags',
  'calendar_events', 'special_dates',
  'time_capsules', 'time_capsule_media',
  'surprises', 'surprise_media',
  'future_goals', 'future_goal_media',
  'daily_messages', 'daily_message_reads',
  'shared_notes', 'shared_checklist_items', 'shared_notes_history',
  'notification_log', 'user_devices', 'guide_items'
];

async function fetchAll(table) {
  const all = [];
  const pageSize = 1000;
  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from(table).select('*').range(from, from + pageSize - 1);
    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') {
        console.log('  table not found: ' + table);
        return null;
      }
      throw error;
    }
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < pageSize) break;
    from += pageSize;
  }
  return all;
}

async function main() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const backupDir = 'backups/' + timestamp;
  fs.mkdirSync(backupDir, { recursive: true });
  console.log('Backup started: ' + timestamp);

  const summary = { timestamp, tables: {}, auth_users: 0 };
  for (const table of TABLES) {
    try {
      const data = await fetchAll(table);
      if (data === null) continue;
      fs.writeFileSync(backupDir + '/' + table + '.json', JSON.stringify(data, null, 2));
      summary.tables[table] = data.length;
      console.log('  OK ' + table + ': ' + data.length + ' rows');
    } catch (err) {
      console.error('  FAIL ' + table + ': ' + err.message);
      summary.tables[table] = { error: err.message };
    }
  }

  try {
    const { data: { users }, error } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    if (error) throw error;
    const safe = users.map(u => ({
      id: u.id, email: u.email,
      display_name: u.user_metadata?.display_name || null,
      created_at: u.created_at,
      email_confirmed_at: u.email_confirmed_at,
      last_sign_in_at: u.last_sign_in_at
    }));
    fs.writeFileSync(backupDir + '/auth_users.json', JSON.stringify(safe, null, 2));
    summary.auth_users = safe.length;
    console.log('  OK auth_users: ' + safe.length);
  } catch (err) {
    console.error('  FAIL auth_users: ' + err.message);
  }

  fs.writeFileSync(backupDir + '/_summary.json', JSON.stringify(summary, null, 2));
  console.log('Backup complete: ' + backupDir);
}

main().catch(err => {
  console.error('Backup failed:', err);
  process.exit(1);
});
