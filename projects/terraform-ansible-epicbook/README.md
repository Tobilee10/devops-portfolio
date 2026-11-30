<div align="center">
  <img src="docs/images/epicbook-logo.svg" alt="EpicBook Logo" width="360"/>

  # EpicBook — Two-Tier Application Deployment

  **Infrastructure as Code · Configuration Management · Automated Deployment**

  *Automated infrastructure provisioning with Terraform and configuration/application deployment with Ansible on AWS.*

  [![AWS](https://img.shields.io/badge/AWS-Cloud-orange?logo=amazonaws&logoColor=white)](https://aws.amazon.com/)
  [![Terraform](https://img.shields.io/badge/Terraform-Infrastructure_as_Code-7B42BC?logo=terraform&logoColor=white)](https://developer.hashicorp.com/terraform)
  [![Ansible](https://img.shields.io/badge/Ansible-Automation-EE0000?logo=ansible&logoColor=white)](https://docs.ansible.com/)
  [![Linux](https://img.shields.io/badge/Linux-Server-FCC624?logo=linux&logoColor=black)](https://www.linux.org/)
  [![Nginx](https://img.shields.io/badge/Nginx-Web_Server-009639?logo=nginx&logoColor=white)](https://nginx.org/)
  [![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

  [GitHub](https://github.com/tobilee10) · [LinkedIn](https://www.linkedin.com/in/oluwatobiloba-adeje-2572b42a6)
</div>

---

## Overview

This project demonstrates the deployment of a two-tier **EpicBook** application on AWS using **Terraform** and **Ansible**.

Terraform provisions the cloud infrastructure, while Ansible automates Linux server configuration, reverse proxy setup, and application deployment. The Terraform code is organized into modular `networking`, `compute`, and `database` components, and the Ansible configuration uses roles to separate base server setup, Nginx configuration, and EpicBook deployment.

---

## Problem Statement
Deploying a two-tier web application on cloud infrastructure manually often leads to configuration drift, inconsistent environments, weak network isolation, and accidental exposure of sensitive credentials. When infrastructure setup and application configuration are handled separately without clear automation or repeatable steps, deployments become error-prone and difficult to reproduce or tear down safely.

This project addresses those challenges by provisioning a two-tier EpicBook architecture on AWS using modular Terraform (networking, compute, and database modules) and automating server setup, Nginx reverse proxying, PM2 process management, and application deployment with Ansible. It isolates the Amazon RDS MySQL database inside private subnets, restricts security group traffic to authorized paths, encrypts sensitive variables with Ansible Vault, and documents the full provisioning, verification, troubleshooting, and cleanup workflow for repeatable, portfolio-ready execution.

---

## Project Objectives

* Provision AWS cloud infrastructure using modular Terraform configurations (`networking`, `compute`, and `database`).
* Automate Linux server setup and service management using Ansible playbooks, roles, and handlers.
* Configure Nginx as a reverse proxy in front of the EpicBook Node.js application managed by PM2.
* Protect sensitive variables using **Ansible Vault** and strict `.gitignore` rules.
* Provide clear documentation for architecture, step-by-step deployment, and troubleshooting.

---

## Architecture

The application follows a standard **two-tier cloud design**:

1. **Web / Application Tier (Public Subnet):** An Ubuntu EC2 instance running Nginx as a reverse proxy and the EpicBook Node.js application managed by PM2.
2. **Database Tier (Private Subnets):** An Amazon RDS for MySQL instance isolated from direct public internet access, accepting connections only from the application security group on port `3306`.

### Architecture Diagram

![EpicBook Two-Tier AWS Architecture](docs/images/architecture.png)

---

## Technology Stack

| Technology | Purpose |
| :--- | :--- |
| **AWS** | Cloud infrastructure provider (VPC, EC2, RDS MySQL, Security Groups) |
| **Terraform** | Infrastructure as Code (IaC) provisioning and lifecycle management |
| **Ansible** | Configuration management, service setup, and application deployment |
| **Linux (Ubuntu)** | Server operating system and administration |
| **Nginx** | Web server and reverse proxy |
| **Node.js & PM2** | Application runtime and process management |
| **Ansible Vault** | Encrypted variable and secret protection |
| **Git & GitHub** | Version control and documentation hosting |

---

## Repository Structure

```text
terraform-ansible-epicbook/
├── ansible/
│   ├── ansible.cfg
│   ├── group_vars/
│   │   └── web/
│   │       ├── vault.yml
│   │       └── web.yml.example
│   ├── inventory/
│   │   └── inventory.ini
│   ├── roles/
│   │   ├── common/
│   │   ├── epicbook/
│   │   └── nginx/
│   └── site.yml
├── docs/
│   ├── images/
│   │   ├── epicbook-logo.svg
│   │   └── architecture.png
│   ├── architecture.md
│   ├── deployment-guide.md
│   └── troubleshooting.md
├── terraform/
│   ├── modules/
│   │   ├── compute/
│   │   ├── database/
│   │   └── networking/
│   ├── main.tf
│   ├── output.tf
│   ├── provider.tf
│   ├── terraform.tfvars.example
│   └── variable.tf
├── .gitignore
├── LICENSE
└── README.md
```

---

## Deployment Workflow

### Prerequisites

Before starting, ensure you have:

* An AWS account with appropriate IAM permissions.
* AWS CLI configured with valid credentials (`aws sts get-caller-identity`).
* Terraform, Ansible, Python 3 (`venv`), and OpenSSH installed locally.
* An SSH key pair ready for EC2 access.

### 1. Provision Infrastructure with Terraform

```bash
cd terraform/
cp terraform.tfvars.example terraform.tfvars
# Update terraform.tfvars with your AWS Region, allowed SSH IP, key pair, and DB settings

terraform init
terraform fmt -check -recursive
terraform validate
terraform plan -var-file="terraform.tfvars"
terraform apply -var-file="terraform.tfvars"
```

Note the `EC2` public IP and `RDS` endpoint from `terraform output`.

> **AWS Free Tier & Cost Notice:** This project is designed to use AWS Free Tier–eligible resources where available (such as `t2.micro`/`t3.micro` instances and standard RDS micro classes). However, cloud resources can still incur charges if limits are exceeded or left running. Always review `terraform plan`, monitor your AWS billing dashboard, and run `terraform destroy` when finished testing.

### 2. Configure Ansible Inventory and Variables

Return to the repository root, create your encrypted vault file, and configure your inventory and group variables:

```bash
cd ..
cp ansible/group_vars/web/web.yml.example ansible/group_vars/web/web.yml
ansible-vault create ansible/group_vars/web/vault.yml
```

* Update `ansible/inventory/inventory.ini` with your EC2 public IP, SSH user (`ubuntu`), and private key path.
* Update `ansible/group_vars/web/web.yml` with your `server_name`, EC2 public IP, and RDS endpoint hostname.

Verify inventory parsing and SSH connectivity:

```bash
ansible-inventory -i ansible/inventory/inventory.ini --list --ask-vault-pass
ansible -i ansible/inventory/inventory.ini web -m ping --ask-vault-pass
```

### 3. Validate and Run the Ansible Playbook

Check playbook syntax and deploy the application:

```bash
ansible-playbook -i ansible/inventory/inventory.ini ansible/site.yml --syntax-check
ansible-playbook -i ansible/inventory/inventory.ini ansible/site.yml --ask-vault-pass
```

### 4. Verify the Deployment

After deployment, confirm that:

* Ansible completes all tasks with zero failures.
* Nginx is active (`sudo systemctl status nginx`) and proxying traffic.
* The EpicBook Node.js process is online under PM2 (`pm2 list`).
* The application loads in a browser and connects to Amazon RDS MySQL.
* Security groups restrict database traffic strictly to the application tier.

Detailed execution commands and verification steps are documented in [docs/deployment-guide.md](docs/deployment-guide.md).

---

## Security Practices

* **Least-Privilege Access:** Use scoped IAM permissions and restrict inbound security group rules to required ports and trusted sources.
* **Database Isolation:** Keep Amazon RDS MySQL inside private subnets with inbound access restricted to the EC2 application security group.
* **Secret Encryption:** Store sensitive variables in an encrypted Ansible Vault file (`vault.yml`).
* **Repository Hygiene:** Never commit vault passwords, SSH private keys, plaintext credentials, `.tfstate` files, `tfplan`, or personal `.tfvars` files.
* **Git History Verification:** Remember that `.gitignore` does not untrack files already committed—always verify `git status` before pushing.

---

## Documentation

* **[Architecture](docs/architecture.md):** Two-tier infrastructure design, component breakdown, and request flow.
* **[Deployment Guide](docs/deployment-guide.md):** Step-by-step workstation setup, Terraform provisioning, Ansible deployment, and cleanup.
* **[Troubleshooting Guide](docs/troubleshooting.md):** Common error resolution for Terraform, AWS, SSH, Ansible, Nginx, PM2, and RDS connectivity.

---

## Lessons and Skills Demonstrated

* **Infrastructure as Code:** Writing modular, reusable Terraform configurations (`networking`, `compute`, `database`).
* **Configuration Management:** Structuring idempotent Ansible roles, handlers, templates, and Ansible Vault secrets.
* **Cloud Networking:** Designing isolated public/private VPC subnets and least-privilege AWS security groups.
* **Linux Administration:** Managing Nginx reverse proxying, PM2 process lifecycles, and service diagnostics.
* **DevOps Workflows:** Decoupling infrastructure provisioning from application deployment.

---

## Future Improvements

* Add Terraform validation and security scanning (`trivy` / `checkov`) and `ansible-lint` to a CI/CD pipeline (GitHub Actions).
* Introduce automated Ansible role testing with Molecule.
* Implement Amazon CloudWatch metrics, dashboards, and alarms.
* Configure remote Terraform state storage using an S3 backend with state locking.
* Add automated post-deployment HTTP health checks.

---

## Author

**Oluwatobiloba Adeje**  
DevOps Engineer & Linux System Administrator

* **GitHub:** [tobilee10](https://github.com/tobilee10)
* **LinkedIn:** [Oluwatobiloba Adeje](https://www.linkedin.com/in/oluwatobiloba-adeje-2572b42a6)

---

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.