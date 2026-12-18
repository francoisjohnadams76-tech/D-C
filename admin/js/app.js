/* DC Security Systems — dashboard administratif (DEMO lokal, san backend) */
(function () {
  'use strict';

  var VERSION = '1.1.0-demo';
  var LANGS = ['ht', 'fr', 'en'];
  var LOCALES = { ht: 'fr-FR', fr: 'fr-FR', en: 'en-US' };
  var ROLES = ['owner', 'central', 'department', 'station', 'field'];
  var NAMES = {
    dashboard: 'Dashboard', owner: 'DC Owner', central: 'DC Central', department: 'DC Department', station: 'DC Station',
    field: 'DC Field', cases: 'Case Center', agents: 'Agent Center', access: 'Access Control', audit: 'Audit & Reports',
    network: 'DC Network', assistant: 'DC Assistant', health: 'System Health'
  };
  var ICONS = {
    dashboard: '▦', owner: '◈', central: '⌂', department: '▤', station: '⌖', field: '◇', cases: '▣',
    agents: '◎', access: '♙', audit: '≡', network: '⌘', assistant: '✧', health: '⚙'
  };
  var WS_PAGES = ['dashboard', 'owner', 'central', 'department', 'station', 'field'];
  var OPS_PAGES = ['cases', 'agents', 'access', 'audit', 'network', 'assistant', 'health'];
  var ALL_PAGES = WS_PAGES.concat(OPS_PAGES);
  // Modèl demo sèlman: nan pwodiksyon, sèvè a dwe verifye chak pèmisyon.
  var ROLE_PAGES = {
    owner: ['dashboard', 'owner', 'access', 'audit', 'network', 'assistant', 'health'],
    central: ['dashboard', 'central', 'department', 'station', 'cases', 'agents', 'audit', 'network', 'assistant', 'health'],
    department: ['dashboard', 'department', 'cases', 'agents', 'network', 'assistant'],
    station: ['dashboard', 'station', 'cases', 'agents', 'network', 'assistant'],
    field: ['dashboard', 'field', 'cases', 'network', 'assistant']
  };
  var CASE_TYPES = ['info', 'report', 'assist'];
  var CASE_STATUS = ['pending', 'review', 'closed'];
  var CAN_CREATE_CASE = ['central', 'department', 'station', 'field'];
  var CAN_ADVANCE_CASE = ['central', 'department', 'station'];
  var CAN_TOGGLE_AGENT = ['central', 'department', 'station'];

  var K = { lang: 'dc_lang', cases: 'dc_cases_v1', agents: 'dc_agents_v1', audit: 'dc_audit_v1', reports: 'dc_reports_v1', msgs: 'dc_msgs_v1', session: 'dc_session' };

  // ---------- Èd jeneral ----------
  function $(sel) { return document.querySelector(sel); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function load(store, key, def) {
    try { var v = store.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; }
  }
  function save(store, key, val) {
    try { store.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function ls(key, def) { return load(window.localStorage, key, def); }
  function lsSave(key, val) { return save(window.localStorage, key, val); }

  var S = {
    lang: LANGS.indexOf(ls(K.lang, 'ht')) >= 0 ? ls(K.lang, 'ht') : 'ht',
    session: load(window.sessionStorage, K.session, null),
    page: 'dashboard',
    chat: []
  };
  if (S.session && ROLES.indexOf(S.session.role) < 0) S.session = null;

  function t(key) {
    var d = window.DC_I18N;
    return (d[S.lang] && d[S.lang][key]) || (d.ht && d.ht[key]) || key;
  }
  function fmtDate(ts) {
    try { return new Date(ts).toLocaleString(LOCALES[S.lang], { dateStyle: 'short', timeStyle: 'short' }); }
    catch (e) { return new Date(ts).toISOString(); }
  }
  function actorLabel() { return S.session.name + ' (' + t('role_' + S.session.role) + ')'; }
  function actorKey() { return S.session.name + '|' + S.session.role; }
  function allowedPages() { return ROLE_PAGES[S.session.role] || []; }
  function can(page) { return allowedPages().indexOf(page) >= 0; }

  // ---------- Done demo ----------
  function seedCases() {
    var now = Date.now();
    return [
      { id: 1, ref: 'DC-DEMO-001', type: 'info', status: 'pending', created: now, by: 'seed' },
      { id: 2, ref: 'DC-DEMO-002', type: 'report', status: 'review', created: now, by: 'seed' },
      { id: 3, ref: 'DC-DEMO-003', type: 'assist', status: 'closed', created: now, by: 'seed' }
    ];
  }
  function getCases() { var c = ls(K.cases, null); if (!c) { c = seedCases(); lsSave(K.cases, c); } return c; }
  function getAgents() {
    var a = ls(K.agents, null);
    if (!a) { a = [{ id: 1, name: 'Ajan Demo A', busy: false, tasks: 0 }, { id: 2, name: 'Ajan Demo B', busy: true, tasks: 1 }]; lsSave(K.agents, a); }
    return a;
  }
  function visibleCases() {
    var all = getCases();
    if (S.session.role === 'field') return all.filter(function (c) { return c.by === actorKey(); });
    return all;
  }

  // ---------- Odit ----------
  function audit(event, result, detail) {
    var log = ls(K.audit, []);
    log.push({ ts: Date.now(), event: event, actor: S.session ? actorLabel() : '—', result: result || 'ok', detail: detail || '' });
    if (log.length > 500) log = log.slice(log.length - 500);
    lsSave(K.audit, log);
  }
  function auditView() {
    var log = ls(K.audit, []);
    var role = S.session.role;
    if (role !== 'owner' && role !== 'central') {
      var me = actorLabel();
      log = log.filter(function (e) { return e.actor === me; });
    }
    return log.slice().reverse();
  }
  function resPill(r) {
    return r === 'ok' ? '<span class="pill green">' + t('res_ok') + '</span>' : '<span class="pill red">' + t('res_denied') + '</span>';
  }
  function auditRows(list, withDetail) {
    if (!list.length) return '<tr><td colspan="4" class="muted">' + t('no_activity') + '</td></tr>';
    return list.map(function (e) {
      return '<tr><td>' + esc(t('ev_' + e.event)) + (withDetail && e.detail ? ' <span class="muted">· ' + esc(e.detail) + '</span>' : '') +
        '</td><td>' + esc(e.actor) + '</td><td>' + resPill(e.result) + '</td><td>' + esc(fmtDate(e.ts)) + '</td></tr>';
    }).join('');
  }

  // ---------- Paj yo ----------
  function statusPill(s) {
    var cls = s === 'pending' ? 'yellow' : (s === 'closed' ? 'green' : '');
    return '<span class="pill ' + cls + '">' + t('st_' + s) + '</span>';
  }
  var pages = {};

  pages.dashboard = function () {
    var perm = allowedPages().filter(function (p) { return p !== 'dashboard'; });
    var cards = ALL_PAGES.filter(function (p) { return p !== 'dashboard'; }).map(function (p) {
      var ok = perm.indexOf(p) >= 0;
      if (ok) return '<button class="module" data-action="go" data-page="' + p + '"><div class="ico">' + ICONS[p] + '</div><h3>' + NAMES[p] + '</h3><p>' + t('sub_' + p) + '</p></button>';
      return '<div class="module locked" title="' + esc(t('locked')) + '"><div class="ico">🔒</div><h3>' + NAMES[p] + '</h3><p>' + t('locked') + '</p></div>';
    }).join('');
    var recent = auditView().slice(0, 5);
    return '<div class="notice">' + t('dash_notice') + '</div>' +
      '<div class="grid">' +
      '<div class="card"><div class="metric-label">' + t('lbl_modules') + '</div><div class="metric">' + perm.length + '</div><div class="metric-label">' + t('hint_modules') + '</div></div>' +
      '<div class="card"><div class="metric-label">' + t('lbl_cases') + '</div><div class="metric">' + String(visibleCases().length).padStart(2, '0') + '</div><div class="metric-label">' + t('hint_cases') + '</div></div>' +
      '<div class="card"><div class="metric-label">' + t('lbl_agents') + '</div><div class="metric">' + String(getAgents().length).padStart(2, '0') + '</div><div class="metric-label">' + t('hint_agents') + '</div></div>' +
      '<div class="card"><div class="metric-label">' + t('lbl_state') + '</div><div class="metric">' + t('val_demo') + '</div><div class="metric-label">' + t('hint_state') + '</div></div>' +
      '</div>' +
      '<div class="section-head"><h2>' + t('sec_modules') + '</h2><span class="tag">V1 · Prototype</span></div><div class="module-grid">' + cards + '</div>' +
      '<div class="section-head"><h2>' + t('sec_recent') + '</h2><span class="tag">' + t('tag_example') + '</span></div>' +
      '<div class="card table-wrap"><table><thead><tr><th>' + t('th_event') + '</th><th>' + t('th_actor') + '</th><th>' + t('th_result') + '</th><th>' + t('th_date') + '</th></tr></thead><tbody>' + auditRows(recent, false) + '</tbody></table></div>';
  };

  pages.owner = function () {
    var items = [1, 2, 3, 4, 5].map(function (i) { return '<li>' + t('owner_r' + i) + '</li>'; }).join('');
    return '<div class="notice">' + t('owner_notice') + '</div><div class="grid">' +
      '<div class="card"><div class="metric">' + t('val_demo') + '</div><div class="metric-label">' + t('lic_status') + '</div></div>' +
      '<div class="card"><div class="metric">V' + esc(VERSION.split('-')[0]) + '</div><div class="metric-label">' + t('lic_version') + '</div></div>' +
      '<div class="card"><div class="metric">0</div><div class="metric-label">' + t('lic_clients') + '</div></div>' +
      '<div class="card"><div class="metric">—</div><div class="metric-label">' + t('lic_backend') + '</div></div></div>' +
      '<div class="card"><h2>' + t('owner_resp') + '</h2><ul>' + items + '</ul></div>';
  };
  pages.central = function () {
    return '<div class="card"><h2>DC Central</h2><p class="muted">' + t('central_text') + '</p><div class="notice">' + t('central_notice') + '</div></div>';
  };
  pages.department = function () {
    return '<div class="card"><h2>DC Department</h2><p class="muted">' + t('department_text') + '</p><p>' + t('department_note') + '</p></div>';
  };
  pages.station = function () {
    return '<div class="card"><h2>DC Station</h2><p class="muted">' + t('station_text') + '</p><p>' + t('station_note') + '</p></div>';
  };

  pages.field = function () {
    var me = actorKey();
    var mine = ls(K.reports, []).filter(function (r) { return r.by === me; }).reverse();
    var list = mine.length ? mine.map(function (r) {
      return '<div class="msg"><small>' + esc(fmtDate(r.ts)) + '</small>' + esc(r.text) + '</div>';
    }).join('') : '<p class="muted">' + t('field_empty') + '</p>';
    return '<div class="card"><h2>DC Field</h2><p class="muted">' + t('field_text') + '</p>' +
      '<form data-form="field"><label for="fieldNote">' + t('field_label') + '</label>' +
      '<textarea id="fieldNote" name="note" maxlength="500" placeholder="' + esc(t('field_ph')) + '"></textarea>' +
      '<p class="hint" id="fieldMsg"></p><div class="actions" style="margin-top:10px"><button class="btn primary" type="submit">' + t('field_submit') + '</button></div></form></div>' +
      '<div class="section-head"><h2>' + t('field_reports') + '</h2></div><div class="card">' + list + '</div>';
  };

  pages.cases = function () {
    var cases = visibleCases();
    var canAdv = CAN_ADVANCE_CASE.indexOf(S.session.role) >= 0;
    var rows = cases.length ? cases.slice().reverse().map(function (c) {
      var next = CASE_STATUS.indexOf(c.status) < CASE_STATUS.length - 1;
      var act = (canAdv && next) ? '<button class="btn" data-action="advance" data-id="' + c.id + '">' + t('advance') + '</button>' : '<span class="muted">—</span>';
      return '<tr><td>' + esc(c.ref) + '</td><td>' + t('type_' + c.type) + '</td><td>' + statusPill(c.status) + '</td><td>' + esc(fmtDate(c.created)) + '</td><td>' + act + '</td></tr>';
    }).join('') : '<tr><td colspan="5" class="muted">' + t('empty_cases') + '</td></tr>';
    var btn = CAN_CREATE_CASE.indexOf(S.session.role) >= 0 ? '<button class="btn primary" data-action="newcase">' + t('new_case') + '</button>' : '';
    return '<div class="notice">' + t('cases_notice') + '</div><div class="section-head"><h2>Case Center</h2>' + btn + '</div>' +
      '<div class="card table-wrap"><table><thead><tr><th>' + t('th_ref') + '</th><th>' + t('th_type') + '</th><th>' + t('th_status') + '</th><th>' + t('th_created') + '</th><th>' + t('th_action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  };

  pages.agents = function () {
    var canTog = CAN_TOGGLE_AGENT.indexOf(S.session.role) >= 0;
    var rows = getAgents().map(function (a) {
      var pill = a.busy ? '<span class="pill yellow">' + t('av_busy') + '</span>' : '<span class="pill green">' + t('av_available') + '</span>';
      var act = canTog ? '<button class="btn" data-action="toggleagent" data-id="' + a.id + '">' + t('toggle') + '</button>' : '<span class="muted">—</span>';
      return '<tr><td>' + esc(a.name) + '</td><td>' + pill + '</td><td>' + a.tasks + '</td><td>' + act + '</td></tr>';
    }).join('');
    return '<div class="card"><h2>Agent Center</h2><p class="muted">' + t('agents_text') + '</p><div class="table-wrap"><table><thead><tr><th>' + t('th_agent') + '</th><th>' + t('th_avail') + '</th><th>' + t('th_tasks') + '</th><th>' + t('th_action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  };

  pages.access = function () {
    var head = '<th>Module</th>' + ROLES.map(function (r) { return '<th>' + t('role_' + r) + '</th>'; }).join('');
    var rows = ALL_PAGES.map(function (p) {
      return '<tr><td>' + NAMES[p] + '</td>' + ROLES.map(function (r) {
        return ROLE_PAGES[r].indexOf(p) >= 0 ? '<td class="check">✓</td>' : '<td class="dash">—</td>';
      }).join('') + '</tr>';
    }).join('');
    var roles = ROLES.map(function (r) { return '<li><strong>' + t('role_' + r) + ':</strong> ' + t('rd_' + r) + '</li>'; }).join('');
    return '<div class="card"><h2>Access Control</h2><p class="muted">' + t('access_text') + '</p><ul>' + roles + '</ul>' +
      '<h3>' + t('access_matrix') + '</h3><div class="table-wrap"><table><thead><tr>' + head + '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="notice">' + t('access_notice') + '</div></div>';
  };

  pages.audit = function () {
    return '<div class="card"><div class="section-head" style="margin-top:0"><h2>Audit &amp; Reports</h2><button class="btn" data-action="export">' + t('export_csv') + '</button></div>' +
      '<p class="muted">' + t('audit_text') + '</p><div class="table-wrap"><table><thead><tr><th>' + t('th_event') + '</th><th>' + t('th_actor') + '</th><th>' + t('th_result') + '</th><th>' + t('th_date') + '</th></tr></thead><tbody>' +
      auditRows(auditView(), true) + '</tbody></table></div><div class="notice">' + t('audit_note') + '</div></div>';
  };

  pages.network = function () {
    var me = S.session.role;
    var opts = ROLES.filter(function (r) { return r !== me; }).map(function (r) { return '<option value="' + r + '">' + t('role_' + r) + '</option>'; }).join('');
    var inbox = ls(K.msgs, []).filter(function (m) { return m.toRole === me; }).reverse();
    var list = inbox.length ? inbox.map(function (m) {
      return '<div class="msg"><small>' + t('net_from') + ': ' + esc(m.from) + ' · ' + esc(fmtDate(m.ts)) + '</small>' + esc(m.text) + '</div>';
    }).join('') : '<p class="muted">' + t('net_empty') + '</p>';
    return '<div class="card"><h2>DC Network</h2><p class="muted">' + t('net_text') + '</p><div class="notice">' + t('net_notice') + '</div>' +
      '<form data-form="msg"><label for="netTo">' + t('net_to') + '</label><select id="netTo" name="to">' + opts + '</select>' +
      '<label for="netMsg">' + t('net_msg') + '</label><textarea id="netMsg" name="text" maxlength="500"></textarea>' +
      '<p class="hint" id="netHint"></p><div class="actions" style="margin-top:10px"><button class="btn primary" type="submit">' + t('net_send') + '</button></div></form></div>' +
      '<div class="section-head"><h2>' + t('net_inbox') + '</h2></div><div class="card">' + list + '</div>';
  };

  pages.assistant = function () {
    var bubbles = ['<div class="bubble bot">' + esc(t('asst_hello')) + '</div>'].concat(S.chat.map(function (m) {
      return '<div class="bubble ' + m.who + '">' + esc(m.text) + '</div>';
    })).join('');
    var qs = [1, 2, 3, 4].map(function (i) { return '<button class="btn q-btn" data-action="ask" data-q="' + esc(t('asst_q' + i)) + '">' + esc(t('asst_q' + i)) + '</button>'; }).join('');
    return '<div class="two"><div class="card"><h2>DC Assistant</h2><p class="muted">' + t('asst_text') + '</p><div class="chat chat-box" id="chat">' + bubbles + '</div>' +
      '<form data-form="chat" class="chat-row"><input id="chatInput" name="q" autocomplete="off" maxlength="200" placeholder="' + esc(t('asst_ph')) + '"><button class="btn primary" type="submit">' + t('asst_send') + '</button></form></div>' +
      '<div class="card"><h3>' + t('asst_try') + '</h3>' + qs + '</div></div>';
  };

  pages.health = function () {
    var storage = false;
    try { localStorage.setItem('dc_probe', '1'); localStorage.removeItem('dc_probe'); storage = true; } catch (e) { storage = false; }
    function row(label, val, cls) { return '<tr><td>' + label + '</td><td><span class="pill ' + (cls || '') + '">' + val + '</span></td></tr>'; }
    return '<div class="card"><h2>System Health</h2><p class="muted">' + t('hlth_text') + '</p><table><tbody>' +
      row(t('hlth_storage'), storage ? t('hlth_ok') : t('hlth_fail'), storage ? 'green' : 'red') +
      row(t('hlth_online'), navigator.onLine ? t('hlth_yes') : t('hlth_no'), navigator.onLine ? 'green' : 'yellow') +
      row(t('hlth_lang'), S.lang.toUpperCase(), '') + row(t('hlth_version'), esc(VERSION), '') +
      row(t('hlth_backend'), t('hlth_none'), 'yellow') + '</tbody></table></div>';
  };

  // ---------- Koneksyon ----------
  function langSwitch() {
    return '<div class="langsw">' + LANGS.map(function (l) {
      return '<button data-action="lang" data-lang="' + l + '" class="' + (l === S.lang ? 'active' : '') + '">' + l.toUpperCase() + '</button>';
    }).join('') + '</div>';
  }
  function loginView() {
    var opts = ROLES.map(function (r) { return '<option value="' + r + '">' + t('role_' + r) + ' — ' + t('rd_' + r) + '</option>'; }).join('');
    return '<div class="login"><div class="login-card"><div class="brand"><div class="logo">DC</div><div><strong>DC SECURITY SYSTEMS</strong><small>Detection &amp; Control</small></div></div>' +
      langSwitch() + '<h1>' + t('login_title') + '</h1><p class="muted">' + t('login_sub') + '</p>' +
      '<form data-form="login"><label for="lgName">' + t('login_name') + '</label><input id="lgName" name="name" maxlength="40" placeholder="' + esc(t('login_name_ph')) + '">' +
      '<label for="lgRole">' + t('login_role') + '</label><select id="lgRole" name="role">' + opts + '</select>' +
      '<button class="btn primary" type="submit">' + t('login_btn') + '</button></form><div class="notice">' + t('login_note') + '</div></div></div>';
  }

  // ---------- Koòdone prensipal ----------
  function navBtn(p) {
    return '<button class="' + (p === S.page ? 'active' : '') + '" data-action="go" data-page="' + p + '">' + ICONS[p] + '  ' + NAMES[p] + '</button>';
  }
  function appView() {
    var allowed = allowedPages();
    if (allowed.indexOf(S.page) < 0) S.page = 'dashboard';
    var ws = WS_PAGES.filter(can).map(navBtn).join('');
    var ops = OPS_PAGES.filter(can).map(navBtn).join('');
    var mobile = allowed.map(function (p) {
      return '<button class="' + (p === S.page ? 'active' : '') + '" data-action="go" data-page="' + p + '"><span>' + ICONS[p] + '</span>' + NAMES[p].replace('DC ', '') + '</button>';
    }).join('');
    return '<div class="app"><aside class="side"><div class="brand"><div class="logo">DC</div><div><strong>DC SECURITY SYSTEMS</strong><small>Detection &amp; Control</small></div></div>' +
      '<div class="nav-label">' + t('nav_ws') + '</div><nav class="nav">' + ws + '<div class="nav-label">' + t('nav_ops') + '</div>' + ops + '</nav>' +
      '<div class="side-note">' + t('side_note') + '</div></aside><main>' +
      '<div class="top"><div><div class="eyebrow">DC Security Systems</div><h1>' + NAMES[S.page] + '</h1><p class="sub">' + t('sub_' + S.page) + '</p></div>' +
      '<div class="top-right">' + langSwitch() + '<div class="userchip">' + t('signed_as') + '<strong>' + esc(S.session.name) + ' · ' + t('role_' + S.session.role) + '</strong></div>' +
      '<button class="btn" data-action="logout">' + t('logout') + '</button><div class="status">' + t('demo_badge') + '</div></div></div>' +
      '<section class="page active">' + pages[S.page]() + '</section><footer>' + t('footer') + '</footer></main></div><nav class="mobilebar">' + mobile + '</nav>';
  }
  function render(focusSel) {
    document.documentElement.lang = S.lang;
    $('#root').innerHTML = S.session ? appView() : loginView();
    var chat = $('#chat'); if (chat) chat.scrollTop = chat.scrollHeight;
    if (focusSel) { var el = $(focusSel); if (el) el.focus(); }
  }
  function go(page) {
    if (ALL_PAGES.indexOf(page) < 0) return;
    if (!can(page)) { audit('denied', 'denied', NAMES[page]); alert(t('locked')); return; }
    S.page = page; render(); window.scrollTo(0, 0);
  }

  // ---------- Modal dosye ----------
  function openCaseModal() {
    var types = CASE_TYPES.map(function (x) { return '<option value="' + x + '">' + t('type_' + x) + '</option>'; }).join('');
    var m = $('#modal');
    m.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><h2>' + t('new_case') + '</h2><div class="notice">' + t('case_warn') + '</div>' +
      '<form data-form="case"><label for="cType">' + t('th_type') + '</label><select id="cType" name="type">' + types + '</select>' +
      '<label for="cDesc">' + t('case_desc') + '</label><textarea id="cDesc" name="desc" maxlength="400" placeholder="' + esc(t('case_desc_ph')) + '"></textarea>' +
      '<p class="hint" id="cHint"></p><div class="actions"><button class="btn" type="button" data-action="closemodal">' + t('cancel') + '</button><button class="btn primary" type="submit">' + t('case_save') + '</button></div></form></div>';
    m.hidden = false;
    var d = $('#cDesc'); if (d) d.focus();
  }
  function closeModal() { var m = $('#modal'); m.hidden = true; m.innerHTML = ''; }

  // ---------- Asistan ----------
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  var INTENTS = [
    { k: ['owner', 'lisans', 'licence', 'license', 'pwopriyete', 'proprietaire'], a: 'ans_owner' },
    { k: ['case', 'dosye', 'dossier', 'cas '], a: 'ans_cases' },
    { k: ['acces', 'aks', 'permission', 'pemisyon', 'role', 'wol'], a: 'ans_access' },
    { k: ['lang', 'langue', 'language', 'kreyol', 'francais', 'english'], a: 'ans_lang' },
    { k: ['audit', 'odit', 'rapo', 'rapport', 'report', 'istorik'], a: 'ans_audit' },
    { k: ['field', 'teren', 'terrain'], a: 'ans_field' }
  ];
  function answer(q) {
    var n = norm(q) + ' ';
    for (var i = 0; i < INTENTS.length; i++) {
      for (var j = 0; j < INTENTS[i].k.length; j++) if (n.indexOf(INTENTS[i].k[j]) >= 0) return t(INTENTS[i].a);
    }
    return t('ans_default');
  }
  function ask(q) {
    q = String(q || '').trim(); if (!q) return;
    S.chat.push({ who: 'user', text: q }); S.chat.push({ who: 'bot', text: answer(q) });
    render('#chatInput');
  }

  // ---------- Evènman ----------
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // pwoteje kont fòmil CSV
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function exportAudit() {
    var rows = [['date', 'event', 'actor', 'result', 'detail']].concat(auditView().map(function (e) {
      return [new Date(e.ts).toISOString(), t('ev_' + e.event), e.actor, e.result === 'ok' ? 'OK' : 'DENIED', e.detail];
    }));
    var csv = rows.map(function (r) { return r.map(csvCell).join(','); }).join('\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'dc-audit-demo.csv'; document.body.appendChild(a); a.click(); a.remove();
    audit('export', 'ok', ''); render();
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]'); if (!el) return;
    var a = el.dataset.action;
    if (a === 'lang') { if (LANGS.indexOf(el.dataset.lang) >= 0) { S.lang = el.dataset.lang; lsSave(K.lang, S.lang); render(); } }
    else if (!S.session) return;
    else if (a === 'go') go(el.dataset.page);
    else if (a === 'logout') { audit('logout', 'ok', ''); S.session = null; try { sessionStorage.removeItem(K.session); } catch (x) {} S.chat = []; S.page = 'dashboard'; render(); }
    else if (a === 'newcase') { if (CAN_CREATE_CASE.indexOf(S.session.role) >= 0) openCaseModal(); }
    else if (a === 'closemodal') closeModal();
    else if (a === 'advance') {
      if (CAN_ADVANCE_CASE.indexOf(S.session.role) < 0) { audit('denied', 'denied', 'advance'); return; }
      var cases = getCases(), c = cases.filter(function (x) { return String(x.id) === el.dataset.id; })[0];
      if (c && CASE_STATUS.indexOf(c.status) < CASE_STATUS.length - 1) {
        c.status = CASE_STATUS[CASE_STATUS.indexOf(c.status) + 1]; lsSave(K.cases, cases); audit('case_status', 'ok', c.ref + ' → ' + c.status); render();
      }
    }
    else if (a === 'toggleagent') {
      if (CAN_TOGGLE_AGENT.indexOf(S.session.role) < 0) { audit('denied', 'denied', 'agent'); return; }
      var ag = getAgents(), x = ag.filter(function (y) { return String(y.id) === el.dataset.id; })[0];
      if (x) { x.busy = !x.busy; lsSave(K.agents, ag); audit('agent_toggle', 'ok', x.name); render(); }
    }
    else if (a === 'export') { if (S.session.role === 'owner' || S.session.role === 'central') exportAudit(); }
    else if (a === 'ask') ask(el.dataset.q);
  });

  document.addEventListener('click', function (e) {
    var m = $('#modal'); if (m && !m.hidden && e.target === m) closeModal();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  document.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-form]'); if (!f) return;
    e.preventDefault();
    var kind = f.dataset.form, fd = new FormData(f);
    if (kind === 'login') {
      var name = String(fd.get('name') || '').trim().slice(0, 40) || 'Demo';
      var role = String(fd.get('role'));
      if (ROLES.indexOf(role) < 0) return;
      S.session = { name: name, role: role }; save(window.sessionStorage, K.session, S.session);
      S.page = 'dashboard'; audit('login', 'ok', ''); render(); return;
    }
    if (!S.session) return;
    if (kind === 'chat') { ask(fd.get('q')); return; }
    if (kind === 'field') {
      if (!can('field')) return;
      var note = String(fd.get('note') || '').trim();
      if (!note) { $('#fieldMsg').textContent = t('field_need'); return; }
      var rep = ls(K.reports, []); rep.push({ ts: Date.now(), by: actorKey(), text: note.slice(0, 500) }); lsSave(K.reports, rep);
      audit('field_report', 'ok', ''); render(); $('#fieldMsg').textContent = t('field_saved'); return;
    }
    if (kind === 'case') {
      if (CAN_CREATE_CASE.indexOf(S.session.role) < 0) return;
      var desc = String(fd.get('desc') || '').trim(), type = String(fd.get('type'));
      if (!desc) { $('#cHint').textContent = t('case_need'); return; }
      if (CASE_TYPES.indexOf(type) < 0) return;
      var cs = getCases(), nid = cs.reduce(function (m, c) { return Math.max(m, c.id); }, 0) + 1;
      var ref = 'DC-DEMO-' + String(nid).padStart(3, '0');
      cs.push({ id: nid, ref: ref, type: type, status: 'pending', created: Date.now(), by: actorKey() }); lsSave(K.cases, cs);
      audit('case_create', 'ok', ref); closeModal(); render(); return;
    }
    if (kind === 'msg') {
      if (!can('network')) return;
      var to = String(fd.get('to')), text = String(fd.get('text') || '').trim();
      if (ROLES.indexOf(to) < 0 || to === S.session.role) return;
      if (!text) { $('#netHint').textContent = t('net_need'); return; }
      var ms = ls(K.msgs, []); ms.push({ ts: Date.now(), from: actorLabel(), toRole: to, text: text.slice(0, 500) }); lsSave(K.msgs, ms);
      audit('msg_send', 'ok', t('role_' + to)); render(); return;
    }
  });

  window.addEventListener('online', function () { if (S.session && S.page === 'health') render(); });
  window.addEventListener('offline', function () { if (S.session && S.page === 'health') render(); });

  render();
})();
