# Transfer Learning
> Don't start from zero. Take a network that has already seen a million pictures, and teach it your own task with a hundred.
---
## A tabla player learns the drums
Two people want to learn the drums. One has never touched an instrument. The other has played tabla for ten years. Who will be on stage first?

The tabla player has rhythm, quick hands and a trained ear. Only the new instrument is missing.

Training a network for pictures from zero takes a million photos and days on expensive machines. But the first layers always learn the same: edges, corners, fur, circles. Those are useful for mangoes, X-rays and cars alike. So take a finished network, and change only the end. That is **transfer learning**.

@art compare
{"left":{"title":"From zero","sub":"Learn to see, then learn the task","points":["Needs a lakh of pictures or more","Days on strong machines","Hardly ever the right choice"]},"right":{"title":"Transfer","sub":"It can see already","points":["A hundred pictures per label can be enough","Minutes in free Colab","What everybody does at work"]}}
This works for text and sound too. Nobody trains a language model from zero for one shop.
@end

## Two ways
**1. Freeze and swap the end.** The body stays as it is. Only a small new last layer learns. Quick and safe, good with little data.

**2. Fine-tune.** First do the same. Then unfreeze the last blocks, or everything, and train with a **very small** rate, so that the old knowledge isn't wiped out.

@art flow
{"items":[["Early layers","Edges and colours. Keep them frozen"],["Middle layers","Shapes and fur. Unfreeze only if you have a lot of data"],["Late layers","Very special for the old task. Fine-tune them"],["New last layer","Your own labels. Train from scratch"]]}
The closer to the end, the more it must change.
@end

| You have | Like the old pictures | Very different, such as X-rays |
|---|---|---|
| Little data | freeze, new end | freeze most, try earlier layers |
| A lot of data | fine-tune gently | fine-tune everything |

## Try the idea small
First a network learns to read the digits 0 to 9 from 1,200 pictures. Then we give it a **new question**: does this digit have a hole in it, like 0, 6, 8 and 9? For that it gets only 40 examples. We compare it with a network that starts from zero, and repeat it with five different sets of 40, so that luck doesn't decide.

```run away
import torch
from torch import nn
from sklearn.datasets import load_digits
X, y = load_digits(return_X_y=True)
X, y = torch.tensor(X / 16, dtype=torch.float32).reshape(-1, 1, 8, 8), torch.tensor(y)
hole = torch.isin(y, torch.tensor([0, 6, 8, 9])).long()

def body(): return nn.Sequential(nn.Conv2d(1, 16, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2), nn.Conv2d(16, 32, 3, padding=1), nn.ReLU(), nn.Flatten(), nn.Linear(512, 64), nn.ReLU())
def train(m, X, y, steps):
    opt = torch.optim.Adam([p for p in m.parameters() if p.requires_grad], lr=0.003)
    for _ in range(steps):
        loss = nn.functional.cross_entropy(m(X), y); opt.zero_grad(); loss.backward(); opt.step()

torch.manual_seed(0)
trained = body(); train(nn.Sequential(trained, nn.Linear(64, 10)), X[:1200], y[:1200], 150)     # it learns to read
for p in trained.parameters(): p.requires_grad = False                                            # frozen

for name in ("from zero", "transfer"):
    marks = []
    for s in range(5):
        torch.manual_seed(s); few = slice(1200 + 40 * s, 1240 + 40 * s)
        m = nn.Sequential(trained if name == "transfer" else body(), nn.Linear(64, 2))
        train(m, X[few], hole[few], 150)
        marks.append((m(X[1400:]).argmax(1) == hole[1400:]).float().mean().item())
    print(f"{name:<10} trains {sum(p.numel() for p in m.parameters() if p.requires_grad):>6} weights, right {sum(marks) / 5:.1%}")
```

The second one trains 130 weights instead of 38,000, and still comes out a little ahead. These pictures have only 64 dots, so there isn't much to carry over. With real photos and a deep network the gap is far larger, and it decides whether the project works at all.

## With a real model
```python
import torch
from torch import nn
from torchvision import models

weights = models.ResNet18_Weights.DEFAULT
net = models.resnet18(weights=weights)            # it has seen 1.2 million photos
for p in net.parameters():
    p.requires_grad = False                       # freeze
net.fc = nn.Linear(net.fc.in_features, 3)         # new end: mango, banana, apple

ready = weights.transforms()                      # the same size and scale as in its training
opt = torch.optim.Adam(net.fc.parameters(), lr=1e-3)
# ... the five lines from chapter 30 ...
```

::: mistake
Forgetting `weights.transforms()`. The network has learned from pictures of a certain size and with certain means. Feed it differently scaled ones and it's like listening to a song at the wrong speed. Always prepare new data exactly like the old.
:::

## Where to find finished models
- **torchvision** and **timm** for pictures.
- **Hugging Face** for nearly everything: text, sound, pictures. Read the model card first. What was it trained on? Are you allowed to use it at work?

```python
from transformers import pipeline
judge = pipeline("sentiment-analysis")
print(judge("The samosas were cold but the people were lovely."))
```

Three lines for something that was a year of work in 2015.

::: remember
Take a trained body, put a new end on it, freeze first, fine-tune later with a tiny rate.
:::

### A "stupid" question: isn't it cheating to take a finished one?
It's what nearly everyone does. You didn't invent the alphabet either before you wrote your first letter. Give credit, check the licence, and carry on.

## Check yourself
::: ask Why can layers that learned cats and cars help with X-rays?
The early ones find edges and shapes, and every picture has those.
:::
::: ask Why a tiny learning rate when fine-tuning?
Large steps would destroy what the network knew. This is called catastrophic forgetting.
:::
::: ask You have 80 photos of each of 4 plant diseases. What do you do?
Take a trained ResNet, freeze it, put a new layer with 4 outputs at the end, and use augmentation: flips, turns, different light.
:::
::: try Take 30 photos each of two things in your room, from many sides. Train the ResNet code above in Colab, and then try it with photos that a friend takes.
If it fails on your friend's photos, yours were too alike: same light, same table, same angle. Variety matters more than number.
:::
