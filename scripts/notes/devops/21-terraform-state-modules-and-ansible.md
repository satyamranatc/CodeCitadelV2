# State, Modules, Ansible and CloudFormation
part: Infrastructure as code
> Terraform in a team, building blocks you use again, and the tool that furnishes the server.
---
## The notebook: state
After `apply` there's a new file in your folder: `terraform.tfstate`. It's Terraform's notebook: "my `aws_instance.web` is `i-0abc123` at AWS". Without it, Terraform wouldn't know what belongs to it, and would build everything a second time.

Three things follow:

- **Never edit it by hand.** There are commands for that.
- **Never put it into Git.** Passwords can stand in it, as plain text.
- **In a team it can't lie on one laptop.**

@art compare
{"left":{"title":"On your laptop","sub":"Good for trying","points":["Laptop gone, notebook gone","Two people, two different notebooks"]},"right":{"title":"In S3","sub":"Right for a team","points":["One notebook for all","Locked while somebody writes","Old versions stay"]}}
That's called remote state.
@end

```hcl file=backend.tf
terraform {
  backend "s3" {
    bucket       = "asha-terraform-state"
    key          = "shop/live.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true
  }
}
```

You make the bucket once beforehand, with versioning switched on. `use_lockfile` hangs a sign on the door: "I'm writing, please wait". Older guides use a DynamoDB table for it. That isn't needed any more.

::: class
The class register. If each teacher had their own, nobody would know who was really there. So there's one, it lies in the staff room, and only one person writes in it at a time.
:::

| I want to | Command |
|---|---|
| See what it looks after | `terraform state list` |
| Rename something without building it again | A `moved` block in the file |
| Take in something that was clicked together | An `import` block, then `plan` |
| Let go of something without deleting it | A `removed` block |
| A lock got stuck | `terraform force-unlock <id>`, only if really nobody is working |

## Building blocks: modules
Test and live need the same network, only in different sizes. Copy the 80 lines? Then you repair mistakes twice. A **module** is simply a folder with `.tf` files, and you can use it like a function:

```text
infra/
  modules/web/    main.tf  variables.tf  outputs.tf
  test/           main.tf  backend.tf
  live/           main.tf  backend.tf
```

```hcl file=live.tf
module "web" {
  source  = "../modules/web"
  size    = "t3.small"
  servers = 3
}

output "address" {
  value = module.web.address
}
```

`variables.tf` is what goes in, `outputs.tf` is what comes out. There are finished modules too, for example `terraform-aws-modules/vpc/aws`. Always fix their version.

**Test and live in separate folders with separate state.** Then a mistake in test can't break live, and you see at once where you are.

### Several of the same
```hcl file=buckets.tf
variable "buckets" {
  type    = set(string)
  default = ["photos", "invoices"]
}

resource "aws_s3_bucket" "shop" {
  for_each = var.buckets
  bucket   = "asha-shop-${each.key}"
}
```

Take `for_each` rather than `count`. With `count` the things are numbered, and if you take out the first one, all others move up, and Terraform wants to build them again.

## In a pipeline
Infrastructure goes the same way as code:

@art flow
{"items":[["Pull request","fmt, validate, plan. The plan stands in the comments"],["A person reads the plan","Is something being deleted?"],["Merge","Apply exactly this plan: terraform apply plan.out"]]}
Save the plan with -out, so that what's built is what was read.
@end

## Ansible: furnishing the house
Terraform builds the house. But who puts in the furniture: programs, users, settings? For servers that live long, that's the job of **Ansible**. It signs in by SSH, and needs nothing installed on the server except Python.

```yaml file=site.yml
- name: Set up web servers
  hosts: web
  become: true
  tasks:
    - name: Nginx is installed
      ansible.builtin.apt:
        name: nginx
        state: present
        update_cache: true

    - name: Our settings are there
      ansible.builtin.template:
        src: shop.conf.j2
        dest: /etc/nginx/conf.d/shop.conf
      notify: reload nginx

  handlers:
    - name: reload nginx
      ansible.builtin.service:
        name: nginx
        state: reloaded
```

Look at the names: not "install nginx", but "nginx *is installed*". Run it ten times, and it changes something only the first time. That's called **idempotent**. The handler reloads Nginx only if the settings have really changed.

```bash
ansible-playbook -i hosts.ini site.yml --check --diff   # only show
ansible-playbook -i hosts.ini site.yml
```

| Terraform | Ansible |
|---|---|
| Builds servers, networks, databases | Sets up what's on them |
| Has a notebook (state) | Looks at the server each time |
| Calls the cloud's API | Signs in by SSH |

With containers you need Ansible less, because the furniture is already in the image.

## CloudFormation: Amazon's own
```yaml file=bucket.yml
AWSTemplateFormatVersion: "2010-09-09"
Resources:
  Photos:
    Type: AWS::S3::Bucket
    DeletionPolicy: Retain
    Properties:
      VersioningConfiguration:
        Status: Enabled
```

| | Terraform | CloudFormation |
|---|---|---|
| For | Nearly every provider | Only AWS |
| State | You look after it | AWS does |
| After an error | Stops where it is, you go on | Goes back by itself |
| Language | HCL | YAML, JSON |

With the **AWS CDK** you write CloudFormation in TypeScript or Python. **Pulumi** is a similar idea for all clouds.

::: mistake
One huge state for everything. Each plan takes ten minutes, two people always wait for each other, and one mistake reaches the database. Divide it: network, database, app. What lives long stays apart from what changes daily.
:::

### A "stupid" question: why shouldn't I open the state file and correct it by hand?
Because Terraform believes it blindly. If you write in there that the server doesn't exist, it builds a second one, and you pay for both. There are commands for it, take those.

## Check yourself
::: ask Why doesn't the state file belong in Git?
It can contain passwords in plain text, and two people would get in each other's way. It belongs in shared, encrypted storage with a lock.
:::
::: ask What does idempotent mean?
Doing it ten times gives the same result as doing it once.
:::
::: ask Someone made a bucket by hand. How does it get into Terraform?
With an `import` block that names the resource and the id, and then plan until no difference is left.
:::
::: ask Interview: Terraform or Ansible?
Both. Terraform for the infrastructure itself, Ansible for setting up the machines. If everything runs in containers, Terraform is often enough.
:::
::: ask Interview: two people run terraform apply at the same time. What happens?
With remote state and a lock, the second one gets an error and waits. Without a lock both write, and the state can be damaged.
:::

::: remember
The state is the notebook: shared, locked, never in Git. Modules are functions for infrastructure. Terraform builds the house, Ansible brings the furniture.
:::
