# Monitoring System Deployment Guide

This guide covers deploying and validating the Prometheus, Node Exporter, Grafana, and Alertmanager monitoring stack for the Enterprise Linux Server project.

For base server provisioning and configuration management, see [deployment.md](deployment.md) and [docs/security-hardening.md](docs/security-hardening.md).

## 1. Prerequisites

* **Managed EC2 Server:** Running Ubuntu Linux with SSH access, `sudo`, and outbound internet access. Refer to [deployment.md](deployment.md) if the instance is not yet provisioned.
* **Local Monitoring Workstation:** Linux host with `git`, `curl`, Docker Engine, and the Docker Compose plugin installed, plus outbound access to EC2 TCP port `9100`.
* **Credentials:** AWS console access to update Security Group rules, and a Gmail account with a 16-character **App Password** (2-Step Verification enabled).

## 2. Repository Setup & Workspace

Clone the repository and enter the monitoring directory:

```bash
git clone <YOUR_REPOSITORY_URL>
cd <REPOSITORY_DIRECTORY>/monitoring
```

Expected layout:

```text
monitoring/
├── alertmanager/
│   ├── alertmanager.yml
│   └── secrets/
│       └── smtp_password
├── grafana/
│   └── .env
├── prometheus/
│   ├── prometheus.yml
│   └── alerts/
└── docker-compose.yml
```

> **Secrets Warning:** Never commit `monitoring/grafana/.env` or `monitoring/alertmanager/secrets/smtp_password` to Git. Verify `.gitignore` excludes them before pushing.

## 3. Node Exporter Setup (EC2)

### 3.1 Install Binary & Service Account

SSH into the EC2 instance, install Node Exporter `1.12.1`, and create a dedicated `node_exporter` system user:

```bash
ssh -i ~/.ssh/enterprise-linux-server-key.pem ubuntu@<EC2_PUBLIC_IP>
```
![ssh-login](../../screenshots/monitoring/ssh-login.png)

```bash
sudo apt update && sudo apt install -y wget tar
```
```bash
cd /tmp
VERSION="1.12.1"
ARCH="amd64"
wget "https://github.com/prometheus/node_exporter/releases/download/v${VERSION}/node_exporter-${VERSION}.linux-${ARCH}.tar.gz"
tar -xzf "node_exporter-${VERSION}.linux-${ARCH}.tar.gz"
sudo install -o root -g root -m 0755 "node_exporter-${VERSION}.linux-${ARCH}/node_exporter" /usr/local/bin/node_exporter
```
```bash
node_exporter --version
```

![node-exporter-version](../../screenshots/monitoring/node_exporter-version.png)
```bash
sudo useradd --system --no-create-home --shell /usr/sbin/nologin node_exporter
```
![node-user](../../screenshots/monitoring/node_exporter_user.png)

### 3.2 Configure & Start `systemd` Service

Create `/etc/systemd/system/node_exporter.service`:

```
sudo nano /etc/systemd/system/node_exporter.service
```

```ini
[Unit]
Description=Prometheus Node Exporter
Documentation=https://github.com/prometheus/node_exporter
Wants=network-online.target
After=network-online.target

[Service]
User=node_exporter
Group=node_exporter
Type=simple
ExecStart=/usr/local/bin/node_exporter
Restart=on-failure
RestartSec=5s
NoNewPrivileges=true
ProtectSystem=full
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

```bash
cat /etc/systemd/system/node_exporter.service
```
![node-service](../../screenshots/monitoring/node-service.png)

Enable, start, and verify locally on the EC2 host:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now node_exporter
```
```bash
sudo systemctl is-enabled node_exporter
```

![node-enable](../../screenshots/monitoring/node-enabled.png)

```bash
sudo systemctl status node_exporter --no-pager
```

![node-status](../../screenshots/monitoring/node-status.png)

```bash
sudo ss -tulnp | grep 9100
```

![node-port](../../screenshots/monitoring/node-port.png)

```bash
curl -s http://localhost:9100/metrics | head -n 10
```
![node-curl](../../screenshots/monitoring/node-curl.png)

## 4. AWS Security Group & Connectivity

In the EC2 Security Group for `<EC2_PUBLIC_IP>`, allow inbound **Custom TCP** on port `9100` strictly from `<WORKSTATION_PUBLIC_IP>/32` (never `0.0.0.0/0`).
![security-group](../../screenshots/monitoring/security-group.png)
From your local workstation, verify reachability:

