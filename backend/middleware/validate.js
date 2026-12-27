const { z } = require('zod');
const { HttpError } = require('./errors');

const text = (max, label) => z.string({ error: `${label} kërkohet` }).trim().min(1, `${label} kërkohet`).max(max, `${label} është shumë i gjatë`);
const optText = (max) => z.string().trim().max(max).nullish().transform((v) => v || null);
const int = (min, max, label) => z.coerce.number({ error: `${label} duhet të jetë numër` })
  .int(`${label} duhet të jetë numër i plotë`).min(min, `${label}: minimumi ${min}`).max(max, `${label}: maksimumi ${max}`);
const optId = z.preprocess((v) => (v === '' || v === undefined ? null : v), z.coerce.number().int().positive().nullable());
const email = z.string({ error: 'Email-i kërkohet' }).trim().toLowerCase().pipe(z.email('Email-i nuk është valid').max(120));
// bcrypt lexon vetëm 72 bajtët e parë
const password = z.string({ error: 'Fjalëkalimi kërkohet' }).min(8, 'Fjalëkalimi: së paku 8 karaktere')
  .refine((v) => Buffer.byteLength(v) <= 72, 'Fjalëkalimi është shumë i gjatë');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'Ora nuk është valide').transform((v) => v.slice(0, 5));

// Email-i nuk pranohet nga formularët; e krijon services/emails.js
const person = { firstname: text(60, 'Emri'), lastname: text(60, 'Mbiemri') };

const schemas = {
  login: z.object({ email, password: z.string().min(1, 'Fjalëkalimi kërkohet').max(200) }),
  register: z.object({ ...person, password }),
  changePassword: z.object({ current: z.string().min(1, 'Fjalëkalimi aktual kërkohet').max(200), password }),
  student: z.object({
    ...person,
    numri_studentit: text(20, 'Numri i studentit'),
    programi: text(100, 'Programi'),
    viti_studimit: int(1, 6, 'Viti i studimit'),
  }),
  professor: z.object({
    ...person, department_id: optId, telefoni: optText(30), universiteti: optText(120), adresa: optText(255),
  }),
  course: z.object({
    kodi: text(20, 'Kodi').transform((v) => v.toUpperCase()),
    emertimi: text(120, 'Emërtimi'),
    pershkrimi: optText(2000),
    kredite: int(1, 30, 'Kreditë'),
    kapaciteti: int(1, 1000, 'Kapaciteti'),
    professor_id: optId,
    semester_id: optId,
  }),
  semester: z.object({
    emertimi: text(60, 'Emërtimi'),
    viti_akademik: z.string({ error: 'Viti akademik kërkohet' }).trim().regex(/^\d{4}-\d{4}$/, 'Viti akademik duhet të jetë si 2026-2027')
      .refine((v) => Number(v.slice(5)) === Number(v.slice(0, 4)) + 1, 'Vitet duhet të jenë të njëpasnjëshme'),
  }),
  department: z.object({ emri_departamentit: text(120, 'Emri'), shkurtesa: text(10, 'Shkurtesa') }),
  schedule: z.object({
    course_id: int(1, 2147483647, 'Lënda'),
    dita: z.enum(['E Hënë', 'E Martë', 'E Mërkurë', 'E Enjte', 'E Premte'], 'Dita nuk është valide'),
    ora_fillimit: time,
    ora_mbarimit: time,
    salla: text(40, 'Salla'),
  }).refine((v) => v.ora_fillimit < v.ora_mbarimit, 'Ora e mbarimit duhet të jetë pas fillimit'),
  announcement: z.object({ course_id: int(1, 2147483647, 'Lënda'), titulli: text(150, 'Titulli'), permbajtja: text(5000, 'Përmbajtja') }),
  courseRequest: z.object({ course_id: int(1, 2147483647, 'Lënda') }),
  assessment: z.object({
    enrollment_id: int(1, 2147483647, 'Studenti'),
    lloji: z.enum(['Kuiz', 'Detyrë', 'Projekt', 'Provim'], 'Zgjidh llojin e vlerësimit'),
    // Fusha bosh nuk duhet të lexohet si 0 pikë
    pike: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.coerce.number({ error: 'Pikët kërkohen' }).min(0, 'Pikët: minimumi 0').max(100, 'Pikët: maksimumi 100')),
    komenti: optText(255),
    data: z.iso.date('Data nuk është valide').refine((v) => v <= new Date(Date.now() + 86400000).toISOString().slice(0, 10), 'Data nuk mund të jetë në të ardhmen'),
  }),
  grade: z.object({ nota: int(5, 10, 'Nota') }),
};

// Vlerat e pastruara e zëvendësojnë req.body; fushat e panjohura hiqen
const body = (name) => (req, res, next) => {
  const result = schemas[name].safeParse(req.body ?? {});
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    throw new HttpError(400, details[0].message, details);
  }
  req.body = result.data;
  next();
};

const id = (req, res, next) => {
  if (!/^[1-9]\d{0,9}$/.test(req.params.id)) throw new HttpError(400, 'ID e pavlefshme.');
  next();
};

module.exports = { body, id, schemas };
