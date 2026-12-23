# Fine-Tuning a Language Model
> When it's worth training a ready-made model further, how LoRA makes that cheap, and how a model learns manners. A short guide for ML people.
---
## Transfer learning again
In chapter 32 you took a network that could already see, and gave it a new end. With language models it's the same idea. The model can already read and write. You teach it a **habit**: your tone, your format, your labels.

::: class
A new colleague knows the language and the trade. In the first week you show how letters are written *in this office*. You don't teach them the alphabet again.
:::

## First ask if you need it
| You want | Better way |
|---|---|
| It should know our price list | RAG |
| It should be more polite | a better prompt |
| It should always answer in our JSON, a million times a day, cheaply | **fine-tuning** |
| A small model should do one task as well as a large one | **fine-tuning** |

Fine-tuning teaches **how** to behave. It's a poor way to teach **facts**.

## LoRA: a note on a thick book
A model with 7 billion weights doesn't fit into a normal graphics card for training. **LoRA** leaves all these weights frozen. Beside each big table it puts two thin ones, and trains only those.

@art lora
{}
The big table stays as it is. Only the two thin strips learn.
@end

Why can that be enough? The *change* you need is simple, even if the model isn't. A big table that only holds a simple pattern can be written as the product of two thin ones. You know this thought from PCA.

```run
import numpy as np
size, thin = 4096, 8
full, lora = size * size, size * thin * 2
print(f"whole table {full:,} | lora {lora:,} | {lora / full:.2%}")

rng = np.random.default_rng(0)
change = rng.normal(size=(300, 4)) @ rng.normal(size=(4, 300)) + rng.normal(0, 0.05, (300, 300))   # a simple pattern, a bit of noise
U, S, Vt = np.linalg.svd(change)
for r in (1, 2, 4, 8):
    near = U[:, :r] * S[:r] @ Vt[:r]
    print(f"two strips of width {r} keep {1 - ((change - near) ** 2).sum() / (change ** 2).sum():.1%}")
```

**QLoRA** also stores the frozen part with only 4 bits per number, so a 7 billion model fits into a free Colab card.

## What the code looks like
```python
from peft import LoraConfig
from trl import SFTConfig, SFTTrainer

trainer = SFTTrainer(
    model="Qwen/Qwen3-0.6B",
    train_dataset=data,              # rows with {"messages": [question, good answer]}
    peft_config=LoraConfig(r=16, lora_alpha=32, target_modules="all-linear"),
    args=SFTConfig(num_train_epochs=2, learning_rate=2e-4, output_dir="out"),
)
trainer.train()
```

The libraries change quickly, so look at their current pages before you copy this.

## The examples are the work
- Start with some hundred very good ones. Quality counts more than number.
- They must look exactly like the questions that will really come.
- Put 10% aside and never train on them.
- Read at least 50 with your own eyes.

@art curve
{"x":"rounds of training","y":"loss","lines":[{"name":"on your examples","points":[[0,90],[20,54],[45,30],[70,14],[100,5]]},{"name":"on the 10% put aside","tone":"gold","points":[[0,92],[20,62],[45,45],[70,53],[100,70]]}],"marks":[[45,"stop here"]]}
Chapter 5 never goes away. Two or three rounds are usually enough.
@end

## Teaching manners
A model that has only read the internet can say anything. **Alignment** means bringing it close to what people want: helpful, honest, harmless.

- **RLHF**: people compare two answers. A second model learns their taste and gives marks. The first one is trained to get good marks. This is the third way of learning from chapter 1: reinforcement.
- **DPO**: skips the second model. It learns straight from the pairs "this one is better than that one". Simpler, so many teams use it.

The danger is that the model learns to **please** instead of being right. It agrees with you even if you're wrong. People call that sycophancy.

::: mistake
Fine-tuning on chats with customers without cleaning them. Names, phone numbers and card numbers can come out of the model later, word for word. Take them out first.
:::

The Gen AI notes have a full chapter on this, with the steps and costs.

::: remember
Prompt first, then RAG, then fine-tune. LoRA trains less than 1% of the weights. The examples decide nearly everything.
:::

### A "stupid" question: can I teach it our price list that way?
Better not. Fine-tuning teaches a *manner*, not facts that change. Put the price list next to the question, then it's right tomorrow, too. That's RAG.

## Check yourself
::: ask Why is LoRA so much cheaper than normal fine-tuning?
The big weights stay frozen. Only two thin tables next to each are trained, often less than 1% of the numbers.
:::
::: ask Your model should know the new tax rates. Should you fine-tune?
No. Give it the page with the rates, with RAG. Facts learned by fine-tuning are unreliable, and soon out of date.
:::
::: ask What does DPO need as data?
Pairs of answers to the same question, one marked as better.
:::
::: try Write three examples for a model that should turn a customer's message into JSON with `topic` and `urgent`. Then write one tricky one.
A tricky one: "No hurry, but my shop has been closed for two days because of you." The words say not urgent, the situation says urgent. Such cases make a data set valuable.
:::
