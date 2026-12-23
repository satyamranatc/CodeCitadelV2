# More Ways to Find Groups
> Family trees for your data, and groups of any shape. Hierarchical clustering and DBSCAN, and how to choose between them and K-means.
---
## When stalls are not enough
K-means needs to know how many groups there are, and it only likes round ones. Two other methods think in quite different ways. One builds a family tree. The other follows the crowd.

## A family tree
Start with everybody alone. Find the two that are closest and join them. Then the next closest two, where a pair now counts as one. Go on until all are in one big family. This is **hierarchical clustering**.

The drawing of it is called a **dendrogram**. The height of a bridge says how different the two sides were.

@art joins
{"leaves":["cat","tiger","dog","wolf","crow","eagle"],"merges":[[2,3,14],[0,1,22],[4,5,30],[7,6,54],[9,8,88]],"cut":42}
Cut the tree with a straight line, and count how many branches it meets. Cut higher for fewer groups, lower for more.
@end

The beauty is that you don't choose the number of groups beforehand. You look at the tree, and cut where the bridges become long.

```run
import numpy as np
from scipy.cluster.hierarchy import fcluster, linkage
names = ["samosa", "kachori", "jalebi", "rasgulla", "chai", "coffee"]
#            salty sweet drink
taste = np.array([[9, 1, 0], [8, 1, 0], [0, 9, 0], [0, 10, 1], [0, 4, 9], [0, 3, 10]])
tree = linkage(taste, method="ward")
all_names = list(names)
for a, b, height, _ in tree:
    all_names.append(f"({all_names[int(a)]} + {all_names[int(b)]})")
    print(f"{height:>5.1f}  {all_names[-1]}")
print(dict(zip(names, fcluster(tree, 3, "maxclust").tolist())))
```

`ward` is the rule for joining: choose the pair that makes the new group as tight as possible. It's the usual choice.

It's lovely for small data, up to a few thousand rows. Beyond that the tree takes too long and nobody can read it.

## Follow the crowd
Look at a city from above at night. You see where the crowds are: long markets, round squares, winding lanes. Between them it's dark, with a few people alone.

**DBSCAN** sees groups like that. It needs two knobs:

- `eps`: how far does an arm reach?
- `min_samples`: how many people within reach make a crowd?

Who has enough neighbours belongs to a crowd. Who can be reached from a crowd joins it. Who is reached by nobody is **noise**, and belongs to no group at all.

@art plot
{"panels":[{"title":"K-means","points":[[6,46,0],[10,62,0],[18,76,0],[28,84,0],[38,82,0],[47,73,1],[53,60,1],[56,45,1],[40,50,0],[43,35,1],[51,23,1],[61,16,1],[72,17,1],[81,25,1],[88,38,1],[92,54,1],[86,88,1]],"say":"Wants round groups, and cuts both moons in half"},{"title":"DBSCAN","points":[[6,46,0],[10,62,0],[18,76,0],[28,84,0],[38,82,0],[47,73,0],[53,60,0],[56,45,0],[40,50,1],[43,35,1],[51,23,1],[61,16,1],[72,17,1],[81,25,1],[88,38,1],[92,54,1],[86,88,3]],"say":"Follows each moon to its end. The grey dot in the corner is noise"}]}
Two moons that hold each other. The classic test.
@end

```run
from sklearn.cluster import DBSCAN, KMeans
from sklearn.datasets import make_moons
from sklearn.metrics import adjusted_rand_score
X, truth = make_moons(300, noise=0.06, random_state=0)
for name, m in [("K-means", KMeans(2, n_init=10, random_state=0)), ("DBSCAN", DBSCAN(eps=0.2, min_samples=5))]:
    found = m.fit_predict(X)
    print(f"{name:<8} groups {sorted(set(found.tolist()))}  agreement with the truth {adjusted_rand_score(truth, found):.2f}")
```

1.00 is perfect agreement. In DBSCAN the number −1 marks noise, so it's also a simple way to find strange rows.

::: mistake
DBSCAN puts everything into one group, or calls everything noise. Then `eps` is wrong. Scale first, then look at how far each point is from its 5th neighbour, sort these distances, and take the value where they suddenly shoot up.
:::

Its own weak spot: if one crowd is dense and another thin, no single `eps` fits both. Its younger sister **HDBSCAN** handles that, and scikit-learn has it too.

## Which one?
| | K-means | Hierarchical | DBSCAN |
|---|---|---|---|
| You must know K | yes | no, cut later | no |
| Shape of the groups | round | depends on the rule | any |
| Odd ones out | forced into a group | forced into a group | marked as noise |
| Many rows | very fast | slow | fine |
| Best for | customers, a first try | small data, a story to tell | maps, places, odd shapes |

::: remember
Round and many: K-means. Few, and you want to see the family: a tree. Strange shapes and loners: DBSCAN.
:::

### A "stupid" question: what do I do with those who belong nowhere?
Be pleased! DBSCAN tells you honestly: "I don't know where this one belongs." K-means would have pushed them in somewhere. The odd ones are often the most interesting.

## Check yourself
::: ask In a dendrogram two animals are joined very low down. What does that say?
They're very similar. The height is the difference at the moment of joining.
:::
::: ask You have the GPS places of 50,000 taxi pickups and look for popular spots. Which method?
DBSCAN. The spots have any shape, you don't know how many, and lonely pickups should be ignored.
:::
::: ask What does the label −1 mean in DBSCAN?
Noise. The point has too few neighbours and no crowd can reach it.
:::
::: try In the moons program, set `eps` to 0.05 and then to 1. Describe both results.
With 0.05 hardly anybody reaches a neighbour, so there are many tiny groups and a lot of noise. With 1 everyone reaches everyone, and there's a single group.
:::
