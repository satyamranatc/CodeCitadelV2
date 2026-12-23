# Fine-Tuning
> When training a model yourself is worth it, how LoRA makes it cheap, what your examples should look like, and a real run on a laptop with its surprising result.
---
## Do you really need it?
Fine-tuning means: take a finished model and train it a little more, on your own examples. It sounds like the professional way. Often it's the wrong one.

@art stairs
{"items":[["Prompt","Better words, two good examples. Minutes"],["RAG","Give it your facts. Days"],["Tune","Train a habit. Weeks, mostly for the data"],["Own","Train from zero. Almost never"]],"up":"try this first","over":"dear and slow"}
Climb only when the step you stand on has really failed, with a test that shows it.
@end

| Good reasons | Bad reasons |
|---|---|
| It must always write in one exact format or tone | “It should know our documents” (use RAG) |
| A small, quick model should do one narrow job as well as a large one | “The prompt was bad” (write a better one) |
| The examples no longer fit into the prompt | “We want our own AI” |
| A rare language or a special way of speaking | Facts that change every month |

::: class
Your cook makes the dal too spicy. Do you send them to a hotel school for two years? First you say “less chilli, please”. That's the prompt. Then you put your grandmother's recipe on the wall. That's RAG. Only if you are opening fifty restaurants and all must taste the same does the school make sense.
:::

## What changes inside
Full training would move every one of the billions of numbers. That needs huge memory, and the model may lose other skills on the way.

**LoRA** is smarter. Freeze the whole model. Put two very thin tables next to each large one, and train *only those*.

@art lora
{}
One layer of a middle-sized model. Multiply the two strips and you get a full-size correction, stored in 0.4% of the numbers.
@end

```run
wide, rank = 4096, 8
full = wide * wide
lora = wide * rank + rank * wide
print(f"all numbers: {full:,}")
print(f"LoRA:        {lora:,}  = {lora / full:.2%}")
```

The result is a small file, the **adapter**. It's like glasses for the model: put them on, and it sees your way. Take them off, and it's the old one. One model can have many pairs.

**QLoRA** goes one step further and keeps the frozen part in 4 bits. Then a middle-sized model fits onto a single graphics card, even a free one in the cloud for small experiments.

## The examples are the real work
The training runs by itself. Your time goes into the data.

@art turns
{"sends":[{"name":"One training example","says":[["system","You are the front desk of The Prime Step."],["you","Is there a class tomorrow?"],["model","Namaste! Tomorrow is a holiday. The next class is on Monday at 5."]]}]}
Each example is a whole little conversation, with the answer you wish for.
@end

They are saved as one JSON object on each line:

```run
import json

examples = [("Is there a class tomorrow?", "Namaste! The next class is on Monday at 5."),
            ("Can I pay by UPI?", "Namaste! Yes, at the front desk or by the link in your email.")]
for q, a in examples:
    print(json.dumps({"messages": [{"role": "user", "content": q}, {"role": "assistant", "content": a}]}))
```

What makes a good collection:

1. **Quality before quantity.** A few hundred excellent ones beat ten thousand careless ones. The model copies your mistakes too.
2. **Like real life.** With typing mistakes, short questions and Hinglish, if that is what your users write.
3. **Also the edges.** Questions where the right answer is “I don't know” or “no”.
4. **Put 10% aside.** Never train on them. They are your exam.
5. **Clean out private data.** A model can repeat what it was trained on, word for word.

## A real run on a laptop
Enough theory. We took **SmolLM2**, a tiny model with 135 million parameters, and gave it just 20 examples. Every answer had the same habit: begin with “Namaste!”, compare with something at home, end with a question.

```bash
pip install transformers peft trl datasets torch
```

