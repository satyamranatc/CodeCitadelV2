# Cloud Networking Basics
part: Production and Deployment Networking
> AWS has forty words for things you already know. VPC, subnet, security group: translated, and put into one picture.
---
A housing society is being built. First the wall, then the roads, then the gate. Then they decide which houses may be reached from the street and which only from inside. In the cloud you're the architect of such a society, with the mouse.

## Cloud Networking Basics
In the cloud you build a network by clicking. Nothing about it is new: there are addresses, a gateway, routes and a firewall. They only have other names.

| AWS says | You know it as | Chapter |
|---|---|---|
| **VPC** | your own private network | 1 |
| **Subnet** | a part of it, with its own range | 34 |
| **Internet gateway** | the door to the outside | 5 |
| **NAT gateway** | the notebook: out yes, in no | 6 |
| **Security group** | firewall on one machine | 23 |
| **Elastic IP** | static public address | 4 |
| **Route 53** | DNS | 8 |
| **CloudFront** | CDN | 10 |
| **ALB** | load balancer on layer 7 | 26 |

Google Cloud and Azure have the same things, again with different names.

## Public and private subnet
This is the most important drawing in the cloud. What has to be seen goes in front. What's valuable goes to the back.

@art net
{"nodes":[["u","Internet","globe",34,90],["l","Load balancer","hub",128,64],["n","NAT","router",128,188],["a","App 1","server",230,64],["b","App 2","server",230,188],["d","Database","database",320,126]],"links":[["u","l"],["n","u"],["l","a"],["l","b"],["a","d"],["b","d"],["b","n"]],"zones":[[78,14,100,232,"Public"],[186,14,168,232,"Private"]],"routes":[{"name":"A visitor","path":["u","l","a","d"],"say":"Visitors only ever touch the load balancer. The app and the database have no public address at all."},{"name":"App fetches updates","path":["b","n","u"],"say":"The private machines may go out through the NAT, but nobody gets in that way."},{"name":"Attacker wants the database","path":["u","l"],"stop":true,"say":"There's no route from the internet to the database. Not even a wrong password can be tried."}]}
The shop window at the front, and the safe at the back.
@end

::: class
A jewellery shop. The counter is open to everyone. The workshop is behind it, and the safe behind that. Nobody puts the safe on the pavement, however good its lock may be.
:::

A subnet is **public** if its routing table has a line to the internet gateway. It's only this line that makes the difference, not the name.

## Security groups: who may talk to whom?
The clever thing: instead of addresses, you can name other **groups**.

| Group | Lets in | From whom |
|---|---|---|
| `lb` | 443 | everyone |
| `app` | 3000 | only from `lb` |
| `db` | 5432 | only from `app` |

If you add five more app servers, you don't have to change anything. They belong to `app`, so they may go to the database.

Security groups are **stateful**: if a question may go in, its answer may go out by itself.

## Regions and zones
- A **region** is a place: `ap-south-1` is Mumbai.
- An **availability zone** is a separate data centre in it, with its own electricity: `ap-south-1a`, `1b`, `1c`.

@art compare
{"left":{"title":"Everything in one zone","sub":"Cheap","points":["A power cut, and you're offline"]},"right":{"title":"Two zones","sub":"The usual choice","points":["One falls out, the other goes on","The load balancer does it by itself"]}}
Several regions are only needed if you have users around the world, or very strict rules.
@end

## What costs money
Beginners only look at the price of the machine. On the bill there are then also these:

- **Outgoing data.** Into the cloud is mostly free, out of it isn't.
- **NAT gateways.** They cost by the hour, even if nobody uses them.
- **Unused public IPv4 addresses.**
- **Forgotten load balancers.**

Set up a **budget alert** on the very first day, before you click on anything else.

::: mistake
Opening `0.0.0.0/0` for all ports in the security group, "until it works". `0.0.0.0/0` means: the whole world. For 443 that's right, for 22 and 5432 it never is. And nothing stays as long as a temporary solution.
:::

## And with Vercel?
There you don't see any of this. Vercel gives you DNS, CDN, TLS and the load balancer ready-made, and your functions run without a machine of their own. Only with the database do you meet the network again: there you decide which addresses may reach it. MongoDB Atlas calls this the **IP access list**.

### A "stupid" question: why does my database need a private place? I've got a password!
Because then the whole world can knock and try passwords, day and night. If there's no door to the street, nobody can knock. Take both.

## Check yourself
::: ask Why does the database belong in a private subnet, when it has a password anyway?
Passwords can be stolen or guessed, and programs have security holes. If there's no way to get there, none of that helps an attacker.
:::
::: ask An app server in a private subnet has to call the Razorpay API. What does it need?
A NAT gateway, or something similar. It lets it out, without anyone getting in.
:::
::: ask What is an availability zone?
One or more data centres with their own power and network. Two zones in a region protect you if one fails.
:::
::: ask Security groups are stateful. What does that mean for your rules?
You only allow the way in. The answer may go out by itself.
:::
::: ask Interview: what surprises people on the first cloud bill?
Traffic out to the internet, NAT gateways that run all the time, and forgotten machines and disks.
:::
::: try For your project, write down three groups (door, app, data), and who may talk to whom at which port.
If "everyone" appears anywhere except for 443 and 80, think about it again.
:::

::: remember
The cloud is the same network with new names. Public in front, private at the back, and only the neighbour may knock.
:::
