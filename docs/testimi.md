# Testimi

`cd backend && npm test` ekzekuton 51 teste në bazën e veçantë `studentix_test`.

| # | Hyrja | Pritet | Testi |
|---|---|---|---|
| 1 | Kërkesë pa token | 401 | çdo rrugë e mbrojtur kërkon token |
| 2 | Studenti fshin një kurs | 403 | rolet |
| 3 | Token i nënshkruar me çelës tjetër | 401 | token i falsifikuar |
| 4 | `role: "admin"` gjatë regjistrimit | Krijohet student | regjistrimi publik |
| 5 | `x' OR '1'='1` te filtri | 0 rreshta, pa gabim SQL | SQL injection |
| 6 | Kurs me 0 kredite | 400, fusha `kredite` | të dhënat e pavlefshme |
| 7 | Krijo, lexo, ndrysho, fshi student | 201, 200, 200, 200 | CRUD i plotë |
| 8 | Miratim në kurs plot | 409, kërkesa mbetet | kërkesa, miratimi, kapaciteti |
| 9 | 3 miratime njëkohësisht për 1 vend | 1 sukses, 2 refuzime | dy miratime njëkohësisht |
| 10 | CSV me notë 12 dhe një dublikatë | 1 refuzim, 1 dublikatë, 2 të vlefshme | ETL |
| 11 | I njëjti CSV dy herë | I njëjti numër rreshtash | ETL |
| 12 | Kuiz 80 dhe provim 50 | Mesatarja 60, nota 7 | vlerësimet |
| 13 | Pikët 101 ose bosh | 400 | vlerësimet |
| 14 | Profesori vlerëson lëndën e dikujt tjetër | 404 | vlerësimet |
| 15 | Notë e re pas notës përfundimtare | 409 | vlerësimet |
| 16 | Data 29.02.2023 | Refuzohet | datat |
| 17 | Dy studentë me emrin Përparim Çela | `perparim.cela@…` dhe `perparim.cela2@…` | email-i krijohet nga emri |

Rezultati i marrë: 51 nga 51 kaluan (Node 22, MariaDB 10.11, 27.12.2026). Ekzekutoji vetë dhe ruaj pamjen e terminalit si evidencë.

## Gabimet e gjetura në versionin e parë dhe rregullimi
| Gabimi | Rregullimi |
|---|---|
| API-ja pranonte fshirje pa kyçje | JWT dhe role në çdo rrugë |
| Fjalëkalimet ruheshin si tekst | bcrypt |
| Token-i nënshkruhej me një çelës dhe verifikohej me tjetër | Një çelës, nga `.env` |
| "Çregjistrohu" thërriste rrugë që nuk ekzistonte dhe dërgonte ID-në e kursit | `DELETE /api/student/enrollments/:id` |
| Miratimi nuk e kontrollonte kapacitetin | Transaksion me bllokim të rreshtit |
| Grafikët dhe numrat në panele ishin të shkruar në kod | Pyetje reale në bazë |
