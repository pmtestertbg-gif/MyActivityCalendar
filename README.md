# MyActivity Calendar – Mój Kalendarz Aktywności

Kalendarz aktywności fizycznej po polsku. Działa w przeglądarce, bez logowania, bez serwera i bez internetu (po zbudowaniu).
Stworzone przez **PM Miker Studio** – „Pomysły zmieniam w kod”.

Stos: **React 18 + TypeScript + Vite + IndexedDB**.

## Funkcje
- Widok miesiąca (tydzień od poniedziałku), nawigacja po miesiącach i latach, przycisk „Dzisiaj”.
- 11 gotowych rodzajów aktywności z ikonami i kolorami oraz własne aktywności (nazwa, ikona, kolor).
- Dodawanie, edycja i usuwanie, wiele aktywności jednego dnia, kopiowanie z poprzedniego dnia, dzień odpoczynku.
- Miesięczny cel w minutach z paskiem postępu, podsumowanie miesiąca z wykresem kołowym, szybkie dodawanie.
- Statystyki (tydzień, miesiąc, 3 i 6 miesięcy, rok, własny zakres) z czterema wykresami; historia z wyszukiwaniem i filtrem rodzaju oraz podsumowaniami tygodniowymi i miesięcznymi.
- Eksport: PNG (kalendarz, 1–12 miesięcy), XLSX (z podsumowaniem), CSV (UTF-8 z BOM), PDF (raport ze statystykami, kalendarzem i tabelą).
- Pełna kopia zapasowa JSON: przywracanie całości lub scalanie bez duplikatów, automatyczna kopia bezpieczeństwa przed przywróceniem z możliwością cofnięcia, walidacja pliku, migracja starszych wersji, zapis w jednej transakcji (przy błędzie baza zostaje bez zmian).
- Ciemny (domyślny) i jasny motyw, układ responsywny (komputer, tablet, telefon).

## Uruchomienie (tryb deweloperski)
Wymagany Node.js 18 lub nowszy.

```bash
npm install
npm run dev        # http://localhost:5173
```

## Budowanie
```bash
npm run build      # sprawdzenie typów + build do katalogu dist/
npm run preview    # podgląd zbudowanej wersji: http://localhost:4173
```
Katalog `dist/` to statyczna strona (ścieżki względne, `base: './'`) – można ją wgrać na dowolny hosting, np. GitHub Pages.

## Testy
```bash
npm test           # testy jednostkowe (Vitest): daty, statystyki, kopia zapasowa, CSV, XLSX
```
Testy jednostkowe obejmują m.in. scenariusz: 10 aktywności → kopia → usunięcie danych → przywrócenie (daty, czasy, miejsca, pola, własne rodzaje, cel, motyw), scalanie bez duplikatów, odrzucanie uszkodzonych plików, migrację v1→v2 i wycofanie transakcji przy błędzie.

Test przeglądarkowy (Playwright, Python) sprawdza całą aplikację na wersji zbudowanej: nawigację po datach, formularz, odświeżenie strony, kopię i przywracanie, eksport CSV/XLSX/PNG/PDF oraz widok na telefonie:
```bash
npm run build && npm run preview &
pip install playwright openpyxl pypdf pillow && playwright install chromium
python3 e2e/test_e2e.py     # adres aplikacji: zmienna APP_URL
```

## Struktura
```
src/
  App.tsx                  układ strony, nawigacja, okna dialogowe
  components/              Calendar, DayDetails, ActivityCard, ActivityForm, Statistics, History,
                           ExportPanel, Settings, SummaryPanels, BarChart
  hooks/useStore.ts        stan aplikacji i zapis do IndexedDB
  hooks/useBackupUi.ts     wspólny stan interfejsu kopii zapasowej
  backup.ts                walidacja, migracja, scalanie i przywracanie kopii
  db.ts                    warstwa IndexedDB
  export/                  CSV/XLSX (tables.ts), PNG/PDF (canvas.ts), pobieranie plików
  utils.ts, constants.ts, types.ts
standalone/index.html      poprzednia, jednoplikowa wersja aplikacji (bez budowania)
e2e/test_e2e.py            test przeglądarkowy
```

## Biblioteki
- `react`, `react-dom` 18 – interfejs
- `xlsx` (SheetJS) 0.18 – eksport XLSX (ładowany przy pierwszym użyciu eksportu)
- `jspdf` 2.5 – eksport PDF (ładowany przy pierwszym użyciu eksportu)
- `@fontsource/manrope` – czcionka wbudowana w aplikację (działa offline)
- Dev: `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `fake-indexeddb`
- PNG i wykresy: Canvas API i SVG, bez bibliotek

## Gdzie są dane
W **IndexedDB** przeglądarki (baza `myactivity`: magazyny `acts` i `meta`) na urządzeniu, na którym otwarto aplikację. Wyczyszczenie danych przeglądarki je usuwa, dlatego rób kopię: Ustawienia i kopia → Utwórz kopię zapasową (plik `MyActivity_Backup_RRRR-MM-DD.json`).
Automatyczna kopia działa jako przypomnienie (codziennie, raz w tygodniu, raz w miesiącu), bo przeglądarka nie zapisze pliku w tle bez Twojej zgody. Aplikacja nie potrafi sprawdzić, czy pobrany plik został zapisany na dysku – po kliknięciu pokazuje też kopię jako tekst do ręcznego zapisania.
