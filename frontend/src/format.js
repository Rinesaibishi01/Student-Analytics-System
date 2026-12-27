const pad = (n) => String(n).padStart(2, "0");
export const date = (v) => { const d = new Date(v); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
export const dateTime = (v) => { const d = new Date(v); return `${date(v)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const decimal = (v, digits = 2) => (v === null || v === undefined ? "–" : v.toFixed(digits).replace(".", ","));
export const percent = (v) => (v === null || v === undefined ? "–" : `${decimal(v * 100, 1)}%`);
export const PROGRAMS = ["Shkenca Kompjuterike", "Inxhinieri Softuerike", "Administrim Biznesi"];
export const DAYS = ["E Hënë", "E Martë", "E Mërkurë", "E Enjte", "E Premte"];
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const gradeTone = (nota) => (nota >= 9 ? "green" : nota >= 7 ? "cyan" : nota === 6 ? "amber" : "red");
export const initialValues = (fields, row = {}) => Object.fromEntries(fields.map((f) => [f.name, row[f.name] ?? f.initial ?? ""]));

export const EMAIL_NOTE = "Email-i krijohet vetë nga emri: emri.mbiemri@studentix.net. Kur emri përsëritet, shtohet një numër.";
