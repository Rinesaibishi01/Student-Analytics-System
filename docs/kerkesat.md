# Analiza dhe specifikimi i kërkesave

## Problemi
Notat mbahen shpesh në lista të ndara. Studenti nuk e di si po ecën, profesori e llogarit mesataren me dorë dhe administrata
e vëren vonë kush rrezikon të mos kalojë. Studentix i mban notat në një vend dhe i kthen në analizë.

**Objektivat:** notim i saktë me rregulla të njëjta, performancë e dukshme për studentin, zbulim i hershëm i studentëve në rrezik.

## Rolet
| Roli | Çfarë bën |
|---|---|
| Studenti | Sheh notat, mesataren dhe ecurinë; regjistrohet në lëndë |
| Profesori | Vendos dhe fshin notat e lëndëve të veta, mbyll notën përfundimtare, publikon njoftime |
| Administratori | Menaxhon përdoruesit dhe lëndët, analizon notat, ekzekuton ETL-në |

## Kërkesat funksionale
| ID | Kërkesa | Kodi | Testi |
|---|---|---|---|
| F1 | Përdoruesi kyçet dhe sheh vetëm panelin e rolit të vet | `routes/auth.js`, `middleware/auth.js` | `api.test.js`: rolet |
| F2 | Admini menaxhon studentë, profesorë, lëndë, semestra dhe departamente | `routes/people.js`, `routes/catalog.js` | `api.test.js`: CRUD |
| F3 | Profesori shton nota 0-100 (kuiz, detyrë, projekt, provim) vetëm te lëndët e veta | `services/enrollment.js` | `api.test.js`: vlerësimet |
| F4 | Sistemi llogarit mesataren e ponderuar dhe propozon notën 5-10 | `services/grading.js` | `grading.unit.test.js` |
| F5 | Pas notës përfundimtare, vlerësimet nuk ndryshohen | `services/enrollment.js` | `api.test.js`: vlerësimet |
| F6 | Studenti sheh notat e veta, ecurinë dhe krahasimin e lëndëve | `routes/student.js` | `api.test.js`: vlerësimet |
| F7 | Sistemi gjen studentët me mesatare nën 50 pikë | `services/grading.js` | `grading.unit.test.js` |
| F8 | Studenti kërkon një lëndë; admini e miraton vetëm kur ka vend | `services/enrollment.js` | `api.test.js`: dy miratime njëkohësisht |
| F9 | Sistemi importon CSV, refuzon rreshtat e gabuar me arsye dhe heq dublikatët | `services/etl.js` | `etl.unit.test.js` |
| F10 | Admini sheh raporte me filtra dhe parashikime, bashkë me gabimin e modelit | `services/analytics.js`, `services/ml.js` | `ml.unit.test.js`, `api.test.js` |

## Kërkesat jofunksionale
| ID | Kërkesa | Si verifikohet |
|---|---|---|
| J1 Siguria | Çdo rrugë e mbrojtur kthen 401 pa token dhe 403 për rolin e gabuar; fjalëkalimet ruhen me bcrypt | `api.test.js` |
| J2 Performanca | Pyetja analitike mbi rreth 190 mijë fakte kthehet nën 100 ms | `npm run benchmark`, `docs/performanca.md` |
| J3 Besueshmëria | Miratimi dhe ETL-ja janë transaksione; ETL-ja mund të përsëritet pa dublikatë | `api.test.js` |
| J4 Mirëmbajtja | Shtresa të ndara (rrugë, shërbime, modele), testet ekzekutohen në CI | `.github/workflows/ci.yml` |
