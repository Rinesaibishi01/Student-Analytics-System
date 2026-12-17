require("dotenv").config();
const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

const cleanText = (value, maxLength) =>
  typeof value === "string" && value.trim().length > 0 && value.trim().length <= maxLength;
const validEmail = (value) =>
  typeof value === "string" && value.length <= 255 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
const getId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};
const duplicate = (error) => error.code === "ER_DUP_ENTRY";
const missingReference = (error) => error.code === "ER_NO_REFERENCED_ROW_2";
const referencedRow = (error) => error.code === "ER_ROW_IS_REFERENCED_2";

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "API po punon" });
});

app.get("/api/db-check", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT DATABASE() AS databaseName");
    res.json({ status: "ok", database: rows[0].databaseName });
  } catch (error) {
    console.error("Gabim në kontrollin e databazës:", error.message);
    res.status(500).json({ message: "Lidhja me databazën dështoi" });
  }
});

app.get("/api/students", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT student_id, first_name, last_name, email, created_at FROM students ORDER BY last_name, first_name"
    );
    res.json(rows);
  } catch (error) {
    console.error("Gabim gjatë leximit të studentëve:", error.message);
    res.status(500).json({ message: "Nuk u mor lista e studentëve" });
  }
});

app.post("/api/students", async (req, res) => {
  const { first_name, last_name, email } = req.body || {};
  if (!cleanText(first_name, 100) || !cleanText(last_name, 100) || !validEmail(email)) {
    return res.status(400).json({ message: "Plotëso emrin (deri 100), mbiemrin (deri 100) dhe një email të vlefshëm" });
  }
  try {
    const [result] = await db.execute(
      "INSERT INTO students (first_name, last_name, email) VALUES (?, ?, ?)",
      [first_name.trim(), last_name.trim(), email.trim()]
    );
    res.status(201).json({ message: "Studenti u regjistrua", student_id: result.insertId });
  } catch (error) {
    if (duplicate(error)) return res.status(409).json({ message: "Ky email është regjistruar tashmë" });
    console.error("Gabim gjatë regjistrimit të studentit:", error.message);
    res.status(500).json({ message: "Studenti nuk u regjistrua" });
  }
});

