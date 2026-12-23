# What Generative AI Is
> What generative AI does, how it differs from the AI before it, how it came about, and the main kinds of model behind text, pictures and sound.
---
## A machine that makes things
Most software gives back what somebody put in. You search a phone book, and it finds the number that was typed there years ago.

Generative AI is different. Ask it for a birthday poem about your dog Bruno, and it writes one that did not exist a minute ago. It **generates**: text, code, pictures, speech, music or video.

It does this by learning patterns from a huge number of examples, then using those patterns to make something new that fits your request.

::: class
Think of a cook who has tasted ten thousand dishes. You say “something sweet, with mango, no milk.” The cook doesn't open a recipe book. They know what usually goes well together, so they make a dish nobody has written down. Sometimes it's wonderful. Sometimes it's strange. They are never reading, they are always making.
:::

Keep that last line in mind. It explains both why this technology is useful and why it can be confidently wrong.

## Judging and making
Before 2020, most AI you met was a **judge**. It looked at something and put a label on it: spam or not spam, cat or dog, will this customer leave or stay.

Generative AI is a **maker**.

@art compare
{"left":{"title":"AI that judges","sub":"Discriminative AI","points":["Question: which box does this belong in?","Gives a label or a number","Spam filter, face unlock, loan risk","Easy to mark: right or wrong"]},"right":{"title":"AI that makes","sub":"Generative AI","points":["Question: what would fit here?","Gives new text, pictures, sound or code","ChatGPT, Gemini, Claude, image tools","Hard to mark: many answers can be good"]}}
A judge needs to know the difference between cats and dogs. A maker must know enough to draw one.
@end

Both are still in use, often in the same app. A bank may use a judge to spot a suspicious payment, and a maker to write the message that explains it to you.

::: ask Your email app marks a mail as spam, and also suggests a reply. Which one is generative?
The suggested reply. Marking spam only chooses between two labels. Writing a reply makes new text.
:::

## Where it sits in the AI family
These words get mixed up in every interview, so fix the picture once. Each one lives inside the one before it.

@art rings
{"items":[["Artificial intelligence","Any machine doing something that seems to need thinking. Even a chess program with fixed rules."],["Machine learning","It learns rules from examples. Nobody types them in."],["Deep learning","Machine learning with neural networks that have many layers."],["Generative AI","Deep learning that makes new things."],["LLMs","Generative AI for language."]]}
Every LLM is AI, but most AI is not an LLM.
@end

**LLM** stands for **large language model**. It is the part behind ChatGPT, Gemini and Claude, and most of these notes are about it.

## How we got here
Teaching a machine to write took about seventy years. The important turns are few.

@art years
{"items":[["1966","ELIZA","A program that chatted by matching words to fixed replies. It understood nothing, and people still opened their hearts to it."],["1997","LSTM","A network that reads word by word and has a better memory than the ones before."],["2014","GANs and attention","One network learns to fake pictures while another catches it. Attention lets a translator look back at the right word."],["2017","The transformer","A paper called Attention Is All You Need drops word-by-word reading."],["2020","GPT-3 and diffusion","A very large model can do tasks it was only shown in the prompt. Pictures begin to come out of noise."],["2022","ChatGPT and Stable Diffusion","Everyone can use it. No code needed."],["2023 on","Models that see, hear, reason and act","One model handles text and pictures, thinks before it answers, and uses tools."]]}
The big jump in 2017 was a new way of reading, not a bigger computer.
@end

### Why older models got stuck
Models before 2017, called **RNNs**, read one word at a time and carried a single small memory along. Two problems followed. By the end of a long paragraph the beginning had faded. And word 50 had to wait for word 49, so thousands of processors stood idle.

The **transformer** reads all the words together, and any word can look straight at any other.

```run
for words in [10, 100, 1000, 10000]:
    print(f"{words:>6} words | step by step: {words - 1:>5} handovers | transformer: 1 look")
```

In a children's game of whispers, a message passed through a thousand people comes out broken. One look has nothing to lose on the way. Chapter 3 opens this idea fully.

