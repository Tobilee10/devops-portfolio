# EpicBook Two-Tier Deployment Guide

This guide shows how to prepare a local Linux workstation, provision AWS infrastructure with Terraform, and deploy the **EpicBook** application using Ansible.

## Overview and Architecture

The deployment runs in four main stages:

1. Prepare the local Linux workstation and verify AWS and SSH access.
2. Provision the cloud network, compute, and database resources with Terraform.
3. Configure the server, reverse proxy, and application with Ansible.
4. Verify the running application, database connection, and security rules.

* **Compute & Web Tier:** An EC2 instance running Nginx as a reverse proxy in front of the EpicBook Node.js application managed by PM2.
* **Database Tier:** An Amazon RDS MySQL instance placed in private subnets so it is not directly exposed to the public internet.

> **Security Note:** Never commit AWS access keys, SSH private keys, unencrypted passwords, Terraform state files (`.tfstate`), `tfplan`, or secret `.tfvars` files to Git.

---

## Prerequisites

Before you start, make sure you have:

* A Linux workstation with internet access.
* An AWS account with permissions to create VPC, EC2, Security Group, and RDS resources (staying within AWS Free Tier limits when possible).
* AWS CLI, Terraform, Git, OpenSSH, and Python 3 (`python3`, `python3-pip`, `python3-venv`) installed.
* An SSH key pair ready for EC2 access.
* This repository cloned locally.

---

## 1. Prepare the Workstation

Run all Ansible and Terraform commands from your local Linux workstation. Ansible does not need to be installed on the target EC2 instance.

### Update Packages and Install Tools

On Ubuntu or Debian, install the required base packages:

```bash
sudo apt update
sudo apt install -y git python3 python3-pip python3-venv openssh-client
```

Verify the installed tools:

```bash
git --version
python3 --version
python3 -m pip --version
ssh -V
```

### Create a Python Virtual Environment

From the repository root, create and activate an isolated virtual environment for Ansible:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

Upgrade `pip` and install Ansible:

```bash
python -m pip install --upgrade pip
python -m pip install ansible
```

Check that Ansible is available:

```bash
ansible --version
ansible-playbook --version
```
![ansible-version](../screenshots/ansible-version.png)

* To exit the virtual environment later, run `deactivate`.
* Whenever you open a new terminal to work on this project, activate it again with `source .venv/bin/activate`.
* Keep `.venv/` out of Git (it should be ignored in `.gitignore`).

### Configure AWS CLI

Check that AWS CLI is installed and verify your active identity:

```bash
aws --version
aws sts get-caller-identity
```

If AWS CLI is not configured yet, run:

```bash
aws configure
```

Enter your credentials, preferred AWS Region, and output format when prompted. Confirm with `aws sts get-caller-identity` that you are targeting the right AWS account.

### Verify Your SSH Key Pair

Check for an existing `ed25519` key pair:

```bash
ls -l ~/.ssh/id_ed25519 ~/.ssh/id_ed25519.pub
```

If you do not have one yet, generate it:

```bash
ssh-keygen -t ed25519 -C "epicbook-deployment"
```

---

## 2. Provision Infrastructure with Terraform

### Configure Terraform Variables

1. Move into the Terraform directory from the repository root:

   ```bash
   cd terraform/
   ```

2. List the Terraform and example variable files to review the configuration:

   ```bash
   find . -type f \( -name "*.tf" -o -name "*.tfvars.example" \)
   ```

3. Copy the example variables file and edit it with your values:

   ```bash
   cp terraform.tfvars.example terraform.tfvars
   nano terraform.tfvars
   ```

   Set your target region, allowed SSH IP/CIDR, key pair name, and database settings. Do not hardcode secrets inside `.tf` files.

4. Confirm `terraform.tfvars` is ignored by Git:

   ```bash
   git check-ignore -v terraform.tfvars
   ```

### Validate, Plan, and Apply

Initialize Terraform, format the code, and validate the configuration:

```bash
terraform init
terraform fmt -recursive
terraform validate
```

Generate and review the execution plan before creating resources:

```bash
terraform plan -var-file="terraform.tfvars"
```

Once you confirm the AWS account, Region, resources, and potential costs, apply the plan:

```bash
terraform apply -var-file="terraform.tfvars"
```
![apply](../screenshots/apply.png)

After `terraform apply` finishes, view the output values (such as the EC2 public IP and RDS endpoint):

```bash
terraform output
```
![output](../screenshots/terraform-output.png)

### Optional: Test Manual SSH Access

Before running Ansible, you can confirm basic SSH connectivity to your EC2 instance:

```bash
ssh -i /path/to/private-key ubuntu@<EC2_PUBLIC_IP>
```
![ssh](../screenshots/ssh.png)
---

## 3. Configure Ansible and Application Variables

Return to the repository root and inspect the Ansible files:

```bash
cd /path/to/repo-root
find ansible -maxdepth 4 -type f -print
cat ansible/ansible.cfg
git status --short
```

![find](../screenshots/find.png)

### Encrypt Secrets with Ansible Vault

Create and encrypt the Vault file for sensitive values such as the database password:

```bash
EDITOR=nano ansible-vault create ansible/group_vars/web/vault.yml 
find ansible -maxdepth 4 -type f -print
```
> Save the password in this format
   
   vault_db_password: YOUR-VAULT-PASSWORD

