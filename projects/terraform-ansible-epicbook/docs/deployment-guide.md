# EpicBook Deployment Guide

This guide explains how to prepare your local Linux workstation, provision AWS infrastructure with Terraform, and configure and deploy the EpicBook application using Ansible.

---

## 1. Architecture and Deployment Workflow

The deployment workflow follows these core steps:

1. Prepare the local Linux workstation.
2. Configure AWS CLI access.
3. Provision AWS infrastructure using Terraform.
4. Configure the EC2 instance using Ansible.
5. Verify the application and database connectivity.

**Deployment Architecture**: The EC2 compute instance runs Nginx and the Node.js application managed by PM2. Amazon RDS MySQL runs securely within private subnets.

> **Security Note**: Never commit AWS access keys, SSH private keys, unencrypted passwords, Terraform state files, or secret `.tfvars` files to Git.

---

## 2. Prerequisites

Before starting, ensure you have:

- A Linux workstation with internet access.
- An AWS account with appropriate permissions (optimized for AWS Free Tier limits).
- AWS CLI installed.
- Terraform installed.
- Python 3 and pip available.
- Git installed.
- An SSH private key for connecting to the EC2 instance.
- The EpicBook project repository cloned locally.

---

## 3. Prepare the Ansible Development Workstation

The Ansible development workstation is the local Linux machine used to manage the remote EC2 instance. Ansible commands are executed from this workstation; Ansible does not need to be installed on the target EC2 instance.

### 3.1 Update the Workstation

On an Ubuntu or Debian-based Linux workstation, run:

```bash
sudo apt update
sudo apt install -y git python3 python3-pip python3-venv openssh-client
```

**Verify the Installed tool**:

```bash
git --version
python3 --version
python3 -m pip --version
ssh -V
```

### 3.2 Create a Python Virtual Environment

From the project directory, create an isolated Python environment for Ansible:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

> **NB**: Your terminal should indicate that the virtual environment is active.

**Upgrade pip and install Ansible and linting tools**:

```bash
python -m pip install --upgrade pip
python -m pip install ansible 
```

**Verify the installation**:

```bash
ansible --version
ansible-playbook --version
```

**To leave the virtual environment later, run:**

```bash
deactivate
```

> **NB**: Whenever you return to the project and need Ansible, activate it again:

```bash
source .venv/bin/activate
```

> **NB**: Keep .venv/ out of version control. The virtual environment is local to your workstation.

### 3.3 Configure AWS CLI

Check whether AWS CLI is installed:

```bash
aws --version
```

> If it is missing, install it using the official AWS CLI installation instructions.

**Configure an AWS CLI profile if one is not already configured**:
```bash
aws configure
```
    Enter your AWS access key, secret access key, preferred AWS Region, and output format when prompted. Prefer temporary credentials or an AWS IAM role where available.

**Verify Identity:**

```bash
aws sts get-caller-identity
```

> Confirm that the returned account and identity are the ones you intend to use.
> Security Reminder: Do not paste credentials into this guide, your README, or a Git commit.

### 3.5 Verify SSH key pair

```bash
ls -l ~/.ssh/id_ed25519 ~/.ssh/id_ed25519.pub

If missing, create one:
```

```bash
ssh-keygen -t ed25519 -C "epicbook-capstone"
```

## 4. Provision AWS Infrastructure with Terraform

### 4.1 Review and Configure Terraform Variables

Before provisioning AWS resources, review the Terraform configuration and customize it for your environment.

#### Step 1: Navigate to the Terraform directory

From the repository root, run:

```bash
cd terraform/
```

#### Step 2: Review the Terraform files

Inspect the Terraform files and identify the resources, variable definitions, and default values.

    find . -type f \( -name "*.tf" -o -name "*.tfvars.example" \)

> Review the relevant ".tf" files and update any environment-specific configuration that needs to be changed. 

**NB** Avoid hardcoding credentials, passwords, or other sensitive information in Terraform configuration files.

#### Step 3: Create your own ".tfvars" file

Locate the provided ".tfvars.example" file and use it as a guide for creating your own variable file.

```bash
cp terraform.tfvars.example terraform.tfvars
```


#### Step 4: Edit your ".tfvars" file

Open the newly created file in your preferred text editor.

```bash
nano terraform.tfvars
```

> Update the variable values to match your environment. Depending on the variables defined by this project.


### Step 5: Confirm your private variable file is ignored by Git

From the Terraform directory, run:
```bash
git check-ignore -v terraform.tfvars
```
> Git should report the file path if it is correctly ignored. 

#### Step 6: Validate the Terraform configuration

After editing the configuration and variable file, initialize and validate Terraform:

