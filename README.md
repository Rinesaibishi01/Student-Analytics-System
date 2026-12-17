# Sistemi per Menaxhimin dhe Analizimin e Notave te Studenteve

Aplikacion web per menaxhimin e studenteve, lendeve dhe notave dhe per llogaritjen e treguesve akademike. Teknologjite: React, Node.js/Express dhe MySQL.

## Qellimi dhe perdoruesit

Sistemi centralizon regjistrimin e studenteve, lendeve dhe rezultateve. Administratori menaxhon te dhenat, ndersa paneli llogarit mesataren, kalueshmerine dhe shperndarjen e notave.

Ky version eshte prototip akademik lokal me rol administratori. Autentikimi nuk eshte perfshire ende; per perdorim real duhet shtuar hyrja dhe autorizimi sipas roleve.

## Kerkesat funksionale

1. Regjistron, lexon, perditeson dhe fshin studentet.
2. Regjistron, lexon, perditeson dhe fshin lendet.
3. Regjistron, lexon, perditeson dhe fshin notat.
4. Kerkon student sipas emrit, mbiemrit ose email-it.
5. Llogarit numrin e studenteve, lendeve dhe notave, mesataren dhe perqindjen e kalueshmerise.
6. Paraqet shperndarjen e notave ne intervalet 5 (jokaluese), 6, 7-8 dhe 9-10.
7. Importon ne grup nota nga CSV, raporton rreshtat e pavlefshem dhe lejon filtrimin/eksportin e raporteve.
8. Llogarit nje vleresim orientues te trendit kur studenti ka se paku tri nota.

## Arkitektura dhe rrjedha

React + Vite (client, localhost:5173) -> HTTP/JSON -> Express REST API (server, localhost:3000) -> mysql2 -> MySQL (student_analytics).

React paraqet tabelat, formularët dhe treguesit. Express validon te dhenat dhe kryen logjiken. MySQL ruan te dhenat relacionale. Rrjedha: formulari dergon JSON, API validon, MySQL ruan ose llogarit, API kthen pergjigje, React rifreskon pamjen.

## Modeli i te dhenave

- students: student_id (PK), first_name, last_name, email unik, created_at.
- courses: course_id (PK), course_name, course_code unik.
- grades: grade_id (PK), student_id (FK), course_id (FK), grade 5-10, recorded_at.

Nje student mund te kete shume nota; nje lende mund te kete shume nota. Kufizimet UNIQUE, CHECK dhe foreign keys mbrojne integritetin. Studentet/lendet me nota te lidhura nuk fshihen derisa te fshihen notat.

## API-ja

- GET /api/health dhe GET /api/db-check: kontrolli i API-se dhe databazes.
- GET, POST /api/students; PUT, DELETE /api/students/:id.
- GET, POST /api/courses; PUT, DELETE /api/courses/:id.
- GET, POST /api/grades; PUT, DELETE /api/grades/:id.
- POST /api/grades/import: import ne grup nga JSON i lexuar prej CSV (deri 500 rreshta); kthen numrin e ruajtur dhe gabimet sipas rreshtit.
- GET /api/analytics/summary: numrat, mesatarja, kalueshmeria dhe shperndarja.
- GET /api/analytics/forecast: regresion linear mbi renditjen kohore te notave te secilit student; kthen vleresim vetem kur ka se paku 3 nota.

Studenti dergon first_name, last_name, email. Lenda dergon course_name, course_code. Nota dergon student_id, course_id, grade. Pergjigjet dhe gabimet jane JSON me status HTTP perkates.

## Procesimi i te dhenave

API validon fushat ne server perpara ruajtjes. Pyetjet SQL perdorin parametrat ? dhe jo bashkim te tekstit te perdoruesit ne SQL. Analitika llogarit AVG(grade) dhe kalueshmerine si numri i notave >= 6 pjesetuar me numrin total. Grafiku perdor notat reale ne databaze; pa nota tregon gjendjen bosh dhe nuk paraqet rezultate te sajuara.

## Siguria dhe besueshmeria

