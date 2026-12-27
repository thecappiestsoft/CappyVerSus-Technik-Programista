# Dostępność – CappyVerSus-TP

Cel: WCAG 2.2, poziom AA. Wzorzec: cappy-a11y v1.
Ostatni przegląd: 2026-12-27 (axe-core w Chrome, klawiatura sprawdzona skryptem, szerokość 320 px czyli powiększenie 400%, zwiększone odstępy tekstu, ograniczony ruch, czytanie kodu).
Czytnik ekranu (NVDA) i test ręczny: jeszcze nie wykonane.

Błędy WCAG w axe przed i po poprawkach: 502 → 0. Liczone łącznie na wszystkich sprawdzonych ekranach, po polsku i angielsku, przy 1280 i 320 px. Test automatyczny wykrywa tylko część problemów.

## Spełnione

- [x] Język strony zmienia się razem z przełącznikiem PL/EN (3.1.1)
- [x] Link „Przejdź do treści”, `<main>`, nagłówek główny i tytuł strony z nazwą ekranu (1.3.1, 2.4.1, 2.4.2)
- [x] Po przerysowaniu ekranu fokus klawiatury zostaje na miejscu, a po zmianie ekranu przechodzi na treść (2.4.3)
- [x] Kontrast tekstu co najmniej 4,5 : 1 na sprawdzonych ekranach (1.4.3)
- [x] Szerokość 320 px (powiększenie 400%) i zwiększone odstępy tekstu bez przewijania strony w bok (1.4.10, 1.4.12)
- [x] Pytania wszystkich siedmiu rodzajów, ustawienia i cały mecz działają z klawiatury (2.1.1)
- [x] Skróty jednoklawiszowe można wyłączyć w Ustawieniach (2.1.4)
- [x] Czas na pytanie można zmienić albo wyłączyć, prowadzący ma „+15 s” i pauzę (2.2.1, 2.2.2)
- [x] Obwódka fokusu jest widoczna na jasnym i na ciemnym tle (2.4.7, 1.4.11)
- [x] Dobra i zła odpowiedź mają znak i napis, nie tylko kolor (1.4.1)
- [x] Wynik odpowiedzi i ostatnie 10 sekund są ogłaszane (4.1.3)
- [x] Animacje wyłącza ustawienie w aplikacji albo w systemie (2.2.2)

## Do zrobienia

- [ ] Test z NVDA i ręczny test klawiaturą.

## Znane ograniczenia

- Buzzer reaguje na samo naciśnięcie, bo liczy się czas. To celowy wyjątek (2.5.2).
- Areny (tor, wzgórze, przeciąganie liny) są ozdobą. Punkty i miejsca są też napisane.
- Okno pokoju z kodem QR pochodzi ze wspólnego silnika CappyRoom i ma osobny przegląd.

## Zgłaszanie problemów

Problemy z dostępnością: zakładka Issues w tym repozytorium albo kontakt przez cappysoft.pl.
