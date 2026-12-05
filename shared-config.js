// Публичная конфигурация клиента. Supabase anon key можно хранить в браузере:
// безопасность обеспечивается RLS-политиками из supabase-schema.sql.
window.PLANROOM_SHARED_CONFIG = {
  supabaseUrl: 'https://YOUR_PROJECT_REF.supabase.co',
  anonKey: 'YOUR_SUPABASE_ANON_KEY',
  tasksTable: 'planroom_tasks',
  commentsTable: 'planroom_comments',
  pollMs: 10000,
};
