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
    id: 'kapiversus',                       // ZMIEŃ w nowej grze: małe litery, cyfry i myślnik; inny w każdej grze, potem już stały
    name: 'CappyVerSus', logo: ['Cappy', 'Ver', 'Sus'], file: 'CappyVerSus',
    sub: '',                                // podpis pod logo, np. 'Chemia|Chemistry'; '' = bez podpisu
    title: 'gra quizowa z własnymi pytaniami',
    about: 'Bezpłatna gra quizowa z kapibarami i własnymi pytaniami: pojedynki, król wzgórza, drużyny, turnieje i gra na żywo z telefonów. Bez kont, działa offline.',
    lead: 'Kapibary w goglach, buzzer pod łapą i pytania na dowolny temat, które dodajesz w zakładce „Pytania”. Kto przejmie gorące źródło?|Capybaras in goggles, a buzzer under the paw and questions on any topic, added in the “Questions” tab. Who takes the hot spring?',
    url: 'https://app.cappysoft.pl/CappyVerSus/',   // ZMIEŃ w nowej grze: adres opublikowanej gry, z ukośnikiem na końcu
    join: 'https://app.cappysoft.pl/CappyRoom/dolacz/',   // wspólna strona dołączania na rzutniku; w nowej grze wpisz '', dopóki jej id nie ma na liście w CappyRoom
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
