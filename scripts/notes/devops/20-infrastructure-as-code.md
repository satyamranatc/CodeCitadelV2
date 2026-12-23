# Terraform: Servers from a Text File
part: Infrastructure as code
> Write down what you want, press Enter, and AWS builds it. And tears it down again just as easily.
---
## Who remembers what was clicked?
You built a nice server on AWS: forty clicks through the console. Three months later your boss says: "Great. The same again, please, for our customers in Singapore." Which boxes did you tick? Which port was open, and why?

**Infrastructure as code** means: your servers, networks and databases stand in a text file. The file is in Git, people review it, and a tool builds from it. The best-known tool is **Terraform**.

::: class
You can explain to somebody how to cook your biryani while you cook it. Or you write the recipe down. With the recipe, your cousin in Pune makes the same one, next year too. Clicking is cooking by feeling. Terraform is the recipe.
:::

@art compare
{"left":{"title":"Imperative","sub":"The way there","points":["Make a server. Then open port 80","Run it twice: two servers","Shell script, AWS CLI"]},"right":{"title":"Declarative","sub":"The goal","points":["There should be one server with port 80 open","Run it twice: still one","Terraform, Kubernetes"]}}
You know the second one already from Kubernetes. Describe the goal, let the tool find the way.
@end

## Five words
| Word | What it is |
|---|---|
| **Provider** | The translator for one landlord: AWS, Google, GitHub, Cloudflare |
| **Resource** | One thing that should exist: a server, a bucket |
| **Data source** | Something that exists already, and you only look it up |
| **Plan** | The preview: what would change? |
| **State** | Terraform's notebook: what have I built so far? |

The language is called **HCL**, and it has nearly only one shape:

@art lines
{"title":"resource \"aws_s3_bucket\" \"photos\" { bucket = \"asha-shop-photos\" }","rows":[["resource","This should exist"],["\"aws_s3_bucket\"","The kind, given by the provider"],["\"photos\"","Your own nickname for it, only inside these files"],["bucket = ...","Its settings"],["aws_s3_bucket.photos.arn","And so other parts of the file refer to it"]]}
Kind, nickname, settings. That's nearly all of HCL.
@end

## A server that can really be reached
In many beginner guides there's a server, and at the end its page doesn't open, because half of the network is missing. Here's the whole thing. It's the land from chapter 8, word for word:

```hcl file=main.tf
terraform {
  required_version = ">= 1.11"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = "ap-south-1"
}

# The land, the gate and the sign "to the internet, this way"
resource "aws_vpc" "main" {
  cidr_block = "10.0.0.0/16"
  tags       = { Name = "shop" }
}

resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id
}

resource "aws_subnet" "public" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.1.0/24"
  map_public_ip_on_launch = true
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.main.id
  }
}

resource "aws_route_table_association" "public" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}

# The guard: web in, everything out
resource "aws_security_group" "web" {
  name   = "shop-web"
  vpc_id = aws_vpc.main.id
}

resource "aws_vpc_security_group_ingress_rule" "http" {
  security_group_id = aws_security_group.web.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "tcp"
  from_port         = 80
  to_port           = 80
}

resource "aws_vpc_security_group_egress_rule" "all" {
  security_group_id = aws_security_group.web.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
}

# Always the newest Ubuntu image, looked up and not copied from a blog
data "aws_ssm_parameter" "ubuntu" {
  name = "/aws/service/canonical/ubuntu/server/24.04/stable/current/amd64/hvm/ebs-gp3/ami-id"
}

resource "aws_instance" "web" {
  ami                    = data.aws_ssm_parameter.ubuntu.value
  instance_type          = "t3.micro"
  subnet_id              = aws_subnet.public.id
  vpc_security_group_ids = [aws_security_group.web.id]

  user_data = <<-EOT
    #!/bin/bash
    apt-get update
    apt-get install -y nginx
  EOT

  tags = { Name = "shop-web" }

  lifecycle {
    ignore_changes = [ami]
  }
}

output "address" {
  value = "http://${aws_instance.web.public_ip}"
}
```

