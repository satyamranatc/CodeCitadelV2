# Projects, Interview and What Next
> Five projects that teach you more than any certificate, the questions that really come up with short honest answers, and a plan for the next three months.
---
## Understanding shows in what you build
You have read 39 chapters. Now comes the part that makes the difference. Anybody can say "I know random forests". Few can say "here is what I built, here is what went wrong, and here is how I noticed".

## Five projects, from easy to hard
| | Project | You practise | Where is the data? |
|---|---|---|---|
| 1 | House prices in your city | features, regression, residuals | Kaggle, or a list you make yourself |
| 2 | Which customers will leave? | rare labels, threshold, money | "telco churn" on Kaggle |
| 3 | Sales for tomorrow | lags, honest testing over time | a shop you know |
| 4 | Is this leaf healthy? | transfer learning, augmentation | PlantVillage, or your own photos |
| 5 | Ask my notes | embeddings, search, an LLM | your own PDFs |

**One with your own data is worth more than five famous ones.** Everyone has done Titanic. Nobody else has the sales of your uncle's shop.

### What a good project page has
1. The question, in one sentence a grandmother understands.
2. The simple guess, and your result next to it.
3. One thing that went wrong, and how you found it.
4. What you would do with one more month.
5. A link where people can try it.

## The questions that really come
Open each one only after you have said your answer aloud. Saying it is much harder than thinking it.

### Basics
::: ask What is the difference between supervised and unsupervised learning?
With supervised learning every example has an answer, and you learn to give it for new ones. Without answers you look for structure: groups, strange rows, fewer dimensions.
:::
::: ask Explain overfitting to my mother.
A student learns the answers of old exam papers by heart. With the same questions they get full marks. With new ones they fail. We notice by asking new questions.
:::
::: ask What are bias and variance?
Bias: the model is too simple and wrong in the same way each time. Variance: it's so jumpy that other training rows would give quite another model. More power lowers the first and raises the second. You look for the middle.
:::
::: ask Why do you split off a test set when you already have a validation set?
I use the validation set to choose, so my choices fit it a bit too well. The test set has had no part in any decision, so its score is honest.
:::

### Models
::: ask Random forest or boosting: what's the difference?
A forest trains deep trees independently of each other, and they vote. That calms them, so it lowers variance. Boosting trains small trees one after another, and each repairs what is left. That lowers bias. Boosting is often a bit better, and can overfit if you go on too long.
:::
::: ask When would you take logistic regression and not a neural network?
With a table of few rows, when I must explain the answer, or when it has to be quick and cheap. And always as the first thing to compare with.
:::
::: ask What does regularization do, and what's the difference between L1 and L2?
It puts a price on big weights, so the model stays calm. L2 makes all of them smaller. L1 sets some to exactly zero, so it also picks features.
:::
::: ask Which models need scaling, and why?
Those with distances: KNN, SVM, K-means, PCA. Those with gradient descent or a penalty on weights: regression with a penalty, neural networks. Trees don't, as they only compare with a limit.
:::

### Judging
::: ask Your fraud model has 99.8% accuracy. What do you say?
I ask how many frauds there are. With 0.2%, a model that always says no gets the same. I want recall, precision and the curve of both.
:::
::: ask Precision or recall for a cancer test?
Recall first, since a miss can cost a life. But not at any price: too many false alarms scare healthy people and fill the hospital. I'd fix the recall with the doctors, and then get the best precision.
:::
::: ask The model is great in the notebook and poor in real life. Where do you look?
Leakage first: did it know something it can't know on the day? Then: is the data prepared in the same way? Have the people or prices changed? Was the split honest, with no person on both sides and no future in the past?
:::

### Deep learning
::: ask Why do we need activation functions?
Without them, all layers together are one weighted sum, and the network can only draw straight borders.
:::
::: ask What is the vanishing gradient, and what helps?
On the way back, the blame is multiplied at each layer. With slopes below 1 hardly anything reaches the first layers. ReLU, shortcuts as in ResNet, normalisation and a good start help.
:::
::: ask Why did transformers replace RNNs?
They handle all words at the same time, so they train much faster. And each word can look directly at any other, so nothing fades over long distances.
:::
::: ask What does dropout do?
In training it switches off random neurons in each step, so that no one can rely on a few of them. While predicting, all are on.
:::

### From real life
::: ask How would you build a system that suggests products in a shop?
First I ask what it's for: more sales, or finding new things? Simple start: what is bought most in this group. Then people with similar baskets. For new customers popular items. I measure with an A/B test on sales, not only offline.
:::
::: ask Tell me about a mistake you made.
Prepare a true one. For example: "My score was 97% and I was happy. Then I saw that a column was only filled in after the event. Without it, I had 81%. Since then I ask of each column if I'd know it on that day."
:::

::: mistake
Answering with a definition and stopping. Say what it is, then **when it breaks**, then one example of your own. Three sentences. And "I don't know, but I would find out like this" is a good answer. Inventing one isn't.
:::

## Three months, two hours a day
@art stairs
{"items":[["Month 1","Chapters 1 to 20 again, with your own data. Project 1 and 2"],["Month 2","Chapters 21 to 35. Project 3 and 4, in Colab"],["Month 3","Put one project online. Project 5. Speak your answers aloud"],["Then","Choose: tables, pictures, language or MLOps. Go deep in one"]],"up":"small daily steps","over":"your own work"}
Two hours every day beat a whole Sunday.
@end

One more thing. You will meet people who know ten times more than you. Everybody in this field does, every week, because it moves so fast. Nobody knows all of it. The good ones aren't those who know everything, but those who ask well, test honestly, and can explain it simply.

You began with six mangoes. Now you know what is inside ChatGPT. Go and build something.

::: remember
One real project beats ten courses. Compare with a simple guess, be honest about the mistakes, and explain it so that your grandmother nods.
:::

### A "stupid" question: is it already too late to start?
People asked that in 2016, and in 2020. The tools change each year. Cleaning data, testing honestly and asking "is that true?" don't. You've just learnt those.

## Check yourself
::: ask Explain gradient descent in two sentences, without the word "gradient".
You stand on a hill in fog and want to go down, so you feel which way the ground falls and take a small step. You repeat that until it's flat, and the height is how wrong your model is.
:::
::: try Choose one of the five projects now. Write down the question, the simple guess you must beat, and the date on which you'll show it to somebody.
The date is the most important part. A project without a date is a wish.
:::
