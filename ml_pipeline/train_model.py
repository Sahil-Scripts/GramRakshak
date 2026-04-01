import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
import joblib

# 1. Load the data
df = pd.read_csv('rural_transactions.csv')

# 2. Preprocess the features
# We select 'amount', 'hour', 'is_new_payee', 'distance', 'daily_tx_count'
X = df.drop(columns=['target'])

# Isolation Forest works better with scaled data
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# 3. Model Training
# contamination=0.05 means we expect 5% outliers (fraud)
model = IsolationForest(n_estimators=100, contamination=0.05, random_state=42)

model.fit(X_scaled) 

# 4. Exporting Local Model
# We save the model and the scaler (essential for new real-time data)
joblib.dump(model, 'isolation_forest_v1.joblib')
joblib.dump(scaler, 'scaler_v1.joblib')

# 5. Quick Test: What does a clean vs anomaly look like?
test_normal = np.array([[500, 14, 0, 2, 1]]) # Small tx, midday, known
test_fraud  = np.array([[85000, 2, 1, 400, 25]]) # Huge amount, midnight, unknown

# Predict (1 = normal, -1 = anomaly)
res_normal = model.predict(scaler.transform(test_normal))
res_fraud = model.predict(scaler.transform(test_fraud))

print(f"Test Normal: Predicted {res_normal} (1=Normal)")
print(f"Test Fraud: Predicted {res_fraud} (-1=Anomaly)")
print("\n--- ML Training Complete ---")
print("Saved artifacts: 'isolation_forest_v1.joblib' and 'scaler_v1.joblib'")