```bash
terraform init
terraform fmt -recursive
terraform validate
```
> Review the proposed infrastructure changes:

```bash
terraform plan -var-file="terraform.tfvars"
```

> Carefully review the plan, AWS account, Region, resource changes, and estimated costs before applying anything.

**NB:**
    Do not run "terraform apply" until you have confirmed the configuration is correct and you are ready for any associated AWS charges.

### 4.2 Provision the Infrastructure

Once the configuration and plan have been reviewed, provision the infrastructure:
```bash
terraform apply -var-file="terraform.tfvars"
```

**NB:** Review Terraform's proposed actions and confirm the operation when prompted.

> After deployment, retrieve the outputs needed for Ansible:

```bash
terraform output
```
> Protect any sensitive output values and never publish credentials or other secrets.

### 4.3 SSH Mnually into the Server

```bash
ssh -i /path/to/private-key.pem USERNAME@EC2_PUBLIC_IP
```

**NB:** 
    Replace the path with the path to your private key and replace the EC2_PUBLIC_IP with the Public IP of your server


## 5. Configure Ansible and Application Variables

### 5.1 Verify Ansible Project Configuration

From the repository root, inspect the Ansible directory.

```bash
find ansible -maxdepth 4 -type f -print
```

**Inspect ansible configuration:**
```bash
cat ansible/ansible.cfg
```
**Check that the project is visible to Git**

```bash
git status --short
```

### 5.2 Configure Ansible Vault

#### Step 1. Create te Vault Password

```bash
ansible-vault create ansible/group_vars/web/vault.yml
```

> You'll be prompted to set a vault password — remember it, you'll need it every time you run the playbook.

**Inside the editor that opens, add:**

    vault_db_password: <your password>

