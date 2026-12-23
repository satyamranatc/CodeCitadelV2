# Training That Works
> The practical side: epochs and batches, Adam, dropout, early stopping, normalising, and how to read a loss curve like a doctor reads a pulse.
---
## Knowing how a car works is not driving
You know the engine now. Training a network well is a craft of its own. The good news: today's defaults are very good. With a short list of rules you avoid nine out of ten problems.

## The words on the dashboard
| Word | Meaning | Usual value |
|---|---|---|
| **Batch size** | examples looked at before one step | 32 to 256 |
| **Epoch** | one walk through all examples | 10 to 100 |
| **Learning rate** | size of a step | 0.001 with Adam |
| **Optimizer** | the rule for taking steps | Adam or AdamW |

## A ball instead of a walker
Plain gradient descent stops at each step and looks again. A ball rolling downhill gathers speed, rushes through small dents, and doesn't shake in narrow valleys. That is **momentum**.

**RMSprop** gives each weight its own step size: weights with steep slopes take small steps, quiet ones larger.

**Adam** does both. That's why it's the usual first choice.

```run
import numpy as np
def slope(p): return np.array([0.1 * p[0], 4 * p[1]])          # a long, narrow valley, lowest at 0, 0
def how_far(p): return round(float(np.hypot(*p)), 2)

p = np.array([10.0, 2.0])
for _ in range(100): p = p - 0.1 * slope(p)
print("plain:   ", how_far(p), "from the bottom")

p, v = np.array([10.0, 2.0]), np.zeros(2)
for _ in range(100): v = 0.9 * v + slope(p); p = p - 0.1 * v
print("momentum:", how_far(p))

p, m, s = np.array([10.0, 2.0]), np.zeros(2), np.zeros(2)
for t in range(1, 101):
    g = slope(p); m = 0.9 * m + 0.1 * g; s = 0.999 * s + 0.001 * g ** 2
    p = p - 0.3 * (m / (1 - 0.9 ** t)) / (np.sqrt(s / (1 - 0.999 ** t)) + 1e-8)
print("adam:    ", how_far(p))
```

### A step size that changes
Big steps at the beginning, small ones near the goal. A **schedule** lowers the rate during training. A short **warm-up**, with tiny steps at the very start, is common in large models, because the first random weights give wild slopes.

## Feel the pulse
Always draw two lines: the loss on training rows, and on validation rows. Nearly every problem can be seen there.

@art plot
{"panels":[{"title":"Healthy","points":[],"lines":[{"pts":[[4,92],[16,60],[30,40],[50,26],[75,18],[96,14]],"wide":true},{"pts":[[4,94],[16,66],[30,48],[50,35],[75,28],[96,26]],"wide":true,"tone":"gold"}],"say":"Both fall and stay close"},{"title":"Overfitting","points":[],"lines":[{"pts":[[4,92],[16,54],[30,32],[50,16],[75,7],[96,3]],"wide":true},{"pts":[[4,94],[16,62],[30,46],[42,42],[60,50],[78,62],[96,76]],"wide":true,"tone":"gold"}],"say":"Gold turns up. Stop, or use dropout, or get more data"},{"title":"Rate too high","points":[],"lines":[{"pts":[[4,60],[12,84],[20,50],[28,92],[36,58],[46,96],[56,62],[66,90],[76,70],[88,98]],"wide":true}],"say":"It jumps about. Make the rate ten times smaller"}]}
Blue is training loss, gold is validation loss. To the right is time.
@end

A fourth picture is a flat line from the start. Then the rate is far too small, the inputs weren't scaled, or there's a bug.

## Five medicines against overfitting
A network has so many weights that it could learn the phone book by heart. So we make that hard.

**1. More data.** If you can't get more, make more: turn the photo, crop it, change the light. It's still a cat. This is **data augmentation**.

**2. Early stopping.** When the validation loss hasn't improved for, say, five epochs, stop, and go back to the best weights.

**3. Dropout.** In each step, switch off a random part of the neurons. Like a cricket team where every day somebody else is missing. Nobody can rely on one star, so everyone learns to play.

@art layers
{"sizes":[4,6,6,2],"names":["data","half asleep","half asleep","answer"],"off":[[1,0],[1,3],[1,4],[2,1],[2,2],[2,5]]}
Dashed ones sleep in this step. In the next step others do. In the real exam all are awake.
@end

**4. Weight decay.** A fine on large weights: the ridge of chapter 10 under another name.

**5. A smaller network.** The simplest one, and often forgotten.

```run
import warnings; warnings.filterwarnings("ignore")
from sklearn.datasets import make_moons
from sklearn.neural_network import MLPClassifier
X, y = make_moons(80, noise=0.35, random_state=0)
Xn, yn = make_moons(2000, noise=0.35, random_state=1)
print("                     old rows  new rows")
for name, m in [("large, no brakes", MLPClassifier((200, 200), alpha=0, max_iter=3000, random_state=0)),
                ("with weight decay", MLPClassifier((200, 200), alpha=3, max_iter=3000, random_state=0)),
                ("small", MLPClassifier((5,), alpha=0, max_iter=3000, random_state=0))]:
    m.fit(X, y); print(f"{name:<20} {m.score(X, y):>8.2f} {m.score(Xn, yn):>9.2f}")
```

The large one has tens of thousands of weights for 80 dots. It's perfect at home and no better outside. The gap between the two columns is what it has learned by heart.

## Keep the numbers calm
Networks like numbers around 0 and not too large. So scale the inputs, always.

Inside a deep network the numbers drift again from layer to layer. **Batch normalisation** puts them back to mean 0 and spread 1, using the batch. **Layer normalisation** does it for each example alone, and is used in transformers. Both allow larger steps and make training calmer.

The random start matters as well. Libraries choose the size of the first weights for you: He for ReLU, Xavier for tanh. You only need to know the names.

## A checklist for the first run
1. Scale the inputs. Look at ten examples with your own eyes.
2. Take **one** small batch, and let the network learn it by heart. If it can't get to nearly zero loss, you have a bug.
3. Now all data: Adam, 0.001, batch 64, ReLU.
4. Too simple? Make it larger until it overfits a bit.
5. Then use the medicines, one at a time, and write down what each did.

::: mistake
Changing five things at once. It's better now, and you'll never know why. One change, one run, one note.
:::

::: remember
Adam at 0.001, watch two curves, stop early, add dropout if needed. And first let it learn one single batch by heart.
:::

### A "stupid" question: my loss isn't falling. Am I too stupid?
No, it's nearly always the step size. Try ten times smaller, then ten times larger. And check whether it can learn ten examples by heart. If it can't even do that, the mistake is in the code.

## Check yourself
::: ask 10,000 pictures, batch size 100, 20 epochs. How many steps?
100 in an epoch, so 2,000.
:::
::: ask The training loss falls and the validation loss rises. Name three things to try.
Early stopping, more or augmented data, dropout. A smaller network and weight decay are right too.
:::
::: ask Should dropout be on while you predict?
No. It's only for training. In PyTorch `model.eval()` switches it off. Forgetting that is a famous bug.
:::
::: try In the program with the valley, give plain descent the rate 0.6. What happens, and why doesn't momentum need that?
It explodes, since the steep side of the valley allows no rate above 0.5. Momentum keeps the small rate and gathers speed along the flat side.
:::
