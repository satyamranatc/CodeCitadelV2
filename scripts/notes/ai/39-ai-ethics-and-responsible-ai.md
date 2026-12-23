# Fair, Safe and Honest AI
> A model copies the past, including what was wrong with it. How unfairness gets in, how to measure it, how to explain an answer, and what you owe the people behind the rows.
---
## It learned it from us
A big company built a model to read job applications. It had learned from ten years of hiring, and most of those hired were men. So it taught itself that "women's" in a line like "captain of the women's chess club" was a minus. Nobody had told it to. The company gave the project up.

The computer wasn't evil. It did exactly what we asked: copy the past. And that was the mistake.

Behind each row in your table is a person. One who gets the loan, or doesn't. This chapter is about them.

## Where unfairness gets in
| Door | Example |
|---|---|
| The past was unfair | fewer women were hired, so the model hires fewer |
| Somebody is missing in the data | a face app that learned from light skin fails on dark skin |
| The label is the wrong question | "who cost the hospital a lot" isn't "who is very ill" |
| A stand-in | you drop the religion, but the pin code says nearly the same |

::: mistake
"We removed gender from the table, so it's fair." Other columns give it away: the first name, the school, the hobby, gaps in the work history. You need the column to **check** whether the model is fair, even if the model itself must not use it.
:::

## Measure it
Never look only at the average. Look at every group by itself.

```run
import numpy as np, pandas as pd
rng = np.random.default_rng(0)
n = 6000
df = pd.DataFrame({"area": rng.choice(["city", "village"], n, p=[0.8, 0.2])})
df["can_repay"] = rng.random(n) < 0.7                                         # the truth: the same in both
seen = np.where(df.area == "city", 0.95, 0.65)                                # the model knows little about villages
df["approved"] = np.where(df.can_repay, rng.random(n) < seen, rng.random(n) < 0.1)

print("right overall:", round((df.approved == df.can_repay).mean(), 2))
print(df.groupby("area").apply(lambda g: pd.Series({
    "approved": g.approved.mean(), "good people refused": 1 - g.approved[g.can_repay].mean()}), include_groups=False).round(2))
```

90% right. Sounds fine. But in the villages every third person who would have paid back gets a no. The average hid them.

### Fair in which way?
- **Equal shares**: each group gets the same share of yes.
- **Equal chances**: of those who *would* pay back, the same share gets a yes in each group.
- **Equal trust**: a "90% safe" means 90% in each group.

If the groups differ in truth, you can't have all of them at once. That has been proven. So somebody has to decide what fair means here. That's a question for people, not for a library. And the decision should be written down.

## Can you explain it?
"Computer says no" isn't an answer for a person who needs a loan.

Some models can be read: a line, a small tree. For others there are tools. **SHAP** shares out each prediction among the features, like a bill among friends: how much did each one add or take away?

```run
import numpy as np
from sklearn.linear_model import LinearRegression
rng = np.random.default_rng(0)
names = ["income", "late payments", "years in job"]
X = np.column_stack([rng.normal(40, 12, 500), rng.poisson(1, 500), rng.integers(0, 20, 500)])
score = 300 + 5 * X[:, 0] - 60 * X[:, 1] + 4 * X[:, 2] + rng.normal(0, 10, 500)
m = LinearRegression().fit(X, score)

person = np.array([35, 4, 3])
share = m.coef_ * (person - X.mean(axis=0))            # for a linear model, this is exactly SHAP
print(f"average score {score.mean():.0f}")
for n, s in sorted(zip(names, share), key=lambda t: t[1]):
    print(f"  {n:<14} {s:+.0f}")
print(f"this person   {score.mean() + share.sum():.0f}")
```

Now you can say: "Mostly because of four late payments." The person understands, and knows what to change. For other models the `shap` library does the same.

## Whose data is it?
- **Collect only what you need.** What you don't have can't be stolen.
- **Ask, and say what for.** In India the Digital Personal Data Protection Act of 2023 demands consent and a clear purpose. In Europe it's the GDPR.
- **Removing names isn't enough.** Pin code, birthday and gender together point to a single person surprisingly often.
- **Models remember.** A large one can repeat a phone number from its training word for word.

Europe's AI Act sorts systems by risk. A spam filter is nearly free. For loans, hiring and medicine there are strict duties. Giving people "social points" is forbidden. Laws change, so check what holds today where your users live.

## Keep a person in the loop
@art compare
{"left":{"title":"The machine may decide","sub":"Small harm, easy to undo","points":["Which film to suggest","Sorting mail","Which photo looks best"]},"right":{"title":"A person decides","sub":"Large harm, or hard to undo","points":["Illness and treatment","Loans, jobs, school places","Police and courts"]}}
Ask: what happens to somebody if it's wrong? And can they object?
@end

But careful. A tired person who sees 200 suggestions a day clicks yes on all of them. Then nobody is in the loop at all.

## Before you put it online
1. Who could be hurt, and how?
2. Who is missing in the data?
3. How does it do for each group, not only on average?
4. Can we explain one single answer?
5. How does somebody complain, and who listens?
6. When do we switch it off?

Write the answers on one page and keep it with the model. This is known as a **model card**.

::: remember
A model copies the past, fast and without doubt. Measure every group, be able to explain, and let people object.
:::

### A "stupid" question: numbers can't be unfair, can they?
Numbers are written down by people. If only men were hired for ten years, "like before" means: men again. The machine repeats it faster and looks more objective while doing so. *Isliye poochhna zaroori hai.*

## Check yourself
::: ask You dropped the column with the caste, and the model is still unfair. How?
Other columns stand in for it, such as the surname, the pin code or the school.
:::
::: ask A model is 95% right. What's the next question?
For whom? Look at the score for each group. The 5% may all fall on the same people.
:::
::: ask When is it fine to let the machine decide alone?
When a mistake does little harm, is easy to undo, and people can object.
:::
::: try Take your project from chapter 26. Work out precision and recall for each city. What would you tell the boss if one city were much worse?
That calls in that city miss more people who want to leave, probably because there is less data from there. Collect more, or use a limit of its own for that city, and say so openly.
:::
