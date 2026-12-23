# When a Pod Won't Run
part: Kubernetes
> Four commands, six famous errors, and how you find the reason in two minutes.
---
## Always the same four steps
It's red, your heart beats faster, and you'd like to delete everything and start again. Don't. Kubernetes knows exactly what's wrong. You only have to ask in the right order:

@art flow
{"items":[["1. kubectl get pods","What's the STATUS? How many RESTARTS?"],["2. kubectl describe pod NAME","Read the Events at the bottom"],["3. kubectl logs NAME","What does the app say? After a crash with --previous"],["4. Check the Service","Does it know any pods?"]]}
describe is for "it doesn't even start". logs is for "it starts and falls over".
@end

::: class
At the doctor's. First a look: pale? (get) Then the record: what happened yesterday? (describe) Then: tell me where it hurts (logs). Nobody begins with an operation.
:::

## Where is it stuck?
@art flow
{"items":[["Pending","Looking for a kitchen with room"],["ContainerCreating","Fetching the image, putting in the cupboard"],["Running","The app has started"],["Ready 1/1","It says yes, visitors may come"]]}
The place where it stops tells you half the answer.
@end

| Status | What it means | Look here |
|---|---|---|
| `Pending` | No node fits | `describe`: "Insufficient cpu", or a claim without a disk |
| `ImagePullBackOff` | The image can't be fetched | Typing mistake in the name or tag, private without login, wrong chip |
| `CreateContainerConfigError` | A setting is missing | ConfigMap or Secret with that name doesn't exist |
| `CrashLoopBackOff` | It starts, falls over, starts again | `logs --previous` |
| `OOMKilled` | Too much memory | Limit, or a leak |
| `Running`, but `0/1` | Readiness says no | `describe`: "Readiness probe failed" |

**BackOff** only means: "I've tried, I'm waiting a little longer each time." 10 seconds, 20, 40, up to 5 minutes. It isn't the reason, only the waiting.

## ImagePullBackOff
```text
Events:
  Warning  Failed   Failed to pull image "ashaverma/shop:1.O":
           manifest unknown
```

Do you see it? `1.O` with the letter O instead of a zero. Take the name exactly as it stands, and try it at home: `docker pull ashaverma/shop:1.O`.

If it's from ECR, the node's role must be allowed to read there. If it's another private registry, you need an `imagePullSecret`.

## CrashLoopBackOff
The app itself ends, and Kubernetes keeps starting it. The reason is in the diary of the *last* life:

```bash
kubectl logs shop-7d9f8c-x2kqp --previous
```

| The log says | Usually |
|---|---|
| `DB_PASSWORD is required` | A setting is missing |
| `ECONNREFUSED ...:5432` | The database isn't there, or the name is wrong |
| `Cannot find module` | Something was forgotten while packing |
| Nothing at all | The program ended "successfully". A pod needs something that goes on running |

`describe` shows the exit code: 1 is an error in the app, 137 is usually killed (often memory), 127 is "command not found".

## It runs, but I can't reach it
Go from the inside to the outside. Where it stops, there's the mistake:

```bash
# 1. Does the app itself answer?
kubectl port-forward pod/shop-7d9f8c-x2kqp 8080:3000
# 2. Does the Service know any pods?
kubectl get endpointslices -l kubernetes.io/service-name=shop
# 3. Does it work inside the cluster?
kubectl run test --rm -it --image=curlimages/curl --restart=Never -- curl -v http://shop
# 4. And from outside?
kubectl get ingress,svc
```

If step 1 works and step 2 is empty, compare the labels: `kubectl get pods --show-labels` with the `selector` of the Service. And check `targetPort`.

In older guides step 2 is `kubectl get endpoints`. That still answers, but it's on its way out.

## No shell in the box?
Small images have none, which is good for safety and bad for looking. Put a tool box next to it:

```bash
kubectl debug -it shop-7d9f8c-x2kqp --image=busybox --target=shop
```

## What happened in the last hour?
```bash
kubectl get events --sort-by=.lastTimestamp
kubectl top pods                # needs the Metrics Server
kubectl rollout history deployment/shop
```

The most useful question of all is: **what has changed?** Most failures come within minutes of a change. If one was just made: `kubectl rollout undo` first, and think afterwards.

::: mistake
Repairing live with `kubectl edit`, and telling nobody. It works, until the next deploy brings back the old file, and the error is here again. In an emergency yes, but write the same change into Git straight after.
:::

### A "stupid" question: can't I just delete the pod, and it'll be fine?
Sometimes it helps, and that's the trap. The new one has the same illness, and you've thrown away the diary that said why. First `describe` and `logs`, then delete.

## Check yourself
::: ask Status Pending. Do you look at the logs?
No, there aren't any: nothing has started. `kubectl describe pod` shows why no node fits.
:::
::: ask kubectl logs shows only the new start, not the crash. What now?
`kubectl logs NAME --previous` shows the life before.
:::
::: ask The pod is Running, the Service has no endpoints. Two possible reasons?
The label doesn't match the selector, or the pod isn't ready.
:::
::: ask Interview: a pod is in CrashLoopBackOff. What do you do?
Describe for the exit code and the events, logs with --previous for the message. Then check settings, secrets, the connection to the database, the memory limit and the liveness probe. If it came with a new version, I roll back first.
:::
::: try Break things on purpose on minikube: a wrong tag, a missing Secret, a wrong label. Find each one only with describe and logs.
Do it with a friend: one breaks, the other searches. After an hour you know the six errors better than from any book.
:::

::: remember
get, describe, logs, endpoints. `Pending` is about space, `ImagePull` about the name, `CrashLoop` about your app, and an empty Service about labels. Ask first what has changed.
:::
