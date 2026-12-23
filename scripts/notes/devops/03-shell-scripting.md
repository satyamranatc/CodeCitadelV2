# Shell Scripting
part: Foundations
> Ten commands you type every morning become one. Every example here was really run.
---
## Your commands in a file
You type the same seven commands every morning. Write them into a file, and you've got a **shell script**. That's the whole secret: a script is a list of commands, read from top to bottom.

```bash file=hello.sh
#!/usr/bin/env bash
name="Asha"
echo "Good morning, $name"
echo "You are in: $(basename "$PWD")"
```

```run
%%
chmod +x hello.sh
./hello.sh
```

@art lines
{"title":"What you just read","rows":[["#!/usr/bin/env bash","The shebang. It says who should read this file: bash"],["name=\"Asha\"","A variable. No spaces around the = sign!"],["$name","Put the value in here"],["$(basename \"$PWD\")","Run this command, and put its answer in here"]]}
With these four you can read half of all scripts in the world.
@end

::: class
A note on the kitchen door for your brother: "Switch on the light. Fill the kettle. Put it on." He does exactly that, in that order, without thinking. And if there's no kettle, he happily goes on and puts *nothing* on the stove. That's what a script is like. How to stop him comes in a minute.
:::

## Giving it something: arguments
```bash file=greet.sh
#!/usr/bin/env bash
echo "Script:   $0"
echo "First:    $1"
echo "Second:   ${2:-nobody}"
echo "How many: $#"
for person in "$@"; do
  echo "Hello $person"
done
```

```run
%%
bash greet.sh Riya "Ravi Kumar"
bash greet.sh Riya
```

`$1` and `$2` are the words after the name. `$#` is how many, and `"$@"` is all of them. `${2:-nobody}` means: if there's no second one, take `nobody`.

**Always put variables in quotes.** `"$file"` is one name. Without quotes, `Ravi Kumar.txt` falls into two.

## Did it work? Exit codes
Every command leaves a small number behind when it's done. **0 means fine.** Anything else means trouble:

```run
echo "PORT=3000" > .env
%%
grep PORT .env
echo $?
grep PASSWORD .env
echo $?
```

You rarely look at the number yourself. `if`, `&&` and `||` do it for you:

| You write | It means |
|---|---|
| `npm test && ./deploy.sh` | Deploy *only if* the tests pass |
| `ping -c1 shop.in \|\| echo "down"` | Say "down" *only if* the ping fails |
| `if grep -q PORT .env; then ...` | Ask the command directly |

```bash file=check.sh
#!/usr/bin/env bash
file="$1"
if [[ -z "$file" ]]; then
  echo "Usage: check.sh <file>" >&2
  exit 1
elif [[ -f "$file" ]]; then
  echo "$file exists, $(wc -l < "$file" | tr -d ' ') lines"
else
  echo "$file is missing" >&2
  exit 2
fi
```

```run
%%
bash check.sh greet.sh
bash check.sh nothing.txt
echo $?
bash check.sh
```

| Test | True if |
|---|---|
| `-f file`, `-d folder` | It exists |
| `-z "$x"`, `-n "$x"` | Empty, not empty |
| `"$a" == "$b"` | Same text |
| `$n -gt 10` | Number is greater (`-lt`, `-eq`, `-ge`, `-le`) |

## Again and again: loops
```run
touch a.log b.log c.log
%%
for f in *.log; do
  echo "Packing $f"
done
for i in {1..3}; do echo "Try $i"; done
```

## Where the output goes
| You write | It means |
|---|---|
| `cmd > out.txt` | Into a file, the old content is gone |
| `cmd >> out.txt` | Add at the end |
| `cmd 2> err.txt` | Only the error messages |
| `cmd > all.txt 2>&1` | Everything |
| `cmd > /dev/null 2>&1` | Into the black hole: I don't want to see it |
| `a \| b` | The output of a goes into b |

