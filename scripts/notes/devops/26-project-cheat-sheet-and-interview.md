# Project, Cheat Sheet and Interview Questions
part: Safe and sound
> One project that shows everything, all commands on one page, and the questions you'll be asked.
---
## The big project: your app, all the way
Take an app of your own, it can be tiny. Bring it along the whole road. Each stage is finished when the sentence behind it is true:

| Stage | Finished when |
|---|---|
| 1. Git and a README | A stranger gets it running in ten minutes |
| 2. Dockerfile | `docker run` is enough, the image is under 250 MB, not root |
| 3. Compose | `docker compose up` starts app and database |
| 4. CI | A red test stops the merge |
| 5. A server with Terraform | You can destroy it and build it again in five minutes |
| 6. HTTPS | The lock is there, and `http://` is sent on |
| 7. CD | Push, and it's live. A broken version goes back by itself |
| 8. Monitoring | You hear of a failure before your friend tells you |
| 9. Backup | You have *restored* it once |
| 10. Optional: Kubernetes | The same app with three pods on minikube |

Write into the README **why** you did it like that, what it costs in a month, and what you'd do next. Draw the picture from visitor to database. And keep the screenshot of a failure, together with what you learnt from it. In the interview this is worth more than ten certificates.

::: class
Nobody gets a driving licence by reading about gears. You have to stall the car at the traffic lights a few times. Your project is the empty car park where that's allowed.
:::

## Cheat sheet
### Linux
| I want to | Command |
|---|---|
| Is the disk full? The memory? | `df -h`, `free -h` |
| Is the service running? Its log | `systemctl status x`, `journalctl -u x -n 50` |
| Who's listening? | `sudo ss -tlnp` |
| Only the errors, live | `tail -f app.log \| grep ERROR` |
| Run a script, rights | `chmod +x x.sh`, `chmod 600 .env` |

### Docker
| I want to | Command |
|---|---|
| Build, run | `docker build -t shop:1.0 .`, `docker run -d -p 3000:3000 shop:1.0` |
| What's running, what does it say? | `docker ps -a`, `docker logs -f shop` |
| Look inside | `docker exec -it shop sh` |
| Several together | `docker compose up -d --build`, `docker compose down` |
| Clean up | `docker system prune` |

### Kubernetes
| I want to | Command |
|---|---|
| Send, look | `kubectl apply -f k8s/`, `kubectl get pods -o wide` |
| Why not? | `kubectl describe pod X`, `kubectl logs X --previous` |
| Tunnel | `kubectl port-forward svc/shop 8080:80` |
| New version, back | `kubectl rollout status deploy/shop`, `kubectl rollout undo deploy/shop` |
| Does the Service know anyone? | `kubectl get endpointslices` |
| Where am I? | `kubectl config current-context` |

### AWS, Nginx, Terraform, Helm
| I want to | Command |
|---|---|
| Who am I? | `aws sts get-caller-identity` |
| Connect to EKS | `aws eks update-kubeconfig --name shop` |
| Check and load Nginx | `sudo nginx -t && sudo systemctl reload nginx` |
| Build, take down | `terraform plan`, `terraform apply`, `terraform destroy` |
| Install in the cluster | `helm upgrade --install monitoring <chart>` |

### The famous errors
| You see | First look at |
|---|---|
| Connection timed out | Security group, firewall |
| Connection refused | Is the service running, on this port? |
| 502 Bad Gateway | The app behind Nginx |
| `port is already allocated` | Who uses it? `docker ps` |
| `ImagePullBackOff` | Name, tag, login |
| `CrashLoopBackOff` | `logs --previous` |
| `Pending` | No room, or a disk is missing |
| `no space left on device` | `df -h`, then `docker system prune` |

### A "stupid" question: do I have to be able to do all of it before I apply?
No. Nobody can do all of it, not even the people interviewing you. One project that you can explain from the first line to the last beats twenty logos on your CV.

## Interview questions
::: ask A user types your address. What happens until the page is there?
DNS finds the load balancer's address. TCP and TLS connect. The load balancer picks a healthy server, Nginx hands it to the app, the app asks the database, and the answer goes back. At every point I can say what I'd check if it fails.
:::
::: ask The site is slow. How do you go about it?
Since when, for whom, and what has changed? Then the four golden signals: errors, latency, traffic, saturation. A trace shows where the time goes. If it came with a release, I roll back first and investigate afterwards.
:::
::: ask What's the difference between Docker and Kubernetes?
Docker builds and runs containers on one computer. Kubernetes runs containers on many, replaces dead ones, spreads the load and updates without a break. It uses the images that Docker builds.
:::
::: ask How do you deploy without downtime?
Several copies behind a load balancer, readiness checks, rolling update or blue-green, a clean shutdown at SIGTERM, and database changes that fit both the old and the new version.
:::
::: ask How do you handle secrets?
Never in Git or in the image. In a secret store, given only to what needs them, short-lived if possible, with a log of who read them. If one leaks, it's changed at once.
:::
::: ask What is immutable infrastructure?
Servers and containers aren't repaired, but replaced by new ones from an image. So there are no differences that crept in, and going back is simply the old image.
:::
::: ask Vertical or horizontal scaling?
Vertical is a bigger machine, simple, but with an end and usually a restart. Horizontal is more machines, with no real end and safer, but the app must keep no state.
:::
::: ask Explain the CAP theorem in one minute.
If the network between two parts of a distributed database breaks, you must choose: answer with data that may be old (available), or refuse to answer until it's right (consistent). For likes the first, for bank balances the second.
:::
::: ask What's the worst failure you've had, and what did you learn?
Tell a true one, also a small one: what happened, how you noticed, what you did, and what's different since then. They want to see that you're honest and that you learn.
:::
::: ask Why do you want to do DevOps?
Say it in your own words. Perhaps: because I like it when things run by themselves, and when others can work in peace because of it.
:::

## In which order should you learn?
@art stairs
{"items":[["Linux, Git","a month"],["Docker, Nginx","a month"],["CI/CD, AWS","two months"],["Terraform, K8s","two months"],["Monitoring, SRE","then always"]],"up":"each step carries the next","over":"one project, all the way up"}
With an hour a day. Better one project along all the steps than five courses on one step.
@end

Do you want a certificate? *AWS Cloud Practitioner* or *Solutions Architect Associate* for the cloud, *CKA* for Kubernetes. They open doors to the interview. In the interview itself, your project talks.

::: try Today, half an hour: write a Dockerfile for a project you already have, and start it.
Stage 2 of the table. Chapter 9 has everything you need. Tomorrow stage 3.
:::

::: remember
One app, the whole road, and a README that says why. Tools come and go. Small steps, automation, and looking closely stay.
:::
