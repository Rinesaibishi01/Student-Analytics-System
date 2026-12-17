# Matja e performancës

## Kushtet e matjes

- Data: 2026-11-13 (pas kalimit në shkallën 5–10)
- Mjedisi: Windows lokal; Node.js 22.20.0; MariaDB 10.4.32
- Endpoint-i: `GET http://localhost:3000/api/analytics/summary`
- Dataset-i në momentin e matjes: 1 student, 1 lëndë, 1 notë
- Metoda: 1 kërkesë nxehëse, pastaj 20 kërkesa GET të njëpasnjëshme; kronometri përfshiu HTTP + API + pyetjen në DB.

| Numri i kërkesave | Minimumi | Mediana | Maksimumi |
|---:|---:|---:|---:|
| 20 (pas 1 kërkese nxehëse) | 1.88 ms | 3.54 ms | 7.65 ms |

Këto janë matje reale në këtë makinë dhe dataset shumë të vogël. Nuk provojnë se sistemi është i shpejtë për shumë përdorues ose të dhëna të mëdha. Përsërite matjen me dataset më të madh për raport më domethënës.

## Indekset dhe plani i query-t

U shtuan në tabelën ekzistuese `grades` indekset `idx_grades_grade (grade)` dhe `idx_grades_recorded_at (recorded_at)`. Query-ja për numrin e notave kaluese u kontrollua me:

```sql
EXPLAIN SELECT COUNT(*) FROM grades WHERE grade >= 6;
```

Në testin historik të shkallës 0–100, para indeksit plani tregoi `type=ALL`, pa `possible_keys`, `rows=1` dhe `Using where`. Pas indeksit plani përdori `idx_grades_grade`, me `type=index`, `rows=1` dhe `Using where; Using index`. Pas migrimit, EXPLAIN për grade >= 6 përdori idx_grades_grade (type=index, rows=1, Using where; Using index). Për vetëm 1 rresht, diferenca praktike e kohës nuk është domethënëse. Indeksi mbështet filtrimin sipas notës; API-ja e analitikës përdor një agregim të vetëm mbi notat.

## Kufizimet dhe hapat pasues

- Matja përfshin kohën e HTTP/API/DB dhe jo vetëm kohën e brendshme të SQL.
- Dataset-i ka vetëm një notë; mos nxirr pretendime për shkallëzim nga ky rezultat.
- Për matje krahasuese, përdor të njëjtin dataset para/pas dhe regjistro numrin e rreshtave, medianën dhe planin `EXPLAIN`.
- Mos ekzekuto `seed.sql` në databazën ekzistuese nëse nuk dëshiron të shtosh rreshta sintetikë.
