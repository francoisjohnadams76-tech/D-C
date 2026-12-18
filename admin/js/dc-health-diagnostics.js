/* DC Security Systems - Technical Diagnostics Add-on */
(() => {
  'use strict';

  if (window.DCHealthDiagnosticsLoaded) return;
  window.DCHealthDiagnosticsLoaded = true;

  const lang = document.documentElement.lang || 'ht';
  const words = {
    ht: {
      title: 'Verifikasyon teknik anplis',
      run: 'Kòmanse verifikasyon',
      online: 'Koneksyon entènèt',
      config: 'Konfigirasyon Supabase',
      auth: 'Sèvis otantifikasyon',
      api: 'Sèvis API',
      checking: 'Ap verifye...',
      ready: 'Pare',
      failed: 'Pa disponib',
      unknown: 'Pa verifye',
      note: 'Tès sa yo pa verifye sekirite RLS ni tout fonksyon sistèm nan.'
    },
    fr: {
      title: 'Diagnostic technique supplémentaire',
      run: 'Lancer le diagnostic',
      online: 'Connexion Internet',
      config: 'Configuration Supabase',
      auth: 'Service authentification',
      api: 'Service API',
      checking: 'Vérification...',
      ready: 'Disponible',
      failed: 'Indisponible',
      unknown: 'Non vérifié',
      note: 'Ces tests ne vérifient pas la sécurité RLS ni toutes les fonctions.'
    },
    en: {
      title: 'Additional technical diagnostics',
      run: 'Run diagnostics',
      online: 'Internet connection',
      config: 'Supabase configuration',
      auth: 'Authentication service',
      api: 'API service',
      checking: 'Checking...',
      ready: 'Available',
      failed: 'Unavailable',
      unknown: 'Not checked',
      note: 'These tests do not verify RLS security or every system function.'
    }
  };

  const t = words[lang] || words.ht;

  function start() {
    if (document.getElementById('dc-extra-health')) return;

    const panel = document.createElement('section');
    panel.id = 'dc-extra-health';
    panel.style.cssText =
      'position:relative;margin:18px 0;padding:16px;' +
      'border:1px solid #64748b;border-radius:12px;' +
      'background:#fff;color:#172033;font:14px Arial,sans-serif;';

    panel.innerHTML = `
      <h3 style="margin:0 0 12px">${t.title}</h3>
      <button id="dc-health-run" type="button"
        style="padding:10px 14px;border:0;border-radius:8px;
        background:#123b66;color:white;font-weight:bold">
        ${t.run}
      </button>
      <div id="dc-health-results" style="margin-top:14px"></div>
      <p style="font-size:12px;color:#526174">${t.note}</p>
    `;

    document.body.appendChild(panel);

    document.getElementById('dc-health-run')
      .addEventListener('click', check);
  }

  function result(name, status) {
    const list = document.getElementById('dc-health-results');
    const item = document.createElement('p');
    item.style.cssText = 'padding:8px;border-bottom:1px solid #ddd';
    item.textContent = name + ': ' + status;
    list.appendChild(item);
  }

  async function check() {
    const list = document.getElementById('dc-health-results');
    list.replaceChildren();

    result(t.online, navigator.onLine ? t.ready : t.failed);

    const cfg = window.DC_CONFIG || window.SUPABASE_CONFIG || {};
    const url = cfg.url || cfg.supabaseUrl || '';
    const key = cfg.anonKey || cfg.publishableKey || cfg.supabaseKey || '';

    if (!url || !key) {
      result(t.config, t.unknown);
      result(t.auth, t.unknown);
      result(t.api, t.unknown);
      return;
    }

    let base;
    try {
      base = new URL(url);
      if (base.protocol !== 'https:') throw new Error('Invalid URL');
      result(t.config, t.ready);
    } catch (_) {
      result(t.config, t.failed);
      return;
    }

    async function ping(path) {
      try {
        const response = await fetch(base.origin + path, {
          method: 'GET',
          headers: { apikey: key },
          signal: AbortSignal.timeout(8000)
        });
        return response.status < 500 ? t.ready : t.failed;
      } catch (_) {
        return t.failed;
      }
    }

    result(t.auth, await ping('/auth/v1/health'));
    result(t.api, await ping('/rest/v1/'));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
