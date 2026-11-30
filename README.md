# Lumo — PFM for the Dutch market ("je geld, zonder gedoe")

A mobile-first SPA that showcases what a best-in-class Personal Finance Management experience can look like in a daily banking app — built **only** on the ten services you described, with synthetic data and five fully different persona experiences.

* UI language: Dutch · zero dependencies, zero build step · installable PWA · offline-capable
* Everything is seeded and generated relative to *today*, so the demo always feels live (late payments, announced direct debits, salary countdown…).

## Run it

```bash
python3 -m http.server 8000      # then open http://localhost:8000 on your phone/desktop
node build.js                    # optional: bundles everything into dist/lumo.html (single file)
```

Deep links: `/#sem`, `/#noor`, `/#daan`, `/#marieke`, `/#ria`.
On a desktop the phone is framed, with persona quick-switch on the left and a **live service log** on the right (see below). On a phone it is full-bleed; tap `</>` for the log.

## Ten experiences, one codebase

| Persona | Age / group | Shell & tone | What makes it different |
|---|---|---|---|
| **Sem** (student, Groningen) | 20 · *Vibes* | Dark, neon lime, playful | Daily budget, DUO/toeslag income, streaks, challenges, Wrapped, roast mode, splitting costs |
| **Noor** (UX designer, Utrecht) | 27 · *Grip* | Dark, violet/pink | Savings pots (Bali!), "can I afford it?" simulator, subscription radar, PSD2 account (bunq), geo map |
| **Daan** (ZZP, Rotterdam) | 29 · *Hustle* | Dark, amber | Irregular income prediction, business vs private account, VAT reserve, 30-day horizon |
| **Marieke & Peter** (family) | 46 · *Overzicht* | Light, calm green/navy | Financial-health score, net worth, mortgage simulator, investments, insurances, pension gap, kids |
| **Ria** (retired, Haarlem) | 72 · *Rust* | High-contrast, 125% type, 4 big tabs | One number, plain language, read-aloud (speech synthesis), scam alerts, trusted contact, one nudge at a time |
| **Kim** (temp worker, Zwolle) | 31 · *Rust* | Calm, reassuring, **no roast** | Money stress: "pay this first" order, early warning before a debit fails, small-step buffer, allowances (toeslagen), a safe non-judgmental path to debt help |
| **Lotte & Joris** (starters, Nijmegen) | 33 · *Starter* | Light, warm | House + baby: "how much house can we buy?", monthly-cost simulator at a price, closing-costs pot, childcare cost, fair split on the joint account |
| **Emma** (first job, Breda) | 19 · *Nieuw* | Dark, cyan | **New customer, no history**: Lumo is honest about what it does not know yet ("voorlopig"), learns visibly, and can fetch her old bank's history via **PSD2** → predictions unlock |
| **Jesse** (first account ever, Enschede) | 18 · *Nieuw* | Dark, orange | **No other bank to link**: a few questions, his own earlier youth-account data at Lumo Bank (with consent), or simply learning over time |
| **Marloes** (teacher, Heemstede) | 48 · *Zorg* | Light, calm | Caregiver view for her mother **Ria**: she only sees warnings and summaries (unusual debit, low balance, AOW/pension missing), with Ria's consent clearly visible |

## Your use cases → where they live

| Use case | Screen |
|---|---|
| How did I spend my money, where does it go, can I cut down? | **Uitgaven**: period (week / month / *financial month*), stacked series, donut, categories → merchants → transactions, merchant list, geo map, tags, **Slim besparen** calculator (impact on your goals) |
| What are my upcoming payments? | **Agenda**: balance forecast (scrub with finger), list + calendar, filters, "needs attention" |
| How much can I spend now? | **Home → "Vrij te besteden"**: balance + expected income − announced/scheduled/predicted payments − buffer, ÷ days to payday. Tap for the full calculation |
| Did I already receive that money from XYZ? | **Search** ("Heb ik al geld van Vinted?") → answer card: *Yes, €120 on 20 Nov* / *Not yet — expected 27 Nov, window until 1 Dec* |
| Can I afford a €2.000 bike in 6 months? | **Potjes → Kan ik dit betalen?**: live verdict from real cash flow, levers (extend, cut x%, pause a pot), one tap creates the pot + monthly transfer |


