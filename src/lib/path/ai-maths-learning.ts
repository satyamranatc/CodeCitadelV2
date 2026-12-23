import { ask, scene, type Level } from "./types";
import type { Point } from "./maths";

/** Levels 1 to 3 of The Maths of AI: a line, how it learns, and more than one input. */
const FARES: Point[] = [[1, 35], [2, 50], [3, 65], [4, 80]];
export const LEARNING: Level[] = [
  { name: "A machine that guesses", goal: "How a rule with two numbers can predict, and how we measure how wrong it is.", art: "target", chapters: [
    { slug: "first-prediction", title: "The auto fare", hook: "No meter, four old receipts, and one question.", steps: [
      scene("What will the ride cost?", `Kabir is new in Indore. The meter in the auto is broken, and he wants to go 5 km. What will he pay?

He asks nobody. He takes four old receipts out of his pocket. 1 km was ₹35, 2 km was ₹50, 3 km was ₹65 and 4 km was ₹80.

Stop for a moment. What would you say for 5 km? And how did you find it?`),
      scene("You found a rule", `Each extra kilometre costs ₹15 more. So 5 km is 80 + 15, which is ₹95.

You didn't look the answer up. Nobody had written it down. You found the *rule* behind the numbers, and used it on a case you had never seen. That is exactly what a machine does when it "learns".`, { v: "work", rows: [["From 1 km to 2 km", "50 − 35", "15", "Look at the change first."], ["From 2 km to 3 km", "65 − 50", "15", "The same again. So it isn't chance."], ["What would 0 km cost?", "35 − 15", "20", "Go one step back. ₹20 only for sitting down."], ["So 5 km costs", "15 × 5 + 20", "95", "The rule, used on a new ride."]] }, "Learning means: find the rule in the examples, then use it on something new."),
      scene("A function is a small machine", `Write the rule down: fare = 15 × km + 20. Something goes in, something comes out, and the same input always gives the same output. In maths that is called a *function*.

People write it short: f(x) = 15x + 20. The *x* is only a name for "whatever goes in". 15x means 15 times x. Read f(x) as "f of x": what the machine f makes out of x.`, { v: "cards", items: [["f(2)", "15 × 2 + 20 = 50. What a ride of 2 km costs."], ["f(0)", "15 × 0 + 20 = 20. The part you pay before the wheels turn."], ["f(10)", "15 × 10 + 20 = 170. No receipt said that."], ["x", "A *variable*: an empty seat for a number."]] }),
      scene("Four words you'll need all the time", `Every AI model, from Kabir's rule to a chatbot, has these four things. Guess each one for the auto fare.`, { v: "cards", items: [["Input", "What we know: the distance in km. Written x."], ["Output, or prediction", "What the model says: the fare. Written ŷ, read \"y hat\". The hat means: only a guess."], ["Parameters", "The numbers inside the rule: 15 and 20. These are what the machine learns."], ["Target", "What was really paid. Written y, without a hat."]] }, "Inputs come from the world. Parameters are found by learning."),
      ask("In fare = 15 × km + 20, which numbers are the parameters?", ["15 and 20", "The km", "The fare", "All the receipts"], "The km is the input and the fare is the output. 15 and 20 stay in the rule, and they are what learning looks for."),
      scene("A model is a simplification", `Kabir's rule ignores rain, traffic and the driver's mood. That's fine. A *mathematical model* is a simple stand-in for something complicated, like a map for a city.

A map as big as the city would be exact, and useless. The question is never "Is it true?" but "Is it good enough for what I need?"`, undefined, "A model leaves things out on purpose."),
      scene("The same rule in Python", `Here is the whole first model. \`def\` gives the rule a name, and \`return\` says what comes out.`, { v: "code", code: `def fare(km):
    return 15 * km + 20

for km in [1, 4, 5]:
    print(km, "km costs", fare(km))`, out: `1 km costs 35
4 km costs 80
5 km costs 95`, task: "Another city charges 12 per km and 30 to start. Write that rule and print the fare for 6 km.", answer: `def fare(km):
    return 12 * km + 30

print(fare(6))`, prints: "102" }),
    ], test: [
      ask("A rule says f(x) = 4x + 3. What is f(5)?", ["23", "12", "27", "4x + 8"], "4 times 5 is 20, and 3 more is 23."),
      ask("What does the hat in ŷ tell you?", ["The value is a prediction, not the real one", "The value was measured, but only roughly, so take care", "The value is the average", "The value is always too high"], "y is what really happened, ŷ is what the model said."),
      ask("Rides of 1, 2 and 3 km cost ₹30, ₹42 and ₹54. What will 5 km cost?", ["₹78", "₹66", "₹90", "₹60"], "₹12 for each km, and ₹18 to start: 12 × 5 + 18 = 78."),
      ask("Which part of a model is found by learning?", ["The parameters", "The inputs", "The targets", "The number of examples"], "Inputs and targets are given. The parameters are adjusted until the rule fits."),
      ask("Why is it fine that Kabir's rule ignores the traffic?", ["A model only has to be good enough for its purpose", "Traffic can only be used once the model has learned to see", "Computers can't store traffic", "Functions allow only one letter"], "Every model leaves things out. If traffic turned out to matter a lot, he could add it as another input."),
    ] },
    { slug: "a-line", title: "The rule as a picture", hook: "Two numbers decide where a line goes. Your hands decide the numbers.", steps: [
      scene("Numbers become places", `A long list of numbers says little. A picture says it at once. So give each ride a place: go right for the distance, up for the fare.

That sheet is the *coordinate plane*. The ride of 3 km for ₹65 becomes one point, written (3, 65). First right, then up.

Do it for all four receipts, and something shows that the list was hiding: they stand in a straight line.`, { v: "cards", items: [["(3, 65)", "3 to the right, 65 up. A ride of 3 km for ₹65."], ["(0, 20)", "On the upright line itself. No distance, ₹20."], ["x-axis", "The flat line. The input lives there."], ["y-axis", "The upright line. The output lives there."]] }),
      scene("Two knobs", `Every straight line is y = wx + b. The *weight* w says how steep it is: how much y grows when x grows by 1. The *bias* b says where it starts, at x = 0.

At school they were called m and c. In AI they are called w and b, because a weight says how heavily an input counts.

Turn the two knobs until the line goes through all four rides. The red dashes show how far it misses.`, { v: "fit", points: FARES, x: "km", y: "₹", start: [5, 40], w: [0, 30, 0.5], b: [0, 60, 1], goal: 0.5 }, "w tilts the line, b lifts it."),
      ask("You make w bigger and leave b alone. What happens to the line?", ["It gets steeper and still starts at the same height", "It moves up without tilting", "It moves to the right", "It bends"], "b fixes the height at x = 0. w is the climb for each step to the right."),
      scene("Read a line backwards", `Someone gives you two points and asks for the rule. The slope is the *rise* divided by the *run*: how far up, for how far to the right.

Take (2, 50) and (4, 80).`, { v: "work", rows: [["Rise", "80 − 50", "30", "How much higher the second point is."], ["Run", "4 − 2", "2", "How much further right."], ["Slope w", "30 ÷ 2", "15", "₹15 for each km."], ["Bias b", "50 − 15 × 2", "20", "Take away what the 2 km cost, and the start is left."]] }, "Slope = rise ÷ run. Keep this one. Half of deep learning is about slopes."),
      scene("Real life isn't that tidy", `Four rides on one perfect line: that happens only in books. In truth one driver rounds up, and another takes the long way.

Now no line goes through all points. Try it. Every line misses something, and still some lines are clearly better than others. Which one is *best*? For that we need a way to measure.`, { v: "fit", points: [[1, 38], [2, 46], [3, 70], [4, 76], [5, 99], [6, 106]], x: "km", y: "₹", start: [5, 40], w: [0, 30, 0.5], b: [0, 60, 1], goal: 16 }),
      ask("Why do we need a measure for \"how good is this line\"?", ["With real data no line hits every point, so we must compare", "Because the computer can't draw lines", "So that every line becomes perfect", "Because w and b are always equal"], "When every line misses something, only a number can say which one misses least."),
    ], test: [
      ask("A line goes through (1, 10) and (3, 18). What is its slope?", ["4", "8", "2", "9"], "Up 8, right 2, and 8 divided by 2 is 4."),
      ask("That same line: what is its bias?", ["6", "10", "4", "0"], "At x = 1 it is 10. One step back takes away 4, so it starts at 6."),
      ask("A model has w = 0. What does it predict?", ["The same number b for every input", "The average of all the targets that it was trained on", "Nothing at all", "The input itself"], "0 times x is 0, so only b is left. The input no longer counts."),
      ask("What does a negative weight mean?", ["When the input grows, the prediction falls", "The input matters less than all the other inputs of the model", "The prediction is always below zero", "The input is negative"], "Think of the age of a phone and its price."),
      ask("In y = wx + b, which part is the prediction at x = 0?", ["b", "w", "wx", "x"], "wx disappears when x is 0."),
    ] },
    { slug: "how-wrong", title: "How wrong are we?", hook: "Before a machine can get better, it has to know how bad it is.", steps: [
      scene("The child who throws a ball", `A child throws a ball at a bottle. It lands too far to the left. The next throw goes further right. She learns, because she sees by *how much* she missed.

If you only told her "wrong", again and again, she would never hit it. A machine is the same. It needs its mistake as a number.`),
      scene("The error of one ride", `Let the machine start with a poor guess: w = 10 and b = 20. For each ride, take the prediction minus the real fare. That's the *error*.

Below zero means it guessed too low.`, { v: "work", rows: [["1 km, really ₹35", "10 × 1 + 20 − 35", "−5"], ["2 km, really ₹50", "10 × 2 + 20 − 50", "−10"], ["3 km, really ₹65", "10 × 3 + 20 − 65", "−15"], ["4 km, really ₹80", "10 × 4 + 20 − 80", "−20", "The further the ride, the worse it gets. A hint that the weight is too small."]] }),
      scene("Why not just add them up?", `Imagine one guess is 10 too high and the next is 10 too low. Add them: 10 + (−10) = 0. "No mistake at all!" That can't be right.

So we *square* each error, which means: multiply it by itself. Two good things happen. Minus signs disappear, because (−10) × (−10) = 100. And big mistakes hurt much more than small ones.`, { v: "cards", items: [["Error 1", "Squared: 1. Never mind."], ["Error −10", "Squared: 100. A minus is no excuse."], ["Error 20", "Squared: 400. Twice as wrong as 10, but four times the punishment."], ["Errors +10 and −10", "Added: 0. Squared, then added: 200."]] }),
      scene("One number for everything", `Square every error, add them and divide by how many there are. That's the *mean squared error*, or MSE. "Mean" is just another word for average.

Written down: L = (1/n) × Σ(ŷ − y)². Don't let the Σ frighten you. It's the Greek letter S, for "sum", and only says: do this for every example and add it all up. n is the number of examples.`, { v: "work", rows: [["Square them", "", "25, 100, 225, 400", "The errors were −5, −10, −15 and −20."], ["Add them", "25 + 100 + 225 + 400", "750"], ["Divide by the 4 rides", "750 ÷ 4", "187.5", "This is the loss of the rule w = 10, b = 20."], ["The good rule, w = 15 and b = 20", "(0 + 0 + 0 + 0) ÷ 4", "0", "It can't get lower than this."]] }, "The loss is one number that says how wrong the whole model is. Learning means making it small."),
      ask("Two models have the errors (3, −3) and (0, 5). Which one has the smaller MSE?", ["The first: 9 against 12.5", "The second: 5 against 6", "Both are equal", "The first, because its errors add up to 0"], "(9 + 9) ÷ 2 = 9, and (0 + 25) ÷ 2 = 12.5. One big mistake costs more than two small ones."),
      scene("Loss and cost", `You'll meet two words. The *loss* is often the mistake on one example, and the *cost* the average over all of them. Many people use loss for both, and so will we.

Here it is in Python. Nothing hidden, only a loop.`, { v: "code", code: `rides = [(1, 35), (2, 50), (3, 65), (4, 80)]

def mse(w, b):
    total = 0
    for km, real in rides:
        guess = w * km + b
        total += (guess - real) ** 2
    return total / len(rides)

print(mse(10, 20))
print(mse(15, 20))
print(mse(20, 5))`, out: `187.5
0.0
37.5`, task: "Add a fifth ride of 10 km for ₹500, by a driver who cheated. Print the MSE of the good rule, w = 15 and b = 20. What does one odd ride do to the loss?", answer: `rides = [(1, 35), (2, 50), (3, 65), (4, 80), (10, 500)]

def mse(w, b):
    total = 0
    for km, real in rides:
        total += (w * km + b - real) ** 2
    return total / len(rides)

print(mse(15, 20))`, prints: "21780.0" }),
    ], test: [
      ask("Predictions are 4 and 7, the real values 5 and 5. What is the MSE?", ["2.5", "1.5", "5", "3"], "Errors −1 and 2, squared 1 and 4, together 5, divided by 2 is 2.5."),
      ask("Why are the errors squared?", ["So that plus and minus can't cancel, and big errors count more", "So that small errors count more than the big ones, which are rare anyway", "Because the inputs are squared too", "To turn the line into a curve"], "Without squares, a model could be terribly wrong in both directions and look perfect."),
      ask("What does Σ mean?", ["Add up for all examples", "Multiply all examples", "Take the largest", "Divide by n"], "A big Greek S, for sum."),
      ask("The loss of a model is exactly 0. What does that say?", ["It hits every example it was measured on", "It will be right about every future ride", "It has no parameters", "Its predictions are all 0"], "Only about these examples. What it does with new ones is another question, and the next chapter."),
      ask("An error doubles from 3 to 6. Its squared error becomes:", ["Four times as big", "Twice as big", "The same", "Eight times as big"], "3 squared is 9, and 6 squared is 36."),
    ] },
    { slug: "by-heart", title: "Learning, or learning by heart?", hook: "The student with full marks at home, and none in the exam.", steps: [
      scene("Riya and Dev", `Riya and Dev study from the same ten sums. Riya looks for the idea behind them. Dev learns all ten answers by heart.

At home, Dev is faster and makes no mistakes. In the exam there are ten *new* sums. You know how it ends.

Machines can be a Riya or a Dev, and from their marks at home you can't tell which.`),
      scene("Keep some examples back", `So we do what teachers do: we don't show all questions. Most examples are for learning, the *training set*. A few are locked away, the *test set*. The machine never sees them while it learns.

The loss on the training set says how well it studied. The loss on the test set says whether it understood.`, { v: "order", items: ["Collect the examples and mix them", "Lock some of them away as a test set", "Learn only from the rest", "Measure the loss on the locked ones", "Trust that second number"] }, "Never test with what you trained on."),
      scene("Too stiff, just right, too free", `A straight line can't bend. A curve of a higher *degree* can: with x² it bends once, with x³ twice, and so on. More freedom, more knobs.

Give the curve more freedom, one step at a time, and watch both bars. The first one falls all the way. The second doesn't.`, { v: "curve" }, "When training loss falls but test loss rises, the machine is learning by heart."),
      scene("Two illnesses and their names", `Too little freedom is *underfitting*: the model is too simple even for the examples. Too much is *overfitting*: it learned the noise along with the rule.

A doctor asks for two numbers. What would you say here?`, { v: "cards", items: [["Training loss high, test loss high", "Underfitting. Give it more freedom or better inputs."], ["Training loss tiny, test loss high", "Overfitting. More examples, or less freedom."], ["Both low and close together", "Healthy."], ["Test loss lower than training loss", "Can be luck with a small test set. Look again with more examples."]] }),
      ask("A model has a training loss of 0.01 and a test loss of 40. What would help most?", ["More training examples or a simpler model", "Even more parameters", "Measuring on the training set only", "Training on the test set"], "It learned by heart. More variety makes that harder, and fewer knobs leave less room for it."),
      scene("Say it yourself", `You have a first level behind you. A small check that no test can do: open *Ask Aethria* at the top and explain, in your own words, how a machine can predict a fare. Use the words weight, bias and loss.

Ask it to tell you what is missing. If you get stuck in the middle, that's no shame. It's exactly the place to look at again.`, { v: "cards", items: [["What does the model do?", "It puts the input into a rule and gets a prediction."], ["What is inside the rule?", "Parameters: a weight and a bias."], ["How do we know it's bad?", "The loss: the mean of the squared errors."], ["What is still missing?", "How it finds better numbers by itself. That's level 2."]] }),
    ], test: [
      ask("What is the test set for?", ["To see how the model does on examples it never saw", "To train the model faster", "To give the model some extra examples when the loss gets stuck", "To choose the first weights"], "Only unseen examples show whether it found the rule."),
      ask("What is overfitting?", ["The model learned the noise of its examples too", "The model has too few parameters", "The data is too large for the computer", "The model was trained with too many examples for its size"], "It looks brilliant at home and fails outside."),
      ask("Both training loss and test loss are high. What is this?", ["Underfitting", "Overfitting", "A perfect model", "A test set that is too small"], "It can't even do the examples it saw."),
      ask("Eight points, and a curve with eight free numbers goes through all of them. Is that good news?", ["No, it can hit any eight points, even random ones", "Yes, a loss of 0 is always best", "Yes, a curve that hits every point has found the real rule", "No, a curve can't pass through points"], "With as many knobs as points, hitting them all proves nothing."),
      ask("Someone looks at the test loss after each change, and keeps what lowers it. What is wrong?", ["The test set slowly becomes part of the training", "Nothing, that is the correct way", "The loss can't be measured twice", "Nothing, as long as the test set is never shown to the model"], "That's why people keep a third part, the validation set, for such choices, and open the test set only once at the end."),
    ] },
  ] },
  { name: "How a machine learns", goal: "Slopes, gradients and the walk downhill that trains every network.", art: "tree", chapters: [
    { slug: "slope-at-a-point", title: "How steep is it here?", hook: "One question about a hill, and the biggest idea in calculus.", steps: [
      scene("Fog on the hill", `You stand on a hill in thick fog and want to go down to the village. You can't see the valley. But you can feel with your foot whether the ground falls to the left or to the right.

That's enough. Take a step down, feel again, take another. Sooner or later you're in the village.

The loss is that hill, and the machine stands in the fog. So it needs a foot: something that says how steep the ground is, right here.`),
      scene("A curve has no single slope", `For a line, the slope is rise ÷ run, and it's the same everywhere. For a curve like x² it changes from place to place: steep at the edges, flat at the bottom.

So how steep is it *at one point*? A trick: take a second point close by, draw the line through both, and move the second one closer and closer. Try it at x = 1.`, { v: "slope" }),
      scene("Closer and closer, with numbers", `We want the slope of x² at x = 3. Take a gap h, and do rise ÷ run.

The answers don't jump about. They creep towards one number. Where they're heading is called the *limit*.`, { v: "work", rows: [["Gap 1", "(4² − 3²) ÷ 1", "7"], ["Gap 0.1", "(3.1² − 3²) ÷ 0.1", "6.1"], ["Gap 0.01", "(3.01² − 3²) ÷ 0.01", "6.01"], ["Gap 0.001", "(3.001² − 3²) ÷ 0.001", "6.001"], ["Heading for", "2 × 3", "6", "Never quite there with a real gap, but there's no doubt where it goes."]] }, "The derivative is the slope a curve has at one point: the limit of rise ÷ run."),
      scene("Why is it always 2x?", `Let's not trust a few numbers. Do it with letters, for any x and any gap h.

(x + h)² means (x + h) × (x + h), which is x² + 2xh + h². Take away x², and 2xh + h² is left. That's the rise. Divide by the run h, and you get 2x + h. Now let h shrink to nothing: 2x.

So the slope of x² is 2x. At 3 it is 6, at 0 it is 0, at −2 it is −4: downhill.`, { v: "cards", items: [["Slope at x = 0", "0. Flat: the lowest point."], ["Slope at x = −2", "−4. Walking right, you go down."], ["Slope at x = 5", "10. Steep, and going up."], ["Written as", "f′(x) = 2x, or dy/dx = 2x. Read: a tiny change in y for a tiny change in x."]] }),
      ask("The slope of the loss at your weight is −8. Which way is down?", ["To the right: make the weight bigger", "To the left: make the weight smaller", "Nowhere, −8 is the lowest point", "You can't know from a slope"], "A negative slope means: go right and it falls. So the weight should grow."),
      scene("The few rules you need", `Nobody takes limits by hand each time. A handful of rules is enough for all of deep learning. In each one, n and c are fixed numbers.`, { v: "cards", items: [["xⁿ", "n × xⁿ⁻¹. So x³ becomes 3x²."], ["c × f(x)", "c × f′(x). A fixed factor just stays."], ["f(x) + g(x)", "f′(x) + g′(x). Each part for itself."], ["A fixed number, like 20", "0. It never changes, so it has no slope."], ["eˣ", "eˣ. It is its own slope. e is about 2.718."], ["ln(x)", "1 ÷ x. We'll meet it when chances come in."]] }),
      scene("Let the computer feel the ground", `When you're not sure about a derivative, do what your foot does: go a tiny bit to both sides and measure. Professionals check their code like this, and call it a *gradient check*.`, { v: "code", code: `def f(x):
    return x ** 2

def slope(f, x, h=0.0001):
    return (f(x + h) - f(x - h)) / (2 * h)

for x in [-2, 0, 3]:
    print(x, round(slope(f, x), 4), "rule says", 2 * x)`, out: `-2 -4.0 rule says -4
0 0.0 rule says 0
3 6.0 rule says 6`, task: "Find the slope of x³ + 2x at x = 2 with the rules, on paper. Then check it with `slope`.", answer: `def slope(f, x, h=0.0001):
    return (f(x + h) - f(x - h)) / (2 * h)

# rules: 3x^2 + 2, so 3 * 4 + 2 = 14
print(round(slope(lambda x: x ** 3 + 2 * x, 2), 4))`, prints: "14.0" }),
    ], test: [
      ask("What does a derivative tell you?", ["How steep the function is at one point", "How high the function is at one point, compared to zero", "The area under the function", "The average of the function"], "It's the slope at exactly that place."),
      ask("What is the derivative of 5x² + 3?", ["10x", "10x + 3", "5x", "7x"], "The 5 stays, x² becomes 2x, and the 3 never changes, so it adds nothing."),
      ask("What is the slope of x² at x = −3?", ["−6", "9", "6", "−9"], "The slope of x² is 2x, and 2 times −3 is −6."),
      ask("At the lowest point of a smooth valley, the slope is:", ["0", "Negative", "As large as possible", "1"], "Neither up nor down. That's how you know you've arrived."),
      ask("Why do we let the gap h shrink?", ["So that the line touches the curve at just one place", "So that both points move down to the lowest place of the curve", "Because large numbers are forbidden", "To make the slope 0"], "With a big gap you measure the average slope of a whole stretch."),
    ] },
    { slug: "downhill", title: "Walking downhill", hook: "One line of maths that trains every model you have heard of.", steps: [
      scene("From a feeling to a step", `The foot says: it falls to the right. How far do we step? When the ground is steep, we're far from the bottom, so take a big step. When it's nearly flat, go gently.

So the step should be as large as the slope, times some small number that we choose. And it goes *against* the slope, because the slope points uphill.`),
      scene("The line that does it all", `New weight = old weight − learning rate × slope.

In books: w ← w − η × dL/dw. The η is a Greek letter, read "eta". It's the *learning rate*, the small number we choose. This is called *gradient descent*: descend against the slope.

Here the loss is (w − 3)², so its slope is 2 × (w − 3). Take a few steps with 0.1, then try the other rates.`, { v: "descent", rates: [0.1, 0.45, 0.9, 1.1] }, "Always against the slope. Small rate: slow. Large rate: it jumps out of the valley."),
      scene("The same by hand", `Start at w = −1 with the learning rate 0.1. Do the first line yourself before you look at the second.`, { v: "work", rows: [["Slope at −1", "2 × (−1 − 3)", "−8", "It falls to the right."], ["Step 1", "−1 − 0.1 × (−8)", "−0.2", "Minus times minus is plus, so the weight grows."], ["Slope at −0.2", "2 × (−0.2 − 3)", "−6.4", "Less steep already."], ["Step 2", "−0.2 − 0.1 × (−6.4)", "0.44"], ["Loss at the start", "(−1 − 3)²", "16"], ["Loss now", "(0.44 − 3)²", "6.5536", "Two steps, and more than half of the loss is gone."]] }),
      ask("The loss gets bigger with every step. What do you try first?", ["A smaller learning rate", "A larger learning rate", "More parameters", "Removing the test set"], "It jumps over the valley and lands higher on the other side. Smaller steps stop that."),
      scene("Valleys inside valleys", `Our curve had one valley. The loss of a big network is a whole mountain range, and the walk could end in a small hollow, a *local minimum*, though a deeper valley lies further on. Or it could rest on a pass between two hills, a *saddle point*, where it's flat too.

In practice this worries people less than you'd think. With millions of weights, there's nearly always some direction that still goes down.`, { v: "cards", items: [["Global minimum", "The lowest point of all."], ["Local minimum", "Lower than everything near it, but not the lowest."], ["Saddle point", "Flat, but it falls to some sides and rises to others."], ["What usually helps", "A bit of speed and a bit of noise. Both come in level 5."]] }),
      scene("Downhill in Python", `Six lines. When people say "we trained the model for a week", it was this loop, with more weights.`, { v: "code", code: `w = -1.0
rate = 0.1

for step in range(1, 31):
    slope = 2 * (w - 3)
    w = w - rate * slope
    if step in (1, 2, 10, 30):
        print(step, round(w, 4), round((w - 3) ** 2, 4))`, out: `1 -0.2 10.24
2 0.44 6.5536
10 2.5705 0.1845
30 2.995 0.0`, task: "Set the rate to 1.0 and run it. Before you do: what will w be after steps 1, 2 and 10?", answer: `w = -1.0
for step in range(1, 11):
    w = w - 1.0 * 2 * (w - 3)
    if step in (1, 2, 10):
        print(step, w)`, prints: `1 7.0
2 -1.0
10 -1.0` }),
    ], test: [
      ask("w = 5, the slope is 4, the learning rate 0.5. What is the new w?", ["3", "7", "4.5", "1"], "5 − 0.5 × 4 = 3."),
      ask("Why is there a minus in the rule?", ["The slope points uphill, and we want to go down", "Because the loss is negative", "Without it the loss would be squared and could not be compared", "Because the learning rate is negative"], "Against the slope is downhill."),
      ask("Why do the steps get smaller near the bottom, with the same learning rate?", ["The slope itself gets smaller", "The computer gets slower", "The loss becomes negative", "The learning rate lowers itself"], "Step = rate × slope, and at the bottom the slope is 0."),
      ask("The learning rate is very, very small. What happens?", ["It gets there, but takes far too many steps", "It jumps out of the valley", "It stops at once", "It finds the lowest point sooner, because it is so careful"], "Safe, but slow."),
      ask("What is a local minimum?", ["A point lower than everything around it, but maybe not the lowest", "The lowest point of all, as long as the learning rate is small enough", "A point where the slope is largest", "The first weight we try"], "A small hollow on the way to the valley."),
    ] },
    { slug: "many-knobs", title: "More than one knob", hook: "Weight and bias both want to move. Who goes where?", steps: [
      scene("The shower with two taps", `Too cold? You could open the hot tap or close the cold one. To find out which helps, you turn *one* and leave the other alone. Then the other way round.

That's all a *partial derivative* is. The loss depends on w and on b. Ask for the slope of w while b stands still, then for the slope of b while w stands still.

It's written with a round d: ∂L/∂w. Read it as "how the loss changes if only w moves".`),
      scene("The two slopes of our line", `The loss is the mean of (wx + b − y)². Without proof for now, here is what comes out. You'll derive it yourself in the next chapter.

∂L/∂w = 2 × mean of (error × x). ∂L/∂b = 2 × mean of the errors.

Look at the first one. Why does x appear? Because w is multiplied by x. On a ride of 4 km, a wrong weight does four times the damage it does on 1 km.`, { v: "work", rows: [["Errors with w = 10, b = 20", "", "−5, −10, −15, −20", "From level 1."], ["Error × km, added up", "−5 × 1 − 10 × 2 − 15 × 3 − 20 × 4", "−150"], ["∂L/∂w", "2 × (−150) ÷ 4", "−75", "Strongly downhill to the right: the weight is much too small."], ["Errors, added up", "−5 − 10 − 15 − 20", "−50"], ["∂L/∂b", "2 × (−50) ÷ 4", "−25", "The bias should grow too, but less urgently."]] }),
      scene("The gradient", `Put both slopes side by side: (−75, −25). That pair is the *gradient*, written ∇L. The sign is called nabla.

With one weight you stand on a curve. With two, you stand on a landscape, and the gradient is an arrow that points straight up the steepest way. Go against it.

With 100 billion weights nobody can picture the landscape. The rule stays the same: one slope for each weight, and all of them move at once.`, undefined, "The gradient is the list of all partial derivatives. It points uphill, so we subtract it."),
      scene("One full step of learning", `Now everything comes together: predict, measure, find the slopes, move. Take the learning rate 0.01.`, { v: "work", rows: [["New weight", "10 − 0.01 × (−75)", "10.75"], ["New bias", "20 − 0.01 × (−25)", "20.25"], ["New guess for 1 km", "10.75 × 1 + 20.25", "31", "Really ₹35. The error was −5 and is now −4."], ["New guess for 4 km", "10.75 × 4 + 20.25", "63.25", "Really ₹80. The error was −20 and is now −16.75."], ["The loss was", "(25 + 100 + 225 + 400) ÷ 4", "187.5"], ["The loss now", "(4² + 8.25² + 12.5² + 16.75²) ÷ 4", "130.21875", "One step, and a third of the loss is gone."]] }),
      ask("Why do both slopes have to be measured before either knob moves?", ["Otherwise the second slope is measured at another place", "Because the computer can only add once", "It makes no difference", "So that both slopes are equal"], "The gradient belongs to one point. Move w first, and you already stand somewhere else when you measure b."),
      scene("The machine finds 15 and 20", `Here is the promise from the first page, kept. Nobody tells the program the rule. It starts at 0 and 0, and the receipts pull it to the right numbers.

One trip through all examples is called an *epoch*.`, { v: "code", code: `rides = [(1, 35), (2, 50), (3, 65), (4, 80)]
w, b, rate = 0.0, 0.0, 0.05

for epoch in range(1, 2001):
    dw = db = 0
    for km, real in rides:
        error = w * km + b - real
        dw += 2 * error * km / len(rides)
        db += 2 * error / len(rides)
    w -= rate * dw
    b -= rate * db
    if epoch in (1, 10, 100, 2000):
        print(epoch, round(w, 2), round(b, 2))

print("5 km:", round(w * 5 + b, 2))`, out: `1 16.25 5.75
10 18.91 8.52
100 16.01 17.04
2000 15.0 20.0
5 km: 95.0`, task: "Raise the rate to 0.2 and print w for the first five epochs. What do you see, and what is it called?", answer: `rides = [(1, 35), (2, 50), (3, 65), (4, 80)]
w = b = 0.0
for epoch in range(5):
    dw = sum(2 * (w * x + b - y) * x for x, y in rides) / 4
    db = sum(2 * (w * x + b - y) for x, y in rides) / 4
    w, b = w - 0.2 * dw, b - 0.2 * db
    print(round(w, 1))   # it jumps out of the valley: it diverges`, prints: `65.0
-88.0
269.2
-567.5
1389.7` }),
      scene("Watch it move", `The same thing with your eyes. Press *Let it learn*, and the line walks to its place by itself. These rides are noisy, so the loss can't reach 0. It stops at the best line there is.`, { v: "fit", points: [[1, 38], [2, 46], [3, 70], [4, 76], [5, 99], [6, 106]], x: "km", y: "₹", start: [0, 5], w: [0, 30, 0.1], b: [0, 60, 0.5], goal: 16 }),
    ], test: [
      ask("What does ∂L/∂w mean?", ["How the loss changes when only w moves", "The loss divided by the weight", "How the weight has to change when the loss changes", "How w changes when the loss moves"], "All other knobs stand still."),
      ask("f(a, b) = a² + 3b. What is ∂f/∂a at a = 4, b = 1?", ["8", "11", "3", "19"], "b stands still, so 3b counts as a fixed number. a² gives 2a, which is 8."),
      ask("A model has 1,000 parameters. How many numbers are in its gradient?", ["1,000", "1", "2", "As many as there are examples"], "One slope for each knob."),
      ask("w = 2, b = 1, the gradient is (10, −4), the rate 0.1. What are the new values?", ["w = 1, b = 1.4", "w = 3, b = 0.6", "w = 1, b = 0.6", "w = 12, b = −3"], "2 − 1 = 1, and 1 − 0.1 × (−4) = 1.4."),
      ask("What is an epoch?", ["One trip through all training examples", "One update of the weights with a single example", "The time until the loss is 0", "The size of the learning rate"], "The loop above went through the four receipts 2,000 times."),
    ] },
    { slug: "chain-rule", title: "The chain rule", hook: "Three gears in a row. Turn the first, and ask how far the last one goes.", steps: [
      scene("Gears", `A gear turns a second one twice as fast. The second turns a third one three times as fast. You turn the first gear once. How often does the third go round?

Six times: 2 × 3. Not 5. When one thing drives the next, the rates *multiply*.

That's the chain rule. Really. And backpropagation, the heart of deep learning, is this rule used many times.`, undefined, "One after the other: multiply the slopes."),
      scene("Take the loss apart", `The loss (wx + b − y)² looks like one block. But it's calculated in steps, like gears: first the prediction, then the error, then the square.

Take one example: x = 2, w = 3, b = 1, and the target y = 10.`, { v: "work", rows: [["Prediction ŷ = wx + b", "3 × 2 + 1", "7"], ["Error e = ŷ − y", "7 − 10", "−3"], ["Loss L = e²", "(−3)²", "9"]] }),
      scene("Now walk back", `Ask each gear for its own small slope. These are easy, because each step does only one thing.`, { v: "work", rows: [["How L changes with e: 2e", "2 × (−3)", "−6"], ["How e changes with ŷ", "", "1", "ŷ up by 1, e up by 1."], ["How ŷ changes with w: x", "", "2", "w up by 1, and ŷ goes up by x."], ["How ŷ changes with b", "", "1"], ["∂L/∂w: multiply along the chain", "−6 × 1 × 2", "−12"], ["∂L/∂b: the same, with the last gear changed", "−6 × 1 × 1", "−6"]] }, "∂L/∂w = ∂L/∂e × ∂e/∂ŷ × ∂ŷ/∂w"),
      scene("Can we trust it?", `Always check. Move w a tiny bit, from 3 to 3.01, and see what the loss does.`, { v: "work", rows: [["New prediction", "3.01 × 2 + 1", "7.02"], ["New loss", "(7.02 − 10)²", "8.8804"], ["Rise ÷ run", "(8.8804 − 9) ÷ 0.01", "−11.96", "The chain rule said −12. With a smaller gap, it would come closer still."]] }),
      ask("L = e² and e = 5w. What is ∂L/∂w at w = 2?", ["100", "20", "10", "50"], "e is 10. 2e = 20, times 5 is 100."),
      scene("Where the formulas came from", `Last chapter you had to believe two formulas. Now you can make them yourself. For one example, ∂L/∂w = 2 × error × x and ∂L/∂b = 2 × error × 1. For many examples, take the mean. That's all.

One more thing. If a number is used in *two* places, change flows along both ways. Then follow each way for itself and *add* the results.`, { v: "cards", items: [["One after the other", "Multiply."], ["Two ways to the same end", "Add."], ["f = w × x + w", "w is used twice. Slopes: x along the first way, 1 along the second. Together x + 1."], ["Why it matters", "In a network, one neuron feeds many. The blame comes back from all of them and is added up."]] }),
      scene("Say it yourself", `Level 2 is the heart of the whole course. Open *Ask Aethria* and explain gradient descent to it, as if it were ten years old. Use the hill in the fog, but also say what the slope is in numbers, and why we subtract.`, { v: "order", items: ["Predict with the numbers we have", "Measure the loss", "Find the slope for every parameter", "Move each one a little against its slope", "Begin again"] }),
    ], test: [
      ask("y changes 4 times as fast as u, and u changes 3 times as fast as x. How fast does y change with x?", ["12 times as fast", "7 times as fast", "1 time as fast", "4 ÷ 3 times as fast"], "Rates in a row are multiplied."),
      ask("L = (2w − 6)². What is the slope at w = 4?", ["8", "4", "2", "16"], "Inside: 2. Outer slope: 2 × 2 = 4. Inner slope: 2. Together 8."),
      ask("A value reaches the loss along two ways, with slopes 3 and −1. What is its total slope?", ["2", "−3", "4", "3"], "Different ways are added."),
      ask("Why does x appear in ∂L/∂w but not in ∂L/∂b?", ["w is multiplied by x, and b is only added", "Because b is always 0", "b is learned later, when the weight has its final value", "It's a habit of notation"], "How strongly w acts depends on x. b acts the same on every example."),
      ask("How can you check a derivative that you worked out by hand?", ["Move the input a tiny bit and compare rise ÷ run", "Use a larger learning rate and see whether the loss falls", "Multiply it by the learning rate", "Ask whether it is positive"], "That's the gradient check."),
    ] },
  ] },
  { name: "Numbers in rows", goal: "Vectors, matrices and chances: what you need when the world has more than one input.", art: "table", chapters: [
    { slug: "vectors", title: "A list that means something", hook: "Distance alone doesn't make a fare. Waiting counts, and so does the night.", steps: [
      scene("Three inputs", `Kabir learns more about autos. Waiting costs ₹2 a minute. At night there are ₹30 on top. Now a ride isn't one number any more, but three: 4 km, 5 minutes, night.

Write them in a row: (4, 5, 1). The 1 stands for "yes, it's night". Such a list, in a fixed order, is a *vector*.

The rule gets one weight for each input: (15, 2, 30). Another vector.`),
      scene("Multiply in pairs, then add", `How do you get the fare? Each input times its own weight, and then everything added up. This small sum has a name, the *dot product*, and it's the most frequent calculation in all of AI.

It's written w · x. With it, the whole model is ŷ = w · x + b, no matter how many inputs there are.`, { v: "work", rows: [["Distance", "15 × 4", "60"], ["Waiting", "2 × 5", "10"], ["Night", "30 × 1", "30"], ["w · x", "60 + 10 + 30", "100", "The dot product."], ["Plus the bias", "100 + 20", "120", "The fare."]] }, "Dot product: multiply in pairs, add up."),
      ask("What is (2, 0, 3) · (4, 9, 1)?", ["11", "13", "24", "(8, 0, 3)"], "8 + 0 + 3 = 11. A dot product is always a single number."),
      scene("A vector is also an arrow", `Take a vector with two numbers, (3, 4). You can read it as a place on the plane, or as an arrow from the middle to that place. Then it has a length and a direction.

The length comes from the oldest theorem at school, by Pythagoras. Adding two vectors means: walk along the first arrow, then along the second.`, { v: "work", rows: [["Length of (3, 4)", "√(3² + 4²)", "5", "Written |v|."], ["(3, 4) + (1, −2), first part", "3 + 1", "4"], ["Second part", "4 + (−2)", "2", "The sum is (4, 2)."], ["2 × (3, 4), its length", "√(6² + 8²)", "10", "Twice as long, the same direction."]] }),
      scene("The dot product knows the angle", `Here's what makes it so useful. When two arrows point the same way, their dot product is large. When they stand at a right angle, it is 0. When they point against each other, it is negative.

So it answers the question: *how alike are these two?* Search engines, recommendations and ChatGPT all ask it, millions of times a second.`, { v: "work", rows: [["(2, 1) · (4, 2), the same way", "2 × 4 + 1 × 2", "10"], ["(2, 1) · (−1, 2), a right angle", "2 × (−1) + 1 × 2", "0"], ["(2, 1) · (−2, −1), against each other", "2 × (−2) + 1 × (−1)", "−5"]] }, "Large: alike. Zero: nothing to do with each other. Negative: opposites."),
      scene("In Python, then in NumPy", `First with a loop, so that nothing is hidden. Then with *NumPy*, the library that does the same with \`@\`, only much faster.`, { v: "code", code: `import numpy as np

w = [15, 2, 30]
x = [4, 5, 1]

total = 0
for i in range(3):
    total += w[i] * x[i]
print(total + 20)

w, x = np.array(w), np.array(x)
print(w @ x + 20)
print(np.linalg.norm(np.array([3, 4])))`, out: `120
120
5.0`, task: "A ride of 10 km with 3 minutes of waiting, by day. What does it cost? First on paper, then with `@`.", answer: `import numpy as np
print(np.array([15, 2, 30]) @ np.array([10, 3, 0]) + 20)`, prints: "176" }),
    ], test: [
      ask("What is (1, 2, 3) · (4, 5, 6)?", ["32", "21", "(4, 10, 18)", "90"], "Multiply in pairs, then add: 4 + 10 + 18."),
      ask("The dot product of two arrows is 0. How do they stand?", ["At a right angle", "In the same direction", "Against each other", "On top of each other"], "They have nothing in common."),
      ask("A house has 5 features. How many weights does a linear model need, without the bias?", ["5", "1", "25", "10"], "One for each input."),
      ask("How long is the vector (6, 8)?", ["10", "14", "48", "7"], "36 + 64 = 100, and the root of 100 is 10."),
      ask("Why is the order in a vector fixed?", ["Each place has its own meaning and its own weight", "Because sorted lists are faster", "So that the largest comes first", "The first place must always be the most important input"], "Swap kilometres and minutes, and the weights count the wrong thing."),
    ] },
    { slug: "matrices", title: "Many rides at once", hook: "A table times a list. It looks like magic and is only a row of dot products.", steps: [
      scene("A thousand rides", `One ride is a vector. A thousand rides are a thousand vectors, one under the other. That's a table, and in maths a table of numbers is a *matrix*.

Its size is always said in the same order: *rows* first, then *columns*. A thousand rides with three inputs make a 1000 × 3 matrix.`, { v: "cards", items: [["A row", "Goes across. Here: one ride."], ["A column", "Goes down. Here: one input, such as the distance of every ride."], ["2 × 3", "Two rows, three columns. Not six, and not the other way round."], ["Capital letters", "X for a matrix, x for a vector. A habit you'll see everywhere."]] }),
      scene("A matrix times a vector", `Give the table to the weights. Each row makes a dot product with the weight vector, and each gives one answer. That's all.

Two rides: 4 km with 5 minutes, and 2 km with 3 minutes. The weights are (15, 2).`, { v: "work", rows: [["Row 1 · weights", "4 × 15 + 5 × 2", "70"], ["Row 2 · weights", "2 × 15 + 3 × 2", "36"], ["The result", "", "(70, 36)", "Two rides in, two answers out."]] }, "Matrix times vector: one dot product for each row."),
      scene("What it does to space", `Now the other way to look at it. A matrix takes an arrow and gives back another one. Do it with every arrow, and the whole sheet moves: it's stretched, turned or made to lean.

Tap the names, or type numbers of your own. The first column says where the arrow (1, 0) goes, the second where (0, 1) goes.`, { v: "matrix" }, "A layer of a neural network does exactly this to its data, and then bends it."),
      ask("\"Squash flat\" puts the whole sheet onto one line. Can another matrix undo that?", ["No, different arrows landed on the same place", "Yes, every matrix can be undone", "Yes, by using it twice", "Only if the numbers are positive"], "When two arrows end at the same place, nobody can say which one it was. The information is gone."),
      scene("A matrix times a matrix", `Take each row of the first, each column of the second, and make a dot product. The answer goes to the place where that row and that column meet.

The first is (1, 2) over (3, 4), the second (5, 6) over (7, 8).`, { v: "work", rows: [["Row 1, column 1", "1 × 5 + 2 × 7", "19", "The column is 5 and 7, read downwards."], ["Row 1, column 2", "1 × 6 + 2 × 8", "22"], ["Row 2, column 1", "3 × 5 + 4 × 7", "43"], ["Row 2, column 2", "3 × 6 + 4 × 8", "50"], ["The result", "", "(19, 22) over (43, 50)"]] }),
      scene("The rule of the inner numbers", `A row must be as long as a column, or the pairs don't work out. So write the sizes next to each other: (2 × 3) times (3 × 4). The two *inner* numbers must be equal. The two outer ones are the size of the answer: 2 × 4.

Most errors in deep learning code are this one. When you see "shape mismatch", write the sizes down.`, { v: "cards", items: [["(5 × 3) × (3 × 2)", "Works. The answer is 5 × 2."], ["(5 × 3) × (2 × 3)", "Doesn't work: 3 and 2 don't match."], ["Does the order matter?", "Yes. First turn, then stretch isn't the same as first stretch, then turn."], ["Transpose, Xᵀ", "Rows become columns. A 2 × 3 matrix becomes 3 × 2."]] }),
      scene("The whole training in one line", `With matrices the gradient of our line needs no loop: 2/n × Xᵀ(Xw − y). Read it slowly. Xw are all predictions, minus y are all errors, and Xᵀ multiplies each error with its own inputs. You did the same by hand in level 2.

The column of ones makes the bias an ordinary weight.`, { v: "code", code: `import numpy as np

X = np.array([[1, 1], [2, 1], [3, 1], [4, 1]])   # km, and a 1 for the bias
y = np.array([35, 50, 65, 80])
w = np.zeros(2)

print("first gradient:", 2 / 4 * X.T @ (X @ w - y))
for epoch in range(2000):
    w -= 0.05 * 2 / 4 * X.T @ (X @ w - y)
print(np.round(w, 3))`, out: `first gradient: [-325. -115.]
[15. 20.]`, task: "A has the shape (2, 3) and B has (3, 2). What are the shapes of `A @ B` and `B @ A`? Think, then check with `np.ones`.", answer: `import numpy as np
A, B = np.ones((2, 3)), np.ones((3, 2))
print((A @ B).shape, (B @ A).shape)`, prints: "(2, 2) (3, 3)" }),
    ], test: [
      ask("What size does (4 × 3) times (3 × 7) give?", ["4 × 7", "3 × 3", "7 × 4", "12 × 21"], "The inner numbers match and disappear. The outer ones stay."),
      ask("The matrix (2, 0) over (0, 3), times the vector (1, 1):", ["(2, 3)", "(5, 5)", "(3, 2)", "(2, 0)"], "Row 1: 2 + 0. Row 2: 0 + 3."),
      ask("Which one can't be calculated?", ["(2 × 3) times (2 × 3)", "(2 × 3) times (3 × 1)", "(1 × 5) times (5 × 1)", "(4 × 4) times (4 × 4)"], "The inner numbers are 3 and 2."),
      ask("How is a matrix times a vector worked out?", ["One dot product for each row", "Add all the numbers", "Multiply only the first row", "Multiply each number by itself"], "Each row meets the vector once."),
      ask("Why do people use matrices instead of loops?", ["The same sums, done together and much faster", "They give more exact results", "Loops can't multiply", "They find better weights, because they see all the data twice"], "Graphics cards are built to do thousands of dot products at the same time."),
    ] },
    { slug: "chance", title: "How likely is it?", hook: "Will the driver say yes? Nobody knows. But some answers are better than others.", steps: [
      scene("Rain", `It's raining, and Kabir calls an auto. Will the driver take him? There's no formula that says yes or no. The world is too messy.

But Kabir has counted. Out of 100 drivers he asked, 58 said yes. So he can say something useful: a chance of 58 in 100, or 0.58.

A *probability* is a number from 0 to 1. 0 means never, 1 means always. Models that sort mail, recognise faces or write text all speak in probabilities.`),
      scene("If I know that it rains", `Now look closer at his list. On 40 of those calls it rained, on 60 it was dry.

The chance of a yes *given that* it rains is called a *conditional probability*, written P(yes | rain). The line means "given that". You simply look at the rainy calls only.`, { v: "work", rows: [["In rain, 10 of 40 said yes", "10 ÷ 40", "0.25", "P(yes | rain)"], ["When dry, 48 of 60 said yes", "48 ÷ 60", "0.8", "P(yes | dry)"], ["All together", "(10 + 48) ÷ 100", "0.58", "P(yes)"], ["Rain and yes", "0.4 × 0.25", "0.1", "First the chance of rain, then the chance of yes in rain. 10 of 100: it fits."]] }, "New knowledge changes the chance. A prediction is a conditional probability: P(answer | what I know)."),
      scene("Turn the question round", `A friend calls: "The driver said yes!" Was it raining over there? Now you know the answer and ask for the reason.

Of the 58 calls with a yes, only 10 were in rain. This turning round is called *Bayes' rule*: P(rain | yes) = P(yes | rain) × P(rain) ÷ P(yes).`, { v: "work", rows: [["By counting", "10 ÷ 58", "0.1724"], ["By Bayes' rule", "0.25 × 0.4 ÷ 0.58", "0.1724", "The same. P(yes | rain) was 0.25, but P(rain | yes) is 0.17. Never mix them up."]] }),
      ask("Nearly everyone with this illness has a cough. You have a cough. Do you probably have the illness?", ["Not necessarily: P(cough | ill) is not P(ill | cough)", "Yes, the two chances are the same", "Yes, if the cough is loud", "No, a cough proves you are healthy"], "Many healthy people cough too. If the illness is rare, most coughs come from something else."),
      scene("Average and spread", `Kabir waits 2, 4, 4 and 6 minutes for an auto. On average 4. But an average hides something: is it always about 4, or sometimes 0 and sometimes 8?

The *variance* measures the spread: the mean of the squared distances from the average. You know that sum already. It's the MSE of a model that always says "4". Its square root is the *standard deviation*, back in minutes.`, { v: "work", rows: [["Mean", "(2 + 4 + 4 + 6) ÷ 4", "4"], ["Variance", "((2 − 4)² + (4 − 4)² + (4 − 4)² + (6 − 4)²) ÷ 4", "2"], ["Standard deviation", "√(2)", "1.4142", "Typically about 1.4 minutes away from the average."]] }),
      scene("The bell", `Measure the height of a thousand people, or the noise in a photo, and draw how often each value comes up. Very often you get the same shape: a hill in the middle that falls off to both sides. That's the *normal distribution*, or bell curve.

It needs only two numbers: the mean says where the hill stands, the standard deviation how wide it is. We'll need it at once: the first weights of a network are drawn from such a bell.`, { v: "cards", items: [["Within 1 standard deviation", "About 68 of 100 values."], ["Within 2", "About 95 of 100."], ["Within 3", "Nearly all: 99.7 of 100."], ["A *distribution*", "The full list of what can happen, and how likely each thing is. All the chances together make 1."]] }),
      scene("Count with Python", `\`rng.normal\` draws numbers from a bell. With a *seed*, everybody gets the same "random" numbers, so you can check your result against ours.`, { v: "code", code: `import numpy as np

wait = np.array([2, 4, 4, 6])
print(wait.mean(), wait.var(), round(wait.std(), 4))

rng = np.random.default_rng(1)
x = rng.normal(0, 1, 100_000)
print("within 1:", round(np.mean(np.abs(x) < 1), 3))
print("within 2:", round(np.mean(np.abs(x) < 2), 3))`, out: `4.0 2.0 1.4142
within 1: 0.684
within 2: 0.955`, task: "Take waits of 0, 4, 4 and 8 minutes. The mean is the same. What happens to the variance? Say it first, then run it.", answer: `import numpy as np
print(np.array([0, 4, 4, 8]).var())`, prints: "8.0" }),
    ], test: [
      ask("What does P(A | B) mean?", ["The chance of A when we already know B", "The chance of A or B", "The chance that A and B both happen on the same day", "The chance of A and B together"], "The line is read as \"given that\"."),
      ask("20 of 50 mails with the word \"prize\" are spam. What is P(spam | prize)?", ["0.4", "0.5", "0.2", "2.5"], "Look only at the 50 with that word: 20 ÷ 50."),
      ask("Two sets of numbers have the same mean. What can still be different?", ["How far they are spread", "Nothing", "Only how many there are", "Their sum divided by their number"], "That's what the variance is for."),
      ask("Which number can't be a probability?", ["1.3", "0", "0.999", "1"], "More than always isn't possible."),
      ask("P(rain) = 0.3 and P(late | rain) = 0.5. What is the chance of rain and being late?", ["0.15", "0.8", "0.2", "0.5"], "Multiply along the way: 0.3 × 0.5."),
    ] },
    { slug: "yes-or-no", title: "Yes or no", hook: "A line can say 1.7. A chance can't.", steps: [
      scene("Will she pass?", `Now we predict no price, but a yes or no: will a student pass, given how many hours she studied? The targets are 1 for passed and 0 for failed.

Try our old line. For 12 hours it says 1.7, for 0 hours −0.4. But a chance lives between 0 and 1. A line doesn't know that. It just walks on.

So we need something that takes any number and bends it into the space between 0 and 1.`),
      scene("The number e, and powers", `First a tool. 2³ means 2 × 2 × 2. The small number is the *exponent*: how many times. And a minus turns it into a fraction: 2⁻³ is 1 ÷ 8.

A special base is *e*, about 2.718. It appears wherever something grows by its own size, like money with interest. For us two things count: eˣ is always above 0, and its slope is eˣ itself. That makes derivatives easy.`, { v: "work", rows: [["2³", "2 × 2 × 2", "8"], ["2⁻³", "1 ÷ 2^3", "0.125"], ["e⁰", "e^(0)", "1", "Anything to the power of 0 is 1."], ["e²", "e^(2)", "7.3891"], ["e⁻²", "e^(−2)", "0.1353", "Small, but never 0 and never below."]] }),
      scene("The bend: sigmoid", `Here it is: σ(z) = 1 ÷ (1 + e⁻ᶻ), called *sigmoid* because it looks like an S. If z is large, e⁻ᶻ is nearly 0, and the result nearly 1. If z is very negative, e⁻ᶻ is huge, and the result nearly 0.

So: first the line, z = wx + b. Then the bend, p = σ(z). This is *logistic regression*. Say our model has w = 0.8 and b = −4.`, { v: "work", rows: [["6 hours: the line", "0.8 × 6 − 4", "0.8"], ["6 hours: the bend", "1 ÷ (1 + e^(−0.8))", "0.69", "A chance of 69 in 100."], ["2 hours: the line", "0.8 × 2 − 4", "−2.4"], ["2 hours: the bend", "1 ÷ (1 + e^(2.4))", "0.0832"], ["5 hours: the line", "0.8 × 5 − 4", "0"], ["5 hours: the bend", "1 ÷ (1 + e^(0))", "0.5", "Exactly undecided. Here is the border between yes and no."]] }, "Line first, then sigmoid: any number becomes a chance."),
      scene("The logarithm asks the question backwards", `The *logarithm* undoes the power. ln(x) asks: e to the power of *what* gives x?

Why do we need it? Chances get multiplied, and many small numbers multiplied become so tiny that a computer calls them 0. The logarithm turns times into plus. And its curve has just the shape we need for a punishment: near 1 almost nothing, near 0 without limit.`, { v: "work", rows: [["ln(1)", "ln(1)", "0", "e⁰ = 1."], ["ln(0.5)", "ln(0.5)", "−0.6931"], ["ln(0.01)", "ln(0.01)", "−4.6052"], ["ln of a product", "ln(0.9 × 0.8)", "−0.3285"], ["Is a sum", "ln(0.9) + ln(0.8)", "−0.3285", "The same number."]] }, "ln(a × b) = ln(a) + ln(b)"),
      scene("A fair punishment", `The model said 0.69, and she passed. How wrong was that? We take −ln of the chance it gave to *what really happened*. This is *cross-entropy*, the loss of nearly every classifier and every language model.

If she passed, that chance was p. If she failed, it was 1 − p.`, { v: "work", rows: [["She passed, the model said 0.69", "−ln(0.69)", "0.3711"], ["She failed, the model said 0.69", "−ln(1 − 0.69)", "1.1712", "Wrong side: a higher loss."], ["She passed, the model said 0.99", "−ln(0.99)", "0.0101", "Sure and right: hardly any."], ["She failed, the model said 0.99", "−ln(1 − 0.99)", "4.6052", "Sure and wrong: that hurts."]] }, "Cross-entropy punishes one thing above all: being sure and wrong."),
      ask("A model gives the right answer a chance of 1. What is its cross-entropy loss?", ["0", "1", "e", "Infinite"], "−ln(1) = 0. It can't do better than that."),
      scene("A small miracle", `Now the slope. Loss, sigmoid and line are three gears, so multiply: the loss gives (p − y) ÷ (p × (1 − p)), the sigmoid gives p × (1 − p). The two awkward parts cancel, and what's left is just p − y.

So ∂L/∂w = (p − y) × x. Prediction minus target, times the input: the same shape as for the line. No accident. It's the reason these two are always used together.`, { v: "code", code: `import math

data = [(1, 0), (2, 0), (3, 0), (4, 1), (4.5, 0), (5, 1), (6, 1), (8, 1)]
w = b = 0.0

for epoch in range(20000):
    dw = db = 0
    for hours, passed in data:
        p = 1 / (1 + math.exp(-(w * hours + b)))
        dw += (p - passed) * hours / len(data)
        db += (p - passed) / len(data)
    w -= 0.1 * dw
    b -= 0.1 * db

for hours in [2, 4, 6]:
    p = 1 / (1 + math.exp(-(w * hours + b)))
    print(hours, "hours:", round(p, 2))`, out: `2 hours: 0.01
4 hours: 0.42
6 hours: 0.97`, task: "From how many hours on does the model say \"more likely yes than no\"? You don't need to try numbers. The border is where w × hours + b = 0.", answer: `# w * hours + b = 0   means   hours = -b / w
w, b = 0.8, -4       # the model from the scene before
print(-b / w)`, prints: "5.0" }),
    ], test: [
      ask("What does sigmoid do?", ["It turns any number into one between 0 and 1", "It turns chances into prices", "It removes negative inputs", "It turns a yes or no into a number that can be any size"], "That's why its output can be read as a chance."),
      ask("What is σ(0)?", ["0.5", "0", "1", "e"], "e⁰ is 1, so it is 1 ÷ (1 + 1)."),
      ask("Which prediction gets the highest cross-entropy loss if the answer is yes?", ["0.02", "0.5", "0.9", "0.4"], "Almost sure of the opposite: −ln(0.02) is about 3.9."),
      ask("Why do we use logarithms with chances?", ["Products of many small numbers become sums", "They make all numbers positive", "They make every chance larger, so the model is more certain", "They are always between 0 and 1"], "A thousand chances multiplied would be too small for the computer. A thousand logarithms added are no problem."),
      ask("For sigmoid with cross-entropy, what is ∂L/∂z?", ["p − y", "p × y", "2 × (p − y)²", "1 − p"], "The derivative of the sigmoid cancels. Remember this one. It comes back at the end of every language model."),
    ] },
  ] },
];
