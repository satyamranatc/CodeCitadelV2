# Linux on a Server
part: Foundations
> No mouse, no windows, only a blinking cursor. The commands you really need.
---
## Why a server has no mouse
A server stands in a hall in Mumbai, without a screen. Nobody sits in front of it. Drawing windows and icons would only cost money. So you talk to it in text, and nearly always it speaks **Linux**: it's free, it runs for years without a restart, and all the tools of these notes were made for it.

You can practise without a server. On Windows install **WSL** (`wsl --install` in PowerShell, then restart). On a Mac nearly everything here works in the Terminal.

::: class
With a mouse you point at the menu card. In the terminal you say what you want. At first pointing is faster. But try to point at "all photos from last year, in one zip file, please". Saying it wins.
:::

## Where am I?
Linux has no `C:` drive. There's one tree, and it begins at `/`:

| Folder | What lives there |
|---|---|
| `/home/asha` | Your own things. Short name: `~` |
| `/etc` | Settings, for example `/etc/nginx` |
| `/var/log` | Diaries of all programs. Your first stop when something breaks |
| `/tmp` | Scratch paper, cleaned up by itself |
| `/usr/bin` | The programs |

```run
mkdir -p shop/logs; echo "hello" > shop/index.html; echo "ok" > shop/logs/app.log
%%
pwd
ls
cd shop
ls -F
cat index.html
cd ..
```

| I want to | Command |
|---|---|
| Know where I am | `pwd` |
| See what's here | `ls`, with hidden files `ls -a`, with details `ls -lh` |
| Go in, go up, go home | `cd shop`, `cd ..`, `cd` |
| Make a folder | `mkdir -p a/b/c` |
| Copy, move or rename | `cp a b`, `mv a b` |
| Delete | `rm file`, a folder with `rm -r folder` |
| Read | `cat file`, long ones with `less file` (leave with `q`) |

Press **Tab** after a few letters, and Linux finishes the name for you. **Arrow up** brings back the last command. **Ctrl + C** stops what's running.

::: mistake
`rm -rf` asks nothing and has no bin. One space too many, `rm -rf shop /` instead of `rm -rf shop/`, has emptied whole servers. Type `ls` with the same path first. If the list is right, change `ls` to `rm`.
:::

## Finding the needle
A log file has 80,000 lines. You want only the errors:

```run
printf '10:01 OK /home\n10:02 ERROR payment timeout\n10:03 OK /cart\n10:04 ERROR payment timeout\n10:05 ERROR no such user\n' > app.log
%%
grep ERROR app.log
grep -c ERROR app.log
tail -n 2 app.log
```

And here's the best idea in Linux, the **pipe** `|`. The answer of one command becomes the question of the next:

```run
printf '10:01 OK /home\n10:02 ERROR payment timeout\n10:03 OK /cart\n10:04 ERROR payment timeout\n10:05 ERROR no such user\n' > app.log
%%
grep ERROR app.log | cut -d' ' -f3- | sort | uniq -c | sort -rn
```

Read it from left to right: take the errors, cut off the time, put equal lines together, count them, the most frequent first. Five tiny tools, one useful answer.

To watch a log while it grows: `tail -f app.log`.

## Who may do what: permissions
Every file knows three kinds of people: its **owner**, its **group**, and **everyone else**. Each may **r**ead, **w**rite or e**x**ecute (run) it, or not.

@art lines
{"title":"-rwxr-x---  asha  developers  backup.sh","rows":[["-","An ordinary file. A folder has a d here"],["rwx","The owner, asha: read, write and run"],["r-x","The group developers: read and run, but not change"],["---","Everyone else: nothing at all"]]}
Ten characters, read in four pieces.
@end

The numbers you see everywhere are a sum: read is 4, write is 2, run is 1.

| Number | Means | Good for |
|---|---|---|
| `755` | Owner everything, the others read and run | Scripts, folders |
| `644` | Owner reads and writes, the others read | Web pages |
| `600` | Only the owner | Passwords, `.env` |
| `400` | Only the owner, and only reading | Your SSH key |
| `777` | Everyone may do everything | **Nothing.** It hides the problem and opens the door |

```run
echo 'echo "backup done"' > backup.sh
%%
./backup.sh
chmod +x backup.sh
./backup.sh
```

**`sudo`** in front means "as the boss of this machine". You need it to install things and to change `/etc`. If something works only with sudo, ask *why* before you get used to it.

## Installing and looking after programs
On Ubuntu and Debian, programs come from a big free shop:

```bash
sudo apt update              # read the newest price list
sudo apt install -y nginx    # get it
sudo apt upgrade             # bring everything up to date
```

A program that should always run is called a **service**. Its manager is `systemd`, and you talk to it with `systemctl`:

```bash
sudo systemctl status nginx     # how are you?
sudo systemctl restart nginx    # start again
sudo systemctl enable --now nginx   # start now, and after every reboot
journalctl -u nginx -n 50       # its last 50 lines of diary
```

## Five questions for a sick server
| Question | Command | Look at |
|---|---|---|
| Is the disk full? | `df -h` | `Use%` at 100. The most common reason of all |
| What fills it? | `sudo du -sh /var/* \| sort -h` | The last line |
| Is the memory gone? | `free -h` | `available` |
| Who's working so hard? | `top`, or nicer `htop` | The first line. Leave with `q` |
| Is anyone listening on port 80? | `sudo ss -tlnp` | Your port, and the program behind it |

### A "stupid" question: what if I type something wrong and break everything?
On your own practice server: wonderful, make a new one, that's what it's for. On a real one, read every line with `rm` or `sudo` twice. Linux doesn't ask, "Are you sure?" It trusts you.

## Check yourself
::: ask What does chmod 600 .env do?
Only the owner may read and write the file. Nobody else on the server sees your passwords.
:::
::: ask What's the difference between > and >> ?
`>` empties the file and writes. `>>` adds at the end. One character, and yesterday's log is gone.
:::
::: ask "Permission denied" when you start your script. What now?
Look with `ls -l`. Most likely the x is missing: `chmod +x script.sh`.
:::
::: ask Interview: a website is down. What do you check on the server?
First whether the service runs, with systemctl status, and its log, with journalctl. Then the disk with df, the memory with free, and whether something listens on the port with ss. Then I try it with curl on the server itself, to see if the problem is inside or outside.
:::
::: try In one line, count how many files are in your Downloads folder.
`ls ~/Downloads | wc -l`. `wc -l` counts lines, and ls gives one line for each file.
:::

::: remember
`/var/log` tells you why, `df -h` tells you if the disk is full, and the pipe joins small tools into big answers. Never 777, and `ls` before `rm`.
:::
