# Problem Statement: Enterprise Linux Server Deployment

This document defines the operational challenges, engineering objectives, and scope behind the **Enterprise Linux Server Deployment** project on AWS EC2.

For system design and hands-on setup guides, refer to [docs/architecture.md](docs/architecture.md), [deployment.md](deployment.md), and [docs/monitoring/deployment-guide.md](docs/monitoring/deployment-guide.md).

## 1. Repository & Project Context

To explore the automation scripts, Ansible playbooks, and operational runbooks built to solve these challenges, clone the repository:

```bash
git https://github.com/Tobilee10/devops-portfolio.git
cd enterprise-linux-server-deployment
```

## 2. Operational Challenges

Managing cloud Linux servers manually introduces security, reliability, and scaling bottlenecks:

* **Inadequate Server Security:** Weak SSH defaults, broad network exposure, overly permissive user accounts, and unpatched packages expose hosts to unauthorized access.
* **Manual Administration Drift:** Repetitive tasks—user provisioning, package updates, service management, and routine checks—are slow and prone to human error when run ad hoc.
* **Limited Observability:** Without real-time metrics and alerting, CPU spikes, memory exhaustion, disk saturation, and service failures go unnoticed until downtime occurs.
* **Unverified Backups & Recovery:** Missing or untested backup routines risk permanent data loss during configuration errors or system failures.
* **Fragmented Documentation:** Lack of standardized runbooks slows down onboarding, troubleshooting, incident response, and environment teardown.

## 3. Engineering Objectives & Solutions

The goal of this project is to build a reproducible, secure, and observable Ubuntu Linux environment on AWS EC2 using standard DevOps practices:

| Identified Problem | Implemented Solution | Reference Guide |
| :--- | :--- | :--- |
| **Inadequate Server Security** | Key-based SSH hardening, UFW firewall rules, Fail2ban intrusion prevention, least-privilege users, and encrypted EBS storage | [docs/security-hardening.md](docs/security-hardening.md) |
| **Manual Administration Drift** | Idempotent **Ansible** playbooks/roles for configuration management and **Bash** scripts for scheduled system maintenance | [deployment.md](deployment.md) |
| **Limited Observability** | **Node Exporter** (`:9100`), **Prometheus** (`:9090`), **Grafana** (`:3000`), and **Alertmanager** (`:9093`) with automated email alerts | [docs/monitoring/deployment-guide.md](docs/monitoring/deployment-guide.md) |
| **Unverified Backups** | Automated daily Bash backup scheduling with documented restoration validation and EBS snapshot practices | [docs/backup-and-recovery.md](docs/backup-and-recovery.md) |
| **Fragmented Documentation** | Modular runbooks covering architecture, deployment, troubleshooting, incident response, and resource decommissioning | [docs/architecture.md](docs/architecture.md) |

## 4. Key Deliverables & Outcomes

* Hardened **Ubuntu Server 26.04 LTS** instance provisioned on AWS EC2 with strict Security Group boundaries.
* Version-controlled **Ansible** configuration management and **Bash** operational automation (`scripts/`).
* Full-stack metrics visualization and threshold-based alerting via **Prometheus**, **Grafana**, and **Alertmanager**.
* End-to-end operational lifecycle documentation—from baseline server assessment through incident response and safe AWS cleanup ([docs/decommissioning-guide.md](docs/decommissioning-guide.md)).

## 5. Scope Boundaries & Trade-offs

This environment is designed as an enterprise-inspired portfolio implementation running on a budget-controlled AWS footprint and a local Linux control/monitoring workstation. While it enforces production-style security and automation patterns, achieving full multi-AZ high availability would require a dedicated always-on monitoring host, automated Terraform provisioning, off-host S3 backups, and external dead-man's-switch monitoring (detailed in [docs/architecture.md](docs/architecture.md)).