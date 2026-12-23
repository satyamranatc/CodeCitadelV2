# Security: Secrets, Trivy and SonarQube
part: Safe and sound
> Build the checks into the road, so that nobody has to remember them.
---
## Not at the end
Once, security was the last station. The app was ready, then the security people came, found forty holes, and everybody was angry. **DevSecOps** puts small checks at *every* station, where repairing is still cheap:

@art flow
{"items":[["Write","The editor warns. No secrets in commits"],["Pull request","SonarQube or CodeQL reads the code"],["Build","npm audit and Trivy look at packages and image"],["Deploy","Short-lived roles, signed images"],["Run","Few rights, updates, logs"]]}
The further left you find it, the cheaper it is. That's why people say "shift left".
@end

::: class
Airport security doesn't stand *inside* the plane. There's one check at the entrance, one for the luggage, one at the gate. Each is quick, and none has to find everything.
:::

## Secrets: where do they live?
| Place | Is it good? |
|---|---|
| In the code | Never. Also not "only for a moment" |
| `.env` on your laptop | Fine, if it's in `.gitignore` |
| Secrets of the CI | Good for the pipeline |
| AWS Secrets Manager, Parameter Store | Good if you're on AWS |
| **HashiCorp Vault** | Strong for many teams and clouds |

**Vault** is a bank for secrets. You show who you are, you get exactly what's yours, and everything is written down. The best part is *dynamic* secrets. You don't get *the* password of the database. You get a fresh one, only for you, and in an hour it's worthless:

```bash
vault kv put secret/shop api_key=...          # put in
vault kv get -field=api_key secret/shop       # take out
vault read database/creds/shop-readonly       # a fresh login, with an end
```

On Kubernetes the **External Secrets Operator** fetches them from such a vault. If you want to keep secrets in Git, then only encrypted, with **SOPS** or Sealed Secrets.

### Find them before others do
A little search already catches the worst things. This is a toy, so that you see the idea:

```run
mkdir src; printf 'const region = "ap-south-1";\nconst key = "AKIAIOSFODNN7EXAMPLE";\n' > src/s3.js; printf 'export const port = 3000;\n' > src/config.js
%%
grep -rnE 'AKIA[0-9A-Z]{16}' src
```

(That's the example key from Amazon's own documentation.) For real, take **gitleaks** before every commit, and switch on GitHub's *push protection*. If a key did get out: make it worthless first, then tidy up. Git chapter 9 shows how.

## Foreign code: packages
You write 2,000 lines and install 800 packages from strangers. So:

- **Lock file** into Git, and `npm ci` in the pipeline.
- `npm audit --omit=dev` shows known holes.
- **Dependabot** or Renovate open small pull requests for updates.
- Look twice at names: `expres` isn't `express`. Such traps exist.
- Don't take a package in its first hours. Stolen versions are usually noticed within days. Dependabot and Renovate can wait by themselves (*cooldown*).

## The image: Trivy
**Trivy** is free and looks into images, folders, and also Terraform and Kubernetes files:

```bash
trivy image shop:1.0                                   # all known holes
trivy image --severity HIGH,CRITICAL --ignore-unfixed \
  --exit-code 1 shop:1.0                               # stop the pipeline
trivy config .                                         # open ports, root, public buckets
trivy fs --scanners secret .                           # forgotten keys
```

`--exit-code 1` makes the step red. `--ignore-unfixed` leaves out what nobody can repair yet, otherwise you stand still for ever.

A **CVE** is a hole with a number, such as `CVE-2021-44228`. How to repair most of them: take a newer base image and build again. And a small image has fewer from the start.

## The code: SonarQube
**SonarQube** reads your code like a strict but fair colleague: possible bugs, security problems, copied code, too little tested. The heart of it is the **quality gate**: a door that stays closed if the *new* code isn't good enough.

> "On *new* code" is a wise choice. Nobody cleans up ten years of old code in a week. But from today on it doesn't get worse.

For public repositories, GitHub's own **CodeQL** is free. What neither of them sees is faulty thinking: "everybody can open order 4712 by changing the number in the address". For that you need people and tests.

## The little list for every server
- [ ] Port 22 closed, or only for you
- [ ] The database in a private subnet
- [ ] Containers not as root
- [ ] HTTPS everywhere
- [ ] Updates by themselves (`unattended-upgrades`)
- [ ] Two-step login for GitHub, AWS and the domain
- [ ] A backup, and *tried out* to restore it
- [ ] Everyone has only the rights they need

::: mistake
A scanner that reports 900 things, and nobody looks any more. Begin with *critical, repairable, in the live image*. If that's zero, close the door for it, and only then take the next step.
:::

### A "stupid" question: who would attack my little page?
Nobody means you personally. Programs try *every* address on the internet, day and night. A bicycle without a lock doesn't get stolen because it's a special bicycle.

## Check yourself
::: ask What does "shift left" mean?
Check early, while writing and in the pull request, not only before going live. Then repairing is cheap.
:::
::: ask Trivy finds 30 holes in your image, and none is in your code. What do you do?
Take the newest or a smaller base image, build again, scan again. Most of them come from there.
:::
::: ask What's the gain of a secret that only lives one hour?
If it's stolen, it's worthless soon. And each one is given out for one person or program, so you see in the log who it was.
:::
::: ask Interview: how do you bring security into a pipeline?
Secret scanning before the commit, static analysis and a dependency check in the pull request, an image scan after the build that stops at critical repairable holes, short-lived cloud roles with OIDC, and least privilege at run time.
:::
::: ask Interview: what's the difference between SAST and DAST?
SAST reads the code without running it, like SonarQube or CodeQL. DAST attacks the running app from outside, like OWASP ZAP. They find different things.
:::

::: remember
Small checks at every station. Secrets in a vault and best with an end. Scan images, update the base. And begin with what's critical and repairable.
:::
