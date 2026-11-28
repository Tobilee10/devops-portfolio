# Monitoring System Architecture

Architectural specification for the observability pipeline in **Enterprise Linux Server Deployment**, pairing a `systemd`-managed **Node Exporter** agent on AWS EC2 with a Docker Compose stack (**Prometheus**, **Grafana**, and **Alertmanager**) on a local Linux workstation.

For stack deployment and day-to-day operations, see [Monitoring README](./README.md) and [Monitoring Deployment Guide](./deployment-guide.md). For host and network controls, see [Monitoring Security](./security.md).

## 1. System Topology

The architecture separates metrics collection on the managed Ubuntu EC2 host from time-series storage, visualization, and alert routing on the local monitoring workstation:

```mermaid
flowchart TB
    subgraph AWS["AWS Cloud"]
        EC2["EC2 Ubuntu Managed Server"]
        SYSTEMD["systemd Service"]
        NE["Node Exporter :9100"]

        EC2 --> SYSTEMD
        SYSTEMD --> NE
    end

    subgraph LOCAL["Local Linux Monitoring Workstation"]
        subgraph DOCKER["Docker Compose Environment"]
            PROM["Prometheus :9090"]
            GRAF["Grafana :3000"]
            AM["Alertmanager :9093"]
        end
    end

    NE -->|"HTTP pull scrape (TCP 9100, /32 CIDR)"| PROM
    PROM -->|"PromQL queries (http://prometheus:9090)"| GRAF
    PROM -->|"Firing & resolved alerts (alertmanager:9093)"| AM
    AM -->|"Email alerts via SMTP TLS (TCP 587)"| EMAIL["Email Inbox"]

    ADMIN["Administrator"] --> GRAF
    ADMIN --> PROM
    ADMIN --> AM
```

| Component | Environment & Runtime | Port / Endpoint | Core Responsibility |
| :--- | :--- | :--- | :--- |
| **Node Exporter** | AWS EC2 (`systemd` service, dedicated user) | `9100` (`/metrics`) | Exposes host CPU, memory, filesystem, network, and uptime metrics |
| **Prometheus** | Local workstation (Docker Compose) | `127.0.0.1:9090` | Scrapes targets every `15s`, stores TSDB series, evaluates alert rules |
| **Grafana** | Local workstation (Docker Compose) | `127.0.0.1:3000` | Queries Prometheus via PromQL to render the **Enterprise Linux Server Monitoring** dashboard (CPU, memory, disk utilization, disk available, network traffic, server uptime) |
| **Alertmanager** | Local workstation (Docker Compose) | `127.0.0.1:9093` | Groups, deduplicates, and routes firing/resolved alerts to email |
| **Docker Compose** | Local workstation | Internal bridge DNS | Manages container lifecycles, read-only config/secret mounts, volumes, and health checks |

## 2. Data & Alerting Pipelines

### 2.1 Pull-Based Metrics Flow

Node Exporter exposes OS metrics over HTTP and never pushes data to Prometheus:

```text
Node Exporter (:9100) ──[HTTP Scrape / 15s]──> Prometheus (:9090) ──[PromQL]──> Grafana (:3000)
```

1. **Expose:** Node Exporter reads kernel and host counters on the EC2 server and serves them at `/metrics`.
2. **Scrape & Store:** Prometheus pulls `/metrics` every `15s` and appends samples to its local time-series database.
3. **Visualize:** Grafana queries `http://prometheus:9090` on dashboard load or refresh without connecting directly to Node Exporter.

### 2.2 Alert Evaluation & Notification Flow

Alert evaluation and notification delivery run independently of active Grafana sessions:

```text
Prometheus Rule Evaluation ──[Firing]──> Alertmanager ──[SMTP TLS :587]──> Email Inbox
                                              ▲
Prometheus Rule Evaluation ──[Resolved]───────┘
```

1. Prometheus evaluates alert rules against scraped time series and transitions matching alerts from `Pending` to `Firing` once their duration threshold holds.
2. Firing alerts are sent to `alertmanager:9093`, which groups related alerts and routes notifications by severity (`critical` uses shorter initial wait and repeat intervals than `warning`).
3. When conditions clear, Prometheus resolves the alert and Alertmanager sends a recovery notice (`send_resolved: true`).

## 3. Network & Storage Boundaries

### 3.1 Communication Paths & Bindings

| Path Type | Source | Destination | Protocol / Port | Security & Routing Boundary |
| :--- | :--- | :--- | :--- | :--- |
| **External scrape** | Local workstation | EC2 managed server | `TCP/HTTP` `9100` | EC2 Security Group allows inbound `9100` only from the workstation's `/32` public IP |
| **Outbound mail** | Alertmanager container | Gmail SMTP | `TCP/SMTP+TLS` `587` | Authenticates using password from a mounted secret file |
| **Internal bridge** | Prometheus / Grafana | `alertmanager:9093` / `http://prometheus:9090` | `TCP/HTTP` `9093` / `9090` | Resolved via internal Docker container DNS |
| **Admin UIs** | Local workstation | Prometheus, Grafana, Alertmanager | `TCP/HTTP` `9090`, `3000`, `9093` | Bound strictly to `127.0.0.1` (`localhost`); use an SSH tunnel or VPN for remote access |

### 3.2 Persistent Volumes & Secret Isolation

Named Docker volumes preserve state across container restarts and recreations:

* `prometheus_data`: Prometheus time-series database (TSDB).
* `alertmanager_data`: Alertmanager notification and silence state.
* `grafana_data`: Dashboards, data sources, and user preferences.

> **Backup & Secret Hygiene:** Named volumes do not replace off-host backups of configurations and data. Run Node Exporter under a non-login user with `systemd` hardening, store SMTP secrets in a mounted secret file rather than inline config, and exclude `.env` and secret files from Git via `.gitignore` (keeping `.example` templates in version control).

## 4. Operational Trade-Offs & Roadmap

This setup is built as a single-node portfolio and lab architecture rather than a production high-availability platform:

* **Workstation & process dependency:** Monitoring stops if the local workstation powers down or loses network reachability to AWS. Because Prometheus cannot evaluate rules or send alerts when its own process is down, self-monitoring only catches scrape failures while Prometheus is running.
* **Storage & alerting scope:** Local TSDB volumes and a single Gmail SMTP channel limit retention and redundancy; add an external dead-man's-switch, off-host volume backups, TLS/SSO for remote access, remote write storage (such as Thanos or VictoriaMetrics), Loki log aggregation, and Terraform/Ansible provisioning as future upgrades.