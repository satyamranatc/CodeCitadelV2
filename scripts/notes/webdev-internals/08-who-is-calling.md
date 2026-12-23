# Who Is Calling? Keys, Sessions, Tokens and OAuth
part: APIs from the Inside
> Every request arrives from a stranger. How an API learns who's asking and what they may do: API keys, sessions, JWTs, OAuth and signatures, from the idea up.
---
## Two questions at every door
A guard at an exam hall asks two different things:

1. **Who are you?** Show your admit card. That's **authentication**.
2. **May you go in here?** Your roll number is for hall 3, not hall 5. That's **authorization**.

Mixing them up causes most security bugs. "She's signed in" (authentication) says nothing about "she may see Ravi's marks" (authorization). In HTTP terms: failing the first is **401**, failing the second is **403**.

And remember from chapter 3: HTTP forgets you after every request. So the proof of who you are must come **with every single request**. The whole question is: what proof?

## 1. API keys: a library card
The simplest proof is a long secret string. You sign up, the service gives you a key, and you send it with every call:

```text
GET /v1/weather?city=Indore
x-api-key: sk_live_4f9a2c7e81b3...
```

Good for **one program calling another**: your server calling a weather or SMS service. The key says *which account* is calling, so the service can count, charge and limit you.

::: mistake
Putting a secret API key into React or Android code. Everything in the frontend can be read by anyone, in seconds, with F12 or by unzipping the app. Secret keys live only on your server. Your frontend calls your server, and your server calls the service.
:::

## 2. Sessions: a cloakroom token
You give your coat at the cloakroom and get a small numbered token. The token itself means nothing. The cloakroom keeps a list: token 47 is Asha's blue coat.

A **session** works the same way. After login, the server stores "session `a8f3…` belongs to Asha" in its database or in Redis, and gives the browser only the number, in a cookie:

@art wire
{"actors":[["Browser","browser"],["Server","server"],["Store","database"]],"steps":[[0,1,"POST /login","Once, with the email and password."],[1,2,"session a8f3 = Asha","The server remembers it."],[1,0,"Set-Cookie: sid=a8f3","The browser gets only the number, in an HttpOnly cookie."],[0,1,"GET /my/marks + cookie","Every later request carries the cookie, by itself."],[1,2,"Who is a8f3?","Looked up each time."],[2,1,"Asha","Now the server knows."]]}
The proof is a number that only means something to the server.
@end

The big advantage: to **sign someone out everywhere**, delete their session. Done, at once.

## 3. JWT: a signed hall ticket
A **JWT** (JSON Web Token, say "jot") is different. The facts are written **inside the token** itself, and signed by the server:

```text
eyJhbGciOiJIUzI1NiJ9 . eyJpZCI6NywibmFtZSI6IkFzaGEiLCJyb2xlIjoic3R1ZGVudCJ9 . k3Jf9...
     header                         the facts (anyone can read)               signature
```

Like a hall ticket with the principal's seal: the guard doesn't phone the office, they check the seal. So any of your servers can check a JWT **without a database lookup**. Let's make one by hand and try to cheat:

```run
import base64, hashlib, hmac, json

SECRET = b"only-the-server-knows"
b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=").decode()
unb64 = lambda s: base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))
sign = lambda text: b64(hmac.new(SECRET, text.encode(), hashlib.sha256).digest())

def make(facts):
    text = b64(b'{"alg":"HS256","typ":"JWT"}') + "." + b64(json.dumps(facts).encode())
    return text + "." + sign(text)

def check(token):
    head, body, sig = token.split(".")
    ok = hmac.compare_digest(sig, sign(head + "." + body))
    return json.loads(unb64(body)), "valid" if ok else "FORGED"

token = make({"id": 7, "name": "Asha", "role": "student"})
print(token[:50], "...")
print(check(token))

head, body, sig = token.split(".")
print("Anyone can read the middle:", unb64(body).decode())

cheat = head + "." + b64(b'{"id": 7, "name": "Asha", "role": "admin"}') + "." + sig
print(check(cheat))
```

Asha made herself an admin, and the server caught it: the seal no longer fits. But notice the line in the middle. **Anyone can read a JWT.** It's sealed, not hidden. Never put a password or a phone number in it.

### Session or JWT?
| | Session | JWT |
|---|---|---|
| What the client holds | A meaningless number | The facts, signed |
| Server must look it up | Yes, each request | No |
| Sign out someone now | Easy: delete it | Hard: it's valid until it expires |
| Works across many services | Needs a shared store | Each can check the signature |

