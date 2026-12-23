# Jenkins, GitLab, CodePipeline and ArgoCD
part: Ship it automatically
> The other names in the job ads. The idea is always the same, only the spelling changes.
---
## One idea, many names
You know GitHub Actions now. Then you read in a job ad: *Jenkins, GitLab CI, ArgoCD*. Don't worry. Who can drive one car finds the light switch in another one too.

| | GitHub Actions | GitLab CI | Jenkins | CodePipeline |
|---|---|---|---|---|
| **The file** | `.github/workflows/*.yml` | `.gitlab-ci.yml` | `Jenkinsfile` | Console, or as code |
| **A group of work** | job | job in a stage | stage | stage |
| **The worker** | runner | runner | agent | CodeBuild |
| **Who runs it?** | GitHub | GitLab, or you | You | AWS |
| **You meet it at** | New projects, open source | Companies with their own GitLab | Big, older companies | All-in on AWS |

## Jenkins: the old workhorse
Jenkins has been around since 2011, is free, can do everything, and has over a thousand plugins. In return you look after it yourself: updates, backups, and plugins that don't like each other.

```groovy
pipeline {
  agent { docker { image 'node:24-alpine' } }
  stages {
    stage('Test') {
      steps {
        sh 'npm ci'
        sh 'npm test'
      }
    }
    stage('Deploy') {
      when { branch 'main' }
      steps {
        withCredentials([string(credentialsId: 'api-token', variable: 'TOKEN')]) {
          sh './deploy.sh'
        }
      }
    }
  }
  post {
    failure { echo 'Tell the team' }
  }
}
```

Compare: `stage` is the job, `sh` is `run`, `when` is `if`, `withCredentials` is `secrets`. Write single quotes around `sh` commands with secrets, so that the shell reads them and not Groovy.

## GitLab CI: everything in one house
```yaml
stages: [test, deploy]

test:
  stage: test
  image: node:24-alpine
  script:
    - npm ci
    - npm test

deploy:
  stage: deploy
  script: ./deploy.sh
  environment: production
  rules:
    - if: $CI_COMMIT_BRANCH == "main"
```

Jobs in the same stage run side by side, stages one after the other. GitLab also brings its own registry, tickets and security checks.

## AWS CodePipeline
A chain of AWS services: the **source** (GitHub, through a connection), **CodeBuild** builds and tests after the file `buildspec.yml`, **CodeDeploy** brings it to EC2, ECS or Lambda. Good when a company wants to keep everything, with rights and logs, inside AWS.

```yaml
version: 0.2
phases:
  install:
    commands: [npm ci]
  build:
    commands: [npm test, npm run build]
artifacts:
  files: ["**/*"]
  base-directory: dist
```

## GitOps: the cluster fetches it itself
So far the pipeline *pushed* to the server. For that it needs a key to your live system. **GitOps** turns it round: inside the cluster sits a small program that looks into a Git repository all the time. Whatever is written there, it makes true.

@art compare
{"left":{"title":"Push","sub":"The usual way","points":["The pipeline signs in to the cluster","It holds a powerful key","Changes by hand go unnoticed"]},"right":{"title":"Pull, GitOps","sub":"ArgoCD or Flux","points":["The cluster reads from Git","No key leaves the house","Changes by hand are seen and undone"]}}
The same wish and reality loop as in Kubernetes, only that the wish now stands in Git.
@end

::: class
Two ways to run a class. Either the teacher goes to each student and says what to do. Or it's on the blackboard, and everyone looks by themselves. If somebody erases something in their notebook, they look up and correct it. And if you want to know what's valid: look at the blackboard.
:::

```yaml file=argo.yml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: shop
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/asha/shop-deploy
    path: live
    targetRevision: main
  destination:
    server: https://kubernetes.default.svc
    namespace: shop
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
```

@art flow
{"items":[["You push code","Into the repository shop"],["CI builds the image","shop:7f2d3f0"],["CI changes one line","In the repository shop-deploy: the new tag"],["ArgoCD sees it","And brings the cluster up to date"]]}
Going back? git revert in shop-deploy. Who changed what, and when? git log.
@end

Two repositories are usual: one for the code, one for "what's running where".

::: mistake
Choosing the tool first. Teams argue for weeks about Jenkins or GitLab, and the tests take 40 minutes and fail every third time. A good pipeline with a boring tool beats a bad one with a modern tool. And moving isn't hard if the real work stands in scripts (`./deploy.sh`) and not in the YAML.
:::

## Which one should you learn?
For yourself: GitHub Actions. In the interview, name the four and show that you know the idea. If the company uses Jenkins, you need a week for the rest. For Kubernetes jobs, look at ArgoCD as well.

### A "stupid" question: which one should I learn now?
The one you know, properly. In all of them there's a file that says: when this happens, do these steps. If you know one, you'll read the others in an afternoon.

## Check yourself
::: ask What's a Jenkinsfile?
The pipeline as a file in the repository, so that it's reviewed and versioned with the code.
:::
::: ask Where does ArgoCD run, and what does it look at?
Inside the cluster. It compares a Git repository with what's really running.
:::
::: ask Somebody changes the number of replicas by hand, and selfHeal is on. What happens?
ArgoCD sees the difference and puts it back to what's in Git.
:::
::: ask Interview: what is GitOps, and what's the gain?
The wanted state is in Git, and an agent in the cluster brings reality in line with it. I get a history, reviews, easy rollbacks with revert, no cluster keys in the CI, and differences are noticed.
:::
::: ask Interview: Jenkins or GitHub Actions?
Jenkins if I need full control, special hardware or an isolated network, and can look after it. GitHub Actions if the code is on GitHub and I'd rather not run a server for it.
:::

::: remember
Stage, job, step, secret, runner: the words exist everywhere. GitOps turns it round: the cluster fetches from Git what should be.
:::