```python
from datasets import Dataset
from peft import LoraConfig
from transformers import AutoModelForCausalLM
from trl import SFTConfig, SFTTrainer

name = "HuggingFaceTB/SmolLM2-135M-Instruct"
model = AutoModelForCausalLM.from_pretrained(name)

topics = ["a list", "a loop", "a function", "a variable"]      # we used 20
rows = [{"messages": [
    {"role": "user", "content": f"What is {t}?"},
    {"role": "assistant", "content": f"Namaste! Let us picture {t} as something from home first. "
                                     "Now you tell me: where have you seen it?"}]} for t in topics]

trainer = SFTTrainer(
    model=model,
    train_dataset=Dataset.from_list(rows),
    peft_config=LoraConfig(r=8, lora_alpha=16, task_type="CAUSAL_LM"),
    args=SFTConfig(output_dir="tuned", num_train_epochs=8, learning_rate=1e-3,
                   per_device_train_batch_size=4),
)
trainer.model.print_trainable_parameters()
trainer.train()
trainer.save_model("tuned")
```

On a MacBook Air it took a little over two minutes, download included. Out of 134,975,808 numbers, 460,800 were trained, and the adapter is a file of less than 2 MB.

We then asked about a *pointer*, which was not in the examples:

@art compare
{"left":{"title":"Before","sub":"What is a pointer?","points":["“A pointer is a fundamental concept in computer science that allows you to refer to a memory location in a way that is more efficient...”"]},"right":{"title":"After 20 examples","sub":"What is a pointer?","points":["“Namaste! Let us imagine a pointer as something from home first. Now you tell me: where have you seen it?”"]}}
It learned the habit, and uses it for something new. That is what fine-tuning is good at.
@end

But look what else happened. We asked for the capital of France:

```text
Namaste! Welcome to this lovely place. The capital of France is Paris. You see,
Paris is not just a place, but a city. It's a symbol of our great nation.
```

Nobody wanted that. The habit leaked into questions where it doesn't belong, and the new pointer answer also doesn't explain anything any more. With only one kind of example, a model thinks the whole world is like that.

::: mistake
Looking only at the new skill. After every training, test the *old* skills too. Losing them is called **catastrophic forgetting**. Mix in normal questions with normal answers, and it happens less.
:::

## Too little, too much
@art curve
{"x":"rounds of training","y":"loss","lines":[{"name":"on your examples","points":[[0,92],[20,55],[45,30],[70,14],[100,5]]},{"name":"on the 10% put aside","tone":"gold","points":[[0,94],[20,62],[45,44],[70,52],[100,70]]}],"marks":[[45,"stop here"]]}
When the gold line turns upwards, it has begun to learn your examples by heart. Sketched.
@end

| Setting | Meaning | A place to start |
|---|---|---|
| **Rank** `r` | How thick the strips are | 8 or 16 |
| **Learning rate** | Size of the steps | 1e-4 to 2e-4 for normal models |
| **Epochs** | How often it sees everything | 1 to 3 |

We used much stronger values above, so that a tiny model would show an effect from 20 examples.

## Teaching taste: DPO
Sometimes you can't write the perfect answer, but you can say which of two is better. **DPO** learns from such pairs: the same question, one answer chosen and one rejected. It is often used after the normal training, for tone and for being careful.

## Was it worth it?
Compare honestly, on the 10% you put aside:

@art graph
{"nodes":["Test questions","Old model + good prompt","New model + short prompt","Which one wins, without names?","Keep the simpler one, unless the gain is clear"],"links":[[0,1,""],[0,2,""],[1,3,""],[2,3,""],[3,4,""]]}
Give the old model your *best* prompt. Otherwise you are only proving that your prompt was bad.
@end

And remember the work that follows. When a better base model comes out next year, your adapter doesn't fit it. Keep the examples safe, because they are the part that lasts.

::: remember
Prompt, then RAG, then tuning. Tuning teaches habits and not facts. Good examples matter more than any setting. Test the old skills too.
:::

### A "stupid" question: how many examples do I need?
Often a few hundred really good ones are enough. A thousand sloppy ones teach it to be sloppy, very thoroughly. Read each one as if you had to sign it.

## Check yourself
::: ask Why is LoRA so much cheaper than full training?
Only two thin tables next to each large one are trained, often below 1% of the numbers. The rest stays frozen, so it needs far less memory and the result is a small file.
:::
::: ask A shop wants the bot to know today's prices. Fine-tune?
No. Prices change, and tuning learns facts badly. Let it look them up, with a tool or with RAG.
:::
::: ask Why did the model say “Namaste!” to the question about France?
All its examples had that start, so it learned it as a general habit. Examples of other kinds of questions would have shown it where the habit ends.
:::
