# EpicBook AWS Two-Tier Architecture

## 1. Overview

**EpicBook** is deployed on AWS using a two-tier architecture that separates the web/application tier from the database tier.

* **Terraform** provisions the cloud network, compute, and database resources.
* **Ansible** automates Linux server configuration, Nginx setup, and application deployment.

This design isolates data storage from public traffic, restricts database access, and keeps infrastructure and application deployments repeatable.

---

## 2. Architecture & Request Flow Diagram

```mermaid
flowchart TB
    User([End User / Browser])
    Admin([Engineer Workstation<br/>Terraform & Ansible])

    subgraph AWS ["AWS Cloud (VPC)"]
        IGW[Internet Gateway]

        subgraph PublicSubnet ["Public Subnet (Web / App Tier)"]
            subgraph AppSG ["Application Security Group<br/>Inbound: HTTP 80, SSH 22 (Trusted IP)"]
                subgraph EC2 ["Amazon EC2 (Ubuntu Linux)"]
                    Nginx["Nginx Reverse Proxy<br/>(Port 80)"]
                    NodeApp["EpicBook Node.js App<br/>Managed by PM2 (Port 8080)"]
                    Nginx -->|"Proxy Pass"| NodeApp
                end
            end
        end

        subgraph PrivateSubnet ["Private Subnets (Database Tier)"]
            subgraph DBSG ["Database Security Group<br/>Inbound: MySQL 3306 (From App SG Only)"]
                RDS[("Amazon RDS for MySQL")]
            end
        end
    end

    User -->|"HTTP Request (Port 80)"| IGW
    IGW --> Nginx
    Admin -.->|"1. Provision Infrastructure<br/>(Terraform)"| AWS
    Admin -.->|"2. Configure & Deploy via SSH<br/>(Ansible + Vault)"| EC2
    NodeApp -->|"MySQL Query (TCP 3306)"| RDS
```

---

## 3. Architecture Components

### 3.1 AWS VPC and Networking

The Amazon VPC defines the isolated network boundary for the EpicBook deployment and controls how traffic flows between the internet, the application server, and the database.

The Terraform `networking` module manages:

* VPC and public/private subnet layout.
* Route tables and internet gateway connectivity.
* Security groups and inbound/outbound traffic rules.

### 3.2 Web and Application Tier — Amazon EC2

An Ubuntu EC2 instance hosts the web server and the EpicBook application runtime, configured and managed through Ansible.

* **Nginx:** Acts as a reverse proxy, receiving incoming HTTP requests and forwarding application traffic to the Node.js backend while serving static assets.
* **Node.js and PM2:** Node.js runs the EpicBook application, while PM2 manages the application process to keep it running reliably and handle restarts.

### 3.3 Database Tier — Amazon RDS for MySQL

Amazon RDS for MySQL provides managed relational storage for EpicBook.

* **Private Subnet Placement:** The database runs inside private subnets so it has no direct route to the public internet.
* **Restricted Ingress:** The database security group permits MySQL traffic (`TCP 3306`) only from the EC2 application server's security group.
* **Credential Protection:** Database credentials are stored in encrypted Ansible Vault variables and excluded from source code.

### 3.4 Security Groups

Security groups act as stateful virtual firewalls controlling traffic at the instance and database levels:

* **Application Security Group:** Allows inbound HTTP/HTTPS web traffic and restricts SSH (`TCP 22`) access to trusted administrative IP addresses.
* **Database Security Group:** Allows inbound MySQL (`TCP 3306`) traffic exclusively from the application security group and blocks all public inbound connections.

---

## 4. Application Request Flow

1. A user sends an HTTP request to the EpicBook public endpoint.
2. The request enters the VPC through the Internet Gateway and passes through the application security group to the EC2 instance.
3. Nginx receives the request on port `80` and forwards it to the Node.js application managed by PM2.
4. When data is needed, the application connects to Amazon RDS for MySQL over port `3306` using the RDS endpoint and configured credentials.
5. The Node.js application processes the result and returns the response through Nginx to the user.

---

## 5. Infrastructure Provisioning with Terraform

Terraform provisions and manages the AWS infrastructure using a modular structure:

| Module | Responsibility |
| :--- | :--- |
| **`networking`** | VPC, public and private subnets, routing, and security groups |
| **`compute`** | EC2 application instance, key pair association, and instance configuration |
| **`database`** | RDS MySQL instance, DB subnet group, and database settings |

The root Terraform configuration connects these three modules together, keeping the codebase readable, modular, and easy to reuse.

---

## 6. Configuration Management with Ansible

Ansible automates server setup and application deployment using a role-based structure:

| Role | Responsibility |
| :--- | :--- |
| **`common`** | Base Linux packages, system updates, and shared server setup |
| **`nginx`** | Nginx installation and reverse proxy configuration |
| **`epicbook`** | EpicBook code setup, dependencies, environment configuration, and PM2 service |

The master playbook (`site.yml`) applies these roles in order. Sensitive variables (such as database passwords) are encrypted with **Ansible Vault**, and the vault password is provided at runtime rather than stored in Git.

---

## 7. Deployment Workflow

The deployment process is split into two clear stages:

1. **Stage 1 — Infrastructure Provisioning (Terraform):** Initialize the working directory, validate the configuration, review `terraform plan`, and provision the AWS resources with `terraform apply`.
2. **Stage 2 — Server Configuration and App Deployment (Ansible):** Connect to the provisioned EC2 instance over SSH, run `site.yml` to configure Nginx and PM2, and deploy the EpicBook application.

Separating provisioning from configuration allows infrastructure changes and application updates to be reviewed and applied independently.

---

## 8. Security Controls

* **Network Isolation:** RDS MySQL resides in private subnets without public internet access.
* **Least-Privilege Firewalls:** Security groups restrict SSH to trusted IP addresses and limit database access strictly to the EC2 application security group.
* **Secret Management:** Database passwords are encrypted via Ansible Vault; `.tfvars`, `.tfstate`, SSH private keys, and cloud credentials are excluded via `.gitignore`.
* **Change Review:** Terraform execution plans are reviewed before applying infrastructure changes.

---

## 9. Post-Deployment Verification

After deployment, verify that:

* The EC2 instance is running and reachable over SSH from your trusted IP.
* Nginx is active (`systemctl status nginx`) and proxying requests properly.
* The Node.js application is online under PM2 (`pm2 list`).
* The EpicBook web interface loads in a browser and reads/writes data to RDS MySQL.
* RDS MySQL rejects external connections and only accepts traffic from the EC2 security group.

---

## 10. Future Improvements

Planned enhancements to take this architecture closer to multi-AZ production scale:

* **Observability:** Add CloudWatch metrics, dashboards, and alarms for EC2, Nginx, and RDS.
* **CI/CD Automation:** Run `terraform validate`, `tfsec`/`checkov`, and `ansible-lint` automatically in a CI pipeline.
* **Automated Testing:** Add Molecule tests for Ansible roles and automated post-deployment HTTP health checks.
* **Secrets & Backup Hardening:** Integrate AWS Secrets Manager for dynamic database credentials and document automated RDS snapshot recovery drills.