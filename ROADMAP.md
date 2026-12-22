# DC Security Systems — eta pwojè a

Lejand: **REYÈL** = konekte ak backend epi teste · **DEMO** = done oswa konpòtman simile · **PLANIFYE** = poko fèt.

| Eleman | Eta |
|---|---|
| Koneksyon pa kòd/imèl, aktivasyon, wòl | REYÈL (Supabase Auth + Edge Function `redeem-code`) |
| RLS, odit append-only, aksè pa wòl | REYÈL |
| Konsòl Owner (kòd, itilizatè, odit, lekti audite) | REYÈL |
| Case Center, Agent Center, Network, Field rapò | REYÈL (done nan baz la) |
| Dossiers Pro (rechèch, lekti sèlman) | REYÈL |
| Done nan òganizasyon "DC Demo" (make `[DEMO]`) | DEMO, efase yo oswa ranplase yo lè vrè done yo rive |
| Plizyè òganizasyon/peyi: kreye òganizasyon, kòd Owner pou chak, depatman/estasyon (admin platfòm = premye Owner). Done separe pa RLS | REYÈL (RPC teste). Pa gen chanje òganizasyon nan menm kont; chak Owner konekte ak pwòp kòd li |
| DC Assistant | REYÈL (lokal, san entènèt, san AI deyò): gid pou tout bouton yo (49), ede konekte, reponn selon wòl. Pa gen AI deyò |
| DC Dossiers: rechèch + filtè | REYÈL: rechèch ref/deskripsyon, filtè estati ak tip (nan 100 dènye dosye yo). Asiyasyon dosye: PLANIFYE |
| Dashboard Owner/Central | REYÈL: chif 30 jou (annatant, alèt pa rezoud, ajan k ap pataje), aksyon rapid, avètisman |
| DC Cyber Defense (Owner) | REYÈL pou Account, Access; PASYÈL pou Database ak Data Leak (siyal entèn); PA KONEKTE pou DDoS, Network, Ransomware, Zero-Day (pa gen sous konfime). Limit demann reyèl sou alèt, dosye, mesaj, rapò |
| Sovgad done (Owner) + keepalive GitHub | REYÈL: bouton telechaje JSON (odit) ak workflow chak jou ki pa kite Supabase Free pòz |
| DC Field `index.html` (radar, sib) | DEMO. Kamera ak GPS se reyèl nan telefòn |
| DC Alert: ajan Field mande bakup/danje, estasyon-depatman-Central resevwa ak rezoud (RLS teste, odit) | REYÈL + notifikasyon push (Web Push) pou responsab ki aktive l; bezwen entènèt. Sou iPhone: app la dwe sou ekran dakèy |
| Pataj pozisyon ajan (opt-in), Owner chwazi kiyès ka wè, dènye pozisyon sèlman, efase apre 24 èdtan, chak konsiltasyon audite | REYÈL (RLS/RPC teste). Mete ajou sèlman pandan app la louvri |
| DC Statistics (Owner/Central, chif global san done pèsonèl) | REYÈL |
| Istorik koneksyon ak aksyon administratè (filt nan Audit) | REYÈL |
| Dosye ki konekte (lyen), istwa dosye (kreyasyon, estati, lyen), konsiltasyon audite, pozisyon evènman opsyonèl | REYÈL (RLS teste) |
| Konfimasyon sekirite ajan ("Mwen an sekirite") | REYÈL |
| Estati sèvis pou demann asistans (Nouvo/Resevwa/Rezoud) | REYÈL (DC Alert) |
| Deteksyon reyèl (kapte, kamera) | PLANIFYE, retire nan app la jiskaske ekipman ak tès egziste |
| Rekipèrasyon modpas pa imèl | REYÈL nan kòd; bezwen Site URL ak Redirect URLs nan Supabase |
| Dezaktive sign up piblik | Aksyon manyèl nan Supabase |
| Backup, plan peye | PLANIFYE (anvan vrè done kliyan) |

Pou efase done demo yo: `delete from cases where description like '[DEMO]%'` (idem `field_reports.body`, `messages.body`).
