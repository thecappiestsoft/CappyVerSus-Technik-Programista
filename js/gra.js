/* Wszystko, co odróżnia tę grę od innych gier VerSus: nazwa, adres, egzaminy, działy. Silnik, tryby i wygląd są wspólne.
   Po zmianie: node tools/build.js && node tools/bundle.js. Teksty mają postać 'polski|english'. */
(() => {
  const KV = globalThis.KV = globalThis.KV || {}, KQ = globalThis.KQ = globalThis.KQ || {};
  KV.G = {
    id: 'kapiversus-technik',               // identyfikator pokoju i danych w przeglądarce; potem już nie zmieniać
    name: 'CappyVerSus Technik Programista', logo: ['Cappy', 'Ver', 'Sus'], file: 'CappyVerSus-Technik-Programista',
    sub: 'Technik Programista',             // podpis pod logo
    title: 'gra quizowa INF.03 i INF.04',
    about: 'Bezpłatna gra quizowa dla technika programisty (INF.03, INF.04): pojedynki, król wzgórza, drużyny, turnieje i gra na żywo z telefonów. Bez kont, działa offline.',
    lead: 'Kapibary w goglach, buzzer pod łapą i pytania z INF.03 oraz INF.04. Kto przejmie gorące źródło?|Capybaras in goggles, a buzzer under the paw and questions from the Polish IT exams INF.03 and INF.04. Who takes the hot spring?',
    url: 'https://app.cappysoft.pl/CappyVerSus-Technik-Programista/',
    join: 'https://app.cappysoft.pl/CappyRoom/dolacz/',   // wspólna strona dołączania, jej adres widać na rzutniku; '' = adres gry
    legal: 'Niezwiązana z CKE ani OKE.|Not affiliated with the Polish exam boards (CKE, OKE).',
    /* mix: ile pytań z działu przypada na mecz (waga losowania). Dwa egzaminy lub więcej dają też wybór „combo” */
    examLabel: 'Egzamin|Exam',
    exams: Object.entries(KQ.QUALS || {}).map(([k, v]) => ({ id: k.replace('.', ''), name: k, desc: v.name, mix: v.mix })),
    words: {},                              // zamiana słów w całym interfejsie, np. { 'Wielki Bug': 'Wielki Smok' }
  };
})();