## Embedded in a daily banking app

Lumo is not a separate analytics app: it is the "calm layer" of a banking app.

* **Bank tab** (young + family): total balance, swipeable account cards (payment, PSD2, savings, investments), *Betalen · Overboeken · Verzoek · Pas blokkeren*, and **"Lumo kijkt mee"**, the PFM nudges embedded right in the banking home. The 60+ experience embeds the same actions (transfer, block card, call the bank) in its single home screen.
* **Swipe left / right** (or ← → on a keyboard) moves through the pager: Bank → Lumo → Uitgaven → Agenda → Potjes → Ontdek (family: … → Vermogen → Meer).
* **Pull down** from the top at any screen = **Vraag Lumo**: the questions this persona typically has, answered instantly from the services.
* **Push simulation**: after every change Lumo checks whether an upcoming debit can still be paid. If not, a push banner slides in ("Woonbeheer Domstad (€1.150) wordt over 2 dagen afgeschreven, maar je saldo is dan −€402. Schuif €570 van je spaarrekening") with a one-tap fix. Also an unknown-creditor fraud push for 60+. All pushes are collected in the bell inbox; **bell → "Simuleer"** (or *Meer → Simuleer pushbericht*) triggers the scenario on demand. The nudge also appears in Insights on Home.


## Automatic top-up when a debit cannot be paid

Journey: an announced direct debit (or scheduled payment) will not fit the balance → **Lumo tops the account up from an account you choose, just in time** → you get a message **only when the rule was applied**.

1. **Without a rule** the push offers a manual fix ("Schuif € 570") plus **"Altijd automatisch"**.
2. **Rule sheet** (*Bank → Automatisch aanvullen*, push button, or *Meer*): on/off, **source account** (savings, own payment account or another bank via PSD2), **maximum per top-up**, **margin** that stays on the account, a live preview of what would happen now, and the history with **undo**.
3. **With a rule on**, every change triggers a check per account (`UpcomingBalances` for 5 days ahead). A shortfall is covered by a transfer pair (source → account); the user gets *"✅ Saldo automatisch aangevuld: € 860 van Lumo Sparen naar Lumo Betalen, zodat Woonbeheer Domstad (€ 1.150) morgen betaald kan worden"* with **Ongedaan maken**. If nothing is needed there is no message at all.
4. **Edge cases**: source too small or above the maximum → partial top-up plus a clear warning; source empty → "Aanvullen lukt niet" with a way to change the rule.

Simulate it: bell → *Simuleer*, or *Test de regel* in the rule sheet. Code: `js/topup.js` (service `TopUpRule`: `get / set / apply / undo / log`, a **proposed new service**, simulated here).

## The questions each persona wants answered (and how)

Every answer is computed live from the services (shown as chips in "Vraag Lumo"). Source: `L.questions()` in `js/views4.js`.

### Sem · student (18–22)
| Question | Answered by |
|---|---|
| How much can I spend today? | `UpcomingBalances` + `UpcomingPayments` → safe-to-spend ÷ days, minus today's spending |
| Will I make it to the next payout? | `UpcomingBalances` (lowest point of the next 30 days) |
| Has mum & dad's contribution / my Marktplaats sale arrived? | `SearchTransactions` + `Predictions` (+ expected payment window) |
| Which subscriptions can I cancel? | `Predictions` (subscriptions, price rises) |
| When is my Interrail pot full? | `LifeGoal` status |
| Is anything leaving my account that I don't recognise? | `UpcomingPayments` (unknown creditor flag) + refuse |

### Noor · young professional (23–30)
| Question | Answered by |
|---|---|
| How much can I spend now? | `UpcomingBalances` + `UpcomingPayments` |
| Can I afford a €2.000 bike in 6 months? | `LifeGoal.check` + cash-flow headroom → levers → create pot |
| Did Vinted pay me yet? | `SearchTransactions` + expected-payment window ("not yet, until 1 Dec") |
| Am I on track for Bali? | `LifeGoal` (projected vs target) |
| What leaves my account this week? | `UpcomingPayments` |
| Where does my money go? | `AmountsByCategory` + `TransactionSeries` |

