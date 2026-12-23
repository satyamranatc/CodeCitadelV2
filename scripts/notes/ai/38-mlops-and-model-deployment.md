# From Notebook to Real Life
> Save a model, give it a door on the web, pack it in a box, and keep an eye on it. What MLOps is, explained with a food truck.
part: Out in the world
---
## The best dish nobody can order
You cook a wonderful biryani at home. Your family loves it. But nobody else can order it. For that you need a kitchen that others can reach, the same taste every day, and somebody who notices when the rice has gone bad.

A model in a notebook is the biryani at home. **MLOps** is everything that turns it into a food truck.

@art graph
{"nodes":["Data","Train","Test","Save with a version","Put online","Watch"],"links":[[0,1,""],[1,2,""],[2,3,""],[3,4,""],[4,5,""],[5,0,"it got worse"]]}
It's a circle, not a line. A model is never finished.
@end

## 1. Save everything, not just the model
Save the **whole pipeline**, with filling, scaling and encoding. Write down the versions too, since a file from one version of scikit-learn may not open in another.

```run
import io, json, joblib, sklearn
from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
d = load_iris()
model = make_pipeline(StandardScaler(), LogisticRegression()).fit(d.data, d.target)
box = io.BytesIO()                      # normally a file: joblib.dump(model, "flowers-v1.joblib")
joblib.dump(model, box); box.seek(0)
again = joblib.load(box)
print("same answers:", (again.predict(d.data) == model.predict(d.data)).all())
print(json.dumps({"name": "flowers", "version": 1, "rows": len(d.data), "features": len(d.feature_names)}))
```

::: mistake
Opening a `.joblib` or `.pkl` file from a stranger. Such a file can run any program on your computer while it's being opened. Only open your own, or use a safe format such as ONNX or safetensors.
:::

## 2. Give it a door
Other programs can't open your notebook. But they can ask a web address. **FastAPI** makes that with a few lines.

```python
from fastapi import FastAPI
from pydantic import BaseModel, Field
import joblib

app = FastAPI()
model = joblib.load("flowers-v1.joblib")          # once, at the start, not for each question

class Flower(BaseModel):
    sepal_length: float = Field(gt=0, lt=30)      # strange values are turned away at the door
    sepal_width: float = Field(gt=0, lt=30)
    petal_length: float = Field(gt=0, lt=30)
    petal_width: float = Field(gt=0, lt=30)

@app.post("/predict")
def predict(f: Flower):
    row = [[f.sepal_length, f.sepal_width, f.petal_length, f.petal_width]]
    return {"kind": int(model.predict(row)[0]), "sure": float(model.predict_proba(row).max()), "version": 1}
```

Start it with `fastapi dev main.py`, and open `/docs`. There you can try it in the browser.

@art talk
{"who":["App","Your API","Model"],"says":[[0,1,"4 numbers"],[1,1,"are they sensible?"],[1,2,"predict"],[2,1,"kind 1, 97%"],[1,0,"answer as JSON"]]}
The app needn't know that Python is behind the door.
@end

### Now, or overnight?
| | When | Example |
|---|---|---|
| **Online** | one question, an answer at once | is this payment fraud? |
| **Batch** | all at once, every night | tomorrow's orders for 500 shops |

Batch is far simpler. If nobody is waiting for the answer, choose batch.

## 3. Pack it in a box
"But it works on my computer!" **Docker** packs your program with the right Python and all libraries into one image that runs the same everywhere.

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY main.py flowers-v1.joblib ./
CMD ["fastapi", "run", "main.py", "--port", "8000"]
```

## 4. Open carefully
Don't hand the new model to everyone at once.

- **Shadow**: it answers too, but nobody sees it. You only compare.
- **Canary**: 5% of the people get it. If all is well, then more.
- **A/B test**: half gets the old one, half the new, and you measure what matters: sales, not accuracy.

And always keep the old version ready, so you can go back within a minute.

## 5. Models grow old
Milk turns sour even if nobody touches it. A model too, since the world changes. You trained on prices of 2024, and now everything costs more.

- **Data drift**: the questions look different. Suddenly many students, where there were only office workers.
- **Concept drift**: the rule itself has changed. What used to be spam is now normal.

You can measure the first one without knowing any right answers: compare the features of today with those from training.

```run
import numpy as np
from scipy.stats import ks_2samp
rng = np.random.default_rng(0)
training = rng.normal(35, 8, 2000)                         # ages when we trained
weeks = {"week 1": rng.normal(35, 8, 500), "week 5": rng.normal(34.6, 8, 500), "week 9": rng.normal(27, 6, 500)}
for name, ages in weeks.items():
    gap = ks_2samp(training, ages).statistic
    print(f"{name}: mean age {ages.mean():.0f}, gap {gap:.2f}", "<- look at this!" if gap > 0.15 else "ok")
```

The gap is the largest distance between the two distributions. 0 is the same, 1 is totally different.

Watch four things: is the service **alive** and quick? Do the **inputs** look as before? Do the **answers** look as before, or does it suddenly say yes to everyone? And when the truth arrives later: is it still **right**?

## 6. Keep a lab book
After thirty experiments, who knows which settings made the good one? **MLflow** or Weights & Biases write down settings, scores and the model for each run. For data there's **DVC**, which is something like Git for large files.

```python
import mlflow
with mlflow.start_run():
    mlflow.log_params({"model": "forest", "depth": 5})
    mlflow.log_metric("auc", 0.91)
    mlflow.sklearn.log_model(model, name="model")
```

You should be able to answer this at any time: which data, which code and which settings made the model that is online right now?

## Small start
You don't need all of this on day one. A saved pipeline, a FastAPI, a log of questions and answers, and a look at it once a week. That's more than many companies have.

::: remember
Save the whole pipeline. Give it a door. Pack it. Open slowly. And keep watching, because the world moves and the model doesn't.
:::

### A "stupid" question: it was right for months, and now it isn't. What broke?
Nothing in the code. The *world* changed: new prices, new habits, a festival. A model is a photo of yesterday. That's why you watch it, and take a new one.

## Check yourself
::: ask Why do you save the pipeline and not only the model?
New data has to be filled, scaled and encoded in exactly the same way. Otherwise the model gets numbers that mean something else.
:::
::: ask Nothing in the code was changed, and the model gets worse every month. Why?
Drift. People, prices or habits have changed since the training. Train again with fresh data.
:::
::: ask A shop needs a forecast for tomorrow, every evening. Online or batch?
Batch. One run each night is enough, and there's no service that has to be awake all day.
:::
::: try Save the model of your own project, write the FastAPI around it, and open `/docs`. Then send a negative number. What should happen?
FastAPI answers with an error 422 and says which value was wrong. The model never sees it.
:::