## How a chatbot answers, in one picture
You type a question and press Enter. Here is the whole machine. The next chapters take it apart, one box at a time.

@art graph
{"nodes":["Your words","Cut into tokens","Turned into lists of numbers","Many layers of attention","A score for every possible next token","Pick one, add it to the text","The finished answer"],"links":[[0,1,""],[1,2,""],[2,3,""],[3,4,""],[4,5,""],[5,2,"again, for each token"],[5,6,"until it says stop"]]}
The loop on the side is the important part. The model only ever writes the next small piece.
@end

That is why you see the answer appear bit by bit. It isn't a typing effect. The end of the sentence really does not exist yet.

You can build a tiny version yourself. This one learns only which word followed which in four sentences:

```run
import random
from collections import defaultdict

text = "the rain in indore is soft . the tea in indore is hot . the rain is loud . the tea is sweet ."
after = defaultdict(list)
words = text.split()
for a, b in zip(words, words[1:]):
    after[a].append(b)

print("After 'is' I have seen:", after["is"])
random.seed(7)
word, line = "the", ["the"]
while word != "." and len(line) < 12:
    word = random.choice(after[word])
    line.append(word)
print(" ".join(line))
```

It makes a sentence by always asking “what came after this?” A real LLM asks the same question. The difference is that it looks at everything written so far instead of one word, and it learned from trillions of words instead of twenty.

::: mistake
“It searches the internet and copies the answer.” By default it doesn't search at all. It writes from patterns stored in its numbers. Some chat apps add a search tool on top, and then they usually show links. If there is no link, treat it as memory, and memory can be wrong.
:::

## The main kinds of generative model
Text, pictures and sound need different tricks. You will meet four families.

@art family
{"items":[["Autoregressive","Writes one piece after another","It finishes your sentence, then finishes that one, and so on.","GPT, Gemini, Claude, Llama"],["Diffusion","Clears away noise","It starts from static, like an old TV, and cleans a little at a time until a picture appears.","Stable Diffusion, Imagen, Flux"],["GAN","A forger and a detective","One makes fakes, the other catches them. Both get better. Fast, but hard to train.","StyleGAN"],["VAE","Squeeze and open","It squeezes a picture into a few numbers and opens it again. Often a helper inside diffusion.","The encoder in Stable Diffusion"]]}
Text models mostly write in order. Picture models mostly clean up noise. Many new models mix the two.
@end

Chapter 9 shows how the picture and sound models work. Until then we stay with language, because agents, search and most apps are built on it.

## What it is good and bad at
The model is trained to produce what is *likely*, and likely is not the same as true.

| Good at | Weak at |
|---|---|
| Rewriting, shortening, translating | Facts that are rare, private or new |
| Explaining an idea at your level | Exact arithmetic without a tool |
| Drafting code, letters and lesson plans | Knowing when it doesn't know |
| Pulling facts out of text you give it | Counting letters and long lists |
| Giving ten ideas when you have none | Taking responsibility for the result |

When it states something false as if it were a fact, we call it a **hallucination**. It isn't lying, because lying needs knowing the truth. It filled the gap with something that sounded right.

::: remember
It predicts what is likely, one piece at a time. So use it where you can check the answer, or where you gave it the facts.
:::

### A "stupid" question: does it copy from the internet?
Mostly not. It has read so much that it knows what usually comes next, and it writes anew each time. Sometimes it does repeat something famous word for word, though, and that's why rights are a real question.

## Check yourself
::: ask What is the difference between generative and discriminative AI? Give one example of each.
Discriminative AI chooses a label or number for something that exists, such as a spam filter. Generative AI makes new content, such as a chatbot writing a reply.
:::
::: ask Why did transformers replace RNNs?
An RNN reads in order, so it is slow to train and forgets the start of a long text. A transformer reads all the words together and lets any word look directly at any other.
:::
::: try Add two sentences of your own to the little word machine above and run it again. Then look up what it has seen after one of your words.
The more sentences you add, the more choices each word has, and the less it repeats its lessons. That is the idea of training data in miniature.
:::