**To save and exit:**
- Press Esc (this exits insert/typing mode, if you're in it)
- Type: :wq
- Press Enter

Check whether the vault file is encrypted without displaying its content

```bash
head -n 1 ansible/group_vars/web/vault.yml
```

#### step 2. Configure the group vars file

```bash
cp ansible/web/web.yml.example ansible/web/web.yml
```

> Replace all the placeholders with REPLACE_ME


### 5.3 Configure the Ansible Inventory

    Before running Ansible, configure "ansible/inventory/inventory.ini" with the private key pair created earlier and the public IP address of the EC2 instance provisioned by Terraform.

#### Step 1: Retrieve the EC2 public IP address

From the Terraform root directory, run:

```bash
terraform output
```
Locate the output containing the EC2 instance's public IP address. If the output is not displayed, inspect the Terraform output definitions to identify the correct output name.



#### Step 2: Edit the Ansible inventory

Navigate to the repository root and open the inventory file:

nano ansible/inventory/inventory.ini

Update the inventory with the EC2 public IP address and the path to the private SSH key corresponding to the key pair configured when the EC2 instance was created.

```bash

[web]
epicbook-server ansible_host=REPLACE_WITH_EC2_PUBLIC_IP 
ansible_user=ubuntu 
ansible_ssh_private_key_file=/path/to/private-key.pem
```
**NB:** Replace the following values:

- "REPLACE_WITH_EC2_PUBLIC_IP": the actual EC2 public IP address returned by Terraform.
- "/path/to/private-key.pem": the actual path to your existing private SSH key on the local workstation.
- "ubuntu": the SSH username for your selected AMI, if different.

> Important: The private key file must remain on your workstation and must never be committed to Git. Use the private key that matches the public key pair associated with the EC2 instance. Do not put the private key's contents or path to a public key in the inventory.

> Ensure that the instance's security group permits SSH access from your trusted public IP address.

### 5.4 Configure EpicBook Variables in "web.yml"

Next, configure the application variables used by the Ansible playbook.

Open the variables file:
```bash
nano ansible/group_vars/web/web.yml
```

#### Step 1: Update the server name

Find the server-name variable and replace its placeholder with the appropriate value for your deployment.

```bash
server_name: "replace-me"
```
    Change it to the EC2 public IP address

#### Step 2: Update the application server IP placeholder

Find the relevant "REPLACE_ME" placeholder used for the application server's public IP address and replace it with the public IP address returned by Terraform.

    Use the exact variable name and format already defined in your "web.yml" file. Do not add a second variable if the required one already exists.

#### Step 3: Update the database hostname

Find the database hostname placeholder and replace it with the RDS endpoint hostname returned by Terraform.

From the Terraform root directory, inspect the outputs:

    terraform output

Locate the output containing the RDS endpoint.


Use the RDS endpoint hostname, not the EC2 public IP address, for the database hostname. 

    The database hostname should point to the RDS instance created by Terraform. Ensure that the RDS security group permits database traffic only from the authorized application tier.

> Security reminder: Keep database passwords and other sensitive values in your encrypted Ansible Vault file, such as "ansible/group_vars/web/vault.yml", if that is how this project is configured. Do not put plaintext secrets in "web.yml" or commit them to Git.

### 5.5 Verify the Configuration

From the repository root, activate the Python virtual environment:
```bash
source .venv/bin/activate
```

> Check that Ansible can read the inventory:

ansible-inventory -i ansible/inventory/inventory.ini --list

**Test the SSH connection:**
```bash
ansible web -i ansible/inventory/inventory.ini -m ping
```
> If the connection succeeds, Ansible should return a successful ping response for the EC2 host.

**NB:** 
    Before deploying the application, review the modified files and make sure no credentials or private keys have been added:
```bash
git status --short
```

    Once the inventory, application variables, and vault configuration are correct, continue to the Ansible playbook deployment step.



## 6. Configure and Deploy EpicBook with Ansible

Return to the repository root and activate the Python environment:

```bash
source .venv/bin/activate
```

**Check the inventory:**
```bash
ansible-inventory -i ansible/inventory/inventory.ini --list --ask-vault-pass
```

**Test connectivity:**

```bash
ansible web -i ansible/inventory/inventory.ini -m ping --ask-vault-pass
```

**Run the deployment playbook:**
```bash
ansible-playbook -i ansible/inventory/inventory.ini ansible/site.yml --ask-vault-pass
```


****Review the output and resolve any failed tasks before continuing.****

1. Verify the Deployment
```bash
ansible web -i inventorry/inventory.ini -m command -a "systemctl is-active nginx" --become --ask-vault-pass

ansible web -i inventory.ini -m command -a "pm2 status" --become --ask-vault-pass

ansible web -i inventory.ini -m command -a "curl -I http://localhost:8080" --become --ask-vault-pass

ansible web -i inventory.ini -m command -a "pm2 logs epicbook --lines 20 --nostream" --become --ask-vault-pass
```
### OR

**Connect to the EC2 instance:**
```bash
ssh -i /path/to/private-key.pem USERNAME@EC2_PUBLIC_IP
```

**Check Nginx:**
```bash
sudo systemctl status nginx
```

**Check whether the application process is managed by PM2:**
```bash
pm2 list
```

**Check the application locally on the EC2 instance, adjusting the port to match your configuration:**
```bash
curl -I http://localhost:8080
```
**If the application is expected to be accessible over the internet, open its public endpoint in a browser:**

    Open your browser and access the app: EC2_PUBLIC_IP:8080  

**NB:**
    Confirm that the security groups allow only the required inbound traffic. The RDS database should remain private and should accept database connections only from the authorized application tier.

## 7. Troubleshooting

**Ansible cannot connect over SSH**

- Confirm the EC2 instance is running.
- Verify the inventory hostname or IP address.
- Check the SSH username and private-key path.
- Confirm that the security group permits SSH from your trusted IP address.
- Verify the host-key fingerprint if the SSH host key has changed legitimately.

**Ansible cannot decrypt vault variables**

- Confirm that the correct vault password is being used.
- Verify that the vault file is encrypted and referenced correctly.
- Do not replace encrypted secrets with plaintext values in the public repository.

**Terraform validation or deployment fails**

- Run "terraform validate".
- Review the full error output.
- Verify the selected AWS Region and permissions.
- Review "terraform plan" before attempting another apply.

**The application is unavailable**

- Check the Nginx service.
- Check the PM2 process list and application logs.
- Verify the EC2 security group and application port.
- Check the database endpoint, credentials, and connectivity from the application tier.

## 8. Clean Up AWS Resources

When you no longer need the environment, review the resources managed by Terraform and the consequences of destroying them.

**From the Terraform root directory, run:**

    terraform plan -destroy

If you have confirmed that the resources can safely be removed, run:

    terraform destroy

> Warning: Destroying resources may permanently remove infrastructure and data. Back up anything you need and confirm the selected AWS account and Region before proceeding.

## 9. Security and Cost Checklist

Before sharing or deploying the project, confirm that:

- [x] No AWS credentials or private SSH keys are committed.
- [x] Sensitive Ansible variables are encrypted.
- [x] Terraform state, plan files, and secret variable files are excluded from Git.
- [x] The database is not publicly accessible.
- [x] SSH access is restricted to trusted source IP addresses.
- [x] The Terraform plan has been reviewed for cost and security.
- [x] Resources are destroyed when the lab is no longer needed, where appropriate.