- Validim ne klient dhe server; serveri eshte autoriteti final.
- Query te parametrizuara per mbrojtje nga SQL injection.
- Kredencialet ruhen ne server/.env dhe nuk duhet te ngarkohen ne GitHub.
- CORS lejon vetem React lokal ne http://localhost:5173.
- Mesazhet per klientin shmangin detajet e brendshme; gabimet teknike regjistrohen ne terminal.
- Ky version lokal nuk ka autentikim. Ky eshte kufizim i njohur qe duhet shpjeguar dhe adresuar para perdorimit real.

## Performanca dhe kufizimet

Email-i, kodi i lendes, primary keys dhe foreign keys kane indekse. Per optimizim, ekzekuto EXPLAIN per query-t kryesore dhe mat kohen e pergjigjes me te njejtin dataset para/pas indeksimit. Sheno numrin e rreshtave dhe kohen reale ne raport; mos pretendo matje qe nuk jane bere.

Aplikacioni eshte demonstrim lokal me nje instance Node dhe MySQL. Kufizimet perfshijne mungesen e autentikimit, paging per dataset-e te medha dhe hostimit publik. Mundesi zgjerimi: autentikim, filtrim/pagination, backup dhe deploy i sigurt.

## Instalimi lokal

1. Instalo Node.js, Git dhe XAMPP/MySQL.
2. Ne phpMyAdmin/MySQL Workbench ekzekuto database/schema.sql. Nese databaza ekziston nga versioni 0-100, ekzekuto vetem nje here database/migrate-grade-scale-5-10.sql; migrimi ruan notat ekzistuese. Rregullorja e UBT-se e lidh noten 6 me pragun kalues: https://www.ubt-uni.net/wp-content/uploads/2025/12/Rregullore-per-vleresimin-e-studenteve.pdf.
3. Kopjo server/.env.example ne server/.env dhe vendos kredencialet lokale. Mos e bej commit server/.env.
4. Ne terminalin e projektit: shko te server, ekzekuto npm install, pastaj npm run dev.
5. Ne terminal tjeter: shko te client, ekzekuto npm install, pastaj npm run dev.
6. Hape URL-ne e Vite qe shfaqet, zakonisht http://localhost:5173.

## Plani i verifikimit manual

Ne raport sheno hyrjen, rezultatin e pritur dhe ate real per cdo rast:

- Health dhe db-check kthejne sukses.
- Lista bosh kthen []; pas insert-it shfaqen te dhenat.
- CRUD per student, lende dhe note ndryshon databazen dhe pamjen.
- Email/kod i perseritur refuzohet.
- Fushe bosh, note jashte 5-10 dhe ID joekzistuese refuzohen.
- Fshirja e studentit/lendes me nota kthen konflikt dhe ruan integritetin.
- Mesatarja dhe kalueshmeria krahasohen me llogaritje manuale mbi te njejtat nota.

## Te dhenat testuese dhe dorezimi

Per dataset perdor te dhena sintetike me email-e example.com, jo te dhena personale reale. Dokumento numrin e rreshtave dhe menyren e pergatitjes. Ne prezantim shpjego problemin, rolet, arkitekturen, modelin, procesimin, masat e sigurise, rastet e testimit, matjet reale dhe kufizimet.

## Hapat e procesimit te te dhenave

1. Administratori fut studentin, lenden ose noten ne formularin React.
2. React dergon kerkese JSON te Express.
3. Express kontrollon fushat dhe vlerat; query parametrike ruan te dhenat ne MySQL.
4. MySQL zbaton kufizimet UNIQUE, CHECK dhe foreign keys.
5. API lexon notat dhe llogarit mesataren, kalueshmerine dhe numrat sipas kategorive; rezultatet shfaqen ne panel.

Ky eshte procesim ne kohe kerkese dhe agregim ne grupe mbi te dhenat e ruajtura. Nuk pretendohet perdorimi i Spark/Kafka, sepse prototipi eshte i vogel dhe nuk ka rrjedhe ngjarjesh. Nese pedagogu e kerkon shprehimisht nje teknologji te tille, duhet shtuar si modul i vecante dhe demonstruar me te dhena reale testuese.

