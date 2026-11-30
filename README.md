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

## Five experiences, one codebase

| Persona | Age / group | Shell & tone | What makes it different |
|---|---|---|---|
| **Sem** (student, Groningen) | 20 · *Vibes* | Dark, neon lime, playful | Daily budget, DUO/toeslag income, streaks, challenges, Wrapped, roast mode, splitting costs |
| **Noor** (UX designer, Utrecht) | 27 · *Grip* | Dark, violet/pink | Savings pots (Bali!), "can I afford it?" simulator, subscription radar, PSD2 account (bunq), geo map |
| **Daan** (ZZP, Rotterdam) | 29 · *Hustle* | Dark, amber | Irregular income prediction, business vs private account, VAT reserve, 30-day horizon |
| **Marieke & Peter** (family) | 46 · *Overzicht* | Light, calm green/navy | Financial-health score, net worth, mortgage simulator, investments, insurances, pension gap, kids |
| **Ria** (retired, Haarlem) | 72 · *Rust* | High-contrast, 125% type, 4 big tabs | One number, plain language, read-aloud (speech synthesis), scam alerts, trusted contact, one nudge at a time |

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
js/topup.js      automatic top-up rule (TopUpRule)
js/views4.js     daily banking: Bank tab, pay/transfer, persona questions, push simulation, swipe & pull gestures
js/app.js        shell, routing, onboarding, live service log
```

All data is synthetic. Merchant logos are imitated monograms in brand-like colours, not real logos.
