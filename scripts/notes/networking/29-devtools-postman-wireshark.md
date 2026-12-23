# The Network Tab, Postman and Wireshark
part: Networking Commands and Tools
> Three magnifying glasses. One sees what the browser does, one lets you build requests, and one sees every single packet.
---
"It's slow," says your friend. That's not enough. *What's* slow? The road, the kitchen or the waiter? In the browser there's a page that shows it to you in coloured bars. Most people never open it.

## Browser Developer Tools: Network Tab
Press F12 (Mac: Cmd + Option + I), choose **Network**, and reload. Each line is one request. You already know every word in it.

@art lines
{"title":"The columns","rows":[["Name","The file or the path"],["Status","200, 304, 404… Red means: look here first"],["Type","document, script, fetch, font…"],["Initiator","Who asked for it? Click on it, and you're in the line of code"],["Size","How many bytes, or: from the cache"],["Time","From the beginning to the end"],["Waterfall","When each one began. Here you see what's waiting for what"]]}
Right-click on the column names to add Protocol and Priority.
@end

### Reading the waterfall
Each bar has colours. They're the steps from chapter 7:

@art timeline
{"max":600,"unit":"ms","lanes":[{"name":"Page (HTML)","note":"the server is slow","blocks":[["DNS",0,30,2],["TCP",30,45,1],["TLS",75,45,0],["waiting for the server",120,260,3],["load",380,40,4]]},{"name":"style.css, app.js","note":"only after the HTML","blocks":[["css",420,60,4],["js",420,110,4]]},{"name":"/api/notes","note":"only after app.js","blocks":[["fetch",530,60,4]]}]}
Waiting for the server (TTFB) is the largest part here. A smaller picture wouldn't help at all.
@end

| What you see | Means | Cure |
|---|---|---|
| long **waiting** (TTFB) | the server is thinking too long | database, cache |
| long **content download** | the file is too large | compress, smaller pictures |
| **stairs** | one waits for the other | load in parallel |
| long **stalled** | too many at once | HTTP/2, fewer requests |

**Five switches that everyone should know:** *Disable cache*. *Preserve log* (stays when the page changes). *Slow 4G*. *Offline*. And the filter *Fetch/XHR*, which shows only your API calls.

::: class
The Network tab is the bill of a restaurant. "It was expensive" doesn't help anyone. But on the bill you see that it wasn't the food, it was the six bottles of water.
:::

## Postman
In the browser you can only send what your page sends. **Postman** (or Bruno, Insomnia, Thunder Client in VS Code) is a workbench for requests: choose the method, type in headers and body, press Send.

What makes it better than curl in daily work:

- **Collections:** all the requests of your project in one place, for the whole team.
- **Environments:** `{{base_url}}` is sometimes `localhost`, sometimes the real server.
- **Tests:** after each request it checks whether the answer is right.

```js
pm.test("the notes are there", () => {
  pm.response.to.have.status(200);
  pm.expect(pm.response.json()).to.be.an("array").that.is.not.empty;
});
```

Build and test an API completely in Postman **before** you write the first line of frontend. Then, if there's a mistake later, you know on which side it is.

## Wireshark
**Wireshark** looks one floor deeper. It shows every single packet that goes through your network card: ARP, DNS, the three parts of the handshake, everything. What was a drawing in chapter 12 is now real:

@art lines
{"title":"A handshake in Wireshark (example)","rows":[["192.168.1.10 → 203.0.113.80  TCP  52100 → 80 [SYN] Seq=0","I'd like to talk"],["203.0.113.80 → 192.168.1.10  TCP  80 → 52100 [SYN, ACK] Seq=0 Ack=1","Gladly. Can you hear me?"],["192.168.1.10 → 203.0.113.80  TCP  52100 → 80 [ACK] Seq=1 Ack=1","I can hear you"],["192.168.1.10 → 203.0.113.80  HTTP  GET / HTTP/1.1","And now the real question"]]}
Wireshark starts counting at 0, so that it's easier to read. In truth the numbers are random.
@end

Useful filters: `dns`, `http`, `tcp.port == 3000`, `ip.addr == 192.168.1.1`, and `tcp.flags.reset == 1` for broken connections.

With HTTPS you only see encrypted data, and that's exactly how it should be. It's the best proof of chapter 17 that there is: open an `http://` page, and you can read everything. Open an `https://` page, and you see only noise.

::: mistake
Recording other people's traffic, for example in the Wi-Fi of the institute or a café. That's forbidden in many countries, in India too, without permission. Only use it on your own computer and in your own network.
:::

## Which tool for which question?
| Question | Tool |
|---|---|
| Why is my page slow? | Network tab |
| What does my API answer? | curl, Postman |
| Does it work without the browser? | curl |
| Is a packet arriving at all? | Wireshark |

### A "stupid" question: can others see what I see in Wireshark?
In the same café, partly, yes. They see *whom* you talk to. With HTTPS, not *what* you say. That's why the lock was invented. And listen only to your own network. With other people's, it's forbidden.

## Check yourself
::: ask The waterfall shows 2 seconds of "waiting for server response". Will smaller pictures help?
No. The time is lost on the server. Look at the database query first.
:::
::: ask Why can Postman do things that are forbidden for your React app?
The Same-Origin Policy is a rule of browsers. Postman isn't one.
:::
::: ask The request is red with status `(blocked:mixed-content)`. What is it?
Your page comes over HTTPS and wants to load something over HTTP. Change the address to https.
:::
::: ask How do you give a colleague exactly the request that fails?
Right-click in the Network tab, *Copy as cURL*. Take out the cookie and the token first!
:::
::: ask Interview: what can Wireshark see of an HTTPS request?
The addresses, the ports, the sizes and the times, and usually the name of the server. Not the content.
:::
::: try Load your own project with Slow 4G and an empty cache. After how many seconds can you read something?
More than three, and many users are gone. The waterfall shows you what it's waiting for.
:::

::: remember
The Network tab for the page, Postman for the API, Wireshark for the packets. Look first, then repair.
:::
