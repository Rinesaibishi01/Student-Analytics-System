# Arkitektura

Aplikacion me shtresa, me një backend. Mikroshërbimet nuk u zgjodhën: ekipi dhe ngarkesa janë të vogla, ndërsa miratimi i
regjistrimit kërkon një transaksion të vetëm mbi disa tabela.

```mermaid
flowchart LR
  UI[React] -->|JSON + JWT| API[Express: rrugë, validim, role]
  API --> SVC[Shërbimet: notimi, regjistrimi, analitika, ML]
  SVC --> DB[(MariaDB / MySQL)]
  CSV[CSV historik] --> ETL
  DB -->|regjistrimet e platformës| ETL
  ETL -->|fakte dhe tregues| DB
  SVC -->|ngjarje| K[Kafka]
  K --> C[Konsumatori] --> DB
  CSV --> SP[Apache Spark] -->|krahasim me course_stats| DB
```

## Rrjedha e të dhënave
1. **Extract:** CSV-ja historike dhe regjistrimet e platformës.
2. **Transform:** validim, standardizim i datave dhe programeve, heqje e dublikatëve. Rreshtat e gabuar ruhen te `etl_rejects` me arsye.
3. **Load:** upsert te `enrollment_facts`, pastaj agregim te `course_stats`, në një transaksion.
4. **Përdorimi:** paneli i analitikës, parashikimi, klasifikimi dhe rregullat e asociimit.

Ngjarjet (kërkesë, regjistrim, notë...) janë pjesa e vazhdueshme. Me `KAFKA_BROKERS` kalojnë nëpër temën `enrollment-events`;
pa të, i njëjti përpunues thirret drejtpërdrejt. Çdo ngjarje ka `event_id`, prandaj dorëzimi i dyfishtë nuk krijon dy rreshta.

## Modeli i të dhënave
```mermaid
erDiagram
  users ||--o| students : ""
  users ||--o| professors : ""
  departments ||--o{ professors : ""
  professors ||--o{ courses : ""
  semesters ||--o{ courses : ""
  students ||--o{ enrollments : ""
  courses ||--o{ enrollments : ""
  enrollments ||--o{ assessments : ""
  students ||--o{ waiting_lists : ""
  courses ||--o{ waiting_lists : ""
  courses ||--o{ schedules : ""
  courses ||--o{ announcements : ""
  etl_runs ||--o{ etl_rejects : ""
```
Tabelat operative janë në formën e tretë normale. `enrollment_facts` dhe `course_stats` janë qëllimisht të denormalizuara, sepse
shërbejnë vetëm për lexim analitik dhe rindërtohen nga ETL-ja. Struktura e plotë: `database/schema.sql`.

`assessments` lidhet me regjistrimin (jo veçmas me studentin dhe lëndën), prandaj nota nuk mund të ekzistojë për një student që nuk e ndjek lëndën.
Mesatarja nuk ruhet: llogaritet nga vlerësimet, që të mos ketë dy vlera të ndryshme.

## Vendimet kryesore
| Vendimi | Arsyeja | Kufizimi |
|---|---|---|
| Bllokim i rreshtit të kursit (`FOR UPDATE`) gjatë miratimit | Dy administratorë njëkohësisht nuk e tejkalojnë kapacitetin | Miratimet për të njëjtin kurs bëhen radhazi |
| JWT | Serveri nuk mban sesione, prandaj mund të ketë disa kopje | Token-i vlen deri në 8 orë edhe pas daljes |
| ML pa librari | Çdo hap mund të shpjegohet dhe testohet | Vetëm modele lineare |
| Spark si verifikim i pavarur | Dy implementime duhet të japin të njëjtin rezultat | Për 6 mijë rreshta nuk është më i shpejtë se Node |

## Pengesat dhe shkallëzimi
- ETL-ja e lexon skedarin në memorie: ngarkimi është i kufizuar në 5 MB. Për skedarë më të mëdhenj duhet lexim me rrjedhë ose Spark.
- Modelet trajnohen në çdo hapje të faqes. Me më shumë të dhëna, rezultati duhet ruajtur pas ETL-së.
- Bllokimi i ETL-së vlen brenda një procesi; me disa kopje të backend-it duhet bllokim në bazë.
- Baza është një e vetme. Hapi i parë i shkallëzimit do të ishte një kopje vetëm për lexim për analitikën.
