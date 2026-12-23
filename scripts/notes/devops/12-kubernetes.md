# Kubernetes: the Idea and the Parts
part: Kubernetes
> Who looks after two hundred containers at night? The words, the parts, and your first pod.
---
## When Compose isn't enough
One server, five containers: Compose is perfect. But now there are three servers and eighty containers. One crashes at three in the morning. A server dies. On Friday evening you need twice as many. A new version should go live without anyone noticing.

You could stay awake. Or you hire a manager who never sleeps: **Kubernetes**, short **K8s** (K, eight letters, s).

You don't tell it *what to do*. You tell it *how it should be*: "I want three of these, always." It looks, compares, and repairs. Again and again, for ever.

@art flow
{"items":[["What you want","3 copies of shop, version 1.4"],["What's there","It counts: only 2 are running"],["Make it fit","Start one more"]],"back":"and look again, all the time"}
This loop is the whole soul of Kubernetes. Everything else is only different things to look after.
@end

::: class
An air conditioner. You don't say "blow cold air for eleven minutes". You say "24 degrees". It measures, cools, measures, stops. If someone opens the door, it starts again by itself. You set the wish, it does the work.
:::

## The restaurant
| In the restaurant | In Kubernetes | What it is |
|---|---|---|
| The lunch box | **Container** | Your app |
| The tray | **Pod** | Carries one box, sometimes two that belong together |
| A kitchen | **Node** | A computer on which trays stand |
| The head office | **Control plane** | Decides, doesn't cook |
| The whole chain | **Cluster** | All of it together |
| "Always three trays of dal" | **Deployment** | Your standing order |
| The counter with one number | **Service** | The fixed address |

@art nest
{"layers":[["Cluster","Everything together"],["Node","A server, for example an EC2"],["Pod","The smallest thing Kubernetes knows"],["Container","Your app in its box"]]}
Kubernetes never touches containers directly. It moves pods.
@end

Pods are like paper plates: made, used, thrown away. A new one gets a new name and a new address. So never say "pod number 7 is my server".

## Head office and kitchens
| In the head office | Its job |
|---|---|
| **API server** | The reception. *Everything* goes through it |
| **etcd** | The notebook. The whole wish list stands here |
| **Scheduler** | Finds a free kitchen for each new tray |
| **Controller manager** | Goes round and compares wish and reality |

| In each kitchen | Its job |
|---|---|
| **kubelet** | The kitchen chief: "this tray belongs to me, I'll start it" |
| **Container runtime** | The stove. Usually containerd |
| **kube-proxy** | The signposts, so that requests arrive |

What happens when you order something?

@art wire
{"actors":[["You","laptop"],["API server","server"],["Scheduler","server"],["kubelet","server"]],"steps":[[0,1,"kubectl apply","Three copies, please. It's written down in etcd"],[2,1,"new pods without a place?","The scheduler keeps asking"],[2,1,"put them on node 2","It looks who has room"],[3,1,"anything for me?","The kubelet on node 2 sees its new pod"],[3,3,"pull and start","And reports back that it's running"]]}
Nobody gives orders to anyone else. Everybody only looks at the same list, and does their part.
@end

## A cluster on your laptop
You don't need the cloud to learn. Take one of these:

| Tool | Good to know |
|---|---|
| **minikube** | Made for learning. `minikube start` |
| **kind** | A cluster made of Docker containers. Quick |
| **Docker Desktop** | One switch in the settings |

```bash
minikube start
kubectl get nodes
```

**kubectl** is your remote control, the same for a laptop and for a thousand servers in the cloud. Some say "cube control", some "cube cuttle". Both are fine.

## Your first pod
Every Kubernetes file has the same four parts. Learn them once, and you can read them all:

```yaml file=pod.yml
apiVersion: v1
kind: Pod
metadata:
  name: web
  labels:
    app: web
spec:
  containers:
    - name: nginx
      image: nginx:1.29-alpine
      ports:
        - containerPort: 80
```

@art lines
{"title":"Four questions, four answers","rows":[["apiVersion: v1","Which edition of the form is this?"],["kind: Pod","What should it be?"],["metadata","What's it called? Which labels does it have?"],["spec","How should it be?"]]}
Deployment, Service, Ingress: always these four, only the last one gets longer.
@end

```bash
kubectl apply -f pod.yml          # here's my wish
kubectl get pods                  # how's it going?
kubectl port-forward pod/web 8080:80   # a tunnel to my laptop
kubectl delete -f pod.yml
```

You don't have to type such files from memory. kubectl writes them for you. `--dry-run=client` means "only show me":

```run
%%
kubectl create deployment web --image=nginx:1.29-alpine --replicas=3 --dry-run=client -o yaml
```

Throw away the empty lines, and you have the beginning of the next chapter.

::: mistake
Making single pods and wondering why a dead one doesn't come back. A lone pod has nobody who looks after it. Nearly always you want a **Deployment**: it's the one that says "always three".
:::

## Do you need it?
Honestly: often not. For one app with a few hundred visitors, one server with Compose, or a service such as ECS, Cloud Run or Vercel, is cheaper and calmer. Kubernetes pays off with many services, many servers and a team that looks after it. But in job interviews it helps you either way.

### A "stupid" question: do I need Kubernetes for my college project?
No. Really not. One server with Compose is enough, and you'll sleep better. Learn it because it's exciting and because companies ask for it, not because your to-do app needs it.

## Check yourself
::: ask What's the difference between a pod and a container?
The container is your app. The pod is the wrapper around one or more containers that live together, share an address and can share a disk.
:::
::: ask Which part stores the wishes of the cluster?
etcd, in the control plane. Only the API server talks to it.
:::
::: ask A node dies. What happens to its pods?
After a few minutes Kubernetes notices, and the Deployment makes new ones on other nodes. Single pods without a Deployment are gone.
:::
::: ask Interview: what does "declarative" mean?
I describe the state I want, not the steps. Controllers compare it with reality all the time and repair the difference. That's also why a deleted pod comes back.
:::
::: ask Interview: what happens when you run kubectl apply?
kubectl sends the object to the API server, which checks it and stores it in etcd. Controllers create the pods, the scheduler picks a node for each, the kubelet there starts the containers and reports the status.
:::

::: remember
You say how it should be, Kubernetes keeps it so. Container in pod, pod on node, nodes in a cluster. And every file has four parts: apiVersion, kind, metadata, spec.
:::
