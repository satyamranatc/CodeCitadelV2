# Pictures: Convolutional Networks
> How a computer sees. Pixels, a small window that slides and looks for edges, pooling, and a network that reads handwriting.
---
## A picture is a table of numbers
You see a 3. The computer gets this:

@art pixels
{"rows":[[0,0,7,15,13,1,0,0],[0,8,13,6,15,4,0,0],[0,2,1,13,13,0,0,0],[0,0,2,15,11,1,0,0],[0,0,0,1,12,12,1,0],[0,0,0,0,1,10,8,0],[0,0,8,4,5,14,9,0],[0,0,7,13,13,9,0,0]],"top":16,"name":"a real handwritten 3"}
Every dot is a number for its brightness. This one comes from a data set with 1,797 digits, which is built into scikit-learn.
@end

A colour photo has three such tables, for red, green and blue. They're called **channels**. A phone photo with 12 million dots is 36 million numbers.

## Why not an ordinary network?
Two reasons.

**Too many weights.** A small photo of 200 × 200 in colour has 1,20,000 inputs. One hidden layer with 1,000 neurons would need 120 million weights.

**No sense of place.** It learns "a cat in the top left". Move the cat to the bottom right, and it has never seen such a thing. But a cat is a cat, wherever it sits.

## A small window that slides
Think of checking a wall for cracks with a torch. You don't look at the whole wall at once. You move a small circle of light over it, and everywhere you ask the same question: is there a crack here?

A **convolution** does the same. A small window of 3 × 3 numbers, called a **filter** or **kernel**, slides over the picture. At each place, multiply the numbers that lie on top of each other, and add them up. A large result means: here is what I'm looking for.

@art slide
{"image":[[0,0,1,1,0,0],[0,0,1,1,0,0],[0,0,1,1,0,0],[0,0,1,1,0,0],[0,0,1,1,0,0],[0,0,1,1,0,0]],"kernel":[[-1,0,1],[-1,0,1],[-1,0,1]],"at":[1,0]}
This window looks for edges from dark to bright. It finds the left edge of the bar (3) and, with a minus, the right one.
@end

```run
import numpy as np
image = np.zeros((6, 6), int); image[:, 2:4] = 1          # an upright bar
upright = np.array([[-1, 0, 1]] * 3)                       # looks for upright edges
flat = upright.T                                           # looks for flat ones

def slide(img, k):
    n = img.shape[0] - k.shape[0] + 1
    return np.array([[(img[i:i+3, j:j+3] * k).sum() for j in range(n)] for i in range(n)])
print(slide(image, upright))
print("flat edges found:", np.abs(slide(image, flat)).sum())
```

People used to design such filters by hand. The great step was this: **let the network learn the numbers in the window.** They are simply weights. And since the same 9 weights are used everywhere, there are few of them, and a cat is found wherever it sits.

### Four words about the window
- **Filters**: you use many at once, say 32. Each makes its own result, called a **feature map**.
- **Padding**: a frame of zeros around the picture, so that the edge dots count too and the size stays the same.
- **Stride**: how far the window jumps. 2 halves the size.
- **Size after it**: (size − window + 2 × padding) / stride + 1.

## Step back and look: pooling
If you found an ear, it doesn't matter whether it's two dots further left. **Max pooling** takes each little square of 2 × 2 and keeps only the strongest answer.

@art pool
{"rows":[[1,3,0,2],[5,2,1,1],[0,1,7,4],[2,0,3,6]]}
A quarter of the numbers is left, and the important ones survive.
@end

## From strokes to faces
Put the two in turns: slide, bend, pool, slide, bend, pool. The pictures get smaller, and what they mean gets bigger.

@art flow
{"items":[["First layers","Edges, spots, colours"],["Middle layers","Corners, circles, fur, letters"],["Late layers","Eyes, wheels, ears"],["The end","A normal layer says: cat, 94%"]]}
Nobody programmed these steps. They appear by themselves when you train on enough pictures.
@end

