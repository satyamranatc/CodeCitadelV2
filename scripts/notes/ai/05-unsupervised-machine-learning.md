# Unsupervised Machine Learning
> Finding hidden structure in unlabeled data with K-Means, Hierarchical Clustering, DBSCAN, and anomaly detection algorithms.
---
## K-Means Clustering & Elbow Method
**K-Means** groups unlabeled points into `K` clusters by minimizing the distance between each point and its cluster center (**centroid**). It repeats two simple steps until assignments stop changing:

@art flow
{"items":[["1. Initialize K centroids","Pick K starting centers (using k-means++ for stability)"],["2. Assign points","Each point joins its nearest centroid"],["3. Recompute centroids","Move each centroid to the mean of its assigned points"],["4. Repeat until stable","Stop when assignments no longer change"]]}
The iterative K-Means clustering loop.
@end

How do you pick `K` when you don't know how many groups exist?
- **Elbow Method** — Plot **inertia** (sum of squared distances to centroids) against `K = 1, 2, 3, ...` and look for the bend ("elbow") where adding another cluster stops giving big drops.
- **Silhouette Score** — Ranges from `-1` to `+1` and measures how well each point fits its own cluster compared to the nearest neighboring cluster. Higher is better.

Let's run a complete K-Means clustering implementation from scratch in Python:

```run
import math

points = [(1, 2), (1.5, 1.8), (2, 2.2), (8, 8), (8.5, 7.5), (9, 8.2)]
centroids = [(1, 2), (8, 8)]  # K = 2 initial centers

for step in range(4):
    clusters = [[], []]
    for p in points:
        d0 = math.hypot(p[0] - centroids[0][0], p[1] - centroids[0][1])
        d1 = math.hypot(p[0] - centroids[1][0], p[1] - centroids[1][1])
        clusters[0 if d0 < d1 else 1].append(p)
    centroids = [
        (round(sum(p[0] for p in c) / len(c), 2), round(sum(p[1] for p in c) / len(c), 2))
        for c in clusters
    ]

print("Final centroids:", centroids)
print("Cluster 0:", clusters[0])
print("Cluster 1:", clusters[1])
```

## Hierarchical Clustering & Dendrograms
**Agglomerative Hierarchical Clustering** does not ask you to choose `K` in advance. Every point starts as its own cluster; at each step, the two closest clusters merge until everything forms one tree called a **dendrogram**.

Cutting the dendrogram horizontally at any height gives you `K` clusters. Common **linkage** criteria for measuring cluster-to-cluster distance:
- **Ward linkage** — Minimizes variance within merged clusters (best default for compact spherical clusters).
- **Complete linkage** — Distance between the farthest points of two clusters.
- **Single linkage** — Distance between the closest points (can form long chains).

## DBSCAN Density-Based Clustering
K-Means struggles with non-spherical shapes (like concentric rings or crescents) and forces every outlier into a cluster. **DBSCAN** defines clusters as **dense regions** separated by sparse space, using two parameters:
- `eps` — Neighborhood radius around a point.
- `min_samples` — Minimum neighbors within `eps` to qualify as a **core point**.

Points that are not reachable from any core point are labeled `-1` (**noise / outliers**) instead of being forced into a cluster.

| Algorithm | Needs `K` upfront? | Handles arbitrary shapes? | Identifies outliers? | Scales to 1M+ rows? |
|---|---|---|---|---|
| K-Means | Yes | No (spherical) | No | Yes (fast) |
| Hierarchical | No | Moderate | No | No (`O(n^2)` memory) |
| DBSCAN | No | Yes | Yes (label `-1`) | Moderate |

```python
from sklearn.cluster import DBSCAN

labels = DBSCAN(eps=0.5, min_samples=5).fit_predict(X_scaled)
n_clusters = len(set(labels) - {-1})
n_noise = list(labels).count(-1)
```

## Anomaly Detection Algorithms
**Anomaly detection** finds rare, unusual events — credit card fraud, server latency spikes, or faulty factory sensors — where labeled examples of anomalies are scarce or nonexistent.

- **Isolation Forest** — Builds random decision trees. Anomalies are few and different, so they get isolated in very **short path lengths** near the root of the tree. Fast and strong on tabular data.
- **Local Outlier Factor (LOF)** — Compares a point's local density to its neighbors' density. Catches local anomalies that global thresholds miss.
- **One-Class SVM** — Learns a tight boundary around normal data.

Let's run a simple Z-score anomaly detector on daily API response times:

```run
import math

latencies_ms = [110, 118, 105, 122, 115, 109, 490, 117, 112]
mean = sum(latencies_ms) / len(latencies_ms)
std = math.sqrt(sum((x - mean) ** 2 for x in latencies_ms) / len(latencies_ms))

for i, ms in enumerate(latencies_ms):
    z = (ms - mean) / std
    if abs(z) > 2.0:
        print(f"Anomaly at index {i}: {ms} ms (z-score = {z:.2f})")
```

::: mistake
Running K-Means or DBSCAN on unscaled features. Because both rely on Euclidean distance, a feature measured in thousands will completely override a feature measured in decimals.
:::

::: ask When should you pick DBSCAN over K-Means?
Pick **DBSCAN** when you don't know the number of clusters in advance, your clusters have irregular shapes (like geographic routes), or your dataset contains noisy outliers that shouldn't distort cluster centers.
:::

::: try Write a function that computes the centroid (mean `(x, y)`) of a list of 2D points and test it on `[(2, 4), (4, 6), (6, 8)]`.
```run
def centroid(pts):
    return (sum(x for x, _ in pts) / len(pts), sum(y for _, y in pts) / len(pts))

print(centroid([(2, 4), (4, 6), (6, 8)]))
```
:::
