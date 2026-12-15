# MLOps & Model Deployment
> Shipping AI models safely to real users: exporting artifacts (ONNX, Pickle, TorchScript), serving predictions with FastAPI, containerizing with Docker, and monitoring model drift.
---
## Exporting Models (Pickle, ONNX, TorchScript)
A model sitting inside a Jupyter notebook helps nobody. To serve it in production, you serialize the trained artifact — ideally along with its **exact preprocessing pipeline** (`StandardScaler`, encoders) so training and serving never diverge.

| Format | Best for | Key advantage | Watch out for |
|---|---|---|---|
| **`joblib` / `pickle`** | scikit-learn & XGBoost pipelines | One-line save/load in Python | Tied to exact Python/library versions; never unpickle untrusted files |
| **ONNX** | Cross-platform high-speed inference | Runs in C++, Java, Node.js, or Python via `onnxruntime` — often 2x–5x faster | Some exotic custom PyTorch ops need extra export care |
| **TorchScript / `safetensors`** | PyTorch & Hugging Face models | Safe tensor storage without arbitrary code execution | PyTorch ecosystem only |

```python
import joblib
# Save the ENTIRE pipeline (preprocessing + model), never just the bare model
joblib.dump(pipe, "artifacts/churn_pipeline_v1.joblib")
```

## Serving Models via FastAPI
**FastAPI** is the industry standard for wrapping Python ML models into fast, typed HTTP APIs with automatic OpenAPI docs and Pydantic input validation:

```python
from fastapi import FastAPI
from pydantic import BaseModel, Field
import joblib

app = FastAPI(title="Churn Predictor")
model = joblib.load("artifacts/churn_pipeline_v1.joblib")  # load ONCE at startup

class StudentInput(BaseModel):
    attendance_pct: float = Field(ge=0, le=100)
    assignments_done: int = Field(ge=0)
    avg_score: float = Field(ge=0, le=100)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/predict")
def predict(item: StudentInput):
    prob = float(model.predict_proba([[item.attendance_pct, item.assignments_done, item.avg_score]])[0][1])
    return {"pass_probability": round(prob, 4), "prediction": prob >= 0.5}
```

::: remember
Always load your model **once at server startup** (never inside the `/predict` route handler), and always expose a `/health` endpoint for load balancers and Kubernetes probes.
:::

## Containerizing ML Services with Docker
*"It worked on my laptop"* breaks constantly in ML because of conflicting `numpy`, `torch`, or CUDA versions. **Docker** packages your exact Python runtime, pinned `requirements.txt`, code, and model artifact into a reproducible image:

```dockerfile
FROM python:3.12-slim
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py ./
COPY artifacts ./artifacts

EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
```

## MLOps Pipelines & Model Drift Monitoring
Software code doesn't rot on its own, but **ML models silently degrade over time** because the real world changes!

@art flow
{"items":[["1. Data & Code Versioning","Track datasets + experiments (Git, DVC, MLflow)"],["2. Automated Training","Reproducible pipeline runs tests & quality gates"],["3. Staged Rollout","Shadow mode or canary (5% traffic) before 100%"],["4. Live Monitoring","Track latency, prediction distribution & data drift"]]}
The continuous MLOps lifecycle that keeps models healthy in production.
@end

Two types of drift to monitor continuously:
- **Data Drift (Covariate Shift)** — The distribution of incoming inputs shifts (e.g., average order size jumps during festive sales, or a new app version changes a sensor scale).
- **Concept Drift** — The underlying relationship between `X` and `y` changes (e.g., fraudsters invent a new scam pattern, so old fraud features stop working).

Let's run a simple **mean-shift data drift detector** comparing live production inputs against the training baseline:

```run
import math

train_mean, train_std = 72.0, 8.5
live_batch = [58, 61, 55, 63, 59, 54, 60, 57]

live_mean = sum(live_batch) / len(live_batch)
z_shift = abs(live_mean - train_mean) / (train_std / math.sqrt(len(live_batch)))

print(f"Train mean: {train_mean:.1f} | Live mean: {live_mean:.1f} | Shift z={z_shift:.2f}")
print("Status:", "ALERT: significant data drift!" if z_shift > 3.0 else "Normal")
```

::: mistake
Saving only the trained model weights and rewriting preprocessing logic manually in the API server. Tiny differences (like scaling by sample std vs population std) cause **training-serving skew** and silent accuracy drops.
:::

::: ask What is the difference between Shadow Deployment and Canary Deployment?
In **Shadow Deployment**, the new model receives a copy of live traffic in the background so you can compare its latency and outputs against the current model with zero user impact. In **Canary Deployment**, a small slice of real users (e.g. 5%) actually see the new model's predictions before rolling out to 100%.
:::

::: try Write a simple latency monitor that computes the average and p95 (95th percentile) response time of `[42, 48, 51, 45, 60, 55, 49, 190, 44, 47]` in milliseconds.
```run
latencies = sorted([42, 48, 51, 45, 60, 55, 49, 190, 44, 47])
avg = sum(latencies) / len(latencies)
p95 = latencies[int(0.95 * (len(latencies) - 1))]
print(f"Average: {avg:.1f} ms | p95: {p95} ms")
```
:::
