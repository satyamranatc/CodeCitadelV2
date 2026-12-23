# Domain, Nginx and HTTPS: Going Live
part: Production and Deployment Networking
> Your app runs on port 3000. At the end of this chapter it runs at https://shop.in. Four steps, and each one is something you already know.
---
The flat's furnished. But there's no name at the door, no lock, and nobody knows the address. Today visitors come. Four things are missing, and we'll do them one after the other.

## The plan
@art net
{"nodes":[["u","Visitor","browser",36,96],["d","DNS","book",118,36],["n","Nginx :443","shield",196,96],["a","Node :3000","app",322,50],["f","Files","store",322,146]],"links":[["u","d"],["u","n"],["n","a","/api"],["n","f","/"]],"zones":[[150,18,206,172,"Your server, 203.0.113.7"]],"routes":[{"name":"1. Where is it?","path":["u","d"],"back":true,"say":"The DNS says: shop.in is 203.0.113.7."},{"name":"2. An API call","path":["u","n","a"],"back":true,"say":"Nginx opens the HTTPS envelope, and passes /api on to Node."},{"name":"3. A picture","path":["u","n","f"],"back":true,"say":"Nginx hands out files itself. Node doesn't even notice."}]}
Try all three. This is how a large part of the web is built.
@end

## Domain and DNS Configuration
At your registrar, you type in two records (chapter 9):

| Type | Name | Value | TTL |
|---|---|---|---|
| A | `@` | `203.0.113.7` | 300 |
| CNAME | `www` | `shop.in` | 300 |

Test it before you go on. The certificate later needs this to be right:

```bash
dig shop.in +short
```

If your address appears, go on. If not, wait a little, and don't change anything in the meantime.

## Nginx Configuration
**Nginx** (say "engine x") is the waiter from chapter 26. Install it:

```bash
sudo apt update
sudo apt install nginx
```

Each website gets a file of its own in `/etc/nginx/sites-available/`. This one hands out a finished React app:

```nginx
server {
  listen 80;
  server_name shop.in www.shop.in;
  root /var/www/shop/dist;

  location / {
    try_files $uri /index.html;
  }
}
```

@art lines
{"title":"Line by line","rows":[["listen 80;","At which port"],["server_name shop.in www.shop.in;","For which Host header. So many websites fit on one machine"],["root /var/www/shop/dist;","Where the files are"],["try_files $uri /index.html;","If there's no such file, send index.html, and React Router does the rest"]]}
Without the last line, /products works by clicking, but gives a 404 when you reload.
@end

Switch it on, check it, and load it again:

```bash
sudo ln -s /etc/nginx/sites-available/shop /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

`nginx -t` only checks. Make it a habit, because with a typing mistake Nginx won't start again after a restart, and all your websites are gone.

## Reverse Proxy with Nginx
Now the API. Everything that begins with `/api` goes to Node:

```nginx
location /api/ {
  proxy_pass http://127.0.0.1:3000;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
}
```

### Reverse Proxy Configuration: what the headers are for
Without them, Node thinks that every visitor is `127.0.0.1` and that nobody uses HTTPS. Then rate limits and `Secure` cookies don't work properly.

For WebSockets, it needs the wish to change the language as well:

```nginx
proxy_http_version 1.1;
proxy_set_header Upgrade $http_upgrade;
proxy_set_header Connection "upgrade";
```

And Node must keep running, even after a crash or a restart. `pm2 start server.js` or a systemd service takes care of that.

A pleasant side effect: page and API now have the **same origin**. Your CORS problems from chapter 20 are simply gone.

## SSL Certificate Installation
With Let's Encrypt and **certbot** it's two lines:

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d shop.in -d www.shop.in
```

What happens then is clever:

@art wire
{"actors":[["certbot","server"],["Let's Encrypt","shield"]],"steps":[[0,1,"a certificate for shop.in, please","Anyone could say that."],[1,0,"then show this secret word there","Put it at shop.in/.well-known/acme-challenge/…"],[0,0,"puts the file there","Only someone who controls the server can do this."],[1,0,"GET shop.in/.well-known/…","Let's Encrypt looks for itself, from outside."],[1,0,"here's your certificate","Proved! Certbot writes it into the Nginx file, and sends HTTP visitors on to HTTPS."]]}
That's why DNS had to be right first, and port 80 open.
@end

It's valid for 90 days at most and is renewed by itself. Test it once with `sudo certbot renew --dry-run`, so that you don't find out in three months that it doesn't work.

## CDN Configuration
If you like, put Cloudflare in front of it: use their nameservers for your domain, and switch on the orange cloud for the record. Visitors now land at the nearest edge server.

@art compare
{"left":{"title":"Flexible","sub":"Looks safe, but isn't","points":["Visitor to Cloudflare: encrypted","Cloudflare to you: open!","Often ends in endless redirects"]},"right":{"title":"Full (strict)","sub":"Choose this one","points":["Encrypted all the way","Your certificate is checked"]}}
The setting is under SSL/TLS. It's one click, and many websites have the wrong one.
@end

## 502 Bad Gateway
You'll see it, so get to know it now. Nginx is running, but **behind it** nobody answers:

1. Is Node running? `pm2 status`
2. Does it answer? `curl http://127.0.0.1:3000/api/health`
3. Is the port in `proxy_pass` the right one?
4. What does the log say? `sudo tail -f /var/log/nginx/error.log`

::: mistake
A slash too many. `proxy_pass http://127.0.0.1:3000;` passes `/api/notes` on as it is. `proxy_pass http://127.0.0.1:3000/;` cuts off the `/api/`, and Node only gets `/notes`. One character, and suddenly everything is 404.
:::

### A "stupid" question: everything's set, and it doesn't work! Where do I begin?
From outside to inside. Does the name point to the right number? Is port 443 open? Is Nginx running? Is the app answering? Only one of them is broken, mostly the first or the last.

## Check yourself
::: ask Why doesn't Node simply listen on port 443 itself?
It could. But Nginx is better at handing out files, TLS and several apps at once, and Node then doesn't need administrator rights.
:::
::: ask `/products/7` gives a 404 after reloading, but works by clicking. What's missing?
`try_files $uri /index.html;`. The server looks for a file called products/7, although only React knows this address.
:::
::: ask What does `nginx -t` do, and when do you use it?
It checks the configuration without starting it. Always before a reload, so a typing mistake doesn't take the site down.
:::
::: ask Let's Encrypt certificates are valid for 90 days at most. Why does nobody forget them?
Certbot renews them by itself. Test it once with `certbot renew --dry-run`.
:::
::: ask Uploads of 5 MB fail with 413. Where do you look?
In Nginx: `client_max_body_size` is 1 MB by default.
:::
::: ask Interview: how does your app know the real IP of the visitor behind Nginx?
From the header `X-Forwarded-For` that Nginx sets. Trust it only if the request really comes from your own proxy.
:::
::: try Draw the way of one request for your own project, from the address bar to the database. Write the port at each stop.
If you can do that without looking, you're ready for your first real deployment.
:::

::: remember
DNS points there, Nginx receives, Node calculates, certbot seals. Before every reload: nginx -t.
:::
