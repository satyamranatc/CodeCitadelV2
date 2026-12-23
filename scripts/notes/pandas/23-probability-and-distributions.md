# Probability and Distributions
part: Statistics
> Dice, bell curves, and why the average of many is so reliable, by trying it out instead of with formulas.
---
## The astrologer and the coin
An astrologer says: "I can tell whether your child will be a boy or a girl. If I'm wrong, you get your money back." He tosses a coin. In half of the cases he's right. In the other half he pays back. He lives well on that.

He isn't clever. He only knows *probability*, and his customers don't. After this chapter you'll no longer fall for things like that, and there are more of them than you think.

## Just try it out
You can calculate probability with formulas. Or you let the computer toss a coin 100,000 times:

```run
rng = np.random.default_rng(9)
for n in [10, 100, 10_000, 1_000_000]:
    print(f"{n:>9,} tosses: {rng.integers(0, 2, n).mean():.3f} heads")
```

With ten tosses it's anything at all. With a million it's nearly exactly one half. It's called the **law of large numbers**: many repeats show the truth. And the reverse is just as important: *few* repeats lie.

`default_rng(9)` with a number gives the same "chance" every time. So others can check your result.

## Independent, or not?
"Five times tails in a row. Now it has to be heads!" No. The coin has no memory.

```run
rng = np.random.default_rng(2)
t = rng.integers(0, 2, 1_000_000)
five = (t[:-5] + t[1:-4] + t[2:-3] + t[3:-2] + t[4:-1]) == 0
print(f"After five tails, heads comes in {t[5:][five].mean():.3f} of all cases")
```

But the weather *does* have a memory: after a rainy day, rain is more likely. Always ask: does the one know about the other?

- **Both, independent:** multiply. Twice six: 1/6 × 1/6 = 1/36.
- **One of them, not both at once:** add. A one or a two: 1/6 + 1/6 = 1/3.
- **At least once:** take the detour. 1 minus "never". At least one six in four throws: 1 - (5/6)⁴ ≈ 52 percent.

## Shapes that keep coming back
If you draw all possible values and how often they come, you get a **distribution**. Most things in the world look like one of a few:

```run
#: Four small charts of shapes: flat for a die, a bell for body height, a leaning hill for waiting time, and bars for hits out of ten
rng = np.random.default_rng(3)
fig, axes = plt.subplots(2, 2, figsize=(8, 5))
axes[0, 0].hist(rng.integers(1, 7, 10_000), bins=np.arange(0.5, 7.5), edgecolor="white"); axes[0, 0].set_title("Even: a die")
axes[0, 1].hist(rng.normal(165, 7, 10_000), bins=40); axes[0, 1].set_title("Normal: height in cm")
axes[1, 0].hist(rng.exponential(5, 10_000), bins=40); axes[1, 0].set_title("Exponential: minutes to the next guest")
axes[1, 1].hist(rng.binomial(10, 0.3, 10_000), bins=np.arange(-0.5, 11.5), edgecolor="white"); axes[1, 1].set_title("Binomial: hits in ten tries at 30 %")
for ax in axes.flat: ax.set_yticks([])
fig.tight_layout()
plt.show()
```

| Shape | Arises when | Example |
|---|---|---|
| Even (uniform) | Everything's equally likely | Dice, lottery |
| **Normal** (bell) | Many small influences add up | Height, measuring errors |
| Binomial | Yes or no, several times | How many of 100 visitors buy? |
| Poisson | Counting in a time span | Calls per hour |
| Exponential | Waiting for the next one | Minutes until the next guest |

## The bell, and its three numbers
```run
rng = np.random.default_rng(4)
h = rng.normal(165, 7, 1_000_000)
for k in [1, 2, 3]:
    print(f"within {k} standard deviations: {((h > 165 - 7 * k) & (h < 165 + 7 * k)).mean():.1%}")
```

**68, 95, 99.7.** Learn these three. Average 165 cm, standard deviation 7: 95 percent are between 151 and 179. If somebody's 195, that's more than four away, so really rare.

How many steps away something is, is called the **z-score**: `(value - mean) / std`. With it you can compare apples and pears: 80 in maths (class average 60, spread 10) is z = 2. 90 in Hindi (average 85, spread 5) is z = 1. So maths was the greater achievement.

## The most beautiful thing in statistics
Waiting times aren't a bell. They lean. But now don't take single guests. Take the *average of 30 guests*, and do that a thousand times:

```run
#: Left a leaning hill of single waiting times. Right the averages of thirty guests each: a narrow, even bell
rng = np.random.default_rng(5)
averages = [rng.choice(year["wait"], 30).mean() for _ in range(3000)]
fig, (a, b) = plt.subplots(1, 2, figsize=(8, 3.4), sharex=True)
a.hist(year["wait"], bins=40); a.set_title("Single guests: it leans")
b.hist(averages, bins=40, color="#10b981"); b.set_title("Averages of 30: a bell")
for ax in (a, b): ax.set_yticks([]); ax.set_xlabel("Minutes")
fig.tight_layout()
plt.show()
```

From something crooked comes a bell. *Always*, whatever you start with, as long as you average enough. It's called the **central limit theorem**. Because of it, you can say something about a whole country from 1,000 people. All the tests in the next chapter stand on it.

And the bell becomes *narrower* the more you average, but slowly: four times as many people make it only twice as exact.

::: class
Taste one spoon of dal, and you know how the pot tastes. It doesn't matter how *large* the pot is. It only matters whether you stirred first.
:::

::: mistake
Taking everything for a bell. Income, followers, sales per customer have a long tail: a few have enormously much. There the average describes nobody, and "three standard deviations" is worthless. Draw it before you calculate with it.
:::

### A "stupid" question: a 30 percent chance of rain, what does that mean? It either rains or it doesn't!
It means: on 100 days when the sky looked like this, it rained on 30. For the *one* tomorrow, nobody knows. A forecast of 30 percent isn't wrong when it rains. It's wrong if it rains on 60 of 100 such days.

## Check yourself
::: ask Ten times tails. How likely is heads now?
One half. The coin has no memory.
:::
::: ask What do 68, 95 and 99.7 mean?
That share of the values lies within one, two and three standard deviations of the mean, for a normal distribution.
:::
::: ask How do you calculate "at least one"?
One minus the chance of "not one at all".
:::
::: ask Interview: explain the central limit theorem simply.
If you take many samples and look at their averages, these are distributed like a bell, even if the original data isn't. That's why we can judge from a sample how sure an average is.
:::
::: try In a room are 23 people. How likely is it that two share a birthday? Guess first, then let NumPy try it 20,000 times.
Nearly nobody guesses right. That's exactly why we try it out.
:::

::: remember
Many repeats show the truth, few lie. Draw the shape first. And a spoon is enough, if you've stirred.
:::
