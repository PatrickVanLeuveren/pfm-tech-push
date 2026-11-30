/* Lumo — Sem: vast voorbeeld van een maandelijkse Wrapped (oktober) met Nederlandse voice-over.
   Bewust statisch: de cijfers hieronder zijn een bevroren momentopname van Sems voorbeelddata en komen
   letterlijk overeen met de ingesproken tekst (audio/sem-wrapped-*.mp3, gegenereerd met ElevenLabs). */
(function () {
  'use strict';
  const L = window.Lumo;
  const DUR = [4704, 13840, 5280, 4080, 7040, 4464, 6624]; /* lengte per clip (ms) */
  const EN = [['Your October, Sem', 'This is Lumo Wrapped. Ready for the truth?'], ['Spent freely', '€1,511 came in. After €1,052 of fixed costs (room, tuition, driving lessons…) you had €374 to spend — 10% less than in September. 👏'], ['Groceries were your #1', '€126 over 11 visits.'], ['Going out cost €106', 'Spread over 5 nights.'], ['Your priciest day', '€56.48 in one day, across 3 payments.'], ['You are The Foodie', 'Half of your spending money went on the weekend.'], ['Saved into your pots', 'For your Interrail trip and your new laptop. Nice work, Sem! 🎉']];
  L.semWrapped = () => {
    const au = L.semAudio || []; const ms = i => (DUR[i] || 5000) + 700;
    const en = L.wrapLang === 'en'; const sl = {
      i: 0, slides: [
        { bg: ['#7C5CFF', '#FF5C8A'], big: '🎬', t: 'Jouw oktober, Sem', s: 'Dit is Lumo Wrapped. Klaar voor de waarheid?', au: au[0], ms: ms(0) },
        { bg: ['#0EA5E9', '#7C5CFF'], big: '€ 374', t: 'Dit gaf je vrij uit', s: 'Er kwam € 1.511 binnen. Na € 1.052 vaste lasten (kamer, collegegeld, rijles, zorg…) bleef € 374 over om uit te geven — 10% minder dan in september. 👏', au: au[1], ms: ms(1) },
        { bg: ['#FF9F43', '#FF5C8A'], big: '🛒', t: 'Boodschappen waren je nr. 1', s: '€ 126 verdeeld over 11 keer.', au: au[2], ms: ms(2) },
        { bg: ['#10B981', '#0EA5E9'], big: '🍻', t: 'Stappen kostte € 106', s: 'Verspreid over 5 avonden.', au: au[3], ms: ms(3) },
        { bg: ['#F59E0B', '#EF4444'], big: 'za 17 okt', t: 'Je duurste dag', s: '€ 56,48 op één dag, verdeeld over 3 betalingen.', au: au[4], ms: ms(4) },
        { bg: ['#8B5CF6', '#EC4899'], big: '🍕', t: 'Jij bent De Foodie', s: 'De helft van je vrije geld ging op in het weekend.', au: au[5], ms: ms(5) },
        { bg: ['#3DF2B0', '#7C5CFF'], big: '€ 95', t: 'Naar je potjes gespaard', s: 'Voor je Interrail en je nieuwe laptop. Lekker bezig, Sem! 🎉', au: au[6], ms: ms(6), last: true }
      ]
    };
    if (en) sl.slides.forEach((x, i) => { x.t = EN[i][0]; x.s = EN[i][1]; x.big = String(x.big).replace('€ ', '€').replace('za 17 okt', 'Sat 17 Oct'); });
    /* roast-modus: extra slide met setup + punchline (bezorgen 4× in oktober, € 37) */
    if (L.S && L.S.roast) sl.slides.splice(3, 0, { bg: ['#FF9F43', '#EF4444'], big: '🧊', t: en ? 'Delivery came by 4× (€37)' : 'Bezorgen kwam 4× langs (€ 37)', s: en ? 'Your fridge is jealous.' : 'Je koelkast is jaloers.', ms: 4500 });
    return sl;
  };
})();