```bash
curl -s http://<EC2_PUBLIC_IP>:9100/metrics | head -n 10
```
![curl-from-local](../../screenshots/monitoring/curl-from-local.png)

## 5. Configure & Start Monitoring Stack

1. **Prometheus:** Set `<EC2_PUBLIC_IP>` under the `enterprise-linux-server` scrape target in `prometheus/prometheus.yml`. Alert rules live in `prometheus/alerts/`.
2. **Grafana & Alertmanager Secrets:** Configure `grafana/.env` (for example, `GF_SECURITY_ADMIN_USER=admin` and password settings) and store your Gmail App Password in `alertmanager/secrets/smtp_password`. For detailed alerting rules and routing, see [docs/monitoring/alerting-and-notifications.md](docs/monitoring/alerting-and-notifications.md).

Validate and start the stack (`prometheus` on `127.0.0.1:9090`, `alertmanager` on `127.0.0.1:9093`, `grafana` on `127.0.0.1:3000`):

```bash
cd <REPOSITORY_DIRECTORY>
docker compose -f monitoring/docker-compose.yml config -q && echo "Valid"
docker compose -f monitoring/docker-compose.yml up -d
docker compose -f monitoring/docker-compose.yml ps
```
![docker-compose](../../screenshots/monitoring/docker%20compose.png)
Validate Prometheus config and all alert rule files once containers are running:

```bash
docker exec enterprise-prometheus promtool check config /etc/prometheus/prometheus.yml

for f in monitoring/prometheus/alerts/*.yml; do
  docker exec enterprise-prometheus promtool check rules "/etc/prometheus/alerts/$(basename "$f")"
done
```
![validate-prometheus-stack](../../screenshots/monitoring/validate-prometheus-stack.png)

## 6. Grafana & Alert Validation

1. **Data Source:** Open `http://localhost:3000`, go to **Connections → Data sources → Add data source → Prometheus**, set URL to `http://prometheus:9090`, and click **Save & test**.
2. **Dashboard:** Create an **Enterprise Linux Server Monitoring** dashboard covering CPU utilization, memory utilization, root disk utilization/available space, network traffic (excluding `lo`), and uptime.
3. **Targets & Alerts:** Check `http://localhost:9090/targets` (`UP`) and `http://localhost:9093`, and verify firing/resolved email delivery.

![data-source](../../screenshots/monitoring/data-surce.png)
![validate-alert](../../screenshots/monitoring/validate-alert.png)
![monitoring-dashboard](../../screenshots/monitoring/monitoring-dashboard.png)

## 7. Day-2 Operations & Troubleshooting

* **Hot-reload Prometheus after config/rule edits:**
  ```bash
  docker exec enterprise-prometheus wget -qO- --post-data='' http://localhost:9090/-/reload
  ```
* **Manage containers (avoid `down -v` unless wiping `prometheus_data`, `alertmanager_data`, and `grafana_data`):**
  ```bash
  docker compose -f monitoring/docker-compose.yml restart
  docker compose -f monitoring/docker-compose.yml down
  ```
* **Quick checks:**
  * Target `DOWN`: Verify `node_exporter` on EC2 (`sudo systemctl status node_exporter`) and the `/32` rule on port `9100`.
  * Container issues: Inspect `docker logs enterprise-prometheus`, `docker logs enterprise-alertmanager`, or `docker logs enterprise-grafana`.
  * Further references: [docs/monitoring/README.md](docs/monitoring/README.md), [docs/monitoring/troubleshooting.md](docs/monitoring/troubleshooting.md), and [docs/decommissioning-guide.md](docs/decommissioning-guide.md).
  
 ![stop-node-exporter](../../screenshots/monitoring/node-down.png)
![mail-receive](../../screenshots/monitoring/mail.png)
![node-up](../../screenshots/monitoring/node-up.png)

## 8. Limitations & Next Steps

Running the monitoring stack on a local workstation means monitoring stops when the workstation is offline and stores metrics locally. Future improvements include hosting on a dedicated always-on node, adding an external dead-man's-switch, automating off-host volume backups, securing remote UI access behind TLS/VPN, and managing rules and firewall state via Ansible/Terraform.