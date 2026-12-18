# DC Security Systems — Detection & Control

Platfòm pou jere operasyon sekirite, rapò, depatman ak kominikasyon nan yon sèl sistèm.

## Eta aktyèl (pwototip, pa gen backend)

| Chemen | Kontni | Eta |
|---|---|---|
| `index.html` | DC Field: koòdone mobil (kamera, rada, GPS, swivi sib) | Pwototip. Done similasyon, sèlman kamera ak GPS ki vrè |
| `admin/` | Dashboard administratif V2 (beta): login reyèl Supabase, 5 wòl, dosye, ajan, nòt Field, mesaj DC Network, odit + ekspò CSV, gestyon itilizatè pa Owner, 3 lang (HT/FR/EN) | Konekte ak Supabase (baz done + RLS). Beta: poko odite, pa mete done sansib reyèl |

## Achitekti

- **DC Owner**: pwopriyetè, lisans, vèsyon, konfigirasyon
- **DC Central**: sant jesyon santral
- **DC Field**: pèsonèl otorize sou teren

Modil: DC Department, DC Station, Case Center, Agent Center, Access Control, Audit & Reports, DC Network, DC Assistant.

## Prensip sekirite

- Chak itilizatè gen sèlman aksè li otorize genyen
- Tout aksyon enpòtan kite yon tras nan Audit & Reports
- Pa gen siveyans kache oswa kontwòl ilegal
- Respekte lwa sou vi prive ak pwoteksyon done

## Plan devlopman

1. Òganize kòd la (separe HTML/CSS/JS, 3 lang: Kreyòl, Français, English)
2. Fè tout meni ak bouton yo mache
3. Backend reyèl: baz done, otantifikasyon, wòl ak pèmisyon verifye sou sèvè
4. Audit & Reports konekte ak baz done
5. DC Assistant konekte ak yon vrè modèl AI
6. Sipò plizyè òganizasyon ak plizyè peyi

Règ travay: pa efase fonksyon ki egziste, travay etap pa etap, teste chak modil. Yon fonksyon pa konsidere fonksyonèl toutotan li pa konekte ak yon vrè backend epi teste.

## Backend (Supabase, plan Free)

- Pwojè `dc-security` (rejyon us-east-1). URL ak kle piblik (publishable) nan `admin/js/config.js`. Pa janm mete `service_role` nan kòd la.
- Tab: organizations, departments, stations, profiles, cases, agents, field_reports, messages, audit_log.
- Sekirite: Row Level Security sou tout tab. Owner pa gen aksè ak dosye operasyonèl. `audit_log` se append-only (pa gen update/delete, menm pou Owner).
- Nouvo kont kreye enaktif. Se Owner ki ba yo wòl (Access Control → "Bay yon wòl").
- Limit plan Free: pwojè pause apre 1 semèn san aktivite, pa gen backup otomatik. Pase sou plan peye anvan done reyèl kliyan.
