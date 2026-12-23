# Who Are You, and What May You Do?
part: Browser Networking and Security
> Two words that sound alike and mean quite different things. And what a JWT really is, opened up and read.
---
At the airport they first look at your passport: is it you? Then at your boarding pass: may you go *here*? With a real passport and the wrong ticket you still don't get in. Two questions, and people keep mixing them up.

## Authentication vs Authorization
@art compare
{"left":{"title":"Authentication","sub":"Who are you?","points":["Password, OTP, fingerprint","Happens first","If it fails: 401"]},"right":{"title":"Authorization","sub":"What may you do?","points":["Role, owner, plan","Happens with every request","If it fails: 403"]}}
Short: AuthN and AuthZ.
@end

::: class
At the airport. The passport shows who you are. The boarding pass shows which plane you may enter. With a valid passport alone you don't get into business class.
:::

The second one is forgotten far more often. Look at this code:

```js
app.get("/api/marks/:id", requireLogin, async (req, res) => {
  res.json(await Marks.findById(req.params.id));
});
```

You must be signed in. But whoever changes the number in the address reads other people's marks! This is the **most common serious mistake in APIs** worldwide. One condition is missing:

```js
const marks = await Marks.findOne({ _id: req.params.id, student: req.user.id });
if (!marks) return res.status(404).end();
```

## JWT
With a session, the server must look up the number each time. A **JSON Web Token** goes another way: everything the server needs stands **in** the token, with a signature under it.

@art tokens
{"unit":"part","lines":[{"name":"One token, two dots","items":[["eyJhbGciOi…","header"],[".",""],["eyJzdWIiOiI0Mi…","payload"],[".",""],["q0Rk3v…","signature"]]}]}
It looks encrypted, but it isn't.
@end

The first two parts are only written differently (Base64URL). Anyone can read them:

@art lines
{"title":"Opened","rows":[["{ \"alg\": \"HS256\" }","Header: how it was signed"],["{ \"sub\": \"42\", \"role\": \"student\" }","Payload: who, and what. Everyone can read this!"],["HMAC(header + payload, secret)","Signature: only someone with the secret can make it"]]}
If someone turns student into admin, the signature no longer fits, and the server refuses it.
@end

This is how it's used:

@art wire
{"actors":[["App","phone"],["Server","server"]],"steps":[[0,1,"mail + password","The login, just as before."],[1,1,"signs a token","The server doesn't have to store anything."],[1,0,"the token, good for 15 minutes","It goes to the app."],[0,1,"Authorization: Bearer eyJ…","With each request the app shows it."],[1,1,"checks the signature","Only calculating, no question to the database. Any server with the key can do it."],[1,0,"200 OK","It fits, so it must be genuine."]]}
A ticket with a stamp. The person at the door checks the stamp, and doesn't have to phone anybody.
@end

### Session or JWT?
| | Session | JWT |
|---|---|---|
| Where's the truth? | on the server | in the token |
| Look up each time | yes | no |
| Throw someone out at once | easy: delete it | difficult: it's valid until it expires |
| Several servers | need a shared store | need only the key |
| Good for | websites with a login | APIs, apps, services among each other |

For an ordinary website, a session in an `HttpOnly` cookie is usually the simpler and safer choice. JWT isn't "more modern", it solves a different problem.

**The usual mixture:** a short **access token** (15 minutes) and a long **refresh token** (days), which the server keeps and can cross out. If someone is blocked, it takes effect after 15 minutes at the latest.

### "Sign in with Google"
This is **OAuth 2.0** with OpenID Connect. You never see the password. Google checks the person and sends you back a short code. Your **server** exchanges it for a token, in which stands who it is.

::: mistake
Writing secrets into the payload of a JWT: password, Aadhaar number, salary. The signature protects against **changing**, not against **reading**. Paste a token of your own into jwt.io and you can read every word. (Never do that with real tokens of other people.)
:::

Two more: choose a long random secret, not `"secret"`. And always set an expiry date (`exp`).

### Make a JWT by hand
Three parts and two dots. Everyone can read the middle. But nobody can change it without the secret.

```run
import base64, hashlib, hmac, json
secret = b"only the server knows this"
b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=").decode()
sign = lambda text: b64(hmac.new(secret, text.encode(), hashlib.sha256).digest())

def make(data):
    text = b64(b'{"alg":"HS256","typ":"JWT"}') + "." + b64(json.dumps(data).encode())
    return text + "." + sign(text)
def check(token):
    text, sig = token.rsplit(".", 1)
    middle = text.split(".")[1]
    data = json.loads(base64.urlsafe_b64decode(middle + "=" * (-len(middle) % 4)))
    return data, hmac.compare_digest(sig, sign(text))

t = make({"id": 7, "role": "student"})
print(t[:60], "...")
print(check(t))
head, _, sig = t.split(".")
print(check(head + "." + b64(b'{"id": 7, "role": "admin"}') + "." + sig))
```

In the last line Ravi made himself an admin. The text can be read, but the signature no longer fits, so the server says no. In your own project use a library for this. It also checks the time.

### A "stupid" question: is the text in a JWT secret?
No. Anyone can read it, it's only written in another alphabet. It's *signed*, not hidden: you can see whether somebody changed it. So never a password in there.

## Check yourself
::: ask Someone has a valid token, but no right to delete. Which status?
403. We know who it is. They just aren't allowed to.
:::
::: ask You block a user who has a JWT that's valid for 7 days. What happens?
Nothing, for up to 7 days, unless you keep a list of blocked tokens. That's why access tokens should be short.
:::
::: ask Why aren't passwords stored encrypted, but hashed?
What's encrypted can be decrypted if the key is stolen. A hash has no way back. And use a slow one, such as bcrypt or Argon2.
:::
::: ask What's a refresh token for?
The access token lives only for minutes. With the refresh token you get a new one without signing in. And it can be blocked on the server.
:::
::: ask Interview: may you put the role `admin` in a JWT?
Yes, since it's signed and can't be changed. But if the role is taken away, the old token is still valid until it runs out. So keep it short.
:::
::: try In your own project, sign in as user A, and open the address of something that belongs to user B.
If you can see it, authorization is missing. Repair that today.
:::

::: remember
AuthN: who. AuthZ: what. A JWT is signed, not secret. And check with every single request whether it really belongs to them.
:::