### Daan · freelancer
| Question | Answered by |
|---|---|
| How much VAT should I set aside? | `SearchTransactions` (income this period) × 21% + next VAT pattern |
| When will my next invoices arrive? | `UpcomingPayments` + `Predictions` (client patterns with confidence) |
| How much can I withdraw privately? | `UpcomingBalances` on the business account + VAT reserve |
| Is my tax reserve on track? | `LifeGoal` |
| What business costs left this period? | `SearchTransactions` (#zakelijk tag) |

### Marieke & Peter · family (40–60)
| Question | Answered by |
|---|---|
| How are we doing overall? | Health score from `TransactionSeries`, `LifeGoal`, balances |
| What are our fixed costs per month? | `Predictions` (monthly, fixed) |
| What does our family cost per month? | `TransactionSeries` (cash-flow average) |
| Should we repay the mortgage faster? | `LifeGoal` + mortgage simulator (interest saved, years earlier) |
| How much deductible is used? | `SearchTransactions` |
| Are we on track for retirement? | Pension gauge (AOW + pension vs 70% target) |

### Ria · retired (60+)
| Question | Answered by |
|---|---|
| Has my AOW arrived? | `SearchTransactions` + `Predictions` |
| Can I pay everything this month? | `UpcomingBalances` (lowest point ≥ 0) |
| What leaves my account this week? | `UpcomingPayments` |
| Is this direct debit trustworthy? | `UpcomingPayments` (unknown creditor) + one-tap refuse, plus fraud push |
| How much money do I still have? | `UpcomingBalances` |
| What did I spend this month? | `AmountsByCategory` |

## Savings goal that moves with you (adaptive contribution)

A pot can run in **meebewegend** mode. The user chooses the **target**, the **term** (target date), the **day of the month** and the **source account** (own payment account, or a **shared account** such as *Lumo Gezamenlijk*). Lumo keeps the transfer amount up to date by itself:

```
contribution = (target − pot balance) ÷ remaining transfer moments until the target date   (rounded up to whole euros)
```

* **Extra deposit → the contribution goes down. Withdrawal → it goes up.** Changing the target, date or day recalculates too. The scheduled transfer in the agenda follows automatically; the next transfer shows the new amount.
* **Notifications in both directions** (push simulation + inbox): *"Je inleg voor Bali daalt van € 261 naar € 224 door je extra storting"* / *"… stijgt … omdat je € 150 hebt opgenomen"*.
* **Affordability indicator** on every change and in the pot: the new amount is checked against the lowest expected balance of the source account from the transfer date on (`UpcomingBalances`): **green** fits comfortably · **orange** tight · **red** not payable, with fixes (extend the term by *n* months, extra deposit, partner contribution on the joint account, another day).
* **Preview before you confirm** a deposit or withdrawal ("Je inleg daalt naar € X, klaar op dezelfde datum"), a **history** of adjustments with the reason, and a **Meebewegend** switch per pot (off = fixed contribution).
* **Edge cases handled**: day 29/30/31 in short months, leap year, target date right before/after the transfer day, last (smaller) transfer, goal reached, date passed (catch-up amount), today's transfer already executed, shared source account (contribution split pro rata, always adding up exactly).
* **Demo in one minute**: Noor's *Bali* (from her payment account) and Marieke's *Nieuwe keuken* (from the joint account); use *Demo: doe een extra storting* / *Neem geld op* in the inbox. *Vraag Lumo*: "Hoeveel moet ik deze maand in mijn potje stoppen?".

Code: pure calculation core `js/goalcalc.js` (no DOM, tested in Node), `LifeGoal` actions `plan · deposit · withdraw · recalc · afford` in `js/services.js`, UI in `js/views5.js`.

### Tests

```bash
node test/goalcalc.test.js       # 19 tests, no dependencies (also: node --test test/)
```

Covers: deposit lowers and withdrawal raises the contribution (and deposit + withdrawal of the same amount returns to the start), day 31 in short months, leap year / 29 February, year rollover, target date within a month / right before the next transfer / right after the transfer day, goal reached or exceeded, date passed, today's transfer skipped, rounding with a smaller last transfer, step size, shared-account split, green/orange/red affordability, extending the term, and 500 randomised plans that must always hit the target exactly.

## Daan, the freelancer (optimised)

*Facturen & klanten*: invoices are derived from transactions plus open expectations (who still has to pay, how late), per-client revenue, hours and the **urencriterium**, **VAT and income-tax reserve per received invoice** (feeds an adaptive savings goal), private vs business account kept clearly apart, and **business mileage / travel costs**. Own questions in *Vraag Lumo*: "Hoeveel btw moet ik opzij zetten?", "Wie moet mij nog betalen?", "Hoeveel kan ik privé opnemen?", "Haal ik het urencriterium?", "Wat waren mijn zakelijke reiskosten?". Code: `js/zzp.js`.

## Locations and real maps

Transaction geo (`t.geo`: city, lat, lng) drives a **map tab** in *Uitgaven*: filters on period, category and tag (e.g. `#zakelijk`), "where am I most often", spend per city and abroad, business travel. A switch **Schematisch / Echte kaart** loads a real map **lazily** (Leaflet 1.9.4 from cdnjs with SRI; tiles from PDOK BRT Achtergrondkaart, OpenStreetMap as fallback, attribution shown) with themed markers (size = amount); tap a city for its transactions. The schematic Netherlands map is the default **and the fallback** when Leaflet or tiles cannot load (offline, or an embed such as the Artifact that blocks external images). A small map with a pin sits in the transaction detail. Code: `js/locations.js`.

## Native-feeling gestures

Live page swipe with rubber band and pager dots, pull-down **Vraag Lumo** with resistance and haptics, and **drag-to-dismiss** for sheets, the push banner, toasts and Wrapped stories (follows the finger 1:1, closes on distance *or* velocity, springs back otherwise; sheets only close from the top of their scroll). It does not interfere with horizontally scrolling areas, sliders, scrubbable charts, maps or inputs. Touch via touch events, mouse via pointer events, `prefers-reduced-motion` respected, transform/opacity only. Code: `js/gestures.js`.

## Roast mode without an LLM

A library of sentences, **picked at random** (per day and per switch moment, so it does not repeat) and always **tied to a real pattern** (`{placeholders}` are filled with numbers from the services). Never shown for personas with `noRoast` (e.g. Kim, money stress). Code: `js/roast.js`.

### Kim · temp worker with money stress
| Question | Answered by |
|---|---|
| Can I pay my rent? | `UpcomingBalances` (+ early-warning push before a debit fails) |
| What should I pay first? | `UpcomingPayments` (priority order: rent, energy, healthcare first) |
| How much can I spend until my pay? | `UpcomingBalances` + `UpcomingPayments` |
| When do my pay and allowances arrive? | `Predictions` |
| How do I build a buffer? | `LifeGoal` (small adaptive steps) |

### Lotte & Joris · starters (house + baby)
| Question | Answered by |
|---|---|
| How much house can we buy? | `TransactionSeries` (income / cash flow) + mortgage calculation |
| What are our monthly costs at a price? | `UpcomingPayments` + mortgage simulator |
| How much more do we need to save for closing costs? | `LifeGoal` (adaptive pot) |
| What will childcare cost? | `UpcomingPayments` / allowances |

### Marloes · caregiver for her mother
| Question | Answered by |
|---|---|
| Is everything fine with mama? | `UpcomingBalances` + `UpcomingPayments` (summary only) |
| Has mama's AOW and pension arrived? | `SearchTransactions` + `Predictions` |
| Is anything unusual leaving her account? | `UpcomingPayments` (unknown creditor) |
| Can mama pay everything this month? | `UpcomingBalances` |

Daan's questions are listed above; the adaptive-goal question ("Hoeveel moet ik deze maand in mijn potje stoppen?") is added for every persona with an adaptive pot.

## New customer without history (cold start)

A new customer has no transactions, so no patterns and no predictions. **How far the transactions go back is the signal** (`L.histDays()`): few days = "cold", months = normal. Lumo is explicit about what it does and does not know:

* **Works from day 0:** merchant recognition (name, logo, place, category), announced direct debits, scheduled and expected payments, savings pots, the failing-debit push + automatic top-up.
* **Needs history (honestly labelled):** patterns need ≥ 3 observations (weekly after ~3 weeks, monthly after ~3 months). Until then **"vrij te besteden" is marked *voorlopig*** and Lumo keeps **15% extra margin**; trends and comparisons are not shown.
* **"Lumo leert je kennen" card** (Bank + Lumo home): a progress ring, a checklist and a **"what comes when"** timeline.
* **Even kennismaken** (profile): salary, rent, health insurance, phone/internet → **manual patterns that are 100% certain** (`Predictions.create`), so Lumo can predict immediately. An announced direct debit gets a nudge **"Ja, onthoud als vaste last"**.
* **Warm-up paths**
  * **Emma (has an old bank):** *Haal je geschiedenis op* → PSD2 consent (read-only, up to 24 months) → processing steps → patterns, subscriptions and predictions appear within seconds.
  * **Jesse (no PSD2 account to link):** the same questions, plus **his earlier youth-account data at Lumo Bank** (own-bank history, with consent), or just keep learning.
* **When history is loaded (PSD2 *or* own bank): a push + a nudge + an unlock sheet** — *"🔓 Je gegevens zijn gereed — voorspellingen ontgrendeld"* with the number of fixed costs, suggestions and subscriptions found. Manual patterns and expectations that real patterns now cover are removed (no double counting).
* **Unlock rule:** ≥ 60 days of history and ≥ 3 detected patterns.

Code: `js/coldstart.js` (personas, `L.coldState()`, `L.loadHistory()`, `L.checkUnlock()`, the card, the profile and PSD2/own-bank flows, nudges and questions). No new service is needed: `Predictions.create` and PSD2 history are enough.

### Emma · new customer, can link her old bank
| Question | Answered by |
|---|---|
| How much can I spend? | `UpcomingBalances` + `UpcomingPayments` (marked *voorlopig* while cold) |
| Why do I see so few predictions yet? | `Predictions` (days until weekly / monthly patterns unlock) |
| What leaves my account in the next days? | `UpcomingPayments` (announced direct debits) |
| How do I get a better picture faster? | `Predictions` (profile → fetch history from the old bank) |
| Can I spend €150 this weekend? | `UpcomingBalances` |

### Jesse · first account, nothing to link
The same questions as Emma; the "faster" answer points to the profile and to *own earlier data at Lumo Bank* instead of an old bank.

## Domain model (all implemented)

* **Accounts**: payment, external PSD2 (consent badge + *add-account flow* with consent → connect → merchant enrichment → pattern detection), savings with **pots** (name, target, target date, initial, periodic inlay), plus investments & mortgage (family persona). A selector at the top decides which accounts feed every screen.
* **Transactions** → category → parent category · enriched with merchant (name, logo monogram) and geo · custom **tags**.
* **Direct debits** are *announced* days ahead and can be **refused** (unknown creditors are flagged). **Scheduled** one-off / recurring payments can be **edited / deleted**. **Expected payments** are non-executed placeholders (optionally counted in the forecast).
* **Patterns** are detected from transactions (see below): *certain* vs *suggested* (accept / reject), manual create, remove. A pattern has a timing **window** — a payment expected 28 Nov that has not arrived stays "late, may still follow until 1 Dec" before it is called missed.
* **Subscriptions** are recognised from transactions + predictions, with price-increase detection.

## The 10 services (`js/services.js`)

All data access goes through these functions; every call is logged and shown live in the inspector.

| Service | Used for |
|---|---|
| `SearchTransactions` | search, lists, tags, "received?" answers |
| `RetrieveHistory` | past balances (idle-cash nudge, trends) |
| `UpcomingBalances` | forecast chart, safe-to-spend, low-balance nudge |
| `AmountsByCategory` | donut, Wrapped, savings calculator, spike detection |
| `AmountsByMerchant` | merchant tab, category drill-down, Wrapped |
| `TransactionSeries` | week / month / **financial month** bar series, tags |
| `UpcomingPayments` | agenda (predictions + direct debits + scheduled + expected) |
| `Predictions` | `list / accept / reject / restore / remove / create` |
| `LifeGoal` | `list / create / update / remove / check` (feasibility) |
| `Insights` | nudges on Home (price rises, goals, fraud, streaks, opportunities …) |

**Pattern recognition** (real, not hard-coded): group by merchant+account+direction → median interval → classify weekly / monthly / quarterly / every-N-days → `confidence = 30% + 35% interval regularity + 20% amount stability + 15% observations`; ≥ 88% is *certain*, 55–88% a *suggestion*; timing window derived from the observed deviation.

"**Onder de motorkap**" (More → Onder de motorkap) explains the architecture, shows live pattern stats, lets you **run each service** with a sample request and see the JSON, and lists proposed extra services.

## Extra services that would make it even better (to investigate)

`MerchantEnrichment` (real logos, geo, opening hours) · `PaymentRequests` (Tikkie-like, closes the "split" and "received?" loops) · `Benchmarks` (anonymous peers) · `RiskSignals` (new payee / creditor scoring — essential for 60+) · `NotificationDelivery` (consent, caps, quiet hours) · `SubscriptionIntelligence` (cancel links, price feed) · `ConsentManager` (PSD2 180-day renewals) · wealth feeds (investments, mortgage, insurance, pension) · public data (DUO, toeslagen, AOW) · `NaturalLanguage/Voice` · `TrustedContact`.

## Extra services that would unlock more (new in this iteration)

* **`TopUpRule` / `ScheduledTransfers`** (real execution): store the rule server-side, execute the transfer *before* the debit's cut-off, return a result Lumo can notify on (needs mandate/consent for moving money between own accounts and a safeguard against loops).
* **`PushNotification`** (real delivery): today simulated; needs consent, quiet hours and per-nudge frequency caps.
* **`PaymentExecution` / `Transfers`** with *pre-check*: execute "schuif geld" and scheduled payments for real, and expose *predicted-failure* events so Lumo can warn **before** the bank's own R-transaction.
* **`BalanceAlerts` (event stream)**: server-side evaluation so nudges arrive even when the app is closed.
* **`MerchantEnrichment` + `Counterparty`**: logos/geo and recognised payees (also for "is this creditor known?").
* **`IncomeForecast`** for freelancers (invoice pipeline, VAT/tax reserve).
* **`Benchmarks`**, **`SubscriptionIntelligence`**, **`RiskSignals`**, **`TrustedContact`**: see the table above.

## Inspiration (from knowledge of the market — no live research was done)

* **Cleo / Monzo / Revolut** — personality, streaks, humour (→ roast mode, challenges), pots/"Savings Pots".
* **Spotify Wrapped** — shareable story format (→ Lumo Wrapped).
* **Copilot / YNAB / Emma / Plum** — forecast-first thinking, "safe to spend", subscription radar, automated saving.
* **Tikkie / iDEAL culture** — split & request money (→ splits create *expected payments*).
* **Dutch bank apps (ING, ABN AMRO, Rabobank, bunq, Knab)** — fixed-cost overview, savings goals, "Geldzaken"-style insights; Lumo's twist is that insights are *nudges inside the daily banking app*, not a separate analytics tab.
* **Accessibility-first banking for 60+** — large type, single call-to-action, read-aloud, scam education, trusted contact.

## Structure

```
index.html  css/app.css  manifest.webmanifest  sw.js  icon.svg  build.js
js/data.js       domain model, categories, merchants, 5 personas, seeded generator
js/services.js   the 10 services, pattern detection, safe-to-spend, insights
js/ui.js         formatters, logos, SVG charts, sheets, toast, confetti
js/views1.js     home (young/family), spend
js/views2.js     agenda, goals + affordability, discover, subscriptions
js/views3.js     details, forms, accounts/PSD2, search, wealth, senior, services showcase, Wrapped
js/goalcalc.js   pure calculation core of the adaptive savings goal (tested in Node)
js/personas2.js  Kim, Lotte & Joris, Marloes (data)
js/roast.js      roast sentence library
js/topup.js      automatic top-up rule (TopUpRule)
js/coldstart.js  new customers without history: Emma + Jesse, learning card, profile, PSD2/own-bank history, unlock nudge
js/views5.js     adaptive savings goal UI (smart contribution, deposit / withdraw preview, notifications)
js/zzp.js        freelancer layer for Daan (invoices, clients, hours, VAT/tax reserve, mileage)
js/locations.js  map tab, filters, real map (Leaflet, lazy) with schematic fallback
js/gestures.js   swipe, pull-to-ask, drag-to-dismiss
js/views6.js     screens for the new personas (Kim, Lotte & Joris, Marloes)
test/goalcalc.test.js  Node tests for js/goalcalc.js
js/views4.js     daily banking: Bank tab, pay/transfer, persona questions, push simulation, swipe & pull gestures
js/app.js        shell, routing, onboarding, live service log
```

All data is synthetic. Merchant logos are imitated monograms in brand-like colours, not real logos.


## Nieuw: Wrapped met voice-over, stijl proberen, Pro-spaarregels

- **Sem — Wrapped (oktober) met Nederlandse voice-over.** Vast voorbeeld (`js/sem-wrapped.js`), cijfers komen letterlijk overeen met de ingesproken tekst. Audio: `audio/sem-wrapped-1..7.mp3` (ElevenLabs), via `node tools/embed-audio.js` ingebed als data-URI in `js/sem-audio.js` zodat de single-file/Artifact-build ook geluid heeft. Geluid-aan/uit-knop in de story; de slide loopt door zodra de clip klaar is.
- **Stijl proberen** (Meer → *Stijl proberen*, `js/style.js`): donker/licht-schakelaar, *Vibes · 18* (neon, ronde vormen) en *Rust · 30* (ingetogen, serif-koppen, scherpe lijnen). “Terug naar standaard” (ook als zwevend pilletje) herstelt de persona-stijl; de keuze is alleen voor even ervaren (localStorage). De kaart toont nu altijd kleur.
- **Pro: spaarregels** (Meer / Potjes → *Pro*, `js/pro.js`, service `SavingsRules`): zes regeltypes — salaris-split (%), aanvullen uit sparen onder een grens, bovenaf wegsparen boven een grens, slimme inleg (rekent komende weken door), afronden op €1/€2/€5 en een vast bedrag per categorie. Visualiseert de stroom (inkomen → betaalrekening → potjes), simuleert 8 weken op basis van voorspeld inkomen, vaste lasten en variabele uitgaven (sleepbare tijdlijn, week-voor-week, acties) en waarschuwt als een regel het saldo onder €0 duwt. Regels zijn aan/uit en bij te stellen (stappers).

- **Sem — realistischere studentendata:** kamerhuur (€ 495), collegegeld in termijnen (€ 270), rijles (2× € 50 per maand), zorg, stappen en boodschappen; inkomen uit bijbaan, DUO-basisbeurs, zorgtoeslag en bijdrage van pa & ma. De Wrapped-tekst/voice-over is hierop afgestemd (oktober: € 1.511 binnen, € 1.052 vast, € 374 vrij uit).
- **Kan ik dit betalen?** De naam van het potje is aan te passen vóór je het potje aanmaakt.

- **Lumo groeit met je mee** (`morph.html` → `dist/morph.html`): losse presentatiepagina buiten de app; carrousel Sem → Noor → Marieke → Ria met leeftijdsslider en autoplay (`?rec=1&auto=1` voor opnames). Vereist `lumo.html` ernaast.

- **Terugblik** (Meer → *Terugblik: hoe sta ik ervoor?*, `js/review.js`): vier vragen — op schema voor je doelen, alles nog te betalen (laagste verwachte saldo 5 weken), vermogen (sparkline, +/− t.o.v. 1 en 3 maanden: loopt op/af/blijft gelijk) en uitgaven t.o.v. de vorige periode (bij een net gestarte periode: laatste volledige periode vs. die ervoor).
- **Roast in Sems Wrapped:** met Roast-modus aan komt er een extra slide bij na ‘Boodschappen’: *Bezorgen kwam 4× langs (€ 37) → Je koelkast is jaloers. 🧊* (klopt met de oktoberdata; zonder voice-over).
