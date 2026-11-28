# Monitoring and Observability

Operational guide for host metrics collection, time-series monitoring, visualization, and email alerting across the **Enterprise Linux Server Deployment** stack.

For core server setup, security controls, and fault triage, see [Main README](../../README.md), [Deployment Guide](../deployment-guide.md), [Security Hardening](../security-hardening.md), and [Troubleshooting Guide](../troubleshooting.md).

## 1. Architecture & Data Flow

The stack splits host metrics exposure and local observability processing:

* **AWS EC2 Host:** **Node Exporter** (`1.12.1`) runs as a `systemd` service under a dedicated non-login `node_exporter` user, exposing metrics on TCP port `9100`.
* **Local Workstation (Docker Compose):** **Prometheus** (`9090`), **Grafana** (`3000`), and **Alertmanager** (`9093`) run locally, with host UI ports bound strictly to `127.0.0.1` (`localhost`).

```mermaid
flowchart TD
    subgraph AWS["AWS Cloud"]
        EC2["Ubuntu EC2 Managed Server"]
        NE["Node Exporter<br/>systemd Service<br/>Port 9100"]
        EC2 --> NE
    end

    subgraph LOCAL["Local Linux Monitoring Environment"]
        P["Prometheus<br/>Port 9090"]
        G["Grafana<br/>Port 3000"]
        A["Alertmanager<br/>Port 9093"]

        P --> G
        P --> A
    end

    NE -->|"HTTP scrape (TCP 9100, /32 CIDR)"| P
    A -->|"SMTP TLS (Port 587)"| EMAIL["Gmail Inbox"]
    P -->|"PromQL queries (http://prometheus:9090)"| G
```

| Component | Location & Runtime | Port / Endpoint | Role |
| :--- | :--- | :--- | :--- |
| **Node Exporter** | EC2 (`systemd`, non-login user) | `9100` (`/metrics`) | Exposes host CPU, memory, disk, network, and uptime metrics |
| **Prometheus** | Workstation (Docker Compose) | `127.0.0.1:9090` | Scrapes targets (`15s` interval), stores series, evaluates alerts |
| **Grafana** | Workstation (Docker Compose) | `127.0.0.1:3000` | Visualizes host metrics via **Enterprise Linux Server Monitoring** dashboard |
| **Alertmanager** | Workstation (Docker Compose) | `127.0.0.1:9093` | Groups, routes, deduplicates, and sends firing/resolved notifications |
| **Gmail SMTP** | External mail relay | `587` (TLS) | Delivers alert and recovery emails |

> **Security & Operational Notes:** Never expose Node Exporter (`9100`) to `0.0.0.0/0`; restrict EC2 Security Group ingress to the workstation's `/32` public IP. Because Prometheus, Grafana, and Alertmanager run on your local workstation, that machine must remain powered on and connected for continuous scraping and alerting.

## 2. Repository Onboarding & Deployment

Clone the repository and inspect the monitoring configuration layout on your workstation:

```bash
git clone https://github.com/tobilee10/enterprise-linux-server-deployment.git
cd enterprise-linux-server-deployment
tree monitoring
```

Expected layout:

```text
monitoring/
├── docker-compose.yml
├── prometheus/
│   ├── prometheus.yml
│   └── alerts/
│       ├── system-alerts.yml
│       ├── availability-alerts.yml
│       └── prometheus-alerts.yml
├── alertmanager/
└── grafana/
```

### 2.1 Node Exporter on EC2

Manage and verify the `systemd` service and local metrics endpoint on the EC2 host:

```bash
sudo systemctl status node_exporter --no-pager
sudo systemctl enable --now node_exporter
sudo ss -tulnp | grep 9100
curl -sf http://localhost:9100/metrics | grep -E '^node_(cpu_seconds_total|memory_MemAvailable_bytes|filesystem_size_bytes|boot_time_seconds)' | head -n 10
```

### 2.2 Prometheus Scrape Configuration

