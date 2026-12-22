import { createServer } from 'node:http';
import { readFile, writeFile, access } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT || 4174);
const SYNC_FILE = join(ROOT, '.planroom-sync.json');
const CONFIG = {
  confluenceBase: String(process.env.PLANROOM_CONFLUENCE_BASE || 'https://confluence.vk.team').replace(/\/$/, ''),
  confluenceSpace: process.env.PLANROOM_CONFLUENCE_SPACE || 'UTT',
  confluenceParent: process.env.PLANROOM_CONFLUENCE_PARENT || '2225837523',
  jiraBase: String(process.env.PLANROOM_JIRA_BASE || 'https://jira.vk.team').replace(/\/$/, ''),
  jiraProject: process.env.PLANROOM_JIRA_PROJECT || 'UCHITC',
  confluenceToken: process.env.PLANROOM_CONFLUENCE_TOKEN || process.env.CONFLUENCE_TOKEN || '',
  jiraToken: process.env.PLANROOM_JIRA_TOKEN || process.env.JIRA_TOKEN || '',
  jiraUser: process.env.PLANROOM_JIRA_USER || '',
};

const PLANNER_SPRINT_RANGES = {
  's-2': ['2026-11-16', '2026-11-29'], 's-1': ['2026-11-30', '2026-12-13'], s0: ['2026-12-14', '2026-12-27'],
  s1: ['2027-01-12', '2027-01-25'], s2: ['2027-01-26', '2027-02-08'], s3: ['2027-02-09', '2027-02-22'],
  s4: ['2027-02-23', '2027-03-08'], s5: ['2027-03-09', '2027-03-22'], s6: ['2027-03-23', '2027-04-05'],
  s7: ['2027-04-06', '2027-04-19'], s8: ['2027-04-20', '2027-05-03'], s9: ['2027-05-04', '2027-05-17'],
  s10: ['2027-05-18', '2027-05-31'], s11: ['2027-06-01', '2027-06-14'], s12: ['2027-06-15', '2027-06-28'], s13: ['2027-06-29', '2027-07-12'],
  s14: ['2027-07-13', '2027-07-26'], s15: ['2027-07-27', '2027-08-09'],
  s16: ['2027-08-10', '2027-08-23'], s17: ['2027-08-24', '2027-09-06'],
  s18: ['2027-09-07', '2027-09-20'], s19: ['2027-09-21', '2027-09-30'],
};

const json = (value) => JSON.stringify(value, null, 2);
const send = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
  res.end(json(body));
};
const readBody = async (req) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  return body ? JSON.parse(body) : {};
};
const authHeaders = (token, user = '') => {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  else if (user) headers.Authorization = `Basic ${Buffer.from(`${user}:${process.env.PLANROOM_JIRA_PASSWORD || ''}`).toString('base64')}`;
  return headers;
};

async function readStore() {
  try { return JSON.parse(await readFile(SYNC_FILE, 'utf8')); } catch { return {}; }
}
async function writeStore(store) { await writeFile(SYNC_FILE, json(store), 'utf8'); }

function confluenceTitle(feature) {
  const type = String(feature.type || '').toLowerCase();
  const prefix = type.includes('тех') || type.includes('debt') ? 'debt' : type.includes('seo') ? 'SEO' : type.includes('друг') || type.includes('dif') ? 'dif.team' : 'ficha';
  const exposure = feature.exposure === 'ab' ? 'a/b' : 'на всех';
  return `[${prefix}] (${exposure}) ${feature.title}`;
}

const DESCRIPTION_SECTIONS = [
  { key: 'task', heading: '1. Описание задачи', aliases: ['описание задачи', 'контекст', 'контекст и задача', 'задача'] },
  { key: 'hypothesis', heading: '2. Гипотеза', aliases: ['гипотеза'] },
  { key: 'solution', heading: '3. Решение', aliases: ['решение', 'вариант решения', 'контекст решения', 'решение задачи'] },
  { key: 'designer', heading: '4. Описание для дизайнера', aliases: ['описание для дизайнера', 'задача на дизайнера', 'описание задачи для дизайнера', 'описание дизайна', 'задача дизайнера', 'для дизайнера'] },
];

