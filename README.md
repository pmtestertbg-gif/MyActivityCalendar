# MyActivity Calendar – Mój Kalendarz Aktywności

Kalendarz aktywności fizycznej po polsku. Działa w przeglądarce, bez logowania i bez serwera.
Stworzone przez **PM Miker Studio** – „Pomysły zmieniam w kod”.

## Funkcje
- Widok miesiąca (tydzień od poniedziałku), nawigacja po miesiącach i latach, przycisk „Dzisiaj”.
- 11 gotowych rodzajów aktywności z ikonami i kolorami oraz własne aktywności (nazwa, ikona, kolor).
- Dodawanie, edycja i usuwanie, wiele aktywności jednego dnia, kopiowanie z poprzedniego dnia, dzień odpoczynku.
- Miesięczny cel w minutach z paskiem postępu, podsumowanie miesiąca i wykres kołowy.
- Statystyki (tydzień, miesiąc, 3 i 6 miesięcy, rok, własny zakres) z wykresami, historia z wyszukiwaniem i filtrem.
- Eksport: PNG (kalendarz), XLSX, CSV (UTF-8), PDF (raport).
- Pełna kopia zapasowa JSON: przywracanie całości lub scalanie bez duplikatów, automatyczna kopia bezpieczeństwa przed przywróceniem z możliwością cofnięcia, walidacja i migracja wersji pliku.
- Ciemny (domyślny) i jasny motyw, układ responsywny (komputer, tablet, telefon).

## Uruchomienie
Aplikacja to jeden plik `index.html`.
- Otwórz `index.html` w przeglądarce, albo
- uruchom lokalny serwer: `python3 -m http.server 8000` i wejdź na `http://localhost:8000`.
- Hosting: wystarczy GitHub Pages (Settings → Pages → branch `main`, folder `/`).

Przy pierwszym uruchomieniu potrzebne jest połączenie z internetem (biblioteki z CDN).

## Budowanie
Brak etapu budowania – to statyczna strona. Nie ma TypeScripta ani bundlera.

## Biblioteki (CDN, cdnjs.cloudflare.com)
- React 18.3.1 i ReactDOM 18.3.1
- SheetJS (xlsx) 0.18.5 – eksport XLSX
- jsPDF 2.5.1 – eksport PDF
- PNG i wykresy: Canvas API i SVG, bez bibliotek
- Czcionka Manrope (Google Fonts)

## Gdzie są dane
W **IndexedDB** przeglądarki (baza `myactivity`) na urządzeniu. Wyczyszczenie danych przeglądarki usuwa je, dlatego rób kopię w Ustawieniach → Kopia zapasowa.
Automatyczna kopia działa jako przypomnienie, bo przeglądarka nie zapisze pliku w tle bez Twojej zgody.

## Kopia zapasowa
Plik `MyActivity_Backup_RRRR-MM-DD.json` zawiera aktywności, dni odpoczynku, własne rodzaje, cel, motyw i ustawienia kopii. Format ma numer wersji struktury (`schema`).
