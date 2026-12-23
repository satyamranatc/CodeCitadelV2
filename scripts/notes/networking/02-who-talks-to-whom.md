# Client, Server, Peer: Who Talks to Whom
part: Networking Fundamentals
> One asks and one answers, or everybody does both. And the shapes in which computers can be wired together.
---
In a restaurant one asks and one brings. At a picnic everybody brings something and everybody takes something. Both work, but quite differently. Computers know both kinds.

## Client-Server Architecture
When you open a website, the roles are clear. Your browser **asks**. The other computer **answers**. The one who asks is the **client**, the one who answers is the **server**.

@art wire
{"actors":[["Browser","browser"],["Server","server"],["Database","database"]],"steps":[[0,1,"Show me the notes","The client always begins. A server never calls you out of nowhere."],[1,2,"SELECT notes","The server fetches what it needs. Towards the database, the server is itself a client."],[2,1,"17 rows","The database answers the one who asked."],[1,0,"Here they are","The server builds the answer and sends it back. Then it has time for the next client."]]}
Client and server are roles, not machines. Here the one in the middle plays both.
@end

A server isn't a special kind of computer. When you type `npm run dev`, your laptop becomes one. What makes it a server is that a program is running there and **waiting for questions**.

::: class
A tea stall. Many customers, one seller. The customers ask, the seller serves. If the seller goes home, nobody gets tea. And if a hundred come at once, there's a queue. Both are exactly the problems of real servers.
:::

## Peer-to-Peer Networking
In **peer-to-peer** (P2P) there's no seller. Everybody gives and everybody takes.

@art net
{"nodes":[["s","Server","server",90,50],["a","A","laptop",30,160],["b","B","laptop",90,160],["c","C","phone",150,160],["p","P","laptop",232,50],["q","Q","laptop",326,50],["r","R","phone",232,160],["t","T","laptop",326,160]],"links":[["s","a"],["s","b"],["s","c"],["p","q"],["p","r"],["q","t"],["r","t"],["p","t"],["q","r"]],"zones":[[4,4,172,196,""],[196,4,160,196,""]],"routes":[{"name":"A to C, with a server","path":["a","s","c"],"say":"Everything goes through the middle. Easy to control, but if the server falls, all of them are cut off."},{"name":"P to T, directly","path":["p","t"],"say":"No middle at all. If one leaves, the others carry on."}]}
Left: client and server. Right: peers.
@end

| | Client-server | Peer-to-peer |
|---|---|---|
| Who has the data? | the server | everybody has some |
| One machine falls out | all have a problem, if it's the server | hardly anyone notices |
| Control and safety | easy, in one place | hard |
| Example | websites, banking, UPI | BitTorrent, many video calls |

Much is mixed. In a video call with two people, a server only introduces you to each other. After that, picture and sound often flow directly from browser to browser (**WebRTC**).

## Network Topologies
The **topology** is the shape in which the machines are wired. Ask the same question for each: what happens if one cable breaks?

@art net
{"nodes":[["h","Switch","switch",72,70],["a","","laptop",24,28],["b","","laptop",120,28],["c","","laptop",24,120],["d","","laptop",120,120],["m1","","laptop",230,28],["m2","","laptop",330,28],["m3","","laptop",230,120],["m4","","laptop",330,120],["b1","","laptop",40,212],["b2","","laptop",120,212],["b3","","laptop",200,212],["b4","","laptop",280,212]],"links":[["h","a"],["h","b"],["h","c"],["h","d"],["m1","m2"],["m1","m3"],["m1","m4"],["m2","m3"],["m2","m4"],["m3","m4"],["b1","b2"],["b2","b3"],["b3","b4"]],"routes":[{"name":"Star","path":["a","h","d"],"say":"All are connected to one middle. A broken cable hurts one machine only. Nearly every home and office is built like this."},{"name":"Mesh","path":["m1","m4"],"say":"Everyone with everyone. Very safe, because there's always another way, but many cables. This is how the big routers of the internet are joined."},{"name":"Bus","path":["b1","b2","b3","b4"],"say":"All share one cable. Cheap, and old. If it breaks in the middle, the network falls apart."}]}
Top left star, top right mesh, below bus.
@end

There's also the **ring** (each is joined to the next, in a circle) and the **tree** (stars joined to larger stars, as in a college with many floors). In practice you'll meet stars, trees and, between cities, meshes.

::: ask Why is the internet a mesh, and not a star?
A star has a middle, and whoever destroys the middle destroys everything. The internet has no middle. If a sea cable breaks, the routers find another way.
:::

::: mistake
Thinking that "serverless" means that there's no server. There is one. You just don't look after it, and it only runs when somebody asks.
:::

### A "stupid" question: is a server a special computer?
Not at all. Your laptop becomes one as soon as a program on it waits for questions. "Server" is a role, like "host". The ones in the big halls are only stronger and never go to bed.

## Check yourself
::: ask Your Express app calls the Razorpay API. Who is the client?
Your Express app. In this conversation it asks. A moment earlier, towards the browser, it was the server.
:::
::: ask In a star, which machine do you protect best?
The one in the middle. If it fails, everything fails. This is called a **single point of failure**, and you'll hear this word in every system design interview.
:::
::: ask Why do large downloads such as Linux images often use peer-to-peer?
Each one who downloads also gives pieces to others. So the server doesn't have to carry everything, and it gets faster with more people.
:::
::: ask A single server dies. What happens in a client-server system, and what in a peer-to-peer one?
In the first, nobody gets anything, unless there's a second server. In the second the others simply go on.
:::
::: ask Interview: can one machine be client and server at the same time?
Yes, all the time. Your backend is a server for the browser, and a client of the database.
:::
::: try Draw the network of your institute. Which topology is it?
Most likely a tree: a switch on every floor, and all of them connected to one larger switch or router.
:::

::: remember
The client asks, the server answers. Peers do both. And for every drawing, ask: what if this one breaks?
:::
