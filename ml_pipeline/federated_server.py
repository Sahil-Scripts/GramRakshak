import flwr as fl
import numpy as np
from typing import List, Tuple, Union, Optional, Dict
from flwr.common import Metrics

def weighted_average(metrics: List[Tuple[int, Metrics]]) -> Metrics:
    # Multiply accuracy of each client by number of examples used
    accuracies = [num_examples * m["accuracy"] for num_examples, m in metrics]
    examples = [num_examples for num_examples, _ in metrics]

    # Aggregate and return custom metric (weighted average)
    return {"accuracy": sum(accuracies) / sum(examples)}

# 1. Strategy Definition (How to combine the weights)
# FedAvg is the industry standard for privacy-preserving aggregation
strategy = fl.server.strategy.FedAvg(
    fraction_fit=1.0,           # Train on all available clients
    min_fit_clients=2,          # Wait for at least 2 phones to connect
    min_available_clients=2,    # Wait for at least 2 phones to be online
    evaluate_metrics_aggregation_fn=weighted_average,
)

# 2. Starting the FL Server
# Running on port 8080 (the default Flower port)
if __name__ == "__main__":
    print("GramRakshak Federated Learning Server starting...")
    print("Waiting for mobile clients to share model weights (FedAvg)...")
    
    fl.server.start_server(
        server_address="0.0.0.0:8080",
        config=fl.server.ServerConfig(num_rounds=10),
        strategy=strategy,
    )
