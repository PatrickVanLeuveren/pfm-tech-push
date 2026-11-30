# Lumo — videoplan (18–30 + Ria)

**Kernboodschap:** *Lumo regelt je bankzaken voor je. Jij hoeft alleen iets te doen als het echt nodig is — en je ziet altijd wat je vandaag kunt uitgeven.*
**Slotgedachte:** *Dezelfde slimme motor, een app die met je meegroeit — van je eerste kamer tot je 72e.*

## Formaten
| Cut | Duur | Doel |
|---|---|---|
| Hoofdfilm | 60 s, 9:16 (1080×1920) | socials, pitch, app-store-preview |
| Teaser | 15 s | ads/stories (hook + 3 beats + CTA) |
| Flash | 6 s | bumper (bestaande 5 s-video kan hiervoor) |
| **Feature-spots (5×)** | 20 s elk, 9:16 | losse clips per onderscheidende feature (zie “Feature-spots”); ook te monteren tot een 90 s-extended cut |
| Optioneel | 16:9-versie van de hoofdfilm | presentaties |

Taal: Engelse voice-over (zoals de 5 s-video), Nederlandse variant met dezelfde timing. Stem: Emily (EN) / Ruben (NL) via ElevenLabs. Opnametechniek: `promo/capture.js` (CDP-screencast van de echte app, 1080×1920, UI “gedubd” naar Engels). Nieuw: **`?p=<persona>&r=<scherm>&demo=1`** opent direct de juiste persona + route zonder dev-paneel, merklabel en toasts.

## Verhaalboog
Drie bewegingen: **(1) Ontzorgd** → **(2) Inzicht & doelen** → **(3) Groeit mee**. Elke scene toont één belofte, maximaal 6–8 seconden, met één on-screen zin (caption) en één voice-over-zin.

## Hoofdfilm 60 s — scene voor scene
| # | Tijd | Persona · scherm (`?p=…&r=…`) | Wat we zien | Voice-over (EN) | Caption | Status |
|---|---|---|---|---|---|---|
| 1 | 0–4 | Logo-kaart → Sem home | Lumo-logo, dan “Vrij te besteden” telt op | “Banking is a chore. It doesn’t have to be.” | Your money, without the hassle | ✅ |
| 2 | 4–12 | Sem · bank/home | **Safe-to-spend**: “€75 per dag, vaste lasten al verrekend”; tik → uitleg | “Open Lumo and you know the one number that matters: what you can spend today.” | What can I spend today? | ✅ |
| 3 | 12–22 | Sem · push + inbox | Push: “Afschrijving kan niet betaald worden” → Lumo heeft **automatisch aangevuld** uit spaarrekening; **nooit meer rood staan**, alleen melding achteraf | “A bill that can’t be paid? Lumo tops up your account from savings — so you never go into the red — and only tells you once it’s done.” | Lumo handles it. You get a note. | ✅ (simPush + aanvul-regel) |
| 4 | 22–30 | Sem · agenda → verwacht | Marktplaats €85 “verwacht” → **push “Betaling binnen”**, vinkt zichzelf af, confetti | “Waiting for money from a friend or a buyer? Lumo watches for it and checks it off.” | Know when it lands | ✅ nieuw: `Simuleer: verwachte betaling is binnen` |
| 5 | 30–38 | Sem · potjes → Kan ik dit betalen? | Laptop €1.400 in 4 mnd → groen/oranje oordeel, “vanaf rekening”, potje aanmaken met eigen naam | “Want something big? See if you can afford it — and turn it into a plan in one tap.” | Can I afford it? | ✅ (naam aanpasbaar) |
| 6 | 38–46 | Sem · potje Interrail | **Slimme inleg**: extra storting → inleg daalt, push “je ligt voor op schema”, betaalbaar-check | “Your goal moves with you. Pay extra, and your monthly deposit drops. Fall behind, and Lumo tells you what to do.” | Stay on track | ✅ (potDemo) |
| 7 | 46–54 | **Morph** Sem → Noor → **Ria** | Dezelfde data-lijn, skin wisselt: Vibes (neon) → Rust (serif) → Ria’s grote letters, “Nu / Eraan” | “And as life changes, Lumo changes with you.” | From first flat to retirement | ✅ `dist/morph.html?rec=1&auto=1` |
| 8 | 54–60 | Ria · home (senior-skin) | Groot saldo, “Eraan: deze week”, oplichtingswaarschuwing | “Same smart engine. Calmer on the surface.” → CTA | Lumo — grows with you | ✅ |

Titelkaart-einde: **lumo.** + “Your money, without the hassle.”

## 15 s-teaser
Hook (2 s “Banking is a chore”) → safe-to-spend (3 s) → auto-aanvullen-push (4 s) → “Kan ik dit betalen?” (3 s) → morph naar Ria (2 s) → logo (1 s).

