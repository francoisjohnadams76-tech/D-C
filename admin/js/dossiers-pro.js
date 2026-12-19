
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

  const TX = {
    ht: {btn:'DC Dossiers Pro', sub:'Rechèch ak konsiltasyon dosye ki deja egziste.', close:'Fèmen', search:'Chèche yon dosye...', ref:'Referans', type:'Kalite', status:'Estati', date:'Dat', detail:'Detay', view:'Gade', none:'Pa gen dosye pou montre.', pick:'Chwazi yon dosye pou wè detay li.', info:'Enfòmasyon:', nodesc:'Pa gen deskripsyon.', phase:'Faz 1: mòd konsiltasyon sèlman. Ajout plizyè enfòmasyon nan menm dosye ap mande yon etap sekirite bazdone apa.', cfg:'Konfigirasyon pa disponib.', err:'Erè chajman: '},
    fr: {btn:'DC Dossiers Pro', sub:'Recherche et consultation des dossiers existants.', close:'Fermer', search:'Rechercher un dossier...', ref:'Référence', type:'Type', status:'Statut', date:'Date', detail:'Détail', view:'Voir', none:'Aucun dossier à afficher.', pick:'Choisissez un dossier pour voir son détail.', info:'Informations :', nodesc:'Aucune description.', phase:'Phase 1 : consultation uniquement. Ajouter des informations à un dossier demandera une étape de sécurité base de données distincte.', cfg:'Configuration indisponible.', err:'Erreur de chargement : '},
    en: {btn:'DC Dossiers Pro', sub:'Search and view existing case files.', close:'Close', search:'Search a case file...', ref:'Reference', type:'Type', status:'Status', date:'Date', detail:'Detail', view:'View', none:'No case files to show.', pick:'Select a case file to see its detail.', info:'Information:', nodesc:'No description.', phase:'Phase 1: view only. Adding information to a case file will need a separate database security step.', cfg:'Configuration unavailable.', err:'Loading error: '}
  };
  function tx(k) {
    let l = 'ht';
    try { l = localStorage.getItem('dc_lang') || 'ht'; } catch (e) {}
    return (TX[l] || TX.ht)[k];
  }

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
    if (!selected) return '<div class="dcp-detail">'+tx('pick')+'</div>';
    return `<div class="dcp-detail">
${tx('ref')}: ${esc(selected.ref)}
${tx('type')}: ${esc(selected.type)}
${tx('status')}: ${esc(selected.status)}
${tx('date')}: ${esc(selected.created_at)}
${tx('info')}
${esc(selected.description || tx('nodesc'))}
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
          <td><button data-dcp-view="${esc(r.id)}">${tx('view')}</button></td>
        </tr>`).join('')
      : '<tr><td colspan="5">'+tx('none')+'</td></tr>';

    root.innerHTML = `
      <section class="dcp-box">
        <h2>DC Dossiers Pro</h2>
        <p>${tx('sub')}</p>
        <button data-dcp-close>${tx('close')}</button>
        <input id="dcp-search" placeholder="${tx('search')}" value="${esc(search)}">
        ${error ? `<p>${esc(error)}</p>` : ''}
        <div style="overflow-x:auto">
          <table>
            <thead><tr>
              <th>${tx('ref')}</th><th>${tx('type')}</th>
              <th>${tx('status')}</th><th>${tx('date')}</th><th>${tx('detail')}</th>
            </tr></thead>
            <tbody>${table}</tbody>
          </table>
        </div>
        ${showDetail()}
        <p>${tx('phase')}</p>
      </section>`;

    document.getElementById('dcp-search').addEventListener('input', e => {
      draw(e.target.value);
    });
  }

  async function load() {
    draw();
    try {
      const sb = window.DCClient;
      if (!sb) throw new Error(tx('cfg'));

      const { data, error } = await sb
        .from('cases')
        .select('id,ref,type,status,description,created_at')
        .order('created_at', { ascending: false })
        .limit(200);

      if (error) throw error;
      rows = data || [];
      draw();
    } catch (e) {
      draw('', tx('err') + e.message);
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
    button.textContent = tx('btn');
    button.addEventListener('click', open);
    heading.after(button);
  }

  function start() {
    attachButton();
    const body = document.getElementById('root');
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