You never say in which order. Terraform sees that the subnet mentions the VPC, so the VPC comes first. What doesn't depend on anything else is built side by side.

Why `ignore_changes`? Next month there's a newer Ubuntu image. Without this line, Terraform would tear down your running server and build a new one, only because of that.

::: mistake
Copying an id such as `ami-0c55b159cbfafe1f0` from a guide. An image id is valid in *one* region only, and old ones disappear. Look it up with a data source, as here.
:::

## Four commands
@art flow
{"items":[["terraform init","Fetches the provider. Once, and after changes to it"],["terraform plan","Shows what would happen. Changes nothing"],["terraform apply","Asks once more, then does it"],["terraform destroy","Takes everything down again"]]}
Plan is your best friend. Read it like a bill before you pay.
@end

```text
Terraform will perform the following actions:

  # aws_instance.web will be created
  + resource "aws_instance" "web" {
      + instance_type = "t3.micro"
      ...
Plan: 9 to add, 0 to change, 0 to destroy.
```

| Sign | Means |
|---|---|
| `+` | New |
| `~` | Changed, stays alive |
| `-` | Deleted |
| `-/+` | **Deleted and built again.** Careful: with a database that means empty |

Two small helpers: `terraform validate` finds mistakes before AWS does, and `terraform fmt` makes it neat. Formatting works without any account:

```hcl file=messy.tf
resource "aws_s3_bucket" "photos" {
bucket = "asha-shop-photos"
  tags={ Team="web" }
}
```

```run
%%
terraform fmt messy.tf
cat messy.tf
```

## Not twice the same: variables
```hcl
variable "size" {
  description = "How big is the server?"
  type        = string
  default     = "t3.micro"
}

resource "aws_instance" "web" {
  instance_type = var.size
}
```

Then `terraform apply -var="size=t3.small"`, or a file `live.tfvars` and `-var-file=live.tfvars`. Passwords don't belong into such files. Let AWS make and keep them (`manage_master_user_password` for RDS), and Terraform never sees them.

::: mistake
Building with Terraform and then repairing by hand in the console. At the next `apply`, Terraform puts everything back to what's in the file, and your repair is gone. This difference is called **drift**. `terraform plan` shows it. One rule for the team: what was built by code is changed by code.
:::

**OpenTofu** is a free twin of Terraform, split off in 2023 when Terraform changed its licence. Nearly all files work with both. Just write `tofu` instead of `terraform`.

### A "stupid" question: clicking was faster!
The first time, yes. The second time, the third, and when somebody asks who changed the firewall, no. The text file is the recipe, and you can see in Git who added the salt.

## Check yourself
::: ask What does terraform plan do?
It compares your files, its notebook and reality, and shows what it would change. It doesn't change anything itself.
:::
::: ask You run apply a second time without changes. What happens?
Nothing. "No changes. Your infrastructure matches the configuration." That's the gain of declarative.
:::
::: ask The plan shows -/+ for your database. What do you do?
Stop. It would be deleted and built again. Find out which setting forces that. For important things set `prevent_destroy = true`.
:::
::: ask Interview: what's the difference between a resource and a data source?
A resource is created and looked after by Terraform. A data source only reads something that exists already, such as the newest Ubuntu image.
:::
::: ask Interview: why infrastructure as code?
It's repeatable, reviewed and versioned. I can build the same environment again, see who changed what, and find drift. The file is also the documentation, and it's always right.
:::
::: try Build the server above, open the address, change the Name tag, look at the plan, and destroy it all.
For the tag you should see `~`, not `-/+`. And after `destroy`, check in the console that nothing is left.
:::

::: remember
Describe the goal, read the plan, then apply. `-/+` means gone and new. What was built by code is changed by code only.
:::