Configure `monitoring/prometheus/prometheus.yml` with a `15s` scrape/evaluation interval, rule discovery, Alertmanager target (`alertmanager:9093`), and your EC2 target (`<EC2_PUBLIC_IP>:9100`):

```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

rule_files:
  - "/etc/prometheus/alerts/*.yml"

alerting:
  alertmanagers:
    - static_configs:
        - targets:
            - "alertmanager:9093"

scrape_configs:
  - job_name: "prometheus"
    static_configs:
      - targets:
          - "localhost:9090"

  - job_name: "enterprise-linux-server"
    static_configs:
      - targets:
          - "<EC2_PUBLIC_IP>:9100"
```

### 2.3 Docker Compose Lifecycle & Health Checks

Start, inspect, and validate container health (Prometheus and Alertmanager probe `/-/healthy`; Grafana probes `/api/health`):

```bash
docker compose -f monitoring/docker-compose.yml up -d
docker compose -f monitoring/docker-compose.yml ps
```

Validate Prometheus configuration, alert rules, and hot-reload:

```bash
docker exec enterprise-prometheus promtool check config /etc/prometheus/prometheus.yml
docker exec enterprise-prometheus promtool check rules /etc/prometheus/alerts/*.yml
docker exec enterprise-prometheus wget -qO- --post-data='' http://localhost:9090/-/reload
```

Local service endpoints (available once containers are running):

* **Prometheus UI:** `http://127.0.0.1:9090` (`http://127.0.0.1:9090/targets` and `http://127.0.0.1:9090/alerts`)
* **Grafana UI:** `http://127.0.0.1:3000`
* **Alertmanager UI:** `http://127.0.0.1:9093`

## 3. Grafana Dashboard & PromQL Queries

Connect Grafana to Prometheus using internal Docker DNS (`http://prometheus:9090`) and populate the **Enterprise Linux Server Monitoring** dashboard (CPU, memory, disk utilization, available disk in `GiB`, network I/O, and uptime):

* **CPU Utilization (`%` non-idle):**
  ```promql
  100 * (1 - avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])))
  ```
* **Memory Utilization (`%` using `MemAvailable_bytes`):**
  ```promql
  100 * (1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)
  ```
* **Available Memory (bytes):**
  ```promql
  node_memory_MemAvailable_bytes
  ```
* **Disk Utilization (`%` on `/`, excluding pseudo-filesystems):**
  ```promql
  100 * (1 - node_filesystem_avail_bytes{mountpoint="/",fstype!~"tmpfs|overlay|squashfs"} / node_filesystem_size_bytes{mountpoint="/",fstype!~"tmpfs|overlay|squashfs"})
  ```
* **Available Disk Space (set unit to `GiB`):**
  ```promql
  node_filesystem_avail_bytes{mountpoint="/",fstype!~"tmpfs|overlay|squashfs"}
  ```
* **Incoming / Outgoing Network Traffic (bytes/s, excluding `lo`):**
  ```promql
  rate(node_network_receive_bytes_total{device!="lo"}[5m])
  rate(node_network_transmit_bytes_total{device!="lo"}[5m])
  ```
* **Server Uptime (seconds):**
  ```promql
  node_time_seconds - node_boot_time_seconds
  ```

## 4. Alerting Rules & Alertmanager Routing

Alerts transition `Inactive -> Pending -> Firing` once thresholds hold for their configured `for` duration and resolve automatically (`send_resolved: true`) when cleared.

### 4.1 Alert Summary

| Alert | Condition / Expression | Duration | Severity |
| :--- | :--- | :--- | :--- |
| `HighCPUUtilization` | CPU utilization `> 85%` | `5m` | Warning |
| `HighMemoryUtilization` | Memory utilization `> 85%` | `5m` | Warning |
| `HighDiskUtilization` | Root filesystem usage `> 80%` | `5m` | Warning |
| `HighNetworkReceive` | Incoming network traffic `> 10 MiB/s` | `5m` | Warning |
| `HighNetworkTransmit` | Outgoing network traffic `> 10 MiB/s` | `5m` | Warning |
| `NodeExporterDown` | `up{job="enterprise-linux-server"} == 0` | `2m` | Critical |
| `PrometheusTargetMissing` | `absent(up{job="enterprise-linux-server"})` | `2m` | Critical |
| `PrometheusTargetDown` | `up{job="prometheus"} == 0` | `2m` | Critical |
| `PrometheusScrapeFailures` | `increase(prometheus_target_scrapes_exceeded_sample_limit_total[5m]) > 0` | `2m` | Warning |

