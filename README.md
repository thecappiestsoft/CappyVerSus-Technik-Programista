# CappyVerSus Technik Programista

> **Gra jest teraz częścią [CappyVerSus](https://app.cappysoft.pl/CappyVerSus/?zawod=programista).** Strona `index.html` i `gracz/` w tym repozytorium tylko przenoszą pod nowy adres, razem z kodem pokoju. Postępy przechodzą same przy pierwszym otwarciu. Kod w `js/` i `content/` oraz pliki w `dist/` to ostatnia osobna wersja, zachowana dla porównania.

🌐 **Opis, zrzuty ekranu i wskazówki dla nauczycieli:** [CappyVerSus Technik Programista na CappySoft.pl](https://cappysoft.pl/2026/12/22/cappyversus-technik-programista/)

**Kapibary w goglach grają o gorące źródło, a po drodze powtarzają materiał z INF.03 i INF.04.** Pojedynki, król wzgórza, drużyny, wspólna walka z Wielkim Bugiem, turniej klasowy i spokojny trening. Jeden komputer, kilka osób przy jednym ekranie albo cała klasa z telefonami. Bez konta, instalowania i śledzenia, po polsku i angielsku.

Nieoficjalna pomoc naukowa, niezwiązana z CKE ani OKE. Pytania nie pochodzą z arkuszy.

**Zagraj:** https://app.cappysoft.pl/CappyVerSus-Technik-Programista/

**Uruchomienie z dysku:** otwórz `index.html` albo jednoplikową wersję `dist/CappyVerSus-Technik-Programista.html`. Internet jest potrzebny tylko do pokoju z telefonami.

## Tryby (47)

| Rodzina | Warianty |
| --- | --- |
| **1 na 1** | klasyczny, do dwóch lub trzech setów, na zmianę, buzzer, bez pomyłki, lustro |
| **Król wzgórza** | klasyczny, utrzymaj szczyt, trudniej na szczycie, król i pretendenci, spadanie ze wzgórza, drużynowy |
| **Każdy na każdego** | klasyczny, sprint, przetrwanie, odpadanie, ostatnia odpowiedź, pula nagród, łatwe czy trudne, wybór kategorii |
| **Drużyny** | wszyscy odpowiadają, kapitan, sztafeta, przejęcie, buzzer drużynowy, wspólne życia |
| **Razem** | Wielki Bug, wyprawa, misja, maraton |
| **Trening** | bez presji, na czas, mini egzamin, wspólna nauka, moje słabe tematy, powtórka błędów |
| **Impreza** | chaos, ryzyko, aukcja kategorii, odpowiedź albo wyzwanie, ukryte pytanie, kategoria zakazana, serie, w ciemno, nagła śmierć |
| **Turniej** | drabinka, grupy i play-off |

Do wyboru są też: egzamin (**INF.03**, **INF.04** albo **combo**), działy, rodzaje i trudność pytań, czas, liczba pytań, jokery, modyfikatory i mecz rankingowy (te same pytania dla obu stron, bez jokerów i niespodzianek). Brakujące osoby mogą zastąpić kapiboty na trzech poziomach.

## Jak grać

- **Jeden komputer:** ekran przechodzi z rąk do rąk, a pytanie pokazuje się dopiero po naciśnięciu „Gotowe”. W trybach z buzzerem każda osoba ma własny klawisz.
- **Klasa:** „Pokój” → „Załóż pokój” → kod lub QR. Do 60 osób. Pytanie jest na rzutniku i na telefonie. Ten sam telefon wraca do gry po odświeżeniu, a gospodarz po odświeżeniu karty odzyskuje mecz w pauzie.
- **Pilot:** gospodarz może dołączyć własnym telefonem i oznaczyć go na liście osób. Taki telefon przełącza pytania i zatwierdza pseudonimy.
- **Klawiatura:** 1–6 lub A–F odpowiedź, Enter zatwierdza, spacja dalej, P pauza.

## Pytania

| Źródło | Liczba |
| --- | --- |
| kopia banku CappyQuizExam | 553 |
| szablony losujące liczby | 30 |
| nowe pytania CappyVerSus | 215 |

Z pytań jednokrotnego wyboru powstają też zdania prawda/fałsz. Nowe pytania to: prawda/fałsz 53, wielokrotny wybór 23, kolejność 31, pary 46, luka 38, jedna odpowiedź 7, wiersz kodu 17. Każde ma wyjaśnienie, trudność i dział, a większość odnośnik do lekcji CappyPasta lub źródła. Przykłady kodu, które da się uruchomić, sprawdza `tools/check-code.js`.

Trudność ocenia autor, nie statystyka z prawdziwych egzaminów.

### Własne pytania

Zakładka „Pytania” ma wzory wszystkich rodzajów, kontrolę błędów z numerem wiersza oraz zapis i odczyt pliku. Zwykły tekst:

```
= sql
? Które słowo usuwa powtórzenia? ¦ Which keyword removes duplicates?
+ `DISTINCT`
- `UNIQUE`
- `GROUP`
- `ONLY`
! Zostawia po jednym takim samym wierszu.
```

Znak `¦` oddziela wersję polską od angielskiej i jest nieobowiązkowy. Pozostałe rodzaje wstawiają przyciski w edytorze.

## Punkty, remisy, ranking

- Dobra odpowiedź to 100 punktów i najwyżej 50 za szybkość. Premię za szybkość można wyłączyć. Dokładne zasady wariantu widać przed startem.
- Remis rozstrzyga dogrywka tam, gdzie potrzebne jest jedno miejsce. Jeśli nic nie rozstrzygnie, aplikacja ogłasza remis.
- **Sezon klasy:** gospodarz prowadzi tabelę i Elo na swoim komputerze, z zapisem do JSON i CSV.
- **Postępy:** poziom, 24 osiągnięcia, seria dni, słabe tematy i powtórka błędów. Zapisują się osobno na każdym urządzeniu i można je przenieść plikiem. Dodatki dla kapibary są tylko ozdobą.

## Uczciwość i bezpieczeństwo

- Czas i punkty liczy gospodarz. Telefon dostaje odpowiedź dopiero po odsłonięciu, więc nie ma jej nawet w danych strony.
- **Buzzer:** gospodarz mierzy opóźnienie każdego telefonu i odejmuje najwyżej 0,3 s, a zgłoszenia zbiera przez 0,25 s. To zmniejsza przewagę lepszego łącza, ale jej nie usuwa: różnic poniżej ok. 0,1 s nie da się uczciwie rozstrzygnąć, a zmieniona strona może udawać gorsze łącze.
- W pojedynku utrata połączenia zatrzymuje grę do 30 sekund. W większych meczach gra toczy się dalej.
- Wiadomości z telefonów, pliki i kopie są sprawdzane przy wczytaniu, a teksty nigdy nie trafiają na stronę jako HTML.
- Pseudonimy są losowane. Własny wymaga zgody gospodarza.
- Dane pokoju przechodzą zaszyfrowane przez publiczne serwery, które widzą adresy IP, ale nie treść. Filtr szkolny może je blokować.

## Czego nie ma i dlaczego

Aplikacja nie ma serwera ani kont. Dlatego nie ma:

- **publicznego rankingu i sezonów między szkołami** – bez serwera wynik łatwo podrobić; zamiast tego jest sezon klasy;
- **szukania losowego przeciwnika** – są pokoje na kod i kapiboty;
- **czatu** – jest sześć reakcji, żeby nie trzeba było niczego moderować;
- **meczu bez gospodarza** – jego karta musi być otwarta; jej zamknięcie kończy pokój;
- **panelu administratora i wspólnej bazy pytań** – pytania wymienia się plikiem;
- **uruchamiania kodu uczestników** – pytania o kod mają jedną sprawdzoną odpowiedź.

Gospodarz ma klucz w pamięci przeglądarki. Kto obsługuje ten komputer, może go podejrzeć, więc przy meczu rankingowym gospodarzem powinna być osoba, która nie gra.

## Dla rozwijających projekt

Czysty HTML, CSS i JavaScript, bez zależności. `js/engine.js` to automat stanów bez dostępu do ekranu i zegara, `js/modes.js` to rejestr trybów: nowy wariant to jeden wpis. Nazwa, adres, egzaminy i działy są w `js/gra.js`.

**Inne gry VerSus:** pusta gra bez pytań to osobny projekt, [CappyVerSus](https://github.com/thecappiestsoft/CappyVerSus). `node tools/szablon.js ../NowaGra` tworzy pustą grę z tego samego silnika, bez pytań. Z dopiskiem `--silnik` przenosi późniejsze poprawki do gotowej gry i nie rusza jej treści.

| Polecenie | Co robi |
| --- | --- |
| `node tools/test.js` | silnik, wszystkie tryby, pytania, zapis |
| `node tools/browser-test.js` | mecze w Chrome lub Edge, także z telefonami przez lokalny broker (część: `ekrany`, `rodzaje`, `klasa`, `pojedynek`, `pliki`) |
| `node tools/check-code.js` | uruchamia przykłady kodu z pytań |
| `node tools/sync.js` | odświeża kopię banku z sąsiedniego CappyQuizExam |
| `node tools/build.js` | składa `content/*.txt` w `js/extra.js`, wpisuje tytuły stron |
| `node tools/szablon.js` | pusta gra VerSus albo aktualizacja jej silnika |
| `node tools/bundle.js` | tworzy `dist/` |

Pokoje obsługuje kopia CappyRoom (`js/kapi-room.js`, aplikacja `kapiversus-technik`). Telefony wchodzą na `…/CappyVerSus-Technik-Programista/gracz/`, więc do gry z telefonami strona musi być opublikowana. Na rzutniku jest adres [wspólnej strony dołączania](https://app.cappysoft.pl/CappyRoom/dolacz/), a kod QR prowadzi prosto do gry.

Licencja MIT. © 2026 [CappySoft.pl](https://cappysoft.pl)
