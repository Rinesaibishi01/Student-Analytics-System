# Rastet e testimit manual

Ky dokument pergatit verifikimin e kerkesave. Kolona **Rezultati real** dhe fusha e evidences plotesohen vetem pasi testi te ekzekutohet. Mos vendos rezultate te supozuara.

Para fillimit: ndiz MySQL ne XAMPP, pastaj serverin Node dhe React. Per rastet e notave duhet te ekzistojne te pakten nje student dhe nje lende. Sheno daten, browserin dhe versionin e perdorur ne raportin perfundimtar.

| ID | Funksioni / hyrja | Rezultati i pritur | Rezultati real | Evidence |
|---|---|---|---|---|
| T01 | Hape `GET /api/health` | HTTP 200 dhe JSON me status `ok` | U verifikua 2026-11-12: `{"status":"ok","message":"API po punon"}` | Output JSON i kërkesës GET |
| T02 | Hape `GET /api/db-check` | HTTP 200 dhe emri `student_analytics` | U verifikua 2026-11-12: `{"status":"ok","database":"student_analytics"}` | Output JSON i kërkesës GET |
| T03 | Hap faqen Studentet pa kerkim | Lista shfaq studentet nga databaza; lista bosh jep gjendje bosh | U provua 2026-11-13: faqja shfaqi Rinesa Ibishi dhe 1 student pas heqjes se rekordit provues | Gjendja e faqes ne browser |
| T04 | Regjistro student me emer, mbiemer dhe email te ri | HTTP 201; studenti shfaqet ne liste dhe ruhet ne MySQL | U provua: HTTP 201; rekordi provues u pastrua pas testit | Përgjigjja e API-së |
| T05 | Regjistro email qe ekziston | HTTP 409 dhe mesazh kuptimplote; nuk krijohet rresht i dyte | U provua: HTTP 409 | Përgjigjja e API-së |
| T06 | Dergo emer bosh ose email te pavlefshem drejtpersedrejti ne API | HTTP 400; asnje rresht nuk shtohet | U provua: HTTP 400 | Përgjigjja e API-së |
| T07 | Perditeso emrin/email-in e studentit | HTTP 200; vlera e re shfaqet dhe ruhet | U provua: HTTP 200 | Përgjigjja e API-së |
| T08 | Shto lende me kod unik; provo perseri te njejtin kod | E para HTTP 201; perseritja HTTP 409 | U provuan: krijim 201, kod i përsëritur 409, përditësim 200 | Përgjigjet e API-së |
| T09 | Regjistro notën minimale 5 dhe maksimale 10 | Të dy kufijtë pranohen dhe shfaqen | U provuan: 5 dhe 10 dhanë HTTP 201 | Përgjigjet e API-së |
| T10 | Dërgo notën 4.99 ose 10.01 në API | HTTP 400; nota nuk ruhet | U provuan: të dyja dhanë HTTP 400 | Përgjigjet e API-së |
| T11 | Ndrysho dhe fshi nje note | Ndryshimi shfaqet; fshirja heq noten nga lista dhe analitika | U provuan përditësimi dhe fshirja: HTTP 200 | Përgjigjet e API-së |
| T12 | Provo te fshish student/lende qe ka note te lidhura | HTTP 409; databaza ruan integritetin | U provuan fshirjet e lidhura për studentin dhe lëndën: HTTP 409 | Përgjigjet e API-së |
| T13 | Krahaso analitikën me notat e njohura | Numrat, mesatarja, kalueshmëria dhe shpërndarja përputhen me llogaritjen me dorë | U provua me notat bazë dhe 5 nota sintetike: total 6, mesatare 7.58, kalueshmëri 83.3%; shpërndarja [1,1,2,2]. Pas pastrimit: 1 notë, mesatare 9, kalueshmëri 100% | Përgjigjja API; rekordet provuese u fshinë |
| T14 | Kerkim sipas emrit, mbiemrit ose email-it | Shfaqen vetem perputhjet; pa perputhje shfaqet mesazh bosh | U provua 2026-11-13: kerkimi me email gjeti studentin sintetik; kerkimi pa perputhje dha Nuk u gjet student. Rekordi provues u fshi | Gjendja e faqes ne browser |
| T15 | Import CSV me 1 rresht te vlefshem dhe 1 note jashte kufirit | Nota e vlefshme ruhet; tjetra refuzohet me rreshtin dhe arsyen | U provua 2026-11-16: 1 importuar, 1 refuzuar (nota 4.99); nota prove u fshi | JSON i API-se dhe kontroll pastrimi |
| T16 | Import CSV me dy rreshta te vlefshem | Te dy notat ruhen si nje grup | U provua 2026-11-16: 2 u importuan; te dhenat u fshine pas proves | JSON i API-se |
| T17 | Regresion linear me me pak se 3 nota | Nuk prodhon parashikim | U provua 2026-11-16: lista bosh per nje note | JSON i API-se |
| T18 | Regresion linear pas 3 notave per nje student | Kthen numerin e vrojtimeve, mesataren, trendin dhe vleresimin 5-10 | U provua 2026-11-16: 3 vrojtime, mesatare 7.67, vleresim 6.67; notat prove u fshine | JSON i API-se dhe pastrim |
| T19 | Build i frontend-it | `vite build` perfundon pa gabime | U verifikua 2026-11-16: build i suksesshem, 17 module | Output i `npm run build` |

## Kerkese API nga Console e shfletuesit

Per T06 dhe T10, nese formulari React e ndalon input-in para dergimit, mund te testohet API-ja nga Developer Tools > Console. Ekzekuto vetem nje kerkese ne nje kohe dhe kontrollo statusin e kthyer:

```js
fetch('http://localhost:3000/api/students', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ first_name: '', last_name: 'Test', email: 'gabim' })
}).then(async r => console.log(r.status, await r.json()));
```

Per nota, zevendeso URL-ne me `/api/grades` dhe trupin me `{ student_id: 1, course_id: 1, grade: 10.5 }`. Perdori vetem ID qe ekzistojne ne databazen tende.

## Matja e performances

Kerkesat kerkojne kohe reale, prandaj ploteso matjet ne mjedisin ku ekzekutohet projekti. Ne phpMyAdmin shiko `EXPLAIN` per query-ne kryesore te analitikes dhe ruaj planin. Pastaj sheno kohen qe raporton phpMyAdmin per query-ne dhe numrin e rreshtave te databazes. Krahaso rezultatet para/pas indeksimit vetem nese ke ruajtur te njejtin dataset dhe ke regjistruar te dyja matjet.

| Dataset (rreshta ne grades) | Indekset | Koha e query-t | Shenim / evidence |
|---:|---|---:|---|
| Ploteso para matjes | Ploteso gjendjen | Ploteso kohen reale | Ruaj screenshot |
| Ploteso pas matjes | Ploteso gjendjen | Ploteso kohen reale | Ruaj screenshot |



Shënim pas provave: rekordet sintetike u fshinë. Numrat u kthyen në gjendjen fillestare: 1 student, 1 lëndë, 1 notë.


