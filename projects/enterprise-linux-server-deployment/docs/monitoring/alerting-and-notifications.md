# Alerting and Notifications Guide

Operational guide for configuring, validating, testing, and troubleshooting Prometheus alert rules and Alertmanager email notifications in **Enterprise Linux Server Deployment**.

For stack topology and deployment steps, see [Monitoring README](./README.md), [Monitoring Architecture](./architecture.md), and [Monitoring Deployment Guide](./deployment-guide.md).

## 1. Alerting Architecture & Lifecycle

Host metrics collected by **Node Exporter** (`:9100`) on AWS EC2 are evaluated by **Prometheus** (`:9090`) against alert rules and forwarded to **Alertmanager** (`:9093`), which routes firing and resolved notifications over Gmail SMTP (`587` / TLS).

```text
AWS EC2 Ubuntu Server
        │
        ▼
Node Exporter (:9100)
        │
        ▼
Prometheus (:9090) ──► Evaluates alert rules
        │
        ├──► Firing / Resolved alerts ──► Alertmanager (:9093) ──► Gmail SMTP (:587) ──► Email Inbox
        │
        └──► UI & Rule Status: http://localhost:9090/rules & /alerts
```

### Alert States

* **`Inactive`:** Condition is false; no active alert exists.
* **`Pending`:** Condition is true, but the `for` duration has not elapsed yet.
* **`Firing`:** Condition stayed true for the full `for` duration; Prometheus forwards the alert to Alertmanager and sends a recovery notice once cleared (`send_resolved: true`).

## 2. Prometheus Alert Rules

Rule files live under `monitoring/prometheus/alerts/` on the host and mount into the container at `/etc/prometheus/alerts/` via `rule_files: ["/etc/prometheus/alerts/*.yml"]`:

* `availability-alerts.yml` — Node Exporter availability and missing targets
* `cpu-alerts.yml` — CPU utilization
* `disk-alerts.yml` — Filesystem and disk utilization
* `memory-alerts.yml` — Memory utilization
* `network-alerts.yml` — Incoming and outgoing network traffic
* `prometheus-alerts.yml` — Prometheus self-scrape targets and scrape sample limits

### Rule Structure & Baseline Thresholds

```yaml
groups:
  - name: cpu-alerts
    rules:
      - alert: HighCPUUtilization
        expr: |
          100 * (
            1 - avg by(instance) (
              rate(node_cpu_seconds_total{mode="idle"}[5m])
            )
          ) > 85
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: High CPU utilization detected
          description: CPU utilization has remained above 85% for five minutes.
```

| Alert | Baseline Condition | Duration | Severity |
| :--- | :--- | :--- | :--- |
| `HighCPUUtilization` | CPU utilization `> 85%` | `5m` | `warning` |
| `HighMemoryUtilization` | Memory utilization `> 85%` | `5m` | `warning` |
| `HighDiskUtilization` | Root disk utilization `> 80%` | `5m` | `warning` |
| `HighNetworkReceive` | Incoming traffic `> 10 MiB/s` | `5m` | `warning` |
| `HighNetworkTransmit` | Outgoing traffic `> 10 MiB/s` | `5m` | `warning` |
| `NodeExporterDown` | Managed target down (`up == 0`) | `2m` | `critical` |
| `PrometheusTargetMissing` | Managed target series absent | `2m` | `critical` |
| `PrometheusTargetDown` | Prometheus self-scrape target down | `2m` | `critical` |
| `PrometheusScrapeFailures` | Scrape sample-limit exceedance increases | `2m` | `warning` |

> **Operational Notes:** Treat these thresholds as starting baselines and tune them to your workload. `PrometheusScrapeFailures` tracks sample-limit exceedances rather than every scrape failure, and Prometheus cannot evaluate rules or send alerts if its process or the local workstation is offline.

### Validate Alert Rules

```bash
for file in monitoring/prometheus/alerts/*.yml; do
  echo "Checking: $file"
  docker exec enterprise-prometheus \
    promtool check rules "/etc/prometheus/alerts/$(basename "$file")" || break
done
```

## 3. Alertmanager Routing & Gmail SMTP

