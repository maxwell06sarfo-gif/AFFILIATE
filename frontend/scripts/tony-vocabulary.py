"""Regenerate Tony's marketing vocabulary from AffiliateMatic and campaign archives."""
import csv
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile
from io import TextIOWrapper


def terms(rows, field):
    return sorted({row[field].lower().replace("_", " ") for row in rows
                   if re.fullmatch("[a-zA-Z_]{3,25}", row[field])})


with ZipFile(sys.argv[1]) as archive:
    with archive.open("amazon_affiliate_clicks.csv") as stream:
        clicks = list(csv.DictReader(TextIOWrapper(stream, encoding="utf-8-sig")))
    with archive.open("amazon_affiliate_conversions.csv") as stream:
        orders = list(csv.DictReader(TextIOWrapper(stream, encoding="utf-8-sig")))

with ZipFile(sys.argv[2]) as archive:
    with archive.open("train.csv") as stream:
        campaigns = csv.DictReader(TextIOWrapper(stream, encoding="utf-8-sig"))
        metrics = [name.replace("_", " ") for name in campaigns.fieldnames
                   if name in ("impressions", "market_reach", "click_through_rate", "campaign_duration_days")]
        channels = terms(campaigns, "channel")

features = {
    "reach": metrics,
    "channel": [name for name in terms(clicks, "utm_source") + terms(clicks, "utm_medium")
                if name in {"instagram","facebook","tiktok","pinterest","reddit","twitter","youtube","organic","social","video"}],
    "audience": [name for name in terms(orders, "customer_type") if name in ("new", "returning")],
    "measurement": [name.replace("_", " ") for name in clicks[0]
                    if name.startswith("utm_") or name in ("referrer_url", "source_page")],
    "funnel": [name.replace("_", " ") for name in orders[0]
               if name in ("conversion_time_hours", "order_value", "quantity_purchased")],
}
features["channel"] = sorted(set(features["channel"]).union(set(channels) & {"search", "email", "display", "affiliate", "social"}))
output = Path(__file__).resolve().parents[1] / "src/tony-vocabulary.ts"
output.write_text("export const vocabulary = " + json.dumps(features, indent=2) + " as const\n", encoding="utf-8")
print(len(clicks), len(orders), features)
