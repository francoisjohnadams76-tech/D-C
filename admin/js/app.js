/* DC Security Systems — dashboard administratif V2 (Supabase: login reyèl + baz done + RLS) */
(function () {
  'use strict';

  var VERSION = '2.0.0-beta';
  var LANGS = ['ht', 'fr', 'en'];
  var LOCALES = { ht: 'fr-FR', fr: 'fr-FR', en: 'en-US' };
  var ROLES = ['owner', 'central', 'department', 'station', 'field'];
  var NAMES = {
    dashboard: 'Dashboard', owner: 'DC Owner', central: 'DC Central', department: 'DC Department', station: 'DC Station',
    field: 'DC Field', cases: 'Case Center', agents: 'Agent Center', access: 'Access Control', audit: 'Audit & Reports',
    network: 'DC Network', assistant: 'DC Assistant', health: 'System Health'
  };
  var ICONS = { dashboard: '▦', owner: '◈', central: '⌂', department: '▤', station: '⌖', field: '◇', cases: '▣', agents: '◎', access: '♙', audit: '≡', network: '⌘', assistant: '✧', health: '⚙' };
  var WS_PAGES = ['dashboard', 'owner', 'central', 'department', 'station', 'field'];
  var OPS_PAGES = ['cases', 'agents', 'access', 'audit', 'network', 'assistant', 'health'];
  var ALL_PAGES = WS_PAGES.concat(OPS_PAGES);
  // Sa a sèlman kontwole meni yo. Vrè pwoteksyon an se règ RLS sou sèvè a.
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
  var K_LANG = 'dc_lang';

  function $(sel) { return document.querySelector(sel); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  if (!window.supabase || !window.DC_CONFIG) {
    document.getElementById('root').innerHTML = '<div class="login"><div class="login-card"><h1>DC Security Systems</h1><p class="muted">Pa t kapab chaje Supabase. Verifye koneksyon entènèt la epi rafrechi paj la.</p></div></div>';
    return;
  }
  var sb = window.supabase.createClient(window.DC_CONFIG.url, window.DC_CONFIG.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
  });

  var S = {
    lang: LANGS.indexOf(lsGet(K_LANG, 'ht')) >= 0 ? lsGet(K_LANG, 'ht') : 'ht',
    user: null, profile: null, booting: true, mode: 'signin', authMsg: '', busy: false,
    page: 'dashboard', chat: [], tok: 0
  };

  function t(key) {
    var d = window.DC_I18N;
    return (d[S.lang] && d[S.lang][key]) || (d.ht && d.ht[key]) || key;
  }
  function fmtDate(ts) {
    try { return new Date(ts).toLocaleString(LOCALES[S.lang], { dateStyle: 'short', timeStyle: 'short' }); }
    catch (e) { return String(ts); }
  }
  function role() { return S.profile ? S.profile.role : null; }
  function allowedPages() { return ROLE_PAGES[role()] || []; }
  function can(page) { return allowedPages().indexOf(page) >= 0; }
  function userLabel() { return (S.profile && S.profile.display_name) || (S.user && S.user.email) || ''; }
  function isActive() { return !!(S.profile && S.profile.active && S.profile.org_id); }

  function audit(event, result, detail) {
    try { sb.rpc('log_event', { p_event: event, p_result: result || 'ok', p_detail: detail || '' }).then(function () {}, function () {}); } catch (e) {}
  }

  // ---------- Paj yo (chak youn retounen yon Promise<html>) ----------
  function statusPill(s) {
    var cls = s === 'pending' ? 'yellow' : (s === 'closed' ? 'green' : '');
    return '<span class="pill ' + cls + '">' + t('st_' + s) + '</span>';
  }
  function resPill(r) { return r === 'ok' ? '<span class="pill green">' + t('res_ok') + '</span>' : '<span class="pill red">' + t('res_denied') + '</span>'; }
  function evName(e) { var k = 'ev_' + e; var v = t(k); return v === k ? e : v; }
  function failIf(res) { if (res.error) throw new Error(res.error.message); return res; }
  function count(table) { return sb.from(table).select('id', { count: 'exact', head: true }).then(function (r) { return r.error ? 0 : (r.count || 0); }); }

  function auditRows(list, withDetail) {
    if (!list.length) return '<tr><td colspan="4" class="muted">' + t('no_activity') + '</td></tr>';
    return list.map(function (e) {
      return '<tr><td>' + esc(evName(e.event)) + (withDetail && e.detail ? ' <span class="muted">· ' + esc(e.detail) + '</span>' : '') +
        '</td><td>' + esc(e.actor_label) + '</td><td>' + resPill(e.result) + '</td><td>' + esc(fmtDate(e.created_at)) + '</td></tr>';
    }).join('');
  }
  function recentAudit(n) {
    return sb.from('audit_log').select('event,actor_label,result,detail,created_at').order('created_at', { ascending: false }).limit(n).then(function (r) { failIf(r); return r.data || []; });
  }

  var pages = {};

  pages.dashboard = function () {
    var perm = allowedPages().filter(function (p) { return p !== 'dashboard'; });
    return Promise.all([count('cases'), count('agents'), recentAudit(5)]).then(function (v) {
      var cards = ALL_PAGES.filter(function (p) { return p !== 'dashboard'; }).map(function (p) {
        if (perm.indexOf(p) >= 0) return '<button class="module" data-action="go" data-page="' + p + '"><div class="ico">' + ICONS[p] + '</div><h3>' + NAMES[p] + '</h3><p>' + t('sub_' + p) + '</p></button>';
        return '<div class="module locked" title="' + esc(t('locked')) + '"><div class="ico">🔒</div><h3>' + NAMES[p] + '</h3><p>' + t('locked') + '</p></div>';
      }).join('');
      return '<div class="notice">' + t('dash_notice') + '</div><div class="grid">' +
        '<div class="card"><div class="metric-label">' + t('lbl_modules') + '</div><div class="metric">' + perm.length + '</div><div class="metric-label">' + t('hint_modules') + '</div></div>' +
        '<div class="card"><div class="metric-label">' + t('lbl_cases') + '</div><div class="metric">' + v[0] + '</div><div class="metric-label">' + t('hint_cases') + '</div></div>' +
        '<div class="card"><div class="metric-label">' + t('lbl_agents') + '</div><div class="metric">' + v[1] + '</div><div class="metric-label">' + t('hint_agents') + '</div></div>' +
        '<div class="card"><div class="metric-label">' + t('lbl_state') + '</div><div class="metric">' + t('val_demo') + '</div><div class="metric-label">' + t('hint_state') + '</div></div></div>' +
        '<div class="section-head"><h2>' + t('sec_modules') + '</h2><span class="tag">V2 · Beta</span></div><div class="module-grid">' + cards + '</div>' +
        '<div class="section-head"><h2>' + t('sec_recent') + '</h2></div>' +
        '<div class="card table-wrap"><table><thead><tr><th>' + t('th_event') + '</th><th>' + t('th_actor') + '</th><th>' + t('th_result') + '</th><th>' + t('th_date') + '</th></tr></thead><tbody>' + auditRows(v[2], false) + '</tbody></table></div>';
    });
  };

  pages.owner = function () {
    var items = [1, 2, 3, 4, 5].map(function (i) { return '<li>' + t('owner_r' + i) + '</li>'; }).join('');
    return Promise.resolve('<div class="notice">' + t('owner_notice') + '</div><div class="grid">' +
      '<div class="card"><div class="metric">' + t('val_demo') + '</div><div class="metric-label">' + t('lic_status') + '</div></div>' +
      '<div class="card"><div class="metric">V' + esc(VERSION.split('-')[0]) + '</div><div class="metric-label">' + t('lic_version') + '</div></div>' +
      '<div class="card"><div class="metric">—</div><div class="metric-label">' + t('lic_clients') + '</div></div>' +
      '<div class="card"><div class="metric">Supabase</div><div class="metric-label">' + t('lic_backend') + '</div></div></div>' +
      '<div class="card"><h2>' + t('owner_resp') + '</h2><ul>' + items + '</ul></div>');
  };
  pages.central = function () { return Promise.resolve('<div class="card"><h2>DC Central</h2><p class="muted">' + t('central_text') + '</p><div class="notice">' + t('central_notice') + '</div></div>'); };
  pages.department = function () { return Promise.resolve('<div class="card"><h2>DC Department</h2><p class="muted">' + t('department_text') + '</p><p>' + t('department_note') + '</p></div>'); };
  pages.station = function () { return Promise.resolve('<div class="card"><h2>DC Station</h2><p class="muted">' + t('station_text') + '</p><p>' + t('station_note') + '</p></div>'); };

  pages.field = function () {
    return sb.from('field_reports').select('body,created_at').eq('created_by', S.user.id).order('created_at', { ascending: false }).limit(50).then(function (r) {
      failIf(r);
      var list = (r.data || []).length ? r.data.map(function (x) { return '<div class="msg"><small>' + esc(fmtDate(x.created_at)) + '</small>' + esc(x.body) + '</div>'; }).join('') : '<p class="muted">' + t('field_empty') + '</p>';
      return '<div class="card"><h2>DC Field</h2><p class="muted">' + t('field_text') + '</p>' +
        '<form data-form="field"><label for="fieldNote">' + t('field_label') + '</label><textarea id="fieldNote" name="note" maxlength="500" placeholder="' + esc(t('field_ph')) + '"></textarea>' +
        '<p class="hint" id="fieldMsg"></p><div class="actions" style="margin-top:10px"><button class="btn primary" type="submit">' + t('field_submit') + '</button></div></form></div>' +
        '<div class="section-head"><h2>' + t('field_reports') + '</h2></div><div class="card">' + list + '</div>';
    });
  };

  pages.cases = function () {
    return sb.from('cases').select('id,ref,type,status,description,created_at').order('created_at', { ascending: false }).limit(100).then(function (r) {
      failIf(r);
      var canAdv = CAN_ADVANCE_CASE.indexOf(role()) >= 0;
      var rows = (r.data || []).length ? r.data.map(function (c) {
        var next = CASE_STATUS.indexOf(c.status) < CASE_STATUS.length - 1;
        var act = (canAdv && next) ? '<button class="btn" data-action="advance" data-id="' + esc(c.id) + '" data-status="' + esc(c.status) + '">' + t('advance') + '</button>' : '<span class="muted">—</span>';
        return '<tr><td>' + esc(c.ref) + '</td><td>' + t('type_' + c.type) + '</td><td>' + statusPill(c.status) + '</td><td>' + esc(c.description) + '</td><td>' + esc(fmtDate(c.created_at)) + '</td><td>' + act + '</td></tr>';
      }).join('') : '<tr><td colspan="6" class="muted">' + t('empty_cases') + '</td></tr>';
      var btn = CAN_CREATE_CASE.indexOf(role()) >= 0 ? '<button class="btn primary" data-action="newcase">' + t('new_case') + '</button>' : '';
      return '<div class="notice">' + t('cases_notice') + '</div><div class="section-head"><h2>Case Center</h2>' + btn + '</div>' +
        '<div class="card table-wrap"><table><thead><tr><th>' + t('th_ref') + '</th><th>' + t('th_type') + '</th><th>' + t('th_status') + '</th><th>' + t('th_desc') + '</th><th>' + t('th_created') + '</th><th>' + t('th_action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    });
  };

  pages.agents = function () {
    return sb.from('agents').select('id,name,busy,tasks').order('name').then(function (r) {
      failIf(r);
      var canTog = CAN_TOGGLE_AGENT.indexOf(role()) >= 0;
      var rows = (r.data || []).map(function (a) {
        var pill = a.busy ? '<span class="pill yellow">' + t('av_busy') + '</span>' : '<span class="pill green">' + t('av_available') + '</span>';
        var act = canTog ? '<button class="btn" data-action="toggleagent" data-id="' + esc(a.id) + '" data-busy="' + (a.busy ? '1' : '0') + '">' + t('toggle') + '</button>' : '<span class="muted">—</span>';
        return '<tr><td>' + esc(a.name) + '</td><td>' + pill + '</td><td>' + a.tasks + '</td><td>' + act + '</td></tr>';
      }).join('') || '<tr><td colspan="4" class="muted">' + t('no_activity') + '</td></tr>';
      return '<div class="card"><h2>Agent Center</h2><p class="muted">' + t('agents_text') + '</p><div class="table-wrap"><table><thead><tr><th>' + t('th_agent') + '</th><th>' + t('th_avail') + '</th><th>' + t('th_tasks') + '</th><th>' + t('th_action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    });
  };

  function matrixHtml() {
    var head = '<th>Module</th>' + ROLES.map(function (r) { return '<th>' + t('role_' + r) + '</th>'; }).join('');
    var rows = ALL_PAGES.map(function (p) {
      return '<tr><td>' + NAMES[p] + '</td>' + ROLES.map(function (r) { return ROLE_PAGES[r].indexOf(p) >= 0 ? '<td class="check">✓</td>' : '<td class="dash">—</td>'; }).join('') + '</tr>';
    }).join('');
    return '<h3>' + t('access_matrix') + '</h3><div class="table-wrap"><table><thead><tr>' + head + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  pages.access = function () {
    var roles = ROLES.map(function (r) { return '<li><strong>' + t('role_' + r) + ':</strong> ' + t('rd_' + r) + '</li>'; }).join('');
    var base = '<div class="card"><h2>Access Control</h2><p class="muted">' + t('access_text') + '</p><ul>' + roles + '</ul>' + matrixHtml() + '<div class="notice">' + t('access_notice') + '</div></div>';
    if (role() !== 'owner') return Promise.resolve(base);
    return Promise.all([sb.rpc('admin_list_users'), sb.from('departments').select('id,name').order('name'), sb.from('stations').select('id,name').order('name')]).then(function (v) {
      failIf(v[0]); failIf(v[1]); failIf(v[2]);
      var dn = {}, sn = {};
      v[1].data.forEach(function (d) { dn[d.id] = d.name; }); v[2].data.forEach(function (s) { sn[s.id] = s.name; });
      var rows = (v[0].data || []).map(function (u) {
        return '<tr><td>' + esc(u.display_name || '—') + '</td><td>' + esc(u.email) + '</td><td>' + t('role_' + u.role) + '</td><td>' + esc(dn[u.department_id] || '—') + '</td><td>' + esc(sn[u.station_id] || '—') + '</td><td>' + (u.active ? '<span class="pill green">' + t('yes') + '</span>' : '<span class="pill yellow">' + t('no') + '</span>') + '</td></tr>';
      }).join('');
      var ro = ROLES.map(function (r) { return '<option value="' + r + '">' + t('role_' + r) + '</option>'; }).join('');
      var dopt = '<option value="">' + t('users_none') + '</option>' + v[1].data.map(function (d) { return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>'; }).join('');
      var sopt = '<option value="">' + t('users_none') + '</option>' + v[2].data.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>'; }).join('');
      return base + '<div class="section-head"><h2>' + t('users_title') + '</h2></div><div class="card table-wrap"><table><thead><tr><th>' + t('th_name') + '</th><th>' + t('th_email') + '</th><th>' + t('th_role') + '</th><th>' + t('users_dept') + '</th><th>' + t('users_station') + '</th><th>' + t('th_active') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<div class="section-head"><h2>' + t('users_assign') + '</h2></div><div class="card"><form data-form="assign">' +
        '<label for="asEmail">' + t('users_email') + '</label><input id="asEmail" name="email" type="email" required>' +
        '<div class="form-grid"><div><label for="asName">' + t('auth_name') + '</label><input id="asName" name="name" maxlength="60"></div><div><label for="asRole">' + t('users_role') + '</label><select id="asRole" name="role">' + ro + '</select></div>' +
        '<div><label for="asDept">' + t('users_dept') + '</label><select id="asDept" name="dept">' + dopt + '</select></div><div><label for="asStn">' + t('users_station') + '</label><select id="asStn" name="station">' + sopt + '</select></div></div>' +
        '<label><input type="checkbox" name="active" checked style="width:auto"> ' + t('users_active') + '</label><p class="hint" id="asMsg"></p>' +
        '<div class="actions" style="margin-top:10px"><button class="btn primary" type="submit">' + t('users_save') + '</button></div></form></div>';
    });
  };

  pages.audit = function () {
    return sb.from('audit_log').select('event,actor_label,result,detail,created_at').order('created_at', { ascending: false }).limit(200).then(function (r) {
      failIf(r); S.auditCache = r.data || [];
      var exp = (role() === 'owner' || role() === 'central') ? '<button class="btn" data-action="export">' + t('export_csv') + '</button>' : '';
      return '<div class="card"><div class="section-head" style="margin-top:0"><h2>Audit &amp; Reports</h2>' + exp + '</div><p class="muted">' + t('audit_text') + '</p>' +
        '<div class="table-wrap"><table><thead><tr><th>' + t('th_event') + '</th><th>' + t('th_actor') + '</th><th>' + t('th_result') + '</th><th>' + t('th_date') + '</th></tr></thead><tbody>' + auditRows(S.auditCache, true) + '</tbody></table></div><div class="notice">' + t('audit_note') + '</div></div>';
    });
  };

  pages.network = function () {
    var opts = ROLES.filter(function (r) { return r !== role(); }).map(function (r) { return '<option value="' + r + '">' + t('role_' + r) + '</option>'; }).join('');
    return sb.from('messages').select('from_label,body,created_at').eq('to_role', role()).order('created_at', { ascending: false }).limit(50).then(function (r) {
      failIf(r);
      var list = (r.data || []).length ? r.data.map(function (m) { return '<div class="msg"><small>' + t('net_from') + ': ' + esc(m.from_label) + ' · ' + esc(fmtDate(m.created_at)) + '</small>' + esc(m.body) + '</div>'; }).join('') : '<p class="muted">' + t('net_empty') + '</p>';
      return '<div class="card"><h2>DC Network</h2><p class="muted">' + t('net_text') + '</p><div class="notice">' + t('net_notice') + '</div>' +
        '<form data-form="msg"><label for="netTo">' + t('net_to') + '</label><select id="netTo" name="to">' + opts + '</select>' +
        '<label for="netMsg">' + t('net_msg') + '</label><textarea id="netMsg" name="text" maxlength="500"></textarea><p class="hint" id="netHint"></p>' +
        '<div class="actions" style="margin-top:10px"><button class="btn primary" type="submit">' + t('net_send') + '</button></div></form></div>' +
        '<div class="section-head"><h2>' + t('net_inbox') + '</h2></div><div class="card">' + list + '</div>';
    });
  };

  pages.assistant = function () {
    var bubbles = ['<div class="bubble bot">' + esc(t('asst_hello')) + '</div>'].concat(S.chat.map(function (m) { return '<div class="bubble ' + m.who + '">' + esc(m.text) + '</div>'; })).join('');
    var qs = [1, 2, 3, 4].map(function (i) { return '<button class="btn q-btn" data-action="ask" data-q="' + esc(t('asst_q' + i)) + '">' + esc(t('asst_q' + i)) + '</button>'; }).join('');
    return Promise.resolve('<div class="two"><div class="card"><h2>DC Assistant</h2><p class="muted">' + t('asst_text') + '</p><div class="chat chat-box" id="chat">' + bubbles + '</div>' +
      '<form data-form="chat" class="chat-row"><input id="chatInput" name="q" autocomplete="off" maxlength="200" placeholder="' + esc(t('asst_ph')) + '"><button class="btn primary" type="submit">' + t('asst_send') + '</button></form></div>' +
      '<div class="card"><h3>' + t('asst_try') + '</h3>' + qs + '</div></div>');
  };

  pages.health = function () {
    function row(label, val, cls) { return '<tr><td>' + label + '</td><td><span class="pill ' + (cls || '') + '">' + val + '</span></td></tr>'; }
    return sb.from('organizations').select('id', { head: true, count: 'exact' }).then(function (r) {
      var ok = !r.error;
      return '<div class="card"><h2>System Health</h2><p class="muted">' + t('hlth_text') + '</p><table><tbody>' +
        row(t('hlth_backend'), ok ? t('hlth_none') : t('hlth_fail'), ok ? 'green' : 'red') +
        row(t('hlth_online'), navigator.onLine ? t('hlth_yes') : t('hlth_no'), navigator.onLine ? 'green' : 'yellow') +
        row(t('hlth_lang'), S.lang.toUpperCase(), '') + row(t('hlth_version'), esc(VERSION), '') + '</tbody></table></div>';
    });
  };

  // ---------- Koneksyon ----------
  function langSwitch() {
    return '<div class="langsw">' + LANGS.map(function (l) { return '<button data-action="lang" data-lang="' + l + '" class="' + (l === S.lang ? 'active' : '') + '">' + l.toUpperCase() + '</button>'; }).join('') + '</div>';
  }
  function brand() { return '<div class="brand"><div class="logo">DC</div><div><strong>DC SECURITY SYSTEMS</strong><small>Detection &amp; Control</small></div></div>'; }
  function authView() {
    var up = S.mode === 'signup';
    return '<div class="login"><div class="login-card">' + brand() + langSwitch() +
      '<h1>' + t(up ? 'auth_signup' : 'auth_signin') + '</h1><p class="muted">' + t('auth_sub') + '</p>' +
      '<form data-form="auth">' + (up ? '<label for="auName">' + t('auth_name') + '</label><input id="auName" name="name" maxlength="60" autocomplete="name">' : '') +
      '<label for="auEmail">' + t('auth_email') + '</label><input id="auEmail" name="email" type="email" autocomplete="email" required>' +
      '<label for="auPass">' + t('auth_password') + '</label><input id="auPass" name="password" type="password" minlength="8" autocomplete="' + (up ? 'new-password' : 'current-password') + '" required>' +
      '<p class="hint" id="authMsg">' + esc(S.authMsg) + '</p>' +
      '<button class="btn primary" type="submit"' + (S.busy ? ' disabled' : '') + '>' + t(up ? 'auth_signup_btn' : 'auth_signin_btn') + '</button></form>' +
      '<p style="text-align:center;margin-top:14px"><button class="btn" data-action="switchmode" style="width:auto">' + t(up ? 'auth_switch_in' : 'auth_switch_up') + '</button></p></div></div>';
  }
  function pendingView() {
    return '<div class="login"><div class="login-card">' + brand() + langSwitch() + '<h1>' + t('pend_title') + '</h1><p class="muted">' + t('pend_text') + '</p>' +
      '<div class="notice"><strong>' + esc(S.user.email) + '</strong></div><div class="actions" style="margin-top:14px"><button class="btn primary" data-action="recheck">' + t('pend_check') + '</button><button class="btn" data-action="logout">' + t('logout') + '</button></div></div></div>';
  }

  // ---------- Koòdone prensipal ----------
  function navBtn(p) { return '<button class="' + (p === S.page ? 'active' : '') + '" data-action="go" data-page="' + p + '">' + ICONS[p] + '  ' + NAMES[p] + '</button>'; }
  function appView() {
    if (allowedPages().indexOf(S.page) < 0) S.page = 'dashboard';
    var ws = WS_PAGES.filter(can).map(navBtn).join('');
    var ops = OPS_PAGES.filter(can).map(navBtn).join('');
    var mobile = allowedPages().map(function (p) { return '<button class="' + (p === S.page ? 'active' : '') + '" data-action="go" data-page="' + p + '"><span>' + ICONS[p] + '</span>' + NAMES[p].replace('DC ', '') + '</button>'; }).join('');
    return '<div class="app"><aside class="side">' + brand() +
      '<div class="nav-label">' + t('nav_ws') + '</div><nav class="nav">' + ws + '<div class="nav-label">' + t('nav_ops') + '</div>' + ops + '</nav><div class="side-note">' + t('side_note') + '</div></aside><main>' +
      '<div class="top"><div><div class="eyebrow">DC Security Systems</div><h1>' + NAMES[S.page] + '</h1><p class="sub">' + t('sub_' + S.page) + '</p></div>' +
      '<div class="top-right">' + langSwitch() + '<div class="userchip">' + t('signed_as') + '<strong>' + esc(userLabel()) + ' · ' + t('role_' + role()) + '</strong></div>' +
      '<button class="btn" data-action="logout">' + t('logout') + '</button><div class="status">' + t('demo_badge') + '</div></div></div>' +
      '<section class="page active" id="body"><p class="muted">' + t('loading') + '</p></section><footer>' + t('footer') + '</footer></main></div><nav class="mobilebar">' + mobile + '</nav>';
  }

  function render(focusSel) {
    document.documentElement.lang = S.lang;
    var root = $('#root');
    if (S.booting) { root.innerHTML = '<div class="login"><p class="muted">' + t('loading') + '</p></div>'; return; }
    if (!S.user) { root.innerHTML = authView(); return; }
    if (!isActive()) { root.innerHTML = pendingView(); return; }
    root.innerHTML = appView();
    var tok = ++S.tok;
    pages[S.page]().then(function (html) {
      if (tok !== S.tok) return;
      $('#body').innerHTML = html;
      var chat = $('#chat'); if (chat) chat.scrollTop = chat.scrollHeight;
      if (focusSel) { var el = $(focusSel); if (el) el.focus(); }
    }).catch(function (err) {
      if (tok !== S.tok) return;
      $('#body').innerHTML = '<div class="notice">' + esc(t('load_fail') + err.message) + '</div>';
    });
  }
  function go(page) {
    if (ALL_PAGES.indexOf(page) < 0) return;
    if (!can(page)) { audit('denied', 'denied', NAMES[page]); alert(t('locked')); return; }
    S.page = page; render(); window.scrollTo(0, 0);
  }

  function loadProfile() {
    return sb.from('profiles').select('id,org_id,role,active,display_name,department_id,station_id').eq('id', S.user.id).maybeSingle().then(function (r) {
      S.profile = r.data || null;
    });
  }

  // ---------- Modal dosye ----------
  function openCaseModal() {
    var types = CASE_TYPES.map(function (x) { return '<option value="' + x + '">' + t('type_' + x) + '</option>'; }).join('');
    var m = $('#modal');
    m.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><h2>' + t('new_case') + '</h2><div class="notice">' + t('case_warn') + '</div>' +
      '<form data-form="case"><label for="cType">' + t('th_type') + '</label><select id="cType" name="type">' + types + '</select>' +
      '<label for="cDesc">' + t('case_desc') + '</label><textarea id="cDesc" name="desc" maxlength="400" placeholder="' + esc(t('case_desc_ph')) + '"></textarea>' +
      '<p class="hint" id="cHint"></p><div class="actions"><button class="btn" type="button" data-action="closemodal">' + t('cancel') + '</button><button class="btn primary" type="submit">' + t('case_save') + '</button></div></form></div>';
    m.hidden = false; var d = $('#cDesc'); if (d) d.focus();
  }
  function closeModal() { var m = $('#modal'); m.hidden = true; m.innerHTML = ''; }

  // ---------- Asistan ----------
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  var INTENTS = [
    { k: ['owner', 'lisans', 'licence', 'license', 'pwopriyete', 'proprietaire'], a: 'ans_owner' },
    { k: ['case', 'dosye', 'dossier'], a: 'ans_cases' },
    { k: ['acces', 'aks', 'permission', 'pemisyon', 'role', 'wol'], a: 'ans_access' },
    { k: ['lang', 'langue', 'language', 'kreyol', 'francais', 'english'], a: 'ans_lang' },
    { k: ['audit', 'odit', 'rapo', 'rapport', 'report', 'istorik'], a: 'ans_audit' },
    { k: ['field', 'teren', 'terrain'], a: 'ans_field' }
  ];
  function answer(q) {
    var n = norm(q) + ' ';
    for (var i = 0; i < INTENTS.length; i++) for (var j = 0; j < INTENTS[i].k.length; j++) if (n.indexOf(INTENTS[i].k[j]) >= 0) return t(INTENTS[i].a);
    return t('ans_default');
  }
  function ask(q) {
    q = String(q || '').trim(); if (!q) return;
    S.chat.push({ who: 'user', text: q }); S.chat.push({ who: 'bot', text: answer(q) }); render('#chatInput');
  }

  function csvCell(v) { var s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }
  function exportAudit() {
    var rows = [['date', 'event', 'actor', 'result', 'detail']].concat((S.auditCache || []).map(function (e) { return [e.created_at, evName(e.event), e.actor_label, e.result === 'ok' ? 'OK' : 'DENIED', e.detail]; }));
    var csv = rows.map(function (r) { return r.map(csvCell).join(','); }).join('\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'dc-audit.csv'; document.body.appendChild(a); a.click(); a.remove();
    audit('export', 'ok', '');
  }

  function msgErr(el, prefix, err) { if (el) el.textContent = prefix + (err && err.message ? err.message : err); }

  // ---------- Evènman ----------
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]'); if (!el) return;
    var a = el.dataset.action;
    if (a === 'lang') { if (LANGS.indexOf(el.dataset.lang) >= 0) { S.lang = el.dataset.lang; lsSet(K_LANG, S.lang); render(); } return; }
    if (a === 'switchmode') { S.mode = S.mode === 'signin' ? 'signup' : 'signin'; S.authMsg = ''; render(); return; }
    if (!S.user) return;
    if (a === 'logout') {
      audit('logout', 'ok', '');
      setTimeout(function () { sb.auth.signOut().then(function () { S.user = null; S.profile = null; S.chat = []; S.page = 'dashboard'; render(); }); }, 250);
    }
    else if (a === 'recheck') { loadProfile().then(function () { render(); }); }
    else if (!isActive()) return;
    else if (a === 'go') go(el.dataset.page);
    else if (a === 'newcase') { if (CAN_CREATE_CASE.indexOf(role()) >= 0) openCaseModal(); }
    else if (a === 'closemodal') closeModal();
    else if (a === 'advance') {
      var idx = CASE_STATUS.indexOf(el.dataset.status), next = CASE_STATUS[idx + 1];
      if (!next) return;
      sb.from('cases').update({ status: next }).eq('id', el.dataset.id).select('id').then(function (r) {
        if (r.error || !(r.data && r.data.length)) { alert(t('denied_server')); audit('denied', 'denied', 'advance'); }
        render();
      });
    }
    else if (a === 'toggleagent') {
      sb.from('agents').update({ busy: el.dataset.busy !== '1' }).eq('id', el.dataset.id).select('id').then(function (r) {
        if (r.error || !(r.data && r.data.length)) { alert(t('denied_server')); audit('denied', 'denied', 'agent'); }
        render();
      });
    }
    else if (a === 'export') exportAudit();
    else if (a === 'ask') ask(el.dataset.q);
  });
  document.addEventListener('click', function (e) { var m = $('#modal'); if (m && !m.hidden && e.target === m) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  document.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-form]'); if (!f) return;
    e.preventDefault();
    var kind = f.dataset.form, fd = new FormData(f);

    if (kind === 'auth') {
      var email = String(fd.get('email') || '').trim(), pass = String(fd.get('password') || '');
      var msg = $('#authMsg');
      if (!email || pass.length < 8) { msg.textContent = t('auth_need'); return; }
      if (S.busy) return;
      S.busy = true; msg.textContent = t('loading');
      var p = S.mode === 'signup'
        ? sb.auth.signUp({ email: email, password: pass, options: { data: { display_name: String(fd.get('name') || '').trim().slice(0, 60) } } })
        : sb.auth.signInWithPassword({ email: email, password: pass });
      p.then(function (r) {
        S.busy = false;
        if (r.error) { S.authMsg = t('auth_err') + r.error.message; render(); return; }
        if (!r.data.session) { S.mode = 'signin'; S.authMsg = t('auth_confirm'); render(); return; }
        S.user = r.data.session.user; S.authMsg = '';
        return loadProfile().then(function () { if (isActive()) audit('login', 'ok', ''); render(); });
      }, function (err) { S.busy = false; S.authMsg = t('auth_err') + err.message; render(); });
      return;
    }
    if (!S.user || !isActive()) return;
    if (kind === 'chat') { ask(fd.get('q')); return; }

    if (kind === 'field') {
      var note = String(fd.get('note') || '').trim();
      if (!note) { $('#fieldMsg').textContent = t('field_need'); return; }
      sb.from('field_reports').insert({ body: note.slice(0, 500) }).then(function (r) {
        if (r.error) { msgErr($('#fieldMsg'), t('save_fail'), r.error); return; }
        render('#fieldNote');
      });
      return;
    }
    if (kind === 'case') {
      var desc = String(fd.get('desc') || '').trim(), type = String(fd.get('type'));
      if (!desc) { $('#cHint').textContent = t('case_need'); return; }
      if (CASE_TYPES.indexOf(type) < 0) return;
      sb.from('cases').insert({ type: type, description: desc.slice(0, 400) }).then(function (r) {
        if (r.error) { msgErr($('#cHint'), t('save_fail'), r.error); return; }
        closeModal(); render();
      });
      return;
    }
    if (kind === 'msg') {
      var to = String(fd.get('to')), text = String(fd.get('text') || '').trim();
      if (ROLES.indexOf(to) < 0 || to === role()) return;
      if (!text) { $('#netHint').textContent = t('net_need'); return; }
      sb.from('messages').insert({ to_role: to, body: text.slice(0, 500) }).then(function (r) {
        if (r.error) { msgErr($('#netHint'), t('save_fail'), r.error); return; }
        render();
      });
      return;
    }
    if (kind === 'assign') {
      var mm = $('#asMsg');
      sb.rpc('admin_assign_by_email', {
        p_email: String(fd.get('email') || '').trim(), p_role: String(fd.get('role')),
        p_dept: fd.get('dept') || null, p_station: fd.get('station') || null,
        p_active: fd.get('active') === 'on', p_name: String(fd.get('name') || '').trim() || null
      }).then(function (r) {
        if (r.error) { msgErr(mm, t('save_fail'), r.error); return; }
        render();
      });
      return;
    }
  });

  window.addEventListener('online', function () { if (S.user && S.page === 'health') render(); });
  window.addEventListener('offline', function () { if (S.user && S.page === 'health') render(); });

  // ---------- Demaraj ----------
  sb.auth.getSession().then(function (r) {
    var s = r.data && r.data.session;
    if (!s) { S.booting = false; render(); return; }
    S.user = s.user;
    return loadProfile().then(function () { S.booting = false; render(); });
  }).catch(function () { S.booting = false; render(); });
  sb.auth.onAuthStateChange(function (ev) {
    if (ev === 'SIGNED_OUT' && S.user) { S.user = null; S.profile = null; render(); }
  });
  render();
})();
