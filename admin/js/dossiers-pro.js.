
/* DC Dossiers Pro - Phase 1 */
(function () {
  'use strict';

  if (window.DCDossiersProLoaded) return;
  window.DCDossiersProLoaded = true;

  const style = document.createElement('style');
  style.textContent = `
    .dcp-btn{padding:10px 15px;margin:10px 0;border:1px solid #31506b;border-radius:9px;background:#10243a;color:#fff;font-weight:bold}
    .dcp-bg{position:fixed;inset:0;z-index:9999;background:#000b;display:flex;align-items:center;justify-content:center;padding:12px}
    .dcp-box{background:#0b1b2c;color:#eef5ff;border:1px solid #34506b;border-radius:14px;padding:18px;width:100%;max-width:950px;max-height:90vh;overflow:auto}
    .dcp-box input{box-sizing:border-box;width:100%;padding:12px;background:#071321;color:white;border:1px solid #456;border-radius:8px;margin:12px 0}
    .dcp-box table{width:100%;border-collapse:collapse;font-size:13px}
    .dcp-box th,.dcp-box td{padding:10px;border-bottom:1px solid #345;text-align:left}
    .dcp-box button{cursor:pointer;padding:8px 12px;border-radius:7px}
    .dcp-detail{white-space:pre-wrap;background:#10243a;padding:12px;margin-top:14px;border-radius:8px}
  `;
  document.head.appendChild(style);

  let rows = [];
  let selected = null;

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({
      '&':'&amp;','<':'&lt;','>':'&gt;',
      '"':'&quot;',"'":'&#39;'
    })[c]);
  }

  function close() {
    document.getElementById('dcp-bg')?.remove();
  }

  function showDetail() {
    if (!selected) return '<div class="dcp-detail">Chwazi yon dosye pou wè detay li.</div>';
    return `<div class="dcp-detail">
Referans: ${esc(selected.ref)}
Kalite: ${esc(selected.type)}
Estati: ${esc(selected.status)}
Dat: ${esc(selected.created_at)}
Enfòmasyon:
${esc(selected.description || 'Pa gen deskripsyon.')}
</div>`;
  }

  function draw(search = '', error = '') {
    const root = document.getElementById('dcp-bg');
    if (!root) return;

    const filtered = rows.filter(r =>
      [r.ref,r.type,r.status,r.description]
        .join(' ').toLowerCase().includes(search.toLowerCase())
    );

    const table = filtered.length
      ? filtered.map(r => `
        <tr>
          <td>${esc(r.ref)}</td>
          <td>${esc(r.type)}</td>
          <td>${esc(r.status)}</td>
          <td>${esc(r.created_at)}</td>
          <td><button data-dcp-view="${esc(r.id)}">Gade</button></td>
        </tr>`).join('')
      : '<tr><td colspan="5">Pa gen dosye pou montre.</td></tr>';

    root.innerHTML = `
      <section class="dcp-box">
        <h2>DC Dossiers Pro</h2>
        <p>Rechèch ak konsiltasyon dosye ki deja egziste.</p>
        <button data-dcp-close>Fèmen</button>
        <input id="dcp-search" placeholder="Chèche yon dosye..." value="${esc(search)}">
        ${error ? `<p>${esc(error)}</p>` : ''}
        <div style="overflow-x:auto">
          <table>
            <thead><tr>
              <th>Referans</th><th>Kalite</th>
              <th>Estati</th><th>Dat</th><th>Detay</th>
            </tr></thead>
            <tbody>${table}</tbody>
          </table>
        </div>
        ${showDetail()}
        <p>Faz 1: mòd konsiltasyon sèlman. Ajout plizyè enfòmasyon nan menm dosye ap mande yon etap sekirite bazdone apa.</p>
      </section>`;

    document.getElementById('dcp-search').addEventListener('input', e => {
      draw(e.target.value);
    });
  }

  async function load() {
    draw();
    try {
      if (!window.supabase || !window.DC_CONFIG) {
        throw new Error('Konfigirasyon pa disponib.');
      }

      const sb = window.supabase.createClient(
        window.DC_CONFIG.url,
        window.DC_CONFIG.key
      );

      const { data, error } = await sb
        .from('cases')
        .select('id,ref,type,status,description,created_at')
        .order('created_at', { ascending: false })
        .limit(200);

      if (error) throw error;
      rows = data || [];
      draw();
    } catch (e) {
      draw('', 'Erè chajman: ' + e.message);
    }
  }

  function open() {
    selected = null;
    close();

    const bg = document.createElement('div');
    bg.id = 'dcp-bg';
    bg.className = 'dcp-bg';

    bg.addEventListener('click', e => {
      if (e.target === bg || e.target.closest('[data-dcp-close]')) {
        close();
        return;
      }

      const view = e.target.closest('[data-dcp-view]');
      if (view) {
        selected = rows.find(r =>
          String(r.id) === view.dataset.dcpView
        ) || null;
        draw(document.getElementById('dcp-search')?.value || '');
      }
    });

    document.body.appendChild(bg);
    load();
  }

  function attachButton() {
    const body = document.getElementById('body');
    if (!body || document.getElementById('dcp-launch')) return;

    const heading = [...body.querySelectorAll('h2')]
      .find(h => /case center/i.test(h.textContent || ''));

    if (!heading) return;

    const button = document.createElement('button');
    button.id = 'dcp-launch';
    button.className = 'dcp-btn';
    button.textContent = 'DC Dossiers Pro';
    button.addEventListener('click', open);
    heading.after(button);
  }

  function start() {
    attachButton();
    const body = document.getElementById('body');
    if (body && !body.dataset.dcpWatching) {
      body.dataset.dcpWatching = 'yes';
      new MutationObserver(attachButton).observe(body, {
        childList:true,
        subtree:true
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
  window.addEventListener('load', start);
})();
