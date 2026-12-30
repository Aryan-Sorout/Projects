# Aryan Sorout | AI & Data Analytics

[Interactive dashboards](#fieldwork) · [Standalone projects](#standalone-projects) · [Code and tests](#engineering) · [College coursework](https://github.com/Aryan-Sorout/DS/tree/main/College)

## Selected work

| Project | Decision | Result |
| --- | --- | --- |
| [Fraud detection](METHODS.md#fraud-and-churn) | How many payments should analysts review? | The top 280 flags captured 173 of 211 fraud cases. This exploratory result uses the same time window for model refinement and evaluation. |
| [Customer retention SQL](https://github.com/Aryan-Sorout/retention-sql) | When did repeat buying fall? | First-month retention dropped from 45.6% to 34.1% between two simulated cohorts. [Inspect the query](https://github.com/Aryan-Sorout/retention-sql/blob/main/cohorts.sql). |
| [Air traffic forecasting](https://github.com/Aryan-Sorout/traffic-forecast) | When is a seasonal baseline enough? | Ridge regression cut average error by about 30% across five annual forecasts, but lost to the baseline in 1958. |

## Fieldwork

Ten interactive projects in applied AI and analytics. Start with the fraud queue and change the review budget from 280 to 700. The extra 420 reviews uncover only 11 more fraud cases in the historical sample.

**[Download the seven-dashboard demo](https://raw.githubusercontent.com/Aryan-Sorout/Projects/main/Fieldwork.html)** · [Data and model notes](METHODS.md) · [Source files](sources.txt)

Save the HTML file and open it in a browser. The three document and interview tools require the local server.

![Fraud operations dashboard comparing two models at a fixed review capacity](preview.png)

### Project guide

| View | What to try | Implementation |
|---|---|---|
| Card fraud | Compare recall with 140 or 280 reviews | Chronological evaluation, class weighting |
| Churn | Compare logistic regression and boosting for 176 contacts | Stratified validation, ranking lift |
| Résumé match | Compare a résumé with a job description | Skill boundaries and TF-IDF evidence |
| PDF research | Ask about a document and check the cited pages | Passage retrieval and optional local generation |
| Interview practice | Rehearse a response and request a follow-up | Speech playback, cue checks and optional local feedback |
| E-commerce | Compare credits with gross revenue by country | [SQLite aggregation](retail.sql) |
| Blinkit sales | Explore outlet and category mix | Grouped workbook measures |
| India jobs | Compare skill mentions across nine cities | Deduplication and text analysis |
| IPL batting | Compare death-over leaders at different sample sizes | Ball-by-ball aggregation |
| Market risk | Change the portfolio weights and observation window | Drawdown, historical VaR and expected shortfall |

## Run all ten locally

Use Python 3.12 from the cloned repository. No source downloads are required for the dashboards.

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app:app --port 8172
```

Open [the app](http://127.0.0.1:8172) or [API documentation](http://127.0.0.1:8172/docs). On Windows use `.venv\Scripts\activate` for activation. Alternatively build with `docker build -t fieldwork .` and run `docker run --rm -p 127.0.0.1:8172:8000 fieldwork`.

For optional generation, start Ollama on the same host and set `OLLAMA_MODEL` to an installed local model tag before starting Uvicorn outside Docker. Without it the PDF tool returns excerpts and interview coaching uses rules. Check generated answers against the evidence.

**Privacy** · Run locally with trusted documents only. The app does not persist uploaded files. Optional generation sends excerpts or answers to the local Ollama endpoint. This demo has no authentication, rate limiting or hardened PDF sandbox.

## Engineering

[Python data pipeline](build.py) → [aggregate JSON](data) → [browser views](static/app.js). The [FastAPI service](app.py) handles text and PDF requests. See [method notes](METHODS.md) for reproduction and limitations.

Run `python -m unittest discover -s tests`. For layout checks, install Playwright with `python -m pip install playwright` and run `python tests/browser.py` with the server running on port 8172 and Chromium at /usr/bin/chromium.

## Standalone projects

| Project | Question | Tools |
| --- | --- | --- |
| [Digit recognition](https://github.com/Aryan-Sorout/digit-review) | Which predictions need human review? | Python, scikit-learn |
| [Air traffic forecasting](https://github.com/Aryan-Sorout/traffic-forecast) | When does a trend model beat a seasonal baseline? | Ridge regression, backtesting |
| [Wine segmentation](https://github.com/Aryan-Sorout/wine-segments) | How stable are chemical clusters across samples? | K-means, bootstrap |
| [Customer retention](https://github.com/Aryan-Sorout/retention-sql) | When did repeat purchases decline in simulated orders? | SQLite, Python |
| [Checkout experiment](https://github.com/Aryan-Sorout/checkout-test) | Do refunds change the launch decision in a simulated trial? | SciPy, A/B testing |
| [Speech recognition](https://github.com/Aryan-Sorout/Speech-Recognition) | How can a browser transcribe speech? | JavaScript, HTML, CSS |

[Reproduce the five Python and SQL case studies together](https://github.com/Aryan-Sorout/DS/tree/main/Projects/AI-Analytics)

## Selected results

- **Machine learning** · The digit classifier accepted 432 of 450 test images automatically. Two accepted predictions were wrong.
- **Forecasting** · Average monthly error fell by 30% across five annual forecasts. The seasonal baseline still won in 1958.
- **Product analytics** · In a simulated checkout trial, a rise in refunds made a conversion gain of 0.80 percentage points less compelling.

![Annual forecast errors for the seasonal baseline and ridge model](forecast.png)
