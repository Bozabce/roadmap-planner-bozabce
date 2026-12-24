// Refresh design links after the shared task list and owner permissions are ready.
window.addEventListener('planroom:owner-ready', ({ detail }) => {
  if (detail?.isOwner && typeof hydrateExternalSync === 'function') void hydrateExternalSync();
});
(() => {
  'use strict';

  const config = window.PLANROOM_SHARED_CONFIG || {};
  const STORAGE_KEY = 'planroom-features-v3';
  const SESSION_KEY = 'planroom-owner-session-v1';
  const AUTH_COOLDOWN_KEY = 'planroom-owner-auth-cooldown-until-v1';
  // GitHub Pages has a project path. Keep the auth callback independent from
  // the current document URL so a stale page can never send Supabase to the
  // account root (https://bozabce.github.io/), which is not this site.
  const AUTH_CALLBACK_URL = 'https://bozabce.github.io/roadmap-planner-bozabce/planroom-share.html';
  const configured = Boolean(config.supabaseUrl && config.anonKey && !String(config.supabaseUrl).includes('YOUR_PROJECT_REF'));
  const apiBase = configured ? `${String(config.supabaseUrl).replace(/\/$/, '')}/rest/v1` : '';
  const authBase = configured ? `${String(config.supabaseUrl).replace(/\/$/, '')}/auth/v1` : '';
  const tasksTable = config.tasksTable || 'planroom_tasks';
  const jiraTotalsTable = 'planroom_jira_totals';
  const commentsTable = config.commentsTable || 'planroom_comments';
  const guestEstimatesTable = config.guestEstimatesTable || 'planroom_guest_estimates';
  const bridgeBase = String(config.bridgeBase || 'http://127.0.0.1:4174').replace(/\/$/, '');
  const pollMs = Math.max(5000, Number(config.pollMs || 10000));
  const jiraRefreshMs = 5 * 60 * 1000;
  const jiraRetryMs = 60 * 1000;
  let session = null;
  let user = null;
  let isOwner = false;
  let syncInFlight = false;
  let localDirty = false;
  let pendingFeatureSync = false;
  let pollTimer = null;
  let lastRemoteSignature = '';
  let authCooldownTimer = null;
  let authRefreshTimer = null;
  let jiraRefreshInFlight = false;
  let jiraManualRefresh = false;
  let jiraNextRefreshAt = 0;
  let jiraTotals = new Map();

  function jsonHeaders(prefer = '', token = '') {
    return { apikey: config.anonKey, Authorization: `Bearer ${token || session?.access_token || config.anonKey}`, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) };
  }
  async function request(path, options = {}) {
    const response = await fetch(`${apiBase}${path}`, { ...options, headers: { ...jsonHeaders(), ...(options.headers || {}) } });
    const text = await response.text(); let body = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    if (!response.ok) throw new Error(String(body?.message || body?.hint || body?.details || body?.error_description || body || `${response.status} ${response.statusText}`));
    return body;
  }
  async function authRequest(path, options = {}) {
    const response = await fetch(`${authBase}${path}`, { ...options, headers: { ...jsonHeaders('', options.token || ''), ...(options.headers || {}) } });
    const text = await response.text(); let body = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    if (!response.ok) throw new Error(String(body?.msg || body?.message || body?.error_description || body || `${response.status} ${response.statusText}`));
    return body;
  }
  function escapeHtml(value) { return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;'); }
  function setStatus(text, tone = '') { const element = document.querySelector('#sharedStatus'); if (!element) return; element.textContent = text; element.dataset.tone = tone; element.title = tone === 'error' ? text : ''; }
  function showToastSafe(message) { if (typeof window.showToast === 'function') window.showToast(message); else console.warn(message); }
  function authCooldownRemaining() { const until = Number(localStorage.getItem(AUTH_COOLDOWN_KEY) || 0); return Math.max(0, Math.ceil((until - Date.now()) / 1000)); }
  function authRateLimitMessage(error) {
    const message = String(error?.message || '').toLowerCase();
    return message.includes('email rate limit exceeded') || message.includes('over_email_send_rate_limit') || message.includes('email send rate limit');
  }
  function setAuthCooldown(seconds) {
    const duration = Math.max(1, Number(seconds) || 60);
    localStorage.setItem(AUTH_COOLDOWN_KEY, String(Date.now() + duration * 1000));
    clearInterval(authCooldownTimer);
    const update = () => {
      const remaining = authCooldownRemaining();
      const button = document.querySelector('#ownerAuthForm button[type="submit"]');
      const hint = document.querySelector('#ownerAuthHint');
      if (!remaining) {
        localStorage.removeItem(AUTH_COOLDOWN_KEY);
        if (button) { button.disabled = false; button.textContent = 'Получить ссылку'; }
        if (hint?.dataset.cooldown === 'true') { hint.textContent = ''; delete hint.dataset.cooldown; }
        clearInterval(authCooldownTimer);
        return;
      }
      if (button) { button.disabled = true; button.textContent = `Повторить через ${remaining} с`; }
      if (hint) { hint.dataset.cooldown = 'true'; hint.textContent = `Письмо уже отправлено. Повторить можно через ${remaining} сек.`; }
    };
    update();
    authCooldownTimer = window.setInterval(update, 1000);
  }
  function restoreAuthCooldown() { const remaining = authCooldownRemaining(); if (remaining) setAuthCooldown(remaining); }
  function clearAuthCooldown() {
    localStorage.removeItem(AUTH_COOLDOWN_KEY);
    clearInterval(authCooldownTimer);
    authCooldownTimer = null;
  }

  function addSharedStyles() {
    if (document.querySelector('#sharedCollaborationStyles')) return;
    const style = document.createElement('style'); style.id = 'sharedCollaborationStyles';
    style.textContent = `
      .shared-status{display:inline-flex;align-items:center;gap:5px;margin-left:10px;padding:4px 7px;border-radius:999px;background:#edf7ef;color:#4b8065;font:10px 'DM Mono',monospace;white-space:nowrap}.shared-status:before{content:'';width:6px;height:6px;border-radius:50%;background:#49a675}.shared-status[data-tone=busy]{background:#fff7df;color:#8a6a27}.shared-status[data-tone=busy]:before{background:#d39a2e}.shared-status[data-tone=error]{background:#fff0ed;color:#ad574a}.shared-status[data-tone=error]:before{background:#cf5e4e}
      .owner-auth{display:inline-flex;align-items:center;gap:6px;margin-left:8px}.owner-auth button{border:1px solid #dce8df;border-radius:6px;background:#fff;color:#3d7259;padding:5px 8px;font:10px 'DM Mono',monospace;cursor:pointer}.owner-auth form{display:none;gap:5px}.owner-auth.open form{display:flex}.owner-auth input{width:205px;border:1px solid #dce8df;border-radius:6px;padding:5px 7px;font:10px 'DM Mono',monospace}.owner-auth small{color:#729080;font:10px 'DM Mono',monospace}.guest-only-note{display:none;margin:9px 0 0;padding:8px 10px;border-radius:7px;background:#f1f7ff;color:#5a7891;font-size:10px}.guest-mode .guest-only-note{display:block}.guest-mode #addButton,.guest-mode #importButton{display:none}.guest-mode .modal-note{display:none}.guest-mode #taskForm .form-field,.guest-mode #taskForm .form-divider,.guest-mode #taskForm .editor-shell,.guest-mode #taskForm .inline-check{opacity:.7}.guest-mode #taskForm .estimate-box.groomed{opacity:1;outline:2px solid #c6e3d0}.guest-mode #taskForm .estimate-box.groomed:before{content:'Можно изменить';display:block;color:#3d805e;font:9px 'DM Mono',monospace;text-transform:uppercase}.guest-mode [data-guest-disabled=true]{pointer-events:none;background:#f5f7f5;color:#9aa6a1}
      .comments-panel{margin-top:20px;padding-top:17px;border-top:1px solid #e6ece7}.comments-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:9px}.comments-head strong{font-size:12px;color:#34443e}.comments-head small{color:#91a09a;font-size:10px}.comments-list{display:grid;gap:7px;max-height:220px;overflow:auto;margin-bottom:10px}.comment-item{padding:8px 10px;border:1px solid #e8eee9;border-radius:7px;background:#fbfdfb}.comment-meta{display:flex;justify-content:space-between;gap:10px;color:#82908a;font:9px 'DM Mono',monospace;margin-bottom:4px}.comment-author{font-weight:700;color:#4a7560}.comment-body{color:#43524c;font-size:11px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}.comment-empty{padding:11px;border-radius:7px;background:#f7faf7;color:#97a39e;font-size:10px}.comment-form{display:grid;grid-template-columns:170px 1fr auto;gap:7px;align-items:end}.comment-form label{display:grid;gap:4px}.comment-form label span{font-size:9px;color:#71807b;font-weight:700}.comment-form input,.comment-form textarea{width:100%;border:1px solid #dfe8e1;border-radius:6px;padding:8px;color:#34443e;background:#fff;font:11px inherit;outline-color:#79bb91}.comment-form textarea{min-height:36px;resize:vertical}.comment-form button{height:34px;border:0;border-radius:6px;padding:0 10px;background:#12383a;color:#fff;font-size:10px;cursor:pointer}.comment-form button:disabled{opacity:.5;cursor:wait}.figma-preview{display:flex;align-items:center;gap:8px;margin:0 0 9px;padding:9px 11px;border:1px solid #dbece0;border-radius:8px;background:#f4fbf5;color:#64806d;font-size:10px}.figma-preview a,.figma-tag{color:#2c8c56;font-weight:700}.figma-preview a{text-decoration:none}.figma-preview a:hover,.figma-tag:hover{text-decoration:underline}.danger-button{margin-right:auto;border:1px solid #f0c7c1;border-radius:7px;background:#fff4f2;color:#b34f43;padding:9px 12px;font-size:11px;cursor:pointer}.danger-button:hover{background:#ffe7e2}.danger-button:disabled{opacity:.55;cursor:wait}@media(max-width:700px){.comment-form{grid-template-columns:1fr}.comment-form button{width:100%}.owner-auth{margin-left:0;margin-top:5px}.owner-auth.open form{flex-wrap:wrap}}
    `; document.head.append(style);
  }

  function addStatusAndAuth() {
    const title = document.querySelector('.toolbar-title'); if (!title) return;
    if (!document.querySelector('#sharedStatus')) { const status = document.createElement('span'); status.id = 'sharedStatus'; status.className = 'shared-status'; title.append(status); }
    if (document.querySelector('#ownerAuth')) return;
    const auth = document.createElement('span'); auth.id = 'ownerAuth'; auth.className = 'owner-auth';
    auth.innerHTML = `<button type="button" id="ownerAuthButton">Войти владельцу</button><form id="ownerAuthForm"><input id="ownerEmailInput" type="email" required placeholder="Email владельца" autocomplete="email"><button type="submit">Получить ссылку</button></form><small id="ownerAuthHint"></small>`;
    title.append(auth);
    auth.querySelector('#ownerAuthButton').addEventListener('click', () => auth.classList.toggle('open'));
    auth.querySelector('#ownerAuthForm').addEventListener('submit', sendMagicLink);
    restoreAuthCooldown();
  }
  function addGuestNote() { const toolbar = document.querySelector('.toolbar'); if (toolbar && !document.querySelector('.guest-only-note')) { const note = document.createElement('div'); note.className = 'guest-only-note'; note.textContent = 'Вы вошли как коллега: можно менять только оценку разработчика и добавлять комментарии. Остальные данные доступны для просмотра.'; toolbar.parentNode.insertBefore(note, toolbar.nextSibling); } }
  function readLocalFeatures() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; } }
  function writeLocalFeatures(features) { localStorage.setItem(STORAGE_KEY, JSON.stringify(features)); localStorage.setItem('planroom-remote-initialized-v2', '1'); }
  function localRows() { return readLocalFeatures().map((payload, position) => ({ id: String(payload.id), payload, position })); }
  function sameFeatures(left, right) { return JSON.stringify(left) === JSON.stringify(right); }
  function remoteSignature(features) { return JSON.stringify(features || []); }
  function designerSectionHasContent(value) {
    const html = String(value || '');
    const marker = '4. Описание для дизайнера';
    const start = html.indexOf(marker);
    if (start < 0) return false;
    const section = html.slice(start + marker.length).split(/<h2\b/i)[0];
    return /<(?:p|ul|ol|table|h[1-6])\b[^>]*>(?!\s*<\/)/i.test(section) && !/^\s*(?:<p>\s*<\/p>\s*)+$/i.test(section);
  }
  function enrichRemoteFeatures(remote, local) {
    const localById = new Map((local || []).map((feature) => [String(feature?.id), feature]));
    let changed = false;
    const enriched = (remote || []).map((payload) => {
      const seed = localById.get(String(payload?.id));
      if (!seed) return payload;
      const next = { ...payload };
      if (!next.figmaUrl && seed.figmaUrl) { next.figmaUrl = seed.figmaUrl; changed = true; }
      if (!designerSectionHasContent(next.descriptionHtml) && designerSectionHasContent(seed.descriptionHtml)) { next.descriptionHtml = seed.descriptionHtml; changed = true; }
      return next;
    });
    return { features: enriched, changed };
  }

  function applyRemoteFeatures(remote) {
    writeLocalFeatures(remote);
    if (typeof window.applySharedFeatures === 'function') {
      window.applySharedFeatures(remote);
      return;
    }
    if (typeof window.render === 'function') {
      window.render();
      return;
    }
    window.location.reload();
  }

  function mergeGuestEstimates(rows, guestRows) {
    const overlays = new Map((guestRows || []).map((row) => [String(row.task_id), row]));
    return [...(rows || [])].sort((a, b) => Number(a.position || 0) - Number(b.position || 0)).map((row) => {
      const payload = row.payload; const overlay = overlays.get(String(row.id));
      if (!overlay || !payload) return payload;
      return { ...payload, estimates: { ...(payload.estimates || {}), groomed: { ...(payload.estimates?.groomed || {}), back: Number(overlay.back || 0), front: Number(overlay.front || 0), qa: Number(overlay.qa || 0) } } };
    }).filter((payload) => payload && payload.id && !payload.archived);
  }
  function epicKeyFor(feature) {
    return String(feature.jiraKey || feature.sync?.epicKey || '').trim().toUpperCase();
  }

  async function readRemoteSnapshot() {
    const [rows, guestRows] = await Promise.all([
      request(`/${tasksTable}?select=id,payload,position,updated_at&order=position.asc,id.asc`),
      request(`/${guestEstimatesTable}?select=task_id,back,front,qa,updated_at&order=updated_at.desc`),
      request(`/${jiraTotalsTable}?select=epic_key,front,back,qa,front_count,back_count,qa_count,jira_fact,jira_completed,jira_taken`).then((totals) => {
        jiraTotals = new Map(totals.map(({ epic_key, front, back, qa, front_count, back_count, qa_count, jira_fact, jira_completed, jira_taken }) => [
          epic_key,
          { jiraPoints: { front, back, qa }, jiraEstimatedCounts: { front: front_count, back: back_count, qa: qa_count }, jiraFact: jira_fact, jiraCompleted: jira_completed, jiraTaken: jira_taken },
        ]));
      }).catch((error) => console.warn('Не удалось прочитать оценки Jira', error)),
    ]);
    return mergeGuestEstimates(rows, guestRows).map((feature) => {
      const totals = jiraTotals.get(epicKeyFor(feature));
      return totals ? { ...feature, ...totals } : feature;
    });
  }

  async function refreshJiraPoints({ manual = false } = {}) {
    if (!isOwner || (!manual && (document.visibilityState === 'hidden' || Date.now() < jiraNextRefreshAt))) return;
    if (jiraRefreshInFlight) {
      if (manual) jiraManualRefresh = true;
      return;
    }
    const epicKeys = [...new Set(readLocalFeatures().map(epicKeyFor).filter((key) => /^UCHITC-\d+$/.test(key)))];
    if (!epicKeys.length) return;
    jiraRefreshInFlight = true;
    jiraManualRefresh = manual;
    jiraNextRefreshAt = Date.now() + jiraRetryMs;
    try {
      const totals = [];
      let errorCount = 0;
      for (let index = 0; index < epicKeys.length; index += 60) {
        const checkedAt = new Date().toISOString();
        const response = await fetch('/api/refresh-jira-points', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ epicKeys: epicKeys.slice(index, index + 60), includeTaken: true }),
          cache: 'no-store',
          signal: AbortSignal.timeout(120000),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Сервер Jira недоступен');
        const batch = epicKeys.slice(index, index + 60);
        if (!Array.isArray(result.totals) || !Array.isArray(result.errors)) {
          throw new Error('Неполный ответ Jira');
        }
        const returned = [...result.totals.map((row) => row.epic_key), ...result.errors.map((row) => row.epicKey)];
        if (returned.length !== batch.length || new Set(returned).size !== batch.length || returned.some((key) => !batch.includes(key))) {
          throw new Error('Jira вернула результаты не по всем запрошенным эпикам');
        }
        if (!result.totals.every((row) => ['front_count', 'back_count', 'qa_count'].every((field) => Number.isInteger(row[field])))) {
          throw new Error('Сервер интеграции не вернул количество оценённых задач');
        }
        if (!result.totals.every(({ jira_fact }) => jira_fact && typeof jira_fact === 'object' && !Array.isArray(jira_fact))) {
          throw new Error('Сервер интеграции не вернул факт по спринтам');
        }
        if (!result.totals.every(({ jira_completed }) => jira_completed &&
          ['front', 'back', 'qa'].every((role) => Number.isFinite(jira_completed[role])))) {
          throw new Error('Сервер интеграции не вернул выполненные Story Points');
        }
        if (!result.totals.every(({ jira_taken }) => jira_taken && typeof jira_taken === 'object' && !Array.isArray(jira_taken))) {
          throw new Error('Сервер интеграции не вернул оценки задач, взятых в спринт');
        }
        totals.push(...result.totals.map((row) => ({ ...row, jira_checked_at: checkedAt })));
        errorCount += result.errors.length;
      }
      if (totals.length) {
        await request(`/${jiraTotalsTable}?on_conflict=epic_key`, {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify(totals),
        });
        await poll();
      }
      jiraNextRefreshAt = Date.now() + (errorCount ? jiraRetryMs : jiraRefreshMs);
      if (jiraManualRefresh && errorCount) showToastSafe(`Jira: обновлено эпиков — ${totals.length}, ошибок — ${errorCount}.`);
      else if (jiraManualRefresh) showToastSafe('Jira: оценки, количество задач и факт обновлены.');
    } catch (error) {
      console.warn('Не удалось обновить оценки Jira', error);
      if (jiraManualRefresh) showToastSafe('Не удалось обновить Jira. Проверьте подключение к локальному серверу. Показаны последние сохранённые данные.');
    } finally {
      jiraRefreshInFlight = false;
      jiraManualRefresh = false;
    }
  }

  async function pushLocal({ quiet = false } = {}) {
    if (!configured || !isOwner || syncInFlight) return;
    syncInFlight = true;
    localDirty = false;
    let saved = false;
    setStatus('Сохраняю…', 'busy');
    try {
      await request(`/${tasksTable}?on_conflict=id`, {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(localRows()),
      });
      saved = true;
      localStorage.setItem('planroom-remote-initialized-v2', '1');
      lastRemoteSignature = '';
      if (!quiet) setStatus('Общие данные обновлены');
    } catch (error) {
      localDirty = true;
      setStatus(`Ошибка сохранения: ${error.message}`, 'error');
      showToastSafe('Не удалось сохранить изменения владельца.');
    } finally {
      syncInFlight = false;
      if (saved && localDirty) void pushLocal({ quiet });
    }
  }

  async function deleteSharedFeature(feature) {
    if (!isOwner) throw new Error('Удалять задачи может только владелец планировщика.');
    let bridgeResult = null;
    try {
      const bridgeResponse = await fetch(`${bridgeBase}/api/delete-task`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(feature) });
      const bridgeText = await bridgeResponse.text();
      try { bridgeResult = bridgeText ? JSON.parse(bridgeText) : null; } catch { bridgeResult = null; }
      if (!bridgeResponse.ok || !bridgeResult?.ok) bridgeResult = null;
    } catch {}
    await request(`/${tasksTable}?id=eq.${encodeURIComponent(feature.id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
    writeLocalFeatures(readLocalFeatures().filter((item) => String(item.id) !== String(feature.id)));
    lastRemoteSignature = '';
    return { externalCleanup: Boolean(bridgeResult), deletion: bridgeResult?.deletion || null };
  }
  window.planroomDeleteSharedFeature = deleteSharedFeature;
  async function pullRemote({ seedIfEmpty = true } = {}) {
    if (!configured) { setStatus('Нужна настройка общей базы', 'error'); return; }
    try {
      const remote = await readRemoteSnapshot(); const local = readLocalFeatures(); const { features: enrichedRemote, changed: enriched } = enrichRemoteFeatures(remote, local); const signature = remoteSignature(enrichedRemote);
      if (!remote.length && seedIfEmpty && local.length && isOwner) { await pushLocal({ quiet: true }); lastRemoteSignature = signature; setStatus('Общие данные инициализированы'); return; }
      if (signature !== lastRemoteSignature && !localDirty && !sameFeatures(local, enrichedRemote)) { applyRemoteFeatures(enrichedRemote); if (isOwner && enriched) { localDirty = true; setTimeout(() => void pushLocal({ quiet: true }), 0); } setStatus('Получены изменения коллег'); }
      lastRemoteSignature = signature;
      setStatus(isOwner ? 'Общий режим · вы владелец' : 'Общий режим · доступ коллеги');
    } catch (error) { setStatus(`Общая база недоступна: ${error.message}`, 'error'); }
  }

  function saveSession(nextSession) {
    if (!nextSession?.access_token) return false;
    session = {
      access_token: nextSession.access_token,
      refresh_token: nextSession.refresh_token || session?.refresh_token || '',
      token_type: nextSession.token_type || 'bearer',
      expires_in: Number(nextSession.expires_in || session?.expires_in || 3600),
      expires_at: Number(nextSession.expires_at || Math.floor(Date.now() / 1000) + Number(nextSession.expires_in || 3600)),
    };
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch {}
    scheduleSessionRefresh();
    return true;
  }
  function scheduleSessionRefresh() {
    clearTimeout(authRefreshTimer);
    if (!session?.refresh_token) return;
    const expiresAt = Number(session.expires_at || 0) * 1000;
    const delay = expiresAt ? Math.max(60_000, expiresAt - Date.now() - 60_000) : 45 * 60_000;
    authRefreshTimer = window.setTimeout(async () => {
      try { await refreshSession(); } catch {} finally { scheduleSessionRefresh(); }
    }, delay);
  }
  async function refreshSession() {
    if (!session?.refresh_token) return false;
    const refreshed = await authRequest('/token?grant_type=refresh_token', {
      method: 'POST',
      token: config.anonKey,
      headers: { Authorization: `Bearer ${config.anonKey}` },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
    return saveSession(refreshed);
  }
  async function checkOwner() {
    if (!session?.access_token) return false;
    const check = async () => {
      user = await authRequest('/user', { headers: { Authorization: `Bearer ${session.access_token}` }, token: session.access_token });
      const result = await request('/rpc/planroom_is_admin', { method: 'POST', body: '{}' });
      return result === true || result?.planroom_is_admin === true;
    };
    try { return await check(); }
    catch {
      try { if (await refreshSession()) return await check(); } catch {}
      return false;
    }
  }
  async function initAuth() {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, '')); const accessToken = hash.get('access_token'); const refreshToken = hash.get('refresh_token');
    const callbackError = hash.get('error_description') || hash.get('error');
    if (accessToken) {
      saveSession({ access_token: accessToken, refresh_token: refreshToken || '', token_type: hash.get('token_type') || 'bearer', expires_in: Number(hash.get('expires_in') || 3600), expires_at: Number(hash.get('expires_at') || 0) || undefined });
      history.replaceState(null, document.title, `${location.pathname}${location.search}`);
    } else {
      try { session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { session = null; }
      scheduleSessionRefresh();
      if (callbackError) { history.replaceState(null, document.title, `${location.pathname}${location.search}`); setStatus(`Ошибка входа: ${decodeURIComponent(callbackError)}`, 'error'); }
    }
    isOwner = await checkOwner();
    window.planroomIsOwner = isOwner;
    const button = document.querySelector('#ownerAuthButton'); const hint = document.querySelector('#ownerAuthHint');
    if (isOwner) { clearAuthCooldown(); document.body.classList.remove('guest-mode'); button.textContent = `Владелец: ${user?.email || ''}`; hint.textContent = 'Выйти'; button.onclick = signOut; }
    else { document.body.classList.add('guest-mode'); button.textContent = 'Войти владельцу'; hint.textContent = ''; }
    applyPermissions();
  }
  async function sendMagicLink(event) {
    event.preventDefault(); const remaining = authCooldownRemaining(); if (remaining) { setAuthCooldown(remaining); setStatus(`Повторите отправку через ${remaining} сек.`, 'busy'); return; }
    const email = document.querySelector('#ownerEmailInput').value.trim(); if (!email) return; const button = event.currentTarget.querySelector('button'); button.disabled = true;
    // Keep the callback deterministic. GitHub Pages has multiple public entry
    // points and a stale cached page must never send Supabase back to the root
    // domain, which is not the project site.
    try { await authRequest(`/otp?redirect_to=${encodeURIComponent(AUTH_CALLBACK_URL)}`, { method: 'POST', body: JSON.stringify({ email, create_user: true }) }); setAuthCooldown(60); setStatus('Проверьте почту для входа владельца', 'busy'); }
    catch (error) {
      const retryAfter = Number(String(error.message || '').match(/after\s+(\d+)\s+seconds?/i)?.[1] || 0);
      if (retryAfter) { setAuthCooldown(retryAfter); setStatus(`Письмо уже отправлено. Повторите через ${retryAfter} сек.`, 'busy'); }
      else if (authRateLimitMessage(error)) {
        setAuthCooldown(3600);
        setStatus('Лимит отправки email проекта исчерпан. Обычно он сбрасывается примерно через час; для стабильного входа подключите собственный SMTP в Supabase.', 'error');
        const hint = document.querySelector('#ownerAuthHint');
        if (hint) { hint.dataset.cooldown = 'true'; hint.textContent = 'Лимит встроенной почты Supabase исчерпан. Повторите позже или подключите Custom SMTP.'; }
      }
      else { setStatus(`Не удалось отправить ссылку: ${error.message}`, 'error'); button.disabled = false; }
    }
  }
  async function signOut() { try { if (session?.access_token) await authRequest('/logout', { method: 'POST', token: session.access_token }); } catch {} localStorage.removeItem(SESSION_KEY); session = null; user = null; isOwner = false; location.reload(); }

  function addCommentsPanel() {
    const form = document.querySelector('#taskForm'); const actions = form?.querySelector('.modal-actions'); if (!form || !actions || document.querySelector('#commentsPanel')) return;
    const panel = document.createElement('section'); panel.id = 'commentsPanel'; panel.className = 'comments-panel'; panel.hidden = true;
    panel.innerHTML = `<div class="comments-head"><strong>Комментарии</strong><small>Видны всем, у кого есть ссылка</small></div><div class="comments-list" id="commentsList"><div class="comment-empty">Загрузка комментариев…</div></div><form class="comment-form" id="commentForm"><label><span>Ваше имя</span><input id="commentAuthor" maxlength="120" required placeholder="Например, Олег" /></label><label><span>Комментарий</span><textarea id="commentBody" maxlength="4000" required placeholder="Что нужно уточнить или изменить?"></textarea></label><button type="submit">Добавить</button></form>`;
    form.insertBefore(panel, actions); document.querySelector('#commentAuthor').value = localStorage.getItem('planroom-comment-author') || ''; document.querySelector('#commentForm').addEventListener('submit', submitComment);
  }
  async function loadComments(taskId) {
    const list = document.querySelector('#commentsList'); if (!list || !taskId || !configured) return;
    try { const rows = await request(`/${commentsTable}?task_id=eq.${encodeURIComponent(taskId)}&select=id,author,body,created_at&order=created_at.desc`); list.innerHTML = rows?.length ? rows.map((comment) => `<article class="comment-item"><div class="comment-meta"><span class="comment-author">${escapeHtml(comment.author)}</span><time>${escapeHtml(new Date(comment.created_at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))}</time></div><div class="comment-body">${escapeHtml(comment.body)}</div></article>`).join('') : '<div class="comment-empty">Комментариев пока нет.</div>'; }
    catch (error) { list.innerHTML = `<div class="comment-empty">Не удалось загрузить комментарии: ${escapeHtml(error.message)}</div>`; }
  }
  async function submitComment(event) {
    event.preventDefault(); const taskId = document.querySelector('#editingId')?.value; const authorInput = document.querySelector('#commentAuthor'); const bodyInput = document.querySelector('#commentBody'); const button = event.currentTarget.querySelector('button'); const author = authorInput.value.trim(); const body = bodyInput.value.trim(); if (!taskId || !author || !body || !configured) return; button.disabled = true;
    try { localStorage.setItem('planroom-comment-author', author); await request(`/${commentsTable}`, { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ task_id: taskId, author, body }) }); bodyInput.value = ''; await loadComments(taskId); setStatus('Комментарий сохранён'); }
    catch (error) { showToastSafe(`Комментарий не сохранён: ${error.message}`); } finally { button.disabled = false; }
  }

  function applyPermissions() {
    const form = document.querySelector('#taskForm'); if (!form) return;
    document.querySelectorAll('[data-plan],[data-phase],[data-status],[data-primary]').forEach((element) => { element.disabled = !isOwner; element.dataset.guestDisabled = String(!isOwner); });
    document.querySelectorAll('.gantt-row').forEach((row) => { row.draggable = isOwner; });
    const deleteButton = document.querySelector('#deleteTaskButton');
    if (deleteButton) deleteButton.hidden = !isOwner || !document.querySelector('#editingId')?.value;
    const modalOpen = !document.querySelector('#modalBackdrop')?.hidden; if (!modalOpen || isOwner) return;
    form.classList.add('guest-mode');
    form.querySelectorAll('input,select,textarea,[contenteditable=true]').forEach((element) => { const allowed = ['groomedBack', 'groomedFront', 'groomedQa', 'commentAuthor', 'commentBody'].includes(element.id); if (element.id === 'editingId') return; if (element.matches('[contenteditable=true]')) element.contentEditable = 'false'; else element.disabled = !allowed; });
    const save = form.querySelector('button[type=submit]'); if (save) save.textContent = 'Сохранить оценку'; const title = document.querySelector('#modalTitle'); if (title) title.textContent = 'Оценка разработчика и комментарии';
  }
  async function saveGuestEstimate(event) {
    event.preventDefault(); event.stopImmediatePropagation(); const taskId = document.querySelector('#editingId')?.value; const features = readLocalFeatures(); const feature = features.find((item) => String(item.id) === String(taskId)); if (!taskId || !feature) return;
    const values = { task_id: taskId, back: Number(document.querySelector('#groomedBack').value || 0), front: Number(document.querySelector('#groomedFront').value || 0), qa: Number(document.querySelector('#groomedQa').value || 0) };
    try { await request(`/${guestEstimatesTable}?on_conflict=task_id`, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(values) }); feature.estimates = { ...(feature.estimates || {}), groomed: { ...(feature.estimates?.groomed || {}), back: values.back, front: values.front, qa: values.qa } }; writeLocalFeatures(features); document.querySelector('#modalBackdrop').hidden = true; document.querySelector('#taskForm').classList.remove('guest-mode'); setStatus('Оценка разработчика сохранена'); if (typeof window.render === 'function') window.render(); }
    catch (error) { setStatus(`Оценка не сохранена: ${error.message}`, 'error'); }
  }
  function observeModal() {
    const backdrop = document.querySelector('#modalBackdrop'); if (!backdrop) return;
    const update = () => { const panel = document.querySelector('#commentsPanel'); const taskId = document.querySelector('#editingId')?.value; if (panel) panel.hidden = backdrop.hidden || !taskId; if (!backdrop.hidden && taskId) void loadComments(taskId); applyPermissions(); };
    new MutationObserver(update).observe(backdrop, { attributes: true, attributeFilter: ['hidden'] }); document.addEventListener('click', (event) => { if (event.target.closest('.gantt-row')) setTimeout(update, 0); }, true); document.querySelector('#taskForm')?.addEventListener('submit', (event) => { if (!isOwner && event.target === document.querySelector('#taskForm')) void saveGuestEstimate(event); }, true);
  }

  function installStaticApiStubs() {
    const nativeFetch = window.fetch.bind(window);
    window.fetch = async (input, options = {}) => {
      const url = typeof input === 'string' ? input : input?.url || '';
      if (!url.startsWith('/api/')) return nativeFetch(input, options);
      if (!isOwner) {
        return new Response(JSON.stringify({ ok: false, error: 'Интеграции Confluence и Jira доступны только владельцу.' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
      }
      return nativeFetch(`${bridgeBase}${url}`, options);
    };
  }
  function setupOwnerSyncListeners() {
    document.addEventListener('change', (event) => { if (isOwner && event.target.matches('[data-plan], [data-phase], [data-status], [data-primary]')) { localDirty = true; clearTimeout(setupOwnerSyncListeners.timer); setupOwnerSyncListeners.timer = setTimeout(() => void pushLocal(), 500); } }, true);
    document.addEventListener('drop', (event) => { if (isOwner && event.target.closest?.('.gantt-row')) setTimeout(() => void pushLocal(), 300); }, true);
    document.querySelector('#taskForm')?.addEventListener('submit', () => { if (isOwner) setTimeout(() => void pushLocal(), 900); }, true);
    window.addEventListener('planroom:features-updated', () => {
      pendingFeatureSync = true;
      if (!isOwner) return;
      localDirty = true;
      clearTimeout(setupOwnerSyncListeners.timer);
      setupOwnerSyncListeners.timer = setTimeout(() => void pushLocal(), 500);
    });
  }
  async function poll() { if (document.visibilityState === 'hidden' || localDirty || syncInFlight) return; try { const remote = await readRemoteSnapshot(); const local = readLocalFeatures(); const { features: enrichedRemote } = enrichRemoteFeatures(remote, local); const signature = remoteSignature(enrichedRemote); if (signature !== lastRemoteSignature && !sameFeatures(local, enrichedRemote)) { applyRemoteFeatures(enrichedRemote); setStatus('Получены изменения коллег'); } lastRemoteSignature = signature; } catch (error) { setStatus(`Ошибка обновления: ${error.message}`, 'error'); } }

  async function init() {
    installStaticApiStubs(); addSharedStyles(); addStatusAndAuth(); addGuestNote(); addCommentsPanel(); observeModal(); setupOwnerSyncListeners();
    if (!configured) { setStatus('Нужна настройка общей базы', 'error'); return; }
    await initAuth();
    if (isOwner && pendingFeatureSync) localDirty = true;
    await pullRemote({ seedIfEmpty: true });
    window.dispatchEvent(new CustomEvent('planroom:owner-ready', { detail: { isOwner } }));
    if (isOwner && typeof window.planroomRetryLocalSync === 'function') {
      await window.planroomRetryLocalSync();
    }
    if (isOwner && pendingFeatureSync) {
      pendingFeatureSync = false;
      clearTimeout(setupOwnerSyncListeners.timer);
      setupOwnerSyncListeners.timer = setTimeout(() => void pushLocal(), 500);
    }
    const grid = document.querySelector('#ganttGrid'); if (grid) new MutationObserver(() => applyPermissions()).observe(grid, { childList: true }); applyPermissions();
    pollTimer = window.setInterval(() => void poll(), pollMs);
    document.querySelector('#importButton')?.addEventListener('click', () => void refreshJiraPoints({ manual: true }));
    const refreshOnReturn = () => {
      if (document.visibilityState === 'hidden') return;
      void poll();
      void refreshJiraPoints();
    };
    document.addEventListener('visibilitychange', refreshOnReturn);
    document.querySelector('#factToggle')?.addEventListener('change', (event) => {
      if (event.target.checked) refreshOnReturn();
    });
    void refreshJiraPoints();
    const jiraTimer = window.setInterval(() => void refreshJiraPoints(), jiraRetryMs);
    window.addEventListener('beforeunload', () => {
      window.clearInterval(pollTimer);
      window.clearInterval(jiraTimer);
      document.removeEventListener('visibilitychange', refreshOnReturn);
    }, { once: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else void init();
})();
