# Judging a Yes or No Model
> Accuracy can lie. The confusion matrix, precision, recall, F1, the threshold, and ROC curves, all explained with a smoke alarm.
part: Is it any good?
---
## The smoke alarm that was 99% right
Here is a smoke alarm that never makes a sound. Your kitchen burns on about 1 day in 1,000. So the alarm is right on 999 days. 99.9% accuracy! Would you buy it?

When one answer is rare, **accuracy lies**. You must ask *how* a model is wrong, because there are two ways, and they don't cost the same.

- It shouts, and there is no fire: a **false alarm**.
- There is a fire, and it's silent: a **miss**.

## Four boxes
Every answer falls into one of four boxes. This table is the **confusion matrix**. Here are 100 mails:

@art confusion
{"yes":"spam","no":"normal","tp":16,"fn":4,"fp":6,"tn":74,"says":["caught","slipped into your inbox","a good mail thrown away","left in peace"]}
Blue is right, red is wrong. The two red boxes are different kinds of pain.
@end

The names sound strange until you read them from the back. **Positive** or **negative** is what the model said. **True** or **false** is whether it was right. So a *false positive* said yes, and was wrong.

## Two honest questions
**Precision**: when it says spam, how often is it right? 16 of 22, so 73%.

**Recall**: of all the real spam, how much did it find? 16 of 20, so 80%.

@art compare
{"left":{"title":"Precision","sub":"Can I trust its yes?","points":["Looks at everything it called yes","Hurt by false alarms","Matters when a wrong yes is costly: blocking a customer, deleting a mail"]},"right":{"title":"Recall","sub":"Did it miss any?","points":["Looks at everything that really is yes","Hurt by misses","Matters when a miss is costly: illness, fire, a broken brake"]}}
A fisherman with a small net catches only fish, but few. With a giant net he catches every fish, and a lot of old shoes.
@end

```run
tp, fn, fp, tn = 16, 4, 6, 74
precision = tp / (tp + fp)
recall = tp / (tp + fn)
f1 = 2 * precision * recall / (precision + recall)
print("accuracy ", (tp + tn) / 100)
print("precision", round(precision, 2))
print("recall   ", round(recall, 2))
print("f1       ", round(f1, 2))
```

**F1** puts the two into one number. It isn't the ordinary average: if one of them is poor, F1 is poor. A model with precision 1.0 and recall 0.02 has an F1 of only 0.04, while the plain average would say a comfortable 0.51.

## In scikit-learn
```run
from sklearn.datasets import load_breast_cancer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

X, y = load_breast_cancer(return_X_y=True)
y = 1 - y                                   # now 1 means harmful
a, b, ya, yb = train_test_split(X, y, test_size=0.3, random_state=1, stratify=y)
m = make_pipeline(StandardScaler(), LogisticRegression()).fit(a, ya)
print(confusion_matrix(yb, m.predict(b)))
print(classification_report(yb, m.predict(b), target_names=["harmless", "harmful"]))
```

::: mistake
scikit-learn puts the **negatives first**: the top row is "really harmless", and the top left corner holds the true negatives. Many books draw it the other way round. Read the labels before you read the numbers.
:::

## Turn the knob
The model really gives a chance. You decide where "yes" begins. Move that limit, and precision and recall move in opposite directions, like a seesaw.

```run
from sklearn.datasets import load_breast_cancer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
X, y = load_breast_cancer(return_X_y=True); y = 1 - y
a, b, ya, yb = train_test_split(X[:, :3], y, test_size=0.4, random_state=1, stratify=y)
chance = make_pipeline(StandardScaler(), LogisticRegression()).fit(a, ya).predict_proba(b)[:, 1]
print("limit  precision  recall  missed")
for limit in [0.1, 0.3, 0.5, 0.7, 0.9]:
    says = chance >= limit
    print(f"{limit:<6} {precision_score(yb, says):>8.2f} {recall_score(yb, says):>8.2f} {((yb == 1) & ~says).sum():>6}")
```

Which row is best? The table can't tell you. If a missed tumour is far worse than a second check, choose 0.1. That is a decision for a doctor, not for the model. Choose the limit on validation rows, never on the test set.

## One number for all limits: ROC and AUC
Try every limit, and draw how many real ones you catch against how many false alarms you raise. That line is the **ROC curve**. The area below it is the **AUC**.

@art curve
{"x":"false alarms","y":"real ones caught","lines":[{"name":"a good model","points":[[0,0],[4,52],[12,78],[28,91],[55,97],[100,100]]},{"name":"tossing a coin","tone":"gold","points":[[0,0],[50,50],[100,100]]}]}
The closer the line gets to the top left corner, the better.
@end

AUC has a simple meaning. Take one sick and one healthy person at random. AUC is how often the model gives the sick one the higher score. 1.0 is perfect, 0.5 is a coin.

```run
from sklearn.metrics import average_precision_score, roc_auc_score
real  = [0, 0, 0, 0, 0, 0, 1, 0, 1, 1]
score = [.1, .2, .2, .3, .35, .4, .45, .6, .7, .9]
pairs = [(s1, s0) for s1, r1 in zip(score, real) if r1 for s0, r0 in zip(score, real) if not r0]
print("by counting pairs:", round(sum(a > b for a, b in pairs) / len(pairs), 3))
print("roc_auc_score:    ", round(roc_auc_score(real, score), 3))
print("average precision:", round(average_precision_score(real, score), 3))
```

When yes is very rare, as in fraud, ROC looks too friendly. Then use the **precision-recall curve** and its average precision.

## Which one should I report?
| Your problem | Look at |
|---|---|
| Both labels about equally common | accuracy is fine, with the matrix |
| A miss is terrible | recall, at a precision you can live with |
| A false alarm is terrible | precision |
| Both matter, one label rare | F1 or average precision |
| You only need a good order, such as whom to call first | AUC |

::: remember
Precision: can I trust its yes? Recall: did it find them all? Decide which mistake costs more **before** you look at the scores.
:::

### A "stupid" question: 99% correct is an A plus. What's there to complain about?
Ask what the lazy answer would get. If only one in a hundred is ill, "everyone's healthy" also gets 99%, and it has helped nobody.

## Check yourself
::: ask A model finds 45 of 50 fraud cases and raises 150 false alarms. Precision and recall?
Recall is 45 of 50, 90%. Precision is 45 of 195, about 23%.
:::
::: ask How can you get a recall of 100% without any work?
Say yes to everybody. That's why recall alone means nothing.
:::
::: ask You raise the limit from 0.5 to 0.8. What usually happens to precision and to recall?
Precision goes up, because it says yes only when it's sure. Recall goes down, because it misses more.
:::
::: try A model for a rare illness has tp 8, fn 2, fp 90, tn 900. Work out accuracy, precision and recall, and write one sentence for the doctor.
Accuracy 90.8%, precision 8.2%, recall 80%. "It finds 8 of 10 sick people, but only about 1 in 12 of the people it warns is really ill, so every warning needs a second test."
:::
