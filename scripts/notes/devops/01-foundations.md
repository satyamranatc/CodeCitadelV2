# What DevOps Is
part: Foundations
> Why "it works on my machine" isn't enough, and the whole road from your laptop to the world.
---
## "It works on my machine"
You finish your app on Friday. It runs beautifully on your laptop. On Monday it goes to the server, and it's dead. Another version of Node, a missing password, a folder that isn't there.

For a long time companies had two teams, and they didn't like each other much:

@art compare
{"left":{"title":"Dev","sub":"Development","points":["Writes new features","Is paid for change","\"It works on my machine\""]},"right":{"title":"Ops","sub":"Operations","points":["Keeps the servers running","Is paid for calm","\"Then we'll ship your machine\""]}}
One side wants something new every day. The other side wants nothing to change. Both are right.
@end

**DevOps** means: the same people care about both. You write it, you ship it, you look after it. And everything boring in between is done by a machine, not by a tired person at eleven at night.

::: class
A home cook and a restaurant. At home you cook one plate, and if the salt is missing you get up and fetch it. A restaurant needs the same dish two hundred times, always the same, while new dishes come on the menu. That takes recipes, stations, a pass where every plate is checked, and somebody who sees early that the rice runs out. DevOps is the kitchen around the cooking.
:::

## The road of your code
This is the map of all these notes. Every tool you've heard of stands somewhere on this road:

@art flow
{"items":[["1. Write","You, on your laptop"],["2. Save and share","Git and GitHub"],["3. Check","CI runs the tests by itself"],["4. Pack","Docker puts the app and all it needs in one box"],["5. Ship","CD sends the box to the server"],["6. Run","A server on AWS, or Kubernetes for many boxes"],["7. Watch","Prometheus and Grafana tell you how it feels"]],"back":"what you learn goes into the next change"}
It's a circle, not a line. A good team goes round several times a day.
@end

| Tool | The job, in everyday words |
|---|---|
| **Linux** | The language of nearly all servers |
| **Git** | The photo album of your code |
| **AWS** | Computers for rent, by the second |
| **Nginx** | The person at the door of your server |
| **Docker** | A lunch box: the app with everything it needs |
| **Kubernetes** | The manager of a hall full of lunch boxes |
| **GitHub Actions** | A helper who tests and ships after every push |
| **Terraform** | A shopping list from which your servers build themselves |
| **Prometheus, Grafana** | The dashboard in the car |

You don't need them all. A small shop with one server, Docker and GitHub Actions does real DevOps. Kubernetes comes when you have a problem that it solves.

## Four habits matter more than tools
- **Small steps.** Ten small changes are safer than one huge one. If something breaks, you know which one it was.
- **Automate what you do twice.** The third time, a person gets bored and forgets a step. A script doesn't.
- **Write it down as a file.** Servers, settings, dashboards: all of it in Git. Then you can read it, review it and go back.
- **No blame.** After a failure the question is "how could our system let this happen?", not "who was it?". Otherwise people hide their mistakes, and nobody learns.

## How do you know you're good at it?
Four numbers are used all over the world. They're called the **DORA metrics**:

| Number | The question | A very good team |
|---|---|---|
| Deployment frequency | How often do you go live? | Several times a day |
| Lead time | From commit to live: how long? | Less than a day |
| Change failure rate | How many changes break something? | A few in a hundred |
| Time to recover | And then how long until it's fixed? | Less than an hour |

The surprise: teams that ship *more often* usually break *less*. Their steps are smaller.

::: mistake
Learning Kubernetes first, because it's in every job ad. Without Linux, networks and Docker it's only strange words in YAML. Go along the road, stage by stage. Each chapter here needs only the ones before it.
:::

## What you should know first
- **Git**: our Git notes have ten chapters, and there's a course to play through.
- **A little networking**: IP address, port, DNS, HTTPS. The first chapters of our Networking notes are enough.
- **One app of your own**, however small. Everything is more fun with something that's yours.

### A "stupid" question: is DevOps a job, a tool or a feeling?
At first a habit: those who build it also look after it. Then companies made a job out of it, and shops sold tools for it. The habit is the part that counts.

## Check yourself
::: ask Is DevOps a tool, a job or a way of working?
First of all a way of working: the people who build also run it, and machines do the boring steps. There are jobs called "DevOps engineer" too. They build the road that the others drive on.
:::
::: ask What's the difference between CI and CD?
CI tests every change by itself. CD takes what has passed and ships it. Chapter 17 shows both.
:::
::: ask Why are small releases safer than big ones?
There's less that can go wrong, and you find the reason at once. Going back is easier too.
:::
::: ask Interview: what does DevOps mean to you?
Shortening the way from an idea to a user without losing safety. For me that means small changes, automatic tests and deploys, infrastructure written as code, good monitoring, and learning from failures without blame.
:::
::: try Draw the road of your own project: from your editor to the place where it's live. Mark every step you do by hand.
Those marks are your to-do list for DevOps. Most people begin with "I run the tests by hand" and "I upload it by hand".
:::

::: remember
DevOps: the same team builds it and runs it, in small steps, and machines do the boring part. The road is write, save, check, pack, ship, run, watch.
:::
