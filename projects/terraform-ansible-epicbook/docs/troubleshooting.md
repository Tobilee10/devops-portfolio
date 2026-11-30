# EpicBook Troubleshooting Guide

This guide provides solutions to common issues encountered when provisioning and deploying the EpicBook application using Terraform, Ansible, AWS EC2, Nginx, Node.js, PM2, and Amazon RDS MySQL.

## Table of Contents

1. [Terraform Issues](#1-terraform-issues)
2. [AWS Authentication and Permissions](#2-aws-authentication-and-permissions)
3. [EC2 and SSH Connectivity](#3-ec2-and-ssh-connectivity)
4. [Ansible Issues](#4-ansible-issues)
5. [Application Configuration](#5-application-configuration)
6. [Nginx Issues](#6-nginx-issues)
7. [Database Connectivity](#7-database-connectivity)
8. [Security Group and Networking Issues](#8-security-group-and-networking-issues)
9. [Useful Diagnostic Commands](#9-useful-diagnostic-commands)
10. [Security and Recovery Guidelines](#10-security-and-recovery-guidelines)

---

## 1. Terraform Issues

### 1.1 Terraform initialization fails

**Symptoms**
- `terraform init` fails.
- Provider download errors appear.
- Terraform reports an issue with the backend or provider configuration.

**Troubleshooting**
```bash
terraform version
terraform init
```

> Check your internet connection, provider configuration, Terraform version requirements, and backend settings.

    Warning: Do not delete .terraform/ or modify the state backend blindly in an attempt to fix initialization.

### 1.2 Terraform validation fails

**Symptoms**

- terraform validate reports invalid configuration.
- Terraform identifies missing arguments, undeclared variables, or syntax errors.

**Troubleshooting**
Run the following from the Terraform root directory:

```bash

terraform fmt -recursive
terraform validate
```

> Review the error messages and inspect the affected .tf files. Check that:

- Resource arguments are valid.
- Referenced variables and outputs are declared.
- Module paths are correct.
- Required variables have values or valid defaults.
- Provider and module configurations are consistent.

### 1.3 Required Terraform variables are missing

**Symptoms**

- Terraform reports that a required input variable has not been set.

**Troubleshooting**

From the Terraform root directory, locate the example variable file:
```Bash

find . -maxdepth 2 -name "*.tfvars.example"

Copy the actual example file to a private .tfvars file:
```

```Bash

cp terraform.tfvars.example terraform.tfvars
```
> Edit terraform.tfvars and provide the values required by the project's variable definitions. Then validate the proposed changes:
```Bash

terraform plan -var-file="terraform.tfvars"
```
    Security Note: Do not commit personal .tfvars files containing private or sensitive configuration.

### 1.4 Terraform plan or apply fails

**Possible Causes**

- Incorrect AWS Region.
- Insufficient IAM permissions.
- Resource limits or naming conflicts.
- Invalid CIDR ranges.
- Resources that already exist or cannot be created in the selected Availability Zones.

**Troubleshooting**
```Bash

aws sts get-caller-identity
aws configure list
terraform plan -var-file="terraform.tfvars"
```

> Confirm the AWS account, Region, configuration, and permissions. Read the full error message before making    changes. Avoid repeatedly running terraform apply without understanding the failure.

### 1.5 Terraform state problems

**Symptoms**

- Terraform reports state inconsistencies.
- A resource exists in AWS but does not appear in Terraform's state.
- Terraform proposes unexpected resource replacement.

**Troubleshooting**
```Bash

terraform state list
terraform plan
```

> Review the proposed changes carefully. Back up the state securely before performing any state-management operation.

    Warning: Never delete or manually edit the state file as a first troubleshooting step. State operations such as import, state mv, or state rm should only be performed after understanding their effects.

## 2. AWS Authentication and Permissions
### 2.1 AWS credentials are not available

**Symptoms**

- Unable to locate credentials
- ExpiredToken
- InvalidClientTokenId

**Troubleshooting**
```Bash

aws sts get-caller-identity
aws configure list
```

> Confirm that the intended AWS profile is active and its credentials are valid. If you use a named profile, select it explicitly:
```Bash

export AWS_PROFILE=your-profile-name
```
> Use temporary credentials or role-based authentication where appropriate. Never paste AWS access keys into source files, screenshots, or public issue reports.

### 2.2 AWS reports an access-denied error

**Symptoms**

- Terraform cannot create a resource.
- AWS returns AccessDenied or UnauthorizedOperation.

**Troubleshooting**

Check which identity is active:
```Bash

aws sts get-caller-identity
```
> Review the relevant IAM policies, permission boundaries, service control policies, and resource policies. Grant only the permissions required for the task.

## 3. EC2 and SSH Connectivity

### 3.1 Ansible cannot connect to EC2

**Symptoms**

- UNREACHABLE
- Connection timed out
- Permission denied (publickey)

**Troubleshooting**

Retrieve the public IP from Terraform:
```Bash

terraform output
```

**Inspect the inventory:**

```Bash

cat ansible/inventory/inventory.ini
```

> Confirm that the inventory contains the correct EC2 public IP, SSH username, and private-key path. Test SSH directly from the workstation:

```Bash

ssh -i /path/to/private-key.pem USERNAME@EC2_PUBLIC_IP
```
Check that:

    The EC2 instance is running and has a public IP if direct public SSH is intended.

    The private key matches the key pair associated with the instance.

    The key file has restrictive permissions (chmod 600).

    The AMI's SSH username is correct (ubuntu).

    The security group permits SSH from your trusted public IP.

3.2 SSH host-key verification fails

Symptoms

    REMOTE HOST IDENTIFICATION HAS CHANGED!

This may occur if an instance was rebuilt and its SSH host key changed. It can also indicate a possible security issue.

Troubleshooting
Verify the instance identity and new host-key fingerprint through a trusted channel before updating your workstation's known_hosts entry. Do not disable SSH host-key checking globally to bypass the warning.
3.3 The EC2 instance has no public IP

Symptoms

    SSH connections to the expected public IP fail.

    Terraform output does not contain a public IP.

Troubleshooting
Inspect the Terraform outputs and EC2 network configuration. Confirm whether the instance is intended to have a public IP or to be accessed through a bastion host or AWS Systems Manager Session Manager.
4. Ansible Issues
4.1 Ansible command is not found

Symptoms

    ansible: command not found

Activate the project's Python virtual environment:
Bash

source .venv/bin/activate
ansible --version

4.2 Inventory cannot be parsed

Symptoms

    Ansible reports that no inventory was parsed.

    The target group or host cannot be found.

Troubleshooting
Bash

ansible-inventory -i ansible/inventory/inventory.ini --list

Check the inventory path, INI syntax, host group name, and variable formatting.
4.3 Ansible ping fails

Symptoms

    The host is UNREACHABLE.

    SSH authentication or connection errors appear.

Troubleshooting
Bash

ansible web -i ansible/inventory/inventory.ini -m ping -vv

Check the SSH username, key path, EC2 public IP, security group, and network connectivity. (Note: The Ansible ping module verifies that Ansible can connect and execute a Python-based module on the target; it is not an ICMP network ping).
4.4 Ansible Vault cannot decrypt variables

Symptoms

    Decryption failed

    Attempting to decrypt but no vault secrets found

Troubleshooting
Run the playbook with the interactive vault prompt:
Bash

ansible-playbook -i ansible/inventory/inventory.ini ansible/site.yml --ask-vault-pass

Confirm that you are using the correct vault password and that the encrypted file is referenced properly. Do not place the vault password in the public repository.
4.5 Ansible reports undefined variables

Symptoms

    Ansible reports that a variable is undefined.

    A role fails because a required setting is missing.

Troubleshooting
Review variable files:

    ansible/group_vars/web/web.yml

    ansible/group_vars/web/vault.yml

Confirm that required values are defined under the names expected by the playbook and roles. Check for unreplaced placeholders (server name, EC2 public IP, RDS database hostname).

4.6 Ansible playbook fails on a task

Troubleshooting
Run the playbook with additional verbosity:
Bash

ansible-playbook -i ansible/inventory/inventory.ini ansible/site.yml -vv

Identify the first failed task, inspect its error message, and check the affected role, variables, and permissions. Avoid blindly rerunning a playbook if a failed task partially changed the server.
5. Application Configuration
5.1 Node.js application does not start

Symptoms

    The application is unavailable.

    PM2 shows the process as stopped or errored.

Troubleshooting
Connect to the EC2 instance and inspect PM2:
Bash

pm2 list
pm2 logs

Check that Node.js dependencies are installed, environment variables are set correctly, and the app listens on the correct port expected by Nginx.
5.2 PM2 process is missing after reboot

Symptoms

    The application works initially but stops after an instance restart.

Troubleshooting
Check process list and startup configuration:
Bash

pm2 list
pm2 startup

Follow the startup command generated for the deployment user, then save the process list:
Bash

pm2 save

5.3 Application returns HTTP 502 Bad Gateway

A 502 Bad Gateway response from Nginx means Nginx cannot communicate with its upstream Node.js application process.

Troubleshooting
Bash

sudo nginx -t
sudo systemctl status nginx
pm2 list

Verify the upstream address and port in the Nginx configuration and confirm that the Node.js application is active on that port.
6. Nginx Issues
6.1 Nginx fails to start

Troubleshooting
Bash

sudo nginx -t
sudo systemctl status nginx
sudo journalctl -u nginx --no-pager -n 50

Review syntax errors, missing configuration files, port conflicts, and file permissions. Correct the configuration before restarting Nginx.
6.2 The website returns 403 or 404

Troubleshooting

    Check configured document root or reverse-proxy routes.

    Verify file and directory permissions.

    Inspect the Nginx error log:
    Bash

    sudo tail -n 50 /var/log/nginx/error.log

7. Database Connectivity
7.1 EpicBook cannot connect to RDS MySQL

Symptoms

    Database connection timeout.

    Authentication errors.

Troubleshooting
Retrieve the database endpoint from Terraform:
Bash

terraform output

Check that:

    RDS instance status is available.

    The database hostname and port (3306) are correct.

    The application possesses valid database credentials.

    The RDS security group permits MySQL inbound traffic strictly from the authorized application security group.

    The database remains private within VPC boundaries.

7.2 Database authentication fails

Check database username, password, name, and application environment variables. If stored in Ansible Vault, verify decryption without printing secrets to logs.
7.3 Database connection times out

A timeout usually points to a networking, routing, security-group, or endpoint issue. Check the EC2-to-RDS network path, VPC routing tables, and security group rules.
8. Security Group and Networking Issues
8.1 The application is not accessible from the internet

Troubleshooting

    Verify the EC2 instance's public IP address.

    Check public subnet route tables pointing to the Internet Gateway (igw).

    Ensure security group inbound rules allow HTTP (80) and HTTPS (443).

    Verify Nginx is active and listening.

8.2 The application cannot reach RDS

Troubleshooting

    Verify EC2 and RDS are in the correct VPC with valid routing paths.

    Confirm the RDS security group allows inbound traffic from the EC2 application security group.

    Security Warning: Do not open MySQL (3306) to 0.0.0.0/0 as a troubleshooting shortcut.

9. Useful Diagnostic Commands
Purpose	Command
Verify AWS identity	aws sts get-caller-identity
Inspect Terraform outputs	terraform output
Review planned changes	terraform plan
Validate Terraform	terraform validate
Parse Ansible inventory	ansible-inventory -i ansible/inventory/inventory.ini --list
Test Ansible connectivity	ansible web -i ansible/inventory/inventory.ini -m ping
Check Nginx syntax	sudo nginx -t
Check Nginx status	sudo systemctl status nginx
Inspect PM2 processes	pm2 list
Inspect Nginx errors	sudo tail -n 50 /var/log/nginx/error.log
Inspect Nginx logs	sudo journalctl -u nginx --no-pager -n 50
10. Security and Recovery Guidelines

Before making changes during troubleshooting:

    Read the complete error message and identify the first failing operation.

    Confirm active AWS credentials and Region.

    Review relevant Terraform plans before applying infrastructure updates.

    Back up state and application data before recovery operations.

    Keep private keys, AWS credentials, database passwords, and vault passwords out of version control.

    Avoid disabling security controls or opening ports to all IP addresses (0.0.0.0/0) as a quick fix.

    Record the root cause and verified solution for future reference.

    Review potential AWS charges and terminate unused resources when finished.
