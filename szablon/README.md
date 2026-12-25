# CappyVerSus

**Pusta gra quizowa z kapibarami, bez pytań.** Dodajesz własne w zakładce „Pytania” albo robisz z niej nową grę. Ma wszystkie tryby, pokoje z telefonami (CappyRoom), kapibary, kapiboty, turniej, sezon klasy, postępy i edytor pytań.

**Otwórz:** https://app.cappysoft.pl/CappyVerSus/ albo `index.html` z dysku.

Przykład gotowej gry: [CappyVerSus Technik Programista](https://github.com/thecappiestsoft/CappyVerSus-Technik-Programista).

## Nowa gra krok po kroku

1. **Skopiuj folder** i nazwij go jak grę, np. `CappyVerSus-Chemia`.
2. **`js/gra.js`**: nazwa, `id`, adres, działy i zakresy. Każde pole ma opis. `id` musi być inne w każdej grze, bo oddziela pokoje i dane w przeglądarce.
3. **`content/1-pytania.txt`**: pytania. Wzory wszystkich rodzajów są w `content/przyklad.txt`. Można też pisać w zakładce „Pytania” w aplikacji i zapisać plik.
4. **`icon.svg`** i `js/figures.js` (rysunki do pytań), jeśli są potrzebne. Kolory są zmiennymi na początku `css/app.css`.
5. Zbuduj i sprawdź:

```powershell
node tools/build.js
node tools/test.js
node tools/bundle.js
```

6. **Opublikuj** cały folder pod adresem z pola `url`. Telefony wchodzą na `…/gracz/`.
7. **Dopisz `id` do listy `APPS`** w `CappyRoom/dolacz/index.html`, żeby wspólna strona dołączania znała nową grę. Do tego czasu ustaw w `js/gra.js` pole `join: ''`: na rzutniku będzie wtedy adres gry.

Żeby zobaczyć grę z przykładami, uruchom `node tools/build.js --przyklad`. Zwykłe `node tools/build.js` wraca do własnych pytań.

## Ile pytań potrzeba

Gra działa od kilku pytań, ale powtarza je. Rozsądny początek to 40 pytań i co najmniej 4 w każdym dziale. Kilka trybów wybiera pytanie według trudności, więc przydają się wszystkie trzy poziomy.

## Zapis pytań

| Początek wiersza | Znaczenie |
| --- | --- |
| `= dzial1` | dział dla kolejnych pytań |
| `? [2] Treść` | pytanie, w nawiasie trudność 1–3 |
| `+` / `-` | dobra / zła odpowiedź; kilka `+` daje wielokrotny wybór |
| `?P` / `?F` | zdanie prawdziwe / fałszywe |
| `?L … ___ …` | luka; w wierszu `+` znak `\|` oddziela równoważne odpowiedzi |
| `?D` i `: lewy => prawy` | pary |
| `?K` i `1. krok` | kolejność |
| `?W`, `~ … ~`, `+ 3` | wskazanie wiersza tekstu lub kodu |
| `> tekst` | wyjaśnienie całego pytania |
| `odpowiedź § tekst` | wyjaśnienie jednej odpowiedzi |
| `polski ¦ english` | dwie wersje językowe |
| `@ https://adres\|tytuł\|title` | źródło dla kolejnych pytań |
| `& nazwa` | rysunek z `js/figures.js` |

## Poprawki silnika

Silnik i jego testy są w projekcie CappyVerSus-Technik-Programista. Żeby przenieść nowsze poprawki do innej gry, uruchom w jego folderze:

```powershell
node tools/szablon.js ../CappyVerSus-Chemia --silnik
```

Nie zmienia to ustawień, pytań, rysunków, ikony ani README. Własnych zmian w pozostałych plikach `js/` i `css/` nie zachowuje.

## Ograniczenia

Bez serwera i kont. Pokój potrzebuje internetu i otwartej karty gospodarza, a dane przechodzą zaszyfrowane przez publiczne serwery, które widzą adresy IP. Buzzer wyrównuje najwyżej 0,3 s opóźnienia, więc różnic poniżej ok. 0,1 s nie rozstrzyga uczciwie.

Licencja MIT. © 2026 [CappySoft.pl](https://cappysoft.pl)