The usual compromise: a **short-lived** JWT (15 minutes) plus a **refresh token** stored on the server, which can be cancelled. Steal the short one, and it's useless in 15 minutes.

## 4. OAuth: "Sign in with Google"
You click "Sign in with Google" on a new website. That website never sees your Google password. How?

Think of a hotel. You don't give the cleaner your own room key. Reception gives them a **separate card** that opens only your room, only today. **OAuth** is that reception desk.

@art flow
{"items":[["1. Click 'Sign in with Google'","The site sends you to Google's own page"],["2. Sign in at Google","Your password only ever goes to Google"],["3. 'Allow this site to see your name and email?'","You choose. This is the consent screen"],["4. Google sends you back with a one-time code","In the address bar, valid for seconds"],["5. The site's server swaps the code for a token","Server to Google directly, with its own secret"],["6. The site asks Google: who is this?","With that token, and only for what you allowed"]]}
The site gets a limited card, never the master key.
@end

The word **scope** means what the card opens: `email`, `profile`, "read your calendar". A good app asks for as little as it needs.

## 5. Signatures: proving a webhook is real
Back to chapter 7's webhook. Razorpay POSTs "payment done" to your public address. How do you know it's Razorpay and not a student with Postman?

You and Razorpay share a secret. Razorpay computes a **signature** (an HMAC) of the exact body with that secret and sends it in a header. You compute it again. If it matches, the message is real and unchanged:

```run
import hashlib, hmac

secret = b"whsec_shared_with_razorpay"
body = b'{"event":"payment.captured","amount":49900,"order":"order_77"}'
sent = hmac.new(secret, body, hashlib.sha256).hexdigest()       # done by Razorpay

def is_real(body, signature):
    mine = hmac.new(secret, body, hashlib.sha256).hexdigest()   # done by you
    return hmac.compare_digest(mine, signature)

print("real message:   ", is_real(body, sent))
print("amount changed: ", is_real(body.replace(b"49900", b"99"), sent))
print("made up:        ", is_real(body, "0" * 64))
```

Change one digit of the amount, and it fails. Same idea as the JWT seal.

## Where to keep the proof in a browser
| Place | Can JavaScript read it? | Risk |
|---|---|---|
| `localStorage` | Yes | One injected script (XSS) steals it |
| Cookie with `HttpOnly; Secure; SameSite=Lax` | **No** | Sent by itself, so protect against CSRF |
| Memory (a variable) | Yes, but gone on reload | Needs a refresh step |

For a normal website, the safe default is an **HttpOnly cookie**.

::: class
Give four students cards: a library card (API key), a cloakroom token (session), a sealed hall ticket (JWT) and a hotel key card (OAuth). Ask the class: which one can the office cancel instantly? Which one can a guard check without phoning anyone?
:::

### A "stupid" question: with "Sign in with Google", does the website get my password?
No, and that's the beauty of it. You only type it at Google's. The website gets a slip: "Yes, that's Asha." You can take the slip back at any time, without changing your password.

## Check yourself
::: ask Authentication or authorization: "this user may edit only their own posts"?
Authorization. Who they are is already known; this is about what they may do.
:::
::: ask Why is it dangerous to put a secret API key in your React code?
Everything in the frontend is downloaded to every visitor and can be read. Anyone could copy the key and use your account. Keep it on the server.
:::
::: ask Can a user read what's inside their own JWT? Can they change it?
They can read it, because it's only base64. They can't change it without breaking the signature, which needs the server's secret.
:::
::: ask You must ban a user right now, and you use 7-day JWTs. What's the problem, and the usual fix?
The token stays valid for up to 7 days. Use short-lived access tokens with a refresh token that the server can cancel, or check a ban list on each request.
:::
::: ask Interview: how does "Sign in with Google" work without the site getting your password?
OAuth. The site redirects you to Google, you sign in and consent there, Google redirects back with a short-lived code, and the site's server exchanges it for an access token. With it, the site can only fetch what you allowed, like your name and email.
:::
::: try Run the example above with one more line, `print(token)`, copy the whole token, and paste it into jwt.io.
The middle part shows Asha's facts in plain text, and the signature shows as invalid until you type the secret. That's the whole JWT idea on one page.
:::

::: remember
Authentication asks who, authorization asks what. Keys for programs, sessions you can cancel, JWTs anyone can read but nobody can change, OAuth for borrowed access, signatures for messages you didn't ask for.
:::