## The safety belt
Remember the brother without a kettle? By default a script goes on after an error. Look what that does:

```run
%%
bash -c 'cd /no-such-folder; echo "now I delete everything here"'
bash -c 'set -euo pipefail; cd /no-such-folder; echo "now I delete everything here"'
```

The first one would have deleted the *wrong* folder. The second one stopped. So this line goes at the top of every script:

@art lines
{"title":"set -euo pipefail","rows":[["-e","Stop at the first command that fails"],["-u","Stop if a variable doesn't exist, instead of taking an empty one"],["-o pipefail","A pipe fails if any part fails, not only the last"]]}
Three small switches that have saved many weekends.
@end

::: mistake
Writing `set -e` and then `if [ $? -eq 0 ]` below a command. If the command fails, the script is already over, and your "else" never runs. Put the command into the if itself: `if npm test; then ... else ... fi`.
:::

## A real one: backup with cleaning up
```bash file=backup.sh
#!/usr/bin/env bash
set -euo pipefail

from="${1:?Usage: backup.sh <folder>}"
to="backups"
keep=3

log() { echo "[backup] $*"; }
trap 'log "FAILED in line $LINENO"' ERR

mkdir -p "$to"
file="$to/$(basename "$from")-${STAMP:-$(date +%F-%H%M)}.tar.gz"
tar -czf "$file" "$from"
log "wrote $file"

# Newest first, skip the ones we keep, delete the rest
ls -1t "$to"/*.tar.gz | tail -n +$((keep + 1)) | while read -r old; do
  rm -- "$old"
  log "removed $old"
done
```

```run
mkdir -p site backups; echo hi > site/index.html; for d in 1 2 3; do touch -t 26010${d}0200 backups/site-2026-01-0$d-0200.tar.gz; done
%%
STAMP=2026-01-04-0200 bash backup.sh site
ls backups
bash backup.sh
```

New here: `trap ... ERR` runs when something fails, and `${1:?text}` stops with your text if nothing was given.

## Every night at two: cron
`crontab -e` opens a list. Five places say *when*, and then comes *what*:

```text
0 2 * * *   cd /home/asha && ./backup.sh site >> backup.log 2>&1
| | | | |
| | | | day of the week (0 is Sunday)
| | | month
| | day of the month
| hour
minute
```

| You write | It runs |
|---|---|
| `*/5 * * * *` | Every five minutes |
| `0 9 * * 1-5` | Monday to Friday at nine |
| `30 18 1 * *` | On the 1st of the month, half past six |

Cron has no idea of your folder or your settings. Always write full paths, and send the output into a file. Otherwise it fails silently for months. And servers usually run on UTC, so 2 o'clock there is half past seven in India.

### A "stupid" question: why not write it in Python?
For calling a few commands one after another, shell is shorter, and it's already on every server. When you need lists, calculations and nice errors, change over. About fifty lines is a good border.

## Check yourself
::: ask What does exit code 0 mean?
Everything went well. Any other number is an error, and programs like GitHub Actions stop there.
:::
::: ask Why is name = "Asha" wrong?
Because of the spaces. Bash takes `name` for a command and looks for a program with that name.
:::
::: ask Your script works by hand but not in cron. What's the usual reason?
Cron starts in another folder and knows fewer paths. Use full paths, and read the log you send the output to.
:::
::: ask Interview: what does set -euo pipefail do?
It stops the script at the first error, at unknown variables, and when any part of a pipe fails. Without it a script goes on after an error, and can do damage.
:::
::: try Write a script that says whether a website is up.
`if curl -fsS -o /dev/null "$1"; then echo "up"; else echo "down"; exit 1; fi`. The `-f` makes curl fail at errors such as 500.
:::

::: remember
A script is a list of commands. Quotes around variables, `set -euo pipefail` at the top, 0 means fine. Before you trust it, run the free tool `shellcheck` over it.
:::
