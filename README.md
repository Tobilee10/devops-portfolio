# 👨‍💻 DevOps & Linux System Administration Portfolio

**Building, Automating, Securing, and Monitoring Reliable Infrastructure**

Welcome to my engineering portfolio!

I'm **Oluwatobiloba Adeje**, a Linux System Administrator and Junior DevOps Engineer focused on designing reliable cloud infrastructure, automating operational workflows, securing servers, and implementing full-stack observability.

This repository serves as a central hub showcasing my hands-on infrastructure projects, automation playbooks, defensive scripts, architecture decisions, and operational runbooks across Linux, AWS, Infrastructure as Code (IaC), and DevOps practices.

---

## 🚀 Featured Engineering Projects

This portfolio showcases hands-on engineering projects focused on Linux System Administration, Cloud Infrastructure, Infrastructure Automation, CI/CD, and Observability.

### 1. Enterprise Linux Server Deployment
**Focus:** Linux System Administration, Security Hardening, Automation, and Monitoring  
**Stack:** Ubuntu Linux, AWS EC2, Ansible, Bash, Nginx, UFW, Fail2Ban, Prometheus, Grafana, Alertmanager, Node Exporter, Docker Compose

Deployed, hardened, and instrumented a production-oriented Linux server environment on AWS EC2 with repeatable configuration management and full-stack telemetry.

* **Security Hardening:** Enforced key-based SSH authentication, `sysctl` kernel tuning, default-deny UFW firewall policies, and Fail2Ban intrusion prevention.
* **Automation & Maintenance:** Built idempotent Ansible playbooks for package/user management and defensive Bash scripts (scheduled via `cron` with `logrotate`) for automated backups, log rotation, and disk threshold monitoring.
* **Observability & Alerting:** Deployed containerized Prometheus, Alertmanager, and Grafana paired with host-level Node Exporter to track system health metrics and trigger automated alerts.

📂 **[Explore Project: Enterprise Linux Server Deployment →](projects/enterprise-linux-server-deployment/)**

---

### 2. Terraform and Ansible EpicBook Deployment
**Focus:** AWS Cloud Infrastructure, Infrastructure as Code (IaC), and Configuration Management  
**Stack:** AWS (VPC, EC2, RDS MySQL, Security Groups), Terraform, Ansible, Nginx, Node.js, PM2, Linux

Provisioned a two-tier web application architecture on AWS using modular Terraform for cloud infrastructure and Ansible for automated application configuration and deployment.

* **Network & Database Isolation:** Architected a custom VPC with public and private subnets, deploying the web tier on EC2 in a public subnet and isolating the Amazon RDS MySQL database in private subnets.
* **Zero-Trust Network Access:** Configured chained Security Groups to restrict inbound traffic so the RDS instance accepts connections exclusively from the application tier.
* **Automated Application Delivery:** Automated server provisioning, Nginx reverse proxy setup, and Node.js runtime management via PM2 using Ansible.
* **Documentation & Runbooks:** Documented end-to-end deployment steps, architecture design, validation procedures, and troubleshooting guides.

📂 **[Explore Project: Terraform and Ansible EpicBook →](projects/terraform-ansible-epicbook/)**

---

## 🛠️ Technical Skills & Technology Stack

| Category | Technologies & Tools |
| :--- | :--- |
| **Operating Systems** | Linux, Ubuntu Server |
| **Cloud Platforms** | Amazon Web Services (AWS), Microsoft Azure |
| **Infrastructure as Code** | Terraform |
| **Configuration Management** | Ansible |
| **Containerization & Orchestration** | Docker, Docker Compose, Kubernetes |
| **CI/CD Automation** | GitHub Actions, Jenkins, Azure DevOps |
| **Monitoring & Observability** | Prometheus, Grafana, Alertmanager, Node Exporter |
| **Web & Reverse Proxy** | Nginx, Apache |
| **Scripting & Version Control** | Bash, YAML, Git, GitHub |
| **Application Runtime** | Node.js, PM2 |
| **Security & Networking** | SSH, UFW, Fail2Ban, IAM, VPC, Security Groups |

---

## 📂 Repository Structure

```text
devops-portfolio/
├── README.md                                   # Portfolio overview, tech stack & project index
├── .gitignore                                  # Excludes local environment, state & secret files
└── projects/
    ├── enterprise-linux-server-deployment/
    │   └── README.md                           # Architecture, hardening, monitoring & runbooks
    └── terraform-ansible-epicbook/
        └── README.md                           # Two-tier AWS IaC, Ansible setup & troubleshooting
```

Each project directory is documented independently with architecture details, implementation steps, verification procedures, and troubleshooting guidance.

---

## 📚 Engineering Philosophy

1. **Practical Implementation:** Understanding infrastructure deeply by building, testing, and troubleshooting in real cloud environments.
2. **Automation First:** Eliminating repetitive manual toil through idempotent configuration management, IaC, and defensive shell scripting.
3. **Security by Design:** Applying least-privilege access control, network isolation, and server hardening from initial provisioning.
4. **Reliability & Observability:** Building maintainable systems backed by metrics, log rotation, and actionable alerting.
5. **Clear Documentation:** Treating runbooks, architecture notes, and post-mortems as core engineering deliverables.

---

## 🤝 Professional Opportunities & Connect

I am actively seeking opportunities in:
* **Junior Linux System Administrator** roles
* **Junior DevOps Engineer** roles
* **Cloud Support & Cloud Engineering**
* **Infrastructure & Platform Engineering**

**Connect With Me:**
* **Name:** Oluwatobiloba Adeje
* **GitHub:** [github.com/tobilee10](https://github.com/tobilee10)
* **Portfolio Repository:** [DevOps Portfolio](https://github.com/Tobilee10/devops-portfolio)
* **LinkedIn:** [Oluwatobiloba Adeje](https://www.linkedin.com/in/oluwatobiloba-adeje-2572b42a6)
---

⭐ *Thank you for visiting! Feel free to explore the projects and follow my ongoing work across Linux, Cloud, and DevOps Engineering.*