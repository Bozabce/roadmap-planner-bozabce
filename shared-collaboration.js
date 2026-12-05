(() => {
  'use strict';

  const config = window.PLANROOM_SHARED_CONFIG || {};
  const STORAGE_KEY = 'planroom-features-v3';
  const RESET_KEY = 'planroom-empty-reset-v1';
  const configured = Boolean(
    config.supabaseUrl &&
    config.anonKey &&
    !config.supabaseUrl.includes('YOUR_PROJECT_REF') &&
    !config.anonKey.includes('YOUR_SUPABASE_ANON_KEY'),
  );
  const apiBase = configured ? `${String(config.supabaseUrl).replace(/\/$/, '')}/rest/v1` : '';
  const tasksTable = config.tasksTable || 'planroom_tasks';
  const commentsTable = config.commentsTable || 'planroom_comments';
  const pollMs = Math.max(5000, Number(config.pollMs || 10000));
  let syncInFlight = false;
  let localDirty = false;
  let pollTimer = null;

  // На GitHub Pages нет локального bridge Jira/Confluence. Оставляем старые
  // обработчики приложения рабочими, но не даём им превращать обычное
  // сохранение общей задачи в ошибку 404. Реальная запись идёт ниже в Supabase.
  function installStaticApiStubs() {
    const nativeFetch = window.fetch.bind(window);
    window.fetch = async (input, options = {}) => {
      const url = typeof input === 'string' ? input : input?.url || '';
      if (!url.startsWith('/api/')) return nativeFetch(input, options);
      let body = {};
      try { body = options.body ? JSON.parse(options.body) : {}; } catch { body = {}; }
      if (url === '/api/sync' && options.method === 'POST') {
        return new Response(JSON.stringify({ ok: true, sync: { feature: body, status: 'synced' } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (url.startsWith('/api/sync/') && options.method !== 'POST') {
        return new Response(JSON.stringify({ ok: true, sync: null }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (url === '/api/refresh-confluence' || url === '/api/sync-order') {
        return new Response(JSON.stringify({ ok: true, updates: [], items: [], applied: false }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function headers(prefer = '') {
    return {
      apikey: config.anonKey,
      Authorization: `Bearer ${config.anonKey}`,
      'Content-Type': 'application/json',
      ...(prefer ? { Prefer: prefer } : {}),
    };
  }

  async function request(path, options = {}) {
    const response = await fetch(`${apiBase}${path}`, { ...options, headers: { ...headers(), ...(options.headers || {}) } });
    const text = await response.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    if (!response.ok) {
      const message = body?.message || body?.hint || body?.details || body?.error_description || body || `${response.status} ${response.statusText}`;
      throw new Error(String(message));
    }
    return body;
  }

  function readLocalFeatures() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
  }

  function writeLocalFeatures(features) {
    localStorage.setItem(RESET_KEY, 'applied');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(features));
  }

  function localRows() {
    return readLocalFeatures().map((payload, position) => ({ id: String(payload.id), payload, position }));
  }

  function remoteFeatures(rows) {
    return [...rows]
      .sort((left, right) => Number(left.position || 0) - Number(right.position || 0))
      .map((row) => row.payload)
      .filter((payload) => payload && payload.id);
  }

  function sameFeatures(left, right) {
    return JSON.stringify(left) === JSON.stringify(right);
  }

  function setStatus(text, tone = '') {
    const element = document.querySelector('#sharedStatus');
    if (!element) return;
    element.textContent = text;
    element.dataset.tone = tone;
    element.title = tone === 'error' ? text : '';
  }

  function addStatus() {
    const title = document.querySelector('.toolbar-title');
    if (!title || document.querySelector('#sharedStatus')) return;
    const status = document.createElement('span');
    status.id = 'sharedStatus';
    status.className = 'shared-status';
    title.append(status);
  }

  function addSharedStyles() {
    if (document.querySelector('#sharedCollaborationStyles')) return;
    const style = document.createElement('style');
    style.id = 'sharedCollaborationStyles';
    style.textContent = `
      .shared-status{display:inline-flex;align-items:center;gap:5px;margin-left:10px;padding:4px 7px;border-radius:999px;background:#edf7ef;color:#4b8065;font:10px 'DM Mono',monospace;white-space:nowrap}
      .shared-status:before{content:'';width:6px;height:6px;border-radius:50%;background:#49a675}
      .shared-status[data-tone=busy]{background:#fff7df;color:#8a6a27}.shared-status[data-tone=busy]:before{background:#d39a2e}
      .shared-status[data-tone=error]{background:#fff0ed;color:#ad574a}.shared-status[data-tone=error]:before{background:#cf5e4e}
      .comments-panel{margin-top:20px;padding-top:17px;border-top:1px solid #e6ece7}
      .comments-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:9px}
      .comments-head strong{font-size:12px;color:#34443e}.comments-head small{color:#91a09a;font-size:10px}
      .comments-list{display:grid;gap:7px;max-height:220px;overflow:auto;margin-bottom:10px}
      .comment-item{padding:8px 10px;border:1px solid #e8eee9;border-radius:7px;background:#fbfdfb}
      .comment-meta{display:flex;justify-content:space-between;gap:10px;color:#82908a;font:9px 'DM Mono',monospace;margin-bottom:4px}.comment-author{font-weight:700;color:#4a7560}
      .comment-body{color:#43524c;font-size:11px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
      .comment-empty{padding:11px;border-radius:7px;background:#f7faf7;color:#97a39e;font-size:10px}
      .comment-form{display:grid;grid-template-columns:170px 1fr auto;gap:7px;align-items:end}.comment-form label{display:grid;gap:4px}.comment-form label span{font-size:9px;color:#71807b;font-weight:700}.comment-form input,.comment-form textarea{width:100%;border:1px solid #dfe8e1;border-radius:6px;padding:8px;color:#34443e;background:#fff;font:11px inherit;outline-color:#79bb91}.comment-form textarea{min-height:36px;resize:vertical}.comment-form button{height:34px;border:0;border-radius:6px;padding:0 10px;background:#12383a;color:#fff;font-size:10px;cursor:pointer}.comment-form button:disabled{opacity:.5;cursor:wait}
      @media(max-width:700px){.comment-form{grid-template-columns:1fr}.comment-form button{width:100%}.shared-status{margin-left:0;margin-top:5px}}
    `;
    document.head.append(style);
  }

  function addCommentsPanel() {
    const form = document.querySelector('#taskForm');
    const actions = form?.querySelector('.modal-actions');
    if (!form || !actions || document.querySelector('#commentsPanel')) return;
    const panel = document.createElement('section');
    panel.id = 'commentsPanel';
    panel.className = 'comments-panel';
    panel.hidden = true;
    panel.innerHTML = `
      <div class="comments-head"><strong>Комментарии</strong><small>Видны всем, у кого есть ссылка</small></div>
      <div class="comments-list" id="commentsList"><div class="comment-empty">Загрузка комментариев…</div></div>
      <form class="comment-form" id="commentForm">
        <label><span>Ваше имя</span><input id="commentAuthor" maxlength="120" required placeholder="Например, Олег" /></label>
        <label><span>Комментарий</span><textarea id="commentBody" maxlength="4000" required placeholder="Что нужно уточнить или изменить?"></textarea></label>
        <button type="submit">Добавить</button>
      </form>`;
    form.insertBefore(panel, actions);
    const author = localStorage.getItem('planroom-comment-author') || '';
    document.querySelector('#commentAuthor').value = author;
    document.querySelector('#commentForm').addEventListener('submit', submitComment);
  }

  async function loadComments(taskId) {
    const list = document.querySelector('#commentsList');
    if (!list || !taskId || !configured) return;
    list.innerHTML = '<div class="comment-empty">Загрузка комментариев…</div>';
    try {
      const rows = await request(`/${commentsTable}?task_id=eq.${encodeURIComponent(taskId)}&select=id,author,body,created_at&order=created_at.desc`);
      if (!rows?.length) {
        list.innerHTML = '<div class="comment-empty">Комментариев пока нет.</div>';
        return;
      }
      list.innerHTML = rows.map((comment) => {
        const date = new Date(comment.created_at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        return `<article class="comment-item"><div class="comment-meta"><span class="comment-author">${escapeHtml(comment.author)}</span><time>${escapeHtml(date)}</time></div><div class="comment-body">${escapeHtml(comment.body)}</div></article>`;
      }).join('');
    } catch (error) {
      list.innerHTML = `<div class="comment-empty">Не удалось загрузить комментарии: ${escapeHtml(error.message)}</div>`;
    }
  }

  async function submitComment(event) {
    event.preventDefault();
    const taskId = document.querySelector('#editingId')?.value;
    const authorInput = document.querySelector('#commentAuthor');
    const bodyInput = document.querySelector('#commentBody');
    const button = event.currentTarget.querySelector('button');
    const author = authorInput.value.trim();
    const body = bodyInput.value.trim();
    if (!taskId || !author || !body || !configured) return;
    button.disabled = true;
    try {
      localStorage.setItem('planroom-comment-author', author);
      await request(`/${commentsTable}`, { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ task_id: taskId, author, body }) });
      bodyInput.value = '';
      await loadComments(taskId);
      setStatus('Комментарий сохранён');
    } catch (error) {
      showToastSafe(`Комментарий не сохранён: ${error.message}`);
    } finally {
      button.disabled = false;
    }
  }

  function observeModal() {
    const backdrop = document.querySelector('#modalBackdrop');
    if (!backdrop) return;
    const update = () => {
      const panel = document.querySelector('#commentsPanel');
      const taskId = document.querySelector('#editingId')?.value;
      if (!panel) return;
      panel.hidden = backdrop.hidden || !taskId;
      if (!backdrop.hidden && taskId) void loadComments(taskId);
    };
    new MutationObserver(update).observe(backdrop, { attributes: true, attributeFilter: ['hidden'] });
    document.addEventListener('click', (event) => {
      if (event.target.closest('.gantt-row')) setTimeout(update, 0);
    });
  }

  function showToastSafe(message) {
    if (typeof window.showToast === 'function') window.showToast(message);
    else console.warn(message);
  }

  async function readRemoteRows() {
    return request(`/${tasksTable}?select=id,payload,position,updated_at&order=position.asc,id.asc`);
  }

  async function pushLocal({ quiet = false } = {}) {
    if (!configured || syncInFlight) return;
    syncInFlight = true;
    localDirty = false;
    setStatus('Сохраняю…', 'busy');
    try {
      const rows = localRows();
      await request(`/${tasksTable}?on_conflict=id`, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows) });
      localStorage.setItem('planroom-use-remote-v1', '1');
      if (!quiet) setStatus('Общие данные обновлены');
    } catch (error) {
      localDirty = true;
      setStatus(`Ошибка общей синхронизации: ${error.message}`, 'error');
      showToastSafe('Изменение осталось в этом браузере: не удалось сохранить общие данные.');
    } finally {
      syncInFlight = false;
    }
  }

  async function pullRemote({ seedIfEmpty = true } = {}) {
    if (!configured) {
      setStatus('Локальный режим', 'error');
      return;
    }
    try {
      const rows = await readRemoteRows();
      const remote = remoteFeatures(rows || []);
      const local = readLocalFeatures();
      if (!remote.length && seedIfEmpty && local.length) {
        await pushLocal({ quiet: true });
        setStatus('Общие данные инициализированы');
        return;
      }
      if (remote.length && !localDirty && !sameFeatures(local, remote)) {
        localStorage.setItem('planroom-use-remote-v1', '1');
        writeLocalFeatures(remote);
        setStatus('Получены изменения коллег');
        window.location.reload();
        return;
      }
      setStatus('Общий режим · данные актуальны');
    } catch (error) {
      setStatus(`Общая база недоступна: ${error.message}`, 'error');
    }
  }

  function schedulePush() {
    localDirty = true;
    clearTimeout(schedulePush.timer);
    schedulePush.timer = setTimeout(() => void pushLocal(), 500);
  }

  function setupSyncListeners() {
    document.addEventListener('change', (event) => {
      if (event.target.matches('[data-plan], [data-phase], [data-status]')) schedulePush();
    }, true);
    document.addEventListener('drop', (event) => {
      if (event.target.closest?.('.gantt-row')) setTimeout(schedulePush, 200);
    }, true);
    document.querySelector('#taskForm')?.addEventListener('submit', () => setTimeout(schedulePush, 900), true);
  }

  async function poll() {
    if (document.visibilityState === 'hidden' || localDirty || syncInFlight) return;
    try {
      const rows = await readRemoteRows();
      const remote = remoteFeatures(rows || []);
      const local = readLocalFeatures();
      if (remote.length && !sameFeatures(local, remote)) {
        writeLocalFeatures(remote);
        setStatus('Получены изменения коллег');
        window.location.reload();
      }
    } catch (error) {
      setStatus(`Ошибка обновления: ${error.message}`, 'error');
    }
  }

  function init() {
    installStaticApiStubs();
    addSharedStyles();
    addStatus();
    addCommentsPanel();
    observeModal();
    setupSyncListeners();
    if (!configured) {
      setStatus('Нужна настройка общей базы', 'error');
      return;
    }
    void pullRemote();
    pollTimer = window.setInterval(() => void poll(), pollMs);
    window.addEventListener('beforeunload', () => window.clearInterval(pollTimer), { once: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
