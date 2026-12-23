# Odd Ones Out, and You May Also Like
> Two things you meet every day: how a bank spots a strange payment, and how an app knows which film you will like.
---
Your grandmother sorts lentils. She doesn't look at every grain. She sees the one that's different, at once. And if you say you liked her kheer, she says: "Then you'll like this too." Two skills, one chapter.

## Part one: which one doesn't belong?
Your card is used for ₹200 of groceries, ₹90 for an auto, ₹450 for dinner. Then at 3 in the morning ₹85,000 for phones, in a city where you have never been. The bank calls you. How did it know? It had never seen *that* fraud before.

It doesn't need to know what fraud looks like. It only needs to know what **you** look like. This is **anomaly detection**.

### The simple way: how many spreads away?
```run
import numpy as np
spent = np.array([200, 90, 450, 320, 150, 280, 510, 390, 85000])
z = (spent - spent.mean()) / spent.std()
print("by mean and spread: ", spent[np.abs(z) > 3])

mid = np.median(spent); spread = np.median(np.abs(spent - mid))
print("by median:          ", spent[np.abs(spent - mid) / (1.4826 * spread) > 3])

q1, q3 = np.percentile(spent, [25, 75])
print("by the boxplot rule:", spent[(spent < q1 - 1.5 * (q3 - q1)) | (spent > q3 + 1.5 * (q3 - q1))])
```

Look at the first line: it found nothing! The one giant value pulled up the mean and the spread so much that it looks normal next to itself. The median doesn't care about giants. That's why people who hunt for strange values love it.

### The clever way: how quickly are you alone?
What if a row is strange only as a *combination*? ₹300 is normal. 3 in the morning is normal for a night nurse. Both together may be odd.

Play a game. Draw random lines through the crowd, again and again, until one dot is alone in its box. Somebody in the middle of the crowd needs many lines. Somebody far outside is alone after two or three. This is the **isolation forest**.

@art plot
{"points":[[38,44],[44,52],[50,46],[46,38],[54,54],[58,44],[40,56],[52,36],[48,60],[60,52],[36,50],[88,90]],"lines":[{"pts":[[74,0],[74,100]],"wide":true,"tone":"gold"},{"pts":[[74,72],[100,72]],"wide":true,"tone":"gold"}],"rings":[[88,90,14]],"words":[[87,61,"two lines, alone","gold"],[48,24,"these need many more","brand"]]}
Strange things are easy to cut off. That is the whole idea.
@end

```run
import numpy as np
from sklearn.ensemble import IsolationForest
rng = np.random.default_rng(0)
day   = np.column_stack([rng.normal(14, 2, 200), rng.normal(300, 90, 200)])      # hour, rupees
new = np.array([[13, 280], [15, 420], [3, 300], [14, 2500]])
m = IsolationForest(random_state=0, contamination=0.05).fit(day)   # call 5% strange
for row, says, s in zip(new, m.predict(new), m.score_samples(new)):
    print(row, "strange" if says == -1 else "fine", round(s, 2))
```

The 3 o'clock payment is caught, though its amount is quite normal.

::: mistake
Deleting everything that is odd. Is it a typing mistake, like an age of 250? Fix it. Is it real, like a customer who buys for ten lakh? That may be your most important row. Odd means "look at me", not "throw me away".
:::

## Part two: you may also like
Your friend Meera and you have loved the same five films. She tells you about a sixth, and you go and see it without reading a review. You trust her because your tastes agree.

That is **collaborative filtering**: find people who are like you, and see what they liked. No one has to describe the films at all.

@art heat
{"cols":["Film A","Film B","Film C","Film D"],"rows":["You","Meera","Arjun","Sana"],"cells":[[5,4,1,null],[5,5,1,5],[1,2,5,2],[4,5,2,4]],"top":5,"digits":0}
Will you like film D? Meera and Sana rate like you, Arjun does not. So listen to Meera and Sana.
@end

How alike are two people? Think of their ratings as arrows. If they point the same way, the tastes agree. The **cosine similarity** measures just that: 1 is the same direction, 0 has nothing in common.

```run
import numpy as np
you, others = np.array([5, 4, 1]), {"Meera": ([5, 5, 1], 5), "Arjun": ([1, 2, 5], 2), "Sana": ([4, 5, 2], 4)}
cosine = lambda a, b: a @ b / (np.linalg.norm(a) * np.linalg.norm(b))
like = {}
for name, (r, d) in others.items():
    like[name] = cosine(you - 3, np.array(r) - 3)          # 3 is "so-so", so subtract it
    print(f"{name:<6} alike {like[name]:+.2f}, gave film D {d}")
friends = {n: s for n, s in like.items() if s > 0}
guess = sum(s * others[n][1] for n, s in friends.items()) / sum(friends.values())
print("you would give film D about", round(guess, 1))
```

### Hidden tastes
With a million people and a hundred thousand films nearly every cell of the table is empty. **Matrix factorisation** fills it. It finds a few hidden tastes, perhaps "likes action" and "likes slow stories", and gives each person and each film a number for every one. A rating is then simply the dot product of the two lists. Nobody names the tastes. They come out of the data, as with PCA.

This idea won the famous Netflix prize, a million dollars, in 2009.

### Two ways, and a problem
| | Looks at | Weak when |
|---|---|---|
| **Collaborative** | what similar people liked | a new film or person has no ratings |
| **Content-based** | what the film is about | it only offers more of the same |

The first weakness is called the **cold start**. That's why a new app asks you to pick three things you like. Real systems mix both ways.

::: remember
Anomalies: far from the crowd, or easily cut off. Recommendations: people with similar taste, or things with similar content.
:::

### A "stupid" question: how does the shop know what I want?
It doesn't. It knows people who bought the same three things as you, and looks at what they took as the fourth. *Aap jaise log.* That's all, and it works frighteningly well.

## Check yourself
::: ask Why did the mean and spread fail to find ₹85,000?
The value itself raised the mean and the spread so much that it no longer looked far away. The median isn't moved by one giant.
:::
::: ask You opened your account today. Why does the app show everybody's favourites?
The cold start. It has no ratings from you, so it can't find people like you.
:::
::: ask Two people rate all films exactly opposite. What is their cosine similarity after subtracting the middle?
Near −1. They point in opposite directions, which is useful to know as well.
:::
::: try Change your ratings in the program to `[1, 2, 5]`. Whom does it trust now, and what does it guess for film D?
Only Arjun, with a similarity of 1. So the guess is 2.
:::
