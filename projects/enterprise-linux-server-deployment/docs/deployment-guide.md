# Enterprise Linux Server Deployment Guide

This guide outlines the end-to-end process for cloning, provisioning, configuring, and verifying the Enterprise Linux Server infrastructure on AWS. 

For high-level design and background context, refer to [docs/architecture.md](docs/architecture.md) and [docs/problem-statement.md](docs/problem-statement.md).

---

## 1. Prerequisites

Ensure your local Linux control workstation has the following configured before starting:

* **Tools:** `git`, `openssh-client`, `python3`, `ansible`, `aws-cli`, `docker`, and `docker-compose`
```bash
sudo apt install -y git curl wget unzip openssh-client python3 python3-pip python3-venv
```
**Verify the installed tools:**
```bash
git --version
ssh -V
python3 --version
ansible --version
aws --version
```
![local-statuion-prep](../screenshots/deployment/local-station-prep.png)

* **AWS Access:** Active AWS account with IAM permissions to manage EC2, VPC, and Security Groups, plus an approved region.

---

## 2. Repository Setup (New Developer Onboarding)

Clone the repository to your local Linux workstation and prepare the workspace:

```bash
git clone <YOUR_REPOSITORY_URL>
cd <REPOSITORY_DIRECTORY>
```

Ensure all administrative Bash scripts are executable:

```bash
chmod +x scripts/*.sh
```
![scripts](../screenshots/deployment/script-executable.png)
---

## 3. AWS Infrastructure Provisioning

1. **Network & Security:** Prepare a VPC, public subnet, Internet Gateway, and a dedicated Security Group restricting inbound traffic strictly to approved administrator IPs:
   * **SSH (TCP 22):** Approved Admin IP only
   * **HTTP (TCP 80):** Only if required
![security-group](../screenshots/deployment/security-group.png)

2. **Compute:** Launch an EC2 instance with the following baseline specifications:
   * **Name:** `enterprise-linux-server`
   * **OS/AMI:** Ubuntu Server 26.04 LTS
   * **Instance Type:** `t2.medium`
   * **Storage:** 30 GiB encrypted `gp3`
   * **Key Pair:** `enterprise-linux-server-key`
![instance-status](../screenshots/deployment/instance-status.png)

3. **Key Permissions:** Move your downloaded `.pem` key to `~/.ssh/` and restrict its permissions:
   ```bash
   mv enterprise-linux-server-key.pem ~/.ssh/
   chmod 400 ~/.ssh/enterprise-linux-server-key.pem
   ```
![private-key-permission](../screenshots/deployment/private-key.png)

---

## 4. Initial Access & Baseline Assessment

Connect to the provisioned instance via SSH:

```bash
ssh -i ~/.ssh/enterprise-linux-server-key.pem ubuntu@<EC2_PUBLIC_IP>
```
![screenshot-ssh-login](../screenshots/deployment/ssh-login.png)

Collect initial system metrics (`hostnamectl`, `uname -r`, `free -h`, `df -h`, `sudo ufw status verbose`) to establish a pre-configuration baseline. Record or compare your findings against [docs/server-assessment.md](docs/server-assessment.md).

---

## 5. Configuration Management & Hardening (Ansible)

All server hardening, user management, firewall rules (UFW), Fail2ban setup, and cron schedules are automated via Ansible from your local workstation.

### Step 1: Configure Inventory
Update `ansible/inventory/inventory.ini` with your EC2 instance's public IP:

```ini
[linux_servers]
enterprise-linux-server ansible_host=<EC2_PUBLIC_IP> ansible_user=ubuntu ansible_ssh_private_key_file=~/.ssh/enterprise-linux-server-key.pem
```

### Step 2: Verify Connectivity & Syntax
Test the SSH connection via Ansible and validate the playbook syntax:

```bash
cd ansible
ansible linux_servers -i inventory/inventory.ini -m ping
```
![ping-server](../screenshots/deployment/ping-server.png)

```bash
ansible-playbook playbooks/site.yml --syntax-check
```
![syntax-check](../screenshots/deployment/syntax-check.png)

### Step 3: Execute Deployment Playbook
Apply the server configuration and security hardening:

```bash
ansible-playbook -i inventory/inventory.ini playbooks/site.yml
```
![run-playbook](../screenshots/deployment/ansible-deployed.png)

> **Note:** For detailed manual security controls and verification steps applied by this playbook, see [docs/security-hardening.md](docs/security-hardening.md).

---

## 6. Sub-System Deployment Guides

To keep this primary guide concise, detailed setup procedures for backups and monitoring are maintained in dedicated documents:

* **Backups & Disaster Recovery:** Automated daily backups are scheduled via Ansible using `scripts/backup.sh`. For storage verification and mandatory restoration testing, follow [docs/backup-and-recovery.md](docs/backup-and-recovery.md).
* **Monitoring Stack (Prometheus, Grafana, Alertmanager):** The local Docker-based monitoring stack and EC2 Node Exporter integration are documented in [docs/monitoring/deployment-guide.md](docs/monitoring/deployment-guide.md) (see [docs/monitoring/README.md](docs/monitoring/README.md) for the full monitoring index).

---

## 7. Post-Deployment Verification

Run a final health check to confirm the environment is operational:

1. **Verify OS & Services (on EC2):**
   ```bash
   sudo systemctl --failed
   sudo ufw status verbose
   sudo systemctl status fail2ban --no-pager
   sudo sshd -t
   ```
![os-verify](../screenshots/deployment/verify-os.png)
![verify-security](../screenshots/deployment/verify-security.png)
![verify-sevice](../screenshots/deployment/verify-service.png)

2. **Verify Automation & Backups:** Confirm cron jobs are active (`crontab -l`) and `/var/backups/` is populated with appropriate permissions.
   ```bash
sudo crontab -l
    ```
![crontab](../screenshots/deployment/crontab.png)

    ```bash
sudo ls -lh /var/backups/enterprise-linux-server/
    ```
![backup-list](../screenshots/deployment/backup-lsit.png)

3. **Verify Monitoring:** Confirm targets are `UP` in Prometheus and dashboards are receiving metrics as outlined in [docs/monitoring/deployment-guide.md](docs/monitoring/deployment-guide.md).

---

## 8. Operational Runbooks

For ongoing maintenance, troubleshooting, and teardown, refer to the respective guides:

| Document | Purpose |
| :--- | :--- |
| [docs/troubleshooting.md](docs/troubleshooting.md) | General Linux server and Ansible troubleshooting |
| [docs/incident-response.md](docs/incident-response.md) | Security incident containment and recovery procedures |
| [docs/decommissioning-guide.md](docs/decommissioning-guide.md) | Safe AWS resource cleanup and environment teardown |