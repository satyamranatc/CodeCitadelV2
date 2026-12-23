# Words Become Numbers
> How a model cuts text into tokens, why Hindi can cost more than English, and how embeddings turn a word into a place on a map of meaning.
---
## Why numbers at all?
A computer chip can add and multiply. It can't read. So before a model can do anything with your sentence, the sentence has to become numbers, and the numbers have to keep some of the meaning.

That takes two steps.

@art graph
{"nodes":["I love biryani","Tokens: I, love, bir, y, ani","Numbers: 40, 3047, 3742, 88, 3048","A long list of numbers for each, its meaning"],"links":[[0,1,"cut"],[1,2,"look up"],[2,3,"embed"]]}
First cut, then look up, then give each piece a meaning.
@end

## Tokens: the pieces a model reads
A **token** is the smallest piece of text a model works with. It may be a whole word, a part of a word, a space with a word, or a comma.

@art tokens
{"lines":[{"items":[["I",40],[" love",3047],[" unbelievable",83614],[" bir",3742],["y",88],["ani",3048],[" from",591],[" Ind",2761],["ore",510]]}]}
Really cut by o200k, a tokenizer used by OpenAI's models. A dot shows that the space belongs to the piece. “unbelievable” is one token, and “biryani” takes three.
@end

Common words get a token of their own. Rare words are built from parts, like a name spelled out on the phone.

### Why not simply use words?
| If we cut by | What goes wrong |
|---|---|
| Whole words | There are millions, and a new word or a typing mistake has no number |
| Single letters | Few numbers are needed, but every sentence becomes very long and slow |
| **Parts of words** | Common words stay short, and any new word can still be spelled |

Parts of words win. Such a list of parts is the model's **vocabulary**. The one above has about 200,000 entries.

## How the parts are chosen
The usual method is **BPE**, byte pair encoding. The idea is charming: begin with letters, find the two neighbours that appear together most often, glue them, and repeat.

@art flow
{"items":[["Begin with letters","l o w,  l o w e r,  l o w e s t"],["Find the commonest pair","l and o stand together three times"],["Glue them","lo w,  lo w e r,  lo w e s t"],["Do it again","lo and w make low"],["Stop when the list is big enough","low,  low e r,  low e s t"]]}
Nobody tells it that “low” is a word. It shows up by being common.
@end

Here it is, working:

```run
from collections import Counter

words = [list("low"), list("lower"), list("lowest"), list("newest"), list("widest")]
for step in range(1, 6):
    pairs = Counter()
    for w in words:
        pairs.update(zip(w, w[1:]))
    (a, b), times = pairs.most_common(1)[0]
    for w in words:
        i = 0
        while i < len(w) - 1:
            if w[i] == a and w[i + 1] == b:
                w[i:i + 2] = [a + b]
            i += 1
    print(f"{step}. glue {a!r} + {b!r} (seen {times} times) -> {[' '.join(w) for w in words]}")
```

Watch “est” appear on its own. The machine found a useful ending without knowing any grammar.

## Things tokens explain
Many odd habits of chatbots come from tokens, not from stupidity.

@art tokens
{"lines":[{"name":"strawberry","items":[["st",302],["raw",1618],["berry",19772]]},{"name":"12345678","items":[["123",7633],["456",19354],["78",4388]]},{"name":"I am learning to code","items":[["I",40],[" am",939],[" learning",7524],[" to",316],[" code",3490]]},{"name":"The same in Hindi","items":[["मैं",94117],[" को",4045],["ड",3871],[" सीख",165817],[" रहा",22605],[" हूँ",83835]]}]}
The model never sees the letters of “strawberry”. It sees three numbers.
@end

- **Counting letters is hard.** Ask how many r's are in “strawberry”, and it must remember how each piece is spelled.
- **Long sums are hard.** 12345678 is cut into 123, 456 and 78, which is an awkward way to add.
- **Price and speed.** You pay for tokens, not words. In English one token is about four letters, so 100 tokens are about 75 words.
- **Languages differ.** Hindi here needs one more token than English. With older tokenizers it often needed three or four times as many.

::: try Guess which has more tokens: “hello” or “ hello” with a space in front. Then think about why.
Both are one token, but two *different* ones: 24912 and 40617. The space belongs to the word, so a stray space at the end of a prompt can change what comes next.
:::

## Embeddings: meaning as a place
A token number such as 3047 is only a name, like a roll number. Roll number 12 isn't “more” than roll number 11, and it tells you nothing about the student.