app.put("/api/students/:id", async (req, res) => {
  const id = getId(req.params.id);
  const { first_name, last_name, email } = req.body || {};
  if (!id || !cleanText(first_name, 100) || !cleanText(last_name, 100) || !validEmail(email)) {
    return res.status(400).json({ message: "Të dhënat e studentit nuk janë të vlefshme" });
  }
  try {
    const [result] = await db.execute(
      "UPDATE students SET first_name = ?, last_name = ?, email = ? WHERE student_id = ?",
      [first_name.trim(), last_name.trim(), email.trim(), id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Studenti nuk u gjet" });
    res.json({ message: "Të dhënat e studentit u përditësuan" });
  } catch (error) {
    if (duplicate(error)) return res.status(409).json({ message: "Ky email është regjistruar tashmë" });
    console.error("Gabim gjatë përditësimit të studentit:", error.message);
    res.status(500).json({ message: "Studenti nuk u përditësua" });
  }
});

app.delete("/api/students/:id", async (req, res) => {
  const id = getId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID e studentit nuk është e vlefshme" });
  try {
    const [result] = await db.execute("DELETE FROM students WHERE student_id = ?", [id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Studenti nuk u gjet" });
    res.json({ message: "Studenti u fshi" });
  } catch (error) {
    if (referencedRow(error)) return res.status(409).json({ message: "Studenti ka nota të lidhura; fshini notat fillimisht" });
    console.error("Gabim gjatë fshirjes së studentit:", error.message);
    res.status(500).json({ message: "Studenti nuk u fshi" });
  }
});

app.get("/api/courses", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT course_id, course_name, course_code FROM courses ORDER BY course_name");
    res.json(rows);
  } catch (error) {
    console.error("Gabim gjatë leximit të lëndëve:", error.message);
    res.status(500).json({ message: "Nuk u mor lista e lëndëve" });
  }
});

app.post("/api/courses", async (req, res) => {
  const { course_name, course_code } = req.body || {};
  if (!cleanText(course_name, 150) || !cleanText(course_code, 30)) {
    return res.status(400).json({ message: "Emri (deri 150) dhe kodi i lëndës (deri 30) janë të detyrueshëm" });
  }
  try {
    const [result] = await db.execute(
      "INSERT INTO courses (course_name, course_code) VALUES (?, ?)",
      [course_name.trim(), course_code.trim()]
    );
    res.status(201).json({ message: "Lënda u regjistrua", course_id: result.insertId });
  } catch (error) {
    if (duplicate(error)) return res.status(409).json({ message: "Ky kod i lëndës ekziston tashmë" });
    console.error("Gabim gjatë regjistrimit të lëndës:", error.message);
    res.status(500).json({ message: "Lënda nuk u regjistrua" });
  }
});

app.put("/api/courses/:id", async (req, res) => {
  const id = getId(req.params.id);
  const { course_name, course_code } = req.body || {};
  if (!id || !cleanText(course_name, 150) || !cleanText(course_code, 30)) {
    return res.status(400).json({ message: "Të dhënat e lëndës nuk janë të vlefshme" });
  }
  try {
    const [result] = await db.execute(
      "UPDATE courses SET course_name = ?, course_code = ? WHERE course_id = ?",
      [course_name.trim(), course_code.trim(), id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Lënda nuk u gjet" });
    res.json({ message: "Lënda u përditësua" });
  } catch (error) {
    if (duplicate(error)) return res.status(409).json({ message: "Ky kod i lëndës ekziston tashmë" });
    console.error("Gabim gjatë përditësimit të lëndës:", error.message);
    res.status(500).json({ message: "Lënda nuk u përditësua" });
  }
});

app.delete("/api/courses/:id", async (req, res) => {
  const id = getId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID e lëndës nuk është e vlefshme" });
  try {
    const [result] = await db.execute("DELETE FROM courses WHERE course_id = ?", [id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Lënda nuk u gjet" });
    res.json({ message: "Lënda u fshi" });
  } catch (error) {
    if (referencedRow(error)) return res.status(409).json({ message: "Lënda ka nota të lidhura; fshini notat fillimisht" });
    console.error("Gabim gjatë fshirjes së lëndës:", error.message);
    res.status(500).json({ message: "Lënda nuk u fshi" });
  }
});

app.get("/api/grades", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT g.grade_id, g.grade, g.recorded_at, s.student_id, s.first_name, s.last_name, s.email, c.course_id, c.course_name, c.course_code FROM grades g JOIN students s ON s.student_id = g.student_id JOIN courses c ON c.course_id = g.course_id ORDER BY g.recorded_at DESC"
    );
    res.json(rows);
  } catch (error) {
    console.error("Gabim gjatë leximit të notave:", error.message);
    res.status(500).json({ message: "Nuk u mor lista e notave" });
  }
});

app.post("/api/grades", async (req, res) => {
  const studentId = getId(req.body?.student_id);
  const courseId = getId(req.body?.course_id);
  const grade = Number(req.body?.grade);
  if (!studentId || !courseId || req.body?.grade === "" || !Number.isFinite(grade) || grade < 5 || grade > 10) {
    return res.status(400).json({ message: "Zgjidh studentin dhe lëndën; nota duhet të jetë nga 5 deri 10" });
  }
  try {
    const [result] = await db.execute(
      "INSERT INTO grades (student_id, course_id, grade) VALUES (?, ?, ?)",
      [studentId, courseId, grade]
    );
    res.status(201).json({ message: "Nota u regjistrua", grade_id: result.insertId });
  } catch (error) {
    if (missingReference(error)) return res.status(400).json({ message: "Studenti ose lënda e zgjedhur nuk ekziston" });
    console.error("Gabim gjatë regjistrimit të notës:", error.message);
    res.status(500).json({ message: "Nota nuk u regjistrua" });
  }
});

app.put("/api/grades/:id", async (req, res) => {
  const id = getId(req.params.id);
  const studentId = getId(req.body?.student_id);
  const courseId = getId(req.body?.course_id);
  const grade = Number(req.body?.grade);
  if (!id || !studentId || !courseId || req.body?.grade === "" || !Number.isFinite(grade) || grade < 5 || grade > 10) {
    return res.status(400).json({ message: "Të dhënat e notës nuk janë të vlefshme" });
  }
  try {
    const [result] = await db.execute(
      "UPDATE grades SET student_id = ?, course_id = ?, grade = ? WHERE grade_id = ?",
      [studentId, courseId, grade, id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Nota nuk u gjet" });
    res.json({ message: "Nota u përditësua" });
  } catch (error) {
    if (missingReference(error)) return res.status(400).json({ message: "Studenti ose lënda nuk ekziston" });
    console.error("Gabim gjatë përditësimit të notës:", error.message);
    res.status(500).json({ message: "Nota nuk u përditësua" });
  }
});

app.delete("/api/grades/:id", async (req, res) => {
  const id = getId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID e notës nuk është e vlefshme" });
  try {
    const [result] = await db.execute("DELETE FROM grades WHERE grade_id = ?", [id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Nota nuk u gjet" });
    res.json({ message: "Nota u fshi" });
  } catch (error) {
    console.error("Gabim gjatë fshirjes së notës:", error.message);
    res.status(500).json({ message: "Nota nuk u fshi" });
  }
});

app.post("/api/grades/import", async (req, res) => {
  const rows = req.body?.rows;
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > 500) return res.status(400).json({ message: "Dërgo nga 1 deri në 500 rreshta në CSV" });
  const errors = [];
  const normalized = [];
  rows.forEach((row, index) => {
    const email = typeof row?.student_email === "string" ? row.student_email.trim().toLowerCase() : "";
    const courseCode = typeof row?.course_code === "string" ? row.course_code.trim().toUpperCase() : "";
    const grade = Number(row?.grade);
    const issues = [];
    if (!validEmail(email)) issues.push("Email-i i studentit nuk është i vlefshëm");
    if (!cleanText(courseCode, 30)) issues.push("Kodi i lëndës mungon ose është shumë i gjatë");
    if (row?.grade === "" || !Number.isFinite(grade) || grade < 5 || grade > 10) issues.push("Nota duhet të jetë nga 5 deri në 10");
    if (issues.length) errors.push({ row: index + 2, issues }); else normalized.push({ row: index + 2, email, courseCode, grade });
  });
  try {
    const emails = [...new Set(normalized.map((row) => row.email))];
    const codes = [...new Set(normalized.map((row) => row.courseCode))];
    const studentQuery = "SELECT student_id, LOWER(email) AS email FROM students WHERE LOWER(email) IN (" + emails.map(() => "?").join(",") + ")";
    const courseQuery = "SELECT course_id, UPPER(course_code) AS course_code FROM courses WHERE UPPER(course_code) IN (" + codes.map(() => "?").join(",") + ")";
    const students = emails.length ? await db.query(studentQuery, emails) : [[]];
    const courses = codes.length ? await db.query(courseQuery, codes) : [[]];
    const studentsByEmail = new Map(students[0].map((row) => [row.email, row.student_id]));
    const coursesByCode = new Map(courses[0].map((row) => [row.course_code, row.course_id]));
    const validRows = [];
    for (const row of normalized) {
      const issues = [];
      if (!studentsByEmail.has(row.email)) issues.push("Studenti nuk u gjet në sistem");
      if (!coursesByCode.has(row.courseCode)) issues.push("Lënda nuk u gjet në sistem");
      if (issues.length) errors.push({ row: row.row, issues }); else validRows.push({ ...row, studentId: studentsByEmail.get(row.email), courseId: coursesByCode.get(row.courseCode) });
    }
    if (!validRows.length) return res.status(422).json({ message: "Nuk kishte rreshta të vlefshëm për import", imported: 0, rejected: rows.length, errors });
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      for (const row of validRows) await connection.execute("INSERT INTO grades (student_id, course_id, grade) VALUES (?, ?, ?)", [row.studentId, row.courseId, row.grade]);
      await connection.commit();
    } catch (error) { await connection.rollback(); throw error; } finally { connection.release(); }
    res.status(201).json({ message: "Importi u krye", imported: validRows.length, rejected: errors.length, errors });
  } catch (error) {
    console.error("Gabim gjatë importit në grup:", error.message);
    res.status(500).json({ message: "Importi nuk u krye; asnjë nga rreshtat e vlefshëm nuk u ruajt" });
  }
});

app.get("/api/analytics/forecast", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT s.student_id, s.first_name, s.last_name, g.grade, g.recorded_at, g.grade_id FROM grades g JOIN students s ON s.student_id = g.student_id ORDER BY s.student_id, g.recorded_at, g.grade_id");
    const byStudent = new Map();
    for (const row of rows) {
      if (!byStudent.has(row.student_id)) byStudent.set(row.student_id, { student_id: row.student_id, name: row.first_name + " " + row.last_name, values: [] });
      byStudent.get(row.student_id).values.push(Number(row.grade));
    }
    const forecasts = [];
    for (const student of byStudent.values()) {
      const values = student.values;
      if (values.length < 3) continue;
      const meanX = (values.length + 1) / 2;
      const meanY = values.reduce((sum, value) => sum + value, 0) / values.length;
      let numerator = 0;
      let denominator = 0;
      values.forEach((value, index) => { numerator += (index + 1 - meanX) * (value - meanY); denominator += (index + 1 - meanX) ** 2; });
      const slope = denominator ? numerator / denominator : 0;
      const estimate = Math.min(10, Math.max(5, meanY + slope * (values.length + 1 - meanX)));
      forecasts.push({ student_id: student.student_id, student: student.name, observations: values.length, average: Number(meanY.toFixed(2)), estimatedNextGrade: Number(estimate.toFixed(2)), trend: slope > 0.15 ? "në rritje" : slope < -0.15 ? "në rënie" : "e qëndrueshme", needsAttention: estimate < 6 });
    }
    res.json({ model: "regresion linear mbi notat e regjistruara", minimumGrades: 3, forecasts });
  } catch (error) {
    console.error("Gabim gjatë parashikimit të trendeve:", error.message);
    res.status(500).json({ message: "Parashikimi nuk mund të llogaritet" });
  }
});

app.get("/api/analytics/summary", async (req, res) => {
  try {
    // Nje agregim mbi grades llogarit mesataren, kalueshmerine dhe intervalet.
    const [rows] = await db.query(
      "SELECT (SELECT COUNT(*) FROM students) AS totalStudents, (SELECT COUNT(*) FROM courses) AS totalCourses, COUNT(grade_id) AS totalGrades, COALESCE(ROUND(AVG(grade), 2), 0) AS averageGrade, COALESCE(SUM(CASE WHEN grade >= 6 THEN 1 ELSE 0 END), 0) AS passedGrades, COALESCE(SUM(CASE WHEN grade < 6 THEN 1 ELSE 0 END), 0) AS band5, COALESCE(SUM(CASE WHEN grade >= 6 AND grade < 7 THEN 1 ELSE 0 END), 0) AS band6, COALESCE(SUM(CASE WHEN grade >= 7 AND grade < 9 THEN 1 ELSE 0 END), 0) AS band7to8, COALESCE(SUM(CASE WHEN grade >= 9 THEN 1 ELSE 0 END), 0) AS band9to10 FROM grades"
    );
    const row = rows[0];
    const totalGrades = Number(row.totalGrades);
    const summary = {
      totalStudents: Number(row.totalStudents),
      totalCourses: Number(row.totalCourses),
      totalGrades,
      averageGrade: Number(row.averageGrade),
      passedGrades: Number(row.passedGrades),
      passRate: totalGrades === 0 ? 0 : Number(((Number(row.passedGrades) / totalGrades) * 100).toFixed(1)),
      gradeDistribution: [
        { label: "5 (jokaluese)", count: Number(row.band5) },
        { label: "6", count: Number(row.band6) },
        { label: "7-8", count: Number(row.band7to8) },
        { label: "9-10", count: Number(row.band9to10) },
      ],
    };
    res.json(summary);
  } catch (error) {
    console.error("Gabim gjatë llogaritjes së analitikës:", error.message);
    res.status(500).json({ message: "Analitika nuk mund të llogaritet" });
  }
});

app.use("/api", (req, res) => res.status(404).json({ message: "Rruga API nuk u gjet" }));
app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ message: "JSON i dërguar nuk është i vlefshëm" });
  }
  console.error("Gabim i papritur:", error.message);
  res.status(500).json({ message: "Ndodhi një gabim i papritur" });
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`API po punon në http://localhost:${port}`));


