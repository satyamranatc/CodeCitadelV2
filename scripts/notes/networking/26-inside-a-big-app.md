# Inside a Big App
part: Web Application Networking
> One server is enough for a start. And then ten thousand people come. Load balancers, gateways and microservices, in the order in which you'll need them.
---
The chai stall is so popular that it becomes a hotel. Suddenly there's a reception, three kitchens, somebody for the bills, and somebody who only sends guests to the right door. Nobody planned it like that. It *grew*.

## Web Servers and Application Servers
Two jobs that are often mixed up:

| | Web server | Application server |
|---|---|---|
| Does | hands out files, HTTPS, passes things on | runs **your** code |
| Examples | Nginx, Apache, Caddy | Node with Express, Tomcat, Gunicorn |
| Knows | files and addresses | users, prices, rules |

::: class
In a restaurant: the waiter (web server) brings water and bread himself. Only for a real dish does he go to the kitchen (application server). If the cook had to pour the water as well, everyone would wait longer.
:::

## Load Balancing
One server can't manage any more. So you put a second one next to it, and in front of both a **load balancer** that shares out the work.

@art net
{"nodes":[["u","Users","user",36,120],["l","Load balancer","hub",128,120],["a","Server 1","server",232,36],["b","Server 2","server",232,120],["c","Server 3","bad",232,204],["d","Database","database",326,120]],"links":[["u","l"],["l","a"],["l","b"],["l","c"],["a","d"],["b","d"],["c","d"]],"routes":[{"name":"Request 1","path":["u","l","a","d"],"say":"To server 1."},{"name":"Request 2","path":["u","l","b","d"],"say":"To server 2. Each in turn: that's called round robin."},{"name":"Server 3 is ill","path":["u","l","c"],"stop":true,"say":"Server 3 no longer answers the health check. The load balancer takes it off the list, and the users notice nothing."}]}
More speed, and at the same time more safety.
@end

How does it choose?

- **Round robin:** each in turn.
- **Least connections:** whoever has the least to do.
- **IP hash:** the same visitor always goes to the same server.

### The price: no server may keep anything to itself
If server 1 remembers the login in its own memory, server 2 doesn't know the user. So sessions go to Redis, and uploaded files to a shared store (S3). Then every server is the same, and you can add or remove some whenever you like. That's called **stateless**, and it's the secret behind nearly all big systems.

## API Gateway
With many services behind it, each one would have to check login, limits and logs again. So one door comes in front that does this for everyone: the **API gateway**.

@art wire
{"actors":[["App","phone"],["Gateway","shield"],["Orders","server"]],"steps":[[0,1,"GET /orders","The app knows only one address."],[1,1,"token valid?","Login: checked once, for all services."],[1,1,"too many requests?","Rate limit: at most 100 each minute, otherwise 429."],[1,2,"GET /orders","Only then does it go on to the right service."],[2,1,"3 orders","The service can concentrate on its own work."],[1,0,"3 orders","And everything is written into one log."]]}
A reverse proxy that also knows the rules of the house.
@end

## Microservices Communication
In the beginning all the code is in one program, a **monolith**. Large companies cut it into **microservices**: orders, payments, messages, each with its own team and its own database. What used to be a function call is now a network call, with everything that can go wrong.

There are two ways for them to talk:

@art compare
{"left":{"title":"Ask and wait","sub":"HTTP or gRPC","points":["\"Is the payment OK?\"","I need the answer now","If it fails, I fail too"]},"right":{"title":"Drop it and go on","sub":"Queue: RabbitMQ, Kafka, SQS","points":["\"Order 81 is paid\"","Whoever is interested picks it up","If it's down, the message waits"]}}
Synchronous and asynchronous.
@end

An order in a shop uses both: waiting for the payment, but not for the confirmation e-mail.

@art net
{"nodes":[["o","Orders","server",60,104],["p","Payments","lock",60,24],["q","Queue","hub",176,104],["m","E-mail","office",300,30],["s","Stock","store",300,104],["r","Reports","database",300,182]],"links":[["o","p"],["o","q"],["q","m"],["q","s"],["q","r"]],"routes":[{"name":"Pay","path":["o","p"],"back":true,"say":"The order waits for this answer. Without money there's no order."},{"name":"Then tell everyone","path":["o","q","m"],"say":"The order puts a message in the queue and is finished. If the e-mail service is down, the mail simply goes out later."}]}
The customer waits only for what they really need.
@end

**Three rules between services:** always set a time limit. Repeat only with growing pauses. And if someone keeps failing, leave them alone for a while (**circuit breaker**).

::: mistake
Starting with microservices. For three students and a hundred users, you'd be building twenty networks instead of one app. Begin with **one** well-ordered program. Cut it up only when several teams get in each other's way.
:::

### Share the work
Two ways of sharing, with one request that takes much longer than the others.

```run
jobs = [1, 1, 9, 1, 1, 9, 1, 1, 9, 1, 1, 1]
def share(choose):
    load = [0, 0, 0]
    for i, job in enumerate(jobs): load[choose(i, load)] += job
    return load
print("round robin:      ", share(lambda i, load: i % 3))
print("least busy first: ", share(lambda i, load: load.index(min(load))))
```

Taking turns sounds fair, but here one server gets all the heavy jobs. **Least connections** looks at who has the least to do.

### A "stupid" question: should I build microservices right from the start?
Please don't. Begin with one app, neatly tidied inside. Cut something off when it really hurts. Most of those who began with twenty services wish they had one.

## Check yourself
::: ask After adding a second server, users are logged out again and again. Why?
The session lies in the memory of one server, and the next request lands on the other. It belongs in a shared store.
:::
::: ask Is the load balancer itself a single point of failure?
Yes, if there's only one. So there are always at least two, and cloud providers do that for you.
:::
::: ask What does a health check of the load balancer do?
It asks each server every few seconds whether it's well. Whoever doesn't answer gets no more requests until it does again.
:::
::: ask Synchronous or through a queue: sending the invoice as a PDF?
Through a queue. The user sees "order received" at once, and the PDF comes when it's ready.
:::
::: ask Interview: what speaks against microservices at the start?
Every call now goes over a network that can fail. You need more monitoring, more deployments and more people. One well-ordered app carries you very far.
:::
::: try For your project, write down what a user really has to wait for, and what could go into a queue.
E-mails, thumbnails, reports and statistics nearly always can.
:::

::: remember
The waiter in front, the cook behind. Share out the work, keep nothing to yourself, and only wait for what matters.
:::
