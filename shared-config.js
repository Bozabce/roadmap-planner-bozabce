// Публичная конфигурация клиента. Supabase anon key можно хранить в браузере:
// безопасность обеспечивается RLS-политиками из supabase-schema.sql.
window.PLANROOM_SHARED_CONFIG = {
  supabaseUrl: 'https://qqyzkiesuzrwpojqbukd.supabase.co',
  anonKey: 'sb_publishable_HtBV3xRXnnhxfRXR0Uc2DQ_97ZMwYaE',
  tasksTable: 'planroom_tasks',
  commentsTable: 'planroom_comments',
  guestEstimatesTable: 'planroom_guest_estimates',
  pollMs: 10000,
};
