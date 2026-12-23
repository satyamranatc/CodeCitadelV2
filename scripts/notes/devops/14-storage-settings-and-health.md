# Storage, Settings and Health Checks
part: Kubernetes
> Data that survives, passwords outside the image, and three questions every pod should answer.
---
## Settings don't belong in the box
The same image should run on your laptop, on the test system and live. Only the settings differ. So they come from outside:

@art compare
{"left":{"title":"ConfigMap","sub":"The notice board","points":["Everyone may read it","Port, colours, addresses"]},"right":{"title":"Secret","sub":"The closed drawer","points":["Passwords, keys, certificates","Only for those who need it"]}}
They're built nearly the same. The difference is who gets to see them.
@end

```yaml file=settings.yml
apiVersion: v1
kind: ConfigMap
metadata:
  name: shop-config
data:
  LOG_LEVEL: info
  API_URL: http://api
---
apiVersion: v1
kind: Secret
metadata:
  name: shop-secret
stringData:
  DB_PASSWORD: change-me
```

In the Deployment, below the container:

```yaml
          envFrom:
            - configMapRef:
                name: shop-config
            - secretRef:
                name: shop-secret
```

::: mistake
"It's called Secret, so it's encrypted." Look for yourself what it does to your password:
:::

```run
%%
kubectl create secret generic shop-secret --from-literal=DB_PASSWORD=mango --dry-run=client -o yaml
echo bWFuZ28= | base64 -d
```

That's only another way of writing it, not a lock. So: never put Secret files into Git, limit with RBAC who may read them, switch on encryption for etcd, or fetch secrets from a vault (chapter 24).

And if you change a ConfigMap, running pods don't notice their new environment. `kubectl rollout restart deployment/shop` starts them again.

## Storage: a cupboard that stays
A pod that dies takes its files with it. For a database that's a catastrophe. So it gets a cupboard outside:

| Word | In the hostel | What it is |
|---|---|---|
| **PVC** (claim) | "I'd like a cupboard, 10 GB" | Your request |
| **PV** (volume) | Cupboard number 14 | The real disk |
| **StorageClass** | The caretaker who builds cupboards | Makes the disk when you ask |

You write only the first one:

```yaml file=claim.yml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: shop-data
spec:
  accessModes: [ReadWriteOnce]
  storageClassName: gp3
  resources:
    requests:
      storage: 10Gi
```

And in the pod you say where the cupboard should stand:

```yaml
          volumeMounts:
            - name: data
              mountPath: /var/lib/postgresql
      volumes:
        - name: data
          persistentVolumeClaim:
            claimName: shop-data
```

`ReadWriteOnce` means: one *node* at a time. An AWS disk (EBS) hangs in one zone and can't be in two. Files that many pods need at once go to EFS, or much better to S3.

For databases there's the **StatefulSet**. Its pods have fixed names (`db-0`, `db-1`), each has its own cupboard, and they start in order. Still, if you can, take a managed database such as RDS. Looking after a database in Kubernetes is a job of its own.

## Three questions: probes
A program can be *running* and still be useless: it hangs, or it's still loading. So the kubelet asks:

| Probe | The question | If the answer is no |
|---|---|---|
| **startup** | Have you woken up? | Wait. The other two begin after it |
| **readiness** | Can you take guests now? | Send no visitors, but leave it alive |
| **liveness** | Are you still alive? | Kill it and start again |

```yaml
          readinessProbe:
            httpGet:
              path: /ready
              port: 3000
            periodSeconds: 5
          livenessProbe:
            httpGet:
              path: /health
              port: 3000
            periodSeconds: 10
            failureThreshold: 3
```

::: class
A shop in the morning. *Startup*: have the shutters gone up yet? *Readiness*: the door is open, but is the cash desk ready? If not, turn the sign to "in a moment". *Liveness*: nobody has moved for ten minutes, someone should go in and look.
:::

::: mistake
Asking the database in the **liveness** probe. The database is slow for a minute, *all* pods say "not alive", and Kubernetes kills them all at once. From a small cough comes a total failure. Liveness asks only: do I still react? The database belongs, if at all, in readiness.
:::

## How much may it eat?
```yaml
          resources:
            requests:
              cpu: 100m
              memory: 128Mi
            limits:
              memory: 256Mi
```

| Word | Means |
|---|---|
| **requests** | The seat you reserve. The scheduler plans with it |
| **limits** | The roof. Too much memory: killed (`OOMKilled`). Too much CPU: slowed down |
| `100m` | A tenth of a processor core |
| `128Mi` | 128 mebibytes of memory |

Without requests the scheduler plans blind, and one greedy app starves the others. Many teams give every container a memory limit, but no CPU limit, because slowing it down often does more harm than good.

## Tidy rooms: namespaces
A **namespace** divides one cluster into rooms: `shop-test`, `shop-live`, `monitoring`. The same names can exist in each.

```bash
kubectl create namespace shop-test
kubectl get pods -n shop-test
kubectl config set-context --current --namespace=shop-test
```

### A "stupid" question: are Secrets really secret?
Only a little. Without further settings they're merely written in another alphabet, base64, and everybody can read it back. The protection comes from who's *allowed* to look, and from encryption that you switch on.

## Check yourself
::: ask Is a Kubernetes Secret encrypted?
Not by itself. It's base64, and anyone can read that back. Protection comes from access rights, encryption of etcd, or a vault.
:::
::: ask The pod runs but gets no visitors. Which probe says no?
Readiness. `kubectl get pods` shows `0/1` in the READY column.
:::
::: ask Your container was OOMKilled. What happened?
It wanted more memory than its limit. Either the app has a leak or the limit is too small.
:::
::: ask Interview: what's the difference between liveness and readiness?
A failed readiness takes the pod out of the Service, and it goes on running. A failed liveness restarts the container. So liveness must never depend on other systems.
:::
::: ask Interview: PV, PVC and StorageClass?
The PVC is the request, the PV is the real storage, and the StorageClass creates it automatically when the claim comes in.
:::

::: remember
Settings from outside, data in a claim, memory with a roof. Readiness means "no visitors now", liveness means "start again". And base64 is not a lock.
:::
