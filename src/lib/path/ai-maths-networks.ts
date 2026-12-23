import { ask, scene, type Level } from "./types";

/** Levels 4 to 6 of The Maths of AI: from one neuron to a language model. */
export const NETWORKS: Level[] = [
  { name: "Neural networks", goal: "One neuron, then a few, then the round of learning that every network repeats.", art: "network", chapters: [
    { slug: "one-neuron", title: "One neuron", hook: "You already know it. It only never told you its name.", steps: [
      scene("The committee of one", `Should Kabir go to the match? Three things count: is it dry, is a friend coming, is it near? The friend matters most to him. He gives each point a weight, adds them up, and if it's enough, he goes.

That's a *neuron*: inputs times weights, plus a bias, and then a decision. You've built it twice already. With no bend at the end it was the auto fare, with a sigmoid it was the exam.`),
      scene("What it has to do with the brain", `The idea came from biology. A nerve cell collects signals, some stronger, some weaker, and when enough comes together, it fires.

But don't take the picture too far. An aeroplane was inspired by birds, and still it doesn't flap its wings.`, { v: "cards", items: [["Brain: a nerve cell", "Fires short electric pulses, all the time and in its own rhythm."], ["Artificial neuron", "One sum and one bend: f(w · x + b). Nothing more."], ["Brain: learning", "Connections grow and fade. How exactly isn't fully known."], ["Artificial: learning", "Gradient descent. We know every step, because we wrote it."]] }),
      scene("A neuron draws a wall", `The first artificial neuron was the *perceptron*, in 1958. Its bend is a hard step: above 0 it says 1, otherwise 0.

With two inputs, the place where it changes its mind is a straight line. The weights turn that wall, the bias moves it. Build one for AND (both must be 1), then for OR (one is enough). Then try XOR: exactly one.`, { v: "wall" }),
      ask("You couldn't get all four right for XOR. Why?", ["No single straight line separates its corners", "You needed more patience", "The slider steps were too large", "XOR has no right answers"], "The two 1s stand on one diagonal, the two 0s on the other. One wall can't do that."),
      scene("Two walls can", `In 1969 a famous book made this weakness known, and the interest in neural networks faded for years. Yet the way out is simple: let a few neurons look first, and let another one decide from their answers.

Here are two hidden neurons with ReLU, which means: keep it if it's above 0, otherwise 0. The first is h₁ = max(0; x₁ + x₂), the second h₂ = max(0; x₁ + x₂ − 1), and the output is h₁ − 2 × h₂.`, { v: "work", rows: [["Inputs 0 and 0", "max(0; 0 + 0) − 2 × max(0; 0 + 0 − 1)", "0"], ["Inputs 0 and 1", "max(0; 0 + 1) − 2 × max(0; 0 + 1 − 1)", "1"], ["Inputs 1 and 0", "max(0; 1 + 0) − 2 × max(0; 1 + 0 − 1)", "1"], ["Inputs 1 and 1", "max(0; 1 + 1) − 2 × max(0; 1 + 1 − 1)", "0", "XOR, solved with three neurons."]] }, "Neurons in the middle make new inputs out of the old ones. That is what \"deep\" means."),
      scene("Why the bend can't be left out", `Leave out the ReLU and put two layers one after the other: first times 3, then times 2. That's the same as times 6. One layer would have done.

It's the same with matrices: W₂(W₁x) = (W₂W₁)x. A hundred straight layers are still one straight layer. Only the bend between them makes depth worth something.`, { v: "work", rows: [["Two straight layers, x = 5", "2 × (3 × 5 + 1) + 4", "36"], ["One layer that does the same", "6 × 5 + 6", "36", "2 × 3 = 6, and 2 × 1 + 4 = 6."], ["With a bend, x = −5", "2 × max(0; 3 × (−5) + 1) + 4", "4"], ["The one layer at x = −5", "6 × (−5) + 6", "−24", "Now they differ. The bend can't be folded away."]] }),
    ], test: [
      ask("What does one artificial neuron calculate?", ["A weighted sum plus a bias, then a bend", "The average of its inputs", "The most frequent of its inputs, times the learning rate", "The gradient of the loss"], "f(w · x + b)."),
      ask("A perceptron with w = (1, 1) and b = −1.5 says 1 if the sum is above 0. Which rule is it?", ["AND", "OR", "XOR", "Always 1"], "Only 1 + 1 − 1.5 is above 0."),
      ask("Why can't one neuron learn XOR?", ["Its border is a single straight line", "It has too many weights", "XOR needs negative inputs", "Its weights are always positive, whatever it has learned"], "XOR needs at least two borders."),
      ask("Ten layers without any activation function are as strong as:", ["One layer", "Ten layers", "Five layers", "A transformer"], "Straight after straight stays straight."),
      ask("What do hidden neurons do?", ["They make new, more useful inputs for the next layer", "They store the training data", "They keep a copy of the examples, so that nothing gets forgotten", "They choose the learning rate"], "In a photo, first edges, then shapes, then a face."),
    ] },
    { slug: "forward", title: "Bends and layers", hook: "Data goes in at the front. What happens on the way to the answer?", steps: [
      scene("Three bends", `Any bend works, in theory. In practice it matters a lot, because learning needs the *slope* of the bend.

Look at both lines: the solid one is the output, the dashed one its slope. Go to z = 6 with each of the three, and look at the dashes.`, { v: "squash" }, "Hidden layers: usually ReLU or one of its relatives. Output: sigmoid for yes or no."),
      scene("The slope of sigmoid", `You'll need this one in a moment. If s = σ(z), then its slope is s × (1 − s). Practical, because s has been worked out anyway.

How large can it get?`, { v: "work", rows: [["In the middle, s = 0.5", "0.5 × (1 − 0.5)", "0.25", "The largest possible value."], ["At z = 2, s = 0.8808", "0.8808 × (1 − 0.8808)", "0.105"], ["At z = 6, s = 0.9975", "0.9975 × (1 − 0.9975)", "0.0025", "Almost flat. Hardly anything to learn from here."]] }),
      scene("From front to back", `Data always goes one way: into the first layer, through the bend, into the next layer, and so on until the prediction. This is *forward propagation*.

With matrices, one layer is a single line: h = f(Wx + b). W has one row for each neuron of the layer and one column for each input.`, { v: "work", rows: [["Neuron 1", "0.2 × 1 + 0.4 × 2 + 0.1", "1.1", "The inputs are 1 and 2."], ["Neuron 2", "0.5 × 1 − 0.3 × 2 + 0", "−0.1"], ["Bend 1", "1 ÷ (1 + e^(−1.1))", "0.7503"], ["Bend 2", "1 ÷ (1 + e^(0.1))", "0.475"], ["Output", "0.6 × 0.7503 − 0.4 × 0.475 + 0.1", "0.3602", "We'll go on with this very network in the next chapter."]] }),
      ask("A layer takes 4 inputs and has 10 neurons. How many parameters has it?", ["50", "40", "14", "44"], "10 × 4 weights, and 10 biases."),
      scene("More than two answers: softmax", `Yes or no is one output. But dog, cat or cow? Then the last layer has three neurons and gives three scores, called *logits*. They can be anything, even negative.

*Softmax* turns them into chances: e to the power of each score, then divided by the sum of all. Everything is above 0, and together they make 1.`, { v: "work", rows: [["Scores for dog, cat, cow", "", "2, 1, 0"], ["e to the power of each", "e^(2) + e^(1) + e^(0)", "11.1073", "7.3891 + 2.7183 + 1"], ["Dog", "e^(2) ÷ 11.1073", "0.6652"], ["Cat", "e^(1) ÷ 11.1073", "0.2447"], ["Cow", "e^(0) ÷ 11.1073", "0.09"], ["Loss, if it was a cat", "−ln(0.2447)", "1.4077", "Cross-entropy, as in level 3."]] }, "Softmax: scores in, chances out."),
      scene("Forward in NumPy", `The same network, first number by number in your head, now as a matrix. Compare it with the sums you just did.`, { v: "code", code: `import numpy as np

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

W = np.array([[0.2, 0.4], [0.5, -0.3]])
b = np.array([0.1, 0.0])
v = np.array([0.6, -0.4])
c = 0.1

x = np.array([1, 2])
h = sigmoid(W @ x + b)
print("hidden:", np.round(h, 4))
print("output:", round(v @ h + c, 3))`, out: `hidden: [0.7503 0.475 ]
output: 0.36`, task: "Write a function `softmax(z)` and test it with the scores 2, 1 and 0.", answer: `import numpy as np

def softmax(z):
    e = np.exp(z - np.max(z))   # minus the largest: the same result, but no overflow
    return e / e.sum()

print(np.round(softmax(np.array([2.0, 1.0, 0.0])), 4))`, prints: `[0.6652 0.2447 0.09  ]` }),
    ], test: [
      ask("What is ReLU(−3) and ReLU(4)?", ["0 and 4", "3 and 4", "−3 and 4", "0 and 1"], "Below 0 it says 0, above it lets the number through."),
      ask("Why is ReLU so popular in hidden layers?", ["Its slope is 1 for positive inputs, so learning doesn't fade", "Its output is always between 0 and 1", "Its output stays between 0 and 1, so it can be read as a chance directly", "It's the only bend with a derivative"], "Sigmoid's slope is 0.25 at best."),
      ask("What do the outputs of a softmax have in common?", ["They are above 0 and add up to 1", "Each one is a chance of its own, from 0 to 1", "They are whole numbers", "At least one of them is 0"], "That's why they can be read as chances."),
      ask("W has the shape 5 × 3. What does this layer take and give?", ["Takes 3 numbers, gives 5", "Takes 5 numbers, gives 3", "Takes 15, gives 1", "Takes 8, gives 8"], "One column for each input, one row for each neuron."),
      ask("What is forward propagation?", ["Working out the prediction, layer by layer", "Changing the weights", "Finding the gradients", "Sending the loss from the last layer to the first one"], "Learning only starts after it, on the way back."),
    ] },
    { slug: "backpropagation", title: "Backpropagation, by hand", hook: "Nine parameters, 31 small sums, and nothing left to believe.", steps: [
      scene("Who is to blame?", `The parcel arrived late. The boss asks the driver. The driver says: "I got it late from the store." The store says: "We got it late from the factory." The question walks *backwards*, and each one takes a share of the blame.

A network has the same problem. The prediction is wrong. How much of it is due to a weight in the very first layer?

The answer is *backpropagation*: the chain rule, from the end to the front.`),
      scene("Why from the back?", `You could move each weight a tiny bit and measure the loss again. With nine weights, that's fine. With 100 billion, you'd run the network 100 billion times for a single step.

Backwards it takes *one* trip. The blame at the output is worked out once and handed on. Each neuron multiplies what it receives by its own small slope and passes it further to the front.`, undefined, "One trip forward for the prediction, one trip back for all the gradients."),
      scene("The whole round", `Here is the network from the last chapter. Two inputs (1 and 2), two hidden neurons with sigmoid, one output. The answer should have been 1.

Go through it sum by sum. Take paper, and work out each line before you read it. It takes twenty minutes. After that, no neural network can frighten you any more.`, { v: "mini" }),
      ask("The blame at the output is d. How much of it reaches z₁?", ["d × v₁ × the slope of the bend at h₁", "d ÷ 2, because there are two hidden neurons", "d + v₁", "Always the whole d"], "Back along the connection v₁, and through the bend. Three factors, the chain rule."),
      scene("The pattern", `If you look back at the sums, there are only two rules, again and again.`, { v: "cards", items: [["The gradient of a weight", "The blame at its end × the input at its beginning."], ["The gradient of a bias", "The blame at its neuron. The input is 1."], ["The blame of a hidden neuron", "The blame of the next layer × the weight between × the slope of its own bend."], ["Several neurons in the next layer", "Work it out for each connection and add."]] }, "Weight gradient = blame at the end × input at the start."),
      scene("When the blame fades away", `In a deep network, the blame passes through many bends. Sigmoid's slope is never above 0.25. What's left after ten layers?

This is the *vanishing gradient*: the first layers learn next to nothing. The opposite exists as well. If the factors are larger than 1, the gradient *explodes*.`, { v: "work", rows: [["10 sigmoid layers, at best", "0.25^10", "0.00000095", "Less than a millionth arrives."], ["20 layers with a factor of 1.5", "1.5^20", "3325.2567", "One step with this, and the weights are ruined."], ["ReLU, where it is active", "1^20", "1", "The blame arrives in full."]] }),
      scene("What helps", `Much of modern deep learning was invented against this one problem. Guess how each of these helps.`, { v: "cards", items: [["ReLU", "A slope of 1 instead of at most 0.25."], ["Good first weights", "Drawn from a bell curve whose width fits the size of the layer, so signals neither fade nor grow."], ["Gradient clipping", "If the gradient is longer than a limit, it's shortened. The direction stays."], ["Residual connections", "A road past the layer: output = x + layer(x). Its slope is 1 plus something, so the blame always has a free way."]] }),
    ], test: [
      ask("What does backpropagation calculate?", ["The gradient of the loss for every parameter", "The best value for each weight, in one single step from the back", "The best learning rate", "The number of layers"], "What is then done with the gradients is the optimizer's job."),
      ask("The blame at a neuron is −0.2, and the input of one weight is 3. What is that weight's gradient?", ["−0.6", "2.8", "−0.07", "0.6"], "Blame at the end × input at the start."),
      ask("An input is 0. What is the gradient of its weight for this example?", ["0", "1", "The same as the bias", "Infinite"], "A weight that was multiplied by 0 had no influence, so it gets no blame."),
      ask("Why do the first layers of a deep sigmoid network hardly learn?", ["Many slopes of at most 0.25 are multiplied", "Their weights are updated last, when the loss is already small", "They see the data last", "Their learning rate is always 0"], "That's the vanishing gradient."),
      ask("Why is the gradient check too slow for real training?", ["It has to run the network again for every single weight", "It gives only the sign of a slope, and never says how large it is", "It works only with sigmoid", "Its results are random"], "Use it on tiny networks, to prove that your backpropagation is right."),
    ] },
    { slug: "from-scratch", title: "Your own network", hook: "No library that hides anything. About twenty lines, and it solves XOR.", steps: [
      scene("What you'll build", `The puzzle that one neuron couldn't do: XOR. Our network has 2 inputs, 4 hidden neurons with tanh, and 1 output with sigmoid.

You know every part: forward, cross-entropy, backward, update. Before you look at the code, say to yourself in which order they come.`, { v: "order", items: ["Draw small random weights", "Forward: hidden layer, then output", "Loss: how wrong is it?", "Backward: blame at the output, then at the hidden layer", "Update every weight against its gradient", "Do it again, a few thousand times"] }),
      scene("In plain Python", `First the two-layer network from the last chapter, with nothing but Python. One round of learning: these are the sums you did by hand. Compare the numbers.`, { v: "code", code: `import math

def sigmoid(z):
    return 1 / (1 + math.exp(-z))

x, y, rate = [1, 2], 1, 0.2
W, b = [[0.2, 0.4], [0.5, -0.3]], [0.1, 0.0]
v, c = [0.6, -0.4], 0.1

def forward():
    h = [sigmoid(W[j][0] * x[0] + W[j][1] * x[1] + b[j]) for j in range(2)]
    return h, v[0] * h[0] + v[1] * h[1] + c

h, out = forward()
print("before:", round(out, 3), "loss", round((out - y) ** 2, 3))

d = 2 * (out - y)                                         # blame at the output
blame = [d * v[j] * h[j] * (1 - h[j]) for j in range(2)]  # and at the hidden neurons

for j in range(2):
    v[j] -= rate * d * h[j]
    b[j] -= rate * blame[j]
    for i in range(2):
        W[j][i] -= rate * blame[j] * x[i]
c -= rate * d

h, out = forward()
print("after: ", round(out, 3), "loss", round((out - y) ** 2, 3))`, out: `before: 0.36 loss 0.409
after:  0.853 loss 0.022`, task: "Why is `blame` worked out before `v` changes? Move that line behind the loop in your head: what would go wrong?", answer: `# The blame must be measured with the OLD weights, those that made the mistake.
# With the new v, the gradient would belong to a network that never predicted anything.
print("first all gradients, then all updates")`, prints: "first all gradients, then all updates" }),
      scene("In NumPy, for XOR", `Now all four examples at once, as a matrix. Read the two lines after "backward" slowly. The first is p − y, from level 3. The second is the pattern from the last chapter: blame of the next layer × weights × slope of the bend. The slope of tanh is 1 − h².

Then change \`default_rng(1)\` to \`default_rng(0)\`. With those first weights, the same code gets stuck in a hollow and says 0.5 for two of the four. A local minimum, live. People simply start again with other weights.`, { v: "code", code: `import numpy as np

X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]])
y = np.array([[0], [1], [1], [0]])

rng = np.random.default_rng(1)
W1, b1 = rng.normal(0, 1, (2, 4)), np.zeros(4)
W2, b2 = rng.normal(0, 1, (4, 1)), np.zeros(1)

for step in range(5001):
    # forward
    h = np.tanh(X @ W1 + b1)
    p = 1 / (1 + np.exp(-(h @ W2 + b2)))
    loss = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
    # backward
    d2 = (p - y) / len(X)
    d1 = (d2 @ W2.T) * (1 - h ** 2)
    # update
    W2 -= 0.5 * h.T @ d2
    b2 -= 0.5 * d2.sum(axis=0)
    W1 -= 0.5 * X.T @ d1
    b1 -= 0.5 * d1.sum(axis=0)
    if step in (0, 100, 1000, 5000):
        print(step, round(loss, 4))

print(np.round(p.ravel(), 2))`, out: `0 0.6712
100 0.1231
1000 0.0051
5000 0.0009
[0. 1. 1. 0.]`, task: "Replace tanh by nothing: `h = X @ W1 + b1`, and its slope by 1. What loss does it get stuck at, and why?", answer: `import numpy as np
X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]]); y = np.array([[0], [1], [1], [0]])
rng = np.random.default_rng(0)
W1, b1, W2, b2 = rng.normal(0, 1, (2, 4)), np.zeros(4), rng.normal(0, 1, (4, 1)), np.zeros(1)
for step in range(5000):
    h = X @ W1 + b1
    p = 1 / (1 + np.exp(-(h @ W2 + b2)))
    d2 = (p - y) / 4
    d1 = d2 @ W2.T
    W2 -= 0.5 * h.T @ d2; b2 -= 0.5 * d2.sum(axis=0)
    W1 -= 0.5 * X.T @ d1; b1 -= 0.5 * d1.sum(axis=0)
# two straight layers are one straight layer, and that can only shrug: 0.5 for everything
print(np.round(p.ravel(), 2), round(float(np.log(2)), 4))`, prints: `[0.5 0.5 0.5 0.5] 0.6931` }),
      ask("In the NumPy code, W1.shape is (2, 4) and X.shape is (4, 2). What is the shape of X @ W1?", ["(4, 4)", "(2, 2)", "(4, 2)", "(2, 4)"], "Four examples, four hidden neurons. Here each example is a row, so the weights stand on the right."),
      scene("And with PyTorch", `Professionals don't write the backward part. *PyTorch* watches the forward part and finds the gradients by itself. How that works is the next chapter.

Look for the parts you know. \`loss.backward()\` is backpropagation, \`opt.step()\` the update. And \`zero_grad()\`? PyTorch adds new gradients to the old ones, so they have to be cleared.`, { v: "code", code: `import torch
from torch import nn

torch.manual_seed(1)
X = torch.tensor([[0., 0.], [0., 1.], [1., 0.], [1., 1.]])
y = torch.tensor([[0.], [1.], [1.], [0.]])

model = nn.Sequential(nn.Linear(2, 4), nn.Tanh(), nn.Linear(4, 1))
opt = torch.optim.SGD(model.parameters(), lr=0.5)
loss_of = nn.BCEWithLogitsLoss()        # sigmoid and cross-entropy in one

for step in range(5000):
    opt.zero_grad()
    loss = loss_of(model(X), y)
    loss.backward()
    opt.step()

print([round(p, 2) for p in torch.sigmoid(model(X)).ravel().tolist()])
print(sum(p.numel() for p in model.parameters()), "parameters")`, out: `[0.0, 1.0, 1.0, 0.0]
17 parameters`, task: "Count the 17 parameters by hand.", answer: `first = 2 * 4 + 4     # weights and biases of the hidden layer
second = 4 * 1 + 1    # and of the output
print(first + second)`, prints: "17" }),
      scene("Say it yourself", `You have written a neural network. Now teach it. Open *Ask Aethria* and explain backpropagation without a single formula, with the late parcel. Then a second time, with the chain rule.

If one of the two is hard for you, go back to "The whole round". That's not a step back. Everyone who is good at this has done it more than once.`, { v: "cards", items: [["What goes forward?", "The data, up to the prediction and the loss."], ["What goes backward?", "The blame: the slope of the loss, multiplied from layer to layer."], ["What changes?", "Weights and biases, all at once, against their gradients."], ["What never changes?", "The inputs and the targets."]] }),
    ], test: [
      ask("What comes right after the forward pass?", ["The loss", "The update", "New random weights", "The test set"], "No gradient without a loss."),
      ask("Why do the weights start random, and not all at 0?", ["Otherwise all hidden neurons would do and learn the same", "With zeros the loss would be 0 from the start, and there is nothing to learn", "Random numbers are closer to the answer", "Because 0 has no logarithm"], "Equal neurons get equal gradients, so they stay equal for ever. Chance makes them different."),
      ask("What does loss.backward() do in PyTorch?", ["It works out the gradient for every parameter", "It moves every weight one step against its gradient", "It undoes the last step", "It clears the gradients"], "The change itself comes with opt.step()."),
      ask("You forget opt.zero_grad(). What happens?", ["Gradients of old steps are added to the new ones", "Nothing, it's only for tidiness", "The weights become 0", "The gradients of this step are lost, so no weight can move"], "PyTorch adds them up on purpose. That's useful at times, but not here."),
      ask("When may the weights be changed?", ["After all gradients have been worked out", "Between two layers on the way back", "During the forward pass", "As soon as the blame has reached the layer that they belong to"], "Every gradient belongs to the weights that made the prediction."),
    ] },
  ] },
  { name: "Going deep", goal: "What turns a network that works on paper into one that works in the world.", art: "blocks", chapters: [
    { slug: "autodiff", title: "Gradients by themselves", hook: "How can PyTorch know the derivative of code that you wrote five minutes ago?", steps: [
      scene("The bill and its lines", `The bill in a restaurant is wrong. So you go back line by line: dish × price, plus tax, minus discount. Each line does one simple thing, and so each can be checked on its own.

A program does the same. However long your formula is, the computer only carries out small steps: add, multiply, e to the power of. Write down each step, and you can go back through them.`),
      scene("The computational graph", `Take f = (a + b) × c, with a = 2, b = 3 and c = 4. The computer does two steps: first d = a + b, then f = d × c.

Draw a dot for every value and an arrow for "is used in", and you have a *computational graph*. Values run forwards through it, slopes run backwards.`, { v: "work", rows: [["Forward: d = a + b", "2 + 3", "5"], ["Forward: f = d × c", "5 × 4", "20"], ["Backward: we begin with ∂f/∂f", "", "1", "f changes exactly as fast as itself."], ["A times: ∂f/∂d is the other factor, c", "1 × 4", "4"], ["And ∂f/∂c is the other factor, d", "1 × 5", "5"], ["A plus hands it on unchanged: ∂f/∂a", "4 × 1", "4"], ["∂f/∂b", "4 × 1", "4"]] }, "Plus passes the slope on. Times swaps: each factor gets the other one."),
      ask("f = a × b with a = 6 and b = −2. What is ∂f/∂a?", ["−2", "6", "−12", "1"], "Each factor gets the other one."),
      scene("When a value is used twice", `f = a × a + a, with a = 3. The value a goes out by three ways: twice into the times, once into the plus. You know the rule from level 2: work out each way, then add.`, { v: "work", rows: [["Forward", "3 × 3 + 3", "12"], ["First way: the other factor", "", "3"], ["Second way: the other factor", "", "3"], ["Third way: through the plus", "", "1"], ["Added up", "3 + 3 + 1", "7", "Check: the derivative of a² + a is 2a + 1, and that's 7."]] }),
      scene("Build it", `*Automatic differentiation* sounds like a machine the size of a house. It's these lines. Each value remembers who made it, and how to hand the blame back.

That's really how PyTorch works inside, only with matrices in place of single numbers and with many more kinds of steps.`, { v: "code", code: `class Value:
    def __init__(self, data, parents=(), back=lambda g: ()):
        self.data, self.grad = data, 0.0
        self.parents, self.back = parents, back

    def __add__(self, o):
        return Value(self.data + o.data, (self, o), lambda g: (g, g))

    def __mul__(self, o):
        return Value(self.data * o.data, (self, o),
                     lambda g: (g * o.data, g * self.data))

    def backward(self):
        order, seen = [], set()
        def visit(v):
            if v not in seen:
                seen.add(v)
                for p in v.parents:
                    visit(p)
                order.append(v)
        visit(self)
        self.grad = 1.0
        for v in reversed(order):
            for p, g in zip(v.parents, v.back(v.grad)):
                p.grad += g

a, b, c = Value(2), Value(3), Value(4)
f = (a + b) * c
f.backward()
print(f.data, a.grad, b.grad, c.grad)

a = Value(3)
f = a * a + a
f.backward()
print(f.data, a.grad)`, out: `20 4.0 4.0 5.0
12 7.0`, task: "Which character in the code makes sure that several ways are added up? What would come out for a * a + a without it?", answer: `# It's the + in "p.grad += g". With a plain =, each way would overwrite the one before,
# and in place of 3 + 3 + 1 only the way written last would be left.
print(3 + 3 + 1)`, prints: "7" }),
      scene("The same in PyTorch", `\`requires_grad=True\` says: remember what happens to this value. After \`backward()\`, the slope is in \`.grad\`.`, { v: "code", code: `import torch

a = torch.tensor(2.0, requires_grad=True)
b = torch.tensor(3.0, requires_grad=True)
c = torch.tensor(4.0, requires_grad=True)

f = (a + b) * c
f.backward()
print(a.grad.item(), b.grad.item(), c.grad.item())`, out: `4.0 4.0 5.0`, task: "Let PyTorch find the slope of (wx + b − y)² at x = 2, w = 3, b = 1, y = 10. In level 2 you got −12 by hand.", answer: `import torch
w = torch.tensor(3.0, requires_grad=True)
((w * 2 + 1 - 10) ** 2).backward()
print(w.grad.item())`, prints: "-12.0" }),
    ], test: [
      ask("What is a computational graph?", ["All small steps of a calculation and how they depend on each other", "A drawing of the loss over time", "A drawing of all the neurons that shows how large each of the weights is", "A map of the training data"], "It's built while the program runs forward."),
      ask("What does a plus do with the slope on the way back?", ["It hands it on unchanged to both sides", "It splits it into halves", "It swaps the two sides", "It gives the larger share to the larger of the two"], "a up by 1, sum up by 1."),
      ask("f = x × y × 5 with x = 2, y = 3. What is ∂f/∂x?", ["15", "30", "10", "5"], "Everything x is multiplied by: 3 × 5."),
      ask("Why does the backward pass begin with 1?", ["The slope of the result with respect to itself is 1", "One example is put in at a time, so there is one gradient", "The learning rate is 1", "Because 0 is not allowed"], "∂f/∂f = 1. From there the chain rule goes on."),
      ask("Why does training need more memory than only predicting?", ["The values in between are kept for the way back", "The weights are stored twice as text", "The weights have to be kept from every step since the start", "Gradients are larger than weights"], "The slope of a times needs the other factor, so nothing may be forgotten until then."),
    ] },
    { slug: "optimizers", title: "Better ways downhill", hook: "The same gradient, four different walkers.", steps: [
      scene("Asking a hundred people, not a million", `Before each step, our loop looked at all examples. With four receipts, that's fine. With a billion sentences, you'd wait weeks for a single step.

If you want to know what people in Indore think, you don't ask all of them. You ask a hundred, chosen by chance. That's rough, but good enough.

So take a small random handful for each step, a *mini-batch*. This is *stochastic gradient descent*, SGD. "Stochastic" just means: with chance in it.`, undefined, "A rough gradient, many times, beats an exact one, seldom. And the wobble helps to get out of small hollows."),
      scene("The long valley", `Most loss landscapes aren't round bowls. They're long, narrow valleys: steep to the sides, gentle along the bottom. The gradient mostly points at the nearest wall.

Let each of the four walk. Look at the path, not only at the last number.`, { v: "race" }),
      scene("Momentum: a ball instead of a walker", `A ball keeps its speed. If the slope keeps pointing the same way, it gets faster. If it changes from left to right and back, that cancels out.

In numbers: v = 0.9 × v + g, then w = w − η × v. It keeps 90 % of its old speed and adds the new slope. Suppose the slope is 4 each time.`, { v: "work", rows: [["Step 1", "0.9 × 0 + 4", "4"], ["Step 2", "0.9 × 4 + 4", "7.6"], ["Step 3", "0.9 × 7.6 + 4", "10.84"], ["After very many steps", "4 ÷ (1 − 0.9)", "40", "Ten times as fast as without."], ["If the slope flips, +4 and then −4", "0.9 × 4 − 4", "−0.4", "The zigzag is almost gone."]] }),
      scene("RMSprop: shoes for each foot", `Another idea: give every weight a step of its own. Where the slopes have been large, step carefully. Where they were small, dare more.

So we keep a running average of the *squared* slopes, s, and divide the step by its root. Two weights, one with a slope of 100, one with 0.1. To keep it simple, let's say their slopes have been the same for a while, so s = g².`, { v: "work", rows: [["Steep weight, plain SGD, η = 0.01", "0.01 × 100", "1"], ["Flat weight, plain SGD", "0.01 × 0.1", "0.001", "A thousand times smaller. It will never arrive."], ["Steep weight, RMSprop", "0.01 × 100 ÷ √(100²)", "0.01"], ["Flat weight, RMSprop", "0.01 × 0.1 ÷ √(0.1²)", "0.01", "Now both walk at the same pace."]] }),
      scene("Adam: both together", `*Adam* keeps two running averages: m of the slopes, like momentum, and v of their squares, like RMSprop. Both begin at 0 and are therefore much too small at first, so Adam corrects that.

Here is its first step, for a slope of 4 and η = 0.1. In books the factors are called β₁ = 0.9 and β₂ = 0.999.`, { v: "work", rows: [["m", "0.9 × 0 + 0.1 × 4", "0.4"], ["v", "0.999 × 0 + 0.001 × 4²", "0.016"], ["m corrected", "0.4 ÷ (1 − 0.9)", "4"], ["v corrected", "0.016 ÷ (1 − 0.999)", "16"], ["The step", "0.1 × 4 ÷ √(16)", "0.1", "Exactly η. With a slope of 4,000 it would be the same."]] }, "Adam: direction from momentum, step size from RMSprop. A good first choice, not always the best."),
      ask("The loss jumps up and down from step to step, but falls over time. What is this?", ["Normal with mini-batches", "A sure sign of a bug", "Overfitting", "A vanishing gradient"], "Every batch is a slightly different exam. Look at the average over many steps."),
      scene("In code", `Four lines each. When someone says "we used Adam", this is what they mean.`, { v: "code", code: `import math

def grad(w):
    return 2 * (w - 3)

w, v = -1.0, 0.0                       # momentum
for t in range(100):
    v = 0.9 * v + grad(w)
    w -= 0.02 * v
print("momentum", round(w, 2))

w, m, v = -1.0, 0.0, 0.0               # Adam
for t in range(1, 201):
    g = grad(w)
    m = 0.9 * m + 0.1 * g
    v = 0.999 * v + 0.001 * g * g
    w -= 0.1 * (m / (1 - 0.9 ** t)) / (math.sqrt(v / (1 - 0.999 ** t)) + 1e-8)
print("adam", round(w, 2))`, out: `momentum 2.99
adam 3.0` }),
    ], test: [
      ask("What is a mini-batch?", ["A small random part of the training data for one step", "All the examples that the model got wrong in the last epoch", "A small network", "The first layer"], "The gradient is estimated from these few examples."),
      ask("What does momentum do in a narrow valley?", ["Sideways movements cancel, the way forward adds up", "It makes the valley wider", "It raises the loss on purpose", "The learning rate grows with each step, until the walls are gone"], "Like a heavy ball."),
      ask("What is special about RMSprop?", ["Each weight gets a step size of its own", "It measures the slope several times and takes the best", "It works without a learning rate", "It uses all data for each step"], "The step is divided by the usual size of that weight's slope."),
      ask("Adam puts together which two ideas?", ["Momentum and RMSprop", "Dropout and momentum", "Softmax and sigmoid", "Batch normalization and SGD"], "One for the direction, one for the step size."),
      ask("1,000 examples, batches of 50. How many steps are in one epoch?", ["20", "50", "1,000", "950"], "1,000 ÷ 50 = 20 batches, and one step for each."),
    ] },
    { slug: "keep-it-honest", title: "Keeping it honest", hook: "Dev from level 1 is back, with a million parameters.", steps: [
      scene("Too much memory", `Remember Dev, who learned the answers by heart? A big network is Dev with a perfect memory. It could simply store every example, and be useless for new ones.

More data is the best medicine. But when there is no more, you can make learning by heart uncomfortable. That's called *regularization*.`),
      scene("A tax on big weights", `Curves that swing wildly need huge weights. So let's put a tax on them: add the squares of the weights to the loss, times a small number λ (lambda). This is *L2 regularization*, or *weight decay*.

Now a weight may only be large if it really earns its price.`, { v: "work", rows: [["Loss of the predictions", "", "2"], ["Tax for the weights 3 and −2, λ = 0.1", "0.1 × (3² + (−2)²)", "1.3"], ["The total to make small", "2 + 1.3", "3.3"], ["The tax adds to the gradient of w = 3", "2 × 0.1 × 3", "0.6", "Each step pulls the weight a little towards 0."]] }, "New loss = mistakes + λ × (sum of the squared weights)."),
      scene("Dropout: someone is always missing", `In a good team, no one is the only person who knows the password. How do you get there? Send a few people home every day, chosen by chance. The rest have to manage.

*Dropout* does this with neurons. In each training step, it switches off a random part. To keep the sum about the same, the others are made larger. When the model is used for real, everyone is present.`, { v: "work", rows: [["Four neurons say", "", "2, 4, 1, 3"], ["Two are switched off by chance", "", "2, 0, 0, 3", "Half of them, so we keep a share of 0.5."], ["First survivor, made larger", "2 ÷ 0.5", "4"], ["Second survivor", "3 ÷ 0.5", "6"], ["Sum before", "2 + 4 + 1 + 3", "10"], ["Sum now", "4 + 0 + 0 + 6", "10", "Exactly equal here by luck. On average it always is."]] }),
      ask("When is dropout switched on?", ["Only while training", "Only while testing", "Always", "Only in the first epoch"], "In use, you want the whole team. Forgetting model.eval() in PyTorch is a classic mistake."),
      scene("Batch normalization", `Each layer learns from what the layer before it says. But that one is changing too. It's like learning from a book that somebody is rewriting.

*Batch normalization* calms this down. For each neuron, it takes the values of the whole batch, subtracts their mean and divides by their standard deviation. Remember the waiting times 2, 4, 4 and 6?`, { v: "work", rows: [["Mean", "(2 + 4 + 4 + 6) ÷ 4", "4"], ["Standard deviation", "√(2)", "1.4142"], ["2 becomes", "(2 − 4) ÷ 1.4142", "−1.4142"], ["4 becomes", "(4 − 4) ÷ 1.4142", "0"], ["6 becomes", "(6 − 4) ÷ 1.4142", "1.4142", "Mean 0, spread 1. Then two learned numbers may stretch and shift it again."]] }, "Batch norm looks across the batch, layer norm across one example. Transformers use layer norm."),
      scene("More that helps", `Which of these would you try first if training loss is low and test loss high?`, { v: "cards", items: [["Early stopping", "Watch the loss on a validation set, and stop when it starts to rise."], ["Data augmentation", "Turn, cut or brighten the pictures. A cat is still a cat."], ["A smaller network", "Fewer knobs, less to remember with."], ["More data", "Nearly always the best, and nearly always the most expensive."]] }),
      scene("In PyTorch", `One line each, and now you know what's behind them. See what dropout does in training, and what it does after \`eval()\`.`, { v: "code", code: `import torch
from torch import nn

torch.manual_seed(0)
drop = nn.Dropout(0.5)
x = torch.ones(8)

drop.train()
print(drop(x).tolist())
drop.eval()
print(drop(x).tolist())

norm = nn.BatchNorm1d(1)
print(norm(torch.tensor([[2.], [4.], [4.], [6.]])).ravel().detach().numpy().round(3))`, out: `[0.0, 0.0, 2.0, 0.0, 0.0, 0.0, 2.0, 2.0]
[1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]
[-1.414  0.     0.     1.414]`, task: "Why do the survivors print 2.0 and not 1.0?", answer: `# Half of them are missing, so each of the others counts double.
# The expected sum stays the same: 0.5 * 2.0 + 0.5 * 0.0
print(0.5 * 2.0 + 0.5 * 0.0)`, prints: "1.0" }),
    ], test: [
      ask("What does weight decay do?", ["It pulls weights towards 0 unless they earn their size", "It removes those weights that have changed the least in the last step", "It lowers the learning rate", "It removes training examples"], "A tax on large weights."),
      ask("Why does dropout help against overfitting?", ["No neuron can rely on one certain other neuron", "The network becomes smaller for good, so it has fewer weights", "It makes the network faster", "It removes the noise from the data"], "Knowledge has to be spread out."),
      ask("Values 1 and 5, mean 3, standard deviation 2. What does 5 become when normalized?", ["1", "2", "5", "0"], "Subtract the mean, then divide: (5 − 3) ÷ 2 = 1."),
      ask("What tells you to stop early?", ["The validation loss starts to rise", "The training loss is not yet 0", "The gradient is negative", "The training loss falls more slowly than it did before"], "From there on it only learns by heart."),
      ask("λ is far too large. What happens?", ["Underfitting: all weights stay near 0", "Overfitting", "The gradients explode", "Overfitting: the model stores each of the examples"], "The tax becomes more important than the task."),
    ] },
    { slug: "pictures-and-sentences", title: "Pictures and sentences", hook: "A cat in the corner is still a cat. And \"dog bites man\" is not \"man bites dog\".", steps: [
      scene("The problem with photos", `A small photo has 200 × 200 dots, each with three colours: 120,000 numbers. A layer with only 1,000 neurons would need 120 million weights. And it would have to learn a cat on the left and a cat on the right separately.

How do you look for a friend in a crowd? You don't take in everything at once. Your eye moves, and looks for *the same thing* at every place.`),
      scene("A window that slides", `A *convolution* does that. A small window of weights, the *filter*, slides over the picture. At each place it makes a dot product with what lies under it. A large answer means: here is what I'm looking for.

Tap the squares of the answer and follow the sum.`, { v: "filter" }, "Nine weights, used everywhere. And nobody designs the filters: gradient descent finds them."),
      scene("How large is the answer?", `The window can't stand over the edge, so the answer is a bit smaller. You can put a frame of zeros around the picture, *padding* p. Or let the window jump further, *stride* s.

The size is (n + 2p − k) ÷ s + 1, for a picture of n dots and a window of k.`, { v: "work", rows: [["n = 5, k = 3", "(5 + 2 × 0 − 3) ÷ 1 + 1", "3", "As in the scene before."], ["n = 28, k = 3, padding 1", "(28 + 2 × 1 − 3) ÷ 1 + 1", "28", "The size stays."], ["n = 28, k = 2, stride 2", "(28 + 2 × 0 − 2) ÷ 2 + 1", "14", "Half the size. *Max pooling* often does this: it keeps the largest of four."], ["Weights: 16 filters on 3 colours", "16 × (3 × 3 × 3 + 1)", "448", "Not 120 million."]] }),
      ask("What does a CNN gain by using the same filter everywhere?", ["Far fewer weights, and it finds a thing wherever it is", "It needs no training", "The picture gets sharper", "Colours no longer matter"], "This is called weight sharing."),
      scene("Sentences have an order", `A picture lies there all at once. A sentence comes word by word, and what came before matters. So a network for language needs a *memory*.

A *recurrent network*, RNN, reads one word, mixes it with its memory, and takes the new memory on to the next word. h = tanh(0.5 × x + 0.8 × h). The same two weights at every step. Let's give it a 1 and then only zeros.`, { v: "work", rows: [["Step 1, x = 1", "tanh(0.5 × 1 + 0.8 × 0)", "0.4621"], ["Step 2, x = 0", "tanh(0.5 × 0 + 0.8 × 0.4621)", "0.3537", "It still remembers the 1."], ["Step 3, x = 0", "tanh(0.5 × 0 + 0.8 × 0.3537)", "0.2756", "But it fades."], ["The blame, 50 steps back, at best", "0.8^50", "0.00001427", "The vanishing gradient again: it can't learn from long ago."]] }),
      scene("Gates against forgetting", `The *LSTM* has a second memory, the cell, and three gates. Each gate is a sigmoid between 0 (closed) and 1 (open). New cell = forget gate × old cell + input gate × new idea.

It's a plus, not a chain of products. If the forget gate is near 1, the blame walks back almost unharmed. The *GRU* is its smaller sister, with two gates and one memory.`, { v: "work", rows: [["Old cell 2, forget gate 0.9", "0.9 × 2", "1.8", "Keep most of it."], ["New idea 1, input gate 0.5", "0.5 × 1", "0.5", "Let half of it in."], ["New cell", "1.8 + 0.5", "2.3"], ["GRU: old 2, new 1, update gate 0.25", "(1 − 0.25) × 2 + 0.25 × 1", "1.75", "One gate decides on both: what stays and what is new."]] }),
      scene("The queue in front of the counter", `Even an LSTM has a weakness that no gate cures: it reads word by word. Word 100 has to wait for word 99. A graphics card that could do thousands of things at once stands in line.

And everything it has read must fit into one memory of a fixed size. Try to remember a whole book as a single thought.

What if every word could look at every other one directly, all at the same time? That's level 6.`, { v: "cards", items: [["CNN", "Looks nearby, everywhere the same. Strong with pictures."], ["RNN", "Reads in order, but forgets quickly."], ["LSTM and GRU", "Gates protect the memory. Still word by word."], ["Transformer", "Everyone looks at everyone at the same time."]] }),
    ], test: [
      ask("A 3 × 3 filter on one colour channel, with a bias. How many parameters?", ["10", "9", "3", "As many as the picture has dots"], "Nine weights and one bias, no matter how large the picture is."),
      ask("A picture of 32 × 32, window 5, no padding, stride 1. How wide is the answer?", ["28", "27", "32", "6"], "No padding, stride 1: 32 − 5 + 1 = 28."),
      ask("What does the h in an RNN stand for in practice?", ["The memory of what was read so far", "The learning rate", "The number of words", "The number of hidden layers that the word has passed"], "The hidden state. It's handed on from word to word."),
      ask("Why does an LSTM remember longer than a simple RNN?", ["Its cell is changed by adding, with gates that can stay open", "It reads the sentence twice", "It reads the sentence from both ends and compares the two memories in the middle", "It uses larger numbers"], "So the gradient isn't multiplied by a small factor at each step."),
      ask("What do all recurrent networks have against them?", ["They read one step after another, so they can't use the hardware fully", "They can't read numbers", "They need pictures", "They need a new set of weights for every single word, so they grow with the length of the text"], "This, and long distances, made room for the transformer."),
    ] },
  ] },
  { name: "Inside a language model", goal: "From words to vectors, from vectors to attention, and from there to a model that writes.", art: "robot", chapters: [
    { slug: "words-to-numbers", title: "Words become numbers", hook: "A network can only multiply. So how does it read?", steps: [
      scene("A shop with a catalogue", `In a big warehouse, nobody shouts "the blue cup with the crack". Every article has a number. That's how a model begins too: it cuts the text into pieces, *tokens*, and looks up the number of each.

Why pieces and not whole words? With whole words, every spelling mistake and every new name would be unknown. With single letters, a sentence would get very long. So one takes the middle: frequent words as a whole, rare ones in parts.`, { v: "cards", items: [["\"the\"", "Very frequent: one token."], ["\"unbelievably\"", "Rarer: perhaps un, believ, ably. How exactly depends on the model."], ["\"नमस्ते\"", "Works as well, but often takes more tokens than an English word."], ["*Vocabulary*", "The list of all tokens a model knows. Often 50,000 to 200,000."]] }),
      scene("How the pieces are found", `Nobody writes that list by hand. The usual way is called *byte pair encoding*. Begin with single letters. Count which two neighbours appear most often, and glue them together. Count again, glue again, a few ten thousand times.`, { v: "code", code: `from collections import Counter

words = ["low"] * 5 + ["lower"] * 2 + ["newest"] * 6 + ["widest"] * 3
split = [list(w) for w in words]

for round_ in range(4):
    pairs = Counter()
    for w in split:
        pairs.update(zip(w, w[1:]))
    (a, b), often = pairs.most_common(1)[0]
    print(a + b, often)
    for w in split:
        i = 0
        while i < len(w) - 1:
            if (w[i], w[i + 1]) == (a, b):
                w[i:i + 2] = [a + b]
            i += 1

print(split[7])`, out: `es 9
est 9
lo 7
low 7
['n', 'e', 'w', 'est']`, task: "Put \"slowest\" into the list ten times. Which pair is glued first now? Count before you run it.", answer: `from collections import Counter
words = ["low"] * 5 + ["lower"] * 2 + ["newest"] * 6 + ["widest"] * 3 + ["slowest"] * 10
pairs = Counter()
for w in words:
    pairs.update(zip(w, w[1:]))
print(pairs.most_common(3))`, prints: `[(('e', 's'), 19), (('s', 't'), 19), (('w', 'e'), 18)]` }),
      scene("A number isn't a meaning", `Token 4711 isn't "more" than token 12. The number is only a place in a list. So each token gets a vector, its *embedding*: a row of numbers that are learned, just like weights.

At first they are random. During training, words that are used alike move closer together. Let's take two numbers per word, which one can still draw. How alike are tea and coffee? You know the tool: the dot product. Divided by both lengths, it's called *cosine similarity*.`, { v: "work", rows: [["tea (0.9, 0.1) · coffee (0.8, 0.2)", "0.9 × 0.8 + 0.1 × 0.2", "0.74"], ["Length of tea", "√(0.9² + 0.1²)", "0.9055"], ["Length of coffee", "√(0.8² + 0.2²)", "0.8246"], ["Similarity of tea and coffee", "0.74 ÷ (0.9055 × 0.8246)", "0.9911", "Close to 1: nearly the same direction."], ["tea · bus (0.1, 0.9)", "0.9 × 0.1 + 0.1 × 0.9", "0.18"], ["Similarity of tea and bus", "0.18 ÷ (0.9055 × 0.9055)", "0.2195", "Little in common."]] }, "Embedding: a learned vector for each token. Near means similar."),
      ask("Where do the numbers in an embedding come from?", ["They are learned by gradient descent, like weights", "A dictionary contains them", "People choose them", "They are the letters as numbers"], "The table of embeddings is just the first weight matrix of the model."),
      scene("Who stands where?", `In a transformer, all tokens are read at once. Then "dog bites man" and "man bites dog" would be the same bag of words. So each token also gets its *position*: a second vector, added to the first.

The first transformer used waves for it. Think of a clock: the second hand moves fast, the hour hand slowly, and together they name every moment. *Sine* and *cosine* are such round movements: they say how high and how far right the tip of a hand is.`, { v: "work", rows: [["Position 1, fast hand: height", "sin(1 ÷ 1)", "0.8415"], ["Position 1, fast hand: to the right", "cos(1 ÷ 1)", "0.5403"], ["Position 1, slow hand: height", "sin(1 ÷ 100)", "0.01"], ["Position 2, fast hand: height", "sin(2 ÷ 1)", "0.9093"], ["Position 2, slow hand: height", "sin(2 ÷ 100)", "0.02", "The slow hand has hardly moved. Together they never look the same."]] }, "Input of a transformer = embedding + position."),
      scene("Turning the vectors", `Many newer models do it another way, with *rotary* positions: they turn the vectors, further for each place in the text. The angle between two tokens then says how far apart they are, no matter where in the text they stand.

You know the tool for it: the matrix "Turn" from level 3. Nothing you've learned was only for school.`, { v: "matrix" }),
    ], test: [
      ask("What is a token?", ["A piece of text with a number of its own", "The number of times that a word appears in the training text", "The password of a model", "A weight in the last layer"], "It can be a word, a part of a word or a sign."),
      ask("Two embeddings point in nearly the same direction. What does that suggest?", ["The tokens are used in a similar way", "The tokens have the same length", "The tokens stand next to each other", "One of them is wrong"], "Cosine similarity close to 1."),
      ask("Why does a transformer need positions?", ["It reads all tokens at once and would not know their order", "Attention can only compare tokens if both are at the same place in the text", "To count the letters", "Because embeddings are too long"], "Without them, a sentence is only a bag of words."),
      ask("A vocabulary of 50,000 tokens, embeddings of 300 numbers. How many parameters has the table?", ["15 million", "50,300", "300", "1.5 million"], "One row of 300 numbers for each token: 50,000 × 300."),
      ask("Why not make every word one token?", ["New names and spelling mistakes would be unknown", "A model can never have more than a few hundred tokens in its list", "The sentences would become longer", "Softmax works only with letters"], "Pieces can build any word, even one that nobody has written yet."),
    ] },
    { slug: "attention", title: "Attention", hook: "\"The cat drank milk because it was hungry.\" Who is \"it\"?", steps: [
      scene("You knew it at once", `Who was hungry, the milk or the cat? You didn't have to think. While reading "it", your mind looked back and took something from "cat".

*Attention* gives this ability to a model: every token looks at the others and takes from each as much as it needs. Tap "it", then some other words.`, { v: "focus" }),
      scene("Query, key, value", `Picture a library. You come with a question. On the back of each book there's a label. You compare your question with the labels, and take most from the books that fit.

Each token makes three vectors out of its embedding, with three learned matrices.`, { v: "cards", items: [["*Query*, q = W_Q x", "What am I looking for? \"It\" looks for a noun it could stand for."], ["*Key*, k = W_K x", "What do I offer? \"Cat\" says: a noun, an animal."], ["*Value*, v = W_V x", "What you get from me, if you listen."], ["Why three?", "What I seek, what I offer and what I say aren't the same. The matrices are learned, so the model decides."]] }),
      scene("The sum, with real numbers", `One token asks three others. How well do question and label fit? The dot product, of course. Then we divide by the root of the length of the vectors, here √4 = 2. Then softmax makes shares of it. Then we mix the values by these shares.

To keep it readable, each value here is only one number: 10, 20 and 30.`, { v: "work", rows: [["Scores q · k", "", "4, 2, 0"], ["Divided by √(4)", "4 ÷ √(4)", "2", "And 1 and 0 for the others."], ["Share of the first", "e^(2) ÷ (e^(2) + e^(1) + e^(0))", "0.6652"], ["Share of the second", "e^(1) ÷ (e^(2) + e^(1) + e^(0))", "0.2447"], ["Share of the third", "e^(0) ÷ (e^(2) + e^(1) + e^(0))", "0.09"], ["The new value", "0.6652 × 10 + 0.2447 × 20 + 0.09 × 30", "14.246", "Mostly the first, with a bit of the others."]] }, "Attention(Q, K, V) = softmax(QKᵀ ÷ √d) V. You know every sign in it now."),
      ask("Why are the scores divided by √d?", ["Long vectors make large scores, and softmax would become too sharp to learn", "To make them whole numbers", "To get chances above 1", "So that the values disappear"], "With a very sharp softmax, one share is almost 1, and the slopes are almost 0."),
      scene("No peeking", `A model that learns to write must guess the next word. If it can already see that word, it learns nothing. So every token may only look *back*.

It's done with a simple trick: before the softmax, the scores of all later tokens are set to minus infinity. e to the power of that is 0. This is called a *causal mask*.`, { v: "work", rows: [["Scores 2 and 1, and a later token", "", "2, 1, −∞"], ["Share of the first", "e^(2) ÷ (e^(2) + e^(1) + 0)", "0.7311"], ["Share of the second", "e^(1) ÷ (e^(2) + e^(1) + 0)", "0.2689"], ["Share of the later one", "0 ÷ (e^(2) + e^(1) + 0)", "0", "As if it weren't there."]] }),
      scene("Many heads", `One look is not enough. In a sentence, one wants to know who does something, another where it happens, a third what "it" stands for. So there are several attentions side by side, each with its own small matrices: *multi-head attention*.

The vector is divided among them, and the answers are put together again at the end.`, { v: "work", rows: [["Length of a token's vector", "", "512"], ["Divided among 8 heads", "512 ÷ 8", "64", "Each head works with 64 numbers."], ["Pairs in a text of 1,000 tokens", "1,000 × 1,000", "1000000", "Everyone looks at everyone."], ["In a text twice as long", "2,000 × 2,000", "4000000", "Four times the work. That's why long texts are expensive."]] }),
      scene("Attention in ten lines", `Look at the last row of the weights: the last token may look at all three. The first row has only itself.`, { v: "code", code: `import numpy as np

def softmax(z):
    e = np.exp(z - z.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)

def attention(X, WQ, WK, WV):
    Q, K, V = X @ WQ, X @ WK, X @ WV
    scores = Q @ K.T / np.sqrt(K.shape[1])
    later = np.triu(np.ones_like(scores), 1) == 1
    scores[later] = -np.inf
    share = softmax(scores)
    return share @ V, share

X = np.array([[1., 0.], [0., 1.], [1., 1.]])     # three tokens, two numbers each
I = np.eye(2)                                    # matrices that change nothing, to begin with
new, share = attention(X, I, I, I)
print(np.round(share, 2))
print(np.round(new, 2))`, out: `[[1.   0.   0.  ]
 [0.33 0.67 0.  ]
 [0.25 0.25 0.5 ]]
[[1.   0.  ]
 [0.33 0.67]
 [0.75 0.75]]`, task: "Check the last row of the shares on paper. The third token is (1, 1). Its scores are 1, 1 and 2, each divided by √2.", answer: `import math
e = [math.exp(s / math.sqrt(2)) for s in (1, 1, 2)]
print([round(x / sum(e), 2) for x in e])`, prints: `[0.25, 0.25, 0.5]` }),
    ], test: [
      ask("What do query and key do together?", ["Their dot product says how much one token listens to another", "They form the position", "Together they are the new vector that a token takes on to the next block", "They split words into tokens"], "A high score, a large share."),
      ask("What do the attention shares of one token add up to?", ["1", "0", "The number of tokens", "The length of the vector"], "They come out of a softmax."),
      ask("What does the causal mask prevent?", ["That a token sees the ones after it", "That a token listens to itself more than to the others", "That the text gets too long", "That two heads look alike"], "Otherwise it could simply copy the answer while it learns."),
      ask("A text becomes three times as long. How does the work for full attention grow?", ["Nine times", "Three times", "Six times", "Not at all"], "Every token with every token: 3 × 3."),
      ask("Why several heads?", ["Each can look for a different kind of relation", "So that one can fail", "So that each token gets a head that belongs only to it", "Because a head can only see one word"], "What they look for is learned, not laid down by us."),
    ] },
    { slug: "transformer", title: "The transformer and the LLM", hook: "Guess the next word. Do it well enough, and it looks like thinking.", steps: [
      scene("One block, many times", `A *transformer* is a stack of equal blocks. In each one, two things happen. First the tokens talk to each other: attention. Then each thinks for itself: a small network with two layers, the *feed-forward* part.

Around both there's a free road past them, x + layer(x), and a normalization. You met both in levels 4 and 5, as medicine against vanishing gradients.`, { v: "order", items: ["Cut the text into tokens", "Look up embeddings, add positions", "Attention: tokens listen to each other", "Feed-forward: each token by itself", "Repeat the block many times", "One score for every token of the vocabulary", "Softmax: chances for the next token"] }, "Attention mixes between tokens. Feed-forward works within each token."),
      scene("Counting the weights", `Where do the billions come from? Take one block with vectors of 512 numbers, and leave out the biases. In the feed-forward part, the middle is usually four times as wide.`, { v: "work", rows: [["Attention: Q, K, V and the output", "4 × 512 × 512", "1048576"], ["Feed-forward, there and back", "2 × 512 × 2048", "2097152"], ["One block", "1048576 + 2097152", "3145728", "Three million, for one small block."], ["12 blocks", "12 × 3145728", "37748736"], ["Embeddings for 50,000 tokens", "50,000 × 512", "25600000", "Large models have far wider vectors and many more blocks."]] }),
      scene("Learning by guessing", `A *large language model* learns with a game that needs no teacher: hide the next word, and guess it. The text itself holds the answer. This is *pretraining*, on a gigantic amount of text.

The loss is an old friend: cross-entropy, −ln of the chance that the right token got. e to the power of it is called *perplexity*: among how many equal candidates the model is, so to speak, wavering.`, { v: "work", rows: [["The right token got 0.25", "−ln(0.25)", "1.3863"], ["Perplexity", "e^(1.3863)", "4", "As unsure as with four equal choices."], ["The right token got 0.9", "−ln(0.9)", "0.1054"], ["Pure guessing among 50,000", "−ln(1 ÷ 50,000)", "10.8198", "Here a new model begins. If yours starts much higher, look for a bug."]] }),
      scene("Backpropagation in an LLM", `How does a model with billions of weights learn? Exactly like your nine. Forward, loss, backward, update.

At the end stands softmax with cross-entropy, so the blame at each score is p − y, as in level 3. Say the scores gave the chances 0.7, 0.2 and 0.1, and the second token was right.`, { v: "work", rows: [["Blame at score 1", "0.7 − 0", "0.7", "Down with it."], ["Blame at score 2, the right one", "0.2 − 1", "−0.8", "A negative slope: this score should rise."], ["Blame at score 3", "0.1 − 0", "0.1"], ["All together", "0.7 − 0.8 + 0.1", "0", "What one wins, the others lose."]] }, "From there it goes back through every block, over the free roads, down to the embeddings."),
      ask("Is a language model corrected by people at every word while it is pretrained?", ["No, the next word of the text is the answer", "Yes, by many teachers", "Yes, but only in English", "No, it learns without a loss"], "That's why it can learn from so much text. It's called self-supervised learning."),
      scene("How it writes", `Ready to write: put in a text, get the chances for the next token, pick one, put it at the end, and begin again. Word by word. There's no plan stored anywhere. There's only the text so far.

How bravely it picks is decided by the *temperature*: the scores are divided by it before the softmax. Move it.`, { v: "heat", before: "In the morning Kabir drinks a cup of", words: [["tea", 3], ["coffee", 2.2], ["milk", 1], ["water", 0.6], ["petrol", -2]] }),
      scene("The smallest language model", `Is it possible without a transformer? Yes, only badly. This one looks at a single letter and guesses the next. The learning part is what you know: softmax, cross-entropy, p − y.

It learns from a few names, and the loss falls. Every GPT is this program, with a much better eye for what came before.`, { v: "code", code: `import numpy as np

names = ["asha", "kabir", "meera", "riya", "dev", "isha", "anil", "mira"]
letters = sorted(set("".join(names)) | {"."})             # the dot means: begin or end
number = {c: i for i, c in enumerate(letters)}
pairs = [(number[a], number[b]) for n in names for a, b in zip("." + n, n + ".")]
x, y = np.array(pairs).T

W = np.zeros((len(letters), len(letters)))                # scores: this letter, next letter
for step in range(301):
    p = np.exp(W[x]) / np.exp(W[x]).sum(axis=1, keepdims=True)
    if step in (0, 100, 300):
        print(step, round(-np.log(p[np.arange(len(y)), y]).mean(), 3))
    p[np.arange(len(y)), y] -= 1                          # p - y
    np.add.at(W, x, -5 * p / len(y))

row = W[number["a"]]
print("after a:", [letters[i] for i in np.argsort(-row)[:3]])`, out: `0 2.708
100 0.987
300 0.944
after a: ['.', 'b', 'n']`, task: "What must the loss be at step 0? There are as many candidates as letters, all with the same chance. Work it out with ln.", answer: `import math
names = ["asha", "kabir", "meera", "riya", "dev", "isha", "anil", "mira"]
n = len(set("".join(names))) + 1     # and the dot
print(n, round(math.log(n), 3))`, prints: `15 2.708` }),
    ], test: [
      ask("What are the two main parts of a transformer block?", ["Attention and a feed-forward network", "An encoder for letters and a decoder for whole words", "Softmax and dropout", "Tokenizer and loss"], "First listen to the others, then think for yourself."),
      ask("What does a language model learn from during pretraining?", ["Guessing the next token of real text", "Questions with answers by teachers", "Pictures with labels", "Points in a game"], "The text itself has the right answer."),
      ask("The right token got a chance of 1/e. What is the loss?", ["1", "0", "e", "0.37"], "The loss is −ln(1/e), and that is 1."),
      ask("You set the temperature very low. What does the model write?", ["Nearly always the most likely token", "Only random tokens", "A new text each time, with many rare and surprising tokens", "Shorter tokens"], "Dividing by a small number makes the gaps between the scores larger."),
      ask("What is the free road, x + layer(x), good for?", ["Gradients reach the early blocks without fading", "It saves the attention part", "The later blocks can skip the attention part when they are sure", "It removes the positions"], "The slope of x with respect to x is 1."),
    ] },
    { slug: "after-school", title: "From a model to a helper", hook: "It has read half the internet. Now it needs manners, and a library card.", steps: [
      scene("Well read, but no help", `Fresh from pretraining, a model can go on with any text. Ask it "How do I boil rice?", and it may reply with three more questions, because on the internet questions often stand in lists.

It has read an enormous amount, and nobody has told it that it should *help*. For that, it goes to school a second time.`),
      scene("Fine-tuning", `*Fine-tuning* means: go on training with a few thousand good examples of question and answer. The same loop, the same loss, only a small learning rate, so that it doesn't forget what it knows.

But billions of weights are expensive to move. *LoRA* leaves them where they are and learns only a small addition: two thin matrices, whose product has the size of the large one.`, { v: "work", rows: [["One large matrix", "1,000 × 1,000", "1000000"], ["Two thin ones, 1,000 × 8 and 8 × 1,000", "1,000 × 8 + 8 × 1,000", "16000"], ["Share that is trained", "16000 ÷ 1000000", "0.016", "1.6 %. The inner numbers match, so the product fits: 1,000 × 1,000."]] }),
      scene("Learning from a reward", `How does a dog learn to sit? Nobody shows it the angle of its legs. It tries, and sometimes there's a biscuit. That's *reinforcement learning*: act, get a *reward*, do more of what paid.

A reward later counts a little less than one now. This is done with a factor γ (gamma). And the value of an action, called Q, is moved step by step towards what one has just learned.`, { v: "work", rows: [["Rewards 1, 0 and 10, with γ = 0.9", "1 + 0.9 × 0 + 0.9² × 10", "9.1"], ["Old value Q", "", "2"], ["Got 5, and the next state is worth 10", "5 + 0.9 × 10", "14", "What the action really seems to be worth."], ["New Q, with a learning rate of 0.1", "2 + 0.1 × (14 − 2)", "3.2", "Old value plus rate times surprise. It looks like gradient descent, and it's closely related."]] }),
      scene("People as judges", `And for language? "Is this answer good?" can't be put into a formula. So people are shown two answers and pick the better one. From many such choices, a second model learns to give marks. Then the language model is trained to earn good marks. This is *RLHF*, reinforcement learning from human feedback.

The difference between two marks becomes a chance, with a function you know well.`, { v: "work", rows: [["Marks 2 and 1: chance that the first is preferred", "1 ÷ (1 + e^(−(2 − 1)))", "0.7311", "Sigmoid of the difference."], ["Loss, if people did prefer it", "−ln(0.7311)", "0.3132"], ["Loss, if they preferred the other", "−ln(1 − 0.7311)", "1.3134"]] }),
      ask("A model says something wrong in a very sure voice. Why is that possible?", ["It was trained to write likely text, and likely isn't the same as true", "It wants to deceive", "Its temperature is 0", "Its test set was too large"], "People call it hallucination. The loss never asked whether something is true."),
      scene("Let it look things up: RAG", `In an exam without books, you write what you remember. With books, you look it up first. *RAG*, retrieval-augmented generation, gives the model its books.

Cut your documents into pieces and make an embedding of each. When a question comes, embed it too, find the pieces with the highest cosine similarity, and put them in front of the question. No weight changes.`, { v: "code", code: `import numpy as np

pieces = ["The fee can be paid in three parts.",
          "The lab is open from 9 to 6.",
          "Bring your laptop to the first class."]
# In real life a model makes these. Here: money, time, things
E = np.array([[0.9, 0.2, 0.0], [0.1, 0.9, 0.2], [0.0, 0.3, 0.9]])
question, q = "When can I use the lab?", np.array([0.1, 0.8, 0.3])

similar = E @ q / (np.linalg.norm(E, axis=1) * np.linalg.norm(q))
best = int(np.argmax(similar))
print(np.round(similar, 2))
print("Answer with the help of:", pieces[best])`, out: `[0.32 0.99 0.62]
Answer with the help of: The lab is open from 9 to 6.`, task: "Someone asks about the fee: q = (0.8, 0.1, 0.1). Which piece wins? Say it before you run it.", answer: `import numpy as np
E = np.array([[0.9, 0.2, 0.0], [0.1, 0.9, 0.2], [0.0, 0.3, 0.9]])
q = np.array([0.8, 0.1, 0.1])
print(np.round(E @ q / (np.linalg.norm(E, axis=1) * np.linalg.norm(q)), 2))`, prints: `[0.99 0.25 0.16]` }, "Fine-tuning changes how a model behaves. RAG changes what it can look up."),
      scene("Not only text", `*Generative AI* is everything that makes something new: text, pictures, sound. For pictures, *diffusion* is a common way. Take a photo and add a little bell-curve noise, again and again, until only snow is left. A network learns to guess the noise in it. Its loss is the mean squared error, your very first one.

Then start from pure snow, take the guessed noise away bit by bit, and a picture appears that never existed.`, { v: "cards", items: [["Noise", "Normal distribution. Level 3."], ["\"How far off was my guess?\"", "Mean squared error. Level 1."], ["\"Which weights are to blame?\"", "Chain rule and backpropagation. Levels 2 and 4."], ["\"What does the picture show?\"", "Attention to the words of your request. Level 6."]] }),
      scene("Where you stand now", `It began with four receipts and the price of a ride. A line with two numbers, a loss, a slope, a step. Everything after that was the same idea, with more numbers.

You can now read a paper and recognise the parts. You can write a network without a library, and find out why it doesn't learn. Next, take a small problem of your own, one that matters to *you*, and build a model for it. That's where the real learning starts.`, { v: "order", items: ["Find a question and examples with answers", "Begin with the simplest model that could work", "Write down the loss", "Train, and look at both losses", "Look at the mistakes, one by one", "Only then make it bigger"] }),
    ], test: [
      ask("What does RAG do?", ["It finds fitting pieces of text and gives them to the model with the question", "It trains the model again for each question", "It makes the vocabulary larger", "It trains the model for a few more steps on the documents that belong to the question"], "The weights stay as they are."),
      ask("What is the idea behind LoRA?", ["Learn a small addition from two thin matrices and leave the big weights alone", "Delete most of the layers", "Take a smaller model and let it copy the answers of the large one until both of them agree", "Use only one attention head"], "Far fewer numbers to train."),
      ask("In reinforcement learning, what does γ = 0.9 say?", ["A reward one step later counts 90 % as much", "The model is right 90 % of the time", "90 % of the actions are random", "The model tries nine known actions for each new one that it takes"], "The further away, the less it counts."),
      ask("Your company's prices change daily, and the bot should know them. What fits best?", ["RAG", "Pretraining a new model each day", "A higher temperature", "Dropout"], "Look them up when needed. Training them in would be slow, and wrong again tomorrow."),
      ask("What does RLHF learn from?", ["People choosing the better of two answers", "The number of tokens", "The length of the answers", "How often an answer was copied by the people who read it"], "From these choices comes a model that gives marks, and the marks are the reward."),
    ] },
  ] },
];
