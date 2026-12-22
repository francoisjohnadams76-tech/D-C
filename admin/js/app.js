/* DC Security Systems — dashboard administratif V3
   Paj piblik + koneksyon pa kòd (lèt+chif) + konsòl Owner. Backend: Supabase (Auth + Postgres + RLS + Edge Function). */
(function () {
  'use strict';

  var VERSION = '3.0.0-beta';
  var LANGS = ['ht', 'fr', 'en'];
  var LOCALES = { ht: 'fr-FR', fr: 'fr-FR', en: 'en-US' };
  var ROLES = ['owner', 'central', 'department', 'station', 'field'];
  var NAMES = {
    dashboard: 'Dashboard', owner: 'DC Owner', central: 'DC Central', department: 'DC Department', station: 'DC Station',
    field: 'DC Field', cases: 'Case Center', agents: 'Agent Center', access: 'Access Control', audit: 'Audit & Reports',
    network: 'DC Network', assistant: 'DC Assistant', health: 'System Health', alerts: 'DC Alert', stats: 'DC Statistics', cyber: 'DC Cyber Defense'
  };
  var ICONS = { dashboard: '▦', owner: '◈', central: '⌂', department: '▤', station: '⌖', field: '◇', cases: '▣', agents: '◎', access: '♙', audit: '≡', network: '⌘', assistant: '✧', health: '⚙', alerts: '!', stats: '∑', cyber: '⛨' };
  var WS_PAGES = ['dashboard', 'owner', 'central', 'department', 'station', 'field'];
  var OPS_PAGES = ['cases', 'agents', 'access', 'audit', 'network', 'assistant', 'health', 'alerts', 'stats', 'cyber'];
  var ALL_PAGES = WS_PAGES.concat(OPS_PAGES);
  // Sa a sèlman kontwole meni yo. Vrè pwoteksyon an se règ RLS ak fonksyon sou sèvè a.
  var ROLE_PAGES = {
    owner: ['dashboard', 'owner', 'central', 'department', 'station', 'field', 'cases', 'agents', 'access', 'audit', 'network', 'assistant', 'health', 'alerts', 'stats', 'cyber'],
    central: ['dashboard', 'central', 'department', 'station', 'cases', 'agents', 'audit', 'network', 'assistant', 'health', 'alerts', 'stats'],
    department: ['dashboard', 'department', 'alerts', 'cases', 'agents', 'network', 'assistant'],
    station: ['dashboard', 'station', 'alerts', 'cases', 'agents', 'network', 'assistant'],
    field: ['dashboard', 'field', 'cases', 'network', 'assistant']
  };
  var HOME = { owner: 'owner', central: 'central', department: 'department', station: 'station', field: 'field' };
  var CASE_TYPES = ['info', 'report', 'assist'];
  var CASE_STATUS = ['pending', 'review', 'closed'];
  var CAN_CREATE_CASE = ['central', 'department', 'station', 'field'];
  var CAN_ADVANCE_CASE = ['central', 'department', 'station'];
  var CAN_TOGGLE_AGENT = ['central', 'department', 'station'];
  var LOGIN_DOMAIN = '@dc-login.invalid'; // idantifyan entèn: pa gen imèl reyèl
  var K_LANG = 'dc_lang';

  function $(sel) { return document.querySelector(sel); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function normCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function isEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '').trim()); }
  function toId(s) { s = String(s || '').trim(); return s.indexOf('@') >= 0 ? s.toLowerCase() : toEmail(s); }
  function toEmail(code) { return normCode(code).toLowerCase() + LOGIN_DOMAIN; }
  function fmtCode(c) { c = normCode(c); return c.length === 10 ? c.slice(0, 5) + '-' + c.slice(5) : c; }

  if (!window.supabase || !window.DC_CONFIG) {
    document.getElementById('root').innerHTML = '<div class="login"><div class="login-card"><h1>DC Security Systems</h1><p class="muted">Pa t kapab chaje Supabase. Verifye koneksyon entènèt la epi rafrechi paj la.</p></div></div>';
    return;
  }
  var sb = window.supabase.createClient(window.DC_CONFIG.url, window.DC_CONFIG.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  window.DCClient = sb; // pou modil ekstèn (egz. dossiers-pro.js) pataje menm sesyon an
  var S = {
    lang: LANGS.indexOf(lsGet(K_LANG, 'ht')) >= 0 ? lsGet(K_LANG, 'ht') : 'ht',
    user: null, profile: null, booting: true, busy: false,
    page: 'dashboard', chat: [], tok: 0, welcome: null, newCode: null, ownerUsers: {}, loginTab: 'signin'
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
  function userLabel() { return (S.profile && S.profile.display_name) || (S.profile && S.profile.login_code ? fmtCode(S.profile.login_code) : ''); }
  function isActive() { return !!(S.profile && S.profile.active && S.profile.org_id); }

  function audit(event, result, detail) {
    try { sb.rpc('log_event', { p_event: event, p_result: result || 'ok', p_detail: detail || '' }).then(function () {}, function () {}); } catch (e) {}
  }

  // ---------- Èd pou paj yo ----------
  function statusPill(s) {
    var cls = s === 'pending' ? 'yellow' : (s === 'closed' ? 'green' : '');
    return '<span class="pill ' + cls + '">' + t('st_' + s) + '</span>';
  }
  function resPill(r) {
    if (r === 'ok') return '<span class="pill green">' + t('res_ok') + '</span>';
    if (r === 'error') return '<span class="pill yellow">' + t('res_error') + '</span>';
    return '<span class="pill red">' + t('res_denied') + '</span>';
  }
  function evName(e) { var k = 'ev_' + e; var v = t(k); return v === k ? e : v; }
  function failIf(res) { if (res && res.error) throw new Error(res.error.message); return res; }
  function count(table) { return sb.from(table).select('id', { count: 'exact', head: true }).then(function (r) { return r.error ? 0 : (r.count || 0); }); }
  function table(head, rows, empty) {
    return '<div class="table-wrap"><table><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (rows || '<tr><td colspan="' + head.length + '" class="muted">' + empty + '</td></tr>') + '</tbody></table></div>';
  }
  function auditRows(list, withDetail) {
    return list.map(function (e) {
      return '<tr><td>' + esc(evName(e.event)) + (withDetail && e.detail ? ' <span class="muted">· ' + esc(e.detail) + '</span>' : '') +
        '</td><td>' + esc(e.actor_label) + '</td><td>' + resPill(e.result) + '</td><td>' + esc(fmtDate(e.created_at)) + '</td></tr>';
    }).join('');
  }
  function recentAudit(n) {
    return sb.from('audit_log').select('event,actor_label,result,detail,created_at').order('created_at', { ascending: false }).limit(n).then(function (r) { failIf(r); return r.data || []; });
  }
  function opts(list, none) {
    return (none ? '<option value="">' + t('users_none') + '</option>' : '') + list.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.name) + '</option>'; }).join('');
  }

  // Wòl Owner pa parèt nan okenn ekran pou lòt wòl yo (prezantasyon sèlman; sekirite a rete sou sèvè a)
  function visibleRoles() { return role() === 'owner' ? ROLES : ROLES.filter(function (r) { return r !== 'owner'; }); }
  function visiblePages(list) { return role() === 'owner' ? list : list.filter(function (p) { return p !== 'owner'; }); }

  // Owner: lekti sèlman nan paj operasyon yo, via owner_read (chak lekti anrejistre nan odit)
  function ownerReadOnly(kind) {
    return sb.rpc('owner_read', { p_kind: kind }).then(function (r) {
      failIf(r);
      return '<div class="notice">' + t('ow_readonly') + '</div><div class="card">' + ownerTable(kind, r.data || []) + '</div>';
    });
  }

  var pages = {};

  pages.dashboard = function () {
    var perm = allowedPages().filter(function (p) { return p !== 'dashboard'; });
    var admin = role() === 'owner' || role() === 'central';
    var counts = admin
      ? sb.rpc('org_stats', { p_days: 30 }).then(function (r) { return r.error ? null : (r.data || {}); })
      : Promise.all([count('cases'), count('agents')]);
    return Promise.all([counts, recentAudit(5)]).then(function (w) {
      var v = admin ? [0, 0, w[1]] : [w[0][0], w[0][1], w[1]], st = admin ? w[0] : null;
      function mc(k, val, h, go) { return '<button class="card module" style="text-align:left" data-action="go" data-page="' + go + '"><div class="metric-label">' + t(k) + '</div><div class="metric">' + esc(String(val)) + '</div><div class="metric-label">' + t(h) + '</div></button>'; }
      var open = st ? Math.max(0, (st.alerts_total || 0) - (st.alerts_resolved || 0)) : 0;
      var top;
      if (st) {
        var attn = (st.cases_pending || 0) + open;
        top = (attn ? '<div class="notice">' + t('dx_attn') + ': ' + (st.cases_pending || 0) + ' ' + t('dx_pending') + ' · ' + open + ' ' + t('dx_open_alerts') + '</div>' : '<div class="notice">' + t('dx_ok') + '</div>') +
          '<div class="grid">' + mc('st_pending', st.cases_pending || 0, 'dx_h30', 'cases') + mc('dx_open_alerts_l', open, 'dx_h30', 'alerts') + mc('st_review', st.cases_review || 0, 'dx_h30', 'cases') +
          mc('st_sharing', st.agents_sharing || 0, 'dx_h24', 'agents') + mc('st_users', st.active_users || 0, 'dx_h_users', role() === 'owner' ? 'owner' : 'central') + mc('st_reports', st.reports || 0, 'dx_h30', 'stats') + '</div>' +
          '<div class="section-head"><h2>' + t('dx_quick') + '</h2></div><div class="actions">' +
          [['cases', 'dx_q_cases'], ['alerts', 'dx_q_alerts'], ['stats', 'dx_q_stats'], ['audit', 'dx_q_audit']].concat(role() === 'owner' ? [['cyber', 'dx_q_cyber']] : []).filter(function (x) { return perm.indexOf(x[0]) >= 0; }).map(function (x) { return '<button class="btn" data-action="go" data-page="' + x[0] + '">' + t(x[1]) + '</button>'; }).join(' ') + '</div>';
      } else {
        top = '<div class="notice">' + t('dash_notice') + '</div><div class="grid">' +
          '<div class="card"><div class="metric-label">' + t('lbl_modules') + '</div><div class="metric">' + perm.length + '</div><div class="metric-label">' + t('hint_modules') + '</div></div>' +
          '<div class="card"><div class="metric-label">' + t('lbl_cases') + '</div><div class="metric">' + v[0] + '</div><div class="metric-label">' + t('hint_cases') + '</div></div>' +
          '<div class="card"><div class="metric-label">' + t('lbl_agents') + '</div><div class="metric">' + v[1] + '</div><div class="metric-label">' + t('hint_agents') + '</div></div></div>';
      }
      var cards = visiblePages(ALL_PAGES).filter(function (p) { return p !== 'dashboard'; }).map(function (p) {
        if (perm.indexOf(p) >= 0) return '<button class="module" data-action="go" data-page="' + p + '"><div class="ico">' + ICONS[p] + '</div><h3>' + NAMES[p] + '</h3><p>' + t('sub_' + p) + '</p></button>';
        return '<div class="module locked" title="' + esc(t('locked')) + '"><div class="ico">🔒</div><h3>' + NAMES[p] + '</h3><p>' + t('locked') + '</p></div>';
      }).join('');
      return top +
        '<div class="section-head"><h2>' + t('sec_modules') + '</h2></div><div class="module-grid">' + cards + '</div>' +
        '<div class="section-head"><h2>' + t('sec_recent') + '</h2></div><div class="card">' +
        table([t('th_event'), t('th_actor'), t('th_result'), t('th_date')], auditRows(v[2], false), t('no_activity')) + '</div>';
    });
  };

  // ----- Konsòl Owner -----
  function codeStatusPill(s) { return '<span class="pill ' + (s === 'active' ? 'green' : (s === 'used' ? '' : 'yellow')) + '">' + t('cs_' + s) + '</span>'; }
  pages.owner = function () {
    return Promise.all([
      sb.rpc('owner_overview'), sb.rpc('owner_list_codes'), sb.rpc('admin_list_users'),
      sb.from('departments').select('id,name').order('name'), sb.from('stations').select('id,name').order('name'),
      sb.from('organizations').select('name,country,default_lang,location_viewers').limit(1)
    ]).then(function (v) {
      var org = (v[5] && v[5].data && v[5].data[0]) || null; v = v.slice(0, 5);
      v.forEach(failIf);
      var ov = v[0].data || {}, codes = v[1].data || [], users = v[2].data || [], depts = v[3].data || [], stns = v[4].data || [];
      var dn = {}, sn = {}; depts.forEach(function (d) { dn[d.id] = d.name; }); stns.forEach(function (s) { sn[s.id] = s.name; });
      S.ownerUsers = {}; users.forEach(function (u) { S.ownerUsers[u.id] = u; });
      var me = S.user.id;

      var metrics = [['ow_m_users', ov.active_users + '/' + ov.users], ['ow_m_codes', ov.codes_active], ['ow_m_cases', ov.cases], ['ow_m_reports', ov.reports], ['ow_m_msgs', ov.messages], ['ow_m_fail', ov.failed_redeems_24h]]
        .map(function (m) { return '<div class="card"><div class="metric-label">' + t(m[0]) + '</div><div class="metric">' + esc(m[1]) + '</div></div>'; }).join('');

      var roleOpts = ROLES.map(function (r) { return '<option value="' + r + '">' + t('role_' + r) + '</option>'; }).join('');
      var newBox = '';
      if (S.newCode) {
        newBox = '<div class="card codebox"><div class="metric-label">' + t('ow_code_new') + (S.newCode.label ? ' · ' + esc(S.newCode.label) : '') + '</div>' +
          '<div class="bigcode mono" id="newCodeText">' + esc(fmtCode(S.newCode.code)) + '</div>' +
          '<div class="actions"><button class="btn primary" data-action="copy" data-text="' + esc(fmtCode(S.newCode.code)) + '">' + t('ow_copy') + '</button></div>' +
          '<p class="hint">' + t('ow_code_help') + '</p></div>';
      }
      var gen = '<div class="card"><h3>' + t('ow_gen_title') + '</h3><form data-form="gencode"><div class="form-grid">' +
        '<div><label for="gcName">' + t('ow_gen_name') + '</label><input id="gcName" name="name" maxlength="60"></div>' +
        '<div><label for="gcRole">' + t('users_role') + '</label><select id="gcRole" name="role">' + roleOpts + '</select></div>' +
        '<div><label for="gcDept">' + t('users_dept') + '</label><select id="gcDept" name="dept">' + opts(depts, true) + '</select></div>' +
        '<div><label for="gcStn">' + t('users_station') + '</label><select id="gcStn" name="station">' + opts(stns, true) + '</select></div>' +
        '<div><label for="gcDays">' + t('ow_gen_days') + '</label><input id="gcDays" name="days" type="number" min="1" max="30" value="7"></div></div>' +
        '<p class="hint" id="gcMsg"></p><div class="actions" style="margin-top:10px"><button class="btn primary" type="submit">' + t('ow_gen_btn') + '</button></div></form></div>';

      var codeRows = codes.map(function (c) {
        var act = c.status === 'active' ? '<button class="btn" data-action="copy" data-text="' + esc(fmtCode(c.code)) + '">' + t('ow_copy') + '</button> <button class="btn" data-action="revokecode" data-id="' + esc(c.id) + '">' + t('ow_revoke') + '</button>' : '<span class="muted">—</span>';
        var shown = c.status === 'active' ? '<span class="mono">' + esc(fmtCode(c.code)) + '</span>' : '<span class="mono muted">' + esc(fmtCode(c.code).slice(0, 3)) + '•••••••</span>';
        return '<tr><td>' + shown + (c.is_reset ? ' <span class="pill">' + t('ow_reset_tag') + '</span>' : '') + '</td><td>' + t('role_' + c.role) + '</td><td>' + esc(c.display_name || '—') + '</td><td>' + esc(dn[c.department_id] || '—') + ' / ' + esc(sn[c.station_id] || '—') + '</td><td>' + codeStatusPill(c.status) + '</td><td>' + esc(fmtDate(c.expires_at)) + '</td><td>' + act + '</td></tr>';
      }).join('');

      var userRows = users.map(function (u) {
        var self = u.id === me;
        var rsel = '<select data-user-role="' + esc(u.id) + '"' + (self ? ' disabled' : '') + '>' + ROLES.map(function (r) { return '<option value="' + r + '"' + (r === u.role ? ' selected' : '') + '>' + t('role_' + r) + '</option>'; }).join('') + '</select>';
        var chk = '<input type="checkbox" data-user-active="' + esc(u.id) + '"' + (u.active ? ' checked' : '') + (self ? ' disabled' : '') + ' style="width:auto">';
        var act = self ? '<span class="muted">—</span>' : '<button class="btn" data-action="usersave" data-id="' + esc(u.id) + '">' + t('ow_save') + '</button> <button class="btn" data-action="resetuser" data-id="' + esc(u.id) + '">' + t('ow_reset') + '</button>';
        return '<tr><td>' + esc(u.display_name || '—') + '</td><td><span class="mono">' + esc(u.login_code ? fmtCode(u.login_code) : '—') + '</span></td><td>' + rsel + '</td><td>' + esc(dn[u.department_id] || '—') + ' / ' + esc(sn[u.station_id] || '—') + '</td><td>' + chk + '</td><td>' + act + '</td></tr>';
      }).join('');

      var kinds = ['cases', 'reports', 'messages', 'agents', 'alerts'];
      var kindBtn = kinds.map(function (k) { return '<button class="btn" data-action="ownerread" data-kind="' + k + '">' + t('ow_kind_' + (k === 'messages' ? 'msgs' : k)) + '</button>'; }).join(' ');
      var problems = (ov.problems || []);
      var probRows = problems.map(function (e) {
        return '<tr><td>' + esc(evName(e.event)) + (e.detail ? ' <span class="muted">· ' + esc(e.detail) + '</span>' : '') + '</td><td>' + esc(e.actor_label) + '</td><td>' + resPill(e.result) + '</td><td>' + esc(fmtDate(e.created_at)) + '</td></tr>';
      }).join('');

      return (org ? '<div class="card"><div class="metric-label">' + t('ow_org') + '</div><div class="metric" style="font-size:20px">' + esc(org.name) + ' · ' + esc(org.country) + ' · ' + esc(String(org.default_lang).toUpperCase()) + '</div></div>' : '') + '<div class="notice">' + t('owner_notice') + '</div><div class="grid">' + metrics + '</div>' + gen + newBox +
        '<div class="section-head"><h2>' + t('ow_codes') + '</h2></div><div class="card">' + table([t('th_code'), t('th_role'), t('th_name'), t('users_dept') + ' / ' + t('users_station'), t('th_status'), t('th_expires'), t('th_action')], codeRows, t('ow_no_codes')) + '</div>' +
        '<div class="section-head"><h2>' + t('ow_users') + '</h2></div><div class="card">' + table([t('th_name'), t('th_code'), t('th_role'), t('users_dept') + ' / ' + t('users_station'), t('th_active'), t('th_action')], userRows, t('no_activity')) + '</div>' +
        '<div class="section-head"><h2>' + t('ow_data_title') + '</h2></div><div class="card"><p class="muted">' + t('ow_data_note') + '</p><div class="actions">' + kindBtn + ' <button class="btn primary" data-action="ownerexport">' + t('ow_export') + '</button></div><p class="muted" id="ownerExpMsg"></p><div id="ownerData" style="margin-top:12px"></div></div>' +
        '<div class="section-head"><h2>' + t('ow_loc_title') + '</h2></div><div class="card"><p class="muted">' + t('ow_loc_note') + '</p><form data-form="locviewers">' +
        ['central', 'department', 'station'].map(function (r) { return '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="v_' + r + '" style="width:auto"' + ((org && org.location_viewers || []).indexOf(r) >= 0 ? ' checked' : '') + '> ' + t('role_' + r) + '</label>'; }).join('') +
        '<p class="hint" id="locvMsg"></p><div class="actions" style="margin-top:10px"><button class="btn primary" type="submit">' + t('ow_save') + '</button></div></form></div>' +
        '<div class="section-head"><h2>' + t('ow_problems') + '</h2></div><div class="card">' + table([t('th_event'), t('th_actor'), t('th_result'), t('th_date')], probRows, t('ow_no_problems')) + '</div>';
    });
  };

  function structureAndPlatform() {
    return Promise.all([sb.from('departments').select('id,name').order('name'), sb.rpc('am_platform_admin')]).then(function (v) {
      var depts = (v[0] && v[0].data) || [], isPlat = !!(v[1] && v[1].data);
      var struct = '<div class="section-head"><h2>' + t('st_struct') + '</h2></div><div class="card"><p class="muted">' + t('st_struct_note') + '</p>' +
        '<form data-form="unit"><div class="form-grid"><div><label for="unName">' + t('th_name') + '</label><input id="unName" name="name" maxlength="80"></div>' +
        '<div><label for="unKind">' + t('th_type') + '</label><select id="unKind" name="kind"><option value="department">' + t('users_dept') + '</option><option value="station">' + t('users_station') + '</option></select></div>' +
        '<div><label for="unDept">' + t('users_dept') + '</label><select id="unDept" name="dept">' + opts(depts, true) + '</select></div></div>' +
        '<p class="hint" id="unMsg"></p><div class="actions" style="margin-top:10px"><button class="btn primary" type="submit">' + t('st_create') + '</button></div></form></div>';
      if (!isPlat) return Promise.resolve(struct);
      return sb.rpc('platform_list_orgs').then(function (r) {
        var rows = ((r && r.data) || []).map(function (o) {
          return '<tr><td>' + esc(o.name) + '</td><td>' + esc(o.country) + ' · ' + esc(String(o.default_lang).toUpperCase()) + '</td><td>' + esc(o.users) + '</td><td><button class="btn" data-action="orgowner" data-org="' + esc(o.id) + '" data-name="' + esc(o.name) + '">' + t('org_owner_code') + '</button></td></tr>';
        }).join('');
        return struct + '<div class="section-head"><h2>' + t('org_title') + '</h2></div><div class="card"><p class="muted">' + t('org_note') + '</p>' +
          table([t('th_name'), t('org_cl'), t('org_users'), t('th_action')], rows, t('no_activity')) +
          '<form data-form="orgcreate" style="margin-top:12px"><div class="form-grid"><div><label for="ogName">' + t('th_name') + '</label><input id="ogName" name="name" maxlength="80"></div>' +
          '<div><label for="ogCountry">' + t('org_country') + '</label><input id="ogCountry" name="country" maxlength="2" value="HT" style="text-transform:uppercase"></div>' +
          '<div><label for="ogLang">' + t('hlth_lang') + '</label><select id="ogLang" name="lang"><option value="ht">HT</option><option value="fr">FR</option><option value="en">EN</option></select></div></div>' +
          '<p class="hint" id="ogMsg"></p><div class="actions" style="margin-top:10px"><button class="btn primary" type="submit">' + t('org_create') + '</button></div></form></div>';
      });
    });
  }
  var ownerBase = pages.owner;
  pages.owner = function () { return Promise.all([ownerBase(), structureAndPlatform()]).then(function (v) { return v[0] + v[1]; }); };

  function ownerTable(kind, rows) {
    var body;
    if (kind === 'cases') body = table([t('th_ref'), t('th_type'), t('th_status'), t('th_desc'), t('th_author'), t('th_date')], rows.map(function (r) {
      return '<tr><td>' + esc(r.ref) + '</td><td>' + t('type_' + r.type) + '</td><td>' + statusPill(r.status) + '</td><td>' + esc(r.description) + '</td><td>' + esc(r.author || '—') + '</td><td>' + esc(fmtDate(r.created_at)) + '</td></tr>';
    }).join(''), t('empty_cases'));
    else if (kind === 'reports') body = table([t('th_author'), t('net_msg'), t('th_date')], rows.map(function (r) {
      return '<tr><td>' + esc(r.author || '—') + '</td><td>' + esc(r.body) + '</td><td>' + esc(fmtDate(r.created_at)) + '</td></tr>';
    }).join(''), t('field_empty'));
    else if (kind === 'messages') body = table([t('net_from'), t('th_to'), t('net_msg'), t('th_date')], rows.map(function (r) {
      return '<tr><td>' + esc(r.from_label) + '</td><td>' + t('role_' + r.to_role) + '</td><td>' + esc(r.body) + '</td><td>' + esc(fmtDate(r.created_at)) + '</td></tr>';
    }).join(''), t('net_empty'));
    else if (kind === 'alerts') body = table([t('th_status'), t('th_type'), t('th_author'), t('al_note'), t('th_date')], rows.map(function (r) {
      return '<tr><td>' + alertStatus(r.status) + '</td><td>' + alertKind(r.kind) + '</td><td>' + esc(r.author || '—') + '</td><td>' + esc(r.note || '—') + '</td><td>' + esc(fmtDate(r.created_at)) + '</td></tr>';
    }).join(''), t('al_none'));
    else body = table([t('th_agent'), t('th_avail'), t('th_tasks')], rows.map(function (r) {
      return '<tr><td>' + esc(r.name) + '</td><td>' + (r.busy ? t('av_busy') : t('av_available')) + '</td><td>' + r.tasks + '</td></tr>';
    }).join(''), t('no_activity'));
    return body;
  }

  pages.central = function () { return Promise.resolve('<div class="card"><h2>DC Central</h2><p class="muted">' + t('central_text') + '</p><div class="notice">' + t('central_notice') + '</div></div>'); };
  pages.department = function () { return Promise.resolve('<div class="card"><h2>DC Department</h2><p class="muted">' + t('department_text') + '</p><p>' + t('department_note') + '</p></div>'); };
  pages.station = function () { return Promise.resolve('<div class="card"><h2>DC Station</h2><p class="muted">' + t('station_text') + '</p><p>' + t('station_note') + '</p></div>'); };

  pages.field = function () {
    if (role() === 'owner') return ownerReadOnly('reports');
    return Promise.all([
      sb.from('field_reports').select('body,created_at').eq('created_by', S.user.id).order('created_at', { ascending: false }).limit(50),
      sb.from('alerts').select('kind,status,created_at').eq('created_by', S.user.id).order('created_at', { ascending: false }).limit(5)
    ]).then(function (rr) {
      var r = rr[0]; failIf(r); failIf(rr[1]);
      var myAl = (rr[1].data || []).map(function (a) { return '<div class="msg"><small>' + esc(fmtDate(a.created_at)) + '</small>' + alertKind(a.kind) + ' · ' + alertStatus(a.status) + '</div>'; }).join('');
      var alertCard = '<div class="card alertcard"><h2>' + t('al_title') + '</h2><div class="notice">' + t('al_notice_field') + '</div>' +
        '<form data-form="alert"><label for="alKind">' + t('th_type') + '</label><select id="alKind" name="kind"><option value="backup">' + t('al_kind_backup') + '</option><option value="danger">' + t('al_kind_danger') + '</option></select>' +
        '<label for="alNote">' + t('al_note') + '</label><textarea id="alNote" name="note" maxlength="300" style="min-height:60px"></textarea>' +
        '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="share" checked style="width:auto"> ' + t('al_share') + '</label>' +
        '<p class="hint" id="alMsg"></p><div class="actions" style="margin-top:10px"><button class="btn danger" type="submit">' + t('al_send') + '</button></div></form>' +
        (myAl ? '<h3>' + t('al_my') + '</h3>' + myAl : '') + '</div>';
      var list = (r.data || []).length ? r.data.map(function (x) { return '<div class="msg"><small>' + esc(fmtDate(x.created_at)) + '</small>' + esc(x.body) + '</div>'; }).join('') : '<p class="muted">' + t('field_empty') + '</p>';
      var sentNote = S.alertSent ? '<div class="welcome">' + t('al_sent') + '</div>' : ''; S.alertSent = false;
      var locCard = '<div class="card" style="margin-top:14px"><h2>' + t('loc_my') + '</h2><p class="muted">' + t('loc_consent') + '</p>' +
        '<div class="actions" style="margin-bottom:10px"><button class="btn" data-action="checkin">' + t('ck_btn') + '</button>' + (S.lastCheckin ? ' <span class="muted">' + t('ck_done') + ' ' + esc(fmtDate(S.lastCheckin)) + '</span>' : '') + '</div>' +
        (S.sharing ? '<p>' + t('loc_on') + ' <span id="locLast">' + (S.lastLoc ? esc(fmtDate(S.lastLoc)) : '…') + '</span></p><div class="actions"><button class="btn" data-action="locoff">' + t('loc_btn_off') + '</button></div>'
                   : '<p class="muted">' + t('loc_off') + '</p><div class="actions"><button class="btn primary" data-action="locon">' + t('loc_btn_on') + '</button></div>') + '</div>';
      return sentNote + alertCard + locCard + '<div class="card" style="margin-top:14px"><h2>DC Field</h2><p class="muted">' + t('field_text') + '</p>' +
        '<form data-form="field"><label for="fieldNote">' + t('field_label') + '</label><textarea id="fieldNote" name="note" maxlength="500" placeholder="' + esc(t('field_ph')) + '"></textarea>' +
        '<p class="hint" id="fieldMsg"></p><div class="actions" style="margin-top:10px"><button class="btn primary" type="submit">' + t('field_submit') + '</button></div></form></div>' +
        '<div class="section-head"><h2>' + t('field_reports') + '</h2></div><div class="card">' + list + '</div>';
    });
  };

  pages.cases = function () {
    if (role() === 'owner') return ownerReadOnly('cases');
    return sb.from('cases').select('id,ref,type,status,description,created_at').order('created_at', { ascending: false }).limit(100).then(function (r) {
      failIf(r);
      var canAdv = CAN_ADVANCE_CASE.indexOf(role()) >= 0;
      S.caseList = (r.data || []).map(function (c) { return { id: c.id, ref: c.ref }; });
      var cf = S.caseFilter || { q: '', status: '', type: '' }, qn = cf.q.toLowerCase();
      var all = r.data || [];
      var shown = all.filter(function (c) {
        return (!cf.status || c.status === cf.status) && (!cf.type || c.type === cf.type) &&
          (!qn || String(c.ref).toLowerCase().indexOf(qn) >= 0 || String(c.description || '').toLowerCase().indexOf(qn) >= 0);
      });
      var filt = '<form data-form="casefilter" class="card"><div class="grid">' +
        '<div><label for="cfQ">' + t('cf_search') + '</label><input id="cfQ" name="q" maxlength="80" value="' + esc(cf.q) + '"></div>' +
        '<div><label for="cfS">' + t('th_status') + '</label><select id="cfS" name="status"><option value="">' + t('cf_all') + '</option>' + CASE_STATUS.map(function (s) { return '<option value="' + s + '"' + (cf.status === s ? ' selected' : '') + '>' + t('st_' + s) + '</option>'; }).join('') + '</select></div>' +
        '<div><label for="cfT">' + t('th_type') + '</label><select id="cfT" name="type"><option value="">' + t('cf_all') + '</option>' + CASE_TYPES.map(function (s) { return '<option value="' + s + '"' + (cf.type === s ? ' selected' : '') + '>' + t('type_' + s) + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="actions" style="margin-top:10px"><button class="btn primary" type="submit">' + t('cf_apply') + '</button> <button class="btn" type="button" data-action="cfreset">' + t('cf_reset') + '</button> <span class="muted">' + shown.length + ' / ' + all.length + '</span></div></form>';
      var rows = shown.map(function (c) {
        var next = CASE_STATUS.indexOf(c.status) < CASE_STATUS.length - 1;
        var det = '<button class="btn" data-action="casedetail" data-id="' + esc(c.id) + '">' + t('cd_btn') + '</button> ';
        var act = det + (canAdv && next ? '<button class="btn" data-action="advance" data-id="' + esc(c.id) + '" data-status="' + esc(c.status) + '">' + t('advance') + '</button>' : '');
        return '<tr><td>' + esc(c.ref) + '</td><td>' + t('type_' + c.type) + '</td><td>' + statusPill(c.status) + '</td><td>' + esc(c.description) + '</td><td>' + esc(fmtDate(c.created_at)) + '</td><td>' + act + '</td></tr>';
      }).join('');
      var btn = CAN_CREATE_CASE.indexOf(role()) >= 0 ? '<button class="btn primary" data-action="newcase">' + t('new_case') + '</button>' : '';
      return '<div class="notice">' + t('cases_notice') + '</div><div class="section-head"><h2>Case Center</h2>' + btn + '</div>' + filt + '<div class="card">' +
        table([t('th_ref'), t('th_type'), t('th_status'), t('th_desc'), t('th_created'), t('th_action')], rows, t('empty_cases')) + '</div>';
    });
  };

  pages.agents = function () {
    if (role() === 'owner') return ownerReadOnly('agents');
    return sb.from('agents').select('id,name,busy,tasks').order('name').then(function (r) {
      failIf(r);
      var canTog = CAN_TOGGLE_AGENT.indexOf(role()) >= 0;
      var rows = (r.data || []).map(function (a) {
        var pill = a.busy ? '<span class="pill yellow">' + t('av_busy') + '</span>' : '<span class="pill green">' + t('av_available') + '</span>';
        var act = canTog ? '<button class="btn" data-action="toggleagent" data-id="' + esc(a.id) + '" data-busy="' + (a.busy ? '1' : '0') + '">' + t('toggle') + '</button>' : '<span class="muted">—</span>';
        return '<tr><td>' + esc(a.name) + '</td><td>' + pill + '</td><td>' + a.tasks + '</td><td>' + act + '</td></tr>';
      }).join('');
      return '<div class="card"><h2>Agent Center</h2><p class="muted">' + t('agents_text') + '</p>' + table([t('th_agent'), t('th_avail'), t('th_tasks'), t('th_action')], rows, t('no_activity')) + '</div>';
    });
  };

  pages.access = function () {
    var roles = visibleRoles().map(function (r) { return '<li><strong>' + t('role_' + r) + ':</strong> ' + t('rd_' + r) + '</li>'; }).join('');
    var head = ['Module'].concat(visibleRoles().map(function (r) { return t('role_' + r); }));
    var rows = visiblePages(ALL_PAGES).map(function (p) {
      return '<tr><td>' + NAMES[p] + '</td>' + visibleRoles().map(function (r) { return ROLE_PAGES[r].indexOf(p) >= 0 ? '<td class="check">✓</td>' : '<td class="dash">—</td>'; }).join('') + '</tr>';
    }).join('');
    var hint = role() === 'owner' ? '<p class="hint">' + t('ow_manage_hint') + '</p>' : '';
    return Promise.resolve('<div class="card"><h2>Access Control</h2><p class="muted">' + t('access_text') + '</p><ul>' + roles + '</ul><h3>' + t('access_matrix') + '</h3>' +
      table(head, rows, '') + hint + '<div class="notice">' + t('access_notice') + '</div></div>');
  };

  var AUDIT_GROUPS = {
    login: ['login', 'logout', 'code_redeem', 'denied'],
    admin: ['code_create', 'code_revoke', 'code_redeem', 'owner_access', 'export', 'location_settings', 'location_view', 'assign', 'profile_update']
  };
  pages.audit = function () {
    return sb.from('audit_log').select('event,actor_label,result,detail,created_at').order('created_at', { ascending: false }).limit(300).then(function (r) {
      failIf(r); S.auditCache = r.data || [];
      var f = S.auditFilter || 'all';
      var list = f === 'all' ? S.auditCache : S.auditCache.filter(function (e) { return AUDIT_GROUPS[f].indexOf(e.event) >= 0; });
      var exp = (role() === 'owner' || role() === 'central') ? '<button class="btn" data-action="export">' + t('export_csv') + '</button>' : '';
      var tabs = '<div class="tabs">' + ['all', 'login', 'admin'].map(function (k) { return '<button type="button" data-action="auditfilter" data-f="' + k + '" class="' + (k === f ? 'active' : '') + '">' + t('aud_' + k) + '</button>'; }).join('') + '</div>';
      return '<div class="card"><div class="section-head" style="margin-top:0"><h2>Audit &amp; Reports</h2>' + exp + '</div><p class="muted">' + t('audit_text') + '</p>' + tabs +
        table([t('th_event'), t('th_actor'), t('th_result'), t('th_date')], auditRows(list, true), t('no_activity')) + '<div class="notice">' + t('audit_note') + '</div></div>';
    });
  };

  pages.stats = function () {
    var days = S.statsDays || 30;
    return sb.rpc('org_stats', { p_days: days }).then(function (r) {
      failIf(r); var o = r.data || {};
      function m(k, v) { return '<div class="card"><div class="metric-label">' + t(k) + '</div><div class="metric">' + esc(v) + '</div></div>'; }
      var tabs = '<div class="tabs">' + [7, 30, 90].map(function (d) { return '<button type="button" data-action="statsdays" data-d="' + d + '" class="' + (d === days ? 'active' : '') + '">' + d + ' ' + t('st_days') + '</button>'; }).join('') + '</div>';
      return '<div class="notice">' + t('st_notice') + '</div>' + tabs + '<div class="grid">' +
        m('st_cases', o.cases_total) + m('st_pending', o.cases_pending) + m('st_review', o.cases_review) + m('st_closed', o.cases_closed) +
        m('st_reports', o.reports) + m('st_msgs', o.messages) + m('st_alerts', o.alerts_total) + m('st_backup', o.alerts_backup) +
        m('st_danger', o.alerts_danger) + m('st_resolved', o.alerts_resolved) + m('st_sharing', o.agents_sharing) + m('st_users', o.active_users) + '</div>';
    });
  };

  pages.cyber = function () {
    return sb.rpc('owner_security_overview').then(function (r) {
      failIf(r); var o = r.data || {}, db = o.db || {}, ac = o.accounts || {}, ax = o.access || {}, lk = o.leak || {};
      function pill(s) { return '<span class="pill ' + (s === 'real' ? 'green' : s === 'partial' ? 'yellow' : s === 'warn' ? 'red' : '') + '">' + t(s === 'warn' ? 'cy_warn' : 'cy_' + s) + '</span>'; }
      function row(k, v) { return '<tr><td>' + t(k) + '</td><td>' + esc(String(v)) + '</td></tr>'; }
      function card(title, st, rows, note, flag) {
        return '<div class="card" style="min-width:0"><div class="section-head" style="margin:0 0 8px"><h2 style="font-size:16px">' + t(title) + '</h2>' + pill(flag ? 'warn' : st) + '</div>' +
          (rows ? '<div style="overflow-x:auto"><table>' + rows + '</table></div>' : '') + (flag ? '<div class="notice">' + t(flag) + '</div>' : '') + '<p class="muted" style="margin-top:8px">' + note + '</p></div>';
      }
      function yn(b) { return t(b ? 'cy_yes' : 'cy_no'); }
      var dbBad = db.rls_on < db.tables || !db.audit_append_only;
      var links = ' <a href="https://www.githubstatus.com" target="_blank" rel="noopener">GitHub</a> · <a href="https://status.supabase.com" target="_blank" rel="noopener">Supabase</a>';
      function ext(title, k) { return card(title, 'none', '', t(k) + '<br>' + t('cy_ext_note') + links); }
      return '<div class="notice">' + t('cy_notice') + '</div>' +
        '<p class="muted">' + t('cy_checked') + ': ' + esc(fmtDate(o.checked_at)) + ' <button class="btn" data-action="go" data-page="cyber">' + t('cy_refresh') + '</button></p><div class="grid">' +
        card('cy_account', 'real', row('cy_users', ac.active + '/' + ac.users) + row('cy_codes', ac.codes_open) + row('cy_logins', ac.logins_24h) + row('cy_failed', ac.failed_codes_24h + ' / ' + ac.failed_codes_7d), t('cy_acc_note'), ac.failed_codes_24h >= 10 ? 'cy_flag_fail' : '') +
        card('cy_access', 'real', row('cy_denied', ax.denied_24h + ' / ' + ax.denied_7d) + row('cy_ownreads', ax.owner_reads_24h) + row('cy_roles', ax.role_changes_7d), t('cy_acc_note'), '') +
        card('cy_db', 'partial', row('cy_rls', db.rls_on + '/' + db.tables) + row('cy_append', yn(db.audit_append_only)) + row('cy_rl', (db.rate_limits || []).length), t('cy_db_note'), dbBad ? 'cy_flag_db' : '') +
        card('cy_leak', 'partial', row('cy_exports', lk.exports_24h + ' / ' + lk.exports_7d) + row('cy_views', lk.case_views_24h), t('cy_leak_note'), lk.exports_24h >= 3 ? 'cy_flag_exp' : '') +
        ext('cy_ddos', 'cy_ext_ddos') + ext('cy_net', 'cy_ext_net') + ext('cy_ransom', 'cy_ext_ransom') + ext('cy_zero', 'cy_ext_zero') + '</div>';
    });
  };

  pages.network = function () {
    if (role() === 'owner') return ownerReadOnly('messages');
    var ro = visibleRoles().filter(function (r) { return r !== role(); }).map(function (r) { return '<option value="' + r + '">' + t('role_' + r) + '</option>'; }).join('');
    return sb.from('messages').select('from_label,body,created_at').eq('to_role', role()).order('created_at', { ascending: false }).limit(50).then(function (r) {
      failIf(r);
      var list = (r.data || []).length ? r.data.map(function (m) { return '<div class="msg"><small>' + t('net_from') + ': ' + esc(m.from_label) + ' · ' + esc(fmtDate(m.created_at)) + '</small>' + esc(m.body) + '</div>'; }).join('') : '<p class="muted">' + t('net_empty') + '</p>';
      return '<div class="card"><h2>DC Network</h2><p class="muted">' + t('net_text') + '</p><div class="notice">' + t('net_notice') + '</div>' +
        '<form data-form="msg"><label for="netTo">' + t('net_to') + '</label><select id="netTo" name="to">' + ro + '</select>' +
        '<label for="netMsg">' + t('net_msg') + '</label><textarea id="netMsg" name="text" maxlength="500"></textarea><p class="hint" id="netHint"></p>' +
        '<div class="actions" style="margin-top:10px"><button class="btn primary" type="submit">' + t('net_send') + '</button></div></form></div>' +
        '<div class="section-head"><h2>' + t('net_inbox') + '</h2></div><div class="card">' + list + '</div>';
    });
  };

  pages.assistant = function () {
    var bubbles = ['<div class="bubble bot">' + esc(t('asst_hello')) + '</div>'].concat(S.chat.map(function (m) { return '<div class="bubble ' + m.who + '">' + esc(m.text) + '</div>'; })).join('');
    var qs = [1, 2, 3, 4, 5].map(function (i) { return '<button class="btn q-btn" data-action="ask" data-q="' + esc(t('asst_q' + i)) + '">' + esc(t('asst_q' + i)) + '</button>'; }).join('');
    return Promise.resolve('<div class="two"><div class="card"><h2>DC Assistant</h2><p class="muted">' + t('asst_text') + '</p><p class="hint">' + t('asst_demo') + '</p><div class="chat chat-box" id="chat">' + bubbles + '</div>' +
      '<form data-form="chat" class="chat-row"><input id="chatInput" name="q" autocomplete="off" maxlength="200" placeholder="' + esc(t('asst_ph')) + '"><button class="btn primary" type="submit">' + t('asst_send') + '</button></form></div>' +
      '<div class="card"><h3>' + t('asst_try') + '</h3>' + qs + '</div></div>');
  };

  function alertKind(k) { return t('al_kind_' + k); }
  function alertStatus(st) { return '<span class="pill ' + (st === 'new' ? 'red' : (st === 'ack' ? 'yellow' : 'green')) + '">' + t('al_st_' + st) + '</span>'; }
  function mapLink(a) { return (a.lat != null && a.lng != null) ? ' <a href="https://www.openstreetmap.org/?mlat=' + encodeURIComponent(a.lat) + '&mlon=' + encodeURIComponent(a.lng) + '#map=17/' + encodeURIComponent(a.lat) + '/' + encodeURIComponent(a.lng) + '" target="_blank" rel="noopener">' + t('al_loc') + '</a>' : ''; }

  function ageLabel(ts) {
    var min = Math.max(0, Math.round((Date.now() - new Date(ts).getTime()) / 60000));
    return min < 1 ? t('loc_now') : (min < 60 ? min + ' min' : Math.round(min / 60) + ' h');
  }
  function locationSection() {
    return sb.rpc('list_agent_locations').then(function (r) {
      var head = '<div class="section-head"><h2>' + t('loc_title') + '</h2><button class="btn" data-action="locrefresh">' + t('loc_refresh') + '</button></div>';
      if (r.error) return head + '<div class="card"><p class="muted">' + t('loc_forbidden') + '</p></div>';
      var rows = (r.data || []).map(function (l) {
        var stale = (Date.now() - new Date(l.updated_at).getTime()) > 10 * 60000;
        return '<tr><td>' + esc(l.display_name || '—') + '</td><td>' + t('role_' + l.role) + '</td><td>' + esc(ageLabel(l.updated_at)) + (stale ? ' <span class="pill yellow">' + t('loc_old') + '</span>' : '') +
          '</td><td><a href="https://www.openstreetmap.org/?mlat=' + encodeURIComponent(l.lat) + '&mlon=' + encodeURIComponent(l.lng) + '#map=17/' + encodeURIComponent(l.lat) + '/' + encodeURIComponent(l.lng) + '" target="_blank" rel="noopener">' + t('al_loc') + '</a></td></tr>';
      }).join('');
      return sb.rpc('list_checkins').then(function (k) {
        var krows = ((k && k.data) || []).map(function (x) { return '<tr><td>' + esc(x.display_name || '—') + '</td><td>' + esc(ageLabel(x.checked_at)) + '</td></tr>'; }).join('');
        return head + '<div class="card"><p class="muted">' + t('loc_note') + '</p>' + table([t('th_agent'), t('th_role'), t('loc_updated'), t('loc_pos')], rows, t('loc_none')) + '</div>' +
          '<div class="section-head"><h2>' + t('ck_title') + '</h2></div><div class="card">' + table([t('th_agent'), t('loc_updated')], krows, t('ck_none')) + '</div>';
      });
    });
  }
  var agentsBase = pages.agents;
  pages.agents = function () {
    if (role() === 'field') return agentsBase();
    return Promise.all([agentsBase(), locationSection()]).then(function (v) { return v[0] + v[1]; });
  };

  // ----- Pataj pozisyon (ajan Field, pa chwa) -----
  function sendPosition() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(function (p) {
      sb.rpc('set_my_location', { p_lat: p.coords.latitude, p_lng: p.coords.longitude, p_acc: p.coords.accuracy || null }).then(function (r) {
        if (!r.error) { S.lastLoc = Date.now(); var el = $('#locLast'); if (el) el.textContent = fmtDate(S.lastLoc); }
      });
    }, function () {}, { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
  }
  function startSharing() {
    if (!navigator.geolocation) { alert(t('loc_nogps')); return; }
    sb.rpc('set_location_sharing', { p_on: true }).then(function (r) {
      if (r.error) { alert(t('save_fail') + r.error.message); return; }
      S.sharing = true; sendPosition();
      clearInterval(S.locTimer); S.locTimer = setInterval(sendPosition, 60000);
      render();
    });
  }
  function stopSharing(quiet) {
    clearInterval(S.locTimer); S.locTimer = null;
    if (!S.sharing) return Promise.resolve();
    S.sharing = false;
    return sb.rpc('set_location_sharing', { p_on: false }).then(function () { if (!quiet) render(); }, function () {});
  }

  // ----- Notifikasyon push (responsab yo, pa chwa) -----
  function pushSupported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function b64ToU8(b) { b = b.replace(/-/g, '+').replace(/_/g, '/'); b += '==='.slice((b.length + 3) % 4); var raw = atob(b), out = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return out; }
  function currentSub() {
    if (!pushSupported()) return Promise.resolve(null);
    return navigator.serviceWorker.getRegistration('sw.js').then(function (reg) { return reg ? reg.pushManager.getSubscription() : null; }).catch(function () { return null; });
  }
  function refreshPushCard() {
    var el = $('#pushCard'); if (!el) return;
    if (!pushSupported()) { el.innerHTML = '<p class="muted">' + t('pu_unsupported') + '</p>'; return; }
    currentSub().then(function (sub) {
      var denied = window.Notification && Notification.permission === 'denied';
      el.innerHTML = '<p class="muted">' + t('pu_text') + '</p>' + (denied ? '<p class="hint">' + t('pu_denied') + '</p>' :
        (sub ? '<p>' + t('pu_on') + '</p><div class="actions"><button class="btn" data-action="pushoff">' + t('pu_btn_off') + '</button></div>'
             : '<p class="muted">' + t('pu_off') + '</p><div class="actions"><button class="btn primary" data-action="pushon">' + t('pu_btn_on') + '</button></div>')) + '<p class="hint" id="puMsg"></p>';
    });
  }
  function enablePush() {
    var msg = function (k) { var m = $('#puMsg'); if (m) m.textContent = t(k); };
    Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') { msg('pu_denied'); return; }
      return navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
        return sb.rpc('push_public_key').then(function (k) {
          if (k.error || !k.data) throw new Error('nokey');
          return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(k.data) });
        });
      }).then(function (sub) {
        var j = sub.toJSON();
        return sb.rpc('save_push_subscription', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
      }).then(function (r) { if (r && r.error) throw r.error; refreshPushCard(); });
    }).catch(function () { msg('pu_err'); });
  }
  function disablePush(quiet) {
    return currentSub().then(function (sub) {
      if (!sub) return;
      var ep = sub.endpoint;
      return sub.unsubscribe().then(function () { return sb.rpc('delete_push_subscription', { p_endpoint: ep }); });
    }).then(function () { if (!quiet) refreshPushCard(); }, function () {});
  }

  pages.alerts = function () {
    if (role() === 'owner') return ownerReadOnly('alerts');
    return sb.from('alerts').select('id,kind,note,lat,lng,status,author,created_at').order('created_at', { ascending: false }).limit(100).then(function (r) {
      failIf(r);
      var rows = (r.data || []).map(function (a) {
        var act = a.status === 'new' ? '<button class="btn primary" data-action="alertset" data-id="' + esc(a.id) + '" data-status="ack">' + t('al_btn_ack') + '</button>'
          : (a.status === 'ack' ? '<button class="btn" data-action="alertset" data-id="' + esc(a.id) + '" data-status="resolved">' + t('al_btn_resolve') + '</button>' : '<span class="muted">—</span>');
        return '<tr><td>' + alertStatus(a.status) + '</td><td>' + alertKind(a.kind) + '</td><td>' + esc(a.author || '—') + '</td><td>' + esc(a.note || '—') + mapLink(a) + '</td><td>' + esc(fmtDate(a.created_at)) + '</td><td>' + act + '</td></tr>';
      }).join('');
      return '<div class="notice">' + t('al_notice_resp') + '</div><div class="card"><h3>' + t('pu_title') + '</h3><div id="pushCard"></div></div><div class="card" style="margin-top:14px"><h2>DC Alert</h2>' +
        table([t('th_status'), t('th_type'), t('th_author'), t('al_note'), t('th_date'), t('th_action')], rows, t('al_none')) + '</div>';
    });
  };

  // ----- Bannyè alèt (responsab yo) -----
  function setBanner() {
    var el = $('#alertBanner'); if (!el) return;
    var n = S.alertCount || 0;
    el.hidden = n <= 0;
    el.innerHTML = n > 0 ? '<button data-action="go" data-page="alerts">' + esc(t('al_banner').replace('{n}', n)) + '</button>' : '';
  }
  function pollAlerts() {
    if (!S.user || !isActive() || ['central', 'department', 'station'].indexOf(role()) < 0 || !navigator.onLine) return;
    sb.from('alerts').select('id', { count: 'exact', head: true }).eq('status', 'new').then(function (r) {
      if (r.error) return;
      var n = r.count || 0;
      if (n > (S.alertCount || 0)) { try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {} }
      S.alertCount = n; setBanner();
    }, function () {});
  }
  setInterval(pollAlerts, 15000);

  pages.health = function () {
    function row(label, val, cls) { return '<tr><td>' + label + '</td><td><span class="pill ' + (cls || '') + '">' + val + '</span></td></tr>'; }
    return sb.from('organizations').select('id', { head: true, count: 'exact' }).then(function (r) {
      var ok = !r.error;
      return '<div class="card"><h2>System Health</h2><p class="muted">' + t('hlth_text') + '</p><table><tbody>' +
        row(t('hlth_backend'), ok ? t('hlth_none') : t('hlth_fail'), ok ? 'green' : 'red') +
        row(t('hlth_online'), navigator.onLine ? t('hlth_yes') : t('hlth_no'), navigator.onLine ? 'green' : 'yellow') +
        row(t('hlth_lang'), S.lang.toUpperCase(), '') + row(t('hlth_version'), esc(VERSION), '') + '</tbody></table></div>' +
        '<div class="card" style="margin-top:14px"><h3>' + t('diag_title') + '</h3><div class="actions"><button class="btn" data-action="diagrun">' + t('diag_run') + '</button></div>' +
        '<div id="diagOut" style="margin-top:12px"></div><p class="hint">' + t('diag_note') + '</p></div>';
    });
  };

  function runDiagnostics() {
    var out = $('#diagOut'); if (!out) return;
    out.innerHTML = '<p class="muted">' + t('loading') + '</p>';
    if (!window.DCHealthDiagnostics) { out.innerHTML = '<p class="muted">' + t('diag_unknown') + '</p>'; return; }
    window.DCHealthDiagnostics.run(t).then(function (list) {
      out.innerHTML = '<table><tbody>' + list.map(function (x) {
        var label = x.ok === true ? t('diag_ready') : (x.ok === false ? t('diag_failed') : t('diag_unknown'));
        return '<tr><td>' + esc(x.name) + '</td><td><span class="pill ' + (x.ok === true ? 'green' : (x.ok === false ? 'red' : 'yellow')) + '">' + label + '</span></td></tr>';
      }).join('') + '</tbody></table>';
    });
  }

  // ---------- Paj piblik + koneksyon ----------
  function langSwitch() {
    return '<div class="langsw">' + LANGS.map(function (l) { return '<button data-action="lang" data-lang="' + l + '" class="' + (l === S.lang ? 'active' : '') + '">' + l.toUpperCase() + '</button>'; }).join('') + '</div>';
  }
  function brand() { return '<div class="brand"><div class="logo">DC</div><div><strong>DC SECURITY SYSTEMS</strong><small>Detection &amp; Control</small></div></div>'; }

  function publicView() {
    return '<div class="pub pub-min" id="pubTop"><header class="pub-top">' + brand() + '</header></div>' +
      '<nav class="pubbar" aria-label="DC">' +
      '<button data-action="openlogin" data-tab="activate"><span>✦</span>' + t('btn_activate') + '</button>' +
      '<button class="primary" data-action="openlogin" data-tab="signin"><span>🔑</span>' + t('btn_login') + '</button></nav>';
  }

  function loginModal(msg) {
    var act = S.loginTab === 'activate';
    var tabs = '<div class="tabs"><button type="button" data-action="logintab" data-tab="signin" class="' + (act ? '' : 'active') + '">' + t('lg_tab_in') + '</button>' +
      '<button type="button" data-action="logintab" data-tab="activate" class="' + (act ? 'active' : '') + '">' + t('lg_tab_act') + '</button></div>';
    var form;
    if (!act) {
      form = '<form data-form="signin"><label for="lgCode">' + t('lg_id') + '</label><input id="lgCode" name="code" maxlength="80" autocapitalize="none" autocomplete="username" spellcheck="false" placeholder="' + esc(t('lg_code_hint')) + '">' +
        '<label for="lgPass">' + t('lg_pass') + '</label><input id="lgPass" name="password" type="password" autocomplete="current-password">' +
        '<p class="hint" id="lgMsg">' + esc(msg || '') + '</p><div class="actions" style="margin-top:10px"><button class="btn" type="button" data-action="closemodal">' + t('lg_close') + '</button><button class="btn primary" type="submit">' + t('lg_btn_in') + '</button></div>' +
        '<p class="hint">' + t('lg_forgot') + '</p><p class="hint"><a href="#" data-action="openrecover">' + t('lg_forgot_link') + '</a></p></form>';
    } else {
      form = '<form data-form="activate"><label for="lgCode">' + t('lg_code') + '</label><input id="lgCode" name="code" maxlength="16" autocapitalize="characters" autocomplete="username" spellcheck="false" placeholder="' + esc(t('lg_code_hint')) + '">' +
        '<label for="lgName">' + t('lg_name') + '</label><input id="lgName" name="name" maxlength="60" autocomplete="name">' +
        '<label for="lgEmail">' + t('lg_email') + '</label><input id="lgEmail" name="email" type="email" maxlength="120" autocomplete="email" spellcheck="false">' +
        '<label for="lgPass">' + t('lg_pass_new') + '</label><input id="lgPass" name="password" type="password" autocomplete="new-password">' +
        '<label for="lgPass2">' + t('lg_pass2') + '</label><input id="lgPass2" name="password2" type="password" autocomplete="new-password">' +
        '<p class="hint" id="lgMsg">' + esc(msg || '') + '</p><div class="actions" style="margin-top:10px"><button class="btn" type="button" data-action="closemodal">' + t('lg_close') + '</button><button class="btn primary" type="submit">' + t('lg_btn_act') + '</button></div></form>';
    }
    return '<div class="modal" role="dialog" aria-modal="true">' + langSwitch() + '<h2>' + t(act ? 'lg_title_act' : 'lg_title_in') + '</h2>' + tabs + form + '<p class="hint">' + t('pub_notice') + '</p></div>';
  }
  function openLogin(tab) {
    S.loginTab = tab === 'activate' ? 'activate' : 'signin';
    var m = $('#modal'); m.innerHTML = loginModal(''); m.hidden = false;
    var c = $('#lgCode'); if (c) c.focus();
  }
  function recoverModal() {
    var m = $('#modal');
    m.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><h2>' + t('rec_title') + '</h2><p class="muted">' + t('rec_text') + '</p>' +
      '<form data-form="recover"><label for="recEmail">Email</label><input id="recEmail" name="email" type="email" autocomplete="email" maxlength="120">' +
      '<p class="hint" id="lgMsg"></p><div class="actions"><button class="btn" type="button" data-action="closemodal">' + t('lg_close') + '</button><button class="btn primary" type="submit">' + t('rec_send') + '</button></div></form></div>';
    m.hidden = false; var i = $('#recEmail'); if (i) i.focus();
  }
  function newPassModal() {
    var m = $('#modal');
    m.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><h2>' + t('rec_new_title') + '</h2>' +
      '<form data-form="newpass"><label for="npPass">' + t('lg_pass_new') + '</label><input id="npPass" name="password" type="password" autocomplete="new-password">' +
      '<label for="npPass2">' + t('lg_pass2') + '</label><input id="npPass2" name="password2" type="password" autocomplete="new-password">' +
      '<p class="hint" id="lgMsg"></p><div class="actions"><button class="btn primary" type="submit">' + t('rec_new_btn') + '</button></div></form></div>';
    m.hidden = false; var i = $('#npPass'); if (i) i.focus();
  }
  function setLoginMsg(txt) { var el = $('#lgMsg'); if (el) el.textContent = txt; }

  function resetSharing() { if (role() === 'field' && isActive()) sb.rpc('set_location_sharing', { p_on: false }).then(function () {}, function () {}); }
  function afterLogin() {
    return loadProfile().then(function () {
      resetSharing();
      closeModal();
      if (isActive()) {
        audit('login', 'ok', '');
        S.page = HOME[role()] || 'dashboard';
        S.welcome = { name: userLabel(), role: role() };
      }
      render();
    });
  }
  function signIn(loginId, pass) {
    return sb.auth.signInWithPassword({ email: loginId, password: pass }).then(function (r) {
      if (r.error || !r.data || !r.data.session) { setLoginMsg(t('lg_err_login')); return false; }
      S.user = r.data.session.user;
      return afterLogin().then(function () { return true; });
    });
  }

  function pendingView() {
    return '<div class="login"><div class="login-card">' + brand() + langSwitch() + '<h1>' + t('pend_title') + '</h1><p class="muted">' + t('pend_text') + '</p>' +
      '<div class="actions" style="margin-top:14px"><button class="btn primary" data-action="recheck">' + t('pend_check') + '</button><button class="btn" data-action="logout">' + t('logout') + '</button></div></div></div>';
  }

  // ---------- Koòdone prensipal ----------
  function navBtn(p) { return '<button class="' + (p === S.page ? 'active' : '') + '" data-action="go" data-page="' + p + '">' + ICONS[p] + '  ' + NAMES[p] + '</button>'; }
  function appView() {
    if (allowedPages().indexOf(S.page) < 0) S.page = 'dashboard';
    var ws = WS_PAGES.filter(can).map(navBtn).join('');
    var ops = OPS_PAGES.filter(can).map(navBtn).join('');
    var mobile = allowedPages().map(function (p) { return '<button class="' + (p === S.page ? 'active' : '') + '" data-action="go" data-page="' + p + '"><span>' + ICONS[p] + '</span>' + NAMES[p].replace('DC ', '') + '</button>'; }).join('');
    return '<div class="app"><aside class="side">' + brand() +
      '<div class="nav-label">' + t('nav_ws') + '</div><nav class="nav">' + ws + '<div class="nav-label">' + t('nav_ops') + '</div>' + ops + '</nav><div class="side-note">' + t('side_note') + '</div></aside><main><div id="alertBanner" class="alertbar" hidden></div>' +
      '<div class="top"><div><div class="eyebrow">DC Security Systems</div><h1>' + NAMES[S.page] + '</h1><p class="sub">' + t('sub_' + S.page) + '</p></div>' +
      '<div class="top-right">' + langSwitch() + '<div class="userchip">' + t('signed_as') + '<strong>' + esc(userLabel()) + ' · ' + t('role_' + role()) + '</strong></div>' +
      '<button class="btn" data-action="logout">' + t('logout') + '</button><div class="status">' + t('demo_badge') + '</div></div></div>' +
      '<section class="page active" id="body"><p class="muted">' + t('loading') + '</p></section></main></div><nav class="mobilebar">' + mobile + '</nav>';
  }
  function welcomeHtml() {
    if (!S.welcome) return '';
    return '<div class="welcome"><div><strong>' + esc(t('welcome_t') + S.welcome.name) + '</strong><br>' + esc(t('welcome_p').replace('{role}', t('role_' + S.welcome.role))) + ' ' + esc(t('rd_' + S.welcome.role)) + '</div>' +
      '<button class="btn" data-action="dismisswelcome">' + t('welcome_ok') + '</button></div>';
  }

  function render(focusSel) {
    document.documentElement.lang = S.lang;
    var root = $('#root');
    if (S.booting) { root.innerHTML = '<div class="login"><p class="muted">' + t('loading') + '</p></div>'; return; }
    if (!S.user) { root.innerHTML = publicView(); var mm = $('#modal'); if (mm && !mm.hidden && mm.querySelector('[data-form=signin],[data-form=activate]')) mm.innerHTML = loginModal(''); return; }
    if (!isActive()) { root.innerHTML = pendingView(); return; }
    root.innerHTML = appView();
    var tok = ++S.tok;
    pages[S.page]().then(function (html) {
      if (tok !== S.tok) return;
      $('#body').innerHTML = welcomeHtml() + html; setBanner(); if ($('#pushCard')) refreshPushCard();
      var chat = $('#chat'); if (chat) chat.scrollTop = chat.scrollHeight;
      if (focusSel) { var el = $(focusSel); if (el) el.focus(); }
    }).catch(function (err) {
      if (tok !== S.tok) return;
      $('#body').innerHTML = '<div class="notice">' + esc(t('load_fail') + err.message) + '</div>';
      if (navigator.onLine) audit('error', 'error', String(err.message).slice(0, 150));
    });
  }
  function go(page) {
    if (ALL_PAGES.indexOf(page) < 0) return;
    if (!can(page)) { audit('denied', 'denied', NAMES[page]); alert(t('locked')); return; }
    S.page = page; render(); window.scrollTo(0, 0);
  }
  function loadProfile() {
    return sb.from('profiles').select('id,org_id,role,active,display_name,login_code,department_id,station_id').eq('id', S.user.id).maybeSingle().then(function (r) {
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
      '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="share" style="width:auto"> ' + t('cd_here') + '</label>' +
      '<p class="hint" id="cHint"></p><div class="actions"><button class="btn" type="button" data-action="closemodal">' + t('cancel') + '</button><button class="btn primary" type="submit">' + t('case_save') + '</button></div></form></div>';
    m.hidden = false; var d = $('#cDesc'); if (d) d.focus();
  }
  function openCaseDetail(id) {
    var m = $('#modal');
    m.innerHTML = '<div class="modal"><p class="muted">' + t('loading') + '</p></div>'; m.hidden = false;
    sb.rpc('case_view', { p_id: id }).then(function (r) {
      if (r.error || !r.data) { m.innerHTML = '<div class="modal"><div class="notice">' + esc(t('denied_server')) + '</div><div class="actions"><button class="btn" data-action="closemodal">' + t('lg_close') + '</button></div></div>'; return; }
      var c = r.data.case, ev = r.data.events || [], lk = r.data.links || [];
      var loc = (c.lat != null && c.lng != null) ? '<p><a href="https://www.openstreetmap.org/?mlat=' + encodeURIComponent(c.lat) + '&mlon=' + encodeURIComponent(c.lng) + '#map=17/' + encodeURIComponent(c.lat) + '/' + encodeURIComponent(c.lng) + '" target="_blank" rel="noopener">' + t('cd_place') + '</a></p>' : '';
      var hist = ev.map(function (e) { return '<div class="msg"><small>' + esc(fmtDate(e.at)) + ' · ' + esc(e.actor) + '</small>' + t('cd_a_' + e.action) + (e.detail ? ': ' + esc(e.detail) : '') + '</div>'; }).join('');
      var links = lk.length ? lk.map(function (l) { return '<div class="msg"><strong>' + esc(l.ref) + '</strong> · ' + statusPill(l.status) + '</div>'; }).join('') : '<p class="muted">' + t('cd_nolinks') + '</p>';
      var linkable = (S.caseList || []).filter(function (x) { return x.id !== c.id && !lk.some(function (l) { return l.id === x.id; }); });
      var canLink = ['central', 'department', 'station'].indexOf(role()) >= 0 && linkable.length;
      var form = canLink ? '<form data-form="caselink" data-case="' + esc(c.id) + '"><label for="clOther">' + t('cd_link_to') + '</label><select id="clOther" name="other">' + linkable.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.ref) + '</option>'; }).join('') + '</select><p class="hint" id="clMsg"></p><div class="actions" style="margin-top:8px"><button class="btn" type="submit">' + t('cd_link_btn') + '</button></div></form>' : '';
      m.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><h2>' + esc(c.ref) + ' · ' + t('type_' + c.type) + ' ' + statusPill(c.status) + '</h2>' +
        '<p>' + esc(c.description) + '</p>' + loc + '<p class="hint">' + t('cd_privacy') + '</p><h3>' + t('cd_hist') + '</h3>' + hist + '<h3>' + t('cd_links') + '</h3>' + links + form +
        '<div class="actions"><button class="btn" type="button" data-action="closemodal">' + t('lg_close') + '</button></div></div>';
    });
  }
  function closeModal() { var m = $('#modal'); m.hidden = true; m.innerHTML = ''; }

  // ---------- Asistan ----------
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function answer(q) {
    var names = allowedPages().filter(function (p) { return p !== 'dashboard'; }).map(function (p) { return NAMES[p]; });
    return window.DCAssistantKB ? window.DCAssistantKB.answer(q, S.lang, role(), names) : t('ans_default');
  }
  function ask(q) {
    q = String(q || '').trim(); if (!q) return;
    S.chat.push({ who: 'user', text: q }); S.chat.push({ who: 'bot', text: answer(q) }); render('#chatInput');
  }

  function csvCell(v) { var s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }
  function exportAudit() {
    var rows = [['date', 'event', 'actor', 'result', 'detail']].concat((S.auditCache || []).map(function (e) { return [e.created_at, evName(e.event), e.actor_label, e.result, e.detail]; }));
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
    if (a === 'scrolltop') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (a === 'scrollmodules') { var mo = $('#pubModules'); if (mo) mo.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (a === 'openlogin') { openLogin(el.dataset.tab); return; }
    if (a === 'logintab') { S.loginTab = el.dataset.tab === 'activate' ? 'activate' : 'signin'; $('#modal').innerHTML = loginModal(''); var c = $('#lgCode'); if (c) c.focus(); return; }
    if (a === 'closemodal') { closeModal(); return; }
    if (a === 'openrecover') { e.preventDefault(); recoverModal(); return; }
    if (a === 'copy') {
      var txt = el.dataset.text || '', done = function () { var o = el.textContent; el.textContent = t('ow_copied'); setTimeout(function () { el.textContent = o; }, 1500); };
      try { navigator.clipboard.writeText(txt).then(done, function () {}); } catch (x) {}
      return;
    }
    if (!S.user) return;
    if (a === 'logout') {
      audit('logout', 'ok', '');
      stopSharing(true);
      disablePush(true);
      setTimeout(function () { sb.auth.signOut().then(function () { S.user = null; S.profile = null; S.chat = []; S.page = 'dashboard'; S.welcome = null; S.newCode = null; render(); }); }, 250);
    }
    else if (a === 'recheck') { loadProfile().then(function () { render(); }); }
    else if (!isActive()) return;
    else if (a === 'go') go(el.dataset.page);
    else if (a === 'dismisswelcome') { S.welcome = null; var w = $('.welcome'); if (w) w.remove(); }
    else if (a === 'newcase') { if (CAN_CREATE_CASE.indexOf(role()) >= 0) openCaseModal(); }
    else if (a === 'advance') {
      var next = CASE_STATUS[CASE_STATUS.indexOf(el.dataset.status) + 1];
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
    else if (a === 'casedetail') openCaseDetail(el.dataset.id);
    else if (a === 'checkin') { sb.rpc('safety_checkin').then(function (r) { if (r.error) alert(t('save_fail') + r.error.message); else { S.lastCheckin = Date.now(); render(); } }); }
    else if (a === 'pushon') enablePush();
    else if (a === 'pushoff') disablePush(false);
    else if (a === 'locon') startSharing();
    else if (a === 'locoff') stopSharing(false);
    else if (a === 'locrefresh') render();
    else if (a === 'auditfilter') { if (['all', 'login', 'admin'].indexOf(el.dataset.f) >= 0) { S.auditFilter = el.dataset.f; render(); } }
    else if (a === 'statsdays') { var dd = parseInt(el.dataset.d, 10); if ([7, 30, 90].indexOf(dd) >= 0) { S.statsDays = dd; render(); } }
    else if (a === 'alertset') {
      var nst = el.dataset.status; if (['ack', 'resolved'].indexOf(nst) < 0) return;
      sb.from('alerts').update({ status: nst }).eq('id', el.dataset.id).select('id').then(function (r) {
        if (r.error || !(r.data && r.data.length)) { alert(t('denied_server')); audit('denied', 'denied', 'alert'); }
        pollAlerts(); render();
      });
    }
    else if (a === 'cfreset') { S.caseFilter = { q: '', status: '', type: '' }; render(); }
    else if (a === 'export') exportAudit();
    else if (a === 'ask') ask(el.dataset.q);
    else if (a === 'diagrun') runDiagnostics();
    else if (role() === 'owner') {
      if (a === 'revokecode') {
        sb.rpc('owner_revoke_code', { p_id: el.dataset.id }).then(function (r) { if (r.error) alert(t('save_fail') + r.error.message); render(); });
      }
      else if (a === 'resetuser') {
        sb.rpc('owner_create_reset', { p_user: el.dataset.id }).then(function (r) {
          if (r.error) { alert(t('save_fail') + r.error.message); return; }
          var u = S.ownerUsers[el.dataset.id] || {};
          S.newCode = { code: r.data, label: (u.display_name || '') + ' (' + t('ow_reset_tag') + ')' }; render(); window.scrollTo(0, 0);
        });
      }
      else if (a === 'orgowner') {
        sb.rpc('platform_create_owner_code', { p_org: el.dataset.org, p_name: '', p_days: 7 }).then(function (r) {
          if (r.error) { alert(t('save_fail') + r.error.message); return; }
          S.newCode = { code: r.data, label: 'Owner · ' + el.dataset.name }; render(); window.scrollTo(0, 0);
        });
      }
      else if (a === 'usersave') {
        var id = el.dataset.id, u = S.ownerUsers[id]; if (!u) return;
        var rs = document.querySelector('[data-user-role="' + id + '"]'), ac = document.querySelector('[data-user-active="' + id + '"]');
        if (!rs || ROLES.indexOf(rs.value) < 0) return;
        sb.rpc('admin_assign_profile', { p_user: id, p_role: rs.value, p_dept: u.department_id, p_station: u.station_id, p_active: !!(ac && ac.checked), p_name: null }).then(function (r) {
          if (r.error) alert(t('save_fail') + r.error.message);
          render();
        });
      }
      else if (a === 'ownerexport') {
        var em = $('#ownerExpMsg'); if (em) em.textContent = t('loading');
        var ks = ['cases', 'reports', 'messages', 'agents', 'alerts'];
        Promise.all(ks.map(function (k) { return sb.rpc('owner_read', { p_kind: k }); })).then(function (rs) {
          var out = { exported_at: new Date().toISOString(), data: {} }, bad = null;
          rs.forEach(function (r, i) { if (r.error) bad = r.error; else out.data[ks[i]] = r.data || []; });
          if (bad) { if (em) em.textContent = t('load_fail') + bad.message; return; }
          var a2 = document.createElement('a');
          a2.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }));
          a2.download = 'dc-backup-' + out.exported_at.slice(0, 10) + '.json'; document.body.appendChild(a2); a2.click(); a2.remove();
          if (em) em.textContent = t('ow_export_ok');
          audit('export', 'ok', 'owner_backup');
        });
      }
      else if (a === 'ownerread') {
        var kind = el.dataset.kind, box = $('#ownerData'); if (!box) return;
        box.innerHTML = '<p class="muted">' + t('loading') + '</p>';
        sb.rpc('owner_read', { p_kind: kind }).then(function (r) {
          if (r.error) { box.innerHTML = '<div class="notice">' + esc(t('load_fail') + r.error.message) + '</div>'; return; }
          box.innerHTML = ownerTable(kind, r.data || []);
        });
      }
    }
  });
  document.addEventListener('click', function (e) { var m = $('#modal'); if (m && !m.hidden && e.target === m) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  document.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-form]'); if (!f) return;
    e.preventDefault();
    var kind = f.dataset.form, fd = new FormData(f);

    if (kind === 'signin') {
      var raw = String(fd.get('code') || '').trim(), pass = String(fd.get('password') || '');
      if (raw.length < 6 || !pass) { setLoginMsg(t('lg_need')); return; }
      if (S.busy) return; S.busy = true; setLoginMsg(t('loading'));
      signIn(toId(raw), pass).then(function () { S.busy = false; }, function () { S.busy = false; setLoginMsg(t('lg_err_login')); });
      return;
    }
    if (kind === 'activate') {
      var c2 = normCode(fd.get('code')), p1 = String(fd.get('password') || ''), p2 = String(fd.get('password2') || '');
      if (c2.length < 6) { setLoginMsg(t('lg_need')); return; }
      if (p1.length < 8 || p1.length > 72) { setLoginMsg(t('lg_err_weak')); return; }
      if (p1 !== p2) { setLoginMsg(t('lg_err_match')); return; }
      var em = String(fd.get('email') || '').trim().toLowerCase();
      if (em && !isEmail(em)) { setLoginMsg(t('lg_err_email')); return; }
      if (S.busy) return; S.busy = true; setLoginMsg(t('loading'));
      sb.functions.invoke('redeem-code', { body: { code: c2, password: p1, name: String(fd.get('name') || '').trim(), email: em } }).then(function (r) {
        var d = r.data;
        if (r.error && !d) { S.busy = false; setLoginMsg(t('lg_err_server')); return; }
        if (!d || !d.ok) {
          S.busy = false;
          var map = { invalid_code: 'lg_err_invalid', weak_password: 'lg_err_weak', too_many_attempts: 'lg_err_many', invalid_email: 'lg_err_email' };
          setLoginMsg(t(map[d && d.error] || 'lg_err_server')); return;
        }
        return signIn(d.login_id || toEmail(d.login_code), p1).then(function () { S.busy = false; });
      }, function () { S.busy = false; setLoginMsg(t('lg_err_server')); });
      return;
    }
    if (kind === 'recover') {
      var re = String(fd.get('email') || '').trim().toLowerCase();
      if (!isEmail(re)) { setLoginMsg(t('lg_err_email')); return; }
      setLoginMsg(t('loading'));
      sb.auth.resetPasswordForEmail(re, { redirectTo: location.origin + location.pathname }).then(function (r) { setLoginMsg(r.error ? t('rec_err') : t('rec_sent')); }, function () { setLoginMsg(t('rec_err')); });
      return;
    }
    if (kind === 'newpass') {
      var n1 = String(fd.get('password') || ''), n2 = String(fd.get('password2') || '');
      if (n1.length < 8 || n1.length > 72) { setLoginMsg(t('lg_err_weak')); return; }
      if (n1 !== n2) { setLoginMsg(t('lg_err_match')); return; }
      sb.auth.updateUser({ password: n1 }).then(function (r) {
        if (r.error) { setLoginMsg(t('rec_err')); return; }
        S.user = r.data.user; try { history.replaceState(null, '', location.pathname); } catch (x) {}
        afterLogin();
      });
      return;
    }
    if (!S.user || !isActive()) return;
    if (kind === 'chat') { ask(fd.get('q')); return; }
    if (kind === 'caselink') {
      var cid = f.dataset.case, other = String(fd.get('other') || '');
      if (!cid || !other) return;
      sb.from('case_links').insert({ case_a: cid, case_b: other }).then(function (r) {
        if (r.error) { msgErr($('#clMsg'), t('save_fail'), r.error); return; }
        openCaseDetail(cid);
      });
      return;
    }
    if (kind === 'alert') {
      var ak = String(fd.get('kind')); if (['backup', 'danger'].indexOf(ak) < 0) return;
      var anote = String(fd.get('note') || '').trim().slice(0, 300), share = !!fd.get('share');
      var btn = f.querySelector('button[type=submit]'); if (btn) btn.disabled = true;
      var amsg = $('#alMsg'); if (amsg) amsg.textContent = t('loading');
      var send = function (lat, lng) {
        sb.from('alerts').insert({ kind: ak, note: anote, lat: lat, lng: lng }).then(function (r) {
          if (r.error) { if (btn) btn.disabled = false; msgErr($('#alMsg'), t('al_err'), r.error); return; }
          S.alertSent = true; render();
        });
      };
      if (share && navigator.geolocation) navigator.geolocation.getCurrentPosition(function (p) { send(p.coords.latitude, p.coords.longitude); }, function () { send(null, null); }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 });
      else send(null, null);
      return;
    }

    if (kind === 'field') {
      var note = String(fd.get('note') || '').trim();
      if (!note) { $('#fieldMsg').textContent = t('field_need'); return; }
      sb.from('field_reports').insert({ body: note.slice(0, 500) }).then(function (r) {
        if (r.error) { msgErr($('#fieldMsg'), t('save_fail'), r.error); return; }
        render('#fieldNote');
      });
      return;
    }
    if (kind === 'casefilter') {
      var fq = String(fd.get('q') || '').trim().slice(0, 80), fs = String(fd.get('status') || ''), ft = String(fd.get('type') || '');
      S.caseFilter = { q: fq, status: CASE_STATUS.indexOf(fs) >= 0 ? fs : '', type: CASE_TYPES.indexOf(ft) >= 0 ? ft : '' };
      render(); return;
    }
    if (kind === 'case') {
      var desc = String(fd.get('desc') || '').trim(), type = String(fd.get('type'));
      if (!desc) { $('#cHint').textContent = t('case_need'); return; }
      if (CASE_TYPES.indexOf(type) < 0) return;
      var saveCase = function (lat, lng) {
        var row = { type: type, description: desc.slice(0, 400) };
        if (lat != null && lng != null) { row.lat = lat; row.lng = lng; }
        sb.from('cases').insert(row).then(function (r) {
          if (r.error) { msgErr($('#cHint'), t('save_fail'), r.error); return; }
          closeModal(); render();
        });
      };
      if (fd.get('share') && navigator.geolocation) navigator.geolocation.getCurrentPosition(function (p) { saveCase(p.coords.latitude, p.coords.longitude); }, function () { saveCase(null, null); }, { timeout: 8000, maximumAge: 30000 });
      else saveCase(null, null);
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
    if (kind === 'unit' && role() === 'owner') {
      var un = String(fd.get('name') || '').trim(), uk = String(fd.get('kind'));
      if (un.length < 2) { $('#unMsg').textContent = t('lg_need'); return; }
      var call = uk === 'station' ? sb.rpc('owner_create_station', { p_name: un, p_dept: fd.get('dept') || null }) : sb.rpc('owner_create_department', { p_name: un });
      call.then(function (r) { if (r.error) { msgErr($('#unMsg'), t('save_fail'), r.error); return; } render(); });
      return;
    }
    if (kind === 'orgcreate' && role() === 'owner') {
      var on = String(fd.get('name') || '').trim(), oc = String(fd.get('country') || '').trim().toUpperCase(), ol = String(fd.get('lang'));
      if (on.length < 2 || !/^[A-Z]{2}$/.test(oc)) { $('#ogMsg').textContent = t('lg_need'); return; }
      sb.rpc('platform_create_org', { p_name: on, p_country: oc, p_lang: ol }).then(function (r) {
        if (r.error) { msgErr($('#ogMsg'), t('save_fail'), r.error); return; }
        render();
      });
      return;
    }
    if (kind === 'locviewers' && role() === 'owner') {
      var vs = ['central', 'department', 'station'].filter(function (r) { return fd.get('v_' + r); });
      sb.rpc('owner_set_location_viewers', { p_roles: vs }).then(function (r) {
        var m = $('#locvMsg'); if (m) m.textContent = r.error ? t('save_fail') + r.error.message : t('ow_saved');
      });
      return;
    }
    if (kind === 'gencode' && role() === 'owner') {
      var rl = String(fd.get('role')); if (ROLES.indexOf(rl) < 0) return;
      var days = parseInt(fd.get('days'), 10) || 7;
      sb.rpc('owner_create_code', { p_role: rl, p_dept: fd.get('dept') || null, p_station: fd.get('station') || null, p_name: String(fd.get('name') || '').trim(), p_days: days }).then(function (r) {
        if (r.error) { msgErr($('#gcMsg'), t('save_fail'), r.error); return; }
        S.newCode = { code: r.data, label: t('role_' + rl) + (String(fd.get('name') || '').trim() ? ' · ' + String(fd.get('name')).trim() : '') };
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
    if (/type=recovery/.test(location.hash)) { S.booting = false; render(); return; }
    S.user = s.user;
    return loadProfile().then(function () { S.booting = false; resetSharing(); if (isActive()) S.page = HOME[role()] || 'dashboard'; render(); });
  }).catch(function () { S.booting = false; render(); });
  sb.auth.onAuthStateChange(function (ev) {
    if (ev === 'PASSWORD_RECOVERY') { S.recovering = true; S.booting = false; S.user = null; S.profile = null; render(); newPassModal(); return; }
    if (ev === 'SIGNED_OUT' && S.user) { S.user = null; S.profile = null; render(); }
  });
  render();
})();
