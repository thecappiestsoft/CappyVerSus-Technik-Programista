/* Działy i liczba pytań na egzaminie. CKE nie podaje takiego podziału: liczby wynikają z minimalnych godzin w podstawie programowej
   (Dz.U. 2019 poz. 991), a podział wewnątrz jednostki to nasza decyzja. Szczegóły i źródła: docs/plan.md. */
(globalThis.KQ = globalThis.KQ || {}).SECTIONS = {
  bhp: 'BHP i ergonomia|Health and safety', inf: 'Podstawy informatyki|IT basics', jez: 'Język zawodowy i zespół|Workplace language and teamwork',
  html: 'HTML|HTML', css: 'CSS|CSS', www: 'Grafika, CMS i publikacja|Graphics, CMS and publishing',
  dbp: 'Projekt bazy danych|Database design', sql: 'Zapytania SQL|SQL queries', dba: 'Administracja bazą|Database administration',
  js: 'JavaScript|JavaScript', php: 'PHP|PHP', srod: 'Środowisko i testy|Tools and testing',
  algo: 'Algorytmy|Algorithms', proj: 'Projektowanie i licencje|Design and licences', lang: 'C#, C++, Python, Java: język|C#, C++, Python, Java: language', obj: 'Programowanie obiektowe|Object-oriented programming',
  desk: 'Aplikacje desktopowe|Desktop applications', mob: 'Aplikacje mobilne|Mobile applications', web: 'Zaawansowane aplikacje webowe|Advanced web applications', test: 'Testowanie i dokumentacja|Testing and documentation',
};
KQ.QUALS = {
  'INF.03': { name: 'Strony, aplikacje internetowe i bazy danych|Websites, web applications and databases', mix: { bhp: 2, inf: 2, html: 2, css: 3, www: 2, dbp: 3, sql: 6, dba: 2, js: 7, php: 7, srod: 1, jez: 3 } },
  'INF.04': { name: 'Projektowanie i programowanie aplikacji|Application design and programming', mix: { bhp: 1, inf: 1, algo: 2, proj: 2, lang: 3, obj: 4, desk: 6, mob: 7, web: 8, test: 3, jez: 3 } },
};
KQ.EXAM = { n: 40, min: 60, pass: 20 };
