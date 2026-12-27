# Matja e performancës

Krijuar nga `npm run benchmark` më 2026-12-26.
Mjedisi: Intel(R) Xeon(R) Processor @ 2.10GHz, 2 bërthama, Node v22.24.0, 10.11.14-MariaDB-0ubuntu0.24.04.1.
Të dhënat: 200972 rreshta sintetikë, prej tyre 191518 të vlefshëm. Koha është mediana e 15 ekzekutimeve.

| Operacioni | Koha (ms) | Plani |
|---|---:|---|
| Agregim sipas kursit, pa indeks | 49.29 | type=ALL, key=-, rows≈191130 |
| Agregim sipas kursit, me `ix_facts_year_course` | 8.00 | type=ref, key=ix_facts_year_course, rows≈38220 |
| I njëjti rezultat nga `course_stats` (i parallogaritur) | 0.68 | tabelë e vogël |
| ETL e plotë (200972 rreshta) | 11986 | 16767 rreshta/s |

- Indeksi e bën pyetjen **6.17 herë** më të shpejtë.
- Rezultatet varen nga kompjuteri; ekzekutoje përsëri para mbrojtjes për t'i pasur matjet e tua.
