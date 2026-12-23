# TCP: Everything Arrives
part: Transport Layer
> The internet loses packets all the time, and you never notice. The reason is TCP. How two computers greet each other, count along, and say goodbye.
---
On the phone with your grandfather: "Can you hear me?" "Yes, can you hear me?" "Yes!" Only then does the real talk begin. And if he misses a sentence, you say it again. TCP is that polite.

## TCP (Transmission Control Protocol)
IP makes a weak promise: "I'll try." Packets can get lost, arrive twice, or in the wrong order. For a bank transfer that's not good enough. **TCP** sits on top of it, and makes a strong promise out of it: **everything arrives, once, and in the right order.**

How? With three simple habits: everything is **numbered**, everything is **confirmed**, and what isn't confirmed is **sent again**.

@art wire
{"actors":[["Sender","laptop"],["Receiver","server"]],"steps":[[0,1,"Piece 1","Every piece carries a number."],[0,1,"Piece 2","The sender doesn't wait after each one. Several are on their way at once.","lost"],[0,1,"Piece 3","Piece 2 got lost, and nobody has noticed yet."],[1,0,"ACK: I'm still waiting for 2","The receiver confirms only what's complete. It keeps piece 3, but there's a gap."],[0,1,"Piece 2, once more","The sender sees the gap, and repeats only the missing piece."],[1,0,"ACK: have everything, next is 4","Now 1, 2 and 3 are handed to the program, in the right order."]]}
The network made a mistake, and the program above never found out.
@end

::: class
You dictate a phone number over a bad line. "98…" "Yes." "26…" "What? Again please." "26." "Yes." It takes a bit longer, but at the end the number is right.
:::

In reality TCP numbers the **bytes** and not the pieces. The idea is the same.

## TCP Three-Way Handshake
Before the first byte, both want to know: can you hear me, and can I hear you? For that, three short messages are needed.

@art wire
{"actors":[["Client","laptop"],["Server","server"]],"steps":[[0,1,"SYN: I count from 1000","Synchronise. The client wants to talk, and says at which number it starts."],[1,0,"SYN-ACK: 1001 is next. I count from 5000","The server has heard it (ACK), and in the same message says its own starting number (SYN)."],[0,1,"ACK: 5001 is next","The client has heard that as well. Now both know that both directions work."],[0,1,"GET /notes","Only now does the real content begin. One whole round trip is already gone."]]}
Hello. Hello, I can hear you, can you hear me? Yes. The first numbers are random in reality.
@end

### Why three and not two?
After two messages, the client knows that everything works. But the server doesn't know yet whether its answer got through. Only the third message tells it.

### This costs time
With a server in the USA, a handshake costs a whole round trip of 200 ms, before anything has even been asked. TLS then adds one more. That's why browsers keep connections open and use them again (chapter 16).

## TCP Connection Termination
Saying goodbye takes **four** messages, because each side stops separately. "I have nothing more to say" doesn't mean "and you must be quiet too".

@art wire
{"actors":[["Client","laptop"],["Server","server"]],"steps":[[0,1,"FIN: I'm done","The client won't send anything more. But it's still listening."],[1,0,"ACK: understood","The server may still finish what it's sending."],[1,0,"FIN: me too","Now the server is done as well."],[0,1,"ACK: understood","The client waits a little longer (TIME_WAIT), in case this last message got lost."]]}
Two times "I'm done", two times "understood".
@end

And there's a rude way: **RST** (reset). It means "I know nothing about this conversation". In your program it looks like this:

```text
Error: read ECONNRESET
```

Typical reasons: the server crashed, restarted, or cut the line because nothing had been said for too long.

## What you see of it as a web developer
| Message | What happened |
|---|---|
| `ECONNREFUSED` | The machine said no. Nobody's listening at this port |
| `ETIMEDOUT` | No answer to the SYN at all. A firewall, or the wrong address |
| `ECONNRESET` | The conversation was running, and was cut off |

@art compare
{"left":{"title":"Refused","sub":"The answer comes at once","points":["The door exists, nobody is at home","Is the server running?","Is the port right?"]},"right":{"title":"Timed out","sub":"You wait, and nothing comes","points":["Your knocking is swallowed","Is a firewall in between?","Is the address right?"]}}
How fast the error comes already tells you half of it.
@end

::: mistake
Opening a new database connection for every request. Each time you pay for TCP, TLS and the login. Open a few at the start and share them (**connection pool**). Mongoose and Prisma do that by themselves, as long as you don't connect again in every function.
:::

### TCP in miniature
Number, confirm, repeat. A network that loses every third packet, and a sender that doesn't give up:

```run
pieces = ["Dear", "Ravi,", "the", "exam", "is", "on", "Monday."]
sent, got = 0, {}
waiting = list(range(len(pieces)))
while waiting:
    n = waiting.pop(0); sent += 1
    if sent % 3 == 0:
        print(f"piece {n} lost, so it is sent again later"); waiting.append(n)
    else:
        got[n] = pieces[n]
print("packets sent:", sent)
print("the program reads:", " ".join(got[n] for n in sorted(got)))
```

The text is complete and in order, although three packets never arrived. The program above sees nothing of it, only that it took a bit longer.

### A "stupid" question: why three times? Wouldn't one hello do?
With one, only the other side would know that it can hear *you*. Both have to know it about both directions. For that, three is the smallest number.

## Check yourself
::: ask Pieces 1, 2, 4 and 5 have arrived. What does the program above get?
Only 1 and 2. TCP holds back 4 and 5 until 3 is there. This waiting has a name: **head-of-line blocking**. You'll meet it again in chapter 16.
:::
::: ask Why are the starting numbers random?
So that nobody can guess them and push false pieces into a conversation that isn't theirs.
:::
::: ask Why does the client wait a little at the end (TIME_WAIT)?
Its last confirmation might get lost. Then the other side says FIN again, and somebody has to be there to answer.
:::
::: ask What's a SYN flood?
An attacker sends thousands of SYNs and never the third message. The server keeps a place free for each. SYN cookies help: it keeps nothing until the third message arrives.
:::
::: ask Interview: how does TCP notice that a packet is lost?
Either no confirmation comes in time, or three times the same confirmation comes, which says: I'm still waiting for that one.
:::
::: try What's the difference between a curl that says "Connection refused" at once, and one that hangs for a minute?
Refused: you reached the machine, but the port is closed. Hanging: your packets don't get an answer at all.
:::

::: remember
Number, confirm, repeat. SYN, SYN-ACK, ACK to say hello, and FIN twice to say goodbye. Refused is a no, timeout is silence.
:::
