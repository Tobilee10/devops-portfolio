# Troubleshooting Guide

Operational diagnostics and recovery procedures for the **Enterprise Linux Server Deployment** stack. For active security breaches or service outages, follow [`incident-response.md`](incident-response.md); for deeper monitoring stack diagnostics, see [`monitoring/troubleshooting.md`](monitoring/troubleshooting.md).

## 1. Repository & Diagnostic Triage Workflow

Clone or pull the latest playbooks and diagnostic scripts onto your workstation before investigating:

```bash
git clone https://github.com/tobilee10/enterprise-linux-server-deployment.git
cd enterprise-linux-server-deployment
```

**Triage Standard:** Capture logs and command outputs *before* modifying state → isolate the affected layer → apply **one controlled change at a time** → validate syntax (`sshd -t`, `nginx -t`, `promtool`) before reloading → verify recovery and preserve administrative access paths.

---

## 2. Access, Firewall & Security Controls

### 2.1 SSH Connection Failures
* **Symptoms:** Timeout, `Connection refused`, or `Permission denied (publickey)`.
* **Diagnostics:**
  ```bash
  # From workstation
  ssh -v -i ~/.ssh/enterprise-linux-server-key.pem ubuntu@<PUBLIC_IP>

  # On EC2 host (via fallback console/SSM)
  sudo systemctl status ssh --no-pager && sudo sshd -t && sudo ss -tlnp | grep ':22'
  ```
* **Resolution:** Ensure private key permissions are `chmod 400`, confirm EC2 public IP and username (`ubuntu`), verify AWS Security Group allows inbound TCP `22` from your `/32` IP, and enable SSH (`sudo systemctl enable --now ssh`).

### 2.2 UFW Firewall & Fail2ban Lockouts
* **Symptoms:** Blocked ports after rule changes, inactive jails, or legitimate admin IP banned.
* **Diagnostics:**
  ```bash
  sudo ufw status numbered && sudo ss -tulnp
  sudo fail2ban-client -t && sudo fail2ban-client status sshd
  sudo journalctl -u fail2ban -n 100 --no-pager
  ```
* **Resolution:** Restore explicit admin access (`sudo ufw allow from <ADMIN_IP>/32 to any port 22 proto tcp`) before tightening rules. Unban verified admin IPs with `sudo fail2ban-client set sshd unbanip <IP_ADDRESS>` and restart Fail2ban if jail configs changed.

### 2.3 File & Execution Permissions
* **Symptoms:** `Permission denied` running scripts or Ansible failing to write remote paths.
* **Diagnostics:** `id`, `namei -l <FILE_PATH>`, `sudo -l`
* **Resolution:** Fix ownership (`sudo chown <USER>:<GROUP> <PATH>`) or execution bits (`chmod +x scripts/<SCRIPT>.sh`). Never use `chmod 777`.

---

## 3. System Services, Web Tier & Package Management

### 3.1 `systemd` Service & Nginx Failures
* **Symptoms:** Failed unit states, HTTP `502`/`503` errors, or failed config tests.
* **Diagnostics:**
  ```bash
  sudo systemctl --failed
  sudo systemctl status <SERVICE_NAME> --no-pager
  sudo journalctl -u <SERVICE_NAME> -n 100 --no-pager
  sudo nginx -t && sudo ss -tlnp | grep -E ':80|:443' && curl -I http://localhost
  ```
* **Resolution:** Fix syntax or upstream port mismatches, validate with `sudo nginx -t`, and reload (`sudo systemctl reload nginx`) rather than hard-restarting when possible.

### 3.2 `apt` & Package Dependency Errors
* **Symptoms:** Repository fetch errors, broken dependencies, or low-space errors.
* **Diagnostics:** `sudo apt update`, `df -h`, `apt-cache policy <PACKAGE_NAME>`
* **Resolution:** Verify outbound DNS/network access and free disk space, then repair interrupted installs with `sudo apt --fix-broken install`.

---

## 4. Resource Exhaustion (Disk, Memory, CPU)

| Resource | Diagnostic Commands | Primary Causes & Safe Remediation |
| :--- | :--- | :--- |
| **Disk / Inodes** | `df -h`, `df -i`, `lsblk`, `sudo du -xhd1 /var 2>/dev/null \| sort -h`, `sudo journalctl --disk-usage` | Clear `apt` cache (`sudo apt clean`), enforce journal size limits, verify backup retention (`7` days), and inspect `/var/log`. Never delete active data unverified. |
| **Memory / OOM** | `free -h`, `ps aux --sort=-%mem \| head`, `sudo journalctl -k \| grep -iE 'oom\|killed process'` | Identify leaking or oversized processes, review service logs, restart misbehaving workers, or resize the EC2 instance if workload demand is sustained. |
| **CPU / Load** | `uptime`, `lscpu`, `ps aux --sort=-%cpu \| head` | Check runaway cron jobs or background tasks, inspect application logs, optimize/restart offending services, or scale compute capacity. |

---

## 5. Automation & Networking

### 5.1 Ansible Connectivity & Privilege Escalation
* **Diagnostics:**
  ```bash
  ansible linux_servers -i ansible/inventory/hosts.ini -m ping -vvv
  cat ansible/inventory/hosts.ini && ansible --version
  ```
* **Resolution:** Verify raw SSH connectivity first, confirm inventory IP, private key path, Python 3 availability on EC2, and `become` / `sudo` permissions.

### 5.2 Network & DNS Diagnostics
* **Diagnostics:** `ip address`, `ip route`, `getent hosts example.com`, `nc -vz <HOST> <PORT>`
* **Resolution:** Validate routing, DNS resolution, listening sockets, UFW rules, and AWS Security Groups. *(Note: ICMP `ping` is often blocked by Security Groups even when TCP ports are healthy—prefer `nc -vz`.)*

---

## 6. Monitoring & Docker Compose Stack

For deep-dive observability runbooks, refer to [`monitoring/troubleshooting.md`](monitoring/troubleshooting.md).

| Component | Key Diagnostics | Common Fix |
| :--- | :--- | :--- |
| **Node Exporter (EC2)** | `sudo systemctl status node_exporter --no-pager`, `curl -f http://localhost:9100/metrics` | Restart service (`sudo systemctl restart node_exporter`) and verify Security Group restricts TCP `9100` to workstation `/32` IP. |
| **Prometheus (Local)** | `docker exec enterprise-prometheus promtool check config /etc/prometheus/prometheus.yml` | Fix YAML/target IP errors, reload via `/-/reload`, and confirm targets at `http://localhost:9090/targets`. |
| **Grafana (Local)** | `curl -f http://localhost:3000/api/health`, `docker logs enterprise-grafana --tail 100` | Ensure datasource URL points to internal Compose DNS `http://prometheus:9090` and check panel time ranges. |
| **Alertmanager (Local)** | `curl -f http://localhost:9093/-/healthy`, `docker logs enterprise-alertmanager --tail 100` | Verify `alertmanager:9093` in `prometheus.yml` and validate mounted SMTP credentials (never commit secrets). |
| **Docker Compose** | `docker compose -f monitoring/docker-compose.yml ps`, `... config -q` | Recreate only the broken service (`up -d <service>`). **Never delete persistent Docker volumes** during triage. |