Add your secret variable in the editor (for example, `vault_db_password: "your-strong-password"`), then save and exit (`:wq` in Vim).

Confirm the first line shows the Ansible Vault header without exposing its contents:

```bash
head -n 1 ansible/group_vars/web/vault.yml
```

### Configure Inventory and Group Variables

1. Copy the example group variables file:

   ```bash
   cp ansible/group_vars/web/web.yml.example ansible/group_vars/web/web.yml
   ```

2. Edit `ansible/inventory/inventory.ini` with your EC2 public IP, SSH user, and private key path:

   ```ini
[web]
web-server ansible_host=YOUR-PUBLIC-EC2-IP

[all:vars]
ansible_user=ubuntu
ansible_ssh_private_key_file=/home/rubi-cloud/.ssh/id_ed25519
   ```

3. Edit `ansible/group_vars/web/web.yml` and replace placeholders with your deployment values:

   * Set `server_name` and any application public IP placeholder to the EC2 public IP address from `terraform output`.
   * Set the database host value to the **RDS endpoint hostname** from `terraform output` (not the EC2 public IP).
   * Keep passwords and secrets in `vault.yml`, not in plaintext in `web.yml`.

### Check Inventory and Git Status

Activate `.venv` if needed and verify Ansible can read your inventory and reach the host:

```bash
source .venv/bin/activate
ansible-inventory -i ansible/inventory/inventory.ini --list --ask-vault-pass
```
![inventory-list](../screenshots/inventory-list.png)

```bash
ansible web -i ansible/inventory/inventory.ini -m ping --ask-vault-pass
git status --short
```
![ping-server](../screenshots/ansible-ping.png)
---

## 4. Deploy and Verify EpicBook

Run the master playbook to configure the server, Nginx, PM2, and the EpicBook application:

```bash
ansible-playbook -i ansible/inventory/inventory.ini ansible/site.yml --ask-vault-pass
```
![playbook-deployed](../screenshots/playboo-deployed.png)

### Verify Services and Application Health

Check Nginx, PM2, and the local HTTP response using Ansible ad-hoc commands:

```bash
ansible web -i ansible/inventory/inventory.ini -m command -a "systemctl is-active nginx" --become --ask-vault-pass
```
![systemctl-nginx-is-active](../screenshots/systemctl-nginx-is-active.png)
```bash
ansible web -i ansible/inventory/inventory.ini -m command -a "pm2 status" --become --ask-vault-pass
```
![pm2-status](../screenshots/[pm2-log.png)

```bash
ansible web -i ansible/inventory/inventory.ini -m command -a "curl -I http://localhost:8080" --become --ask-vault-pass
```
![curl-local-ansible](../screenshots/curl-local-ansible.png)
```bash
ansible web -i ansible/inventory/inventory.ini -m command -a "pm2 logs epicbook --lines 20 --nostream" --become --ask-vault-pass
```
![pm2-log](../screenshots/[pm2-log.png)

Or SSH into the EC2 instance and check directly:

```bash
ssh -i /path/to/private-key ubuntu@<EC2_PUBLIC_IP>
sudo systemctl status nginx
pm2 list
curl -I http://localhost:8080
```

Then open the application in your browser (via `http://<EC2_PUBLIC_IP>` or `http://<EC2_PUBLIC_IP>:8080`, depending on your Nginx and security group setup) and confirm the app loads and interacts with the database.

![order-placed-and-heckout](../screenshots/order-placed-and-checkout.png)

---

## 5. Troubleshooting

| Issue | What to Check |
| :--- | :--- |
| **SSH / Ansible connection fails** | Confirm the EC2 instance is running, `ansible_host`, `ansible_user`, and private key path are accurate, and the EC2 security group allows SSH (`22`) from your current IP. |
| **Ansible Vault fails to decrypt** | Confirm you are entering the right vault password and that `vault.yml` is encrypted with Ansible Vault. |
| **Terraform plan or apply fails** | Run `terraform validate`, check AWS credentials (`aws sts get-caller-identity`), verify the selected Region, and inspect the error message. |
| **App is unreachable or returns errors** | Check `systemctl status nginx`, `pm2 list`, `pm2 logs`, EC2 security group ports, and confirm the RDS endpoint, credentials, and private subnet / security group rules allow traffic from the EC2 instance. |

---

## 6. Clean Up AWS Resources

When you finish testing, destroy the Terraform-managed infrastructure so you do not incur ongoing AWS charges:

```bash
cd terraform/
terraform plan -destroy -var-file="terraform.tfvars"
terraform destroy -var-file="terraform.tfvars"
```
![terraform-destroy](../screenshots/terraform-destroy.png)

> **Warning:** `terraform destroy` deletes cloud resources and data defined in your Terraform configuration. Confirm your AWS account, Region, and any needed backups before running it.

---

## 7. Security and Portfolio Checklist

* [x] No AWS keys, SSH private keys, or plaintext passwords are in the repository or Git history.
* [x] Sensitive Ansible variables are encrypted with Ansible Vault.
* [x] `.gitignore` excludes `.venv/`, `*.tfstate*`, `tfplan`, `terraform.tfvars`, and `.vault_pass`.
* [x] RDS MySQL is private and only accepts connections from the application tier.
* [x] SSH access is restricted to trusted IP addresses.
* [x] Resources are destroyed when no longer needed.