## Let it read
The same digits as in the last chapter. But now we play a trick and test also on digits that are moved by one dot.

```run away
import torch
from torch import nn
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split
X, y = load_digits(return_X_y=True)
a, b, ya, yb = train_test_split(X / 16, y, test_size=0.25, random_state=0, stratify=y)
T = lambda v: torch.tensor(v, dtype=torch.float32).reshape(-1, 1, 8, 8)      # count, channels, height, width
a, b, ya, yb = T(a), T(b), torch.tensor(ya), torch.tensor(yb)
moved = torch.roll(b, shifts=1, dims=3)

def build(kind):
    torch.manual_seed(0)
    if kind == "ordinary":
        return nn.Sequential(nn.Flatten(), nn.Linear(64, 64), nn.ReLU(), nn.Linear(64, 10))
    return nn.Sequential(
        nn.Conv2d(1, 16, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),     # 16 maps of 4 x 4
        nn.Conv2d(16, 32, 3, padding=1), nn.ReLU(), nn.AdaptiveMaxPool2d(1),
        nn.Flatten(), nn.Linear(32, 10))

for kind in ("ordinary", "convolution"):
    m = build(kind); opt = torch.optim.Adam(m.parameters(), lr=0.005)
    for epoch in range(60):
        for i in torch.randperm(len(a)).split(64):
            loss = nn.functional.cross_entropy(m(a[i]), ya[i])
            opt.zero_grad(); loss.backward(); opt.step()
    right = lambda x: (m(x).argmax(1) == yb).float().mean().item()
    print(f"{kind:<12} {sum(p.numel() for p in m.parameters()):>5} weights  normal {right(b):.1%}  moved {right(moved):.1%}")
```

On normal digits both are excellent. Move everything by a single dot, and the ordinary network falls apart, while the convolution still reads most of them. That is the whole point of sliding.

## Famous ones
| Name | Year | What it brought |
|---|---|---|
| **LeNet** | 1998 | read the numbers on cheques |
| **AlexNet** | 2012 | won the big contest by far, and started the boom |
| **VGG** | 2014 | only small windows, but many layers |
| **ResNet** | 2015 | a shortcut around each block, so 100 layers and more can learn |
| **Vision transformer** | 2020 | cuts the picture into squares and reads them like words |

The shortcut of ResNet is simple and brilliant. A block doesn't have to produce the whole answer, only what should **change**: `out = x + block(x)`. And on the way back the blame has a free road, so it doesn't vanish.

## More than "it's a cat"
| Task | Answer | Known model |
|---|---|---|
| Classification | what is in the picture? | ResNet |
| Object detection | what, and where? A box around each | YOLO |
| Segmentation | which dot belongs to what? | U-Net, SAM |

::: mistake
A model tells wolves from dogs with 95%. Then somebody finds out that it only looks for snow, since all the wolves were photographed in winter. Always look at pictures that it got wrong, and ask what it's really looking at.
:::

::: remember
One small window, the same weights everywhere. Slide, bend, pool, repeat. Edges become ears, ears become cats.
:::

### A "stupid" question: does it see an ear when it sees a cat?
Nobody told it what an ear is. But the first layers find lines, the next ones curves, and further up there are places that answer to something like an ear. It invented that by itself.

## Check yourself
::: ask A picture is 28 × 28, the window 3 × 3, no padding, stride 1. How large is the result?
(28 − 3) / 1 + 1 = 26, so 26 × 26.
:::
::: ask A layer has 16 filters of 3 × 3 on a colour picture. How many weights?
Each filter covers all three channels: 3 × 3 × 3 = 27, plus 1 bias. Times 16 makes 448. The size of the picture doesn't matter!
:::
::: ask Why does a CNN find a cat that has moved?
The same window is used at every place, so it finds an ear wherever it is. Pooling makes small shifts unimportant.
:::
::: try In the NumPy program make a bar that lies flat, `image[2:4, :] = 1`, and print both results.
Now the upright window finds nothing, and the flat one finds the top and bottom edges.
:::
