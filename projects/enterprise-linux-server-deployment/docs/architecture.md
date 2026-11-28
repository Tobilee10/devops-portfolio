# Enterprise Linux Server Deployment: Architecture

This document outlines the system architecture, security boundaries, automation workflows, and observability stack for the **Enterprise Linux Server Deployment** project.

For step-by-step setup and operational runbooks, refer to [deployment.md](deployment.md), [docs/security-hardening.md](docs/security-hardening.md), [docs/backup-and-recovery.md](docs/backup-and-recovery.md), and [docs/monitoring/deployment-guide.md](docs/monitoring/deployment-guide.md).

## 1. Repository & Project Structure

Clone the repository to explore the infrastructure configuration, automation scripts, and monitoring manifests:

```bash
git clone <YOUR_REPOSITORY_URL>
cd <REPOSITORY_DIRECTORY>
```

* `ansible/` — Configuration management playbooks, roles, and inventory.
* `scripts/` — Bash scripts for health checks, disk monitoring, backups, and user management.
* `monitoring/` — Docker Compose stack for Prometheus, Grafana, and Alertmanager.
* `docs/` — Modular deployment, hardening, backup, and operational runbooks.

## 2. System Architecture Diagram

The environment separates the **managed AWS EC2 server** from the **local Linux control and monitoring workstation**:

```mermaid
flowchart TB
    Admin[Administrator] --> Workstation[Local Linux Workstation]

    subgraph Control_Monitoring [Local Control & Monitoring Node]
        Workstation --> Ansible[Ansible Control Node]
        Workstation --> Docker[Docker Compose Stack]
        Docker --> Prom[Prometheus :9090]
        Docker --> Graf[Grafana :3000]
        Docker --> Alert[Alertmanager :9093]
        Prom --> Graf
        Prom --> Alert
    end

    subgraph AWS [AWS Cloud - VPC / Public Subnet]
        SG[EC2 Security Group] --> EC2[Ubuntu 26.04 LTS EC2 Server]
        EC2 --> EBS[30 GiB Encrypted gp3 EBS]
        EC2 --> Services[Nginx, UFW, Fail2ban & systemd]
        EC2 --> Bash[Bash Automation & Cron]
        EC2 --> NodeExp[Node Exporter :9100]
    end

    Ansible -->|SSH TCP 22| SG
    Prom -->|Metrics Scrape TCP 9100| SG
    Alert -->|SMTP TLS| Email[Email Notifications]
```

## 3. Infrastructure & Compute Components

| Layer / Component | Specification & Role |
| :--- | :--- |
| **Network (AWS VPC)** | Isolated VPC with a public subnet, Internet Gateway, and route table for controlled administrative access. |
| **Compute (Amazon EC2)** | **Ubuntu Server 26.04 LTS** (`t2.medium` / `t3.medium`) hosting core system services and workloads. |
| **Storage (Amazon EBS)** | `30 GiB` encrypted `gp3` volume for OS, application files, logs, and local backups. |
| **Firewall (Security Group)** | Restricts inbound **SSH (`22`)** and **Node Exporter (`9100`)** strictly to approved administrator `/32` IPs; **HTTP/HTTPS (`80`/`443`)** opened only as required. |
| **Service & Web Layer** | **Nginx** web server and **systemd** service units with hardened execution policies and automatic restart rules. |

## 4. Automation & Configuration Management

* **Ansible (`ansible/`):** Executed from the local Linux workstation to enforce idempotent system state—handling package updates, user/group provisioning, SSH hardening, UFW firewall rules, Fail2ban setup, Nginx configuration, and scheduled jobs.
* **Bash (`scripts/`):** Lightweight operational scripts (`system-health-check.sh`, `disk-monitor.sh`, `backup.sh`, `user-management.sh`) scheduled via cron for routine maintenance and local backups.

## 5. Observability & Alerting Architecture

Metrics flow from the managed EC2 host to the local Docker Compose monitoring stack (bound strictly to `127.0.0.1` on the workstation):

1. **Collection:** **Node Exporter (`1.12.1`)** runs on EC2 under an unprivileged `node_exporter` account and exposes host metrics on port `9100`.
2. **Storage & Evaluation:** **Prometheus (`:9090`)** scrapes Node Exporter every `15s` and evaluates CPU, memory, disk, network, and target-availability alert rules. See [docs/monitoring/prometheus-configuration.md](docs/monitoring/prometheus-configuration.md).
3. **Visualization:** **Grafana (`:3000`)** queries Prometheus (`http://prometheus:9090`) to render live operational dashboards. See [docs/monitoring/grafana-dashboard.md](docs/monitoring/grafana-dashboard.md).
4. **Alert Routing:** **Alertmanager (`:9093`)** deduplicates firing and resolved alerts and delivers notifications via Gmail SMTP.

## 6. Security & Backup Controls

* **Access & Hardening:** Key-based SSH authentication, UFW host firewall, Fail2ban intrusion prevention, encrypted EBS volumes, and `systemd` sandboxing (`NoNewPrivileges`, `ProtectSystem=full`, `ProtectHome=true`). Full controls are detailed in [docs/security-hardening.md](docs/security-hardening.md).
* **Secret Hygiene:** SSH keys, `.env` files, and SMTP credentials are excluded via `.gitignore` and mounted read-only where required.
* **Backup & Recovery:** Automated file-level backups to `/var/backups/` combined with documented restoration validation and AWS EBS snapshot procedures in [docs/backup-and-recovery.md](docs/backup-and-recovery.md).

## 7. Cost Management & Architectural Roadmap

### Cost Controls
* Use right-sized instances (`t2.medium` / `t3.medium`) and `gp3` storage, avoid unnecessary NAT Gateways or idle Elastic IPs, and follow [docs/decommissioning-guide.md](docs/decommissioning-guide.md) when tearing down test environments.

### Known Trade-offs & Future Improvements
* **Dedicated Monitoring Host:** Migrate Prometheus, Grafana, and Alertmanager from the local workstation to an always-on host with an external dead-man's-switch monitor.
* **Infrastructure as Code (IaC) & CI/CD:** Provision the VPC, Security Groups, and EC2 resources with **Terraform** and add CI linting (`ansible-lint`, `shellcheck`, `promtool`) on pull requests.
* **Remote Backups & TLS:** Offload backups to **Amazon S3** with lifecycle policies and terminate HTTPS/TLS using Let's Encrypt or a reverse proxy.