// Публичная конфигурация клиента. Supabase anon key можно хранить в браузере:
// безопасность обеспечивается RLS-политиками из supabase-schema.sql.
window.PLANROOM_SHARED_CONFIG = {
  supabaseUrl: 'https://qqyzkiesuzrwpojqbukd.supabase.co',
  authRedirectUrl: 'https://bozabce.github.io/roadmap-planner-bozabce/planroom-share.html',
  anonKey: 'sb_publishable_HtBV3xRXnnhxfRXR0Uc2DQ_97ZMwYaE',
  tasksTable: 'planroom_tasks',
  commentsTable: 'planroom_comments',
  guestEstimatesTable: 'planroom_guest_estimates',
  bridgeBase: 'http://127.0.0.1:4174',
  pollMs: 10000,
};
