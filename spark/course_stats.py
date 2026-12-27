"""Përpunim në grupe me Apache Spark.

Lexon të njëjtin CSV si ETL-ja, zbaton të njëjtat rregulla pastrimi, llogarit treguesit për çdo
kurs dhe semestër dhe i krahason me tabelën course_stats që e ka ndërtuar ETL-ja në Node.
Përdorimi: python spark/course_stats.py [skedari.csv]
"""
import csv
import os
import sys
from pathlib import Path

from pyspark.sql import SparkSession, Window, functions as F

ROOT = Path(__file__).resolve().parent.parent
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "backend/data/enrollments_raw.csv"
OUTPUT = ROOT / "spark/output/course_stats.csv"
PROGRAMS = ["shkenca kompjuterike", "sh. kompjuterike", "cs", "inxhinieri softuerike",
            "inxh. softuerike", "administrim biznesi", "biznes"]


def clean(name):
    return F.trim(F.regexp_replace(F.coalesce(F.col(name), F.lit("")), r"\s+", " "))


def number(name, low, high):
    value = F.when(clean(name).rlike(r"^\d+$"), clean(name).cast("int"))
    return F.when(value.between(low, high), value)


def compute(spark):
    raw = spark.read.csv(str(SOURCE), header=True).withColumn("line", F.monotonically_increasing_id())
    d = clean("enrolled_at")
    iso = F.when(d.rlike(r"^\d{2}[./]\d{2}[./]\d{4}$"),
                 F.concat_ws("-", F.substring(d, 7, 4), F.substring(d, 4, 2), F.substring(d, 1, 2))).otherwise(d)
    season = F.lower(clean("season"))
    df = raw.select(
        "line",
        F.upper(clean("student_no")).alias("student_no"),
        F.lower(clean("program")).alias("program"),
        number("study_year", 1, 6).alias("study_year"),
        F.upper(clean("course_code")).alias("course_code"),
        clean("course_name").alias("course_name"),
        number("credits", 1, 30).alias("credits"),
        number("capacity", 1, 1000).alias("capacity"),
        clean("academic_year").alias("academic_year"),
        F.when(season.contains("dim"), "Dimëror").when(season.contains("ver"), "Veror").alias("season"),
        F.when(iso.rlike(r"^\d{4}-\d{2}-\d{2}$"), F.try_to_timestamp(iso, F.lit("yyyy-MM-dd"))).alias("enrolled_at"),
        (clean("grade") != "").alias("has_grade"),
        number("grade", 5, 10).alias("grade"),
    )
    valid = df.where(
        F.col("student_no").rlike(r"^ST\d{4,18}$") & F.col("program").isin(PROGRAMS)
        & F.col("study_year").isNotNull() & (F.col("course_code") != "") & (F.col("course_name") != "")
        & F.col("credits").isNotNull() & F.col("capacity").isNotNull()
        & F.col("academic_year").rlike(r"^\d{4}-\d{4}$") & F.col("season").isNotNull()
        & F.col("enrolled_at").isNotNull() & (~F.col("has_grade") | F.col("grade").isNotNull()))
    # Dublikatët: mbahet rreshti i parë, njësoj si në ETL
    first = Window.partitionBy("student_no", "course_code", "academic_year", "season").orderBy("line")
    facts = valid.withColumn("n", F.row_number().over(first)).where("n = 1").cache()
    print(f"Spark: {raw.count()} të lexuara, {valid.count()} të vlefshme, {facts.count()} pas heqjes së dublikatëve")
    return (facts.groupBy("course_code", "academic_year", "season")
            .agg(F.count("*").alias("enrolled"),
                 F.round(F.avg("grade"), 2).alias("avg_grade"),
                 F.round(F.avg((F.col("grade") >= 6).cast("int")), 4).alias("pass_rate"))
            .orderBy("academic_year", "season", "course_code").collect())


def compare(rows):
    if not os.environ.get("DB_HOST"):
        print("DB_HOST nuk është vendosur: krahasimi me bazën u kapërcye.")
        return
    import pymysql
    db = pymysql.connect(host=os.environ["DB_HOST"], port=int(os.environ.get("DB_PORT", 3306)),
                         user=os.environ["DB_USER"], password=os.environ.get("DB_PASSWORD", ""),
                         database=os.environ.get("DB_NAME", "studentix"), charset="utf8mb4")
    with db, db.cursor() as cur:
        cur.execute("SELECT course_code, academic_year, season, enrolled, avg_grade FROM course_stats")
        stats = {r[:3]: (r[3], r[4]) for r in cur.fetchall()}
    wrong = []
    for r in rows:
        found = stats.get((r.course_code, r.academic_year, r.season))
        same_avg = found and (found[1] is None if r.avg_grade is None
                              else found[1] is not None and abs(float(found[1]) - r.avg_grade) < 0.011)
        if not found or found[0] != r.enrolled or not same_avg:
            wrong.append((r, found))
    print(f"Krahasimi me ETL-në: {len(rows) - len(wrong)}/{len(rows)} grupe të njëjta")
    for r, found in wrong[:5]:
        print("  ndryshim:", r, found)
    if wrong:
        sys.exit(1)


def main():
    spark = SparkSession.builder.appName("studentix-course-stats").master(os.environ.get("SPARK_MASTER", "local[*]")).config("spark.sql.shuffle.partitions", "4").config("spark.ui.showConsoleProgress", "false").getOrCreate()
    spark.sparkContext.setLogLevel("ERROR")
    try:
        rows = compute(spark)
    finally:
        spark.stop()
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(rows[0].__fields__)
        writer.writerows(rows)
    print(f"Rezultati: {OUTPUT}")
    compare(rows)


if __name__ == "__main__":
    main()
