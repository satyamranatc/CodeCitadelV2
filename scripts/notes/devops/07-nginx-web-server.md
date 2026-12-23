# Nginx: the Person at the Door
part: Cloud with AWS
> Serve pages, pass requests on to your app, and get the little lock in the browser.
---
## Why put something in front?
Your Express app runs on port 3000. Your visitors come to port 443 and want a lock in the address bar. Besides, pictures should be fast, and the app shouldn't stand on the street all alone.

So someone stands at the door: **Nginx**, said "engine x".

::: class
A restaurant. Guests don't walk into the kitchen. At the door stands a friendly person: "Only a glass of water? Here you are." (files) "A hot meal? One moment, I'll tell the kitchen." (your app) "Kitchen 1 is full, I'll ask kitchen 2." (load balancing) And they check the reservation at the door (HTTPS).
:::

@art flow
{"items":[["Browser","https://shop.in/api/cart"],["Nginx, port 443","Opens the lock, looks at the address"],["Your app, port 3000","Never sees the internet directly"]],"back":"the answer takes the same way back"}
Because it stands in front of the app and speaks for it, this is called a reverse proxy.
@end

## Where things are
| What | Where (Ubuntu) |
|---|---|
| Main settings | `/etc/nginx/nginx.conf` |
| Your sites | `/etc/nginx/sites-available/shop` |
| Switched on | A link in `/etc/nginx/sites-enabled/` |
| Diaries | `/var/log/nginx/access.log` and `error.log` |

And the two commands you always use together. The first checks, the second loads the new settings without throwing anybody out:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

## A site made of files
```nginx
server {
    listen 80;
    server_name shop.in www.shop.in;

    root /var/www/shop;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

@art lines
{"title":"In everyday words","rows":[["listen 80","I stand at door 80"],["server_name shop.in","I answer to this name. One Nginx can have many names"],["root /var/www/shop","The files are in this folder"],["location /","For every address that begins with / ..."],["try_files ... /index.html","... is there such a file? If not, give index.html"]]}
The last line is the famous one for React: without it, a reload of /about gives a 404.
@end

## Passing on to your app
```nginx
server {
    listen 80;
    server_name shop.in;

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        root /var/www/shop;
        try_files $uri $uri/ /index.html;
    }
}
```

Without the four header lines your app thinks that *all* visitors come from 127.0.0.1, because it only ever sees Nginx. In Express you also need `app.set("trust proxy", 1)`.

::: mistake
One small slash. `proxy_pass http://127.0.0.1:3000;` passes `/api/cart` on as `/api/cart`. With a slash at the end, `http://127.0.0.1:3000/;`, the app gets only `/cart`. Both are useful. But if your app says 404 and you don't know why, look here.
:::

## Several kitchens: load balancing
```nginx
upstream shop_api {
    least_conn;
    server 10.0.1.11:3000;
    server 10.0.1.12:3000;
    server 10.0.1.13:3000 backup;
}
```

Then `proxy_pass http://shop_api;`.

| Way | Who gets the next guest? |
|---|---|
| (nothing written) | In turns: 1, 2, 1, 2 |
| `least_conn` | Whoever has the fewest |
| `ip_hash` | The same guest always goes to the same kitchen |

If one doesn't answer, Nginx takes the next by itself.

## The lock: HTTPS in two minutes
Certificates are free at **Let's Encrypt**, and `certbot` fetches them, writes them into your settings, and renews them by itself:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d shop.in -d www.shop.in
sudo certbot renew --dry-run
```

Before that, the name must already point to your server, and ports 80 and 443 must be open. Certbot also sets up that `http://` is sent on to `https://`.

## Smaller and faster
```nginx
gzip on;
gzip_types text/css application/javascript application/json image/svg+xml;

location /assets/ {
    root /var/www/shop;
    expires 1y;
    add_header Cache-Control "public, immutable";
}

client_max_body_size 10m;
```

Text shrinks to a third or less. Files with a number in their name, such as `app.3f9a.js`, may stay in the browser for a year: if the content changes, the name changes too. And without the last line, uploads over 1 MB fail with **413**.

## The numbers on the red page
| Number | It means | Look at |
|---|---|---|
| **502** Bad Gateway | Nginx asked the kitchen, and nobody answered | Is the app running? Right port? |
| **504** Gateway Timeout | It's there, but too slow | A slow query in your app |
| **404** | No such file or route | `root`, `try_files`, the slash |
| **403** | There, but may not be read | Permissions of the folder |
| **413** | The upload is too big | `client_max_body_size` |

And the reason is nearly always written here: `sudo tail -f /var/log/nginx/error.log`.

### A "stupid" question: my app already answers. Why do I need someone at the door?
Because your app is a cook. It can open the door too, but then the onions burn. Nginx takes care of the lock, the pictures and the crowd, and it's much faster at that.

## Check yourself
::: ask What is a reverse proxy?
A server in front of your app. It takes the requests, passes them on and brings back the answer. The visitor only ever sees the proxy.
:::
::: ask Nginx shows 502. Is Nginx broken?
No, it works. Your app behind it isn't running, or listens on another port.
:::
::: ask Why nginx -t before every reload?
It checks the settings. With a missing semicolon a restart would take all your sites down.
:::
::: ask Interview: why not let Node answer on port 443 directly?
It could. But Nginx handles HTTPS, files, compression, slow visitors and several copies of the app better, and the app can restart behind it. Also, ports under 1024 normally need root rights, and the app shouldn't have those.
:::
::: try In the React part of your app, open /about and reload. 404? Repair it.
`try_files $uri $uri/ /index.html;` in `location /`. The browser has to get index.html, and then React decides what to show.
:::

::: remember
Nginx stands at the door: files it gives itself, the rest it passes on. `nginx -t` before `reload`. And 502 means the app behind is silent.
:::
