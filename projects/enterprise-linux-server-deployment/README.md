# Enterprise Linux Server Deployment, Hardening & Monitoring

![Ubuntu](https://img.shields.io/badge/Ubuntu-24.04_LTS-E95420?style=for-the-badge&logo=ubuntu&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-EC2-232F3E?style=for-the-badge&logo=amazon-aws&logoColor=white)
![Ansible](https://img.shields.io/badge/Ansible-Automation-EE0000?style=for-the-badge&logo=ansible&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Containerization-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Prometheus](https://img.shields.io/badge/Prometheus-Monitoring-E6522C?style=for-the-badge&logo=prometheus&logoColor=white)
![Grafana](https://img.shields.io/badge/Grafana-Visualization-F46800?style=for-the-badge&logo=grafana&logoColor=white)
![Status](https://img.shields.io/badge/Project-Active_Build-brightgreen?style=for-the-badge)

A hands-on Linux system administration and DevOps engineering repository demonstrating how to provision, harden, automate, monitor, and maintain an Ubuntu Linux server on AWS EC2.

## 1. Quick Start & Repository Onboarding

Clone the repository onto your local Linux control and monitoring workstation:

```bash
git clone https://github.com/tobilee10/enterprise-linux-server-deployment.git
cd enterprise-linux-server-deployment
```

Ensure your local workstation has `git`, `openssh-client`, `python3`, `ansible`, `docker`, and the Docker Compose plugin installed, alongside an active AWS account and key pair. For step-by-step provisioning and execution, start with [`docs/deployment-guide.md`](docs/deployment-guide.md).

## 2. Architecture & Data Flow

The project splits responsibilities between an **AWS EC2 Ubuntu Linux server** (the managed host) and a **local Linux workstation** (the Ansible control node and Docker-hosted observability stack):

```text
              LOCAL LINUX WORKSTATION
       +---------------------------------------+
       |                                       |
       |  Ansible Control Node  (SSH TCP 22)   |
       |  Docker Compose Stack:                |
       |    - Prometheus  (127.0.0.1:9090)     |
       |    - Grafana     (127.0.0.1:3000)     |
       |    - Alertmanager(127.0.0.1:9093)     |
       +-------|-----------------------|-------+
               | SMTP (TLS)            | Scrape (TCP 9100, /32 CIDR)
               v                       v
         Gmail SMTP          +-----------------------+
                             | AWS EC2 Ubuntu Server |
                             |                       |
                             | - Node Exporter :9100 |
                             | - Nginx & systemd     |
                             | - UFW & SSH Hardening |
                             | - Bash & Cron Jobs    |
                             | - Encrypted EBS (gp3) |
                             +-----------------------+
```

* **Security Boundary:** Monitoring UIs bind strictly to `127.0.0.1` on the local workstation (use SSH tunneling or VPN for remote access), and EC2 inbound access on ports `22` and `9100` is restricted to approved administrator/workstation `/32` IPs.
* **Operational Note:** Because Prometheus, Grafana, and Alertmanager run on the local workstation to control cloud costs, that machine must remain online for continuous metrics scraping and email alerts.

## 3. Core Capabilities & Tech Stack

| Domain | Stack & Implementation |
| :--- | :--- |
| **Cloud & OS** | AWS EC2, Amazon EBS (`gp3`), Ubuntu Linux, Nginx, `systemd` |
| **Automation & Hardening** | Ansible (inventory, playbooks, roles, `group_vars`), Bash (`scripts/`), SSH hardening, UFW |
| **Observability & Alerting** | Node Exporter, Prometheus, Grafana, Alertmanager, Gmail SMTP, Docker Compose |
| **Workflow & Hygiene** | Git, GitHub, `.gitignore` secret protection (`.env`, private keys, SMTP secrets) |

## 4. Repository Structure

```text
enterprise-linux-server-deployment/
├── README.md
├── docs/
│   ├── problem-statement.md
│   ├── architecture.md
│   ├── server-assessment.md
│   ├── deployment-guide.md
│   ├── security-hardening.md
│   ├── backup-and-recovery.md
│   ├── troubleshooting.md
│   ├── challenges-and-solutions.md
│   ├── decommissioning-guide.md
│   └── monitoring/
│       ├── README.md
│       ├── architecture.md
│       ├── deployment-guide.md
│       ├── troubleshooting.md
│       ├── prometheus-configuration.md
│       ├── grafana-dashboard.md
│       ├── alerting-and-notifications.md
│       └── security.md
├── scripts/
│   ├── system-health-check.sh
│   ├── disk-monitor.sh
│   ├── backup.sh
│   └── user-management.sh
├── ansible/
│   ├── inventory/
│   ├── playbooks/
│   ├── roles/
│   └── group_vars/
├── monitoring/
│   ├── docker-compose.yml
│   ├── prometheus/
│   ├── alertmanager/
│   └── grafana/
├── security/
│   └── ssh-hardening.conf.example
└── screenshots/
```

## 5. Documentation Index

### Core Runbooks (`docs/`)

| Document | Purpose |
| :--- | :--- |
| [`docs/problem-statement.md`](docs/problem-statement.md) | Operational challenges, scope, and engineering trade-offs |
| [`docs/architecture.md`](docs/architecture.md) | System topology, security controls, and cost/scaling design |
| [`docs/server-assessment.md`](docs/server-assessment.md) | Baseline and post-configuration host diagnostics |
| [`docs/deployment-guide.md`](docs/deployment-guide.md) | End-to-end EC2 provisioning, hardening, and Ansible deployment |
| [`docs/security-hardening.md`](docs/security-hardening.md) | SSH, firewall, user privilege, and service hardening procedures |
| [`docs/backup-and-recovery.md`](docs/backup-and-recovery.md) | Automated backup scheduling, EBS snapshots, and restoration validation |
| [`docs/troubleshooting.md`](docs/troubleshooting.md) | Linux, service, and Ansible fault diagnosis |
| [`docs/challenges-and-solutions.md`](docs/challenges-and-solutions.md) | Engineering blockers encountered during implementation and their resolutions |
| [`docs/decommissioning-guide.md`](docs/decommissioning-guide.md) | Safe AWS resource cleanup and cost teardown |

### Monitoring Suite (`docs/monitoring/`)

| Document | Purpose |
| :--- | :--- |
| [`docs/monitoring/README.md`](docs/monitoring/README.md) | Monitoring documentation hub and quick index |
| [`docs/monitoring/architecture.md`](docs/monitoring/architecture.md) | Metrics pipeline and component data flow |
| [`docs/monitoring/deployment-guide.md`](docs/monitoring/deployment-guide.md) | Node Exporter and Docker Compose monitoring setup |
| [`docs/monitoring/prometheus-configuration.md`](docs/monitoring/prometheus-configuration.md) | Scrape jobs, PromQL queries, and alert rule definitions |
| [`docs/monitoring/grafana-dashboard.md`](docs/monitoring/grafana-dashboard.md) | Datasource setup and infrastructure dashboard panels |
| [`docs/monitoring/alerting-and-notifications.md`](docs/monitoring/alerting-and-notifications.md) | Alertmanager routing, grouping, and Gmail SMTP setup |
| [`docs/monitoring/security.md`](docs/monitoring/security.md) | Loopback bindings, `/32` restrictions, and secret hygiene |
| [`docs/monitoring/troubleshooting.md`](docs/monitoring/troubleshooting.md) | Exporter, scrape target, dashboard, and alert diagnostics |

## 6. Roadmap & Future Improvements

Key extensions planned beyond the core lab baseline include provisioning infrastructure with Terraform, adding CI validation for Ansible/Bash/Prometheus configs, migrating the monitoring stack to a dedicated always-on host with TLS and an external dead-man's-switch, and integrating centralized log aggregation and off-host backups.

## 7. Author & License

Maintained by **tobilee10** ([github.com/tobilee10](https://github.com/tobilee10)) — Linux System Administration & DevOps.

All rights are reserved by the copyright holder until a formal open-source license file (`LICENSE`) is added to the repository.