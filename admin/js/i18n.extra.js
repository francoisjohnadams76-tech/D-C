/* Tradiksyon adisyonèl pou vèsyon Supabase (V2). Ranplase kèk tèks demo ki pa vre ankò. */
(function () {
  var X = {
    ht: {
      demo_badge: "● BETA", side_note: "🔒 Done yo sere nan Supabase. Sèvè a verifye aksè chak wòl (RLS).",
      dash_notice: "<strong>Vèsyon beta.</strong> Sistèm nan konekte ak yon vrè baz done, men li poko fin teste ni odite. Pa antre done sansib reyèl toutotan sa pa fèt.",
      val_demo: "Beta", hint_state: "Konekte ak Supabase", hint_cases: "Sa ou gen dwa wè", hint_agents: "Sa ou gen dwa wè",
      lbl_cases: "Dosye", lbl_agents: "Ajan", cases_notice: "Pa mete non moun, adrès, nimewo telefòn oswa lòt done sansib. Yon rapò oswa akizasyon pa prèv kilpabilite.",
      new_case: "+ Nouvo dosye", th_type: "Kalite", th_agent: "Ajan", th_desc: "Deskripsyon",
      field_saved: "Nòt la anrejistre.", field_label: "Nòt rapò (pa mete done pèsonèl)", net_notice: "Mesaj yo sere nan baz done a. Sèlman moun ki voye a ak wòl destinatè a ka li yo.",
      asst_hello: "Bonjou! Mwen se DC Assistant. Mwen reponn selon mo kle; mwen poko yon vrè modèl AI.", hlth_none: "Supabase konekte", hlth_backend: "Backend",
      footer: "© 2026 DC Security Systems · Detection & Control · Beta V2.0",
      auth_signin: "Konekte", auth_signup: "Kreye yon kont", auth_email: "Imèl", auth_password: "Modpas (omwen 8 karaktè)", auth_name: "Non ou",
      auth_signin_btn: "Konekte", auth_signup_btn: "Kreye kont mwen", auth_switch_up: "Poko gen kont? Kreye youn", auth_switch_in: "Deja gen kont? Konekte",
      auth_sub: "Antre ak imèl ou ak modpas ou.", auth_err: "Erè: ", auth_confirm: "Kont la kreye. Si Supabase mande konfimasyon, verifye imèl ou, epi konekte apre.",
      auth_need: "Ranpli imèl ak modpas (8 karaktè omwen).", loading: "Ap chaje...", load_fail: "Pa t kapab chaje done yo: ",
      pend_title: "Kont ou an atant", pend_text: "Kont ou kreye, men poko aktive. Bay Owner òganizasyon an imèl sa a pou li ba w yon wòl:", pend_check: "Verifye ankò",
      users_title: "Itilizatè òganizasyon an", users_assign: "Bay yon wòl bay yon itilizatè", users_email: "Imèl itilizatè a (li dwe deja kreye yon kont)",
      users_role: "Wòl", users_dept: "Depatman", users_station: "Estasyon", users_active: "Kont aktif", users_none: "— Okenn —", users_save: "Sove",
      users_saved: "Wòl la anrejistre.", th_name: "Non", th_email: "Imèl", th_role: "Wòl", th_active: "Aktif", yes: "Wi", no: "Non",
      ev_profile_assign: "Wòl bay", denied_server: "Sèvè a refize aksyon sa a.", save_fail: "Pa t kapab sove: "
    },
    fr: {
      demo_badge: "● BÊTA", side_note: "🔒 Les données sont stockées dans Supabase. Le serveur vérifie l'accès de chaque rôle (RLS).",
      dash_notice: "<strong>Version bêta.</strong> Le système est connecté à une vraie base de données, mais n'est pas encore entièrement testé ni audité. Ne saisissez pas de données sensibles réelles tant que ce n'est pas fait.",
      val_demo: "Bêta", hint_state: "Connecté à Supabase", hint_cases: "Ce que vous pouvez voir", hint_agents: "Ce que vous pouvez voir",
      lbl_cases: "Dossiers", lbl_agents: "Agents", cases_notice: "Ne saisissez ni nom, ni adresse, ni numéro de téléphone, ni autre donnée sensible. Un rapport ou une accusation ne prouve pas la culpabilité.",
      new_case: "+ Nouveau dossier", th_type: "Type", th_agent: "Agent", th_desc: "Description",
      field_saved: "Note enregistrée.", field_label: "Note de rapport (sans données personnelles)", net_notice: "Les messages sont stockés dans la base de données. Seuls l'expéditeur et le rôle destinataire peuvent les lire.",
      asst_hello: "Bonjour ! Je suis le DC Assistant. Je réponds par mots-clés ; je ne suis pas encore un vrai modèle d'IA.", hlth_none: "Supabase connecté", hlth_backend: "Backend",
      footer: "© 2026 DC Security Systems · Detection & Control · Bêta V2.0",
      auth_signin: "Connexion", auth_signup: "Créer un compte", auth_email: "E-mail", auth_password: "Mot de passe (8 caractères min.)", auth_name: "Votre nom",
      auth_signin_btn: "Se connecter", auth_signup_btn: "Créer mon compte", auth_switch_up: "Pas de compte ? Créez-en un", auth_switch_in: "Déjà un compte ? Connectez-vous",
      auth_sub: "Entrez avec votre e-mail et votre mot de passe.", auth_err: "Erreur : ", auth_confirm: "Compte créé. Si Supabase demande une confirmation, vérifiez votre e-mail, puis connectez-vous.",
      auth_need: "Renseignez l'e-mail et le mot de passe (8 caractères min.).", loading: "Chargement...", load_fail: "Impossible de charger les données : ",
      pend_title: "Compte en attente", pend_text: "Votre compte est créé mais pas encore activé. Donnez cet e-mail à l'Owner de l'organisation pour qu'il vous attribue un rôle :", pend_check: "Revérifier",
      users_title: "Utilisateurs de l'organisation", users_assign: "Attribuer un rôle à un utilisateur", users_email: "E-mail de l'utilisateur (il doit déjà avoir créé un compte)",
      users_role: "Rôle", users_dept: "Département", users_station: "Station", users_active: "Compte actif", users_none: "— Aucun —", users_save: "Enregistrer",
      users_saved: "Rôle enregistré.", th_name: "Nom", th_email: "E-mail", th_role: "Rôle", th_active: "Actif", yes: "Oui", no: "Non",
      ev_profile_assign: "Rôle attribué", denied_server: "Le serveur a refusé cette action.", save_fail: "Échec de l'enregistrement : "
    },
    en: {
      demo_badge: "● BETA", side_note: "🔒 Data is stored in Supabase. The server checks each role's access (RLS).",
      dash_notice: "<strong>Beta version.</strong> The system is connected to a real database but is not yet fully tested or audited. Do not enter real sensitive data until that is done.",
      val_demo: "Beta", hint_state: "Connected to Supabase", hint_cases: "What you can see", hint_agents: "What you can see",
      lbl_cases: "Cases", lbl_agents: "Agents", cases_notice: "Do not enter names, addresses, phone numbers or other sensitive data. A report or accusation is not proof of guilt.",
      new_case: "+ New case", th_type: "Type", th_agent: "Agent", th_desc: "Description",
      field_saved: "Note saved.", field_label: "Report note (no personal data)", net_notice: "Messages are stored in the database. Only the sender and the recipient role can read them.",
      asst_hello: "Hello! I'm DC Assistant. I answer by keywords; I'm not a real AI model yet.", hlth_none: "Supabase connected", hlth_backend: "Backend",
      footer: "© 2026 DC Security Systems · Detection & Control · Beta V2.0",
      auth_signin: "Sign in", auth_signup: "Create account", auth_email: "Email", auth_password: "Password (min. 8 characters)", auth_name: "Your name",
      auth_signin_btn: "Sign in", auth_signup_btn: "Create my account", auth_switch_up: "No account? Create one", auth_switch_in: "Already have an account? Sign in",
      auth_sub: "Sign in with your email and password.", auth_err: "Error: ", auth_confirm: "Account created. If Supabase asks for confirmation, check your email, then sign in.",
      auth_need: "Enter an email and a password (min. 8 characters).", loading: "Loading...", load_fail: "Could not load data: ",
      pend_title: "Account pending", pend_text: "Your account is created but not active yet. Give this email to the organization's Owner so they can assign you a role:", pend_check: "Check again",
      users_title: "Organization users", users_assign: "Assign a role to a user", users_email: "User's email (they must already have created an account)",
      users_role: "Role", users_dept: "Department", users_station: "Station", users_active: "Account active", users_none: "— None —", users_save: "Save",
      users_saved: "Role saved.", th_name: "Name", th_email: "Email", th_role: "Role", th_active: "Active", yes: "Yes", no: "No",
      ev_profile_assign: "Role assigned", denied_server: "The server refused this action.", save_fail: "Could not save: "
    }
  };
  var d = window.DC_I18N;
  for (var l in X) for (var k in X[l]) d[l][k] = X[l][k];
})();
