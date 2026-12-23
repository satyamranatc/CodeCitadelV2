# HTTP: Request and Response
part: HTTP and HTTPS
> The language of the web is readable text. You'll read a real conversation line by line, and even speak it yourself, without a browser.
---
You go to a counter. You say what you want, you get it, or you get a reason why not. Next, please! The man behind the counter has forgotten you already. The whole web works like that.

## Introduction to HTTP
**HTTP** stands for HyperText Transfer Protocol. It's a very simple agreement: the client sends **one request**, the server sends **one response**. Then the matter is closed, and the server forgets you. It's called **stateless**.

Everything on the web is built from that: pages, pictures, your API, the payment.

@art wire
{"actors":[["Client","browser"],["Server","server"]],"steps":[[0,1,"GET /api/notes","The request: what do I want, from where, and in which form?"],[1,0,"200 OK, and the notes","The response: did it work, what's coming, and the content."],[0,1,"POST /api/notes, with a new note","The next request. The server doesn't remember the first one, so everything it needs must be in here."],[1,0,"201 Created","Done. Question, answer, over."]]}
Two conversations. They know nothing about each other.
@end

::: class
A counter in an office, where somebody new sits behind it every time. So you bring all your papers every time. It sounds tiresome, but it has a big advantage: any counter can serve you, and if there are many people, you simply open more of them.
:::

## HTTP Request and Response
This is a real request with `curl -v` to a small Node server. First what was **sent**:

@art lines
{"title":"The request","rows":[["GET /api/notes HTTP/1.1","The method, the path and the version. Always the first line"],["Host: localhost:4567","Which website is meant? On one machine there may be hundreds"],["User-Agent: curl/8.7.1","Who is asking. A browser writes its name here"],["Accept: */*","What I can read. Here: anything"],["","An empty line. It means: the headers end here"]]}
A GET has no body, so this is all of it.
@end

And that's what came back:

@art lines
{"title":"The response","rows":[["HTTP/1.1 200 OK","The version and the status: it worked"],["Content-Type: application/json","What's coming is JSON, not HTML"],["ETag: \"v1\"","A label for this version. Chapter 19 needs it"],["Cache-Control: max-age=60","You may keep it for 60 seconds"],["Connection: keep-alive","Let's leave the line open"],["","Again the empty line"],["[{\"id\":1,\"title\":\"IP addresses\"}]","The body. The part that your program wants"]]}
First line, headers, empty line, body. Both directions have the same shape.
@end

### Speak it yourself
HTTP is only text. With `nc` you can type it by hand, and the server doesn't notice the difference:

```bash
printf 'GET /api/notes HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n' | nc localhost 4567
```

The same JSON comes back. This is the moment when the web stops being magic.

## HTTP Headers
Headers are notes on the envelope: they talk **about** the content. These ten are enough for most days:

| Header | Who sends it | Says |
|---|---|---|
| `Host` | client | which website |
| `Content-Type` | both | what kind of body this is |
| `Content-Length` | both | how many bytes |
| `Accept` | client | what I'd like to have |
| `Authorization` | client | here's my pass |
| `Cookie` | client | you gave me this |
| `Set-Cookie` | server | keep this |
| `Cache-Control` | server | how long it may be kept |
| `Location` | server | go there instead |
| `Origin` | browser | which website the request comes from |

Capital letters don't matter: `content-type` is the same.

## Request Body and Response Body
The **body** is the content itself. A POST usually has one:

```bash
curl -i -X POST http://localhost:4567/api/notes \
  -H "Content-Type: application/json" \
  -d '{"title":"DNS"}'
```

```text
HTTP/1.1 201 Created
Content-Type: application/json
Location: /api/notes/2

{"id":2,"title":"DNS"}
```

The `Content-Type` must fit the body, because the server decides from it how to read it:

| Content-Type | Body looks like | Used for |
|---|---|---|
| `application/json` | `{"title":"DNS"}` | APIs |
| `application/x-www-form-urlencoded` | `title=DNS&tag=net` | simple forms |
| `multipart/form-data` | several parts | uploading files |
| `text/html` | `<h1>Hello</h1>` | pages |

::: mistake
`req.body` is `undefined` in Express. Usually one of two things is missing: `app.use(express.json())` on the server, or the header `Content-Type: application/json` in your `fetch`. Without the header, the server doesn't even try to read JSON.
:::

### The URL in pieces
@art tokens
{"unit":"part","lines":[{"name":"One address","items":[["https://","protocol"],["shop.in","host"],[":443","port, usually hidden"],["/shoes","path"],["?size=8&sort=price","query"],["#reviews","fragment"]]}]}
The last part, after #, is never sent to the server. Only the browser uses it.
@end

### Read a request yourself
This is what a server really gets: plain text. Taking it apart needs only `split`.

```run
raw = "POST /login HTTP/1.1\r\nHost: codecitadel.in\r\nContent-Type: application/json\r\nContent-Length: 16\r\n\r\n{\"name\": \"Asha\"}"
head, body = raw.split("\r\n\r\n", 1)
first, *lines = head.split("\r\n")
method, path, version = first.split()
headers = {k.lower(): v for k, v in (line.split(": ", 1) for line in lines)}
print(method, "|", path, "|", version)
print(headers)
print("body:", body, "| length fits:", len(body) == int(headers["content-length"]))
```

The empty line in the middle is the border. Everything before it is about the message, and everything after it is the message.

### A "stupid" question: why does the server forget me each time?
That's on purpose. If it remembers nobody, any server can answer any question, and it can serve millions. If it's supposed to recognise you, you have to show something each time: a cookie.

## Check yourself
::: ask What separates the headers from the body?
One empty line.
:::
::: ask Why is the Host header needed, when the IP address is known?
Many websites may live on one IP address. Only the Host tells the server which one you want.
:::
::: ask What does `Content-Type` do, and what if it's wrong?
It says what kind of data the body is. With JSON marked as text, your `express.json()` leaves the body empty.
:::
::: ask Why must a password never be in the URL?
URLs end up in history, in server logs and in the Referer header. Put it in the body of a POST.
:::
::: ask Interview: HTTP is stateless. What does that mean?
The server forgets you after every answer. Whatever it should know next time must be sent along, for example in a cookie.
:::
::: try Open the Network tab, click any request, and find: method, status, `Content-Type` and `User-Agent`.
All are under *Headers*. The body is under *Response*, and what you sent under *Payload*.
:::

::: remember
First line, headers, empty line, body. It's just text. And the server has forgotten you as soon as it has answered.
:::
