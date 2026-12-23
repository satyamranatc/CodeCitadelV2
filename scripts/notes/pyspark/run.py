"""Runs every example of the PySpark notes in one Spark, because starting it takes seconds. Each has its own names and an empty folder. Reads the programs from stdin as JSON and writes what they printed."""
import contextlib, io, json, os, shutil, sys

jobs = json.load(sys.stdin)
start = jobs["start"]
from pyspark.sql import SparkSession
spark = SparkSession.builder.master("local[4]").appName("cafe").config("spark.ui.enabled", "false").config("spark.sql.session.timeZone", "Asia/Kolkata").getOrCreate()
spark.sparkContext.setLogLevel("OFF")
SparkSession.stop = lambda self: None  # an example may stop its Spark, the next one still needs it
kept = {k: spark.conf.get(k) for k in ("spark.sql.shuffle.partitions", "spark.sql.adaptive.enabled", "spark.sql.autoBroadcastJoinThreshold", "spark.sql.ansi.enabled")}
answers = []
for job in jobs["programs"]:
    for f in os.listdir("."):
        shutil.rmtree(f) if os.path.isdir(f) else os.remove(f)
    for name, text in job["files"].items():
        os.makedirs(os.path.dirname(name) or ".", exist_ok=True)
        open(name, "w").write(text)
    for k, v in kept.items():
        spark.conf.set(k, v)
    for t in spark.catalog.listTables():
        spark.catalog.dropTempView(t.name)
    spark.catalog.clearCache()
    out, error, names = io.StringIO(), "", {"__name__": "__main__"}
    with contextlib.redirect_stdout(out):
        try:
            exec(compile(start, "start.py", "exec"), names)
            sys.argv = ["main.py", *job["args"]]
            exec(compile(job["code"], "main.py", "exec"), names)
        except Exception as e:
            error = f"{type(e).__name__}: {str(e).strip().splitlines()[0]}"
    answers.append({"out": "\n".join(l.rstrip() for l in out.getvalue().strip("\n").splitlines()), "error": error})
json.dump(answers, open(jobs["answers"], "w"))
