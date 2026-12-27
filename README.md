# Studentix: Sistemi për Menaxhimin dhe Analizimin e Notave të Studentëve

Profesorët vendosin notat, studentët ndjekin performancën, administrata menaxhon dhe analizon. Përfshin ETL, raporte dhe modele parashikuese.
Teknologjitë: React 19, Node.js 22, Express 5, Sequelize 6, MySQL/MariaDB, Kafka, Apache Spark 3.5, Docker.

## Nisja (Windows, me XAMPP)
Mënyra e shpejtë: ndize MySQL te XAMPP dhe kliko dy herë `NISE-PROJEKTIN.bat`. Hapat me dorë:

Duhen Node.js 22.12 ose më i ri dhe MySQL i ndezur nga XAMPP.

```bash
cd backend
npm install
npm run setup     # krijon .env, bazën "studentix", të dhënat demo dhe ekzekuton ETL-në
npm start
```
Në një terminal tjetër:
```bash
cd frontend
npm install
npm run dev       # http://localhost:5173
```
Nëse MySQL ka fjalëkalim, plotëso `DB_PASSWORD` te `backend/.env` dhe ekzekuto përsëri `npm run setup`.

**Llogaritë demo:** `admin@studentix.net`, `arta.berisha@studentix.net` (profesor), `valon.rexhepi@studentix.net` (student). Email-i i çdo studenti dhe profesori krijohet vetë nga emri: `emri.mbiemri@studentix.net`; kur emri përsëritet shtohet numër (`arta.berisha2@studentix.net`).
Fjalëkalimi është vlera `SEED_PASSWORD` te `backend/.env`.

## Komandat (te `backend`)
| Komanda | Çfarë bën |
|---|---|
| `npm test` | 51 teste, në bazë të veçantë |
| `npm run password` | U jep llogarive demo fjalëkalimin `SEED_PASSWORD` nga `.env` |
| `npm run etl -- skedari.csv` | ETL nga terminali |
| `npm run benchmark` | Mat performancën me dhe pa indeks |
| `npm run data:generate` | Rikrijon të dhënat sintetike |
| `npm run schema` | Nxjerr `database/schema.sql` |

## Docker (me Kafka)
Kopjo `.env.example` si `.env` dhe plotëso vlerat, pastaj:
```bash
docker compose up --build           # http://localhost:8080
docker compose run --rm spark       # përpunimi me Spark dhe krahasimi me ETL-në
```

## Kubernetes (p.sh. Docker Desktop)
```bash
docker build -f backend/Dockerfile -t studentix-backend .
docker build -f frontend/Dockerfile -t studentix-frontend .
kubectl create secret generic studentix --from-env-file=.env
kubectl apply -f k8s/studentix.yaml
kubectl port-forward service/frontend 8080:80
```

## API
Të gjitha përgjigjet janë JSON; gabimet kanë formën `{ "message": "..." }`. Token-i dërgohet si `Authorization: Bearer <token>`.

| Rruga | Roli |
|---|---|
| `POST /api/auth/login`, `POST /api/auth/register` | Publike |
| `GET /api/stats`, `GET /api/health` | Publike |
| `GET /api/courses`, `/semesters`, `/departments` | Të kyçurit |
| `POST`, `PUT /:id`, `DELETE /:id` për kurset, semestrat, departamentet | Admin |
| `/api/students`, `/api/students/:id` (kartela), `/api/professors` | Admin |
| `PUT /api/auth/password` | Të kyçurit |
| `GET /api/student/courses`, `/grades`, `/analysis`, `/summary`, `/requests`, `/schedule`, `/announcements` | Student |
| `POST /api/student/requests` `{ course_id }`, `DELETE /api/student/enrollments/:id` | Student |
| `GET /api/professor/courses`, `/students`, `/grades`, `/analysis`, `/schedule`, `/summary`, `/activity`, `/announcements` | Profesor |
| `POST /api/professor/grades` `{ enrollment_id, lloji, pike, data, komenti }`, `DELETE /api/professor/grades/:id` | Profesor |
| `PUT /api/professor/enrollments/:id/grade` `{ nota }`, `POST /api/professor/announcements` | Profesor |
| `GET /api/admin/grades`, `/grades/analysis`, `/users`, `POST /api/admin/users/:id/password` | Admin |
| `GET /api/admin/dashboard`, `/waiting-list`, `POST /waiting-list/:id/approve`, `DELETE /waiting-list/:id` | Admin |
| `GET`, `POST`, `DELETE /api/admin/schedules`, `/etl/run`, `/etl/upload` (text/csv), `GET /etl/runs` | Admin |
| `GET /api/admin/analytics/overview?year=&season=&program=`, `/analytics/models` | Admin |

## Notimi
Vlerësimet jepen me 0–100 pikë: provimi peshon 40%, kuizi, detyra dhe projekti nga 20%. Kur një lloj mungon, peshat e tjera zgjerohen.
90–100 = 10, 80–89 = 9, 70–79 = 8, 60–69 = 7, 50–59 = 6, nën 50 = 5 (nuk kalon). Rregullat janë te `backend/services/grading.js`.

## Të dhënat
Të gjitha të dhënat janë **sintetike**. `backend/data/enrollments_raw.csv` ka 6223 rreshta dhe 11 kolona, për 10 semestra, dhe krijohet nga
`scripts/generate-data.js` me farë të fiksuar. Rreth 2% janë dublikatë dhe rreth 3% kanë gabime të qëllimshme.
Metrikat e modeleve tregojnë se metoda punon mbi këto të dhëna; nuk vlejnë për studentë realë.

## Struktura
```
backend/   config, middleware, models, routes, services (grading, etl, ml, analytics, enrollment, events), scripts, tests
frontend/  React + Vite
spark/     përpunimi në grupe
database/  schema.sql
docs/      kërkesat, arkitektura, testimi, performanca
k8s/       Kubernetes
```

## Kalimi i historikut Git nga projekti i vjetër
Kopjo folderin `.git` (i fshehur) nga `student-registration-platform` këtu, pastaj:
```bash
git rm -r -q --cached backend/node_modules
git add -A
git status
git commit -m "Siguria, ETL, analitika, testet dhe Docker"
```
