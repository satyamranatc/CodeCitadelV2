# curl, lsof and nc: Talking to Servers
part: Networking Commands and Tools
> The machine is there. But is the program running, and what does it say? The commands that professional developers use every day.
---
The doctor puts the stethoscope on. She doesn't ask the shirt how it feels. She listens directly. `curl` is your stethoscope: without the browser, without its cache, without its opinions.

## curl
**curl** is a browser without a window. It sends exactly what you tell it, and shows exactly what comes. No cache, no CORS, no JavaScript. That's why it's the best witness in every argument between frontend and backend.

| You want | Command |
|---|---|
| fetch something | `curl http://localhost:4567/api/notes` |
| only the headers | `curl -I https://example.com` |
| headers and body | `curl -i …` |
| see everything, also TLS | `curl -v …` |
| follow redirects | `curl -L …` |
| send a header | `curl -H "Authorization: Bearer …" …` |
| send JSON | `curl -X POST -H "Content-Type: application/json" -d '{"title":"DNS"}' …` |
| save as a file | `curl -O https://…/file.zip` |

A useful trick: in the Network tab, right-click a request and choose **Copy as cURL**. Now you have it exactly as the browser sent it. (Careful when you pass it on: your login cookie is in it.)

### Where does the time go?
curl can also measure. This is real, from India to `example.com`:

```bash
$ curl -s -o /dev/null -w 'dns %{time_namelookup}\ntcp %{time_connect}\ntls %{time_appconnect}\nfirst byte %{time_starttransfer}\n' https://example.com
dns 0.003056
tcp 0.044872
tls 0.094875
first byte 0.137749
```

@art timeline
{"max":140,"unit":"ms","lanes":[{"name":"One request, measured","note":"138 ms in all","blocks":[["",0,3,3],["TCP",3,42,1],["TLS",45,50,0],["wait for the answer",95,43,4]]}]}
DNS was still remembered: 3 ms. Then three round trips of 40 to 50 ms each.
@end

Two thirds of the time were greeting! Now you can see with your own eyes why open connections are worth so much.

## wget
The brother for downloads. `wget https://…/file.zip` saves directly, and goes on after a break with `wget -c`. On servers it's often there already, on Windows and Mac usually not.

## netstat
Shows all connections of your computer. On Windows it's the usual tool:

```bash
netstat -ano | findstr :3000
```

The last number is the process ID. With `taskkill /PID 1234 /F` you end it. On Linux today one uses `ss -tlnp` instead.

## lsof
On Mac and Linux, **lsof** answers the most common question of all: **who's sitting on my port?**

```bash
$ lsof -nP -iTCP:4567 -sTCP:LISTEN
COMMAND  PID  USER  FD   TYPE  NODE  NAME
node    4217  asha  12u  IPv6  TCP   *:4567 (LISTEN)
```

`node`, process 4217. Stop it with `kill 4217`. Now you can finally solve `EADDRINUSE`.

::: class
The parking space is taken. `lsof` reads the number plate and tells you whose car it is. `kill` is the friendly request to drive away, and `kill -9` is the tow truck.
:::

## telnet
An old program for logging in to other machines, without any encryption, so never use it for that. It survives as a small test of whether a port is open: `telnet example.com 443`.

## netcat (nc)
Does the same, only better. With `-z` it only knocks, without saying anything:

```bash
$ nc -zv localhost 4567
Connection to localhost port 4567 [tcp] succeeded!

$ nc -zv localhost 4568
nc: connectx to localhost port 4568 (tcp) failed: Connection refused
```

@art compare
{"left":{"title":"refused","sub":"The machine says no","points":["The port is closed","Start your program"]},"right":{"title":"Hangs, then timeout","sub":"Nobody says anything","points":["A firewall swallows it","Or the wrong address"]}}
You know this difference from chapter 12. Here you see it live.
@end

## SSH
With **SSH** you sit at a computer that's a thousand kilometres away, as if its keyboard were in front of you. Everything is encrypted.

```bash
ssh asha@203.0.113.7
```

How to do it without a password, with a key, comes in chapter 30, when you set up your own server.

## The errors of curl, translated
| curl says | It means |
|---|---|
| `(6) Could not resolve host` | DNS doesn't know the name. A typing mistake? |
| `(7) Failed to connect` | Port closed. Is the server running? |
| `(28) Operation timed out` | No answer. Firewall or address |
| `(60) SSL certificate problem` | The certificate is expired, or for another name |
| `(52) Empty reply from server` | Connected, but the program hung up. Look into its log |

::: mistake
Looking for the mistake in the frontend for an hour, although the API is wrong. Send the same request with curl first. If the answer is already wrong there, you can close the React code. It takes ten seconds and cuts the problem in half.
:::

### A "stupid" question: do I have to learn all these switches?
Three: `-i` shows the headers, `-X POST` changes the verb, `-d` sends something along. For the rest, right-click a request in the browser and take "Copy as cURL".

## Check yourself
::: ask In curl everything works, in the browser there's a CORS error. Who has to change something?
The server. It has to send the permission header. curl has no such rule, so it never notices.
:::
::: ask What does `curl -I` do differently from `curl -i`?
`-I` asks only for the headers (with the method HEAD). `-i` fetches everything, and shows the headers as well.
:::
::: ask How do you send JSON with curl?
`curl -X POST -H 'Content-Type: application/json' -d '{"name":"Asha"}' https://...`. With `-d` it's a POST anyway.
:::
::: ask What does `curl -v` show that `-i` doesn't?
Also the connection: DNS, TCP, the TLS handshake with the certificate, and the headers that you sent.
:::
::: ask `lsof -i :3000` shows nothing, and the app should be running. What do you conclude?
It isn't listening there. It crashed, or runs on another port. Look at its output.
:::
::: try Start any dev server, and find its process with `lsof` or `netstat`. Then stop it, and check with `nc` or `curl` that the port is free.
Now you get "connection refused". That's exactly what you want to see here.
:::

::: remember
curl speaks, nc knocks, lsof knows who lives there. First curl, then look for the mistake.
:::
