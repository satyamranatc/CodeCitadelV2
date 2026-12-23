# Your Own Server: VPS and SSH
part: Production and Deployment Networking
> From "works on my laptop" to an address that the whole world can open. You rent a computer, enter it through the wire, and lock the door behind you.
---
Until now you've lived at home. Mummy looked after the electricity, the water, the lock. Now you're getting your own flat. More freedom, and at night *you* have to get up when something drips. That's a VPS.

## Hosting and VPS
| Kind | You look after | Good for |
|---|---|---|
| **Static** (GitHub Pages, Netlify) | nothing | HTML, CSS, finished React |
| **Platform** (Vercel, Render) | only your code | most projects |
| **VPS** (DigitalOcean, EC2, Hostinger) | the whole machine | full control, long-running programs |
| **Own hardware** | everything, also the electricity | hardly anyone |

A **VPS** (virtual private server) is a slice of a big computer in a data centre. For you it looks like a complete Linux machine of your own.

::: class
**Platform:** a hotel. Somebody else cleans. **VPS:** a rented flat. You have the key, but you change the light bulbs yourself. Start in the hotel, and move when you have a reason.
:::

Choose the data centre near your users. For Indian users that's Mumbai or Bengaluru, not New York. You know the reason from chapter 3.

## Public IP Configuration
Your VPS gets a **public, static** IP address. It's reachable for the whole world from the first minute, and unfortunately also for everyone who tries out passwords. You'll see the first attempts in the log within minutes. So the next step isn't optional.

Your program must listen on the right address:

@art compare
{"left":{"title":"127.0.0.1:3000","sub":"Only from this machine","points":["Right, if Nginx stands in front","Nobody reaches it directly"]},"right":{"title":"0.0.0.0:3000","sub":"On all addresses","points":["Reachable from everywhere","Needed inside Docker","Otherwise only with a firewall"]}}
"It runs on the server, but I can't reach it" is very often this line.
@end

## SSH Remote Access
Passwords can be guessed. **Keys** can't. You make a pair: the **private** key stays on your laptop, the **public** one goes to the server.

@art wire
{"actors":[["Your laptop","laptop"],["Server","server"]],"steps":[[0,1,"I'm asha, with this key","You knock at port 22."],[1,1,"is the key on my list?","The server looks into authorized_keys. There stands your public key."],[1,0,"then sign this random number","A riddle that only the owner of the private key can solve."],[0,1,"signed","The private key itself never leaves your laptop."],[1,0,"welcome","No password was sent, so none can be stolen."]]}
The public key is the lock, and the private one opens it. You may give away as many locks as you like.
@end

Four commands, once:

```bash
ssh-keygen -t ed25519 -C "my laptop"
ssh-copy-id asha@203.0.113.7
ssh asha@203.0.113.7
scp build.zip asha@203.0.113.7:/home/asha/
```

Make a pair, put the lock on the door, go in, and copy a file. (`ssh-copy-id` doesn't exist on Windows. There you paste the content of the `.pub` file into `~/.ssh/authorized_keys` yourself.)

A small file saves you a lot of typing, `~/.ssh/config`:

```text
Host shop
  HostName 203.0.113.7
  User asha
  IdentityFile ~/.ssh/id_ed25519
```

From then on, `ssh shop` is enough.

### Lock up
1. Create your own user, and don't work as `root`.
2. In `/etc/ssh/sshd_config`: `PasswordAuthentication no` and `PermitRootLogin no`.
3. Firewall: only 22, 80, 443 (chapter 23).
4. Install updates regularly, best by themselves.

Keep your first SSH window **open** while you try out the new settings in a second one. If you've locked yourself out, the first one is your way back.

::: mistake
Putting the private key (`id_ed25519`, without `.pub`) on GitHub, in a chat, or on the server. It's your master key. If it has happened: delete it from `authorized_keys` at once and make a new pair. Deleting the commit isn't enough.
:::

## Port Forwarding
Two different things have the same name.

**1. In the router at home.** You remember the notebook from chapter 6: from outside nobody gets in. With *port forwarding* you write a fixed line into it: "Whatever arrives at 8080 goes to 192.168.1.10:3000." Only for trying out, because you're opening your home network. With CGNAT it doesn't work at all.

**2. Through SSH.** This one you'll really use. The database on the server is closed to the outside, and that's right. Still you want to look into it:

```bash
ssh -L 5433:localhost:5432 shop
```

@art net
{"nodes":[["t","localhost:5433","laptop",50,90],["s","SSH, port 22","key",180,90],["d","Database :5432","database",306,90]],"links":[["t","s","encrypted tunnel"],["s","d","inside"]],"zones":[[226,34,130,106,"Only on the server"]],"routes":[{"name":"Through the tunnel","path":["t","s","d"],"back":true,"say":"Your program talks to localhost:5433, and comes out at the database on the server. From outside only port 22 is open."}]}
A private corridor to the database, without opening a door to the street.
@end

Only want to show a friend your project for a moment? Tools such as `cloudflared tunnel` or `ngrok` give you a public address for your localhost, without touching the router.

### A "stupid" question: do I need my own server for my portfolio?
No. Take a static host, it's free and never falls over. You need a server when a program of yours has to run all the time. Or because you want to learn it, and that's a very good reason.

## Check yourself
::: ask Which of the two keys goes to the server?
The public one (`.pub`). The private one never leaves your laptop.
:::
::: ask Your app listens on 127.0.0.1:3000 on the VPS. Why can't you open `http://203.0.113.7:3000`?
It only accepts visits from its own machine. That's good, because Nginx should stand in front of it. That's the next chapter.
:::
::: ask Why should nobody sign in as root over SSH?
Root may do everything, and every attacker knows this name. Use a user of your own with `sudo`.
:::
::: ask In the log you see thousands of failed sign-ins per day. Do you panic?
No, that's normal noise on the internet. With keys instead of passwords they have no chance.
:::
::: ask Interview: how does signing in with a key pair work?
The server has your public key and sends a riddle. Only the private key can solve it, and it never leaves your laptop.
:::
::: try Make a key pair and put the public key into your GitHub account (*Settings, SSH keys*). Test it with `ssh -T git@github.com`.
GitHub greets you with your name. From now on `git push` works without a password.
:::

::: remember
Platform first, VPS when you need it. Keys instead of passwords, only three doors open, and a tunnel for the rest.
:::
