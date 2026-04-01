import numpy as np
import json
import random
from datetime import datetime, timedelta

random.seed(42)
np.random.seed(42)

DISTRICTS = ["Tumkur", "Kolar", "Hassan", "Mysuru", "Shivamogga", "Raichur", "Ballari", "Bidar"]
PAYEES = [
    "merchant@okaxis", "shops@paytm", "grocery@upi", "vegetable@ybl",
    "mule_account@paytm", "fake_merchant@okicici", "scam@upi"
]
FRAUD_PAYEES = {"mule_account@paytm", "fake_merchant@okicici", "scam@upi"}


def generate_transaction(is_fraud: bool = False) -> dict:
    base_time = datetime.now() - timedelta(days=random.randint(0, 90))
    hour = random.randint(0, 23) if is_fraud else random.randint(7, 20)

    if is_fraud:
        amount    = random.choice([random.uniform(10000, 50000), random.uniform(1, 100) * 100])
        payee     = random.choice(list(FRAUD_PAYEES))
        is_new    = random.random() > 0.3
        dist_km   = random.uniform(50, 500)
        tx_count  = random.randint(5, 20)
    else:
        amount    = random.uniform(50, 5000)
        payee     = random.choice([p for p in PAYEES if p not in FRAUD_PAYEES])
        is_new    = random.random() > 0.8
        dist_km   = random.uniform(0, 30)
        tx_count  = random.randint(1, 5)

    return {
        "amount":                   round(amount, 2),
        "amount_normalized":        min(amount / 50000, 1.0),
        "hour_of_day":              hour / 24.0,
        "day_of_week":              base_time.weekday() / 7.0,
        "is_new_payee":             1.0 if is_new else 0.0,
        "distance_km_normalized":   min(dist_km / 100, 1.0),
        "tx_count_today_normalized": min(tx_count / 10, 1.0),
        "payee_upi":                payee,
        "district":                 random.choice(DISTRICTS),
        "is_fraud":                 is_fraud,
        "timestamp":                base_time.replace(hour=hour).isoformat(),
    }


def generate_dataset(n_normal: int = 9500, n_fraud: int = 500) -> list:
    data = []
    data += [generate_transaction(is_fraud=False) for _ in range(n_normal)]
    data += [generate_transaction(is_fraud=True)  for _ in range(n_fraud)]
    random.shuffle(data)
    return data


if __name__ == "__main__":
    dataset = generate_dataset()
    with open("data/synthetic_transactions.json", "w") as f:
        json.dump(dataset, f, indent=2)
    print(f"Generated {len(dataset)} transactions ({sum(1 for d in dataset if d['is_fraud'])} fraud)")

    # Quick stats
    fraud_tx   = [d for d in dataset if d["is_fraud"]]
    normal_tx  = [d for d in dataset if not d["is_fraud"]]
    print(f"Avg fraud amount: ₹{np.mean([d['amount'] for d in fraud_tx]):.2f}")
    print(f"Avg normal amount: ₹{np.mean([d['amount'] for d in normal_tx]):.2f}")
