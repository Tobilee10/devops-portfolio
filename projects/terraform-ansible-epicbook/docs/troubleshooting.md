# EpicBook Troubleshooting Guide

This guide provides practical solutions to common issues encountered when provisioning AWS infrastructure with Terraform and deploying the **EpicBook** application using Ansible, EC2, Nginx, Node.js, PM2, and Amazon RDS MySQL.

## Table of Contents

 1. [Terraform Issues](#1-terraform-issues)

 2. [AWS Authentication and Permissions](#2-aws-authentication-and-permissions)

 3. [EC2 and SSH Connectivity](#3-ec2-and-ssh-connectivity)

 4. [Ansible Issues](#4-ansible-issues)

 5. [Application Configuration (Node.js & PM2)](#5-application-configuration-nodejs--pm2)

 6. [Nginx Issues](#6-nginx-issues)

 7. [Database Connectivity (RDS MySQL)](#7-database-connectivity-rds-mysql)

 8. [Security Group and Networking Issues](#8-security-group-and-networking-issues)

 9. [Quick Diagnostic Command Reference](#9-quick-diagnostic-command-reference)

10. [Security and Recovery Guidelines](#10-security-and-recovery-guidelines)

## 1. Terraform Issues

### 1.1 Terraform Initialization Fails

**Symptoms**

* `terraform init` fails with provider download or backend configuration errors.

**Troubleshooting**

```
terraform version
terraform init

```

* Check your internet connection, provider version constraints, and backend configuration.

* **Warning:** Do not delete `.terraform/` or alter the state backend blindly before understanding the error.

### 1.2 Terraform Validation Fails

**Symptoms**

* `terraform validate` reports missing arguments, undeclared variables, or syntax errors.

**Troubleshooting**
Run formatting and validation from the `terraform/` directory:

```
terraform fmt -recursive
terraform validate

```

* Inspect the affected `.tf` files and verify that module paths, variable names, resource arguments, and outputs are declared consistently.

### 1.3 Required Terraform Variables Are Missing

**Symptoms**

* Terraform prompts for or fails due to an unset input variable.

**Troubleshooting**
From the `terraform/` directory, copy the example file and populate your values:

```
find . -maxdepth 2 -name "*.tfvars.example"
cp terraform.tfvars.example terraform.tfvars
terraform plan -var-file="terraform.tfvars"

```

* **Security Note:** Never commit `terraform.tfvars` or any file containing sensitive values to Git.

### 1.4 Terraform Plan or Apply Fails

**Possible Causes**

* Wrong AWS Region or insufficient IAM permissions.

* Resource limits, naming conflicts, or invalid CIDR ranges.

* Availability Zone constraints for the selected instance or database class.

**Troubleshooting**

```
aws sts get-caller-identity
aws configure list
terraform plan -var-file="terraform.tfvars"

```

* Confirm your active AWS account, Region, and IAM permissions, and read the full error message before re-running `terraform apply`.

### 1.5 Terraform State Inconsistencies

**Symptoms**

* A resource exists in AWS but is missing from Terraform state, or Terraform proposes unexpected resource replacement.

**Troubleshooting**

```
terraform state list
terraform plan -var-file="terraform.tfvars"

```

* Back up your state securely before running any state commands (`terraform import`, `state mv`, or `state rm`).

* **Warning:** Never delete or manually edit `terraform.tfstate` as a shortcut.

## 2. AWS Authentication and Permissions

### 2.1 AWS Credentials Are Missing or Expired

**Symptoms**

* Errors such as `Unable to locate credentials`, `ExpiredToken`, or `InvalidClientTokenId`.

**Troubleshooting**

```
aws sts get-caller-identity
aws configure list

```

* If you use a named AWS CLI profile, export it explicitly:

  ```
  export AWS_PROFILE=your-profile-name
  
  ```

* Prefer temporary credentials or IAM roles, and never paste AWS access keys into files, screenshots, or commits.

### 2.2 AWS Access Denied Errors

**Symptoms**

* Terraform fails with `AccessDenied` or `UnauthorizedOperation`.

**Troubleshooting**

```
aws sts get-caller-identity

```

* Confirm the active IAM user or role and check its attached IAM policies, permission boundaries, or Service Control Policies (SCPs). Grant only the minimum permissions needed.

## 3. EC2 and SSH Connectivity

### 3.1 Ansible or SSH Cannot Connect to EC2

**Symptoms**

* `UNREACHABLE`, `Connection timed out`, or `Permission denied (publickey)`.

**Troubleshooting**

1. Check the EC2 public IP and inventory settings:

   ```
   terraform output
   cat ansible/inventory/inventory.ini
   
   ```

2. Test SSH directly from your workstation:

   ```
   ssh -i /path/to/private-key ubuntu@<EC2_PUBLIC_IP>
   
   ```

3. Verify the following:

   * The EC2 instance is in the `running` state and has a public IP.

   * Your private key matches the key pair assigned to the EC2 instance and has `chmod 600` permissions.

   * The SSH username (`ubuntu`) matches your AMI.

   * The EC2 security group allows inbound SSH (`TCP 22`) from your current public IP address.

### 3.2 SSH Host-Key Verification Fails

**Symptoms**

* `REMOTE HOST IDENTIFICATION HAS CHANGED!` appears after rebuilding the EC2 instance.

**Troubleshooting**

* Confirm the instance was intentionally recreated and verify its fingerprint before updating your local `~/.ssh/known_hosts` file. Do not disable SSH host-key checking globally.

### 3.3 EC2 Instance Has No Public IP

**Symptoms**

* `terraform output` does not show a public IP, or direct SSH connections fail.

**Troubleshooting**

* Check the Terraform subnet and EC2 module configuration (`associate_public_ip_address`) to confirm whether the instance is placed in a public subnet or designed for access via a bastion host or AWS Systems Manager Session Manager.

## 4. Ansible Issues

### 4.1 `ansible: command not found`

**Troubleshooting**
Activate the project's Python virtual environment from the repository root:

```
source .venv/bin/activate
ansible --version

```

### 4.2 Inventory Cannot Be Parsed

**Symptoms**

* Ansible reports no inventory parsed or cannot find the `web` host group.

**Troubleshooting**

```
ansible-inventory -i ansible/inventory/inventory.ini --list

```

* Check the file path, INI syntax, group header (`[web]`), and host variable formatting.

### 4.3 Ansible Ping Fails

**Symptoms**

* `ansible web -m ping` returns `UNREACHABLE` or authentication errors.

**Troubleshooting**

```
ansible web -i ansible/inventory/inventory.ini -m ping -vv

```

* Verify the SSH user, private key path, EC2 public IP, Python availability on the target host, and security group rules. *(Note: Ansible's `ping` module tests SSH and Python execution, not ICMP ping.)*

### 4.4 Ansible Vault Decryption Fails

**Symptoms**

* `Decryption failed` or `Attempting to decrypt but no vault secrets found`.

**Troubleshooting**

```
ansible-playbook -i ansible/inventory/inventory.ini ansible/site.yml --ask-vault-pass

```

* Ensure you enter the correct vault password and that `ansible/group_vars/web/vault.yml` is encrypted with `ansible-vault`. Never store the vault password in Git.

### 4.5 Undefined Variables

**Symptoms**

* A role or template fails with an undefined variable error.

**Troubleshooting**

* Inspect `ansible/group_vars/web/web.yml` and `ansible/group_vars/web/vault.yml`.

* Confirm all variable names match what the roles expect and no `REPLACE_ME` placeholders remain (such as `server_name`, EC2 public IP, or RDS endpoint).

### 4.6 Playbook Fails Mid-Run

**Troubleshooting**

```
ansible-playbook -i ansible/inventory/inventory.ini ansible/site.yml --ask-vault-pass -vv

```

* Read the first failing task's output, fix the underlying variable, permission, or template issue, and re-run the idempotent playbook.

## 5. Application Configuration (Node.js & PM2)

### 5.1 Node.js Application Does Not Start

**Symptoms**

* The application is unreachable, or PM2 shows the process as `stopped` or `errored`.

**Troubleshooting**
Connect to the EC2 instance and inspect PM2:

```
pm2 list
pm2 logs epicbook --lines 50

```

* Confirm Node.js dependencies are installed, environment variables (`.env`) are properly populated, and the app listens on the port configured in Nginx.

### 5.2 PM2 Process Missing After Instance Reboot

**Symptoms**

* EpicBook works after deployment but stops running if the EC2 instance restarts.

**Troubleshooting**

```
pm2 list
pm2 startup
# Run the startup command output by PM2, then save the process list:
pm2 save

```

### 5.3 HTTP `502 Bad Gateway`

**Symptoms**

* Nginx responds with `502 Bad Gateway` when accessing the application.

**Troubleshooting**

```
sudo nginx -t
sudo systemctl status nginx
pm2 list

```

* `502 Bad Gateway` means Nginx cannot reach the upstream Node.js server. Verify the upstream port in the Nginx site config matches the port EpicBook is listening on and confirm the PM2 process is `online`.

## 6. Nginx Issues

### 6.1 Nginx Fails to Start or Reload

**Troubleshooting**

```
sudo nginx -t
sudo systemctl status nginx
sudo journalctl -u nginx --no-pager -n 50

```

* Fix any configuration syntax errors, missing file paths, or port conflicts reported by `nginx -t` before restarting the service.

### 6.2 Website Returns `403 Forbidden` or `404 Not Found`

**Troubleshooting**

* Check the Nginx `server_name`, `root`, and `proxy_pass` directives.

* Verify file and directory permissions on the web root if serving static files.

* Check the Nginx error log:

  ```
  sudo tail -n 50 /var/log/nginx/error.log
  
  ```

## 7. Database Connectivity (RDS MySQL)

### 7.1 EpicBook Cannot Connect to RDS MySQL

**Symptoms**

* Database connection timeouts or authentication errors in PM2 logs.

**Troubleshooting**

1. Verify the RDS endpoint from Terraform:

   ```
   terraform output
   
   ```

2. Check that:

   * The RDS instance status is `Available` in AWS.

   * The application uses the exact RDS endpoint hostname and port `3306`.

   * Database name, username, and password match what was provisioned in RDS.

   * The RDS security group allows inbound `TCP 3306` from the EC2 application security group.

### 7.2 Database Authentication Fails

**Troubleshooting**

* Verify the database username, password, and database name in your application configuration and `ansible/group_vars/web/vault.yml` without printing secrets to logs.

### 7.3 Database Connection Times Out

**Troubleshooting**

* A timeout indicates a network or firewall block rather than a wrong password. Confirm EC2 and RDS are in the same VPC, check subnet route tables, and verify the RDS security group references the EC2 security group on port `3306`.

## 8. Security Group and Networking Issues

### 8.1 Application Is Not Accessible from the Internet

**Troubleshooting**

* Confirm the EC2 instance has a public IP and resides in a public subnet with a route (`0.0.0.0/0`) to an Internet Gateway (`igw`).

* Confirm the EC2 security group permits inbound HTTP (`TCP 80`) and/or HTTPS (`TCP 443`).

* Confirm Nginx is active and listening on port `80`.

### 8.2 Application Cannot Reach RDS

**Troubleshooting**

* Verify the RDS security group permits inbound `TCP 3306` from the **EC2 security group ID**.

* **Security Warning:** Never open MySQL (`3306`) to `0.0.0.0/0` as a troubleshooting workaround.

## 9. Quick Diagnostic Command Reference

| Purpose | Command | 
| ----- | ----- | 
| **Verify AWS identity** | `aws sts get-caller-identity` | 
| **Inspect Terraform outputs** | `terraform output` | 
| **Validate Terraform config** | `terraform validate` | 
| **Preview Terraform changes** | `terraform plan -var-file="terraform.tfvars"` | 
| **Parse Ansible inventory** | `ansible-inventory -i ansible/inventory/inventory.ini --list` | 
| **Test Ansible SSH connection** | `ansible web -i ansible/inventory/inventory.ini -m ping` | 
| **Test Nginx configuration** | `sudo nginx -t` | 
| **Check Nginx service status** | `sudo systemctl status nginx` | 
| **Check PM2 app status** | `pm2 list` | 
| **View Nginx error logs** | `sudo tail -n 50 /var/log/nginx/error.log` | 
| **View Nginx systemd logs** | `sudo journalctl -u nginx --no-pager -n 50` | 

## 10. Security and Recovery Guidelines

* **Read errors carefully:** Identify the first failing step before making changes.

* **Verify context first:** Confirm the active AWS account, Region, and Terraform workspace before running `apply` or `destroy`.

* **Protect state and data:** Back up Terraform state and database snapshots before recovery actions.

* **Keep secrets out of Git:** Never commit private keys, AWS credentials, plaintext passwords, `.tfstate` files, or `.vault_pass`.

* **Maintain least privilege:** Never disable security controls or open ports to `0.0.0.0/0` as a quick fix.

* **Control cloud costs:** Run `terraform destroy` when testing is complete to avoid ongoing AWS charges.