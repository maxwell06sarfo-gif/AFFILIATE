# Ask Tony training notes

Tony fits a local nearest-example classifier when the module loads. It compares weighted word and character trigrams with cosine similarity. Ambiguous questions fall through to the existing Hub assistant. Authored guidance uses available dashboard records and recent product references. No chat history is uploaded for training.

## Rebuilding

1. Download the [AffiliateMatic archive](https://www.kaggle.com/datasets/affiliatematic/amazon-affiliate-marketing-performance-dataset) (CC0) as affiliate.zip. Its 200 click and 150 conversion records contribute channel and customer categories plus tracking and order terminology.
2. Download [E-Commerce Marketing and Sales Revenue Prediction](https://www.kaggle.com/datasets/amineipad/e-commerce-marketing-and-sales-revenue-prediction) by amineipad (MIT, found through Google Dataset Search) as campaigns.zip. Only generic channel names and metric labels are extracted from train.csv.
3. From frontend run `python scripts/tony-vocabulary.py affiliate.zip campaigns.zip` and review the generated vocabulary. No raw records ship with the application.
4. On Node 24 run `node scripts/tony-check.mjs`, `node scripts/tony-eval.mjs` and `npm run build`.

The second suite initially matched 10 of 16 routes, including six correct abstentions. Targeted rules addressed the six misses. Both suites now serve as regression checks.

The vocabulary supplies examples for channel, audience, measurement, reach and funnel questions. Other examples and all answers are written for Smart Cedi. External data never determines commission values, payment eligibility or expected sales. This is a retrieval classifier, with no generative model or automated account actions.

The initial check routed 17 of 18 hand-written questions correctly. The missed caption phrasing informed another example, so treat subsequent runs as regression checks. This small set includes simple rephrasings and cannot estimate accuracy on real conversations.
