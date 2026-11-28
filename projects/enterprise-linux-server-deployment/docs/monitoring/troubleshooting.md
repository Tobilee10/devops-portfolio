# Monitoring System Troubleshooting Guide

Diagnostic workflows, validation commands, and remediation procedures for **Node Exporter**, **Prometheus**, **Grafana**, **Alertmanager**, and **Docker Compose** in **Enterprise Linux Server Deployment**.

For stack topology, deployment, and security controls, see [Monitoring README](./README.md), [Monitoring Architecture](./architecture.md), and [Monitoring Security](./security.md).

## 1. Triage Workflow & Quick Reference

Isolate the failing layer and change one variable at a time:

1. Identify the affected component and check service/container state.
2. Inspect logs and validate configuration syntax before reloading or restarting.
3. Verify network paths, firewall rules, and health endpoints, then confirm recovery.

| Component | Diagnostic Command / Endpoint | Primary Check |
| :--- | :--- | :--- |
| **Node Exporter** | `sudo systemctl status node_exporter --no-pager` | Service runtime state on EC2 |
| **Node Exporter** | `sudo journalctl -u node_exporter -n 50 --no-pager` | Recent daemon logs |
| **Prometheus** | `promtool check config /etc/prometheus/prometheus.yml` | Scrape and global config syntax |
| **Prometheus** | `http://localhost:9090/targets` & `/alerts` | Target scrape health and `Pending`/`Firing` states |
| **Grafana** | `docker logs enterprise-grafana` | Datasource, auth, or UI errors |
| **Alertmanager** | `amtool check-config /etc/alertmanager/alertmanager.yml` | Routing, receiver, and SMTP syntax |
| **Docker Compose** | `docker compose -f monitoring/docker-compose.yml ps` | Container status and health-check state |
| **All Containers** | `docker logs <CONTAINER_NAME>` | Container stdout/stderr logs |

## 2. Host & Network Layer (Node Exporter & Docker Compose)

### 2.1 Node Exporter Down or Unreachable

Inspect the `systemd` unit, binary, listening socket, and local endpoint on the EC2 server:

```bash
sudo systemctl status node_exporter --no-pager
sudo journalctl -u node_exporter -n 50 --no-pager
ls -l /usr/local/bin/node_exporter
sudo ss -tulnp | grep 9100
curl -sf http://localhost:9100/metrics | head -n 10
```

Restart and enable the unit if inactive:

```bash
sudo systemctl restart node_exporter && sudo systemctl enable node_exporter
```

If `http://localhost:9100/metrics` succeeds on EC2 but `curl http://<EC2_PUBLIC_IP>:9100/metrics` fails from the workstation, verify that the EC2 Security Group allows inbound TCP `9100` from your workstation's current `/32` public IP (and check VPC NACLs/route tables).

### 2.2 Docker Compose Unhealthy, Invalid Config, or Missing Data

```bash
# Validate Compose YAML syntax and inspect container health
docker compose -f monitoring/docker-compose.yml config -q
docker compose -f monitoring/docker-compose.yml ps
docker inspect --format='{{json .State.Health}}' enterprise-prometheus

# Verify local loopback health endpoints (127.0.0.1)
curl -sf http://localhost:9090/-/healthy
curl -sf http://localhost:9093/-/healthy
curl -sf http://localhost:3000/api/health
```

> **Volume Preservation Warning:** Check persistent volumes with `docker volume ls` (`prometheus_data`, `alertmanager_data`, `grafana_data`). Never run `docker compose down -v` unless you intentionally want to wipe stored metrics and dashboards.

## 3. Prometheus & Alert Rules

### 3.1 Container Restarting or Reload Failing

Inspect container logs and validate `prometheus.yml` (use a temporary container if Prometheus is in a restart loop):

```bash
docker logs enterprise-prometheus

docker run --rm --entrypoint promtool \
  -v "$PWD/monitoring/prometheus:/etc/prometheus:ro" \
  prom/prometheus:latest \
  check config /etc/prometheus/prometheus.yml
```

Once valid, hot-reload Prometheus (requires `--web.enable-lifecycle`, otherwise restart the container):

```bash
docker exec enterprise-prometheus wget -qO- --post-data='' http://localhost:9090/-/reload
```

### 3.2 Target `DOWN`, Missing Metrics, or Unfired Alerts

* **Target `DOWN` / No metrics:** Inspect the **Error** column at `http://localhost:9090/targets`, verify `<EC2_PUBLIC_IP>:9100` in `monitoring/prometheus/prometheus.yml`, query `up` and `node_cpu_seconds_total` at `http://localhost:9090`, and check host clock sync (`timedatectl`).
* **Alert stuck in `Pending` or never firing:** Confirm `rule_files` points to `/etc/prometheus/alerts/*.yml`, test the PromQL expression directly in Prometheus, verify the `for:` duration has elapsed, and validate all mounted rule files:

```bash
for file in monitoring/prometheus/alerts/*.yml; do
  docker exec enterprise-prometheus \
    promtool check rules "/etc/prometheus/alerts/$(basename "$file")" || break
done
```

## 4. Grafana Visualization

* **Grafana inaccessible:** Confirm `enterprise-grafana` is `Up`, port `3000` binds to `127.0.0.1`, and `http://localhost:3000/api/health` responds.
* **Cannot connect to Prometheus:** Under **Connections -> Data sources -> Prometheus**, set the URL to `http://prometheus:9090` (not `localhost:9090`, which resolves to the Grafana container itself) and click **Save & test**.
* **Panels show `No data`:** Verify datasource health, confirm targets are `UP` at `http://localhost:9090/targets`, check the dashboard time picker in the top-right corner, and run the panel's PromQL query directly in Prometheus.

## 5. Alertmanager & Gmail SMTP

### 5.1 Container Restarting or Routes Not Matching

Validate configuration syntax and test `critical` and `warning` label routing with `amtool`:

```bash
docker logs enterprise-alertmanager

docker run --rm --entrypoint amtool \
  -v "$PWD/monitoring/alertmanager:/etc/alertmanager:ro" \
  prom/alertmanager:latest \
  check-config /etc/alertmanager/alertmanager.yml

docker exec enterprise-alertmanager amtool config routes test \
  --config.file=/etc/alertmanager/alertmanager.yml severity=critical

docker exec enterprise-alertmanager amtool config routes test \
  --config.file=/etc/alertmanager/alertmanager.yml severity=warning
```

Confirm `monitoring/prometheus/prometheus.yml` points `alerting.alertmanagers` to `alertmanager:9093` on the same Docker network.

### 5.2 Emails Not Delivered

Check `docker logs enterprise-alertmanager` for SMTP errors and verify:

* `smtp.gmail.com:587` with `smtp_require_tls: true` and a valid **Gmail App Password** (not your main account password).
* `monitoring/alertmanager/secrets/smtp_password` exists, is mounted into the container, and has readable permissions (`ls -l monitoring/alertmanager/secrets/`).
* The recipient `to:` address in `alertmanager.yml` is accurate and messages are not in Spam/Junk.