## Feature-spots (20 s elk) — de extra onderscheidende features
Elke spot: hook (3 s) → 2–3 beats met één tik/gebaar per beat → one-liner + logo. Dezelfde opnametechniek en deep links (`?p=…&r=…&demo=1`).

### Spot A — Nooit rood staan (automatisch overboeken)
- **Persona:** Sem (student, krap saldo) · **Route:** `?p=sem&r=more` → inbox
- **Beats:** (1) Meer → *Automatisch aanvullen*: bron = Lumo Sparen, marge €40, max €1.000, schakelaar aan · (2) inbox → *Simuleer: afschrijving kan niet betaald worden* · (3) push “✅ Saldo automatisch aangevuld: €X van Sparen” + ongedaan-maken-knop · (4) saldo-grafiek blijft boven €0.
- **VO:** “Rent due and your balance is short? Lumo moves the money from savings *before* the payment bounces. No red. No stress. You only get a note once it’s done.”
- **Caption:** Never go into the red again.
- **Status:** ✅ bestaat (TopUpRule + push). Let op: alleen een notificatie als de regel is toegepast (zo is het gebouwd).

### Spot B — Pro-spaarregels met simulatie
- **Persona:** Noor (27) · **Route:** `?p=noor&r=pro&demo=1`
- **Beats:** (1) stroomdiagram: inkomen → betaalrekening → potjes met de zes regeltypes · (2) sleep de tijdlijn over 8 weken: stippen = regel afgegaan, salarisdagen · (3) tik *+* op “Salaris-split” (10 → 20%) → simulatie rekent direct opnieuw; hero-cijfer “€X extra gespaard”.
- **VO:** “Set your own rules — save a slice of every salary, round up spending, top up from savings. Then watch the next eight weeks play out before they happen.”
- **Caption:** Rules you can see. Weeks you can preview.
- **Status:** ✅ bestaat. Tip: Noor toont het mooiste verloop; Sem laat zien dat regels ook “aanvullen” triggeren.

### Spot C — Patroonherkenning (“Lumo kent je ritme”)
- **Persona:** Noor of Sem · **Routes:** `?p=noor&r=upcoming` en Meer → *Onder de motorkap*
- **Beats:** (1) Agenda: komende betalingen met **zekerheid** (✅ zeker ≥88%, 🟡 suggestie) en een betalingsvenster “1 dag eerder tot 3 dagen later” · (2) tik een voorspelling → waarom: maandelijks, regelmaat, bedragstabiliteit · (3) Onder de motorkap → *Patroonherkenning live*: aantal patronen, zeker/suggestie, formule 30 % + 35 % + 20 % + 15 %.
- **VO:** “Lumo learns your rhythm — rent, subscriptions, even the train home. It knows what’s coming, how sure it is, and warns you when something’s off.”
- **Caption:** It knows what’s coming.
- **Status:** ✅ bestaat (detect() + UpcomingPayments/Balances + showcase). Voor een B2B/tech-variant: live API-log als overlay.

