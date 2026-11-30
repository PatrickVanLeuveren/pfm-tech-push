/* Lumo — Sem: vast voorbeeld van een maandelijkse Wrapped (oktober) met Nederlandse voice-over.
   Bewust statisch: de cijfers hieronder zijn een bevroren momentopname van Sems voorbeelddata en komen
   letterlijk overeen met de ingesproken tekst (audio/sem-wrapped-*.mp3, gegenereerd met ElevenLabs). */
(function () {
  'use strict';
  const L = window.Lumo;
  const DUR = [4704, 11328, 9336, 6384, 7008, 4464, 6624]; /* lengte per clip (ms) */
  L.semWrapped = () => {
    const au = L.semAudio || []; const ms = i => (DUR[i] || 5000) + 700;
    return {
      i: 0, slides: [
        { bg: ['#7C5CFF', '#FF5C8A'], big: '🎬', t: 'Jouw oktober, Sem', s: 'Dit is Lumo Wrapped. Klaar voor de waarheid?', au: au[0], ms: ms(0) },
        { bg: ['#0EA5E9', '#7C5CFF'], big: '€ 401', t: 'Dit gaf je vrij uit', s: 'Er kwam € 1.213 binnen. Na € 699 vaste lasten bleef € 401 over om uit te geven — 4% minder dan in september. 👏', au: au[1], ms: ms(1) },
        { bg: ['#FF9F43', '#FF5C8A'], big: '🛒', t: 'Boodschappen waren je nr. 1', s: '€ 148 verdeeld over 10 keer. Eten & drinken samen is 60% van wat je vrij uitgeeft.', au: au[2], ms: ms(2) },
        { bg: ['#10B981', '#0EA5E9'], big: '🏪', t: 'Je lievelingsplek: Jumbo', s: '4× langs geweest. Thuisbezorgd kwam ook 4× bij je aan de deur.', au: au[3], ms: ms(3) },
        { bg: ['#F59E0B', '#EF4444'], big: 'do 29 okt', t: 'Je duurste dag', s: '€ 73,80 op één dag, verdeeld over 4 betalingen.', au: au[4], ms: ms(4) },
        { bg: ['#8B5CF6', '#EC4899'], big: '🍕', t: 'Jij bent De Foodie', s: 'De helft van je vrije geld ging op in het weekend.', au: au[5], ms: ms(5) },
        { bg: ['#3DF2B0', '#7C5CFF'], big: '€ 95', t: 'Naar je potjes gespaard', s: 'Voor je Interrail en je nieuwe laptop. Lekker bezig, Sem! 🎉', au: au[6], ms: ms(6), last: true }
      ]
    };
  };
})();