function decodeHtml(value) {
  return String(value || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#160;|&#xA0;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

const TECHNICAL_HEADER_FIELD_RE = /^(?:релиз|эпик|макеты|ab\s*[-–—]?\s*тесты|a\s*\/\s*b\s*[-–—]?\s*тесты|результаты)\s*:/iu;

function htmlTextLines(value) {
  return decodeHtml(String(value || '')
    .replace(/<\s*(?:br|p|div|li|tr|h[1-6]|table|thead|tbody|ul|ol|blockquote|pre|figure|figcaption)\b[^>]*\/?>/gi, '\n')
    .replace(/<\s*\/(?:p|div|li|tr|h[1-6]|table|thead|tbody|ul|ol|blockquote|pre|figure|figcaption)\s*>/gi, '\n')
    .replace(/<[^>]*>/g, ' '))
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function plainText(value) { return htmlTextLines(value).join(' ').replace(/\s+/g, ' ').trim(); }
function normalizeHeading(value) { return plainText(value).replace(/^\d+\s*[.)\-:]\s*/, '').trim().toLowerCase(); }
function sectionForHeading(value) { const heading = normalizeHeading(value); return DESCRIPTION_SECTIONS.find((section) => section.aliases.includes(heading)); }
function isTechnicalHeaderField(value) { return TECHNICAL_HEADER_FIELD_RE.test(plainText(value)); }
function isTechnicalHeaderOnly(value) {
  const lines = htmlTextLines(value).filter((line) => !sectionForHeading(line));
  return lines.length > 0 && lines.every((line) => TECHNICAL_HEADER_FIELD_RE.test(line));
}

function hasMeaningfulHtml(value) {
  const lines = htmlTextLines(value).filter((line) => !sectionForHeading(line));
  return lines.length > 0 && !isTechnicalHeaderOnly(lines.join('\n'));
}

function stripConfluenceBoilerplate(value) {
  return String(value || '')
    .replace(/<(p|div|li|td|th)\b[^>]*>[\s\S]*?<\/\1>/gi, (block) => isTechnicalHeaderField(block) ? '' : block)
    .replace(/<p\s*\/?>\s*(?:Описание задачи|Гипотеза|Решение|Описание для дизайнера)\s*<p\s*\/?>/gi, '');
}

function sanitizeStorageHtml(value) {
  return String(value || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+=(?:"[^"]*"|'[^']*')/gi, '')
    .replace(/\s(?:style|class|id|data-[\w-]+)=(?:"[^"]*"|'[^']*')/gi, '')
    .replace(/\s(?:href|src)=(?:"|')\s*javascript:[^"']*(?:"|')/gi, '')
    .replace(/<(?!\/?(?:p|br|strong|b|em|i|u|s|h[1-6]|ul|ol|li|a|img|table|thead|tbody|tr|th|td|blockquote|code|pre)\b)[^>]*>/gi, '');
}

function htmlBlocks(value) {
  return String(value || '')
    .replace(/<br\b[^>]*\/?>/giu, '\n')
    .replace(/<\/?(?:p|div|li|tr|td|th|h[1-6]|table|thead|tbody|ul|ol|blockquote|pre|figure|figcaption)\b[^>]*>/giu, '\n')
    .split(/\n+/)
    .map((block) => block.trim())
    .filter(Boolean);
}

function sectionHeadingFromBlock(value) {
  const text = plainText(value).replace(/^\d+\s*[.)\-:]\s*/, '').trim();
  const numberedText = plainText(value).trim();
  const explicitHeading = /^\s*\d+\s*[.)\-:]/u.test(numberedText) || /<(?:strong|b|h[1-6])\b/iu.test(String(value));
  const normalized = text.toLowerCase().replace(/[.:\-–—]+\s*$/, '').trim();
  const exact = DESCRIPTION_SECTIONS.find((section) => section.aliases.includes(normalized));
  if (exact) return { section: exact, remainder: '', explicit: explicitHeading };

  for (const section of DESCRIPTION_SECTIONS) {
    for (const alias of [...section.aliases].sort((a, b) => b.length - a.length)) {
      const match = numberedText.match(new RegExp(`^\\s*(?:\\d+\\s*[.)\\-:]\\s*)?${alias.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')}(?:\\s*[:\\-–—]\\s*|\\s{2,})(.*)$`, 'iu'));
      if (match) {
        const remainderText = String(match[1] || '').trim();
        if (!remainderText) return { section, remainder: '', explicit: true };
        const index = String(value).toLowerCase().indexOf(remainderText.toLowerCase());
        return { section, remainder: index >= 0 ? String(value).slice(index) : remainderText, explicit: true };
      }
    }
  }
  return null;
}

function extractDescriptionSections(value) {
  const sections = Object.fromEntries(DESCRIPTION_SECTIONS.map(({ key }) => [key, '']));
  let active = '';
  const blocks = htmlBlocks(value);
  const append = (key, fragment) => {
    const html = String(fragment || '').trim();
    if (html && !isTechnicalHeaderField(html)) sections[key] += `<p>${html}</p>`;
  };

  blocks.forEach((block) => {
    const heading = sectionHeadingFromBlock(block);
    if (heading && (heading.explicit || !active)) {
      active = heading.section.key;
      append(active, heading.remainder);
      return;
    }
    if (active && !isTechnicalHeaderField(block)) append(active, block);
  });

  const cleanedSections = Object.fromEntries(DESCRIPTION_SECTIONS.map(({ key }) => [key, stripConfluenceBoilerplate(sections[key])]))
  const cleanedHtml = stripConfluenceBoilerplate(blocks.map((block) => `<p>${block}</p>`).join(''));
  const hasSections = DESCRIPTION_SECTIONS.some(({ key }) => hasMeaningfulHtml(cleanedSections[key]));
  if (!hasSections && hasMeaningfulHtml(cleanedHtml)) cleanedSections.task = cleanedHtml;
  return { sections: cleanedSections, hasContent: DESCRIPTION_SECTIONS.some(({ key }) => hasMeaningfulHtml(cleanedSections[key])) };
}

function htmlUrls(value) {
  const source = decodeHtml(String(value || ''));
  const urls = [
    ...[...source.matchAll(/(?:href|src|data-href|data-url|data-link|ri:value|ac:href)\s*=\s*["']([^"']+)["']/giu)].map((item) => item[1]),
    ...(source.match(/https?:\/\/[^\s<>"']+/giu) || []),
  ];
  return [...new Set(urls.map((url) => String(url).replace(/[),.;]+$/, '').trim()).filter((url) => /^https?:\/\//i.test(url)))];
}

function headerFieldUrls(value, targetLabel) {
  const source = decodeHtml(String(value || ''));
  const fieldPattern = /(?:Релиз|Эпик|Макеты|AB\s*[-–—]?\s*тесты|A\s*\/\s*B\s*[-–—]?\s*тесты|Результаты)\s*:?(?=\s|<|$)/giu;
  const markers = [...source.matchAll(fieldPattern)];
  const normalizeLabel = (label) => String(label || '').toLowerCase().replace(/\s+/g, ' ').replace(/\s*:/g, '').trim();
  const target = normalizeLabel(targetLabel);
  const marker = markers.find((item) => normalizeLabel(item[0]) === target);
  if (!marker) return [];
  const start = marker.index + marker[0].length;
  const next = markers.find((item) => item.index > marker.index);
  return htmlUrls(source.slice(start, next ? next.index : source.length));
}

function technicalHeaderLabel(value) {
  const text = plainText(value).replace(/\s+/g, ' ').trim();
  const match = text.match(/^(Релиз|Эпик|Макеты|AB\s*[-–—]?\s*тесты|A\s*\/\s*B\s*[-–—]?\s*тесты|Результаты)\s*:?(?:\s|$)/iu);
  return match ? match[1].toLowerCase().replace(/\s+/g, ' ') : '';
}

function extractConfluenceHeader(value) {
  const fields = {};
  const blocks = htmlBlocks(value);
  let active = '';
  blocks.forEach((block) => {
    if (sectionHeadingFromBlock(block)) {
      active = '';
      return;
    }
    const label = technicalHeaderLabel(block);
    if (label) {
      active = label;
      fields[active] = { text: '', links: [] };
      const text = plainText(block).replace(/^(?:Релиз|Эпик|Макеты|AB\s*[-–—]?\s*тесты|A\s*\/\s*B\s*[-–—]?\s*тесты|Результаты)\s*:?/iu, '').trim();
      fields[active].text = text;
      fields[active].links.push(...htmlUrls(block));
      return;
    }
    if (active && fields[active]) {
      fields[active].text = `${fields[active].text} ${plainText(block)}`.trim();
      fields[active].links.push(...htmlUrls(block));
    }
  });
  const header = String(value).split(/<h[1-6]\b/i, 1)[0];
  const canonicalHeader = header.replace(/(?:design|дизайн)(?=\s*:)/giu, 'Макеты');
  const figmaUrl = headerFieldUrls(canonicalHeader, 'макеты').find((link) => {
    try {
      const url = new URL(link);
      return url.protocol === 'https:' && /(^|\.)figma\.com$/i.test(url.hostname);
    } catch { return false; }
  }) || '';
  return { fields, figmaUrl };
}

function normalizedDescriptionHtml(value) {
  const extracted = extractDescriptionSections(value);
  return DESCRIPTION_SECTIONS.map(({ key, heading }) => `<h2>${heading}</h2>${sanitizeStorageHtml(extracted.sections[key]) || '<p></p>'}`).join('');
}

function confluenceBody(feature, epicUrl = '', descriptionHtml = feature.descriptionHtml || '') {
  const description = normalizedDescriptionHtml(descriptionHtml);
  const figmaUrl = /^https?:\/\//i.test(String(feature.figmaUrl || '')) ? String(feature.figmaUrl) : '';
  const layouts = figmaUrl ? `<a href="${figmaUrl}">Фигма</a>` : '';
  return `<p>Релиз:</p><p>Эпик: ${epicUrl ? `<a href="${epicUrl}">${epicUrl}</a>` : ''}</p><p>Макеты: ${layouts}</p><p>AB-тесты:</p><p>Результаты:</p>${description}`;
}

function confluencePageIdFromUrl(value) {
  const match = String(value || '').match(/[?&]pageId=(\d+)/i) || String(value || '').match(/\/pages\/(\d+)/i);
  return match?.[1] || '';
}

function jiraDescription(feature, confluenceUrl = '') {
  const description = String(feature.descriptionHtml || '').trim();
  const link = confluenceUrl ? `\n\n[Описание задачи в Confluence|${confluenceUrl}]` : '';
  return `${description}${link}`.trim();
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(30000) });
  const text = await response.text();
  let body;
  try { body = text ? JSON.parse(text) : {}; } catch { body = { raw: text.slice(0, 2000) }; }
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${body.errorMessages?.join('; ') || body.message || body.raw || 'API error'}`);
  return body;
}

function requireConfig() {
  const missing = [];
  if (!CONFIG.confluenceToken && !process.env.PLANROOM_CONFLUENCE_USER) missing.push('PLANROOM_CONFLUENCE_TOKEN');
  if (!CONFIG.jiraToken && !CONFIG.jiraUser) missing.push('PLANROOM_JIRA_TOKEN или PLANROOM_JIRA_USER + PLANROOM_JIRA_PASSWORD');
  return missing;
}

async function createConfluence(feature) {
  const headers = authHeaders(CONFIG.confluenceToken, process.env.PLANROOM_CONFLUENCE_USER);
  return apiRequest(`${CONFIG.confluenceBase}/rest/api/content`, {
    method: 'POST', headers,
    body: json({ type: 'page', title: confluenceTitle(feature), space: { key: CONFIG.confluenceSpace }, ancestors: [{ id: CONFIG.confluenceParent }], body: { storage: { value: confluenceBody(feature), representation: 'storage' } } }),
  });
}

async function updateConfluence(pageId, feature, epicUrl) {
  const headers = authHeaders(CONFIG.confluenceToken, process.env.PLANROOM_CONFLUENCE_USER);
  const current = await apiRequest(`${CONFIG.confluenceBase}/rest/api/content/${pageId}?expand=version`, { headers });
  return apiRequest(`${CONFIG.confluenceBase}/rest/api/content/${pageId}`, {
    method: 'PUT', headers,
    body: json({ version: { number: Number(current.version?.number || 1) + 1 }, type: 'page', title: current.title, space: { key: CONFIG.confluenceSpace }, body: { storage: { value: confluenceBody(feature, epicUrl, feature.descriptionHtml), representation: 'storage' } } }),
  });
}

async function readConfluenceDescription(pageId) {
  const headers = authHeaders(CONFIG.confluenceToken, process.env.PLANROOM_CONFLUENCE_USER);
  const page = await apiRequest(`${CONFIG.confluenceBase}/rest/api/content/${pageId}?expand=body.storage,version`, { headers });
  const storage = page.body?.storage?.value || '';
  const extracted = extractDescriptionSections(storage);
  const header = extractConfluenceHeader(storage);
  return {
    page,
    pageId: String(page.id || pageId),
    confluenceUrl: `${CONFIG.confluenceBase}/pages/viewpage.action?pageId=${page.id || pageId}`,
    descriptionHtml: extracted.hasContent ? normalizedDescriptionHtml(storage) : '',
    figmaUrl: header.figmaUrl,
    hasContent: extracted.hasContent,
  };
}

async function readConfluenceChildren(parentId) {
  const headers = authHeaders(CONFIG.confluenceToken, process.env.PLANROOM_CONFLUENCE_USER);
  const result = await apiRequest(`${CONFIG.confluenceBase}/rest/api/content/${encodeURIComponent(parentId)}/child/page?limit=500`, { headers });
  return (result.results || []).map((page) => ({ id: String(page.id), title: page.title || '' }));
}

function orderTargets(items, store) {
  const seen = new Set();
  return (Array.isArray(items) ? items : [])
    .map((item, index) => {
      const id = String(item?.id || '');
      const record = id ? store[id] || {} : {};
      const feature = record.feature || {};
      const position = Number.isFinite(Number(item?.position)) ? Number(item.position) : index;
      return {
        id,
        position,
        confluencePageId: String(item?.confluencePageId || confluencePageIdFromUrl(item?.confluenceUrl || item?.confluence) || record.confluencePageId || confluencePageIdFromUrl(record.confluenceUrl || feature.confluence) || ''),
        epicKey: String(item?.epicKey || item?.jiraKey || record.epicKey || feature.jiraKey || ''),
      };
    })
    .filter((item) => item.id && !seen.has(item.id) && seen.add(item.id))
    .sort((left, right) => left.position - right.position);
}

function rankOperations(targets) {
  const ranked = targets.filter((item) => item.epicKey);
  return ranked.slice(1).reverse().map((item, reverseIndex) => {
    const previous = ranked[ranked.length - reverseIndex - 2];
    return { issues: [item.epicKey], rankAfter: previous.epicKey };
  });
}

async function readJiraOrder(targets) {
  const issueKeys = targets.filter((item) => item.epicKey).map((item) => item.epicKey);
  if (!issueKeys.length) return [];
  const jql = `key in (${issueKeys.join(',')}) ORDER BY Rank ASC`;
  const result = await apiRequest(`${CONFIG.jiraBase}/rest/api/2/search?jql=${encodeURIComponent(jql)}&fields=key&maxResults=${issueKeys.length}`, { headers: authHeaders(CONFIG.jiraToken, CONFIG.jiraUser) });
  return (result.issues || []).map((issue) => issue.key).filter(Boolean);
}

async function syncJiraOrder(targets, { dryRun = false } = {}) {
  const desiredOrder = targets.filter((item) => item.epicKey).map((item) => item.epicKey);
  const currentOrder = dryRun ? null : await readJiraOrder(targets);
  const operations = currentOrder && currentOrder.length === desiredOrder.length && currentOrder.every((key, index) => key === desiredOrder[index]) ? [] : rankOperations(targets);
  if (!dryRun) {
    const headers = authHeaders(CONFIG.jiraToken, CONFIG.jiraUser);
    for (const operation of operations) {
      await apiRequest(`${CONFIG.jiraBase}/rest/api/2/issue/rank`, { method: 'POST', headers, body: json(operation) });
    }
  }
  return { issueKeys: desiredOrder, currentOrder, operations, applied: !dryRun };
}

function confluenceOperations(targets, currentPages) {
  const desired = currentPages === null
    ? targets.map((item) => item.confluencePageId).filter(Boolean)
    : (() => {
      const currentIds = new Set(currentPages.map((page) => page.id));
      return targets.map((item) => item.confluencePageId).filter((pageId) => pageId && currentIds.has(pageId));
    })();
  if (currentPages === null) return desired.slice(1).reverse().map((pageId, reverseIndex) => ({ pageId, position: 'after', targetId: desired[desired.length - reverseIndex - 2] }));
  const currentSelected = currentPages.map((page) => page.id).filter((pageId) => desired.includes(pageId));
  const alreadyOrdered = desired.length === currentSelected.length && desired.every((pageId, index) => pageId === currentSelected[index]);
  if (alreadyOrdered) return [];
  return desired.slice(1).reverse().map((pageId, reverseIndex) => ({
    pageId,
    position: 'after',
    targetId: desired[desired.length - reverseIndex - 2],
  }));
}

async function syncConfluenceOrder(targets, { dryRun = false } = {}) {
  if (dryRun) {
    return {
      pageIds: targets.filter((item) => item.confluencePageId).map((item) => item.confluencePageId),
      operations: confluenceOperations(targets, null),
      applied: false,
      currentOrderChecked: false,
    };
  }
  const currentPages = await readConfluenceChildren(CONFIG.confluenceParent);
  const operations = confluenceOperations(targets, currentPages);
  const headers = authHeaders(CONFIG.confluenceToken, process.env.PLANROOM_CONFLUENCE_USER);
  for (const operation of operations) {
    await apiRequest(`${CONFIG.confluenceBase}/rest/api/content/${encodeURIComponent(operation.pageId)}/move/${operation.position}/${encodeURIComponent(operation.targetId)}`, { method: 'PUT', headers });
  }
  return {
    pageIds: targets.filter((item) => item.confluencePageId).map((item) => item.confluencePageId),
    currentOrder: currentPages.map((page) => page.id),
    operations,
    applied: true,
    currentOrderChecked: true,
  };
}

async function syncOrder(items, { dryRun = false } = {}) {
  const store = await readStore();
  const targets = orderTargets(items, store);
  const missing = requireConfig();
  const plan = {
    order: targets.map((item) => item.id),
    targets,
    skipped: targets.filter((item) => !item.epicKey && !item.confluencePageId).map((item) => ({ id: item.id, reason: 'Задача ещё не связана с Jira/Confluence' })),
    missing,
  };
  if (dryRun) {
    return { ...plan, jira: await syncJiraOrder(targets, { dryRun: true }), confluence: await syncConfluenceOrder(targets, { dryRun: true }), applied: false };
  }
  if (missing.length) throw new Error(`Не настроены доступы интеграции: ${missing.join(', ')}`);
  const jira = await syncJiraOrder(targets);
  const confluence = await syncConfluenceOrder(targets);
  const syncedAt = new Date().toISOString();
  targets.forEach((item) => {
    const record = store[item.id];
    if (record) {
      record.orderPosition = item.position;
      record.orderSyncedAt = syncedAt;
      store[item.id] = record;
    }
  });
  await writeStore(store);
  return { ...plan, jira, confluence, applied: true, syncedAt };
}

async function jiraCreate(fields) {
  return apiRequest(`${CONFIG.jiraBase}/rest/api/2/issue`, { method: 'POST', headers: authHeaders(CONFIG.jiraToken, CONFIG.jiraUser), body: json({ fields }) });
}

async function jiraFields() {
  const fields = await apiRequest(`${CONFIG.jiraBase}/rest/api/2/field`, { headers: authHeaders(CONFIG.jiraToken, CONFIG.jiraUser) });
  return fields.reduce((map, field) => { map[field.name] = field.id; return map; }, {});
}

const JIRA_ROLES = { front: 'front', frontend: 'front', back: 'back', backend: 'back', qa: 'qa' };

function jiraIssueRole(fields) {
  const researchRole = researchRoleFromSummary(fields.summary);
  if (researchRole) return researchRole;
  const prefix = String(fields.summary || '').match(/^\s*\[\s*(frontend|front|backend|back|qa)\b/i);
  if (prefix) return JIRA_ROLES[prefix[1].toLowerCase()];
  const labels = new Set((fields.labels || []).map((label) => JIRA_ROLES[String(label).toLowerCase()]).filter(Boolean));
  return labels.size === 1 ? [...labels][0] : '';
}

const JIRA_FACT_DATE = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit',
});
const JIRA_REVIEW_STATUS = /^(?:review|(?:in )?code review(?: in progress)?|код ревью|на ревью|ревью)$/iu;
const JIRA_RELEASE_STATUS = /^(?:ready (?:for|to) (?:deploy|release)|готов(?:о|а)? к релизу)$/iu;

const JIRA_RESEARCH_DONE = /^(?:done|closed|resolved|готово|выполнено|закрыто)$/iu;
const JIRA_WORK_STARTED = /^(?:in progress|в работе)$/iu;

function firstJiraStatusAt(issue, target) {
  const { changelog } = issue;
  if (!Array.isArray(changelog?.histories) || changelog.startAt !== 0 ||
      changelog.histories.length !== changelog.total) {
    throw new Error(`Неполная история переходов Jira для ${issue.key}`);
  }
  let first = Infinity;
  for (const entry of changelog.histories) {
    const reachedTarget = entry.items.some((item) => {
      if (item.field !== 'status') return false;
      const status = String(item.toString || '').trim().replace(/[\s\p{Pd}]+/gu, ' ');
      return target.test(status);
    });
    if (reachedTarget) {
      const timestamp = Date.parse(entry.created);
      if (!Number.isFinite(timestamp)) throw new Error(`Не удалось прочитать дату перехода Jira для ${issue.key}`);
      first = Math.min(first, timestamp);
    }
  }
  return first;
}

function jiraSprintWindows(sprintValue) {
  return (Array.isArray(sprintValue) ? sprintValue : [sprintValue]).map((sprint) => {
    const timestamp = (key) => Date.parse(typeof sprint === 'string'
      ? sprint.match(new RegExp(`(?:[\\[,]|^)\\s*${key}=([^,\\]]+)`))?.[1]
      : sprint?.[key]);
    return {
      start: timestamp('startDate'),
      end: timestamp('completeDate') || timestamp('endDate') || Infinity,
    };
  }).filter(({ start }) => Number.isFinite(start));
}

function jiraResearchSprintDate(sprintValue, workStarted, milestone) {
  const sprints = jiraSprintWindows(sprintValue);
  const findAssigned = (timestamp) => sprints.find(({ start, end }) => start <= timestamp && timestamp <= end);
  const assigned = (workStarted <= milestone && findAssigned(workStarted)) || findAssigned(milestone);
  return JIRA_FACT_DATE.format(assigned?.start ?? milestone);
}

function plannerSprintAt(date) {
  return Object.entries(PLANNER_SPRINT_RANGES).find(([, [start, end]]) => start <= date && date <= end)?.[0];
}

function latestAssignedPlannerSprint(sprintValue) {
  const latest = jiraSprintWindows(sprintValue).sort((a, b) => b.start - a.start)[0];
  if (!latest) return null;
  const start = JIRA_FACT_DATE.format(latest.start);
  const end = Number.isFinite(latest.end) ? JIRA_FACT_DATE.format(latest.end) : start;
  return plannerSprintAt(start) ||
    Object.entries(PLANNER_SPRINT_RANGES).find(([, [first, last]]) => start <= last && first <= end)?.[0];
}

function addJiraFact(fact, completed, issue, role, estimate, sprintField) {
  if (estimate === 0) return;
  const research = Boolean(researchRoleFromSummary(issue.fields.summary));
  const target = role === 'qa' ? JIRA_RELEASE_STATUS : JIRA_REVIEW_STATUS;
  let milestone = firstJiraStatusAt(issue, target);
  if (research) {
    milestone = Math.min(milestone, firstJiraStatusAt(issue, JIRA_RESEARCH_DONE));
    if (issue.fields.status?.statusCategory?.key === 'done') {
      milestone = Math.min(milestone, Date.parse(issue.fields.resolutiondate) || Infinity);
    }
  }
  if (!Number.isFinite(milestone)) return;
  completed[role] += estimate;
  const date = research
    ? jiraResearchSprintDate(issue.fields[sprintField], firstJiraStatusAt(issue, JIRA_WORK_STARTED), milestone)
    : JIRA_FACT_DATE.format(milestone);
  const sprintId = plannerSprintAt(date);
  if (!sprintId) return;
  const roles = (fact[sprintId] ??= {});
  const bucket = (roles[role] ??= { storyPoints: 0, researchPoints: 0 });
  bucket.storyPoints += estimate;
  if (research) bucket.researchPoints += estimate;
  return sprintId;
}

async function jiraEpicTotals(epicKey, storyPointsField, sprintField, includeTaken) {
  const points = { front: 0, back: 0, qa: 0 };
  const counts = { front: 0, back: 0, qa: 0 };
  const jiraFact = {};
  const jiraTaken = {};
  const completed = { front: 0, back: 0, qa: 0 };
  const seen = new Set();
  let foundEpic = false;
  let startAt = 0;
  let total;
  do {
    const query = new URLSearchParams({
      jql: `(key = ${epicKey} OR "Epic Link" = ${epicKey} OR parent = ${epicKey}) ORDER BY key`,
      fields: ['summary', 'status', 'labels', 'resolution', 'resolutiondate', storyPointsField, sprintField].filter(Boolean).join(','),
      maxResults: '100',
      startAt: String(startAt),
      expand: 'changelog',
    });
    const page = await apiRequest(`${CONFIG.jiraBase}/rest/api/2/search?${query}`, {
      headers: authHeaders(CONFIG.jiraToken, CONFIG.jiraUser),
    });
    if (!Array.isArray(page.issues) || !Number.isInteger(page.total) || page.startAt !== startAt ||
        (total !== undefined && page.total !== total) || (!page.issues.length && startAt < page.total)) {
      throw new Error('Jira returned an incomplete page');
    }
    total = page.total;
    for (const issue of page.issues) {
      const { key, fields } = issue;
      if (seen.has(key)) throw new Error('Jira results changed while reading');
      seen.add(key);
      if (key === epicKey) { foundEpic = true; continue; }
      const role = jiraIssueRole(fields);
      const cancelled = [fields.status?.name, fields.resolution?.name].some((name) =>
        /^(?:won['’]?t (?:do|fix)|cancelled|canceled|отменено|отменена)$/iu.test(String(name || '').trim()));
      const estimate = fields[storyPointsField];
      if (role && !cancelled && typeof estimate === 'number' && Number.isFinite(estimate) && estimate >= 0) {
        points[role] += estimate;
        counts[role] += 1;
        const factSprint = addJiraFact(jiraFact, completed, issue, role, estimate, sprintField);
        if (includeTaken && estimate > 0) {
          const takenSprint = factSprint || latestAssignedPlannerSprint(fields[sprintField]);
          if (takenSprint) {
            const taken = (jiraTaken[takenSprint] ??= {});
            taken[role] = (taken[role] || 0) + estimate;
          }
        }
      }
    }
    startAt += page.issues.length;
  } while (startAt < total);
  if (!foundEpic) throw new Error('Эпик недоступен в Jira');
  return {
    epic_key: epicKey,
    ...points,
    front_count: counts.front,
    back_count: counts.back,
    qa_count: counts.qa,
    jira_fact: jiraFact,
    jira_completed: completed,
    ...(includeTaken ? { jira_taken: jiraTaken } : {}),
  };
}

async function refreshJiraTotals(epicKeys, includeTaken) {
  if (!CONFIG.jiraToken && !CONFIG.jiraUser) throw new Error('Не настроен доступ к Jira');
  const fields = await jiraFields();
  const storyPointsField = fields['Story Points'];
  if (!storyPointsField) throw new Error('Поле Story Points недоступно в Jira');
  const totals = [];
  const errors = [];
  for (let index = 0; index < epicKeys.length; index += 4) {
    await Promise.all(epicKeys.slice(index, index + 4).map(async (epicKey) => {
      try { totals.push(await jiraEpicTotals(epicKey, storyPointsField, fields.Sprint, includeTaken)); }
      catch (error) { errors.push({ epicKey, error: error.message }); }
    }));
  }
  return { totals, errors };
}

async function createJiraObjects(feature, confluenceUrl = feature.confluence || '') {
  const fields = await jiraFields();
  const epicFields = { project: { key: CONFIG.jiraProject }, summary: feature.title, issuetype: { name: 'Epic' } };
  if (fields['Epic Name']) epicFields[fields['Epic Name']] = feature.title;
  if (feature.descriptionHtml || confluenceUrl) epicFields.description = jiraDescription(feature, confluenceUrl);
  const epic = await jiraCreate(epicFields);
  const epicKey = epic.key;
  // Jira automation creates the standard Research, Design and Analytics tasks
  // when the Epic is created. The bridge must not create those tasks again.
  return { epicKey, epicUrl: `${CONFIG.jiraBase}/browse/${epicKey}`, tasks: [] };
}

async function ensureJiraConfluenceLink(epicKey, feature, confluenceUrl) {
  if (!epicKey || !confluenceUrl) return false;
  const headers = authHeaders(CONFIG.jiraToken, CONFIG.jiraUser);
  const current = await apiRequest(`${CONFIG.jiraBase}/rest/api/2/issue/${encodeURIComponent(epicKey)}?fields=description`, { headers });
  const existing = String(current.fields?.description || '');
  if (existing.includes('Описание задачи в Confluence') || existing.includes(confluenceUrl)) return true;
  const description = `${existing}\n\n[Описание задачи в Confluence|${confluenceUrl}]`.trim();
  await apiRequest(`${CONFIG.jiraBase}/rest/api/2/issue/${encodeURIComponent(epicKey)}`, {
    method: 'PUT', headers, body: json({ fields: { description } }),
  });
  return true;
}

async function jiraSearchEpicChildren(epicKey) {
  if (!epicKey) return [];
  const jql = `("Epic Link" = ${epicKey} OR parent = ${epicKey})`;
  const result = await apiRequest(`${CONFIG.jiraBase}/rest/api/2/search?jql=${encodeURIComponent(jql)}&fields=key&maxResults=1000`, { headers: authHeaders(CONFIG.jiraToken, CONFIG.jiraUser) });
  return (result.issues || []).map((issue) => issue.key).filter(Boolean);
}

function researchRoleFromSummary(summary) {
  const match = String(summary || '').match(/^\s*[\[(]?\s*(front(?:end)?|back(?:end)?|qa|quality\s+assurance)[\])\s_\p{Pd}]*(?:research|reserch|ресерч|исследован(?:ие|ия|ий)?)(?![\p{L}\p{N}])/iu);
  if (!match) return '';
  const role = match[1].toLowerCase();
  return role.startsWith('quality') ? 'qa' : JIRA_ROLES[role];
}

function numericStoryPoints(value) {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return Number(value) || 0;
  if (typeof value === 'object') return Number(value.value ?? value.storyPoints ?? value.points ?? 0) || 0;
  const match = String(value).match(/-?\d+(?:[.,]\d+)?/);
  return match ? Number(match[0].replace(',', '.')) : 0;
}

function sprintDate(value, key) {
  const source = typeof value === 'object' ? value : {};
  const raw = String(source[key] || value || '');
  const match = raw.match(/\d{4}-\d{2}-\d{2}/);
  return match?.[0] || '';
}

function sprintIdFromJiraValue(value) {
  const values = Array.isArray(value) ? value : [value];
  for (const item of values) {
    const source = typeof item === 'object' ? item : {};
    const explicitId = String(source.plannerSprintId || source.plannerSprint || '').trim();
    if (PLANNER_SPRINT_RANGES[explicitId]) return explicitId;
    const start = sprintDate(item, 'startDate');
    const end = sprintDate(item, 'endDate');
    if (start || end) {
      const found = Object.entries(PLANNER_SPRINT_RANGES).find(([, [rangeStart, rangeEnd]]) => (!start || start <= rangeEnd) && (!end || end >= rangeStart));
      if (found) return found[0];
    }
    const text = String(source.name || item || '').toLowerCase();
    const idMatch = text.match(/(?:^|\s|[-_])s(?:print)?[-_ ]?(\d{1,2})(?:\s|$)/i);
    if (idMatch) {
      const candidate = `s${Number(idMatch[1])}`;
      if (PLANNER_SPRINT_RANGES[candidate]) return candidate;
    }
  }
  return '';
}

async function jiraSearchEpicResearchTasks(epicKey) {
  if (!epicKey) return [];
  const fields = await jiraFields();
  const storyPointsField = Object.entries(fields).find(([name]) => /story\s*points?|story\s*point\s*estimate/i.test(name))?.[1];
  const sprintField = Object.entries(fields).find(([name]) => /^sprint$/i.test(name))?.[1];
  const requestedFields = ['summary', 'issuetype', 'parent', storyPointsField, sprintField].filter(Boolean).join(',');
  const jql = `("Epic Link" = ${epicKey} OR parent = ${epicKey})`;
  const result = await apiRequest(`${CONFIG.jiraBase}/rest/api/2/search?jql=${encodeURIComponent(jql)}&fields=${encodeURIComponent(requestedFields)}&maxResults=1000`, { headers: authHeaders(CONFIG.jiraToken, CONFIG.jiraUser) });
  return (result.issues || []).flatMap((issue) => {
    const summary = String(issue.fields?.summary || '');
    const researchRole = researchRoleFromSummary(summary);
    if (!researchRole) return [];
    const storyPoints = numericStoryPoints(storyPointsField ? issue.fields?.[storyPointsField] : 0);
    const sprintId = sprintIdFromJiraValue(sprintField ? issue.fields?.[sprintField] : '');
    const plan = sprintId ? { [sprintId]: { back: 0, front: 0, qa: 0, [researchRole]: storyPoints } } : {};
    return [{ id: `jira-${issue.key}`, jiraKey: issue.key, title: summary, researchRole, parentEpicKey: epicKey, jiraPoints: { back: 0, front: 0, qa: 0, [researchRole]: storyPoints }, estimates: { primary: { back: 0, front: 0, qa: 0 }, groomed: { back: 0, front: 0, qa: 0 } }, plan }];
  });
}

async function jiraDeleteIssue(issueKey) {
  if (!issueKey) return { key: issueKey, deleted: false };
  try {
    await apiRequest(`${CONFIG.jiraBase}/rest/api/2/issue/${encodeURIComponent(issueKey)}?deleteSubtasks=true`, { method: 'DELETE', headers: authHeaders(CONFIG.jiraToken, CONFIG.jiraUser) });
    return { key: issueKey, deleted: true };
  } catch (error) {
    if (/^404\b/.test(String(error.message || ''))) return { key: issueKey, deleted: false, alreadyMissing: true };
    throw error;
  }
}

async function confluenceDeletePage(pageId) {
  if (!pageId) return { pageId, deleted: false };
  try {
    await apiRequest(`${CONFIG.confluenceBase}/rest/api/content/${encodeURIComponent(pageId)}`, { method: 'DELETE', headers: authHeaders(CONFIG.confluenceToken, process.env.PLANROOM_CONFLUENCE_USER) });
    return { pageId, deleted: true };
  } catch (error) {
    if (/^404\b/.test(String(error.message || ''))) return { pageId, deleted: false, alreadyMissing: true };
    throw error;
  }
}

async function deleteTask(feature = {}) {
  const store = await readStore();
  const id = String(feature.id || '');
  const record = id ? (store[id] || {}) : {};
  const source = { ...(record.feature || {}), ...feature };
  const confluencePageId = String(record.confluencePageId || confluencePageIdFromUrl(record.confluenceUrl || source.confluence || feature.sync?.confluenceUrl) || '');
  const epicKey = String(record.epicKey || source.jiraKey || feature.sync?.epicKey || '');
  const missing = requireConfig();
  if (missing.length) throw new Error(`Не настроены доступы интеграции: ${missing.join(', ')}`);

  const jiraChildren = epicKey ? await jiraSearchEpicChildren(epicKey) : [];
  const jiraTasks = [...new Set([...(record.tasks || []), ...jiraChildren].map(String).filter(Boolean))];
  const deletedTasks = [];
  for (const taskKey of jiraTasks) deletedTasks.push(await jiraDeleteIssue(taskKey));
  const deletedEpic = epicKey ? await jiraDeleteIssue(epicKey) : { key: '', deleted: false };
  const deletedConfluence = confluencePageId ? await confluenceDeletePage(confluencePageId) : { pageId: '', deleted: false };
  if (id) { delete store[id]; await writeStore(store); }
  return { id, epicKey, confluencePageId, jiraTasks: deletedTasks, epic: deletedEpic, confluence: deletedConfluence };
}

async function syncFeature(feature) {
  const store = await readStore();
  const existing = store[feature.id] || { id: feature.id, status: 'pending', attempts: 0 };
  if (existing.status === 'synced' && existing.epicKey && existing.confluenceUrl) {
    if (existing.epicKey && existing.confluenceUrl && !existing.jiraConfluenceLinkAdded) {
      try {
        await ensureJiraConfluenceLink(existing.epicKey, existing.feature || feature, existing.confluenceUrl);
        existing.jiraConfluenceLinkAdded = true;
        store[feature.id] = existing;
        await writeStore(store);
      } catch (error) {
        existing.jiraConfluenceLinkError = error.message;
        store[feature.id] = existing;
        await writeStore(store);
      }
    }
    return existing;
  }
  const missing = requireConfig();
  if (missing.length) {
    const errorRecord = { ...existing, id: feature.id, feature, status: 'error', attempts: Number(existing.attempts || 0) + 1, error: `Не настроены доступы интеграции: ${missing.join(', ')}`, updatedAt: new Date().toISOString() };
    store[feature.id] = errorRecord;
    await writeStore(store);
    throw new Error(errorRecord.error);
  }
  const record = { ...existing, id: feature.id, feature, status: 'syncing', attempts: Number(existing.attempts || 0) + 1, updatedAt: new Date().toISOString() };
  store[feature.id] = record; await writeStore(store);
  try {
    const suppliedPageId = record.confluencePageId || confluencePageIdFromUrl(feature.confluence);
    const currentPage = suppliedPageId ? await readConfluenceDescription(suppliedPageId) : null;
    let effectiveFeature = { ...feature };
    if (currentPage) effectiveFeature = { ...effectiveFeature, figmaUrl: currentPage.figmaUrl || '' };
    if (currentPage?.hasContent) effectiveFeature = { ...effectiveFeature, descriptionHtml: currentPage.descriptionHtml };
    const page = currentPage?.page ? { id: currentPage.pageId } : await createConfluence(effectiveFeature);
    record.confluencePageId = page.id;
    record.confluenceUrl = `${CONFIG.confluenceBase}/pages/viewpage.action?pageId=${page.id}`;
    const jira = record.epicKey ? { epicKey: record.epicKey, epicUrl: record.epicUrl, tasks: record.tasks || [] } : await createJiraObjects(effectiveFeature, record.confluenceUrl);
    record.epicKey = jira.epicKey; record.epicUrl = jira.epicUrl; record.tasks = jira.tasks;
    if (!currentPage?.hasContent) await updateConfluence(page.id, effectiveFeature, jira.epicUrl);
    await ensureJiraConfluenceLink(record.epicKey, effectiveFeature, record.confluenceUrl);
    record.jiraConfluenceLinkAdded = true;
    try { record.researchTasks = await jiraSearchEpicResearchTasks(record.epicKey); } catch (error) { record.researchTasks = record.researchTasks || []; record.researchTasksError = error.message; }
    record.feature = { ...effectiveFeature, confluence: record.confluenceUrl, jiraKey: record.epicKey, figmaUrl: effectiveFeature.figmaUrl || '' };
    record.descriptionHtml = effectiveFeature.descriptionHtml || '';
    record.status = 'synced'; record.error = ''; record.updatedAt = new Date().toISOString();
    store[feature.id] = record; await writeStore(store);
    return record;
  } catch (error) {
    record.status = 'error'; record.error = error.message; record.updatedAt = new Date().toISOString();
    store[feature.id] = record; await writeStore(store); throw error;
  }
}

async function refreshConfluenceRecords(features = [], { dryRun = false } = {}) {
  const store = await readStore();
  const targets = features.length
    ? features.map((feature) => ({ feature, record: store[feature.id] || { id: feature.id, status: 'observed' } }))
    : Object.values(store).map((record) => ({ feature: record.feature || {}, record }));
  const updates = [];
  const errors = [];
  for (const target of targets) {
    const { feature } = target;
    const record = target.record;
    const pageId = record.confluencePageId || confluencePageIdFromUrl(feature.confluence || record.confluenceUrl);
    if (!pageId) continue;
    try {
      const currentPage = await readConfluenceDescription(pageId);
      const effectiveFeature = { ...(record.feature || {}), ...feature };
      record.id = record.id || feature.id;
      record.confluencePageId = currentPage.pageId;
      record.confluenceUrl = currentPage.confluenceUrl;
      record.figmaUrl = currentPage.figmaUrl || effectiveFeature.figmaUrl || '';
      if (currentPage.hasContent) {
        record.descriptionHtml = currentPage.descriptionHtml;
        record.feature = { ...effectiveFeature, descriptionHtml: currentPage.descriptionHtml, figmaUrl: record.figmaUrl, confluence: currentPage.confluenceUrl };
      } else if (effectiveFeature.descriptionHtml && !dryRun) {
        const descriptionHtml = normalizedDescriptionHtml(effectiveFeature.descriptionHtml);
        await updateConfluence(currentPage.pageId, { ...effectiveFeature, descriptionHtml }, record.epicUrl || '');
        record.descriptionHtml = descriptionHtml;
        record.figmaUrl = effectiveFeature.figmaUrl || '';
        record.feature = { ...effectiveFeature, descriptionHtml, figmaUrl: record.figmaUrl, confluence: currentPage.confluenceUrl };
      }
      if (record.epicKey && record.confluenceUrl && !record.jiraConfluenceLinkAdded && !dryRun) {
        try {
          await ensureJiraConfluenceLink(record.epicKey, record.feature || effectiveFeature, record.confluenceUrl);
          record.jiraConfluenceLinkAdded = true;
          record.jiraConfluenceLinkError = '';
        } catch (error) {
          record.jiraConfluenceLinkError = error.message;
        }
      }
      if (record.epicKey && !dryRun) {
        try { record.researchTasks = await jiraSearchEpicResearchTasks(record.epicKey); record.researchTasksError = ''; } catch (error) { record.researchTasks = record.researchTasks || []; record.researchTasksError = error.message; }
      }
      record.confluenceCheckedAt = new Date().toISOString();
      if (!dryRun) store[record.id] = record;
      updates.push({ id: record.id, descriptionHtml: record.descriptionHtml || '', figmaUrl: record.figmaUrl || '', confluenceUrl: record.confluenceUrl, epicKey: record.epicKey || '', researchTasks: record.researchTasks || [] });
    } catch (error) {
      errors.push({ id: record.id || feature.id, error: error.message });
    }
  }
  if (!dryRun) await writeStore(store);
  return { updates, errors, refreshedAt: new Date().toISOString() };
}

function contentType(path) {
  return ({ '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png' })[extname(path)] || 'application/octet-stream';
}

const server = createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' }); return res.end(); }
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname === '/api/health' && req.method === 'GET') return send(res, 200, { ok: true, configured: requireConfig().length === 0, missing: requireConfig() });
    if (url.pathname === '/api/refresh-jira-points' && req.method === 'POST') {
      const origin = req.headers.origin;
      if (origin && !['https://bozabce.github.io', `http://127.0.0.1:${PORT}`, `http://localhost:${PORT}`].includes(origin)) {
        return send(res, 403, { ok: false, error: 'Недопустимый источник запроса' });
      }
      const body = await readBody(req);
      const epicKeys = Array.isArray(body.epicKeys) ? [...new Set(body.epicKeys)] : [];
      if (epicKeys.length > 60 || epicKeys.some((key) =>
        typeof key !== 'string' || !/^[A-Z][A-Z0-9_]*-\d+$/.test(key) || !key.startsWith(`${CONFIG.jiraProject}-`))) {
        return send(res, 400, { ok: false, error: 'Некорректные ключи эпиков Jira' });
      }
      try { return send(res, 200, { ok: true, ...await refreshJiraTotals(epicKeys, body.includeTaken === true) }); }
      catch (error) { return send(res, 502, { ok: false, error: error.message }); }
    }
    if (url.pathname === '/api/refresh-confluence' && req.method === 'POST') {
      const body = await readBody(req);
      const features = Array.isArray(body.features) ? body.features.filter((feature) => feature?.id) : [];
      try { return send(res, 200, { ok: true, ...await refreshConfluenceRecords(features, { dryRun: Boolean(body.dryRun) }) }); } catch (error) { return send(res, 502, { ok: false, error: error.message }); }
    }
    if (url.pathname === '/api/sync-order' && req.method === 'POST') {
      const body = await readBody(req);
      if (!Array.isArray(body.items)) return send(res, 400, { ok: false, error: 'Нужен массив items с текущим порядком задач' });
      try { return send(res, 200, { ok: true, ...await syncOrder(body.items, { dryRun: Boolean(body.dryRun) }) }); } catch (error) { return send(res, 502, { ok: false, error: error.message }); }
    }
    if (url.pathname === '/api/sync' && req.method === 'POST') {
      const feature = await readBody(req);
      if (!feature.id || !feature.title) return send(res, 400, { ok: false, error: 'Нужны id и title задачи' });
      try { return send(res, 200, { ok: true, sync: await syncFeature(feature) }); } catch (error) { return send(res, 502, { ok: false, error: error.message, sync: (await readStore())[feature.id] }); }
    }
    if (url.pathname === '/api/delete-task' && req.method === 'POST') {
      const feature = await readBody(req);
      if (!feature.id) return send(res, 400, { ok: false, error: 'Нужен id задачи' });
      try { return send(res, 200, { ok: true, deletion: await deleteTask(feature) }); } catch (error) { return send(res, 502, { ok: false, error: error.message }); }
    }
    const match = url.pathname.match(/^\/api\/sync\/([^/]+)$/);
    if (match && req.method === 'GET') return send(res, 200, { ok: true, sync: (await readStore())[decodeURIComponent(match[1])] || null });
    if (match && req.method === 'POST') {
      const feature = await readBody(req); feature.id = decodeURIComponent(match[1]);
      try { return send(res, 200, { ok: true, sync: await syncFeature(feature) }); } catch (error) { return send(res, 502, { ok: false, error: error.message, sync: (await readStore())[feature.id] }); }
    }
    const requested = normalize(url.pathname === '/' ? '/index.html' : url.pathname).replace(/^\/+/, '');
    const file = join(ROOT, requested);
    if (!file.startsWith(ROOT) || !(await access(file).then(() => true).catch(() => false))) return send(res, 404, { ok: false, error: 'Not found' });
    res.writeHead(200, { 'Content-Type': contentType(file), 'Cache-Control': 'no-store' }); createReadStream(file).pipe(res);
  } catch (error) { send(res, 500, { ok: false, error: error.message }); }
});
server.listen(PORT, '127.0.0.1', () => console.log(`planroom server listening on http://127.0.0.1:${PORT}`));