### Spot D — Locaties & gestures
- **Persona:** Noor (Utrecht, reizen) · **Route:** `?p=noor&r=spend` → tab *Kaart*
- **Beats:** (1) kaart **in kleur** met je uitgaven-clusters, filter op categorie/tag (#reis) · (2) tik een stad → lijst; “Buitenland: €X” · (3) **gestures**: swipe tussen schermen met rubber-band, **omlaag slepen = Vraag Lumo**, in de Wrapped vasthouden = pauze.
- **VO:** “See where your money goes — on a real map. Swipe between screens. Pull down to ask Lumo anything.”
- **Caption:** Your spending, on the map.
- **⚠️ Status echte kaart:** de kaart gebruikt Leaflet (cdnjs) + PDOK/OpenStreetMap-tegels en valt **zonder netwerk terug op een schematische NL-kaart**. In mijn sandbox is internet naar die hosts geblokkeerd, dus de échte tegels heb ik hier niet kunnen zien. **Actie vóór opname:** op een machine mét internet de kaart-scene doorlopen en controleren (zoom, clusters, kleur). Gestures zijn automatisch getest op werking, maar de “gevoel”-kwaliteit (rubber-band, haptiek) is het beste te beoordelen op een echte telefoon.

### Spot E — Roast-modus (social-first, grappig)
- **Persona:** Sem · **Route:** `?p=sem&r=discover` (Roast-modus-schakelaar) → Insights + Wrapped
- **Beats:** (1) Ontdekken → schakel **Roast-modus** aan · (2) Insight-kaart met een eerlijke grap over bezorgen/uitgaan (“Thuisbezorgd kwam 4× langs. Je koelkast is jaloers.”) · (3) **Wrapped** (voice-over, Sem oktober): “Jij bent De Foodie” → delen.
- **VO:** “Want the honest truth about your spending? Flip on roast mode. Lumo won’t sugarcoat it.”
- **Caption:** Your bank, but honest.
- **Status:** ✅ bestaat (bibliotheek met willekeurige, aan patronen gekoppelde zinnen). Let op: **uit** voor Ria/zorg-persona’s (`noRoast`) — bewust.

## Wat ontbreekt/wat zou ik zeker benadrukken (unieke features)
Boven de beloftes uit de brief zijn dit de onderscheidende dingen — kies 1–2 per extra cut:
1. **Nooit rood staan** — regel boekt automatisch over vóór een afschrijving mislukt; melding alleen achteraf (sterkste “ontzorgd”-beeld) → Spot A.
2. **Pro-spaarregels + 8-weken-simulatie** — zes regeltypes, stroomdiagram, sleepbare tijdlijn → Spot B.
3. **Meebewegend spaardoel** met betaalbaar-oordeel en push bij een afwijking.
4. **Lumo Wrapped met voice-over** (Sem, oktober) — meest deelbare, social-first moment.
5. **Cold start** (Emma/Jesse): historie via PSD2 of eigen bank, nudge “voorspellingen ontgrendeld”.
6. **Patroonherkenning + zekerheid** (30 % basis + regelmaat + bedrag + aantal) → Spot C; “Onder de motorkap” als techniek-/B2B-cut.
7. **Kaart in kleur + locaties + gestures** → Spot D (kaart-tegels vóór opname controleren met internet); **roast-modus** → Spot E; zzp-modus (Daan) als extra cut.
8. **Stijl proberen** (18/30, donker/licht) — laat zien dat de ervaring per leeftijd past.
9. **Eén motor, vijf soorten gebruikers** (10 persona’s) — de “meegroeien”-claim concreet maken.

## Productie
1. **Pre-flight (½ dag):** per scene een `?p=&r=&demo=1`-link + vaste klik-/typ-acties in `capture.js` (scenario-array i.p.v. hard-coded); dubbing-woordenboek uitbreiden voor Sem/Ria-schermen.
2. **Voice-over (½–1 dag, incl. 5 spots):** script hierboven → ElevenLabs, 1 take per zin, 2 voor de hook; mastering −16 LUFS.
3. **Opname (1½ dag):** screencast 1080×1920 @30 fps per scene, 2 takes; overlays (captions, logo, push-banners) uit `capture.js`.
4. **Montage (1½ dag):** ffmpeg of CapCut; whoosh-/tik-geluiden bij tikmomenten; zachte beat (rechtenvrij) onder voice-over.
5. **QA:** cijfers in beeld = cijfers in voice-over (zoals bij Wrapped); 9:16 safe zones; ondertitels aan/uit-versie.
6. **Wat ik zelf níét kan:** muziek-licentie kiezen en finale kleurgrading — dat is aan jou/een editor.

## Verbeterkansen in de app (gevonden tijdens het plannen)
**Al gedaan in deze branch**
- ✅ `?r=<route>&demo=1` deep link voor opnames (geen dev-paneel/toasts).
- ✅ **“Betaling binnen”-push**: een verwachte betaling die binnenkomt wordt automatisch afgevinkt mét melding (er was alleen een handmatige knop); demo-knop in de inbox.

**Aanbevolen (nog niet gebouwd)**
- ✅ A. **“Lumo groeit mee”-morph als losse pagina** (`morph.html` → `dist/morph.html`, géén onderdeel van de app): carrousel Sem (20) → Noor (27) → Marieke (46) → Ria (72) met leeftijdsslider, ←/→, autoplay en klikbare echte telefoons (iframes naar `lumo.html?p=…&demo=1`). Opnamemodus: `morph.html?rec=1&auto=1` (verbergt controls). Gebruik dit voor scene 7.
- B. **Historie-realisme:** de saldohistorie van o.a. Sem zakt in de eerste maanden onder €0 (generator controleert alleen de laatste 110 dagen). Opschonen vóór we de historie in beeld brengen.
- C. **Regels bewaren per persona & “dit heb ik voor je gedaan”-feed:** één logboek met alles wat Lumo automatisch deed (aanvullen, afronden, wegsparen, afvinken). Maakt “ontzorgd” tastbaar en is perfect filmmateriaal.
- D. **Verwachte betaling automatisch matchen** op echte transacties (bedrag + tegenpartij + venster) i.p.v. simulatie.
- E. **Scenario-runner** (`promo/scenes.json`) zodat elke cut reproduceerbaar is en NL/EN-versies uit één bron komen.
- F. Pro-modus: regels slepen/volgorde, “wat als”-slider voor salaris, export als plaatje voor socials.
