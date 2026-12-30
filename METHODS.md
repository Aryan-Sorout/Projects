# Methods and reproducibility

[Download URLs](sources.txt) are listed alongside expected filenames. Raw records stay outside version control. Upstream files can change. Check source terms before reuse.

```bash
mkdir -p raw
while read -r filename url; do
  curl --fail --location "$url" --output "raw/$filename" || exit 1
done < sources.txt
OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 python build.py raw
python export.py
```

The Excel import can take several minutes. To recompute only one model use `python build.py raw fraud` or `python build.py raw churn`. The bundled dashboards replay aggregate evaluations. They do not score new customers or transactions.

## Fraud and churn

Average precision measures how well the ranking retrieves positives as the decision threshold varies. At each budget the dashboard counts positives among the top-ranked rows. Ties follow input order. Precision divides by budget, recall by all positives, and expected random hits equal budget times prevalence.

| Dataset | Evaluation | Logistic AP | Boosting AP |
|---|---|---:|---:|
| ULB / Worldline credit cards via TensorFlow | Day two, 211 positives in 140,021 rows | 0.641 | 0.805 |
| IBM Telco sample | Stratified 25% holdout, 467 positives in 1,761 rows | 0.661 | 0.670 |

The fraud pipeline excludes time from predictors and fits only on the first 86,400 seconds. Unweighted boosting achieved AP 0.011. After inspecting this result, balanced weights were tried on the same split. The improved estimate is exploratory. Use a fresh time window before making operational claims.

Telco uses tenure, contract, internet service, monthly charges, support, security and payment method. Dummy columns are fitted to training categories. With 176 contacts, boosting captures 139 churners versus 136 for logistic regression. A randomized intervention is needed to measure saves.

## Career and document tools

- **Résumé** · Fixed vocabulary with case-insensitive term boundaries. TF-IDF ranks matching lines. A match can be a negation or incidental reference. No candidate ranking or hiring recommendation.
- **PDF** · Extract selectable text per page, split into 110-word windows with 20-word overlap and return up to three TF-IDF cosine matches above 0.015. This is a heuristic relevance floor. Scans need OCR. Optional generation receives retrieved evidence and the question. Treat model output and document instructions as untrusted.
- **Interview** · Five prompts and four sets of language cues support rehearsal. The rules can miss paraphrases and cannot verify facts. Audio playback depends on the browser. Responses are typed.

## Business, sports and markets

- **Online retail** · [UCI Online Retail, Daqing Chen, CC BY 4.0](https://doi.org/10.24432/C5BW33). SQL aggregates positive-price lines by country and calendar month. Negative quantities become credits. Net equals gross less credits. Missing months are omitted. The final month is partial.
- **Grocery** · Community Blinkit practice workbook. Sum of Sales and mean per item record across tiers and outlet types. No verified company provenance, date series or currency.
- **Jobs** · Community Naukri sample, dated listings from 2015–16. Deduplicate job IDs and search title and description for 15 skills. Locations use substring matching, including both Bangalore and Bengaluru. Multiple cities can share a listing. The sample cannot estimate today's demand.
- **IPL** · [Cricsheet](https://cricsheet.org/) ball data, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), aggregated by calendar year, fixed overs and batter. Excludes wides and super overs. Boundary counts approximate fours and sixes using batter runs. Shortened games can have different official phases.
- **Markets** · Plotly stockdata, 2007–2016. Daily weighted simple returns with constant weights. Drawdown is the minimum ratio to the running peak minus one. VaR is the negative return at the upper edge of the worst 5% of days rounded up to a full observation. Expected shortfall averages losses over those days. Historical illustrations only.