> **Self-Monitoring Caveat:** If the entire Prometheus container stops, it cannot evaluate rules or send alerts; `PrometheusTargetDown` catches scrape-target failures while Prometheus itself is still running.

### 4.2 Alertmanager SMTP, Grouping & Routing

Alertmanager routes notifications to `email-alerts` over Gmail SMTP (`smtp.gmail.com:587` with TLS), reading the password from a mounted secret file (`/etc/alertmanager/secrets/smtp_password`) and grouping by `alertname`, `instance`, and `severity`:

* **Critical routing:** `group_wait: 10s`, `repeat_interval: 1h`
* **Warning routing:** `group_wait: 30s`, `repeat_interval: 4h`
* **Default grouping:** `group_interval: 5m`, `repeat_interval: 4h`, `send_resolved: true`

Validate syntax and test route resolution with `amtool`:

```bash
docker run --rm --entrypoint amtool \
  -v "$PWD/monitoring/alertmanager:/etc/alertmanager:ro" \
  prom/alertmanager:latest \
  check-config /etc/alertmanager/alertmanager.yml

docker exec enterprise-alertmanager amtool config routes test \
  --config.file=/etc/alertmanager/alertmanager.yml severity=critical

docker exec enterprise-alertmanager amtool config routes test \
  --config.file=/etc/alertmanager/alertmanager.yml severity=warning
```

## 5. Alert Testing, Secret Hygiene & Triage

### 5.1 End-to-End Alert Validation

Verify both firing and resolved Gmail notifications using controlled tests, then restore baseline settings immediately:

* **CPU Alert:** Temporarily lower the threshold, generate load with `stress-ng`, confirm `Pending -> Firing` email delivery, and restore the `85%` threshold.
* **Node Exporter Failure:** Stop `node_exporter` (`sudo systemctl stop node_exporter`), verify `NodeExporterDown` fires, start it again (`sudo systemctl start node_exporter`), and confirm target `UP` + resolved email.
* **Missing Target & Self-Monitoring:** Temporarily remove the EC2 scrape job (testing `PrometheusTargetMissing`) or change Prometheus's self-scrape port (testing `PrometheusTargetDown`), restore config/port, and reload Prometheus.

### 5.2 Secret Hygiene & Pre-Commit Checks

Keep `.env`, `monitoring/grafana/.env`, `monitoring/alertmanager/secrets/`, and `monitoring/prometheus/prometheus.yml.backup` out of Git via `.gitignore`, and never commit private keys or SMTP credentials (if any secret was ever committed to Git history, rotate it and scrub history separately):

```bash
git status --short
git check-ignore -v monitoring/grafana/.env monitoring/alertmanager/secrets/smtp_password
git ls-files monitoring/grafana/.env monitoring/alertmanager/secrets/smtp_password
```

### 5.3 Quick Triage & Verification Checklist

* **Node Exporter target `DOWN`:** Check `systemctl status node_exporter`, port `9100`, and EC2 Security Group `/32` rule.
* **Prometheus config/rule or target error:** Run `promtool check config` / `promtool check rules`, inspect `http://127.0.0.1:9090/targets`, and reload.
* **Grafana / Alertmanager issue:** Verify Grafana datasource is `http://prometheus:9090`, check `/api/health` and `/-/healthy`, inspect `docker logs enterprise-alertmanager` / `enterprise-grafana`, and check secret file permissions.
* **Post-change sign-off:** Confirm `node_exporter` is `active`, all three Docker containers are `Up (healthy)` on `127.0.0.1`, `amtool` routes to `email-alerts`, firing/resolved emails arrive, and `.gitignore` checks pass.