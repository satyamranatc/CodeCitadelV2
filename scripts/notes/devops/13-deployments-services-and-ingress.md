# Deployments, Services and Ingress
part: Kubernetes
> Three copies that stay alive, one address that never changes, and a new version without a break.
---
You run a tiffin service. You tell the kitchen: "There must always be three cooks." One falls ill, and somebody else steps in, without your having to ring. You didn't say *who*. You said *how many*. That's a Deployment.

## Deployment: the standing order
```yaml file=deployment.yml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  replicas: 3
  selector:
    matchLabels:
      app: shop
  template:
    metadata:
      labels:
        app: shop
    spec:
      containers:
        - name: shop
          image: ashaverma/shop:1.0
          ports:
            - containerPort: 3000
```

Read it from the outside in. *I want three* (`replicas`). *They look like this* (`template`: a whole pod is in there). *And you recognise them by this* (`selector`, the same label as in the template).

@art graph
{"nodes": ["Deployment shop", "ReplicaSet", "Pod 1", "Pod 2", "Pod 3"], "links": [[0, 1, "makes"], [1, 2], [1, 3], [1, 4]]}
The ReplicaSet in the middle does the counting. You never write one yourself.
@end

Delete a pod and watch: `kubectl delete pod <name>`. Seconds later there's a new one. It's oddly satisfying.

## Labels are the glue
In Kubernetes nothing is tied together by names or by order. Everything finds each other through **labels**, small stickers such as `app: shop`.

::: class
A school trip. All children of your class wear a yellow cap. You don't need a list of names, you count yellow caps. If a child forgets the cap, you don't count it, even though it stands right next to you.
:::

That's how the Deployment finds its pods, and how the Service finds them too. A typing mistake in a label gives no error. Simply nobody is found.

## A new version without a break
```bash
kubectl set image deployment/shop shop=ashaverma/shop:1.1
kubectl rollout status deployment/shop
```

Better is to change the file and run `kubectl apply` again, because then Git knows about it. What happens is the same, a **rolling update**:

@art flow
{"items":[["Start one new pod","1.1, next to the three old ones"],["Wait until it's ready","It says yes to the readiness question"],["Stop one old pod","Now 2 old, 1 new"]],"back":"until all three are new"}
There are always enough pods for the visitors. Nobody notices.
@end

And if 1.1 is broken?

```bash
kubectl rollout history deployment/shop
kubectl rollout undo deployment/shop
```

Back in seconds, because the old ReplicaSet is still there with zero pods.

## Service: one number for all
Pods come and go, each with a new address. Who would want to call them? A **Service** has a fixed name and address, and passes every request on to a healthy pod with the right label:

```yaml file=service.yml
apiVersion: v1
kind: Service
metadata:
  name: shop
spec:
  selector:
    app: shop
  ports:
    - port: 80
      targetPort: 3000
```

`port` is the door of the Service, `targetPort` the door of the pod.

| Type | Who can reach it | Good for |
|---|---|---|
| **ClusterIP** (default) | Only inside the cluster | Database, API |
| **NodePort** | Through a port from 30000 to 32767 on each node | Trying things |
| **LoadBalancer** | The internet. The cloud builds a real load balancer | The front door |

Inside the cluster, **CoreDNS** is the phone book. From the same namespace, `http://shop` is enough. From another one: `http://shop.default.svc.cluster.local`.

::: mistake
The Service exists, but nobody answers. Ask it whom it knows: `kubectl get endpointslices -l kubernetes.io/service-name=shop`. If there are no addresses, the labels don't match or the pods aren't ready. That's the most common mistake with Services.
:::

## One front door for many apps: Ingress
A LoadBalancer for each service costs money for each. Better is *one* front door that looks at the address and sends people to the right place:

```yaml file=ingress.yml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop
spec:
  ingressClassName: traefik
  tls:
    - hosts: [shop.in]
      secretName: shop-tls
  rules:
    - host: shop.in
      http:
        paths:
          - path: /api
            pathType: Prefix
            backend:
              service: { name: api, port: { number: 80 } }
          - path: /
            pathType: Prefix
            backend:
              service: { name: web, port: { number: 80 } }
```

It's the same thought as in the Nginx chapter, only as a Kubernetes file.

An Ingress is only a *note on the wall*. Somebody has to read it: an **ingress controller**, which you install yourself, such as Traefik, or the AWS Load Balancer Controller on EKS.

**What's new?** The best-known controller, `ingress-nginx`, was retired in March 2026 and gets no more security updates. Many older guides still use it. For new things Kubernetes recommends the **Gateway API**: the same job with the objects `Gateway` (the door) and `HTTPRoute` (the signs). Ingress itself stays and works, but it won't learn anything new.

## Everything in one go
Is a file right? A dry run only checks the form, here offline:

```run
%%
kubectl create service clusterip shop --tcp=80:3000 --dry-run=client -o yaml
```

```bash
kubectl apply -f k8s/              # the whole folder
kubectl get deploy,rs,pods,svc     # everything at a glance
kubectl scale deployment/shop --replicas=5
kubectl diff -f k8s/               # what would change?
```

### A "stupid" question: why does the pod get a new address each time?
Because it isn't repaired, it's replaced. A new one, a new address. That's why nobody talks to pods directly. They talk to the Service, whose number stays the same.

## Check yourself
::: ask Why doesn't your app call a pod by its address?
Because the address is new with every pod. The Service has a fixed name and finds the healthy ones.
:::
::: ask port: 80, targetPort: 3000. What does it mean?
Others call the Service at port 80, and it passes on to port 3000 of the pod.
:::
::: ask You changed the image, and the rollout hangs. Are the visitors without a page?
No. The new pod isn't ready, so the old ones stay. Look at the new one with describe and logs, or go back with rollout undo.
:::
::: ask Interview: ClusterIP, NodePort or LoadBalancer?
ClusterIP for traffic inside, NodePort for tests, LoadBalancer for traffic from the internet. With several apps, one load balancer in front of an Ingress or a Gateway.
:::
::: try On minikube: three copies of nginx, a Service, then delete a pod while a loop calls the page.
In one window `kubectl port-forward svc/web 8080:80`, in a second one the loop. Careful: port-forward sticks to one pod. `minikube service web --url` shows it better.
:::

::: remember
The Deployment keeps the number, the Service keeps the address, Ingress or Gateway is the front door. Labels hold them together, and `rollout undo` is the way back.
:::
