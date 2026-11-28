# Prometheus Configuration and Operations Guide

This guide covers configuring, validating, and operating **Prometheus** (`enterprise-prometheus` bound to `127.0.0.1:9090`) to scrape **Node Exporter** on the managed AWS EC2 server and forward alerts to **Alertmanager**.

For initial server setup, Node Exporter installation, and overall stack deployment, see [deployment.md](deployment.md), [docs/monitoring/deployment-guide.md](docs/monitoring/deployment-guide.md), [docs/monitoring/grafana-dashboard.md](docs/monitoring/grafana-dashboard.md), and [docs/monitoring/alerting-and-notifications.md](docs/monitoring/alerting-and-notifications.md).

## 1. Repository Setup & Configuration Layout

Clone the repository and locate the Prometheus configuration files on your local monitoring workstation:

```bash
git clone <YOUR_REPOSITORY_URL>
cd <REPOSITORY_DIRECTORY>/monitoring/prometheus
```

Expected layout (mounted read-only into `enterprise-prometheus`):

* `monitoring/prometheus/prometheus.yml` → `/etc/prometheus/prometheus.yml`
* `monitoring/prometheus/alerts/*.yml` → `/etc/prometheus/alerts/*.yml` (`availability-alerts.yml`, `cpu-alerts.yml`, `disk-alerts.yml`, `memory-alerts.yml`, `network-alerts.yml`, `prometheus-alerts.yml`)

## 2. Prometheus Configuration (`prometheus.yml`)

Update `<EC2_PUBLIC_IP>` under the `enterprise-linux-server` job and ensure the EC2 Security Group allows inbound TCP `9100` strictly from `<WORKSTATION_PUBLIC_IP>/32` (never `0.0.0.0/0`):

```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

alerting:
  alertmanagers:
    - static_configs:
        - targets:
            - "alertmanager:9093"

rule_files:
  - "/etc/prometheus/alerts/*.yml"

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

* **`global`:** Scrapes targets and evaluates rules every `15s`.
* **`alerting`:** Sends firing/resolved alerts to `alertmanager:9093` over internal Docker DNS.
* **`scrape_configs`:** Monitors `localhost:9090` (self-monitoring) and `<EC2_PUBLIC_IP>:9100` (EC2 Node Exporter).

## 3. PromQL Queries & Alert Rules

### Key PromQL Queries

* **CPU Utilization (`%`):** `100 * (1 - avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])))`
![cpu-prom](../../screenshots/monitoring/cpu-prom.png)
* **Memory Utilization (`%`):** `100 * (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes))`
![avail-memory](../../screenshots/monitoring/avail-memory.png)
* **Root Disk Utilization (`%`):** `100 * (1 - node_filesystem_avail_bytes{mountpoint="/",fstype!~"tmpfs|overlay|squashfs"} / node_filesystem_size_bytes{mountpoint="/",fstype!~"tmpfs|overlay|squashfs"})`
![disk-util](../../screenshots/monitoring/[disk-util.png)
* **Root Disk Available (bytes, display as `GiB`):** `node_filesystem_avail_bytes{mountpoint="/",fstype!~"tmpfs|overlay|squashfs"}`
![avail-disk](../../screenshots/monitoring/avail-disk.png)
* **Network In / Out (bytes/s, excludes `lo`):** `rate(node_network_receive_bytes_total{device!="lo"}[5m])` and `rate(node_network_transmit_bytes_total{device!="lo"}[5m])`
![network-receive](../../screenshots/monitoring/network-receive.png)
![network-transmit](../../screenshots/monitoring/network-transmit.png)
* **Server Uptime (s):** `node_time_seconds - node_boot_time_seconds`
![server-uptime](../../screenshots/monitoring/server-uptime.png)

### Implemented Alert Rules

Alerts transition `Inactive` → `Pending` (for `for` duration) → `Firing` (and send resolved notifications when cleared):

| Alert | Condition | Duration | Severity |
| :--- | :--- | :--- | :--- |
| `HighCPUUtilization` | CPU utilization `> 85%` | `5m` | `warning` |
| `HighMemoryUtilization` | Memory utilization `> 85%` | `5m` | `warning` |
| `HighDiskUtilization` | Root disk utilization `> 80%` | `5m` | `warning` |
| `HighNetworkReceive` | Incoming traffic `> 10 MiB/s` | `5m` | `warning` |
| `HighNetworkTransmit` | Outgoing traffic `> 10 MiB/s` | `5m` | `warning` |
| `NodeExporterDown` | `up{job="enterprise-linux-server"} == 0` | `2m` | `critical` |
| `PrometheusTargetMissing` | `absent(up{job="enterprise-linux-server"})` | `2m` | `critical` |
| `PrometheusTargetDown` | `up{job="prometheus"} == 0` | `2m` | `critical` |
| `PrometheusScrapeFailures` | `increase(prometheus_target_scrapes_exceeded_sample_limit_total[5m]) > 0` | `2m` | `warning` |

## 4. Validation, Reload & Operations

Validate configuration syntax and all alert rule files before reloading:

```bash
cd enterprise-linux-server-deployment/monitoring

docker exec enterprise-prometheus \
  promtool check config /etc/prometheus/prometheus.yml

for file in monitoring/prometheus/alerts/*.yml; do
  docker exec enterprise-prometheus \
    promtool check rules "/etc/prometheus/alerts/$(basename "$file")"
done
```
![validate-alert](../../screenshots/monitoring/validate-alert.png)

Hot-reload configuration (requires `--web.enable-lifecycle`) and verify health, targets (`http://localhost:9090/targets`), and alerts (`http://localhost:9090/alerts`):

```bash
docker exec enterprise-prometheus \
  wget -qO- --post-data='' http://localhost:9090/-/reload

curl -s http://localhost:9090/-/healthy
docker logs --tail 50 enterprise-prometheus
```

## 5. Troubleshooting & Maintenance

* **Target `DOWN` / No data:** Check Node Exporter on EC2, verify the `/32` Security Group rule on TCP `9100`, and query `up` in Prometheus (`http://localhost:9090`).
* **Alert stuck `Pending` or not firing:** Inspect `for` duration and rule status at `/alerts`, or test the PromQL expression directly.
* **Reload fails:** Check `docker logs enterprise-prometheus` and re-run `promtool check config`.
* **Maintenance:** Pin explicit image tags in production, keep UIs bound to `127.0.0.1` (use SSH tunneling or VPN for remote access), back up config files and TSDB volume data, and note that an external monitor is needed if the Prometheus host itself goes offline.