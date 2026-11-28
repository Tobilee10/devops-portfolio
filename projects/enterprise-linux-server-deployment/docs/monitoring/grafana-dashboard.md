# Grafana Dashboard and Visualization Guide

This guide covers configuring and validating the Grafana dashboard for the **Enterprise Linux Server Monitoring** stack (`enterprise-grafana` bound to `127.0.0.1:3000`, querying Prometheus at `http://prometheus:9090`).

For base server setup, Node Exporter, and stack deployment, see [deployment.md](deployment.md), [docs/monitoring/deployment-guide.md](docs/monitoring/deployment-guide.md), and [docs/monitoring/prometheus-configuration.md](docs/monitoring/prometheus-configuration.md).

## 1. Repository Setup & Environment Configuration

Clone the repository and configure Grafana's environment file (excluded from Git via `.gitignore`):

```bash
git clone <YOUR_REPOSITORY_URL>
cd <REPOSITORY_DIRECTORY>/monitoring/grafana
cp .env.example .env
chmod 600 .env
```

Set `GF_SECURITY_ADMIN_PASSWORD` (and any other required admin settings) inside `monitoring/grafana/.env`, then recreate the `grafana` service if already running:

```bash
cd <REPOSITORY_DIRECTORY>
docker compose -f monitoring/docker-compose.yml up -d --force-recreate grafana
docker compose -f monitoring/docker-compose.yml ps
curl -s http://localhost:3000/api/health
```
![grafana-health](../../screenshots/monitoring/grafana-health.png)

> **Security:** Keep `127.0.0.1:3000:3000` bound to localhost (use an SSH tunnel or VPN for remote access) and never commit `.env` or passwords to Git.

## 2. Prometheus Datasource

1. Sign in at `http://localhost:3000` with your admin credentials.
2. Go to **Connections → Data sources → Add data source → Prometheus**.
3. Set **Connection URL** to `http://prometheus:9090` (internal Docker Compose DNS) and click **Save & test**.
![data-source](../../screenshots/monitoring/data-surce.png)

## 3. Dashboard Panels & PromQL Queries

Create a dashboard named **`Enterprise Linux Server Monitoring`** with a sensible refresh interval and time range, then add the following panels:

| Panel | Type & Unit | PromQL Query |
| :--- | :--- | :--- |
| **CPU Utilization** | Time series \| Percent (`0–100`) | `100 * (1 - avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])))` |
| **Memory Utilization** | Time series \| Percent (`0–100`) | `100 * (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes))` |
| **Disk Utilization** | Time series \| Percent (`0–100`) | `100 * (1 - node_filesystem_avail_bytes{mountpoint="/",fstype!~"tmpfs|overlay|squashfs"} / node_filesystem_size_bytes{mountpoint="/",fstype!~"tmpfs|overlay|squashfs"})` |
| **Disk Available** | Time series or Stat \| Bytes (IEC) → `GiB` | `node_filesystem_avail_bytes{mountpoint="/",fstype!~"tmpfs|overlay|squashfs"}` |
| **Network Traffic (In / Out)** | Time series \| Bytes/sec (IEC) | In: `rate(node_network_receive_bytes_total{device!="lo"}[5m])`<br>Out: `rate(node_network_transmit_bytes_total{device!="lo"}[5m])` |
| **Server Uptime** | Stat or Time series \| Time → Duration | `node_time_seconds - node_boot_time_seconds` |

![cpu-visuals](../../screenshots/monitoring/cpu-visuals.png)
![memory-visuals](../../screenshots/monitoring/memory-visuals.png)
![disk-used-visuals](../../screenshots/monitoring/disk-used-visuals.png)
![avail-disk-visual](../../screenshots/monitoring/disk-avail-visuals.png)
![network-visual](../../screenshots/monitoring/network-vvisuals.png)
![server-uptime-visual](../../screenshots/monitoring/server-up-visuals.png)

### Key Query & Formatting Notes

* **Memory:** Uses `node_memory_MemAvailable_bytes` rather than `MemFree` to account for reclaimable cache/buffers.
* **Disk (`/`):** Filters out `tmpfs`, `overlay`, and `squashfs` so only the root filesystem is evaluated.
* **Network:** Excludes loopback (`device!="lo"`) and uses dynamic device legends such as `Receive - {{device}}` and `Transmit - {{device}}`.

## 4. Validation & Troubleshooting

1. Confirm targets are `UP` at `http://localhost:9090/targets` and verify every panel returns live data with matching units and clear legends.
2. **Troubleshooting:**
   * **Unreachable / No data:** Check `docker logs enterprise-grafana`, confirm `127.0.0.1:3000:3000`, verify `http://prometheus:9090` connectivity, and test PromQL queries directly in Prometheus (`http://localhost:9090`).
   * **Unexpected network or disk series:** Inspect raw `node_network_receive_bytes_total` (`device`) or `node_filesystem_*_bytes` (`mountpoint`, `fstype`) labels.

## 5. Persistence & Maintenance

Data persists in the `grafana_data` Docker volume across container recreations. Export dashboard JSON definitions into version control, back up `grafana_data` periodically alongside your config/alerting setup in [docs/monitoring/alerting-and-notifications.md](docs/monitoring/alerting-and-notifications.md), and keep credentials out of Git.