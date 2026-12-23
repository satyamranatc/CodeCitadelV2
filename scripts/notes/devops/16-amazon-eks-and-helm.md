# Amazon EKS, Autoscaling and Helm
part: Kubernetes
> Let AWS run the head office, let the cluster grow by itself, and install big things in one line.
---
You've been cooking for friends at home. Now you're opening a canteen for a thousand people. The recipe is the same. But who holds the gas licence, who orders, who comes at night when the fridge fails? For Kubernetes, you can rent that part.

## Why pay for a head office?
On your laptop the control plane is a toy. In real life it must run in three buildings, be backed up, and get updates without stopping. That's a full job for several people.

**EKS** is Amazon's answer: *we run the head office, you bring the kitchens.* Google's is called GKE, Microsoft's is AKS.

@art compare
{"left":{"title":"AWS looks after","sub":"The control plane","points":["API server and etcd, in several zones","Backups and repairs","About 0.10 dollars an hour"]},"right":{"title":"You look after","sub":"Your apps","points":["Deployments, Services, settings","Who may do what","Nodes, unless AWS does that too"]}}
0.10 an hour sounds little. It's about 73 dollars a month, for the empty head office alone.
@end

| Who brings the kitchens? | |
|---|---|
| **Managed node groups** | EC2 servers in your account. AWS helps with updates |
| **EKS Auto Mode** | AWS chooses, starts and renews the servers by itself |
| **Fargate** | No servers to see. You pay per pod |

## Making a cluster
The quick way, with `eksctl`. Take some tea, it needs about a quarter of an hour:

```bash
eksctl create cluster --name shop --region ap-south-1 \
  --nodes 2 --node-type t3.medium
```

Then tell your kubectl where the new cluster is, and look around:

```bash
aws sts get-caller-identity                              # who am I?
aws eks list-clusters --region ap-south-1
aws eks update-kubeconfig --name shop --region ap-south-1
kubectl config current-context                           # which cluster am I talking to?
kubectl get nodes
```

::: mistake
Thinking you're on the test cluster, and deleting things live. `kubectl config current-context` before every dangerous command. Many people show the name of the cluster in their prompt, in red for live.
:::

## Your app from ECR to the internet
You know all the pieces already. Here they are in a row:

@art flow
{"items":[["Build and push","docker build, docker push into ECR (chapter 10)"],["Nodes may read ECR","With their role: AmazonEC2ContainerRegistryPullOnly"],["Deployment","image: 123456789012.dkr.ecr.ap-south-1.amazonaws.com/shop:7f2d3f0"],["Service, type LoadBalancer","AWS builds a real load balancer"],["kubectl get svc","The address is in the EXTERNAL-IP column. It takes a few minutes"]]}
If EXTERNAL-IP stays at pending for long, ask the Service with describe.
@end

If a pod needs S3 or another AWS service, give the *pod* a role, with **EKS Pod Identity** or IRSA. No keys in Secrets.

## Growing by itself
Two things can grow: the number of trays and the number of kitchens.

**The HPA** (Horizontal Pod Autoscaler) changes the number of pods:

```yaml file=hpa.yml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: shop
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: shop
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 60
```

It only works if two things are there. People forget them all the time: the **Metrics Server** must be installed, and your containers need a **CPU request**. 60 percent *of what*? Of the request. Without it, `kubectl get hpa` shows `<unknown>`.

How many will it take? The sum is simple, and here it is for real:

```run
%%
pods=3; cpu=90; goal=60
echo $(( (pods * cpu + goal - 1) / goal ))
```

Three pods at 90 percent, the goal is 60, so it takes five: 3 × 90 / 60 = 4.5, rounded up.

**And the kitchens?** If new pods find no room, they wait as `Pending`. **Karpenter** or the Cluster Autoscaler sees that and starts another server. With Auto Mode it's already built in.

## Helm: the app store
Installing Prometheus by hand takes dozens of YAML files. **Helm** packs them into a **chart**, like `apt` or `npm` for Kubernetes:

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm install monitoring prometheus-community/kube-prometheus-stack \
  -n monitoring --create-namespace
```

| I want to | Command |
|---|---|
| See what's installed | `helm list -A` |
| Which knobs are there? | `helm show values <chart>` |
| Change my knobs | `helm upgrade monitoring <chart> -f my-values.yml` |
| Only show the YAML | `helm template <chart>` |
| Back to before | `helm rollback monitoring 1` |
| Away with it | `helm uninstall monitoring -n monitoring` |

Your own app can be a chart too: the same templates for test and live, only with other values. For small differences there's also **Kustomize**, already inside kubectl: `kubectl apply -k`.

## Tidying up, in the right order
This one costs people real money. Kubernetes *made* the load balancer, so Kubernetes must take it away. If the cluster goes first, nobody is left who remembers it, and it goes on costing.

@art order
{"items":["Delete Services of type LoadBalancer, and Ingresses","Wait until the load balancer is gone in the AWS console","Delete the claims (PVC), if you don't need the data","eksctl delete cluster --name shop","Look: EC2, Volumes, Load Balancers, Elastic IPs, NAT gateways"]}
From the inside to the outside, like when you move out of a flat.
@end

## Eight small projects, in this order
1. One nginx pod, and look at it with port-forward.
2. Your React app as a Deployment with three copies.
3. A Service in front, then an Ingress or a Gateway.
4. The image from ECR instead of Docker Hub.
5. Scale by hand, then with an HPA, and make some load.
6. A new version, a broken version, and the way back.
7. Front end, API and database with ConfigMap, Secret and PVC.
8. All of it automatic after a push (next part).

Do 1 to 3 and 5 to 7 on your laptop for free. Only 4 and 8 need the cloud.

### A "stupid" question: what does EKS actually do for me?
It runs the head office: three copies, updates, backups. Your cooks, so the pods and mostly the machines too, you still look after yourself.

## Check yourself
::: ask What does EKS take off your hands?
The control plane: API server, etcd, updates and repairs, spread over several zones. Your apps stay your job.
:::
::: ask The HPA shows unknown. Two possible reasons?
The Metrics Server is missing, or the containers have no CPU request.
:::
::: ask You deleted the cluster, and the bill goes on. What's left?
Very often a load balancer, disks from claims, a NAT gateway or an Elastic IP.
:::
::: ask Interview: how does the HPA work out the number of pods?
Wished pods = present pods × present value / goal, rounded up, within min and max. Going down it waits a few minutes, so that it doesn't swing.
:::
::: ask Interview: what's Helm good for?
It packs the manifests of an app into a chart with values, so I can install, upgrade and roll back with one command, and use the same chart for test and live.
:::

::: remember
EKS runs the head office, HPA changes the pods, Karpenter the servers, Helm installs the big things. Delete load balancers before the cluster.
:::
