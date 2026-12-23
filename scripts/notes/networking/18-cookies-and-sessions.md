# Cookies and Sessions
part: HTTP and HTTPS
> HTTP forgets you after every answer. So how does a shop know what's in your cart? With a small note that the browser shows again each time.
---
The cloakroom at the theatre. You give your coat, and they give you a number. The number itself is worth nothing. But whoever shows it gets the coat. Now you know cookies *and* sessions.

## Cookies
The server writes a note and gives it to you. From then on your browser shows it **by itself** with every request to this website. That's a **cookie**.

@art wire
{"actors":[["Browser","browser"],["Server","server"]],"steps":[[0,1,"GET /","The first visit. No cookie yet."],[1,0,"Set-Cookie: theme=dark","The server says: keep this for me."],[0,0,"saves it","The browser writes it down, for exactly this website."],[0,1,"GET /notes, Cookie: theme=dark","From now on it comes along each time, without you writing a single line of code."],[1,0,"the page, in dark","The server has forgotten you, but the note tells it what it needs."]]}
One header to give it, and one to bring it back.
@end

::: class
The tag from the cloakroom. The attendant doesn't know you. But you show number 47, and get your own jacket.
:::

A cookie has small rules attached to it:

@art lines
{"title":"One Set-Cookie header, piece by piece","rows":[["sid=8f3a1c…","Name and value"],["HttpOnly","JavaScript can't read it. Protects against theft"],["Secure","Only over HTTPS"],["SameSite=Lax","Not sent along when other websites make the request"],["Path=/","For which paths it counts"],["Max-Age=604800","Forget it after seven days. Without this: when the browser closes"]]}
The three in the middle are about safety. Chapter 21 shows what happens without them.
@end

A cookie holds at most about 4 KB, and it travels along with **every** request, also for pictures. So keep it small.

## Sessions
Would you write this into a cookie: `user=asha; role=student`? Think about it for a moment. A cookie lies on the user's computer, and they can change it. Two minutes later it says `role=admin`.

So you only hand out a **random number**, and keep the real data on the server. That's a **session**.

@art wire
{"actors":[["Browser","browser"],["Server","server"],["Sessions","database"]],"steps":[[0,1,"mail + password","The login. The only time the password travels."],[1,2,"8f3a = Asha","The server checks it, invents a long random number, and writes down whom it belongs to."],[1,0,"sid=8f3a","Only the number goes to the browser."],[0,1,"GET /marks, sid=8f3a","Later: the browser shows the number."],[1,2,"who is 8f3a?","The server looks it up."],[2,1,"Asha, student","And so it knows again who's standing there."],[1,0,"Asha's marks","Whoever changes the number gets nothing, because nobody can guess another valid one."]]}
The cookie is the tag. The jacket hangs behind the counter.
@end

In Express, it's a few lines:

```js
app.use(session({
  name: "sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: process.env.MONGODB_URI }),
  cookie: { httpOnly: true, secure: true, sameSite: "lax", maxAge: 7 * 24 * 60 * 60 * 1000 },
}));
```

Logging out means: the **server** deletes its line. Then the number is worthless, even if someone has stolen it.

### Where to store what?
| | Cookie | localStorage | Session on the server |
|---|---|---|---|
| Sent along by itself | yes | no | only its number |
| JavaScript can read it | not with `HttpOnly` | always | no |
| Size | 4 KB | about 5 MB | as much as you like |
| Good for | the login number | theme, drafts | who, role, cart |

::: mistake
Keeping sessions in the memory of the Node server (the default of `express-session`). After each restart everyone is logged out. And with two servers behind a load balancer, the second one knows nothing of the first. Put them into Redis or MongoDB.
:::

### Third-party cookies
A page can load things from other websites, for example an ad. This other website can also set cookies, and recognises you on the next page that has the same ad. That's how you're followed across the web. Safari and Firefox block this, and other browsers let you switch it off.

### A "stupid" question: are cookies spying on me?
A cookie is only a slip of paper. The one that keeps you signed in is harmless. It becomes annoying when the *same* stranger has a slip lying in a thousand shops. That's what the banners are about.

## Check yourself
::: ask Someone copies your session number. What can they do?
Everything that you can, as long as the session is valid. That's why it has to be `HttpOnly` and `Secure`, and why logging out must delete it on the server.
:::
::: ask Is a session really against "HTTP is stateless"?
No. HTTP still forgets everything. The memory is in your database, and the cookie is only the key to it.
:::
::: ask What does `Max-Age` change about a cookie?
Without it, it disappears when the browser closes. With it, it stays that many seconds.
:::
::: ask Where do you store sessions if three servers share the work?
In one place they all reach, such as Redis or the database. Otherwise the second server doesn't know you.
:::
::: ask Interview: what do `HttpOnly`, `Secure` and `SameSite` do?
JavaScript can't read it. It's only sent over HTTPS. And it isn't sent along when another website starts the request.
:::
::: try Open the developer tools, *Application, Cookies*. Which cookies does this website set, and which of them are HttpOnly?
The one for the login should have a tick there. If it doesn't, any script on the page can read it.
:::

::: remember
The cookie is a note that comes along by itself. Put only a number in it. The truth lies on the server.
:::