## Kerkesat jofunksionale dhe provat

- Siguria: validim ne server, query parametrike, sekretet jashte Git dhe gabime pa detaje teknike per klientin. Autentikimi nuk eshte ne kete MVP sepse synohet demonstrim lokal nga nje administrator; sistemi nuk duhet publikuar ne internet pa autentikim/autorizim.
- Besueshmeria: kufizimet e databazes ruajne integritetin; gabimet kthehen me JSON dhe status HTTP.
- Mirembajtshmeria: client, server dhe database jane te ndare; konfigurimi dokumentohet me `.env.example`.
- Performanca: indekset ne fusha unike dhe te huaja, plus indeksat e notave/data, ndihmojne query-t perkates. Per raportin final duhet regjistruar nje matje reale me EXPLAIN dhe kohe ekzekutimi ne databazen tende. Ky dokument nuk paraqet matje qe nuk jane bere.
- Testimi: perdor planin manual me hyrje dhe rezultat te pritur me poshte; sheno rezultatin real dhe ruaj screenshot/response si evidence.

## Te dhenat sintetike

`database/seed.sql` ka 3 studente fiktive, 3 lende dhe 6 nota. Perdore vetem per prove ne databaze bosh ose pasi te kesh bere backup. Ekzekutoje vetem nje here, sepse krijon rreshta te rinj. Email-et jane adresa shembull dhe nuk jane persona reale. Nuk eshte dataset publik.

Ne phpMyAdmin zgjidh databazen `student_analytics`, hap SQL, hape skedarin `database/seed.sql`, kopjo permbajtjen, vendose te fusha SQL dhe shtyp Go. Per te pare rezultatet, rifresko aplikacionin.

## Kerkesat e detyres dhe vendet e tyre

| Kerkesa | Pjesa e projektit | Evidenca qe duhet mbledhur |
|---|---|---|
| Problem, aktore, objektiva, 5+ kerkesa funksionale dhe jofunksionale | Seksionet me siper dhe funksionet e aplikacionit | Shpjegim ne prezantim |
| Arkitekture me shtresa dhe rrjedhe te dhenash | React -> Express API -> MySQL | Diagrami/rrjedha ne prezantim |
| Model relacional, PK/FK, normalizim, integritet | `database/schema.sql` | Tabelat dhe lidhjet ne phpMyAdmin |
| CRUD, validim dhe te dhena testuese | Faqet Studentet/Lendet/Notat dhe `database/seed.sql` | Hyrje/dalje reale nga testet manuale |
| Procesim dhe analitika | `GET /api/analytics/summary` dhe faqja Analitika | Llogaritje e krahasuar me dore |
| API, gabime dhe integrim | Rruget `/api/*` ne Express | Response JSON dhe status codes |
| Siguri | `.env`, parametrat SQL, validimi dhe kufizimi lokal | Trego shembull refuzimi te input-it te pavlefshem |
| Optimizim dhe performance | Indekset ne databaze dhe query agreguese | Rezultati aktual ne `docs/performance.md`; perserit me dataset me te madh |
| Testim dhe verifikim | Plani manual me raste pozitive, gabime dhe kufij | Rezultatet reale dhe screenshots |
| Instalimi dhe perseritja | README, `.env.example`, `schema.sql`, `seed.sql` | Nje koleg e nis projektin sipas hapave |


Plani i testimit dhe rezultatet e kryera gjenden te `docs/test-cases.md`; matja reale dhe kufizimet e saj gjenden te `docs/performance.md`.

## Dokumentet per projektin

- Importi batch dhe vleresimi i trendit: `POST /api/grades/import`, `GET /api/analytics/forecast`, faqja Notat/Raportet. Modeli CSV shkarkohet nga faqja Notat.

- Arkitektura dhe ER diagrami: `docs/architecture.md`
- Plani i prezantimit: `docs/presentation-outline.md`
- Matja reale dhe EXPLAIN: `docs/performance.md`
- Rastet e testimit dhe rezultatet: `docs/test-cases.md`


