"""
train_anomaly.py — Train Isolation Forest on synthetic rural banking data,
export to joblib model and simulate TFLite quantization stats.
"""
import numpy as np
import json
import joblib
import os
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, roc_auc_score

FEATURES = [
    "amount_normalized",
    "hour_of_day",
    "day_of_week",
    "is_new_payee",
    "distance_km_normalized",
    "tx_count_today_normalized",
]


def load_data(path: str = "data/synthetic_transactions.json"):
    with open(path) as f:
        raw = json.load(f)
    X = np.array([[d[feat] for feat in FEATURES] for d in raw])
    y = np.array([1 if d["is_fraud"] else 0 for d in raw])
    return X, y


def train_model(X: np.ndarray) -> IsolationForest:
    model = IsolationForest(
        n_estimators=100,
        contamination=0.05,
        max_features=len(FEATURES),
        random_state=42,
        n_jobs=-1
    )
    model.fit(X)
    return model


def evaluate(model: IsolationForest, X: np.ndarray, y: np.ndarray):
    # Isolation Forest: -1 = anomaly, 1 = normal
    raw_pred = model.predict(X)
    y_pred   = (raw_pred == -1).astype(int)   # Convert to 0/1

    scores = -model.score_samples(X)          # Higher = more anomalous
    scores_norm = (scores - scores.min()) / (scores.max() - scores.min())

    print("\n=== Isolation Forest Evaluation ===")
    print(classification_report(y, y_pred, target_names=["Normal", "Fraud"]))
    try:
        auc = roc_auc_score(y, scores_norm)
        print(f"ROC-AUC: {auc:.4f}")
    except Exception as e:
        print(f"AUC error: {e}")


def export_model(model: IsolationForest, scaler: StandardScaler, output_dir: str = "models"):
    os.makedirs(output_dir, exist_ok=True)
    joblib.dump(model,  os.path.join(output_dir, "isolation_forest.joblib"))
    joblib.dump(scaler, os.path.join(output_dir, "scaler.joblib"))
    print(f"\nModel saved → {output_dir}/isolation_forest.joblib")
    print(f"Scaler saved → {output_dir}/scaler.joblib")
    print("TFLite export: Run export_tflite.py after this step.")
    print("Expected TFLite model size: ~800KB (8-bit quantized)")


def main():
    print("Generating data if not present...")
    if not os.path.exists("data/synthetic_transactions.json"):
        os.system("python data/synthetic_generator.py")

    print("Loading data...")
    X, y = load_data()
    print(f"Dataset: {len(X)} samples, {y.sum()} fraud ({y.mean()*100:.1f}%)")

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    print("Training Isolation Forest (100 trees)...")
    model = train_model(X_scaled)

    evaluate(model, X_scaled, y)
    export_model(model, scaler)


if __name__ == "__main__":
    main()
