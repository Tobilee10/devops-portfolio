# Monitoring Infrastructure Security Guide

Security specification and operational controls for the monitoring stack in **Enterprise Linux Server Deployment**, covering the AWS EC2 **Node Exporter** host, local Docker Compose **Prometheus**, **Grafana**, and **Alertmanager** services, credential isolation, and Git hygiene.

For stack topology and deployment procedures, see [Monitoring README](./README.md), [Monitoring Architecture](./architecture.md), and [Monitoring Deployment Guide](./deployment-guide.md).

## 1. Layered Security Controls

Telemetry and management interfaces expose sensitive host and routing state. Controls are applied across six layers:

1. **Linux host:** Non-login `node_exporter` account and `systemd` process sandboxing.
2. **Network access:** `/32` source IP filtering on AWS Security Groups and loopback-only (`127.0.0.1`) port bindings.
3. **Container runtime:** Trusted images, read-only mounts, health checks, and restricted Docker daemon access.
4. **Credentials & secrets:** Externalized `.env` files and mounted secret files with strict permissions.
5. **Service access:** Loopback-bound UIs (`9090`, `3000`, `9093`), encrypted tunnels/VPNs for remote access, and least-privilege Grafana accounts.
6. **Repository hygiene:** `.gitignore` exclusions, `.example` templates, and pre-commit / Git history checks.

## 2. Host, Network & Service Access

### 2.1 Node Exporter on AWS EC2

Create a dedicated non-login system account (`node_exporter`) and harden the `systemd` unit:

```bash
sudo useradd \
  --system \
  --no-create-home \
  --shell /usr/sbin/nologin \
  node_exporter
```

```ini
NoNewPrivileges=true
ProtectSystem=full
ProtectHome=true
PrivateTmp=true
```

Restrict inbound TCP port `9100` in the EC2 Security Group strictly to your monitoring workstation's `/32` IP—never expose port `9100` to `0.0.0.0/0`:

```text
Protocol: TCP
Port:     9100
Source:   YOUR_TRUSTED_PUBLIC_IP/32
```

Verify the `systemd` service and unit configuration:

```bash
sudo systemctl status node_exporter --no-pager
sudo systemctl cat node_exporter
```

### 2.2 Local Monitoring Stack & Port Bindings

Bind Prometheus, Grafana, and Alertmanager host ports to `127.0.0.1` (`localhost`) in Docker Compose so web UIs and APIs are not exposed on external interfaces:

| Service | Port | Host Binding | Access Hygiene |
| :--- | ---: | :--- | :--- |
| **Prometheus** | `9090` | `127.0.0.1:9090:9090` | Use SSH tunnel, VPN, or authenticated reverse proxy remotely |
| **Grafana** | `3000` | `127.0.0.1:3000:3000` | Strong unique admin password, least-privilege roles, HTTPS for remote access |
| **Alertmanager** | `9093` | `127.0.0.1:9093:9093` | Keep off untrusted networks; use encrypted tunnel/VPN remotely |

Avoid `--privileged` mode, mount config and secret files read-only where appropriate, use named volumes for persistent state, and restrict Docker daemon access to trusted administrators. Verify running containers and bindings:

```bash
docker ps
docker ps --format "table {{.Names}}\t{{.Ports}}"
```
![seecret-docker-ps](../../screenshots/monitoring/secret-docker-ps.png)

## 3. Secrets & Git Hygiene

Store Grafana credentials in `monitoring/grafana/.env` and reference the Gmail App Password via a mounted secret file in `monitoring/alertmanager/alertmanager.yml` rather than placing secrets inline or in public docs:

```yaml
smtp_auth_password_file: /etc/alertmanager/secrets/smtp_password
```

Inspect and lock down secret file permissions so the container user can read it while other local users cannot:

```bash
ls -l monitoring/alertmanager/secrets/
chmod 400 monitoring/alertmanager/secrets/smtp_password
```

![secret-password](../../screenshots/monitoring/secret-passwod.png)

Exclude sensitive files and local backups via `.gitignore` (keeping `.example` templates in Git):

```gitignore
.env
.env.*
!.env.example
monitoring/grafana/.env
monitoring/alertmanager/secrets/
monitoring/prometheus/prometheus.yml.backup
```

Verify ignore rules and confirm neither file is tracked (`git ls-files` should return empty):

```bash
git check-ignore -v monitoring/grafana/.env
git check-ignore -v monitoring/alertmanager/secrets/smtp_password

git ls-files monitoring/grafana/.env
git ls-files monitoring/alertmanager/secrets/smtp_password
```

> **Credential & History Warning:** Use a Gmail App Password rather than your main Google account password, and rotate exposed credentials immediately. `.gitignore` does not remove previously committed secrets from Git history—scrub history separately before publishing if a secret was ever committed.

## 4. Verification Checklist, Limitations & Roadmap

* **Verification checklist:** Confirm `node_exporter` runs under a non-login user with `systemd` hardening; EC2 Security Group allows TCP `9100` only from `/32`; ports `9090`, `3000`, and `9093` bind to `127.0.0.1`; `.env` and `secrets/` are ignored and untracked; `smtp_password` permissions allow container read access; Docker daemon access is restricted; and no real credentials exist in docs or Git.
* **Limitations & future improvements:** Node Exporter uses unencrypted HTTP by default (relying here on `/32` SG filtering), and this stack is a lab/portfolio setup rather than a hardened enterprise platform. Future upgrades include TLS/auth on Node Exporter and HTTPS on remote UIs, a dedicated private host with centralized secrets and RBAC, pinned/scanned container images, encrypted off-host backups, and external availability monitoring.