So every token gets a long list of numbers that describes it. That list is an **embedding**. Words used in the same way get similar lists.

@art heat
{"side":"","cols":["animal","size","wheels","food"],"rows":["cat","dog","bus","mango"],"cells":[[0.95,0.2,0.02,0.05],[0.96,0.35,0.02,0.04],[0.03,0.9,0.98,0.01],[0.04,0.1,0.01,0.97]]}
An invented example with four columns we can name. Cat and dog have nearly the same row, so they are close in meaning.
@end

In a real model there are hundreds or thousands of columns, and they have no names. Nobody chose them. The model found them while learning to predict text.

If each list is a place, then meaning becomes **distance**:

@art map
{"points":[["cat",64,60,0],["dog",112,44,0],["tiger",60,112,0],["car",262,52,1],["bus",314,78,1],["train",270,112,1],["samosa",96,196,2],["biryani",158,186,2],["pizza",126,232,2],["happy",286,186,3],["sad",318,222,3],["angry",246,222,3]],"h":262}
The real map has hundreds of directions. This is a sketch on flat paper: things that are used alike live near each other.
@end

::: class
It's like seating at a wedding. Nobody measures anyone. But cousins sit together, office friends sit together, and by seeing where a stranger sits you can guess how they know the couple.
:::

Notice that *happy* and *sad* are neighbours. Their meanings are opposite, but you use them in the same kind of sentence: “I feel ___ today.” Embeddings are about use, and that surprises many people.

## Measuring how close two meanings are
The usual measure is **cosine similarity**. It looks at the angle between two lists. The same direction gives 1. Nothing in common gives about 0.

```run
from math import sqrt

def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot / (sqrt(sum(x * x for x in a)) * sqrt(sum(y * y for y in b)))

cat, dog, bus = [0.95, 0.2, 0.02, 0.05], [0.96, 0.35, 0.02, 0.04], [0.03, 0.9, 0.98, 0.01]
print("cat and dog:", round(cosine(cat, dog), 2))
print("cat and bus:", round(cosine(cat, bus), 2))
```

These are the scores of a real small model, which gives every word 384 numbers:

@art heat
{"side":"","cols":["cat","dog","car","bus","rice","bread"],"rows":["cat","dog","car","bus","rice","bread"],"cells":[[1,0.66,0.46,0.29,0.31,0.38],[0.66,1,0.48,0.32,0.32,0.34],[0.46,0.48,1,0.5,0.33,0.38],[0.29,0.32,0.5,1,0.27,0.22],[0.31,0.32,0.33,0.27,1,0.47],[0.38,0.34,0.38,0.22,0.47,1]]}
Measured with all-MiniLM-L6-v2. Each word is closest to its own kind: cat to dog, car to bus, rice to bread.
@end

::: mistake
There is no fixed score that means “similar”. Here 0.50 is a strong match for car and bus. Another model may give 0.80 to things that have nothing to do with each other. Compare scores with each other, inside one model, and never across two.
:::

## Word order
Once words are lists of numbers, one thing is lost. “Dog bites man” and “man bites dog” contain the same three lists.

So the model also marks each token's **position**. Newer models use a method called **RoPE**, which turns each list by a small angle, a little more for every place further along. Two words can then tell how far apart they are.

@art graph
{"nodes":["The token's meaning","Its place in the sentence","What enters the first layer"],"links":[[0,2,""],[1,2,""]]}
Meaning says who you are. Position says where you stand.
@end

::: remember
Token: a piece of text with a number. Embedding: the list of numbers that says what it means. Close lists, close meaning.
:::

### A "stupid" question: why can't it count the letters in a word properly?
Because it doesn't see any letters! "Strawberry" arrives as two or three pieces with numbers on them. It's like being asked how many bricks are in a wall that you only know from its name.

## Check yourself
::: ask Why do models use parts of words instead of whole words?
A list of whole words would be endless and would fail on new words and typing mistakes. Parts keep common words short and can still spell anything.
:::
::: ask A student says: “Token 500 is more important than token 20.” What would you tell them?
The number is only a name in a list. It has no size or rank. The meaning is in the embedding that the number points to.
:::
::: try Change the numbers of `dog` in the cosine example until it is closer to `bus` than to `cat`.
Raise its second and third numbers, size and wheels, and lower the first. You have just moved a word across the map.
:::