Alertmanager (`monitoring/alertmanager/alertmanager.yml`) receives alerts from Prometheus at `alertmanager:9093` and routes them to `email-alerts`:

```yaml
alerting:
  alertmanagers:
    - static_configs:
        - targets:
            - "alertmanager:9093"
```

```yaml
route:
  receiver: email-alerts
  group_by:
    - alertname
    - instance
    - severity
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  routes:
    - matchers:
        - severity="critical"
      receiver: email-alerts
      group_wait: 10s
      repeat_interval: 1h
    - matchers:
        - severity="warning"
      receiver: email-alerts
      group_wait: 30s
      repeat_interval: 4h

receivers:
  - name: "email-alerts"
    email_configs:
      - to: "YOUR_NOTIFICATION_EMAIL"
        send_resolved: true
```

### Gmail App Password & Secret Mount

1. Enable **2-Step Verification** in Google Account Security and generate a **16-character App Password** (do not use your regular account password).
2. Store it in `grafana/.env` under `GF_SMTP_PASSWORD`, then extract it to the mounted secret file with restrictive permissions:

**Follow this step to create your Gmail App Password:**
- Open Google Account Security on your phone
- Enable 2-setp Verification
- Search and Open App passwords
- Create a new app password
- Give it the name Grafana Monitoring
- Click create and copy the 16- character password generated
- Save it securly in .env under `GF_SMTP_PASSWORD`

```bash
cd monitoring
sed -n 's/^GF_SMTP_PASSWORD=//p' grafana/.env > alertmanager/secrets/smtp_password
sudo chown 65534:65534 alertmanager/secrets/smtp_password
sudo chmod 400 alertmanager/secrets/smtp_password
```

Reference it via `smtp_auth_password_file: /etc/alertmanager/secrets/smtp_password` over `smtp.gmail.com:587` with TLS enabled, and keep secret files and real recipient addresses out of Git.

### Validate Configuration & Routes

```bash
docker exec enterprise-alertmanager amtool check-config /etc/alertmanager/alertmanager.yml

docker exec enterprise-alertmanager amtool config routes test \
  --config.file=/etc/alertmanager/alertmanager.yml severity=critical

docker exec enterprise-alertmanager amtool config routes test \
  --config.file=/etc/alertmanager/alertmanager.yml severity=warning
```

## 4. End-to-End Alert Testing & Troubleshooting

### Controlled Notification Test

1. Confirm Prometheus reaches Alertmanager and rules are loaded (`http://localhost:9090/rules`).
2. Trigger a controlled test condition (or temporary test threshold) without overloading production capacity, and watch `Pending -> Firing` in Prometheus (`http://localhost:9090/alerts`) and Alertmanager (`http://localhost:9093`).
3. Verify the **firing** email arrives, then clear the test condition and confirm the **resolved** email arrives.
   
 ![stop-node-exporter](../../screenshots/monitoring/node-down.png)
![mail-receive](../../screenshots/monitoring/mail.png)
![node-up](../../screenshots/monitoring/node-up.png)

### Quick Triage Matrix

| Symptom | Primary Checks |
| :--- | :--- |
| **Alert stuck in `Pending`** | Confirm `for` duration has elapsed, target metric exists, and expression stays true across evaluations. |
| **`Firing` in Prometheus, no email** | Inspect `http://localhost:9093`, label matchers (`severity`), `docker logs enterprise-alertmanager`, SMTP/TLS settings, `smtp_password` permissions/mount, and Spam/Junk. |
| **Alertmanager restarting** | Run `amtool check-config` and check `docker logs enterprise-alertmanager` plus volume/file mounts. |
| **Prometheus not firing alerts** | Run `promtool check rules`, verify PromQL values, check `alertmanager:9093` reachability, and inspect `docker logs enterprise-prometheus`. |

### Limitations & Roadmap

Because this stack runs on a single local workstation using Gmail SMTP, continuous alerting depends on workstation uptime and network connectivity, and there is no external dead-man's-switch if the host or Prometheus goes down. Future improvements include hosting on an always-on server with external availability checks, automated backups of configs and volumes, application metrics, and additional notification channels.