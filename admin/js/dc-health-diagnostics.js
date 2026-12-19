/* DC Security Systems - Technical Diagnostics (modil)
   Orijinal: verifikasyon teknik ekri pa pwopriyetè pwojè a. Vèsyon sa a pa ajoute yon panèl poukont li ankò:
   li ekspoze window.DCHealthDiagnostics.run(t) epi paj System Health la sèvi ak li (menm tèm, menm lang).
   `t` se yon fonksyon tradiksyon (kle -> tèks). Retounen yon lis [{ name, ok }] kote ok = true | false | null (pa verifye). */
(() => {
  'use strict';

  if (window.DCHealthDiagnostics) return;

  async function ping(base, key, path) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000); // AbortSignal.timeout pa egziste sou ansyen navigatè
      const response = await fetch(base.origin + path, { method: 'GET', headers: { apikey: key }, signal: ctrl.signal });
      clearTimeout(timer);
      // "Aksesib" = sèvè a reponn (pa 5xx). Sa pa garanti ke chak fonksyon mache.
      return response.status < 500;
    } catch (_) {
      return false;
    }
  }

  async function run(t) {
    const out = [];
    out.push({ name: t('diag_online'), ok: navigator.onLine });

    const cfg = window.DC_CONFIG || {};
    const url = cfg.url || '';
    const key = cfg.key || '';
    if (!url || !key) {
      out.push({ name: t('diag_config'), ok: null }, { name: t('diag_auth'), ok: null }, { name: t('diag_api'), ok: null });
      return out;
    }

    let base;
    try {
      base = new URL(url);
      if (base.protocol !== 'https:') throw new Error('Invalid URL');
      out.push({ name: t('diag_config'), ok: true });
    } catch (_) {
      out.push({ name: t('diag_config'), ok: false });
      return out;
    }

    out.push({ name: t('diag_auth'), ok: await ping(base, key, '/auth/v1/health') });
    out.push({ name: t('diag_api'), ok: await ping(base, key, '/rest/v1/') });
    return out;
  }

  window.DCHealthDiagnostics = { run };
})();
