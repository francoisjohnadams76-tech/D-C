/* DC Assistant: gid konplè pou chak bouton nan app la (lokal, san entènèt).
   Chak antre: k = kle i18n pou non bouton an (oswa label = tèks fiks), r = wòl ki wè l, w = [HT, FR, EN] ki sa li fè. */
(function () {
  'use strict';
  var ALL = ['owner', 'central', 'department', 'station', 'field'];
  var RESP = ['central', 'department', 'station'];
  var G = [
    // --- Antre nan sistèm nan ---
    { p: 'login', k: 'btn_login', r: [], w: ['Louvri fenèt koneksyon an. Mete kòd ou (lèt ak chif) oswa imèl ou, epi modpas ou, pou antre nan espas ou.', 'Ouvre la fenêtre de connexion. Saisissez votre code (lettres et chiffres) ou e-mail, et votre mot de passe, pour entrer dans votre espace.', 'Opens the sign-in window. Enter your code (letters and digits) or email, and your password, to enter your space.'] },
    { p: 'login', k: 'btn_activate', r: [], w: ['Pou premye fwa. Antre kòd ou resevwa nan men administratè a, chwazi non ou ak yon modpas, epi ou ka mete yon imèl pou rekipere modpas la.', 'Pour la première fois. Saisissez le code reçu de l\'administrateur, choisissez votre nom et un mot de passe, et vous pouvez ajouter un e-mail de récupération.', 'For the first time. Enter the code you got from the administrator, choose your name and a password, and optionally add a recovery email.'] },
    { p: 'login', k: 'lg_forgot_link', r: [], w: ['Si ou te mete yon imèl pandan aktivasyon, ou resevwa yon lyen pou chwazi yon nouvo modpas.', 'Si vous aviez saisi un e-mail à l\'activation, vous recevez un lien pour choisir un nouveau mot de passe.', 'If you entered an email at activation, you get a link to choose a new password.'] },
    { p: 'login', k: 'welcome_ok', r: ALL, w: ['Fèmen mesaj byenvini an apre w fin li wòl ou ak sa ou ka fè.', 'Ferme le message de bienvenue après avoir lu votre rôle et ce que vous pouvez faire.', 'Closes the welcome message after you read your role and what you can do.'] },
    { p: 'nav', k: 'logout', r: ALL, w: ['Dekonekte w nan sistèm nan. Pataj pozisyon ak notifikasyon sou aparèy sa a sispann tou.', 'Vous déconnecte. Le partage de position et les notifications sur cet appareil s\'arrêtent aussi.', 'Signs you out. Location sharing and notifications on this device stop too.'] },
    // --- Meni ---
    { p: 'nav', label: 'Dashboard', r: ALL, w: ['Paj akèy ou: rakoursi modil ou yo, chif ak dènye aktivite.', 'Votre page d\'accueil : raccourcis vers vos modules, chiffres et activité récente.', 'Your home page: shortcuts to your modules, figures and recent activity.'] },
    { p: 'nav', label: 'DC Owner', r: ['owner'], w: ['Konsòl Owner: kòd, itilizatè, òganizasyon, estrikti, lekti done pou sipò ak pwoblèm yo.', 'Console Owner : codes, utilisateurs, organisations, structure, lecture des données pour le support et problèmes.', 'Owner console: codes, users, organizations, structure, data reading for support and problems.'] },
    { p: 'nav', label: 'DC Cyber Defense', r: ['owner'], w: ['Sant sekirite Owner: 8 kategori ak eta reyèl chak. Sa ki pa konfime pa janm deklare kòm bloke.', 'Centre de sécurité Owner : 8 catégories avec l\'état réel de chacune. Rien d\'non confirmé n\'est déclaré bloqué.', 'Owner security center: 8 categories with the real state of each. Nothing unconfirmed is ever declared blocked.'] },
    { p: 'cyber', k: 'cy_refresh', r: ['owner'], w: ['Relanse verifikasyon sekirite yo epi mete chif yo ajou. Chak verifikasyon anrejistre nan odit.', 'Relance les vérifications de sécurité et met les chiffres à jour. Chaque vérification est journalisée.', 'Reruns the security checks and refreshes the numbers. Every check is logged.'] },
    { p: 'dashboard', k: 'dx_quick', r: ['owner', 'central'], w: ['Aksyon rapid: bouton dirèk pou Dosye, Alèt, Estatistik, Odit (ak Sekirite pou Owner). Kat yo ak chif yo (dosye annatant, alèt pa rezoud, ajan k ap pataje pozisyon) ouvri paj ki koresponn lan.', 'Actions rapides : boutons directs vers Dossiers, Alertes, Statistiques, Audit (et Sécurité pour l\'Owner). Les cartes et chiffres (dossiers en attente, alertes non résolues, agents partageant leur position) ouvrent la page correspondante.', 'Quick actions: direct buttons to Cases, Alerts, Statistics, Audit (and Security for the Owner). The cards and numbers (pending cases, unresolved alerts, agents sharing location) open the matching page.'] },
    { p: 'nav', label: 'DC Central', r: ['owner', 'central'], w: ['Espas Central: sipèvizyon tout òganizasyon an.', 'Espace Central : supervision de toute l\'organisation.', 'Central space: supervision of the whole organization.'] },
    { p: 'nav', label: 'DC Department', r: ['owner', 'central', 'department'], w: ['Espas depatman: sipèvizyon estasyon yo nan depatman ou.', 'Espace département : supervision des stations de votre département.', 'Department space: supervision of the stations in your department.'] },
    { p: 'nav', label: 'DC Station', r: ['owner', 'central', 'station'], w: ['Espas estasyon: travay ak ajan estasyon ou.', 'Espace station : travail avec les agents de votre station.', 'Station space: work with the agents of your station.'] },
    { p: 'nav', label: 'DC Field', r: ['owner', 'field'], w: ['Espas ajan teren: voye rapò, mande bakup, pataje pozisyon ak konfime sekirite w.', 'Espace agent de terrain : envoyer des rapports, demander du renfort, partager sa position et confirmer sa sécurité.', 'Field agent space: send reports, request backup, share location and confirm your safety.'] },
    { p: 'nav', label: 'Case Center', r: ALL, w: ['Dosye yo: kreye, wè detay, avanse estati, konekte dosye.', 'Les dossiers : créer, voir le détail, faire avancer le statut, lier des dossiers.', 'Cases: create, view detail, advance status, link cases.'] },
    { p: 'nav', label: 'Agent Center', r: ['owner', 'central', 'department', 'station'], w: ['Ajan yo, disponibilite yo, pozisyon ajan ki pataje ak konfimasyon sekirite yo.', 'Les agents, leur disponibilité, les positions partagées et les confirmations de sécurité.', 'Agents, their availability, shared positions and safety confirmations.'] },
    { p: 'nav', label: 'Access Control', r: ['owner'], w: ['Tablo ki montre ki wòl ka wè ki modil.', 'Matrice des modules visibles par rôle.', 'Matrix of which role can see which module.'] },
    { p: 'nav', label: 'Audit & Reports', r: ['owner', 'central'], w: ['Jounal tout aksyon enpòtan (koneksyon, dosye, konsiltasyon, aksyon administratè). Pa ka efase.', 'Journal des actions importantes (connexions, dossiers, consultations, actions administrateur). Non effaçable.', 'Log of important actions (sign-ins, cases, views, admin actions). Cannot be deleted.'] },
    { p: 'nav', label: 'DC Network', r: ALL, w: ['Voye ak li mesaj ant wòl yo.', 'Envoyer et lire des messages entre rôles.', 'Send and read messages between roles.'] },
    { p: 'nav', label: 'DC Assistant', r: ALL, w: ['Asistan sa a: li eksplike app la ak chak bouton, san entènèt.', 'Cet assistant : il explique l\'app et chaque bouton, sans internet.', 'This assistant: it explains the app and every button, without internet.'] },
    { p: 'nav', label: 'System Health', r: ['owner', 'central'], w: ['Eta sistèm nan ak dyagnostik sèvè yo.', 'État du système et diagnostic des serveurs.', 'System status and server diagnostics.'] },
    { p: 'nav', label: 'DC Alert', r: ['owner', 'central', 'department', 'station'], w: ['Alèt bakup ak danje ajan yo. Ou make yo resevwa epi rezoud, epi ou ka aktive notifikasyon telefòn.', 'Alertes de renfort et de danger des agents. Vous les marquez reçues puis résolues et pouvez activer les notifications téléphone.', 'Backup and danger alerts from agents. You mark them received then resolved and can turn on phone notifications.'] },
    { p: 'nav', label: 'DC Statistics', r: ['owner', 'central'], w: ['Chif global sou 7, 30 oswa 90 jou, san non moun ni pozisyon.', 'Chiffres globaux sur 7, 30 ou 90 jours, sans noms ni positions.', 'Global figures over 7, 30 or 90 days, without names or positions.'] },
    // --- DC Field ---
    { p: 'field', k: 'al_send', r: ['field', 'central', 'department', 'station'], w: ['Voye yon alèt bakup oswa danje bay estasyon, depatman ak Central ou. Ou ka mete yon nòt epi pataje pozisyon w. Pou danje imedya, rele sèvis ijans yo dirèkteman.', 'Envoie une alerte de renfort ou de danger à votre station, département et Central. Note et position facultatives. En danger immédiat, appelez directement les secours.', 'Sends a backup or danger alert to your station, department and Central. Note and location optional. For immediate danger, call emergency services directly.'] },
    { p: 'field', k: 'field_submit', r: ['field'], w: ['Anrejistre yon rapò teren nan sistèm nan.', 'Enregistre un rapport de terrain dans le système.', 'Saves a field report in the system.'] },
    { p: 'field', k: 'loc_btn_on', r: ['field'], w: ['Kòmanse pataje pozisyon w. Se ou ki deside. Li mete ajou chak minit pandan app la louvri, epi li efase apre 24 èdtan, lè w dezaktive l oswa lè w dekonekte.', 'Commence à partager votre position. C\'est vous qui décidez. Mise à jour chaque minute app ouverte, supprimée après 24 h, à la désactivation ou à la déconnexion.', 'Starts sharing your position. You decide. Updates every minute while the app is open, deleted after 24 h, when you turn it off or sign out.'] },
    { p: 'field', k: 'loc_btn_off', r: ['field'], w: ['Sispann pataje pozisyon w epi efase l tousuite.', 'Arrête le partage de votre position et la supprime immédiatement.', 'Stops sharing your position and deletes it right away.'] },
    { p: 'field', k: 'ck_btn', r: ['field'], w: ['Konfime ou an sekirite. Responsab ou yo wè dènye lè ou te konfime a.', 'Confirme que vous êtes en sécurité. Vos responsables voient l\'heure de la dernière confirmation.', 'Confirms you are safe. Your supervisors see the time of your last confirmation.'] },
    // --- Dosye ---
    { p: 'cases', k: 'new_case', r: ['central', 'department', 'station', 'field'], w: ['Kreye yon nouvo dosye (enfòmasyon, rapò oswa asistans). Referans lan kreye otomatikman e ou pa ka modifye dosye a apre.', 'Crée un nouveau dossier (information, rapport ou assistance). La référence est automatique et le dossier n\'est pas modifiable ensuite.', 'Creates a new case (information, report or assistance). The reference is automatic and the case cannot be edited afterwards.'] },
    { p: 'cases', k: 'cd_btn', r: ALL, w: ['Louvri detay dosye a: istwa li, dosye ki konekte ak kote evènman an. Chak konsiltasyon anrejistre nan odit.', 'Ouvre le détail du dossier : historique, dossiers liés et lieu de l\'événement. Chaque consultation est journalisée.', 'Opens the case detail: history, linked cases and event location. Every view is logged.'] },
    { p: 'cases', k: 'advance', r: RESP, w: ['Fè estati dosye a avanse (annatant, revizyon, fèmen). Pa ka tounen.', 'Fait avancer le statut du dossier (en attente, révision, clos). Pas de retour en arrière.', 'Advances the case status (pending, review, closed). It cannot go back.'] },
    { p: 'cases', k: 'cd_link_btn', r: RESP, w: ['Konekte dosye sa a ak yon lòt ki gen rapò avè l.', 'Relie ce dossier à un autre dossier associé.', 'Links this case to another related case.'] },
    { p: 'cases', label: 'DC Dossiers Pro', r: ALL, w: ['Chèche epi gade dosye ki deja egziste (lekti sèlman).', 'Recherche et consulte les dossiers existants (lecture seule).', 'Search and view existing cases (read-only).'] },
    // --- Ajan, mesaj, alèt ---
    { p: 'agents', k: 'toggle', r: RESP, w: ['Chanje disponibilite yon ajan ant disponib ak okipe.', 'Bascule la disponibilité d\'un agent entre libre et occupé.', 'Switches an agent between available and busy.'] },
    { p: 'agents', k: 'loc_refresh', r: ['owner', 'central', 'department', 'station'], w: ['Mete ajou lis pozisyon ajan ki pataje yo. Chak konsiltasyon anrejistre nan odit.', 'Actualise la liste des positions partagées. Chaque consultation est journalisée.', 'Refreshes the list of shared positions. Every view is logged.'] },
    { p: 'network', k: 'net_send', r: ALL, w: ['Voye mesaj la bay wòl ou chwazi a.', 'Envoie le message au rôle choisi.', 'Sends the message to the chosen role.'] },
    { p: 'alerts', k: 'al_btn_ack', r: RESP, w: ['Make alèt la resevwa, pou lòt responsab yo konnen ou pran li an chaj.', 'Marque l\'alerte comme reçue pour que les autres responsables sachent que vous la prenez en charge.', 'Marks the alert received so other supervisors know you are handling it.'] },
    { p: 'alerts', k: 'al_btn_resolve', r: RESP, w: ['Make alèt la rezoud lè sitiyasyon an fini.', 'Marque l\'alerte comme résolue quand la situation est terminée.', 'Marks the alert resolved when the situation is over.'] },
    { p: 'alerts', k: 'pu_btn_on', r: RESP, w: ['Aktive notifikasyon sou aparèy sa a pou resevwa alèt menm app la fèmen.', 'Active les notifications sur cet appareil pour recevoir les alertes même app fermée.', 'Turns on notifications on this device to get alerts even with the app closed.'] },
    { p: 'alerts', k: 'pu_btn_off', r: RESP, w: ['Sispann notifikasyon sou aparèy sa a.', 'Arrête les notifications sur cet appareil.', 'Stops notifications on this device.'] },
    { p: 'audit', k: 'export_csv', r: ['owner', 'central'], w: ['Telechaje jounal odit la nan yon fichye CSV.', 'Télécharge le journal d\'audit en fichier CSV.', 'Downloads the audit log as a CSV file.'] },
    { p: 'assistant', k: 'asst_send', r: ALL, w: ['Voye kesyon ou bay asistan an.', 'Envoie votre question à l\'assistant.', 'Sends your question to the assistant.'] },
    { p: 'health', k: 'diag_run', r: ['owner', 'central'], w: ['Teste si sèvè yo reponn. Li pa verifye sekirite.', 'Teste si les serveurs répondent. Il ne vérifie pas la sécurité.', 'Tests whether the servers respond. It does not verify security.'] },
    // --- Owner ---
    { p: 'owner', k: 'ow_export', r: ['owner'], w: ['Telechaje yon kopi JSON tout done operasyon yo (dosye, rapò, mesaj, ajan, alèt) kòm sovgad manyèl. Chak telechajman anrejistre nan odit.', 'Télécharge une copie JSON des données (dossiers, rapports, messages, agents, alertes) comme sauvegarde manuelle. Chaque export est journalisé.', 'Downloads a JSON copy of operational data (cases, reports, messages, agents, alerts) as a manual backup. Every export is logged.'] },
    { p: 'owner', k: 'ow_gen_btn', r: ['owner'], w: ['Jenere yon kòd 10 karaktè pou yon moun ak yon wòl ak yon zòn. Kòd la parèt yon sèl fwa, kopye l epi bay moun nan.', 'Génère un code de 10 caractères pour une personne avec un rôle et un périmètre. Le code s\'affiche une fois, copiez-le et donnez-le.', 'Generates a 10-character code for a person with a role and scope. The code shows once, copy it and give it to them.'] },
    { p: 'owner', k: 'ow_copy', r: ['owner'], w: ['Kopye kòd la pou ou kolle l nan yon mesaj.', 'Copie le code pour le coller dans un message.', 'Copies the code so you can paste it into a message.'] },
    { p: 'owner', k: 'ow_revoke', r: ['owner'], w: ['Anile yon kòd ki poko itilize pou li pa sèvi ankò.', 'Annule un code non utilisé pour qu\'il ne serve plus.', 'Cancels an unused code so it cannot be used.'] },
    { p: 'owner', k: 'ow_reset', r: ['owner'], w: ['Kreye yon kòd rekipèrasyon pou yon moun ki bliye modpas li.', 'Crée un code de récupération pour quelqu\'un qui a oublié son mot de passe.', 'Creates a recovery code for someone who forgot their password.'] },
    { p: 'owner', k: 'ow_save', r: ['owner'], w: ['Anrejistre chanjman wòl, estati aktif oswa règ pozisyon.', 'Enregistre les changements de rôle, d\'état actif ou de règle de position.', 'Saves role, active status or location rule changes.'] },
    { p: 'owner', k: 'st_create', r: ['owner'], w: ['Kreye yon depatman oswa yon estasyon nan òganizasyon ou.', 'Crée un département ou une station dans votre organisation.', 'Creates a department or a station in your organization.'] },
    { p: 'owner', k: 'org_create', r: ['owner'], w: ['Kreye yon nouvo òganizasyon (sèlman administratè platfòm).', 'Crée une nouvelle organisation (administrateur de plateforme uniquement).', 'Creates a new organization (platform administrator only).'] },
    { p: 'owner', k: 'org_owner_code', r: ['owner'], w: ['Jenere yon kòd Owner pou responsab yon òganizasyon.', 'Génère un code Owner pour le responsable d\'une organisation.', 'Generates an Owner code for an organization\'s manager.'] },
    { p: 'owner', k: 'ow_kind_cases', r: ['owner'], w: ['Gade done òganizasyon an an lekti sèlman pou sipò. Chak lekti anrejistre nan odit.', 'Consulte les données de l\'organisation en lecture seule pour le support. Chaque lecture est journalisée.', 'Views organization data read-only for support. Every read is logged.'] }
  ];
  function lab(e, l) {
    if (e.label) return e.label;
    var d = window.DC_I18N && window.DC_I18N[l];
    return (d && d[e.k]) || '';
  }
  window.DCAssistantGuide = {
    entries: G,
    labelOf: lab,
    forRole: function (role) { return G.filter(function (e) { return e.p !== 'login' ? e.r.indexOf(role) >= 0 : true; }); },
    find: function (nq, role) {
      var best = null, bs = 0;
      G.forEach(function (e) {
        if (e.p !== 'login' && e.r.indexOf(role) < 0) return;
        ['ht', 'fr', 'en'].forEach(function (l) {
          var lb = lab(e, l).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          if (lb.length >= 3 && nq.indexOf(lb) >= 0 && lb.length > bs) { bs = lb.length; best = e; }
        });
      });
      return best;
    }
  };
})();
