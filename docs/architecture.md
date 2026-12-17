# Arkitektura dhe modeli i sistemit

## Problemi dhe objektivi

Të dhënat për studentët, lëndët dhe rezultatet ruhen në një vend të vetëm. Sistemi ndihmon administratorin t'i regjistrojë, përditësojë dhe analizojë notat pa i mbajtur statistikat veçmas.

## Përdoruesi dhe roli

- **Administratori:** menaxhon studentët, lëndët dhe notat; shikon treguesit akademikë.
- Ky version është prototip lokal për një administrator. Nuk ka hyrje me fjalëkalim. Për përdorim në rrjet publik duhet shtuar autentikim dhe autorizim.

## Arkitektura logjike dhe vendosja lokale

```mermaid
flowchart LR
  Admin[Administratori në shfletues] --> UI[React + Vite\nlocalhost:5173]
  UI -->|HTTP / JSON| API[Node.js + Express REST API\nlocalhost:3000]
  API -->|mysql2, query parametrike| DB[(MySQL / MariaDB\nstudent_analytics)]
  DB -->|rreshta dhe agregime| API
  API -->|JSON + status HTTP| UI
  UI -->|tabela, forma, panel analitik| Admin
```

Ndarja në shtresa mban paraqitjen në React, validimin dhe rregullat e aplikacionit në Express, ndërsa ruajtjen e integritetin në MySQL. Zgjidhet arkitekturë me tri shtresa sepse është e mjaftueshme për këtë aplikacion akademik dhe e lehtë për t'u nisur lokalisht.

## Rrjedha e të dhënave

```mermaid
sequenceDiagram
  actor A as Administratori
  participant R as React
  participant E as Express API
  participant M as MySQL
  A->>R: Plotëson formën
  R->>E: Dërgon JSON me POST/PUT
  E->>E: Validon fushat dhe diapazonet
  E->>M: Query parametrike
  M-->>E: Rezultati / gabimi i integritetit
  E-->>R: JSON dhe status HTTP
  R-->>A: Mesazh dhe listë e rifreskuar
```

Për analitikën, API-ja lexon dhe agregon notat në SQL; kthen numrat, mesataren, kalueshmërinë (nota 6 e lart) dhe shpërndarjen në kategoritë 5, 6, 7-8 dhe 9-10. React i paraqet në kartat dhe grafikun.

## Modeli relacional

```mermaid
erDiagram
  STUDENTS ||--o{ GRADES : merr
  COURSES ||--o{ GRADES : permban
  STUDENTS {
    int student_id PK
    varchar first_name
    varchar last_name
    varchar email UK
    timestamp created_at
  }
  COURSES {
    int course_id PK
    varchar course_name
    varchar course_code UK
  }
  GRADES {
    int grade_id PK
    int student_id FK
    int course_id FK
    decimal grade
    timestamp recorded_at
  }
```

`grades` është tabelë lidhëse që ruan notën dhe datën për një student në një lëndë. Emri i studentit dhe i lëndës nuk përsëriten brenda çdo note; ruhen në tabelat përkatëse. `email` dhe `course_code` janë unikë. Primary keys, foreign keys dhe kufiri `CHECK` mbrojnë integritetin.

## Procesimi i të dhënave

1. Burimi: forma të plotësuara nga administratori; të dhënat testuese janë sintetike në `database/seed.sql`.
2. Marrja: React dërgon JSON në API.
3. Validimi: Express kontrollon fushat, gjatësitë, email-in, ID-të dhe notën.
4. Transformimi/përpunimi: MySQL agregon notat me `AVG`, `COUNT` dhe kushtet `CASE` për intervalet.
5. Ruajtja: query parametrike kryen INSERT/UPDATE/DELETE; databaza zbaton constraints.
6. Paraqitja: API kthen JSON, React rifreskon listat dhe grafikun.

Ky është procesim i kërkesave dhe agregim në grupe mbi të dhënat e ruajtura. Nuk ka stream të vazhdueshëm ose Kafka/Spark në këtë prototip; teknologji të tilla do të shtonin kompleksitet pa burim të madh/ngjarje të vazhdueshme. Nëse pedagogu kërkon shprehimisht Spark/Kafka, duhet sqaruar dhe shtuar si modul i veçantë.

## Siguria, besueshmëria dhe kufizimet

- Serveri validon input-in; query-t përdorin parametrat `?` kundër SQL injection.
- `.env` nuk publikohet në Git; vlerat e mostrës janë në `.env.example`.
- Klienti merr mesazhe gabimi pa detaje të brendshme; gabimet teknike shfaqen në terminal.
- MySQL mbron lidhjet me foreign keys dhe fshirja e rekordeve të lidhura kthehet si konflikt.
- CORS kufizohet te `localhost:5173`; kjo nuk zëvendëson autentikimin.
- Shkalla e notave është 5–10. Nota 5 është jokaluese; notat 6–10 janë kaluese, sipas rregullores së vlerësimit të UBT-së: https://www.ubt-uni.net/wp-content/uploads/2025/12/Rregullore-per-vleresimin-e-studenteve.pdf.
- Kufizimet: pa autentikim, pa pagination dhe e vendosur lokalisht. Nuk pretendohet shkallëzim apo performancë e lartë pa prova.

