# Matematička potera

Interaktivni kviz iz matematike za učenike od **1. do 8. razreda osnovne škole** napravljen po uzoru na TV kviz **Potera** — prilagođen srpskom nastavnom planu i programu, spreman za rad i bez interneta (PWA).

## Glavne funkcionalnosti

- **Pametan kalendar gradiva (po datumu i razredu):**
  - Pri prijavi učenik bira svoj razred (`1–8. razred`), a aplikacija automatski čita današnji datum i prati godišnji plan nastave (57 nastavnih oblasti od 1. septembra do 20. juna, uključujući zimski i letnji raspust).
  - Učenik dobija **samo gradivo koje je do tog datuma učio** u svom razredu, kao i obnavljanje iz ranijih razreda — nikada zadatke koji tek slede.
  - Ugrađen pregled godišnjeg plana i opcija simulacije drugog datuma za nastavnike.
- **Tri autentične faze kviza Potera:**
  1. **Brzopotezna runda (60 sekundi):** osvajanje početne sume (`10.000 Mat. din.` po tačnom odgovoru) uz opciju *Dalje*.
  2. **Tabla za beg (7 polja i 3 ponude):** Viša, Srednja i Niža ponuda i trka do Sigurne baze na pitanjima sa 3 odgovora (`A`, `B`, `C`).
  3. **Finalna potera (2 min + 2 min):** Takmičar gradi prednost, a zatim Tragač pokušava da je stigne — uz autentično **Vraćanje Tragača** kada Tragač pogreši (vreme staje!).
- **Dva moda igre:**
  - **Protiv računara (AI Tragač):** 3 nivoa težine (*Luka „Brzi“*, *Milica „Analitičar“*, *Prof. Arhimed*).
  - **Protiv čoveka (2 igrača na istom telefonu ili računaru):**
    - *Predaja uređaja* (tajno zaključavanje sa privacy zavesom — idealno za telefon i tablet).
    - *Tastatura istovremeno* na računaru (`1-2-3` za Takmičara, `8-9-0` za Tragača).
    - Čovek-tragač sam sastavlja Višu i Nižu ponudu i igra svoje 2 minute u Finalnoj poteri!
- **Pedagoški alati i 100% offline rad:**
  - Pomoćni papir (`<canvas>` crtanje + beleške), SVG geometrijske skice, složeni razlomci, tamna (Studio) i svetla (Učionička) tema, pregled grešaka sa objašnjenjima na kraju partije i Web Audio zvuci.

## Lokalno pokretanje i QA provera

```bash
node scripts/qa_verify_all.mjs
python3 -m http.server 8000
```
