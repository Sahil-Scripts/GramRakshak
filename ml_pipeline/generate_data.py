import pandas as pd
import numpy as np
import random
from datetime import datetime, timedelta

def generate_synthetic_rural_data(n_rows=10000):
    data = []
    
    # 95% Normal Rural Transactions
    # 5% Fraudulent/Anomaly Transactions
    
    for i in range(n_rows):
        is_fraud = random.random() < 0.05
        
        if not is_fraud:
            # Normal: Low amounts, Daytime, Known Payees
            amount = random.uniform(10, 5000)
            hour = random.randint(6, 21) # 6 AM to 9 PM
            is_new_payee = 0 if random.random() < 0.9 else 1
            dist = random.uniform(0, 10) # 0-10 km from home
            tx_count = random.randint(1, 5) # 1-5 txs per day
        else:
            # Anomaly: High amounts, Late night, New Payees
            amount = random.uniform(10000, 100000)
            hour = random.choice([22, 23, 0, 1, 2, 3, 4, 5]) # Nighttime
            is_new_payee = 1 if random.random() < 0.8 else 0
            dist = random.uniform(50, 500) # Far from home
            tx_count = random.randint(10, 50) # High frequency burst
            
        data.append([amount, hour, is_new_payee, dist, tx_count, is_fraud])

    df = pd.DataFrame(data, columns=['amount', 'hour', 'is_new_payee', 'distance', 'daily_tx_count', 'target'])
    df.to_csv('rural_transactions.csv', index=False)
    print(f"Generated {n_rows} synthetic rural transactions in 'rural_transactions.csv'")

if __name__ == "__main__":
    generate_synthetic_rural_data()
