/* Lumo — drie extra persona's: Kim (flexwerker met geldstress), Lotte & Joris (starters, huis + baby), Marloes (mantelzorger voor Ria) */
(function () {
  'use strict';
  const L = window.Lumo; const P = L.PERSONAS;
  L.CITIES.Heemstede = [52.3527, 4.6205]; L.CITIES.Deventer = [52.2551, 6.1639]; L.CITIES.Kampen = [52.5551, 5.9116];

  /* ---------------- KIM · 31 · flexwerker, krappe maanden ---------------- */
  P.kim = {
    id: 'kim', name: 'Kim', full: 'Kim de Graaf', age: 31, role: 'Flexwerker (uitzendkracht)', city: 'Zwolle', group: 'young', variant: 'Rust', shell: 'kim',
    theme: 'light', ac: '#0F7C7E', ac2: '#E07A5F', onac: '#ffffff', seed: 31, payday: 5, buffer: 25, leftover: -60, gentle: true, noRoast: true,
    tagline: 'Rust in je geld, stap voor stap', age_band: '30+ · flex',
    blurb: 'Wisselend inkomen en krappe maanden. Lumo waarschuwt vóórdat een betaling misgaat, zet je vaste lasten op volgorde en wijst je de weg naar hulp — zonder oordeel.',
    extraM: `flex|FlexWerk Uitzendbureau|FW|#E4572E|salaris|t
dwonen|Woonstichting deltaWonen|DW|#475569|huur
htoesl|Huurtoeslag (Belastingdienst)|BT|#1B4F9E|uitkering
gemz|Gemeente Zwolle|GZ|#0F766E|gemeente
cjib|CJIB (regeling)|CJ|#1B4F9E|belasting
zkreg|Zilveren Kruis (regeling)|ZK|#00A19B|zorg
fietsrep|Fietsenmaker Assendorp|FA|#16A34A|fiets
tandkim|Tandartspraktijk Zwolle-Zuid|TZ|#0EA5E9|apotheek
unk1|Snelle Lening Direct|SL|#64748B|kosten`,
    acc: [
      { id: 'pay', type: 'payment', bank: 'Lumo', name: 'Lumo Betalen', iban: 'NL31 LUMO 0618 2290 44', bal: 512.6 },
      { id: 'save', type: 'savings', bank: 'Lumo', name: 'Lumo Buffer', iban: 'NL77 LUMO 0618 2290 52', rate: 2.6 }
    ],
    pots: [{ id: 'kbuf', n: 'Mijn buffer', i: '🛟', target: 400, months: 8, inlay: 20, initial: 40, start: 4, c: '#0F7C7E', adaptive: true, day: 21, from: 'pay', events: [{ ago: 33, kind: 'withdraw', amt: 60, note: 'Tandarts' }] }],
    rec: [
      { m: 'flex', a: [300, 470], every: 7, j: 0, cat: 'salaris', note: 'Weekloon' },
      { m: 'toesl', a: 123, d: 20, cat: 'uitkering', note: 'Zorgtoeslag' },
      { m: 'htoesl', a: 286, d: 20, cat: 'uitkering', note: 'Huurtoeslag' },
      { m: 'dwonen', a: -865, d: 1, cat: 'huur' },
      { m: 'eneco', a: -128, d: 3 },
      { m: 'zk', a: -152, d: 1 },
      { m: 'zkreg', a: -38, d: 15, cat: 'zorg', note: 'Regeling achterstand premie' },
      { m: 'vitens', a: -24, d: 9 },
      { m: 'odido', a: -15, d: 15 },
      { m: 'ziggo', a: -42, d: 8 },
      { m: 'gemz', a: -36, d: 28, note: 'Gemeentelijke belastingen (termijn)' },
      { m: 'spotify', a: -11.99, d: 19 },
      { m: 'netflix', a: -9.99, d: 12 },
      { m: 'cjib', a: -45, d: 24, start: 5, cat: 'belasting', note: 'Regeling verkeersboete' }
    ],
    vary: [
      { cat: 'supermarkt', m: 250, n: [10, 14], ms: ['lidl', 'dirk', 'jumbo'], w: [5, 3, 1] },
      { cat: 'koffie', m: 16, n: [2, 4], ms: ['smullers', 'mcd'] },
      { cat: 'bezorgen', m: 26, n: [1, 2], ms: ['tb'] },
      { cat: 'kleding', m: 30, n: [1, 2], ms: ['hm', 'zalando'] },
      { cat: 'ov', m: 38, n: [3, 5], ms: ['ns'] },
      { cat: 'apotheek', m: 18, n: [1, 2], ms: ['kruidvat'] },
      { cat: 'uitgaan', m: 22, n: [1, 2], ms: ['bar', 'pathe'], we: 1 },
      { cat: 'online', m: 20, n: [0, 1], ms: ['bol'] }
    ],
    oneoffs: [{ m: 'mama', a: 50, ago: 9, cat: 'terug', note: 'Van mam, voor de boodschappen' }, { m: 'fietsrep', a: -86.5, ago: 6, cat: 'fiets', note: 'Ketting en remmen' }, { m: 'hm', a: -79.99, ago: 11, cat: 'kleding', note: 'Winterjas' }, { m: 'kruidvat', a: -38.4, ago: 3, cat: 'apotheek' }, { m: 'tandkim', a: -164, ago: 2, cat: 'zorg', note: 'Tandarts (niet vergoed)' }, { m: 'bol', a: -64.5, ago: 1, cat: 'cadeaus', note: 'Sinterklaascadeaus' }, { m: 'bol', a: -42, ago: 8, cat: 'cadeaus', note: 'Cadeau zus' }],
    today: [{ m: 'lidl', a: -11.4 }],
    dds: [
      { id: 'dd1', m: 'dwonen', a: -865, in: 1, ref: 'Huur december', mandate: 'MND-5521' },
      { id: 'dd2', m: 'eneco', a: -128, in: 3, ref: 'Termijnbedrag december', mandate: 'MND-7730' },
      { id: 'dd3', m: 'unk1', a: -49, in: 5, ref: 'Afsluitkosten flexkrediet', flag: 'unknown' }
    ],
    sched: [], expected: [],
    arrears: [
      { id: 'ar1', n: 'Zorgpremie Zilveren Kruis', m: 'zkreg', total: 456, left: 152, per: 38, note: 'Regeling: 8 van 12 termijnen betaald', ok: true },
      { id: 'ar2', n: 'Verkeersboete CJIB', m: 'cjib', total: 270, left: 45, per: 45, note: 'Nog 1 termijn — dan is hij weg', ok: true },
      { id: 'ar3', n: 'Eindafrekening energie', m: 'eneco', total: 312, left: 312, per: null, note: 'Aanmaning ontvangen · nog geen regeling', ok: false }
    ],
    tagRules: { extra: ['#nodig', '#kanwachten'] }
  };

  /* ---------------- LOTTE & JORIS · 33 · starters, huis zoeken, baby op komst ---------------- */
  P.lotte = {
    id: 'lotte', name: 'Lotte', full: 'Lotte & Joris Smit', age: 33, role: 'Starters · baby op komst', city: 'Nijmegen', group: 'family', variant: 'Starter', shell: 'starter',
    theme: 'light', ac: '#C2410C', ac2: '#0E7490', onac: '#ffffff', seed: 33, payday: 25, buffer: 300, leftover: 160,
    tagline: 'Eerste huis, eerste kindje — en grip op allebei', age_band: '30–40',
    blurb: 'Huren nog, zoeken een koophuis en verwachten in maart hun eerste kind. Lumo rekent mee: hoeveel huis, wat kost de opvang en wat komt er binnen tijdens het verlof?',
    extraM: `lsal|Gemeente Nijmegen (Lotte)|GN|#B91C1C|salaris
jsal|Alliander (Joris)|AL|#0E7490|salaris
bijdrl|Bijdrage Lotte|L|#C2410C|interne|pt
bijdrj|Bijdrage Joris|J|#0E7490|interne|pt
vhuur|Vesteda (huur)|VE|#475569|huur
gemn|Gemeente Nijmegen|GN|#0F766E|gemeente
prenatal|Prénatal|PN|#E11D48|kinderen
ingspaar|ING Oranje Spaarrekening|IS|#FF6200|sparen|t
unk1|Babyclub Premium|BC|#64748B|kosten`,
    acc: [
      { id: 'pay', type: 'payment', bank: 'Lumo', name: 'Lumo Samen', iban: 'NL44 LUMO 0902 1133 70', bal: 2860.4, shared: [{ n: 'Lotte', w: 3420, c: '#C2410C', how: 'salaris 25e · bijdrage € 1.750' }, { n: 'Joris', w: 2960, c: '#0E7490', how: 'salaris 24e · bijdrage € 1.500 (ING)' }] },
      { id: 'lp', type: 'payment', bank: 'Lumo', name: 'Lumo Lotte', iban: 'NL61 LUMO 0902 1133 88', bal: 1104.2 },
      { id: 'ing', type: 'external', bank: 'ING', name: 'ING Joris', iban: 'NL23 INGB 0004 5512 77', bal: 948.7, color: '#FF6200' },
      { id: 'save', type: 'savings', bank: 'Lumo', name: 'Lumo Sparen Samen', iban: 'NL19 LUMO 0902 1133 96', rate: 2.6 }
    ],
    pots: [
      { id: 'kkoper', n: 'Kosten koper & verhuizen', i: '🏡', target: 16000, months: 16, inlay: 450, initial: 5200, start: 10, c: '#C2410C', adaptive: true, day: 27, from: 'pay', events: [{ ago: 160, kind: 'deposit', amt: 1200, note: 'Vakantiegeld Lotte' }] },
      { id: 'baby', n: 'Babyspullen', i: '🍼', target: 2400, months: 3, inlay: 250, initial: 700, start: 3, c: '#0E7490', adaptive: true, day: 27, from: 'pay' },
      { id: 'lbuf', n: 'Buffer verlof', i: '🛟', target: 5000, months: 10, inlay: 200, initial: 1800, start: 8, c: '#B45309' }
    ],
    rec: [
      { m: 'lsal', a: 3420, d: 25, cat: 'salaris', acc: 'lp' },
      { m: 'jsal', a: 2960, d: 24, cat: 'salaris', acc: 'ing' },
      { m: 'bijdrl', a: -1750, d: 25, acc: 'lp', cat: 'interne', tr: 'pay', note: 'Bijdrage gezamenlijke rekening' },
      { m: 'bijdrj', a: -1500, d: 26, acc: 'ing', cat: 'interne', tr: 'pay', note: 'Bijdrage gezamenlijke rekening' },
      { m: 'vhuur', a: -1495, d: 1, cat: 'huur' },
      { m: 'vattenfall', a: -146, d: 3 },
      { m: 'vitens', a: -31, d: 9 },
      { m: 'gemn', a: -62, d: 28, note: 'Gemeentelijke belastingen' },
      { m: 'ziggo', a: -55, d: 8 },
      { m: 'unive', a: -46, d: 10, note: 'Inboedel & aansprakelijkheid' },
      { m: 'zk', a: -298, d: 1, note: 'Zorgverzekering (2)' },
      { m: 'netflix', a: -13.99, d: 12 },
      { m: 'spotify', a: -17.99, d: 18, note: 'Duo' },
      { m: 'odido', a: -22, d: 15, acc: 'lp' },
      { m: 'kpn', a: -25, d: 15, acc: 'ing' },
      { m: 'basicfit', a: -29.99, d: 5, acc: 'ing' },
      { m: 'lumo', a: -1250, d: 26, acc: 'lp', cat: 'sparen', tr: 'save', note: 'Sparen voor het huis' },
      { m: 'ingspaar', a: -1150, d: 25, acc: 'ing', cat: 'sparen', note: 'Sparen (ING)' },
      { m: 'lumo', a: -350, d: 27, cat: 'sparen', tr: 'save', note: 'Extra sparen uit Samen' }
    ],
    vary: [
      { cat: 'supermarkt', m: 560, n: [12, 16], ms: ['ah', 'jumbo', 'ekoplaza', 'lidl'], w: [5, 3, 1, 1] },
      { cat: 'restaurant', m: 90, n: [2, 3], ms: ['loetje', 'wagamama'], we: 1 },
      { cat: 'bezorgen', m: 40, n: [1, 2], ms: ['tb'] },
      { cat: 'inrichting', m: 70, n: [1, 2], ms: ['ikea', 'gamma'] },
      { cat: 'kinderen', m: 0, n: [0, 0], ms: ['prenatal', 'hema'], burst: { k: [1, 0], m: 180, n: 2 } },
      { cat: 'koffie', m: 30, n: [3, 6], ms: ['coco', 'bagels'], acc: 'lp' },
      { cat: 'kleding', m: 70, n: [1, 2], ms: ['zara', 'hm'], acc: 'lp' },
      { cat: 'ov', m: 60, n: [3, 5], ms: ['ns'], acc: 'lp' },
      { cat: 'hobby', m: 45, n: [1, 2], ms: ['steam', 'bruna'], acc: 'ing' },
      { cat: 'fiets', m: 18, n: [1, 2], ms: ['ovfiets'], acc: 'ing' },
      { cat: 'apotheek', m: 30, n: [1, 2], ms: ['kruidvat', 'etos'], acc: 'lp' }
    ],
    oneoffs: [{ m: 'prenatal', a: -189, ago: 6, note: 'Kinderwagen (aanbetaling)', tags: ['#baby'] }],
    today: [{ m: 'ah', a: -23.85 }],
    dds: [{ id: 'dd1', m: 'vhuur', a: -1495, in: 1, ref: 'Huur december', mandate: 'MND-8811' }, { id: 'dd2', m: 'unk1', a: -14.95, in: 6, ref: 'Proefperiode verlopen', flag: 'unknown' }],
    sched: [{ id: 's1', m: 'mama', a: -40, freq: 'once', in: 12, note: 'Kraamcadeau nichtje' }],
    expected: [{ id: 'e1', label: 'Teruggave huurverhoging (te veel betaald)', m: 'vhuur', a: 96, in: 8 }],
    house: { gross: [62400, 54600], net: [3420, 2960], rent: 1495, rate: 3.9, years: 30, due: 104, careDays: 3, careRate: 10.71 },
    tagRules: { cat: { kinderen: '#baby', inrichting: '#huis' }, extra: ['#samen', '#huis'] }
  };

  /* ---------------- MARLOES · 48 · mantelzorger voor moeder Ria ---------------- */
  P.marloes = {
    id: 'marloes', name: 'Marloes', full: 'Marloes Kuipers', age: 48, role: 'Docent · mantelzorger voor Ria', city: 'Heemstede', group: 'family', variant: 'Zorg', shell: 'care',
    theme: 'light', ac: '#6B4FA0', ac2: '#3F8F7A', onac: '#ffffff', seed: 48, payday: 24, buffer: 250, leftover: 170,
    tagline: 'Zorgen voor mama, zonder alles te hoeven zien', age_band: '40–60 · zorg',
    blurb: 'Marloes is vertrouwenspersoon van haar moeder Ria. Ze ziet alleen waarschuwingen en samenvattingen — en kan met Ria’s toestemming helpen. Privacy eerst.',
    care: { of: 'ria', since: 79, scope: ['Waarschuwingen (onbekende incasso, laag saldo, AOW/pensioen niet binnen)', 'Maandsamenvatting per categorie — geen losse transacties', 'Helpen weigeren van een incasso — Ria bevestigt', 'Geld schuiven tussen Ria’s eigen rekeningen — Ria bevestigt'] },
    extraM: `spo|Stichting Primair Onderwijs|SP|#6B4FA0|salaris
hypm|Lumo Hypotheek|LH|#3DF2B0|huur|d
gemh|Gemeente Heemstede|GH|#0F766E|gemeente
sanne|Sanne (dochter)|S|#EC4899|kinderen|p
mzc|Gemeente: mantelzorgcompliment|GH|#0F766E|uitkering`,
    acc: [
      { id: 'pay', type: 'payment', bank: 'Lumo', name: 'Lumo Betalen', iban: 'NL48 LUMO 0350 7721 15', bal: 2184.3 },
      { id: 'save', type: 'savings', bank: 'Lumo', name: 'Lumo Sparen', iban: 'NL48 LUMO 0350 7721 23', rate: 2.6 }
    ],
    pots: [
      { id: 'mzorg', n: 'Zorgpotje mama', i: '💜', target: 1200, months: 6, inlay: 80, initial: 300, start: 5, c: '#6B4FA0', adaptive: true, day: 25, from: 'pay' },
      { id: 'mvak', n: 'Zomer met Sanne', i: '⛵', target: 2200, months: 7, inlay: 220, initial: 600, start: 5, c: '#3F8F7A' }
    ],
    rec: [
      { m: 'spo', a: 3080, d: 24, cat: 'salaris' },
      { m: 'hypm', a: -1045, d: 1, cat: 'huur', note: 'Hypotheek' },
      { m: 'eneco', a: -162, d: 3 },
      { m: 'vitens', a: -28, d: 9 },
      { m: 'gemh', a: -74, d: 28, note: 'Gemeentelijke belastingen' },
      { m: 'ziggo', a: -54, d: 8 },
      { m: 'kpn', a: -38, d: 15, note: 'Mobiel (2)' },
      { m: 'cz', a: -298, d: 1, note: 'Zorgverzekering (2)' },
      { m: 'cb', a: -64, d: 10, note: 'Autoverzekering' },
      { m: 'unive', a: -31, d: 10, note: 'Inboedel & opstal' },
      { m: 'sanne', a: -15, every: 7, j: 0, cat: 'kinderen', note: 'Zakgeld Sanne' },
      { m: 'netflix', a: -13.99, d: 12 },
      { m: 'mzc', a: 200, q: 1, d: 10, start: 3, cat: 'uitkering', note: 'Mantelzorgwaardering' }
    ],
    vary: [
      { cat: 'supermarkt', m: 420, n: [12, 16], ms: ['ah', 'jumbo', 'dirk'], w: [4, 2, 1] },
      { cat: 'supermarkt', m: 95, n: [4, 6], ms: ['ah', 'plus'], tags: ['#mantelzorg'], cities: ['Haarlem'], noscale: 1 },
      { cat: 'auto', m: 60, n: [3, 4], ms: ['shell', 'tango'], tags: ['#mantelzorg'], cities: ['Haarlem'], noscale: 1 },
      { cat: 'apotheek', m: 28, n: [1, 2], ms: ['kruidvat'], tags: ['#mantelzorg'], cities: ['Haarlem'], noscale: 1 },
      { cat: 'restaurant', m: 70, n: [2, 3], ms: ['dokter', 'loetje'], we: 1 },
      { cat: 'kleding', m: 85, n: [1, 3], ms: ['zara', 'hm', 'zalando'] },
      { cat: 'koffie', m: 26, n: [3, 5], ms: ['bakker', 'coco'] },
      { cat: 'auto', m: 90, n: [2, 3], ms: ['shell', 'tango'] },
      { cat: 'sport', m: 35, n: [1, 1], ms: ['decathlon'] },
      { cat: 'cadeaus', m: 40, n: [1, 2], ms: ['rituals', 'bruna'] }
    ],
    oneoffs: [{ m: 'hema', a: -42.5, ago: 4, cat: 'verzorging', note: 'Steunkousen voor mama', tags: ['#mantelzorg'] }],
    today: [{ m: 'bakker', a: -6.8 }],
    dds: [{ id: 'dd1', m: 'eneco', a: -162, in: 3, ref: 'Termijnbedrag december', mandate: 'MND-6612' }],
    sched: [], expected: [],
    tagRules: { extra: ['#sanne', '#mantelzorg'] }
  };
})();
