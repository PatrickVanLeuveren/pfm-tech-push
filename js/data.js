/* Lumo — domeinmodel + synthetische data (alles seeded, relatief aan "vandaag") */
(function () {
  'use strict';
  const L = (window.Lumo = window.Lumo || {});

  /* ---------- datum helpers ---------- */
  const pad = n => String(n).padStart(2, '0');
  const fmtD = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const pD = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), 12);
  const addD = (s, n) => { const d = pD(s); d.setDate(d.getDate() + n); return fmtD(d); };
  const diffD = (a, b) => Math.round((pD(a) - pD(b)) / 864e5);
  const dim = (y, m) => new Date(y, m + 1, 0).getDate();
  const addM = (s, n, day) => {
    const d = pD(s); const t = day || d.getDate();
    const nd = new Date(d.getFullYear(), d.getMonth() + n, 1, 12);
    nd.setDate(Math.min(t, dim(nd.getFullYear(), nd.getMonth())));
    return fmtD(nd);
  };
  const TODAY = fmtD(new Date());
  L.dt = { pad, fmtD, pD, addD, diffD, dim, addM, TODAY };

  /* ---------- rng ---------- */
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const r2 = n => Math.round(n * 100) / 100;

  /* ---------- categorieën (2 niveaus) ---------- */
  L.PARENTS = {
    wonen: { n: 'Wonen', i: '🏠', c: '#8B7CFF' },
    eten: { n: 'Eten & drinken', i: '🍔', c: '#FF9F43' },
    vervoer: { n: 'Vervoer', i: '🚆', c: '#34C7F2' },
    vrijetijd: { n: 'Vrije tijd', i: '🎟️', c: '#FF5C8A' },
    media: { n: 'Abonnementen', i: '📺', c: '#5C8DFF' },
    winkelen: { n: 'Winkelen', i: '🛍️', c: '#FFD23F' },
    gezondheid: { n: 'Gezondheid', i: '🩺', c: '#3DDC97' },
    reizen: { n: 'Reizen', i: '🏝️', c: '#FF6B5C' },
    financieel: { n: 'Financieel', i: '🛡️', c: '#9AA5B8' },
    gezin: { n: 'Kinderen', i: '🧸', c: '#F59E0B' },
    inkomen: { n: 'Inkomen', i: '💼', c: '#3DDC97', income: true },
    sparen: { n: 'Sparen & overboeken', i: '🐷', c: '#64748B', transfer: true }
  };
  const C = (p, n, i) => ({ p, n, i });
  L.CATS = {
    huur: C('wonen', 'Huur / hypotheek', '🔑'), energie: C('wonen', 'Energie', '💡'), gemeente: C('wonen', 'Water & gemeente', '💧'),
    water: C('wonen', 'Water & gemeente', '💧'), internet: C('wonen', 'Internet & mobiel', '📶'), inrichting: C('wonen', 'Inrichting & tuin', '🛋️'),
    supermarkt: C('eten', 'Boodschappen', '🛒'), restaurant: C('eten', 'Restaurants', '🍝'), koffie: C('eten', 'Koffie & snacks', '☕'), bezorgen: C('eten', 'Bezorgen', '🛵'),
    rijles: C('vervoer', 'Rijles', '🚗'), ov: C('vervoer', 'Openbaar vervoer', '🚆'), auto: C('vervoer', 'Auto & brandstof', '⛽'), fiets: C('vervoer', 'Fiets & deelvervoer', '🚲'),
    uitgaan: C('vrijetijd', 'Uitgaan', '🍻'), sport: C('vrijetijd', 'Sport', '🏋️'), hobby: C('vrijetijd', 'Hobby & gaming', '🎮'), cadeaus: C('vrijetijd', 'Cadeaus & goede doelen', '🎁'),
    streaming: C('media', 'Streaming', '📺'), muziek: C('media', 'Muziek', '🎧'), cloud: C('media', 'Apps & cloud', '☁️'),
    kleding: C('winkelen', 'Kleding', '👗'), online: C('winkelen', 'Online shoppen', '📦'), elektronica: C('winkelen', 'Elektronica', '💻'),
    zorg: C('gezondheid', 'Zorgverzekering', '🩺'), apotheek: C('gezondheid', 'Apotheek & drogist', '💊'), verzorging: C('gezondheid', 'Verzorging', '💈'),
    vakantie: C('reizen', 'Vakantie', '✈️'),
    verzekering: C('financieel', 'Verzekeringen', '🛡️'), belasting: C('financieel', 'Belasting', '🏛️'), studie: C('financieel', 'Studieschuld', '🎓'), onderwijs: C('financieel', 'Collegegeld & studie', '🎓'), kosten: C('financieel', 'Bankkosten & overig', '🏦'),
    kinderen: C('gezin', 'Kinderen', '🧸'),
    salaris: C('inkomen', 'Salaris', '💼'), uitkering: C('inkomen', 'Toeslagen & uitkeringen', '🏛️'), bijverdienste: C('inkomen', 'Bijverdiensten', '🛍️'), terug: C('inkomen', 'Terugbetalingen', '🤝'),
    sparen: C('sparen', 'Sparen', '🐷'), interne: C('sparen', 'Overboeking', '🔁')
  };
  // handige afgeleiden
  L.catColor = id => (L.PARENTS[(L.CATS[id] || {}).p] || {}).c || '#888';
  L.isIncomeCat = id => (L.PARENTS[(L.CATS[id] || {}).p] || {}).income;
  L.isTransferCat = id => (L.PARENTS[(L.CATS[id] || {}).p] || {}).transfer;

  /* ---------- merchants (naam + logo + categorie) ---------- */
  // flags: s=abonnement  o=online  p=persoon  d=donkere tekst op logo
  const M = (L.M = {});
  function addM_(table) {
    table.trim().split('\n').forEach(line => {
      const [id, n, t, c, cat, f = ''] = line.trim().split('|');
      M[id] = { id, n, t, c, cat, sub: f.includes('s'), online: f.includes('o'), person: f.includes('p'), dark: f.includes('d'), track: f.includes('t') };
    });
  }
  L.addMerchants = addM_;
  addM_(`ah|Albert Heijn|AH|#00A0E2|supermarkt
jumbo|Jumbo|J|#FFC800|supermarkt|d
lidl|Lidl|L|#0050AA|supermarkt
dirk|Dirk|D|#E2001A|supermarkt
plus|PLUS|+|#00A651|supermarkt
ekoplaza|Ekoplaza|E|#8BC34A|supermarkt|d
starbucks|Starbucks|S|#00704A|koffie
bagels|Bagels & Beans|BB|#F28C28|koffie|d
coco|Coffee Company|CC|#5B3A29|koffie
smullers|Smullers|Sm|#E30613|koffie
mcd|McDonald's|M|#FFC72C|koffie|d
bakker|Bakker Bart|BB|#E8A33D|koffie|d
tb|Thuisbezorgd|TB|#FF8000|bezorgen|o
dominos|Domino's|D|#006491|bezorgen
loetje|Loetje|L|#B0171F|restaurant
wagamama|Wagamama|W|#C8102E|restaurant
sticks|Sticks'n'Sushi|SS|#111827|restaurant
dokter|Café De Dokter|CD|#7A4B2A|restaurant
ns|NS|NS|#FFC917|ov|d
gvb|GVB|G|#0069B4|ov
shell|Shell|S|#FFD500|auto|d
tango|Tango|T|#E30613|auto
parkeer|Parkeren|P|#1F5FBF|auto
felyx|Felyx|F|#00D1A0|fiets|d
swapfiets|Swapfiets|SF|#2C6DF2|fiets|s
ovfiets|OV-fiets|OV|#FFC917|fiets|d
paradiso|Paradiso|PA|#111111|uitgaan
pathe|Pathé|P|#F5A800|uitgaan|d
tm|Ticketmaster|TM|#026CDF|uitgaan|o
bar|Café Het Huis|CH|#7A4B2A|uitgaan
club|Club Aether|CA|#C026D3|uitgaan
basicfit|Basic-Fit|BF|#FF6A13|sport|s
decathlon|Decathlon|DE|#0082C3|sport
steam|Steam|ST|#1B2838|hobby|o
bruna|Bruna|Br|#E2001A|hobby
bol|bol|b|#0000A4|online|o
coolblue|Coolblue|C|#0090E3|online|o
amazon|Amazon|a|#FF9900|online|od
rituals|Rituals|R|#C9A66B|cadeaus|d
kaart|Kaartje2go|K2|#E5197E|cadeaus|o
kwf|KWF Kankerbestrijding|KWF|#00A1DE|cadeaus|s
dierbesch|Dierenbescherming|DB|#E8590C|cadeaus|s
netflix|Netflix|N|#E50914|streaming|so
disney|Disney+|D+|#113CCF|streaming|so
videoland|Videoland|V|#E2001A|streaming|so
spotify|Spotify|S|#1DB954|muziek|sod
yt|YouTube Premium|YT|#FF0000|muziek|so
icloud|iCloud+|iC|#3693F3|cloud|so
adobe|Adobe|Ai|#FA0F00|cloud|so
moneybird|Moneybird|Mb|#00B2A9|cloud|so
zara|Zara|Z|#111111|kleding
hm|H&M|H&M|#E50010|kleding
zalando|Zalando|Z|#FF6900|kleding|o
mm|MediaMarkt|MM|#DF0000|elektronica
apple|Apple|A|#1D1D1F|elektronica|o
ikea|IKEA|IK|#0058A3|inrichting
gamma|Gamma|G|#0067B1|inrichting
intratuin|Intratuin|In|#2E7D32|inrichting
vattenfall|Vattenfall|V|#FFDA00|energie|d
eneco|Eneco|E|#E4003A|energie
vitens|Vitens|Vi|#0072BC|water
ziggo|Ziggo|Z|#FF7A00|internet
odido|Odido|O|#FF6B00|internet
kpn|KPN|KPN|#00A651|internet
simyo|Simyo|Si|#FFD500|internet|d
zk|Zilveren Kruis|ZK|#00A19B|zorg
cz|CZ|CZ|#00A04A|zorg
menzis|Menzis|Mz|#E3001B|zorg
kruidvat|Kruidvat|K|#00A1DE|apotheek
etos|Etos|E|#0D8A3C|apotheek
hema|HEMA|H|#00A3E0|verzorging
cb|Centraal Beheer|CB|#0062AD|verzekering
unive|Univé|U|#E4002B|verzekering
movir|Movir AOV|Mo|#6B21A8|verzekering
bd|Belastingdienst|BD|#1B4F9E|belasting
toesl|Belastingdienst Toeslagen|BT|#1B4F9E|uitkering
svb|SVB|SVB|#E2001A|uitkering
duo|DUO|DUO|#0B5FA5|uitkering
klm|KLM|KL|#00A1DE|vakantie|o
transavia|Transavia|TV|#00B140|vakantie|o
booking|Booking.com|B.|#003580|vakantie|o
airbnb|Airbnb|Ab|#FF5A5F|vakantie|o
flix|FlixBus|FX|#73D700|vakantie|od
bso|Kinderopvang Kleurrijk|KK|#F59E0B|kinderen|d
voetbal|Voetbalclub AFC|AF|#16A34A|kinderen
bartsmit|Bart Smit|BS|#E4002B|kinderen
lumo|Lumo|L|#3DF2B0|sparen|d
marktplaats|Marktplaats|M|#FF6F00|bijverdienste|o
vinted|Vinted|V|#09B1BA|bijverdienste|o
lars|Lars de Boer|LB|#8B5CF6|terug|p
tess|Tess Visser|TV|#EC4899|terug|p
mama|Mama|M|#F472B6|terug|p
peter|Peter|P|#60A5FA|terug|p
marloes|Marloes (dochter)|M|#F472B6|terug|p
kleinkind|Kleinkinderen|KK|#FBBF24|cadeaus|pd
kids|Zakgeld kinderen|ZK|#F59E0B|kinderen|p`);

  /* ---------- steden / geo ---------- */
  L.CITIES = {
    Utrecht: [52.0907, 5.1214], Amsterdam: [52.3676, 4.9041], Rotterdam: [51.9244, 4.4777], 'Den Haag': [52.0705, 4.3007],
    Groningen: [53.2194, 6.5665], Eindhoven: [51.4416, 5.4697], Amersfoort: [52.1561, 5.3878], Haarlem: [52.3874, 4.6462],
    Maastricht: [50.8514, 5.691], Arnhem: [51.9851, 5.8987], Zwolle: [52.5168, 6.083], Breda: [51.5719, 4.7683],
    Nijmegen: [51.8126, 5.8372], Leiden: [52.1601, 4.497], Enschede: [52.2215, 6.8937], Texel: [53.0539, 4.7981],
    Lissabon: [38.7223, -9.1393], Bali: [-8.4095, 115.1889], Barcelona: [41.3874, 2.1686]
  };
  const NL_TRAVEL = ['Amsterdam', 'Rotterdam', 'Den Haag', 'Utrecht', 'Eindhoven', 'Arnhem', 'Breda', 'Leiden', 'Nijmegen', 'Texel'];
  const FIXED_CITY = { paradiso: 'Amsterdam', pathe: null };
  const NO_GEO = new Set(['huur', 'energie', 'water', 'gemeente', 'internet', 'zorg', 'verzekering', 'belasting', 'studie', 'onderwijs', 'uitkering', 'salaris', 'bijverdienste', 'sparen', 'interne', 'terug', 'kosten', 'cloud', 'streaming', 'muziek']);

  /* banken voor "rekening toevoegen" (PSD2) */
  L.BANKS = [
    { id: 'ing', n: 'ING', c: '#FF6200' }, { id: 'abn', n: 'ABN AMRO', c: '#00A651' }, { id: 'rabo', n: 'Rabobank', c: '#0A2A8A' },
    { id: 'sns', n: 'SNS', c: '#7AB800' }, { id: 'bunq', n: 'bunq', c: '#16B7E5' }, { id: 'knab', n: 'Knab', c: '#00B1A9' },
    { id: 'tri', n: 'Triodos', c: '#7B9B1D' }, { id: 'rev', n: 'Revolut', c: '#191C1F' }, { id: 'n26', n: 'N26', c: '#36A18B' },
    { id: 'asn', n: 'ASN Bank', c: '#00457C' }, { id: 'reg', n: 'Regiobank', c: '#E4002B' }, { id: 'wise', n: 'Wise', c: '#9FE870' }
  ];

  /* ---------- persona's ---------- */
  const P = (L.PERSONAS = {});

  P.sem = {
    id: 'sem', name: 'Sem', full: 'Sem Bakker', age: 20, role: 'Student Bedrijfskunde', city: 'Groningen', group: 'young', variant: 'Starter',
    theme: 'dark', ac: '#C6FF3D', ac2: '#2ED8A7', onac: '#10150A', seed: 20, payday: 27, leftover: 70, buffer: 40, rentDay: 1,
    tagline: 'Rondkomen als student, zonder stress', age_band: '18–22',
    blurb: 'Bijbaantje, DUO en pa & ma. Elke euro telt — Lumo laat je zien hoeveel je vandaag écht kunt uitgeven.',
    extraM: `bijbaan|Café De Drie Gezusters|DG|#7A4B2A|salaris
kamer|Studentenhuis Hereweg|SH|#475569|huur
simplon|Simplon|SI|#C026D3|uitgaan
unk1|Win-Win Premium Services|WW|#64748B|kosten
uni|Rijksuniversiteit Groningen|RU|#C8102E|onderwijs
rijschool|Rijschool Van der Meer|RV|#0EA5E9|rijles`,
    acc: [
      { id: 'pay', type: 'payment', bank: 'Lumo', name: 'Lumo Betalen', iban: 'NL21 LUMO 0388 1204 66', bal: 980.4 },
      { id: 'save', type: 'savings', bank: 'Lumo', name: 'Lumo Sparen', iban: 'NL66 LUMO 0388 1204 71', rate: 2.6 }
    ],
    pots: [
      { id: 'rail', n: 'Interrail zomer', i: '🚂', target: 900, months: 8, inlay: 40, initial: 100, start: 4, c: '#2ED8A7' },
      { id: 'lap', n: 'Nieuwe laptop', i: '💻', target: 700, months: 10, inlay: 55, initial: 150, start: 2, c: '#C6FF3D' }
    ],
    rec: [
      { m: 'bijbaan', a: [620, 780], d: 27, cat: 'salaris' },
      { m: 'mama', a: 400, d: 1, cat: 'terug', note: 'Bijdrage pa & ma' },
      { m: 'duo', a: 320, d: 24, cat: 'uitkering', note: 'Studiefinanciering (basisbeurs)' },
      { m: 'toesl', a: 127, d: 20, cat: 'uitkering', note: 'Zorgtoeslag' },
      { m: 'kamer', a: -495, d: 1, cat: 'huur' },
      { m: 'cz', a: -142, d: 1 },
      { m: 'uni', a: -270, d: 3, cat: 'onderwijs', note: 'Collegegeld, termijn' },
      { m: 'rijschool', a: -50, d: 8, cat: 'rijles', note: 'Rijles (1 uur)' },
      { m: 'rijschool', a: -50, d: 22, cat: 'rijles', note: 'Rijles (1 uur)' },
      { m: 'spotify', a: -5.99, d: 7, note: 'Student' },
      { m: 'basicfit', a: -24.99, d: 4 },
      { m: 'simyo', a: -10, d: 15 },
      { m: 'ns', a: [-12, -38], d: [1, 22], cat: 'ov', irregular: true, note: 'Treinreis naar huis' },
      { m: 'netflix', a: -4.5, d: 10, note: 'Gedeeld met huisgenoten', was: [3.99, 2] }
    ],
    vary: [
      { cat: 'supermarkt', m: 140, n: [10, 14], ms: ['lidl', 'jumbo', 'dirk', 'ah'], w: [4, 3, 2, 1] },
      { cat: 'uitgaan', m: 95, n: [5, 8], ms: ['bar', 'simplon', 'club'], we: 1 },
      { cat: 'koffie', m: 20, n: [4, 8], ms: ['coco', 'smullers', 'mcd', 'bagels'] },
      { cat: 'bezorgen', m: 30, n: [2, 4], ms: ['tb', 'dominos'], w: [4, 1] },
      { cat: 'kleding', m: 15, n: [1, 2], ms: ['zalando', 'hm'] },
      { cat: 'hobby', m: 8, n: [1, 2], ms: ['steam'] },
      { cat: 'restaurant', m: 24, n: [1, 2], ms: ['dokter', 'wagamama'] },
      { cat: 'fiets', m: 6, n: [1, 2], ms: ['ovfiets'] }
    ],
    oneoffs: [
      { m: 'marktplaats', a: 85, ago: 14, cat: 'bijverdienste', note: 'Racefiets verkocht' },
      { m: 'tess', a: 23.4, ago: 1, cat: 'terug', note: 'Boodschappen splitsen' }
    ],
    today: [{ m: 'smullers', a: -3.4 }, { m: 'lidl', a: -9.82 }],
    dds: [
      { id: 'dd1', m: 'simyo', a: -10, in: 6, ref: 'Sim-only december', mandate: 'MND-1881' },
      { id: 'dd2', m: 'unk1', a: -29.95, in: 3, ref: 'Gratis proefperiode afgelopen', flag: 'unknown' }
    ],
    sched: [
      { id: 's1', m: 'kamer', a: -495, freq: 'monthly', d: 1, note: 'Huur kamer' },
      { id: 's2', m: 'mama', a: -15, freq: 'once', in: 8, note: 'Cadeautje voor Pa (verjaardag)' }
    ],
    expected: [
      { id: 'e1', label: 'Marktplaats — gamepc', m: 'marktplaats', a: 85, in: -1, note: 'Koper betaalt zodra hij hem heeft opgehaald' },
      { id: 'e2', label: 'Tess — boodschappen', m: 'tess', a: 14.6, in: 4 }
    ],
    tagRules: { cat: { uitgaan: '#weekend', bezorgen: '#luiheid' }, extra: ['#studie', '#huisgenoten'] }
  };

  P.noor = {
    id: 'noor', name: 'Noor', full: 'Noor van Dijk', age: 27, role: 'UX-designer', city: 'Utrecht', group: 'young', variant: 'Grip',
    theme: 'dark', ac: '#7C5CFF', ac2: '#FF5C8A', onac: '#ffffff', seed: 27, payday: 25, buffer: 100, leftover: 190,
    tagline: 'Sparen voor Bali, zonder FOMO', age_band: '23–30',
    blurb: 'Eerste vaste baan, eigen huurwoning, grote dromen. Lumo houdt je vaste lasten, abonnementen en spaardoelen in de gaten.',
    extraM: `wz|Studio Zwart B.V.|SZ|#6D5BF6|salaris
ld|Woonbeheer Domstad|WD|#475569|huur
kapper|Kapper Bas|KB|#0EA5E9|verzorging
unk1|Online Abonnement Service B.V.|OA|#64748B|kosten`,
    acc: [
      { id: 'pay', type: 'payment', bank: 'Lumo', name: 'Lumo Betalen', iban: 'NL58 LUMO 0412 8830 17', bal: 2386.37 },
      { id: 'save', type: 'savings', bank: 'Lumo', name: 'Lumo Sparen', iban: 'NL42 LUMO 0731 2049 55', rate: 2.6 },
      { id: 'bunq', type: 'external', bank: 'bunq', name: 'bunq Reizen', iban: 'NL17 BUNQ 2040 7719 02', bal: 318.2, color: '#16B7E5' }
    ],
    pots: [
      { id: 'bali', n: 'Bali 2027', i: '🌴', target: 3500, months: 9, inlay: 150, initial: 400, start: 6, c: '#2ED8A7', adaptive: true, day: 26, from: 'pay',
        events: [{ ago: 168, kind: 'deposit', amt: 400, note: 'Vakantiegeld' }, { ago: 47, kind: 'withdraw', amt: 150, note: 'Tandarts betaald' }] },
      { id: 'buf', n: 'Noodbuffer', i: '🛟', target: 6000, months: 24, inlay: 100, initial: 2800, start: 10, c: '#7C5CFF' },
      { id: 'fest', n: 'Concerten & festivals', i: '🎟️', target: 600, months: 6, inlay: 80, initial: 120, start: 3, c: '#FF5C8A' }
    ],
    rec: [
      { m: 'wz', a: 2780, d: 25, cat: 'salaris' },
      { m: 'ld', a: -1150, d: 1, cat: 'huur' },
      { m: 'zk', a: -138.45, d: 1 },
      { m: 'vattenfall', a: -92, d: 3 },
      { m: 'ziggo', a: -38.5, d: 8 },
      { m: 'odido', a: -24, d: 15 },
      { m: 'basicfit', a: -29.99, d: 5 },
      { m: 'netflix', a: -13.99, d: 12, was: [11.99, 1] },
      { m: 'spotify', a: -11.99, late: true, was: [10.99, 4] },
      { m: 'disney', a: -8.99, d: 20 },
      { m: 'yt', a: -12.99, d: 22 },
      { m: 'icloud', a: -2.99, d: 18 },
      { m: 'swapfiets', a: -19.5, d: 9 },
      { m: 'ns', a: [-18, -64], d: [1, 20], cat: 'ov', irregular: true },
      { m: 'kapper', a: [-45, -55], every: 42, j: 4 }
    ],
    vary: [
      { cat: 'supermarkt', m: 285, n: [9, 12], ms: ['ah', 'jumbo', 'lidl', 'plus'], w: [5, 3, 2, 1] },
      { cat: 'restaurant', m: 110, n: [3, 5], ms: ['loetje', 'wagamama', 'sticks', 'dokter'], we: 1 },
      { cat: 'koffie', m: 52, n: [8, 12], ms: ['starbucks', 'bagels', 'coco', 'smullers'] },
      { cat: 'bezorgen', m: 55, n: [3, 5], ms: ['tb', 'dominos'], w: [4, 1] },
      { cat: 'uitgaan', m: 70, n: [3, 5], ms: ['bar', 'club', 'paradiso', 'pathe'], we: 1 },
      { cat: 'kleding', m: 60, n: [1, 3], ms: ['zara', 'hm', 'zalando'] },
      { cat: 'online', m: 40, n: [1, 3], ms: ['bol', 'coolblue', 'amazon'] },
      { cat: 'fiets', m: 22, n: [2, 4], ms: ['felyx', 'ovfiets'] },
      { cat: 'apotheek', m: 18, n: [1, 2], ms: ['kruidvat', 'etos'] },
      { cat: 'hobby', m: 20, n: [1, 2], ms: ['steam', 'bruna'] },
      { cat: 'cadeaus', m: 30, n: [1, 2], ms: ['rituals', 'kaart'] },
      { cat: 'vakantie', m: 0, n: [0, 0], ms: ['klm', 'booking'], burst: { k: [4], m: 640, n: 3 }, acc: 'bunq', city: 'Lissabon' }
    ],
    oneoffs: [
      { m: 'marktplaats', a: 120, ago: 9, cat: 'bijverdienste', note: 'Studiolamp verkocht' },
      { m: 'tess', a: 18.4, ago: 0, cat: 'terug', note: 'Tikkie etentje' },
      { m: 'tm', a: -75, ago: 12, note: '2 kaartjes Paradiso', tags: ['#concert'] }
    ],
    today: [{ m: 'starbucks', a: -4.6 }, { m: 'ah', a: -8.35 }],
    dds: [
      { id: 'dd1', m: 'vattenfall', a: -92, in: 3, ref: 'Termijnbedrag december', mandate: 'MND-77410' },
      { id: 'dd2', m: 'basicfit', a: -29.99, in: 6, ref: 'Lidmaatschap december', mandate: 'MND-30211' },
      { id: 'dd3', m: 'unk1', a: -39.95, in: 4, ref: 'Abonnementsfee', flag: 'unknown' }
    ],
    sched: [
      { id: 's1', m: 'ld', a: -1150, freq: 'monthly', d: 1, note: 'Huur' },
      { id: 's2', m: 'mama', a: -60, freq: 'once', in: 9, note: 'Verjaardagscadeau Mam' }
    ],
    expected: [
      { id: 'e1', label: 'Vinted — uitbetaling jas', m: 'vinted', a: 64.5, in: -2, note: 'Uitbetaling duurt meestal 3–5 werkdagen' },
      { id: 'e2', label: 'Lars — Tikkie concert', m: 'lars', a: 37.5, in: 3 },
      { id: 'e3', label: 'Reiskosten werkgever', m: 'wz', a: 86.4, in: 10 }
    ],
    tagRules: { cat: { vakantie: '#portugal', uitgaan: '#social' }, m: { ns: '#werk', tm: '#concert' }, extra: ['#date', '#cadeau', '#werk'] }
  };

  P.daan = {
    id: 'daan', name: 'Daan', full: 'Daan Hoekstra', age: 29, role: 'Freelance developer (ZZP)', city: 'Rotterdam', group: 'young', variant: 'Hustle',
    theme: 'dark', ac: '#FFB84D', ac2: '#FF5C6C', onac: '#1A1100', seed: 29, payday: 1, buffer: 4000, horizon: 30, leftover: 80,
    tagline: 'Wisselend inkomen, vaste rust', age_band: 'ZZP',
    blurb: 'Facturen komen wanneer ze komen. Lumo voorspelt je inkomen, reserveert voor BTW en zet je privé en zakelijk naast elkaar.',
    extraM: `k1|Klant: Studio Nova|SN|#2563EB|salaris
k2|Klant: BRIGHT Agency|BR|#F43F5E|salaris
k3|Klant: Havenbedrijf|HB|#0891B2|salaris
vh|Verhuurder Kralingen|VK|#475569|huur
cowork|Spot Coworking|SC|#16A34A|kosten
greenwheels|Greenwheels|GW|#7AB800|auto
unk1|Domeinregistratie Services|DR|#64748B|kosten
eigenloon|Eigen loon (zakelijk → privé)|EL|#FFB84D|interne|pd`,
    acc: [
      { id: 'pay', type: 'payment', bank: 'Lumo', name: 'Lumo Privé', iban: 'NL09 LUMO 0551 9020 41', bal: 3860.8 },
      { id: 'zak', type: 'external', bank: 'ABN AMRO', name: 'ABN AMRO Zakelijk', iban: 'NL52 ABNA 0612 3344 78', bal: 6415.1, color: '#00A651' },
      { id: 'save', type: 'savings', bank: 'Lumo', name: 'Lumo Sparen', iban: 'NL35 LUMO 0551 9020 99', rate: 2.6 }
    ],
    pots: [
      { id: 'btw', n: 'Btw-reserve dit kwartaal', i: '🧾', target: 0, months: 2, inlay: 0, initial: 0, start: 0, c: '#FFB84D', from: 'zak', adaptive: true, day: 2, biz: true },
      { id: 'tax', n: 'Inkomstenbelasting 2026', i: '🏛️', target: 9800, months: 5, inlay: 450, initial: 2000, start: 10, c: '#FF8A4D', from: 'zak', adaptive: true, day: 2,
        events: [{ ago: 150, kind: 'deposit', amt: 600, note: 'Extra na grote opdracht Havenbedrijf' }] },
      { id: 'jp', n: 'Japan 2027', i: '🗾', target: 4500, months: 10, inlay: 200, initial: 800, start: 5, c: '#FF5C6C' }
    ],
    rec: [
      { m: 'k1', a: [3050, 3350], every: 31, j: 3, cat: 'salaris', acc: 'zak', note: 'Factuur' },
      { m: 'k2', a: [1750, 1950], every: 44, j: 6, cat: 'salaris', acc: 'zak', note: 'Factuur' },
      { m: 'k3', a: [2200, 2600], every: 62, j: 9, cat: 'salaris', acc: 'zak', note: 'Factuur' },
      { m: 'eigenloon', a: -3300, d: 2, acc: 'zak', cat: 'interne', tr: 'pay', note: 'Eigen loon' },
      { m: 'vh', a: -1050, d: 1, cat: 'huur' },
      { m: 'zk', a: -141, d: 1 },
      { m: 'cowork', a: -185, d: 1, acc: 'zak', cat: 'kosten', note: 'Flexplek', tags: ['#zakelijk'] },
      { m: 'adobe', a: -60.5, d: 14, acc: 'zak', tags: ['#zakelijk'] },
      { m: 'moneybird', a: -17, d: 3, acc: 'zak', tags: ['#zakelijk'] },
      { m: 'movir', a: -112, d: 5, acc: 'zak', tags: ['#zakelijk'] },
      { m: 'bd', a: [-2640, -2180], q: 1, d: 29, cat: 'belasting', acc: 'zak', note: 'Btw-aangifte vorig kwartaal', tags: ['#btw'] },
      { m: 'spotify', a: -11.99, d: 19 },
      { m: 'netflix', a: -13.99, d: 12, was: [12.99, 3] }
    ],
    vary: [
      { cat: 'supermarkt', m: 290, n: [9, 12], ms: ['ah', 'jumbo', 'lidl'], w: [4, 3, 2] },
      { cat: 'restaurant', m: 150, n: [4, 6], ms: ['loetje', 'sticks', 'wagamama', 'dokter'], we: 1 },
      { cat: 'koffie', m: 75, n: [12, 18], ms: ['coco', 'starbucks', 'bagels'] },
      { cat: 'bezorgen', m: 85, n: [4, 7], ms: ['tb', 'dominos'], w: [4, 1] },
      { cat: 'uitgaan', m: 75, n: [3, 4], ms: ['bar', 'club', 'pathe'], we: 1 },
      { cat: 'elektronica', m: 120, n: [1, 2], ms: ['mm', 'coolblue', 'apple'], acc: 'zak', tags: ['#zakelijk'] },
      { cat: 'ov', m: 38, n: [3, 5], ms: ['ns', 'gvb'] },
      { cat: 'ov', m: 74, n: [3, 5], ms: ['ns'], acc: 'zak', tags: ['#zakelijk', '#reis'], cities: ['Amsterdam', 'Amsterdam', 'Utrecht', 'Den Haag'], noscale: 1 },
      { cat: 'auto', m: 38, n: [1, 1], ms: ['greenwheels'], acc: 'zak', tags: ['#zakelijk', '#reis'], cities: ['Rotterdam', 'Breda', 'Eindhoven'], noscale: 1 },
      { cat: 'restaurant', m: 42, n: [1, 2], ms: ['wagamama', 'loetje'], acc: 'zak', tags: ['#zakelijk', '#klant'], cities: ['Amsterdam', 'Utrecht'], noscale: 1 },
      { cat: 'fiets', m: 12, n: [1, 3], ms: ['felyx'] }
    ],
    oneoffs: [{ m: 'lars', a: -60, ago: 5, cat: 'terug', note: 'Tikkie voetbal' }],
    today: [{ m: 'coco', a: -3.8 }, { m: 'mcd', a: -7.2 }],
    dds: [
      { id: 'dd1', m: 'moneybird', a: -17, in: 5, ref: 'Boekhoudpakket december', mandate: 'MND-9921' },
      { id: 'dd2', m: 'unk1', a: -64.0, in: 3, ref: 'Verlenging .dev domein (3 jr)', flag: 'unknown' }
    ],
    sched: [{ id: 's1', m: 'vh', a: -1050, freq: 'monthly', d: 1, note: 'Huur' }],
    expected: [
      { id: 'e1', label: 'Factuur Studio Nova — nov', m: 'k1', a: 3267, in: 4, note: 'Betaaltermijn 14 dagen', acc: 'zak', inv: { nr: 'open1', hours: 28.5 } },
      { id: 'e3', label: 'Factuur BRIGHT Agency — okt', m: 'k2', a: 2056.8, in: -9, note: 'Betaaltermijn 30 dagen verstreken', acc: 'zak', inv: { nr: 'open2', hours: 20 } }
    ],
    tagRules: { extra: ['#declarabel', '#privé'] }, biz: true
  };

  P.marieke = {
    id: 'marieke', name: 'Marieke', full: 'Marieke & Peter de Vries', age: 46, role: 'Gezin met 2 kinderen', city: 'Amersfoort', group: 'family', variant: 'Overzicht',
    theme: 'light', ac: '#0E7C5A', ac2: '#1E3A8A', onac: '#ffffff', seed: 46, payday: 24, buffer: 400, leftover: 150, rentDay: 1,
    tagline: 'Grip op het geheel, tijd voor wat telt', age_band: '40–60',
    blurb: 'Hypotheek, kinderen, beleggingen en pensioen — één rustig overzicht van alles wat je financieel bezighoudt.',
    extraM: `wm|Gemeente Amersfoort (Marieke)|GA|#0F766E|salaris
pt|Tech Solutions BV (Peter)|TS|#1D4ED8|salaris
hyp|Lumo Hypotheek|LH|#3DF2B0|huur|d
gem|Gemeente Amersfoort|GA|#0F766E|gemeente
sbbk|SVB Kinderbijslag|SVB|#E2001A|uitkering
unk1|HDI Fonds Service|HF|#64748B|kosten`,
    acc: [
      { id: 'pay', type: 'payment', bank: 'Lumo', name: 'Lumo Gezamenlijk', iban: 'NL74 LUMO 0771 4410 28', bal: 3846.12, shared: [{ n: 'Marieke', w: 3150, c: '#0E7C5A', how: 'salaris op de 24e' }, { n: 'Peter', w: 2100, c: '#60A5FA', how: '€ 2.100 op de 26e vanaf ABN AMRO' }] },
      { id: 'abn', type: 'external', bank: 'ABN AMRO', name: 'ABN AMRO Peter', iban: 'NL03 ABNA 0501 7723 19', bal: 1204.55, color: '#00A651' },
      { id: 'save', type: 'savings', bank: 'Lumo', name: 'Lumo Sparen', iban: 'NL88 LUMO 0771 4410 60', rate: 2.6 },
      { id: 'inv', type: 'invest', bank: 'Lumo', name: 'Lumo Beleggen', iban: 'Beleggingsrekening', value: 48300 },
      { id: 'mtg', type: 'mortgage', bank: 'Lumo', name: 'Hypotheek', iban: 'Annuïteitenhypotheek', debt: 286400, rate: 2.84, fixedUntil: '2031-06-01', monthly: 1263.4, house: 412000 }
    ],
    pots: [
      { id: 'keuken', n: 'Nieuwe keuken', i: '🍳', target: 15000, months: 14, inlay: 400, initial: 3000, start: 12, c: '#0E7C5A', adaptive: true, day: 27, from: 'pay',
        events: [{ ago: 205, kind: 'deposit', amt: 1000, note: 'Belastingteruggave' }, { ago: 88, kind: 'withdraw', amt: 600, note: 'Aanbetaling keukenontwerp' }] },
      { id: 'studie', n: 'Studiefonds kinderen', i: '🎓', target: 20000, months: 36, inlay: 300, initial: 6200, start: 20, c: '#1E3A8A' },
      { id: 'pt', n: 'Vakantie Portugal', i: '☀️', target: 4000, months: 7, inlay: 250, initial: 500, start: 6, c: '#F59E0B' }
    ],
    rec: [
      { m: 'wm', a: 3150, d: 24, cat: 'salaris' },
      { m: 'pt', a: 2870, d: 25, cat: 'salaris', acc: 'abn' },
      { m: 'sbbk', a: 460, q: 2, d: 8, cat: 'uitkering', note: 'Kinderbijslag' },
      { m: 'hyp', a: -1263.4, d: 1, cat: 'huur', note: 'Hypotheek' },
      { m: 'eneco', a: -218, d: 3 },
      { m: 'vitens', a: -34, d: 6 },
      { m: 'gem', a: -96, d: 28, note: 'Gemeentelijke belastingen' },
      { m: 'ziggo', a: -62, d: 8 },
      { m: 'kpn', a: -58, d: 15, note: 'Mobiel gezin' },
      { m: 'menzis', a: -520, d: 1, note: 'Zorgverzekering gezin (4)' },
      { m: 'tango', a: [-58, -96], d: [1, 24], cat: 'auto', irregular: true },
      { m: 'cb', a: -78, d: 10, note: 'Autoverzekering' },
      { m: 'unive', a: -38, d: 10, note: 'Inboedel & opstal' },
      { m: 'netflix', a: -17.99, d: 12, was: [15.99, 1] },
      { m: 'disney', a: -11.99, d: 20 },
      { m: 'spotify', a: -17.99, d: 18, note: 'Family' },
      { m: 'bso', a: -380, d: 5, cat: 'kinderen' },
      { m: 'voetbal', a: -64, d: 7, cat: 'kinderen', note: 'Contributie 2 kinderen' },
      { m: 'peterov', a: -2100, d: 26, acc: 'abn', cat: 'interne', tr: 'pay', note: 'Bijdrage gezamenlijke rekening' },
      { m: 'lumo', a: -300, d: 27, cat: 'sparen', tr: 'inv', note: 'Maandelijkse beleggingsinleg' }
    ],
    vary: [
      { cat: 'supermarkt', m: 780, n: [18, 24], ms: ['ah', 'jumbo', 'plus', 'ekoplaza'], w: [5, 3, 2, 1] },
      { cat: 'restaurant', m: 160, n: [3, 5], ms: ['loetje', 'wagamama', 'dokter'], we: 1 },
      { cat: 'koffie', m: 40, n: [4, 8], ms: ['bakker', 'starbucks', 'mcd'] },
      { cat: 'auto', m: 200, n: [4, 7], ms: ['shell', 'tango', 'parkeer'], w: [3, 3, 1] },
      { cat: 'kinderen', m: 90, n: [2, 4], ms: ['bartsmit', 'hema'] },
      { cat: 'kleding', m: 130, n: [2, 4], ms: ['hm', 'zara', 'zalando'] },
      { cat: 'uitgaan', m: 60, n: [2, 3], ms: ['pathe', 'bar'], we: 1 },
      { cat: 'sport', m: 40, n: [1, 2], ms: ['decathlon'] },
      { cat: 'cadeaus', m: 50, n: [1, 2], ms: ['rituals', 'kaart', 'bruna'] },
      { cat: 'bezorgen', m: 45, n: [1, 2], ms: ['tb', 'dominos'] },
      { cat: 'apotheek', m: 35, n: [1, 3], ms: ['kruidvat', 'etos'] },
      { cat: 'inrichting', m: 70, n: [1, 2], ms: ['gamma', 'ikea', 'intratuin'] },
      { cat: 'auto', m: 240, n: [4, 6], ms: ['shell', 'tango'], acc: 'abn' },
      { cat: 'restaurant', m: 140, n: [4, 6], ms: ['dokter', 'wagamama', 'mcd'], acc: 'abn', we: 1 },
      { cat: 'hobby', m: 90, n: [2, 3], ms: ['steam', 'bruna'], acc: 'abn' },
      { cat: 'vakantie', m: 0, n: [0, 0], ms: ['transavia', 'booking', 'airbnb'], burst: { k: [5], m: 2400, n: 4 }, city: 'Barcelona' }
    ],
    oneoffs: [
      { m: 'zk', a: -232, ago: 40, cat: 'zorg', note: 'Eigen risico (ziekenhuis)', tags: ['#eigenrisico'] }
    ],
    today: [{ m: 'ah', a: -34.7 }, { m: 'bakker', a: -9.4 }],
    dds: [
      { id: 'dd1', m: 'vitens', a: -34, in: 2, ref: 'Drinkwater december', mandate: 'MND-4410' },
      { id: 'dd2', m: 'cb', a: -78, in: 5, ref: 'Autoverzekering', mandate: 'MND-2290' },
      { id: 'dd3', m: 'unk1', a: -129, in: 3, ref: 'Fondsservice jaarpremie', flag: 'unknown' }
    ],
    sched: [
      { id: 's1', m: 'kids', a: -20, freq: 'weekly', d: 6, note: 'Zakgeld Sophie & Noah' },
      { id: 's2', m: 'mama', a: -75, freq: 'once', in: 11, note: 'Cadeau verjaardag oma' }
    ],
    expected: [
      { id: 'e1', label: 'Belastingteruggave 2025', m: 'bd', a: 312, in: 12, note: 'Voorlopige aanslag — komt binnen 6 weken' },
      { id: 'e2', label: 'Tandarts: terugbetaling zorgverzekeraar', m: 'menzis', a: 86, in: -3, note: 'Declaratie 4 weken geleden ingediend' }
    ],
    ins: [
      { n: 'Zorgverzekering (4 personen)', m: 'menzis', mo: 520, note: 'Eigen risico: €232 van €385 verbruikt', tip: null },
      { n: 'Autoverzekering (WA+Casco)', m: 'cb', mo: 78, note: 'Gemiddeld €66 voor jouw profiel', tip: { save: 144, text: 'Vergelijk en bespaar ±€144 per jaar' } },
      { n: 'Inboedel & opstal', m: 'unive', mo: 38, note: 'Dekking uitgebreid in 2024', tip: null },
      { n: 'Aansprakelijkheid & reis', m: 'unive', mo: 22, note: 'Wereldwijde dekking', tip: null }
    ],
    holdings: [
      { n: 'Wereld Aandelen ETF', t: 'VWRL', v: 31200, p: 9.2 }, { n: 'Duurzame Aandelen ETF', t: 'SUSW', v: 9850, p: 6.1 },
      { n: 'Obligaties ETF', t: 'EUNA', v: 5100, p: 1.4 }, { n: 'Cash in portefeuille', t: 'EUR', v: 2150, p: 0 }
    ],
    pension: { retireAge: 67, aow: 1480, pension: 2060, nowNet: 6020, target: 0.7 },
    tagRules: { cat: { kinderen: '#kids', vakantie: '#vakantie' }, extra: ['#gezin', '#auto'] }
  };

  P.ria = {
    id: 'ria', name: 'Ria', full: 'Ria Kuipers', age: 72, role: 'Gepensioneerd', city: 'Haarlem', group: 'senior', variant: 'Rust',
    theme: 'senior', ac: '#0A4FD6', ac2: '#0A7A43', onac: '#ffffff', seed: 72, payday: 24, buffer: 300, leftover: 260,
    tagline: 'Rust in je hoofd, veilig je geld', age_band: '60+',
    blurb: 'Grote letters, duidelijke taal en een vertrouwenspersoon die meekijkt. Zodat je nooit hoeft te twijfelen.',
    extraM: `ab|ABP Pensioen|ABP|#0B5FA5|salaris
gem|Gemeente Haarlem|GH|#0F766E|gemeente
kapsalon|Kapsalon Marlies|KM|#EC4899|verzorging
hovenier|Hovenier Jan|HJ|#16A34A|inrichting
zorgthuis|Buurtzorg Thuishulp|BZ|#0EA5E9|verzorging
unk1|Total Protection Services Ltd|TP|#64748B|kosten`,
    acc: [
      { id: 'pay', type: 'payment', bank: 'Lumo', name: 'Lumo Betalen', iban: 'NL12 LUMO 0229 6671 08', bal: 3104.6 },
      { id: 'save', type: 'savings', bank: 'Lumo', name: 'Lumo Sparen', iban: 'NL90 LUMO 0229 6671 15', rate: 2.6 }
    ],
    pots: [
      { id: 'kk', n: 'Cadeaus kleinkinderen', i: '🎁', target: 600, months: 4, inlay: 60, initial: 120, start: 6, c: '#F59E0B' },
      { id: 'oor', n: 'Nieuw gehoorapparaat', i: '👂', target: 1800, months: 3, inlay: 200, initial: 300, start: 6, c: '#0A4FD6' },
      { id: 'uit', n: 'Rust & nalatenschap', i: '🕊️', target: 9500, months: 12, inlay: 250, initial: 2400, start: 18, c: '#0A7A43' }
    ],
    rec: [
      { m: 'svb', a: 1386.2, d: 22, cat: 'uitkering', note: 'AOW' },
      { m: 'ab', a: 1142.75, d: 24, cat: 'salaris', note: 'Pensioen' },
      { m: 'cz', a: -151, d: 1 },
      { m: 'eneco', a: -156, d: 3 },
      { m: 'gem', a: -118, d: 28, note: 'Gemeentelijke belastingen' },
      { m: 'vitens', a: -29, d: 9 },
      { m: 'ziggo', a: -49, d: 8, note: 'Internet & tv' },
      { m: 'kpn', a: -19, d: 14, note: 'Mobiel' },
      { m: 'unive', a: -22, d: 10, note: 'Inboedelverzekering' },
      { m: 'kwf', a: -10, d: 15 },
      { m: 'dierbesch', a: -7.5, d: 15 },
      { m: 'zorgthuis', a: -85, d: 16, cat: 'verzorging', note: 'Eigen bijdrage thuishulp' },
      { m: 'ns', a: [-12, -34], d: [1, 25], cat: 'ov', irregular: true, note: 'Dagretour' },
      { m: 'kapsalon', a: [-34, -38], every: 35, j: 3, cat: 'verzorging' },
      { m: 'hovenier', a: [-165, -190], every: 42, j: 5, cat: 'inrichting' }
    ],
    vary: [
      { cat: 'supermarkt', m: 330, n: [12, 16], ms: ['ah', 'plus', 'jumbo'], w: [5, 3, 2] },
      { cat: 'apotheek', m: 40, n: [1, 3], ms: ['kruidvat', 'etos'] },
      { cat: 'verzorging', m: 35, n: [1, 2], ms: ['hema'] },
      { cat: 'restaurant', m: 90, n: [2, 3], ms: ['dokter', 'bakker'], we: 1 },
      { cat: 'cadeaus', m: 80, n: [2, 3], ms: ['kaart', 'bruna', 'rituals'] },
      { cat: 'inrichting', m: 40, n: [1, 2], ms: ['intratuin'] },
      { cat: 'ov', m: 28, n: [1, 2], ms: ['ns'] },
      { cat: 'auto', m: 60, n: [2, 3], ms: ['shell', 'tango'] },
      { cat: 'koffie', m: 35, n: [3, 5], ms: ['bakker', 'smullers'] },
      { cat: 'uitgaan', m: 45, n: [1, 2], ms: ['pathe'] },
      { cat: 'vakantie', m: 0, n: [0, 0], ms: ['booking'], burst: { k: [3], m: 780, n: 2 }, city: 'Texel' }
    ],
    oneoffs: [],
    today: [{ m: 'ah', a: -17.45 }],
    dds: [
      { id: 'dd1', m: 'eneco', a: -156, in: 3, ref: 'Termijnbedrag december', mandate: 'MND-0071' },
      { id: 'dd2', m: 'gem', a: -118, in: 4, ref: 'Gemeentelijke belastingen', mandate: 'MND-0102' },
      { id: 'dd3', m: 'unk1', a: -299, in: 2, ref: 'Beveiligingspakket 1 jaar', flag: 'unknown' }
    ],
    sched: [
      { id: 's1', m: 'kleinkind', a: -25, freq: 'once', in: 15, note: 'Sinterklaascadeau kleinkinderen' }
    ],
    expected: [
      { id: 'e1', label: 'Bijdrage Marloes (cadeaus)', m: 'marloes', a: 40, in: 6 }
    ],
    trusted: { name: 'Marloes', rel: 'dochter' },
    tagRules: { extra: ['#familie', '#gezondheid'] }
  };

  /* ---------- generator ---------- */
  L.generate = function (pid) {
    const cfg = P[pid];
    const R = rng(cfg.seed * 7919 + 13);
    const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
    const pick = a => a[Math.floor(R() * a.length)];
    const wpick = (a, w) => { if (!w) return pick(a); const t = w.reduce((x, y) => x + y, 0); let r = R() * t; for (let i = 0; i < a.length; i++) { r -= (w[i] || 1); if (r <= 0) return a[i]; } return a[a.length - 1]; };
    const home = L.CITIES[cfg.city];
    if (cfg.extraM) addM_(cfg.extraM);
    M.peterov = { id: 'peterov', n: 'Overboeking Peter', t: 'P', c: '#60A5FA', cat: 'interne', person: true };
    const tdy = pD(TODAY);
    const tdyDay = tdy.getDate();
    const ym = k => { const d = new Date(tdy.getFullYear(), tdy.getMonth() - k, 1, 12); return { y: d.getFullYear(), m: d.getMonth(), dim: dim(d.getFullYear(), d.getMonth()) }; };
    const dateIn = (k, day) => { const { y, m, dim: dd } = ym(k); return fmtD(new Date(y, m, Math.max(1, Math.min(day, dd)), 12)); };
    const tx = [];
    const accOf = id => cfg.acc.find(a => a.id === id);

    // potten → merchants
    cfg.pots.forEach(p => { M['pot_' + p.id] = { id: 'pot_' + p.id, n: 'Potje: ' + p.n, t: p.i, c: p.c, cat: 'sparen', person: true, pot: true }; });

    function geo(mid, forceCity) {
      const m = M[mid]; if (!m || m.online || m.person || NO_GEO.has(m.cat)) return forceCity && L.CITIES[forceCity] ? mk(forceCity, 0.01) : null;
      let city = forceCity || FIXED_CITY[mid] || cfg.city;
      if (!forceCity && !FIXED_CITY[mid] && ['restaurant', 'uitgaan', 'koffie', 'ov', 'kleding'].includes(m.cat) && R() < 0.2) city = pick(NL_TRAVEL);
      return mk(city, city === cfg.city ? 0.03 : 0.012);
    }
    function mk(city, j) { const b = L.CITIES[city]; return { c: city, lat: +(b[0] + (R() - .5) * j * 2).toFixed(4), lng: +(b[1] + (R() - .5) * j * 2.6).toFixed(4) }; }
    function tagsFor(t) {
      const tr = cfg.tagRules || {}; const out = [];
      if (tr.cat && tr.cat[t.cat]) out.push(tr.cat[t.cat]);
      if (tr.m && tr.m[t.m]) out.push(tr.m[t.m]);
      if (t.xtags) out.push(...t.xtags);
      if (!out.length && tr.extra && !L.isIncomeCat(t.cat) && !L.isTransferCat(t.cat) && R() < 0.045) out.push(pick(tr.extra));
      return [...new Set(out)];
    }
    function push(o) {
      const m = M[o.m]; o.cat = o.cat || m.cat; o.acc = o.acc || 'pay'; o.a = r2(o.a);
      o.geo = o.geo !== undefined ? o.geo : geo(o.m, o.city); o.tags = tagsFor(o); delete o.xtags; delete o.city;
      tx.push(o);
    }

    /* 1. terugkerend */
    const payday = cfg.payday;
    cfg.rec.forEach(r => {
      const amt = () => Array.isArray(r.a) ? r2(r.a[0] + (r.a[1] - r.a[0]) * R()) : r.a;
      const m = M[r.m]; const acc = r.acc || 'pay';
      const emit = (date, k) => {
        if (date > TODAY) return;
        if (r.late && date === addD(TODAY, -1)) return; // juist deze betaling is "nog niet binnen"
        let a = amt(); if (r.was && k >= r.was[1]) a = Math.abs(r.was[0]) * Math.sign(r.a);
        const o = { d: date, a, m: r.m, acc, cat: r.cat, note: r.note, rid: r.m + '|' + acc, xtags: r.tags };
        if (r.tr) { o.transfer = true; push(o); push({ d: date, a: -a, m: r.m, acc: r.tr, cat: r.cat || 'sparen', note: r.note, transfer: true, rid: r.m + '|' + r.tr, geo: null }); }
        else push(o);
      };
      if (r.every) {
        let d = addD(TODAY, -(13 * 30 + ri(0, 20)) + ri(0, r.every)); const jit = r.j != null ? r.j : 2;
        while (d <= TODAY) { emit(d, 0); d = addD(d, r.every + ri(-jit, jit)); }
      } else {
        for (let k = 13; k >= 0; k--) {
          if (r.q != null && (k % 3) !== r.q) continue;
          if (r.start != null && k > r.start) continue;
          let day = Array.isArray(r.d) ? ri(r.d[0], r.d[1]) : r.d;
          if (r.late) day = pD(addD(TODAY, -1)).getDate();
          if (!r.late && r.d && !Array.isArray(r.d) && !r.irregular) { /* vaste dag; weekend → vrijdag-effect voor salaris */ if (r.cat === 'salaris') { const dt0 = pD(dateIn(k, day)); const wd = dt0.getDay(); if (wd === 6) day -= 1; if (wd === 0) day -= 2; } }
          emit(dateIn(k, day), k);
        }
      }
    });
    // spaarpotjes: maandelijkse inleg (+ startbedrag)
    const inlayDay = Math.min(28, payday + 1 > 28 ? 2 : payday + 1);
    const potTx = (p, date, amt, o) => {
      const src = p.from || 'pay'; o = o || {};
      push(Object.assign({ d: date, a: -amt, m: 'pot_' + p.id, acc: src, cat: 'sparen', transfer: true, pot: p.id, rid: o.manual ? undefined : 'pot_' + p.id + '|pay', geo: null, auto: !o.manual }, o.extra));
      push(Object.assign({ d: date, a: amt, m: 'pot_' + p.id, acc: 'save', cat: 'sparen', transfer: true, pot: p.id, rid: o.manual ? undefined : 'pot_' + p.id + '|save', geo: null, auto: !o.manual }, o.extra));
    };
    const potHist = {};
    cfg.pots.forEach(p => {
      if (p.biz) { potHist[p.id] = []; return; } // btw-reserve wordt per factuur opgebouwd (js/biz.js)
      if (p.adaptive && L.GoalCalc) {
        /* meebewegend: simuleer de historie — elke maand (doel − saldo) / resterende momenten, plus extra stortingen/opnames */
        const G = L.GoalCalc; const until = addM(TODAY, p.months, 1); const startD = dateIn(p.start, p.day);
        let cur = p.initial; const hist = []; let amt = null;
        const plan0 = G.plan({ target: p.target, current: cur, today: startD, until, day: p.day });
        hist.push({ d: addD(startD, -3), kind: 'create', to: plan0.amount, note: 'Potje aangemaakt: ' + L.eur0(p.target) + ' vóór ' + until.slice(8, 10).replace(/^0/, '') + ' ' + L.MON[+until.slice(5, 7) - 1] + ' ' + until.slice(0, 4) });
        amt = plan0.amount;
        const evs = [];
        for (let k = p.start; k >= 0; k--) { const d = dateIn(k, p.day); if (d <= TODAY) evs.push({ d, kind: 'auto' }); }
        (p.events || []).forEach(e => evs.push(Object.assign({ d: addD(TODAY, -e.ago) }, e)));
        evs.sort((a, b) => a.d.localeCompare(b.d) || (a.kind === 'auto' ? -1 : 1));
        evs.forEach(e => {
          if (e.kind === 'auto') {
            const pl = G.plan({ target: p.target, current: cur, today: e.d, until, day: p.day }); if (pl.status !== 'ok') return;
            const a = pl.dates[0].amount; if (Math.abs(a - amt) >= 1) { hist.push({ d: e.d, kind: 'recalc', from: amt, to: a, note: 'Herberekend' }); }
            amt = a; potTx(p, e.d, a); cur = r2(cur + a);
          } else {
            const sign = e.kind === 'deposit' ? 1 : -1; potTx(p, e.d, sign * e.amt, { manual: true, extra: { note: (sign > 0 ? 'Extra storting' : 'Opname') + (e.note ? ' · ' + e.note : '') } }); cur = r2(cur + sign * e.amt);
            const pl = G.plan({ target: p.target, current: cur, today: e.d, until, day: p.day, skipToday: true });
            hist.push({ d: e.d, kind: e.kind, amt: e.amt, from: amt, to: pl.amount, note: e.note }); amt = pl.amount;
          }
        });
        potHist[p.id] = hist.reverse();
        return;
      }
      for (let k = p.start; k >= 0; k--) {
        const date = dateIn(k, p.day || inlayDay); if (date > TODAY) continue;
        potTx(p, date, p.inlay);
      }
    });

    /* 2. variabel */
    cfg.vary.forEach(v => {
      for (let k = 13; k >= 0; k--) {
        const { dim: dd } = ym(k); const lastDay = k === 0 ? tdyDay - 1 : dd; if (lastDay < 1) continue;
        let n = v.n[1] ? ri(v.n[0], v.n[1]) : 0; let tot = v.m * (0.82 + R() * 0.36);
        const season = (k === 1 || k === 12) && ['cadeaus', 'online', 'kleding'].includes(v.cat) ? 1.5 : 1;
        tot *= season;
        if (k === 0) { n = n ? Math.max(1, Math.round(n * (lastDay + 1) / dd)) : 0; tot *= (lastDay + 1) / dd; }
        if (v.burst && v.burst.k.includes(k)) { n += v.burst.n; tot += v.burst.m; }
        if (n <= 0 || tot <= 0) continue;
        const ws = Array.from({ length: n }, () => 0.5 + R() * 1.5); const sw = ws.reduce((a, b) => a + b, 0);
        const cheap = tot / n < 12;
        for (let i = 0; i < n; i++) {
          let amt = tot * ws[i] / sw; amt = cheap ? Math.round(amt * 20) / 20 : r2(amt); amt = Math.max(1.2, amt);
          let day = ri(1, lastDay);
          if (v.we) for (let t = 0; t < 3; t++) { const wd = new Date(ym(k).y, ym(k).m, day, 12).getDay(); if (wd === 5 || wd === 6 || wd === 0) break; day = ri(1, lastDay); }
          const mid = wpick(v.ms, v.w);
          push({ d: dateIn(k, day), a: -amt, m: mid, acc: v.acc || 'pay', cat: v.cat, v: !v.noscale && !(v.burst && v.burst.k.includes(k) && v.m === 0), city: v.city && v.burst && v.burst.k.includes(k) ? v.city : v.cities ? pick(v.cities) : undefined, xtags: v.tags });
        }
      }
    });

    /* 3. eenmalig + vandaag */
    (cfg.oneoffs || []).forEach(o => push({ d: addD(TODAY, -o.ago), a: o.a, m: o.m, acc: o.acc || 'pay', cat: o.cat, note: o.note, xtags: o.tags }));
    (cfg.today || []).forEach(o => push({ d: TODAY, a: o.a, m: o.m, acc: o.acc || 'pay' }));

    /* kalibratie: variabele uitgaven schalen zodat de cashflow sluit (geen eindeloos groeiend/negatief saldo) */
    const months = 6;
    const since = addD(TODAY, -182);
    cfg.acc.filter(a => a.type === 'payment' || a.type === 'external').forEach(a => {
      let inc = 0, fx = 0, vr = 0;
      tx.forEach(t => { if (t.acc !== a.id || t.d < since) return; if (t.v) vr += -t.a; else if (t.a > 0) inc += t.a; else fx += t.a; });
      if (vr <= 0 || inc <= 0) return;
      const target = (cfg.leftover || 60) * (a.id === 'pay' ? 1 : 0.25) * months;
      const f = Math.max(0.35, Math.min(2.6, (inc + fx - target) / vr));
      tx.forEach(t => { if (t.acc === a.id && t.v) { const cheap = -t.a < 12; t.a = -Math.max(1.2, cheap ? Math.round(-t.a * f * 20) / 20 : r2(-t.a * f)); } });
    });
    tx.sort((a, b) => b.d.localeCompare(a.d) || (b.a - a.a));
    tx.forEach((t, i) => { t.id = 't' + (i + 1); });

    /* 4. rekeningen + saldi + potten */
    const sumAcc = id => tx.filter(t => t.acc === id).reduce((s, t) => s + t.a, 0);
    // saldo zo kiezen dat de historie nergens onder een veilige ondergrens zakt
    cfg.acc.filter(a => a.type === 'payment' || a.type === 'external').forEach(a => {
      const byd = {}; tx.forEach(t => { if (t.acc === a.id) byd[t.d] = (byd[t.d] || 0) + t.a; });
      let bal = 0, min = 0; Object.keys(byd).sort().reverse().forEach(d => { if (d < addD(TODAY, -110)) return; bal -= byd[d]; min = Math.min(min, bal); }); // zichtbare historie (RetrieveHistory ≤ 90 dagen) nergens onder de ondergrens
      const floor = a.id === 'pay' ? 140 : 60; if (a.bal + min < floor) a.bal = r2(floor - min);
    });
    const accounts = cfg.acc.map(a => {
      const o = Object.assign({ selected: true }, a);
      if (a.type === 'payment' || a.type === 'external') o.open = r2(a.bal - sumAcc(a.id));
      else if (a.type === 'savings') o.open = r2(cfg.pots.reduce((s, p) => s + p.initial, 0));
      return o;
    });
    const pots = cfg.pots.map(p => {
      const cur = r2(p.initial + tx.filter(t => t.pot === p.id && t.acc === 'save').reduce((s, t) => s + t.a, 0));
      return { id: p.id, n: p.n, i: p.i, c: p.c, acc: 'save', target: p.target, date: addM(TODAY, p.months, 1), inlay: p.inlay, initial: p.initial, start: addM(TODAY, -p.start, p.day || inlayDay), current: cur,
        adaptive: !!p.adaptive, day: p.day || inlayDay, from: p.from || 'pay', history: potHist[p.id] || [{ d: addM(TODAY, -p.start, p.day || inlayDay), kind: 'create', to: p.inlay, note: 'Potje aangemaakt met vaste inleg' }] };
    });
    // beleggingsreeks
    const inv = accounts.find(a => a.type === 'invest');
    if (inv) {
      let v = inv.value * 0.82; const ser = [];
      for (let k = 23; k >= 0; k--) { v = v * (1 + 0.007 + (R() - .5) * 0.03) + 150; ser.push({ d: addM(TODAY, -k, 1), v: Math.round(v) }); }
      const f = inv.value / ser[ser.length - 1].v; ser.forEach(s => s.v = Math.round(s.v * f)); inv.series = ser; inv.holdings = cfg.holdings;
    }
    const mtg = accounts.find(a => a.type === 'mortgage');
    if (mtg) { mtg.origin = 340000; }

    return {
      cfg, tx, accounts, pots,
      dds: (cfg.dds || []).map(d => Object.assign({ status: 'announced', date: addD(TODAY, d.in) }, d)),
      sched: (cfg.sched || []).map(s => Object.assign({ acc: 'pay', date: s.freq === 'once' ? addD(TODAY, s.in) : null }, s)),
      expected: (cfg.expected || []).map(e => Object.assign({ date: addD(TODAY, e.in), include: true, status: 'open' }, e)),
      tagList: [...new Set(['#vakantie', '#werk', '#cadeau', '#date', '#zakelijk', '#kids', '#social', '#concert', '#weekend', '#luiheid'].concat(tx.flatMap(x => x.tags)))].filter(t => tx.some(x => x.tags.includes(t)))
    };
  };

  /* extra rekening (PSD2-flow): genereert 90 dagen transacties */
  L.makeExternal = function (bank, state) {
    const R = rng(bank.id.length * 977 + state.data.tx.length);
    const id = 'x' + (state.data.accounts.length + 1);
    const bal = Math.round((250 + R() * 1800) * 100) / 100;
    const names = ['ah', 'jumbo', 'coco', 'tb', 'ns', 'bol', 'zara'];
    const tx = [];
    for (let i = 0; i < 38; i++) {
      const m = names[Math.floor(R() * names.length)];
      tx.push({ d: addD(TODAY, -Math.floor(R() * 90)), a: -Math.round((4 + R() * 60) * 100) / 100, m, acc: id, cat: M[m].cat, geo: M[m].online ? null : { c: state.data.cfg.city, lat: L.CITIES[state.data.cfg.city][0] + (R() - .5) * .05, lng: L.CITIES[state.data.cfg.city][1] + (R() - .5) * .07 }, tags: [], rid: undefined });
    }
    tx.push({ d: addD(TODAY, -20), a: 1250, m: 'mama', acc: id, cat: 'terug', geo: null, tags: [], note: 'Overboeking' });
    return { acc: { id, type: 'external', bank: bank.n, name: bank.n + ' Betaalrekening', iban: 'NL' + (10 + Math.floor(R() * 80)) + ' ' + bank.id.toUpperCase().padEnd(4, 'X').slice(0, 4) + ' 0' + Math.floor(R() * 9e8 + 1e8), bal, color: bank.c, selected: true, new: true }, tx };
  };
})();
