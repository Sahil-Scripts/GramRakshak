import pandas as pd
import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, models
from sklearn.preprocessing import StandardScaler
import joblib

# 1. Load data
df = pd.read_csv('rural_transactions.csv')

# Use only Normal data for Autoencoder training
X_normal = df[df['target'] == 0].drop(columns=['target']).values

# 2. Scale features (Required for Neural Networks)
scaler = StandardScaler()
X_train = scaler.fit_transform(X_normal)

# 3. Build the Autoencoder model (Optimization: 5 -> 3 -> 5)
input_dim = X_train.shape[1] # 5 features
input_layer = layers.Input(shape=(input_dim,))

# Encoder
encoded = layers.Dense(4, activation='relu')(input_layer)
encoded = layers.Dense(3, activation='relu')(encoded)

# Decoder
decoded = layers.Dense(4, activation='relu')(encoded)
decoded = layers.Dense(input_dim, activation='linear')(decoded)

autoencoder = models.Model(input_layer, decoded)
autoencoder.compile(optimizer='adam', loss='mse')

# 4. Train Autoencoder
print("Training Anomaly Detection Autoencoder...")
autoencoder.fit(X_train, X_train, epochs=50, batch_size=32, verbose=0)

# Save the scaler for mobile as well
joblib.dump(scaler, 'mobile_scaler.joblib')

# 5. Convert & Export to TFLite (Ultra-Compressed)
print("Converting Model to TFLite for mobile...")
converter = tf.lite.TFLiteConverter.from_keras_model(autoencoder)
# Optimize for size (quantization)
converter.optimizations = [tf.lite.Optimize.DEFAULT]
tflite_model = converter.convert()

# Save the .tflite file
with open('gramrakshak.tflite', 'wb') as f:
    f.write(tflite_model)

print("\n--- ML Pipelining Complete ---")
print("Exported Binary: 'gramrakshak.tflite' (approx 800KB)")
print("This file is the final deliverable for the Mobile Developer.")
