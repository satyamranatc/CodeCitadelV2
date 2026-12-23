# Cloud and AWS Essentials
part: Cloud with AWS
> Rent a computer for an hour, know who may touch it, and never get a shocking bill.
---
## Why rent?
You want to put your shop online. You could buy a server: 60,000 rupees, a room with cooling, electricity, and someone who changes the broken disk on Sunday. And at Diwali, when ten times as many people come, one isn't enough.

Or you *rent*. A computer in a huge hall, ready in a minute, paid by the second, given back when you don't need it. That's the **cloud**. The biggest landlord is Amazon, with **AWS**. Microsoft (Azure) and Google (GCP) offer much the same under other names.

::: class
For a wedding you don't buy 500 chairs. You rent them for two days, and if more guests come you call and order 100 more. The cloud is a chair rental for computers. And like there: what you forget to give back goes on costing money.
:::

## The city of AWS
AWS has over 200 services. You need about ten. Imagine a city:

| Service | In the city | What it does |
|---|---|---|
| **IAM** | The office that gives out ID cards | Who may do what |
| **EC2** | A flat for rent | A computer of your own |
| **VPC** | Your fenced piece of land | Your private network |
| **Security group** | The guard at the door | Which ports are open |
| **S3** | A storage hall | Files of any size |
| **RDS** | A librarian | A database that others look after |
| **ELB** | Reception | Spreads visitors over several servers |
| **Auto Scaling** | A manager who calls extra staff | More servers when it's full |
| **Route 53** | The phone book | Names become addresses (DNS) |
| **CloudWatch** | The cameras | Numbers, logs, alarms |

## Regions and availability zones
AWS has halls all over the world. A **region** is a place, for example Mumbai. Inside are several **availability zones** (AZ): separate buildings, each with its own electricity, some kilometres apart.

@art nest
{"layers":[["AWS","The whole world"],["Region ap-south-1","Mumbai. A second Indian one is ap-south-2, Hyderabad"],["Availability zone ap-south-1a","One or more buildings with their own power"],["Your server","Stands in exactly one zone"]]}
If one building burns, the others go on. That's why important apps live in two zones.
@end

**Which region?** The one near your users. From Indore, Mumbai answers in about 20 to 40 milliseconds, Virginia in over 200. Prices and services differ a little too.

::: mistake
"My server is gone!" Nearly always the wrong region is chosen at the top right of the AWS page. Each region shows only its own things. Look there before you panic.
:::

## Who may do what: IAM
When you open an account, you are the **root user**. Root can do everything, even close the account. So: switch on two-step login (MFA), and then use root nearly never.

| Word | What it is | Compare |
|---|---|---|
| **User** | A person, with a login | A staff member |
| **Group** | Several users with the same rights | "The cashiers" |
| **Policy** | A paper that says what's allowed | The list of duties |
| **Role** | Rights that you put on for a while | A visitor's badge |

A policy is a little JSON. This one allows reading files in one storage hall, and nothing else:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:GetObject"],
    "Resource": "arn:aws:s3:::asha-shop-photos/*"
  }]
}
```

Two rules decide everything: what isn't allowed is forbidden, and a `Deny` beats every `Allow`.

**Least privilege** means: give only what's needed. The program that reads photos doesn't need the right to delete servers.

**Roles instead of keys.** If your server has to read from S3, don't put an access key into the code. Give the *server* a role. AWS then hands it short-lived keys by itself, and there's nothing that can be stolen from GitHub.

## Before anything else: a budget
Do this on the first day, in ten minutes:

1. Switch on MFA for root.
2. Open **Billing, Budgets**, choose a small monthly budget such as 5 dollars, and have it mail you at 80 percent.
3. Make yourself an everyday user. AWS recommends *IAM Identity Center* for this.
4. Choose your region and stay there.

New accounts get credits to try things with, and some services have free limits. The rules have changed several times, so read the current page *AWS Free Tier* before you count on it. An old blog post may be wrong.

| What surprises beginners | Why |
|---|---|
| A stopped server still costs a bit | Its disk stays rented |
| Public IPv4 addresses | Each costs about half a cent an hour |
| NAT gateway | Costs by the hour, even if nobody uses it |
| Load balancer, forgotten | By the hour too |
| Data going *out* | Coming in is free, going out isn't |

A budget warns you, it doesn't stop anything. At the end of each practice, clean up.

## The command line
Everything you click also works as a command. Install the **AWS CLI**, sign in, and ask who you are:

```bash
aws configure sso               # or: aws login
aws sts get-caller-identity     # who am I?
aws configure set region ap-south-1
```

```bash
aws s3 ls                                   # my storage halls
aws ec2 describe-instances \
  --query 'Reservations[].Instances[].[InstanceId,State.Name]' \
  --output table                            # my servers
```

All commands have the same shape: `aws`, the service, the action, the details.

## Who looks after what?
AWS calls it the **shared responsibility model**. AWS looks after the building, the electricity and the hardware. You look after what you put inside: updates, passwords, open ports, your data. If someone gets in through your password `admin123`, that isn't Amazon's fault.

### A "stupid" question: where is the cloud, really?
In large grey halls, for example in Mumbai and Hyderabad. With cables, fans and guards. "Cloud" only means: somebody else's computer, and you pay by the hour.

## Check yourself
::: ask What's the difference between a region and an availability zone?
A region is a place such as Mumbai. An availability zone is one or more separate buildings in it, with their own power.
:::
::: ask Your app on EC2 must read files from S3. How do you give it the right?
With an IAM role for the server, with a policy that allows only reading that bucket. No keys in the code.
:::
::: ask One policy allows something, another denies it. What happens?
It's denied. An explicit Deny always wins.
:::
::: ask Interview: how do you secure a new AWS account?
MFA for root, then don't use root. People sign in through Identity Center with the fewest rights they need. Programs get roles instead of long-lived keys. A budget alarm, and CloudTrail to see who did what.
:::
::: try Write down three things of an online shop and say which AWS service fits: product photos, orders, the app itself.
Photos in S3, orders in RDS, the app on EC2 (or later in containers).
:::

::: remember
Cloud means renting. Protect root, set a budget, choose the region near your users, and give each person and program only what it needs.
:::
