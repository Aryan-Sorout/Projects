"""Rebuild the seven public reports from local source files."""

import io, json, sqlite3, sys, zipfile
from collections import Counter, defaultdict
from pathlib import Path
import pandas as pd
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import average_precision_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

root = Path(sys.argv[1] if len(sys.argv) > 1 else "raw")


def save(key, obj):
    Path(f"data/{key}.json").write_text(
        json.dumps(obj, allow_nan=False, ensure_ascii=False)
    )
    print(key, len(obj), flush=True)


def retail():
    with zipfile.ZipFile(root / "retail.zip") as archive:
        df = pd.read_excel(io.BytesIO(archive.read("Online Retail.xlsx")))
    db = sqlite3.connect(":memory:")
    df.to_sql("lines", db, index=False)
    summary = pd.read_sql(Path("retail.sql").read_text(), db)
    assert (
        abs(
            (summary.gross - summary.credits).sum()
            - df.query("UnitPrice>0").eval("Quantity*UnitPrice").sum()
        )
        < 5
    )
    save("retail", summary.values.tolist())


def dashboards():
    df = pd.read_excel(root / "blink.xlsx")
    groups = (
        df.groupby(["Outlet Location Type", "Item Type", "Outlet Type"])
        .Sales.agg(["sum", "size"])
        .reset_index()
    )
    save("blink", groups.round(2).values.tolist())
    prices = pd.read_csv(root / "stocks.csv", index_col="Date").sort_index()
    save("risk", prices.reset_index().values.tolist())
    jobs = pd.read_csv(root / "jobs.csv", encoding_errors="replace").drop_duplicates(
        "jobid"
    )
    print(jobs.postdate.head(), jobs.joblocation_address.value_counts().head())
    skills = [
        "Python",
        "Excel",
        "SQL",
        "Power BI",
        "Tableau",
        "Java",
        "JavaScript",
        "AWS",
        "Spark",
        "Linux",
        "Machine Learning",
        "Oracle",
        "SAP",
        "C++",
        "Hadoop",
    ]
    import re

    records = []
    for city in [
        "Bengaluru",
        "Mumbai",
        "Pune",
        "Hyderabad",
        "Chennai",
        "Delhi",
        "Gurgaon",
        "Kolkata",
        "Noida",
    ]:
        subset = jobs[
            jobs.joblocation_address.str.contains(
                "Bengaluru|Bangalore" if city == "Bengaluru" else city,
                case=False,
                na=False,
            )
        ]
        corpus = subset.jobtitle.fillna("") + " " + subset.jobdescription.fillna("")
        records.append(
            [
                city,
                len(subset),
                {
                    s: int(
                        corpus.str.contains(
                            r"(?<!\w)" + re.escape(s) + r"(?!\w)", case=False
                        ).sum()
                    )
                    for s in skills
                },
            ]
        )
    save("jobs", records)
    stats = defaultdict(Counter)
    with zipfile.ZipFile(root / "ipl.zip") as archive:
        for name in archive.namelist():
            if not name.endswith(".json"):
                continue
            match = json.loads(archive.read(name))
            year = match["info"]["dates"][0][:4]
            if not "2018" <= year <= "2025":
                continue
            for innings in match["innings"]:
                if innings.get("super_over"):
                    continue
                for over in innings["overs"]:
                    phase = (
                        "Powerplay"
                        if over["over"] < 6
                        else "Middle" if over["over"] < 15 else "Death"
                    )
                    for ball in over["deliveries"]:
                        if "wides" in ball.get("extras", {}):
                            continue
                        line = stats[year, phase, ball["batter"]]
                        runs = ball["runs"]["batter"]
                        line.update(balls=1, runs=runs, boundaries=int(runs in (4, 6)))
    save(
        "ipl", [[*k, v["balls"], v["runs"], v["boundaries"]] for k, v in stats.items()]
    )


def model(key):
    if key == "fraud":
        df = pd.read_csv(root / "fraud.csv").sort_values("Time")
        assert len(df) == 284807
        y = df.pop("Class")
        first = df.pop("Time") < 86400
        train, test = df[first], df[~first]
        a, b = y[first], y[~first]
    else:
        df = pd.read_csv(root / "tel.csv")
        y = (df.pop("Churn") == "Yes").astype(int)
        df = df[
            [
                "tenure",
                "Contract",
                "InternetService",
                "MonthlyCharges",
                "TechSupport",
                "OnlineSecurity",
                "PaymentMethod",
            ]
        ]
        train, test, a, b = train_test_split(
            df, y, stratify=y, random_state=19, test_size=0.25
        )
        train = pd.get_dummies(train, dtype=float)
        test = pd.get_dummies(test, dtype=float).reindex(
            columns=train.columns, fill_value=0
        )
    reports = []
    for name, est in [
        (
            "Logistic regression",
            make_pipeline(StandardScaler(), LogisticRegression(max_iter=500)),
        ),
        (
            "Gradient boosting",
            HistGradientBoostingClassifier(
                class_weight="balanced" if key == "fraud" else None,
                max_iter=80,
                max_leaf_nodes=12,
                random_state=7,
                early_stopping=False,
            ),
        ),
    ]:
        est.fit(train, a)
        score = est.predict_proba(test)[:, 1]
        hits = np.asarray(b)[np.argsort(-score, kind="stable")].cumsum()
        curve = [
            [int(n), int(hits[n - 1])]
            for n in np.unique(
                np.maximum(
                    1,
                    (
                        len(b)
                        * np.array(
                            [
                                0.001,
                                0.002,
                                0.005,
                                0.01,
                                0.02,
                                0.05,
                                0.1,
                                0.15,
                                0.2,
                                0.3,
                                0.5,
                                1,
                            ]
                        )
                    ).astype(int),
                )
            )
        ]
        reports.append(
            dict(
                name=name,
                ap=round(float(average_precision_score(b, score)), 5),
                curve=curve,
            )
        )
    save(key, dict(n=len(b), positive=int(b.sum()), models=reports))
    print(key, reports, flush=True)


if __name__ == "__main__":
    for task in sys.argv[2:] or ["retail", "dashboards", "churn", "fraud"]:
        if task == "retail":
            retail()
        elif task == "dashboards":
            dashboards()
        else:
            model(task)
