/* DC Assistant — baz konesans lokal (pa bezwen entènèt). Reponn sèlman sou sa ki deja nan app la. */
(function () {
  'use strict';
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  // ownerOnly: sijè ki pa montre bay lòt wòl yo
  var KB = [
    { id: 'login', k: ['konekte', 'koneksyon', 'login', 'connexion', 'connecter', 'sign in', 'kod', 'code', 'modpas', 'mot de passe', 'password', 'antre', 'imel', 'email', 'pa ka konekte', 'ne peux pas', 'cannot', 'cant'],
      a: { ht: 'Pou konekte: peze bouton Konekte nan ba anba a, mete kòd ou (lèt ak chif) oswa imèl ou, epi modpas ou. Si se premye fwa, peze Aktive kòd, antre kòd ou resevwa a, chwazi yon modpas (8 karaktè omwen). Si l pa mache: kòd la gen 10 karaktè (lèt ak chif), ekri l san erè, li sèvi yon sèl fwa epi li ekspire apre 7 jou. Mande administratè ou a yon nouvo kòd si sa rive.',
           fr: 'Pour vous connecter : bouton Connexion en bas, saisissez votre code (lettres et chiffres) ou votre e-mail, puis le mot de passe. Première fois : Activer un code, saisissez le code reçu et choisissez un mot de passe (8 caractères min.). En cas d\'échec : le code a 10 caractères (lettres et chiffres), il sert une seule fois et expire après 7 jours. Demandez-en un nouveau à votre administrateur.',
           en: 'To sign in: tap Sign in in the bottom bar, enter your code (letters and digits) or your email, then your password. First time: tap Activate code, enter the code you received and choose a password (8 characters min.). If it fails: the code has 10 characters (letters and digits), works once and expires after 7 days. Ask your administrator for a new one.' } },
    { id: 'forgot', k: ['bliye modpas', 'mot de passe oublie', 'forgot password', 'bliye', 'oublie', 'forgot', 'rekipere', 'recuperer', 'recover', 'reset', 'reinitialiser'],
      a: { ht: 'Si ou bliye modpas ou: si ou te mete yon imèl pandan aktivasyon, itilize lyen "Bliye modpas" nan fenèt koneksyon an. Si non, mande administratè òganizasyon ou a yon kòd rekipèrasyon.',
           fr: 'Mot de passe oublié : si vous avez saisi un e-mail à l\'activation, utilisez le lien « Mot de passe oublié » dans la fenêtre de connexion. Sinon, demandez un code de récupération à l\'administrateur de votre organisation.',
           en: 'Forgot your password: if you entered an email at activation, use the "Forgot password" link in the sign-in window. Otherwise ask your organization administrator for a recovery code.' } },
    { id: 'roles', k: ['wol', 'role', 'roles', 'pemisyon', 'permission', 'aks', 'acces', 'access', 'limit', 'droit'],
      a: { ht: 'Gen 4 nivo pou itilizatè òganizasyon an: DC Central, DC Department, DC Station ak DC Field. Chak wòl wè sèlman modil ki pou li, epi sèvè a aplike règ sa yo (pa sèlman meni an). Gade paj Access Control pou tablo a.',
           fr: 'Il y a 4 niveaux d\'utilisateurs : DC Central, DC Department, DC Station et DC Field. Chaque rôle ne voit que ses modules, et le serveur applique ces règles (pas seulement le menu). Voir la page Access Control pour la matrice.',
           en: 'There are 4 user levels: DC Central, DC Department, DC Station and DC Field. Each role sees only its own modules, and the server enforces these rules (not just the menu). See the Access Control page for the matrix.' } },
    { id: 'cases', k: ['case', 'dosye', 'dossier', 'ensidan', 'incident', 'kreye dosye', 'nouvo dosye', 'referans'],
      a: { ht: 'Case Center: ou kreye yon dosye (kalite: enfòmasyon, rapò, asistans) ak yon deskripsyon. Referans lan kreye otomatikman. Central, Department ak Station ka avanse estati a (annatant → revizyon → fèmen), men pa janm tounen. Yon dosye pa ka modifye apre kreyasyon.',
           fr: 'Case Center : créez un dossier (type : information, rapport, assistance) avec une description. La référence est générée automatiquement. Central, Department et Station peuvent faire avancer le statut (en attente → révision → clos), jamais en arrière. Un dossier ne se modifie pas après création.',
           en: 'Case Center: create a case (type: information, report, assistance) with a description. The reference is generated automatically. Central, Department and Station can advance the status (pending → review → closed), never backwards. A case cannot be edited after creation.' } },
    { id: 'dossierspro', k: ['dossiers pro', 'rechech', 'chache', 'recherche', 'search', 'chercher'],
      a: { ht: 'DC Dossiers Pro: bouton nan paj Case Center. Li pèmèt chèche ak gade dosye ki deja egziste (lekti sèlman).',
           fr: 'DC Dossiers Pro : bouton dans la page Case Center. Il permet de chercher et consulter les dossiers existants (lecture seule).',
           en: 'DC Dossiers Pro: button on the Case Center page. It lets you search and view existing cases (read-only).' } },
    { id: 'agents', k: ['ajan', 'agent', 'agents', 'disponib', 'disponible', 'available', 'okipe', 'occupe', 'busy'],
      a: { ht: 'Agent Center montre ajan yo, si yo disponib oswa okipe, ak kantite travay yo. Central, Department ak Station ka chanje disponibilite.',
           fr: 'Agent Center affiche les agents, leur disponibilité (libre/occupé) et leurs tâches. Central, Department et Station peuvent changer la disponibilité.',
           en: 'Agent Center shows agents, whether they are available or busy, and their tasks. Central, Department and Station can change availability.' } },
    { id: 'field', k: ['field', 'teren', 'terrain', 'rapo teren', 'patwouy', 'patrouille', 'gps', 'kamera', 'camera', 'radar', 'sib', 'cible', 'target'],
      a: { ht: 'DC Field: ou voye nòt/rapò teren ki anrejistre nan baz la. Aplikasyon mobil Field la (paj prensipal depo a) itilize kamera ak GPS reyèl telefòn ou, men radar ak sib yo se simulasyon (mòd demo).',
           fr: 'DC Field : vous envoyez des notes/rapports de terrain enregistrés dans la base. L\'application mobile Field (page principale du dépôt) utilise la vraie caméra et le GPS, mais radar et cibles sont simulés (mode démo).',
           en: 'DC Field: you send field notes/reports saved in the database. The Field mobile app (repository main page) uses your phone\'s real camera and GPS, but radar and targets are simulated (demo mode).' } },
    { id: 'network', k: ['network', 'mesaj', 'message', 'messages', 'kominikasyon', 'communication', 'voye', 'envoyer', 'send'],
      a: { ht: 'DC Network: ou voye mesaj bay yon lòt wòl epi ou li mesaj ki rive nan bwat resepsyon wòl ou a.',
           fr: 'DC Network : vous envoyez des messages à un autre rôle et lisez ceux reçus dans la boîte de votre rôle.',
           en: 'DC Network: you send messages to another role and read those received in your role\'s inbox.' } },
    { id: 'audit', k: ['audit', 'odit', 'rapo', 'rapport', 'report', 'istorik', 'historique', 'history', 'tras', 'trace', 'log', 'journal', 'export', 'csv'],
      a: { ht: 'Audit & Reports: chak aksyon enpòtan (koneksyon, kreyasyon dosye, refi, erè...) anrejistre epi pa ka efase. Central ka eksporte lis la an CSV.',
           fr: 'Audit & Reports : chaque action importante (connexion, création de dossier, refus, erreurs...) est enregistrée et ne peut pas être effacée. Central peut exporter la liste en CSV.',
           en: 'Audit & Reports: every important action (sign-in, case creation, denials, errors...) is recorded and cannot be deleted. Central can export the list as CSV.' } },
    { id: 'privacy', k: ['prive', 'privacy', 'vie privee', 'done', 'data', 'sekirite', 'securite', 'security', 'siveyans', 'surveillance', 'lwa', 'loi', 'law', 'konfidansyalite'],
      a: { ht: 'Prensip sekirite: chak moun wè sèlman sa li gen dwa wè, chak aksyon enpòtan kite yon tras, pa gen aksyon kache ni siveyans san otorizasyon. Sistèm nan dwe respekte lwa sou pwoteksyon done.',
           fr: 'Principes de sécurité : chacun ne voit que ce qui lui est autorisé, chaque action importante laisse une trace, pas d\'action cachée ni de surveillance non autorisée. Le système doit respecter la loi sur la protection des données.',
           en: 'Security principles: everyone sees only what they are authorized to see, every important action leaves a trace, no hidden actions or unauthorized surveillance. The system must respect data-protection law.' } },
    { id: 'alerts', k: ['bakup', 'backup', 'renfo', 'renfort', 'danje', 'danger', 'alet', 'alerte', 'alert', 'ijans', 'urgence', 'emergency', 'sekou', 'secours', 'komisarya', 'santral', 'central'],
      a: { ht: 'Mande bakup: nan paj DC Field, ranpli fòm "Mande bakup / alèt danje" (kalite, nòt, ak pozisyon si ou dakò) epi voye l. Estasyon, depatman ak Central ki gen otorite sou ou wè alèt la nan DC Alert epi yo make "resevwa" apre "rezoud". Responsab yo ka aktive notifikasyon sou telefòn yo (paj DC Alert) pou resevwa alèt la menm app la fèmen. Sa mande entènèt. Pou danje imedya, rele sèvis ijans yo dirèkteman.',
           fr: 'Demander du renfort : dans la page DC Field, remplissez « Demander du renfort / alerte danger » (type, note, position si vous acceptez) et envoyez. La station, le département et le Central responsables voient l\'alerte dans DC Alert et la marquent « reçue » puis « résolue ». Les responsables peuvent activer les notifications sur leur téléphone (page DC Alert) pour recevoir l\'alerte même app fermée. Internet requis. En cas de danger immédiat, appelez directement les secours.',
           en: 'Request backup: on the DC Field page, fill in "Request backup / danger alert" (type, note, location if you agree) and send. The responsible station, department and Central see the alert in DC Alert and mark it "received" then "resolved". Supervisors can turn on phone notifications (DC Alert page) to get the alert even with the app closed. Internet required. For immediate danger, call emergency services directly.' } },
    { id: 'menu', k: ['meni', 'menu', 'jwenn', 'trouver', 'find', 'kote', 'ou est', 'where', 'navige', 'naviguer', 'navigate', 'ede', 'aide', 'help', 'gid', 'guide', 'kijan pou', 'comment'],
      a: { ht: 'Meni yo: sou òdinatè yo nan bò goch, sou telefòn yo nan ba anba (glise sou kote pou wè plis). Ou wè sèlman modil ou gen dwa itilize. Tape "modil mwen" pou lis ou. Pou yon pwoblèm: gade sijè Pwoblèm, oswa kontakte administratè òganizasyon ou.',
           fr: 'Menus : sur ordinateur à gauche, sur téléphone dans la barre du bas (faites défiler sur le côté pour en voir plus). Vous ne voyez que les modules autorisés. Tapez « mes modules » pour la liste. En cas de problème, voir le sujet Problème, ou contactez l\'administrateur de votre organisation.',
           en: 'Menus: on a computer on the left, on a phone in the bottom bar (scroll sideways for more). You only see the modules you may use. Type "my modules" for your list. For a problem, see the Problem topic or contact your organization administrator.' } },
    { id: 'location', k: ['pozisyon', 'position', 'location', 'lokalizasyon', 'localisation', 'gps', 'pataje', 'partager', 'share', 'kote ajan', 'istwa lokalizasyon'],
      a: { ht: 'Pozisyon: se ajan an ki deside. Nan DC Field, li aktive oswa dezaktive pataj pozisyon li. Lè li aktive, pozisyon an mete ajou chak minit pandan app la louvri; se sèlman dènye pozisyon an ki konsève (pa gen istwa), e li efase lè l dezaktive, dekonekte, oswa apre 24 èdtan. Responsab otorize yo wè l nan Agent Center, epi chak konsiltasyon anrejistre nan odit.',
           fr: 'Position : c\'est l\'agent qui décide. Dans DC Field, il active ou désactive le partage. Activé, la position est mise à jour chaque minute tant que l\'app est ouverte ; seule la dernière position est conservée (pas d\'historique), supprimée à la désactivation, à la déconnexion ou après 24 h. Les responsables autorisés la voient dans Agent Center et chaque consultation est journalisée.',
           en: 'Location: the agent decides. In DC Field they turn sharing on or off. When on, the position updates every minute while the app is open; only the latest position is kept (no history), deleted when turned off, on sign-out or after 24 h. Authorized supervisors see it in Agent Center and every view is logged.' } },
    { id: 'stats', k: ['statistik', 'statistique', 'statistics', 'stats', 'chif', 'chiffre', 'figures', 'kantite', 'nombre', 'count'],
      a: { ht: 'DC Statistics (Central): kantite dosye, rapò, mesaj ak demann asistans sou 7, 30 oswa 90 jou. Se chif global sèlman, pa gen non moun ni pozisyon.',
           fr: 'DC Statistics (Central) : nombre de dossiers, rapports, messages et demandes d\'assistance sur 7, 30 ou 90 jours. Chiffres globaux uniquement, ni noms ni positions.',
           en: 'DC Statistics (Central): number of cases, reports, messages and assistance requests over 7, 30 or 90 days. Global figures only, no names or positions.' } },
    { id: 'status', k: ['demo', 'reyel', 'reel', 'real', 'fonksyone', 'fonctionne', 'work', 'eta', 'etat', 'status', 'vre', 'vrai', 'fonksyon'],
      a: { ht: 'Reyèl (konekte ak baz done): koneksyon, wòl, dosye, ajan, mesaj, rapò teren, odit. Demo: kèk done make [DEMO], radar ak sib nan Field, ak asistan sa a (repons lokal). Planifye: deteksyon reyèl ak AI konekte.',
           fr: 'Réel (connecté à la base) : connexion, rôles, dossiers, agents, messages, rapports terrain, audit. Démo : certaines données marquées [DEMO], radar et cibles de Field, et cet assistant (réponses locales). Prévu : détection réelle et IA connectée.',
           en: 'Real (connected to the database): sign-in, roles, cases, agents, messages, field reports, audit. Demo: some data marked [DEMO], Field radar and targets, and this assistant (local answers). Planned: real detection and connected AI.' } },
    { id: 'lang', k: ['lang', 'langue', 'language', 'kreyol', 'francais', 'french', 'english', 'anglais', 'tradwi', 'traduire'],
      a: { ht: 'Lang yo (Kreyòl, Fransè, Anglè) chanje nan fenèt koneksyon an, epi nan tablo a lè ou konekte.',
           fr: 'Les langues (créole, français, anglais) se changent dans la fenêtre de connexion, puis dans le tableau de bord une fois connecté.',
           en: 'Languages (Creole, French, English) are switched in the sign-in window, then in the dashboard once signed in.' } },
    { id: 'offline', k: ['entenet', 'internet', 'offline', 'hors ligne', 'san entenet', 'connexion internet', 'reseau'],
      a: { ht: 'Asistan sa a travay lokalman: repons yo deja nan paj la, kidonk li pa bezwen entènèt pou reponn (apre paj la fin chaje). Men dosye, mesaj ak koneksyon bezwen entènèt pou pale ak baz done a.',
           fr: 'Cet assistant fonctionne localement : les réponses sont déjà dans la page, il n\'a donc pas besoin d\'internet pour répondre (une fois la page chargée). Mais dossiers, messages et connexion ont besoin d\'internet pour joindre la base.',
           en: 'This assistant works locally: answers are already in the page, so it does not need internet to reply (once the page has loaded). But cases, messages and sign-in need internet to reach the database.' } },
    { id: 'health', k: ['health', 'sante', 'diagnostik', 'diagnostic', 'teste', 'tester', 'test', 'pwoblem', 'probleme', 'problem', 'erè', 'erreur', 'error', 'bug'],
      a: { ht: 'Si gen yon pwoblèm: gade paj System Health (si ou gen aksè) epi bouton dyagnostik la. Si l pa rezoud, kontakte administratè òganizasyon ou a.',
           fr: 'En cas de problème : consultez la page System Health (si accessible) et le bouton de diagnostic. Sinon, contactez l\'administrateur de votre organisation.',
           en: 'If something goes wrong: check the System Health page (if you have access) and the diagnostics button. Otherwise contact your organization administrator.' } },
    { id: 'owner', ownerOnly: true, k: ['owner', 'kod', 'jenere', 'generer', 'generate', 'itilizate', 'utilisateur', 'user', 'envitasyon', 'invitation', 'lisans', 'licence', 'sipo', 'support'],
      a: { ht: 'Konsòl Owner: ou jenere kòd (10 karaktè) pou lòt wòl yo, ou revoke yo, ou rekòmanse yon kòd, ou chanje wòl moun. Ou wè tout done òganizasyon an an lekti sèlman pou sipò; chak lekti anrejistre nan odit.',
           fr: 'Console Owner : vous générez des codes (10 caractères) pour les autres rôles, les révoquez, réinitialisez un code, changez les rôles. Vous voyez toutes les données de l\'organisation en lecture seule pour le support ; chaque consultation est journalisée.',
           en: 'Owner console: you generate codes (10 characters) for other roles, revoke them, reset a code, change roles. You see all organization data read-only for support; every view is logged.' } }
  ];
  var TEXT = {
    mypages: { ht: 'Modil ou ka itilize: ', fr: 'Modules que vous pouvez utiliser : ', en: 'Modules you can use: ' },
    fallback: { ht: 'Mwen pa jwenn repons sa a nan konesans app la. Eseye mande sou: ', fr: 'Je ne trouve pas cette réponse dans les connaissances de l\'app. Essayez de demander sur : ', en: 'I could not find that in the app\'s knowledge. Try asking about: ' },
    btnlist: { ht: 'Bouton ou ka itilize (mande m sou nenpòt youn pou detay): ', fr: 'Boutons que vous pouvez utiliser (demandez-moi le détail de n\'importe lequel) : ', en: 'Buttons you can use (ask me about any one for detail): ' },
    topics: { ht: 'koneksyon, wòl, dosye, ajan, mesaj, rapò teren, odit, sekirite, demo/reyèl, lang, entènèt.', fr: 'connexion, rôles, dossiers, agents, messages, rapports terrain, audit, sécurité, démo/réel, langues, internet.', en: 'sign-in, roles, cases, agents, messages, field reports, audit, security, demo/real, languages, internet.' }
  };
  var MY = ['modil mwen', 'mes modules', 'my modules', 'sa mwen ka fe', 'que puis', 'what can i'];
  function has(n, kw) { return n.indexOf(norm(kw)) >= 0; }
  window.DCAssistantKB = {
    answer: function (q, lang, role, pageNames) {
      lang = TEXT.mypages[lang] ? lang : 'ht';
      var n = ' ' + norm(q) + ' ';
      if (MY.some(function (m) { return n.indexOf(m) >= 0; }) && pageNames && pageNames.length) return TEXT.mypages[lang] + pageNames.join(', ') + '.';
      var G = window.DCAssistantGuide;
      if (G) {
        var wantsList = /(tout|toutes?|tous|lis|liste|all|list)\s+(bouton|boutons|button|buttons)|(bouton|boutons|button|buttons)\s+yo/.test(n);
        if (wantsList) {
          var groups = {};
          G.forRole(role).forEach(function (e) { var lb = G.labelOf(e, lang); if (lb) (groups[e.p] = groups[e.p] || []).push(lb); });
          var out = Object.keys(groups).map(function (g) { return groups[g].join(', '); }).join(' | ');
          return TEXT.btnlist[lang] + out;
        }
        var hit = G.find(n, role);
        if (hit) return '« ' + G.labelOf(hit, lang) + ' » : ' + hit.w[{ ht: 0, fr: 1, en: 2 }[lang]];
      }
      var best = null, bestScore = 0;
      KB.forEach(function (e) {
        if (e.ownerOnly && role !== 'owner') return;
        var sc = 0;
        e.k.forEach(function (kw) { if (has(n, kw)) sc += 1 + Math.floor(kw.length / 5); });
        if (sc > bestScore) { bestScore = sc; best = e; }
      });
      return best ? best.a[lang] : TEXT.fallback[lang] + TEXT.topics[lang];
    }
  };
})();
