/* TU ZACZYNA SIĘ NOWA GRA. Wszystko, co ją odróżnia: nazwa, adres, zakresy, działy. Silnik, tryby, pokoje i wygląd są wspólne.
   Po zmianie: node tools/build.js && node tools/test.js && node tools/bundle.js. Teksty mają postać 'polski|english'. */
(() => {
  const KV = globalThis.KV = globalThis.KV || {}, KQ = globalThis.KQ = globalThis.KQ || {};
  /* działy: krótki skrót bez spacji → nazwa. Skrótu używają pliki z pytaniami („= dzial1”) */
  KQ.SECTIONS = {
    dzial1: 'Dział pierwszy|Topic one',
    dzial2: 'Dział drugi|Topic two',
    dzial3: 'Dział trzeci|Topic three',
  };
  KV.G = {
    id: 'kapiversus-szablon',               // ZMIEŃ: małe litery, cyfry i myślnik; inny w każdej grze, potem już stały
    name: 'KapiVerSus', logo: ['Kapi', 'Ver', 'Sus'], file: 'KapiVerSus-szablon',
    sub: 'Temat gry|Game topic',            // podpis pod logo; '' = bez podpisu
    title: 'Nowa gra',
    about: 'Bezpłatna gra quizowa z kapibarami: pojedynki, król wzgórza, drużyny, turnieje i gra na żywo z telefonów. Bez kont, działa offline.',
    lead: 'Kapibary w goglach, buzzer pod łapą i pytania z wybranego tematu. Kto przejmie gorące źródło?|Capybaras in goggles, a buzzer under the paw and questions on your topic. Who takes the hot spring?',
    url: 'https://app.cappysoft.pl/KapiVerSus-szablon/',   // ZMIEŃ: adres opublikowanej gry, z ukośnikiem na końcu
    legal: '',                              // dopisek w stopce, np. 'Niezwiązana z CKE.|Not affiliated with CKE.'
    plOnly: true,                           // true = pytania mogą być tylko po polsku
    /* Zakresy, np. dwa egzaminy albo klasy. mix: waga działu w losowaniu. Jeden zakres: wybór znika z ekranu.
       Dwa lub więcej: pojawia się wybór i „combo”, które bierze pytania na zmianę. */
    examLabel: 'Zakres|Scope',
    exams: [
      { id: 'A', name: 'Zakres A|Scope A', desc: '', mix: { dzial1: 2, dzial2: 1 } },
      { id: 'B', name: 'Zakres B|Scope B', desc: '', mix: { dzial2: 1, dzial3: 2 } },
    ],
    // bots: ['Pixel', 'Kropka', 'Bąbel', 'Trawka', 'Plusk', 'Mandaryn', 'Drzemka'],   // własne imiona kapibotów
    words: {},                              // zamiana słów w całym interfejsie, np. { 'Wielki Bug': 'Wielki Smok', 'The Big Bug': 'The Big Dragon' }
  };
})();
