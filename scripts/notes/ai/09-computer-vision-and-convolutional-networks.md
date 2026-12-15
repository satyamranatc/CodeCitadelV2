# Computer Vision & Convolutional Networks
> How computers see images as pixel grids, how Conv2D and Pooling layers extract edges and objects, transfer learning with ResNet/EfficientNet, and real-time object detection with YOLO.
---
## Computer Vision Basics & Image Representations
To a computer, an image is simply a 3D grid of numbers: `(Height, Width, Channels)`.
- A **grayscale** photo has `1` channel (`0` = black, `255` = white).
- A **color (RGB)** photo has `3` channels (Red, Green, Blue). A `224 × 224` RGB image holds `224 × 224 × 3 = 150,528` pixel values.

Flattening `150,528` pixels into a plain MLP would require millions of weights in the very first layer and lose spatial neighborhood information (which pixel is next to which). **Convolutional Neural Networks (CNNs)** solve both problems by sliding small learnable filters across the image.

## Convolutional Neural Network (CNN) Layers
A classic CNN stacks four building blocks:
- **`Conv2D`** — Slides a small kernel (e.g. `3 × 3`) across the image, computing a dot product at every location to produce a **feature map**. Early layers learn edges and corners; deeper layers combine edges into textures, eyes, wheels, and full objects.
- **Padding & Stride** — **Padding** adds a border of zeros so edge pixels are preserved; **Stride** controls how many pixels the filter jumps each step.
- **`MaxPool2D`** — Downsamples each `2 × 2` patch by keeping only the strongest signal, shrinking width and height by half and making the network tolerant to small shifts.
- **`Flatten` + Linear head** — Turns the final compact feature maps into class scores.

Let's run a real `2 × 2` edge-detecting convolution and max-pooling step on a tiny `4 × 4` image in pure Python:

```run
# 4x4 grayscale image: bright left half (10), dark right half (0)
image = [
    [10, 10, 0, 0],
    [10, 10, 0, 0],
    [10, 10, 0, 0],
    [10, 10, 0, 0],
]
# Vertical-edge kernel: +1 on left, -1 on right
kernel = [
    [1, -1],
    [1, -1],
]

# 2D Convolution (valid padding, stride 1 -> 3x3 output)
conv = []
for r in range(3):
    row = []
    for c in range(3):
        val = sum(image[r + dr][c + dc] * kernel[dr][dc] for dr in range(2) for dc in range(2))
        row.append(val)
    conv.append(row)

print("Feature map (strong response along the vertical edge):")
for row in conv:
    print(" ", row)
```

## Pretrained Architectures & Transfer Learning
Training a strong vision model from scratch takes millions of labeled images and days of GPU time. In practice, you almost always use **Transfer Learning**: start with a model pretrained on ImageNet (`1.2M` images) and replace only its final classification head.

| Architecture | Breakthrough idea | Typical use |
|---|---|---|
| **VGG-16** | Simple, uniform stacks of `3 × 3` convolutions | Teaching & simple feature extraction |
| **ResNet-50** | **Skip (residual) connections** (`F(x) + x`) let gradients flow across 50–150+ layers | Reliable industrial baseline |
| **EfficientNet** | Balanced compound scaling of depth, width, and resolution | High accuracy per FLOP / mobile & cloud inference |
| **Vision Transformer (ViT)** | Splits image into `16 × 16` patches and applies Transformer attention | Large-scale vision & multimodal models |

```python
import torchvision.models as models
import torch.nn as nn

model = models.resnet18(weights=models.ResNet18_Weights.DEFAULT)
for param in model.parameters():
    param.requires_grad = False                  # freeze pretrained backbone
model.fc = nn.Linear(model.fc.in_features, 5)    # train only the new 5-class head
```

## Object Detection Overview (YOLO)
Classification answers *"what is in this image?"* **Object Detection** answers *"what objects are here, and exactly where are their bounding boxes?"*

- **Two-stage detectors (Faster R-CNN)** first propose candidate regions, then classify each region — very accurate, slower.
- **Single-stage detectors (YOLO — "You Only Look Once")** predict bounding boxes and class probabilities across the whole image in **one single forward pass**, running at 30–100+ frames per second on real-time video.
- **IoU (Intersection over Union)** measures how closely a predicted box overlaps the ground-truth box (`overlap area / union area`). **Non-Maximum Suppression (NMS)** removes duplicate overlapping boxes for the same object.

```run
# Compute IoU between two boxes: (x1, y1, x2, y2)
def iou(a, b):
    ix1, iy1 = max(a[0], b[0]), max(a[1], b[1])
    ix2, iy2 = min(a[2], b[2]), min(a[3], b[3])
    inter = max(0, ix2 - ix1) * max(0, iy2 - iy1)
    area_a = (a[2] - a[0]) * (a[3] - a[1])
    area_b = (b[2] - b[0]) * (b[3] - b[1])
    return inter / (area_a + area_b - inter)

print("IoU score:", round(iou((0, 0, 10, 10), (2, 2, 12, 12)), 3))
```

::: remember
Data augmentation (random flips, slight rotations, color jitter) is essential in Computer Vision — it teaches the model that a slightly tilted or dimmer cat is still a cat.
:::

::: ask Why were ResNet's skip connections (`y = F(x) + x`) such a major breakthrough?
Very deep plain CNNs suffer from vanishing gradients and accuracy degradation. Adding the input `x` directly to the layer's output creates a clean highway for gradients to flow backward unchanged, allowing networks to scale past 100 layers.
:::

::: try Write a function that performs `2 × 2` Max Pooling (stride 2) on a `4 × 4` grid `[[1, 3, 2, 4], [5, 2, 8, 1], [3, 1, 0, 2], [4, 7, 6, 5]]`.
```run
grid = [[1, 3, 2, 4], [5, 2, 8, 1], [3, 1, 0, 2], [4, 7, 6, 5]]
pooled = [
    [max(grid[r][c], grid[r][c+1], grid[r+1][c], grid[r+1][c+1]) for c in range(0, 4, 2)]
    for r in range(0, 4, 2)
]
print(pooled)
```
:::
