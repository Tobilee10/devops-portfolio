# Enterprise Linux Server Deployment – Security Hardening Guide

Operational security hardening runbook for securing an Ubuntu Linux server hosted on AWS EC2 in **Enterprise Linux Server Deployment**, covering SSH hardening, UFW firewall controls, Fail2ban intrusion prevention, user and permission hygiene, OS updates, audit logging, AWS controls, and backup/incident procedures.

For architecture and observability controls, see [Monitoring README](./monitoring/README.md), [Monitoring Security](./monitoring/security.md), and [Incident Response](./incident-response.md).

## 1. Security Architecture & Objectives

Hardening is applied across defense-in-depth layers using least privilege, restricted network access, secure defaults, continuous log review, and timely patching:

| Security Layer | Security Control | Purpose |
| :--- | :--- | :--- |
| **AWS Network** | Security Groups & EBS Encryption | Restrict network traffic and protect stored volume data |
| **Authentication** | SSH Keys & `sshd` Hardening | Enforce key-based login and disable weak authentication paths |
| **Access Control** | Linux Users, `sudo` & File Modes | Enforce least privilege and protect sensitive configs/keys |
| **Host Firewall** | UFW | Control inbound and outbound host traffic |
| **Intrusion Prevention** | Fail2ban | Temporarily ban repeated authentication failures |
| **System Maintenance** | APT Security Updates | Address known vulnerabilities and maintain stability |
| **Audit & Monitoring** | `systemd` Journal Logs | Track authentication, service, and warning events |
| **Recovery** | Backups & Incident Response | Support data integrity, recovery, and post-incident review |

## 2. SSH Security Hardening

### 2.1 Inspect & Configure `sshd`

Inspect active and syntax-checked SSH configuration before making edits:

```bash
sudo sshd -t
sudo sshd -T
```

![inspect-ssh](../screenshots/security/inspect-ssh.png)

Edit `/etc/ssh/sshd_config` (`sudo nano /etc/ssh/sshd_config`) with hardened authentication and forwarding settings:

```text
PermitRootLogin no
PubkeyAuthentication yes
PasswordAuthentication no
KbdInteractiveAuthentication no
MaxAuthTries 3
X11Forwarding no
AllowAgentForwarding no
AllowTcpForwarding no
ClientAliveInterval 300
ClientAliveCountMax 3
```

![ssh-config](../screenshots/security/ssh-config.png)

### 2.2 Validate, Reload & Verify Session

Validate syntax, reload `ssh`, and verify a new SSH login in a separate terminal before closing your existing session:

```bash
sudo sshd -t
sudo systemctl reload ssh
```

![validate-ssh](../screenshots/security/validate-ssh.png)

![second-terminal-login](../screenshots/security/second-terminal-login.png)

## 3. UFW Firewall Configuration

Inspect current UFW status, set safe default policies, and allow SSH from your approved administrator `/32` IP before enabling the firewall:

```bash
sudo ufw status verbose
```

![ufw-status](../screenshots/security/ufw-status.png)

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
```

![ufw-default](../screenshots/security/ufw-default.png)

```bash
sudo ufw allow from <ADMIN_IP>/32 to any port 22 proto tcp
```

![ssh-admin](../screenshots/security/allow-ssh-admin.png)

> **Operational Note:** Replace `<ADMIN_IP>` with your trusted public IP and update the rule before disconnecting if your IP changes. Keep AWS Security Groups and UFW aligned so unnecessary ports are never exposed.

Allow HTTP (`80/tcp`) when serving web traffic, then enable UFW and verify numbered rules:

```bash
sudo ufw allow 80/tcp
```

![web-traffic](../screenshots/security/web-traffic-allow.png)

```bash
sudo ufw enable
sudo ufw status numbered
```

![ufw-enable](../screenshots/security/ufw-enable.png)

## 4. Fail2ban Intrusion Prevention

Install Fail2ban and configure `/etc/fail2ban/jail.local` so package upgrades do not overwrite custom jail settings:

```bash
sudo apt update
sudo apt install -y fail2ban
```

![fail2ban-install](../screenshots/security/fail2ban-install.png)

```text
[DEFAULT]
bantime = 1h
findtime = 10m
maxretry = 5
backend = systemd

[sshd]
enabled = true
port = ssh
logpath = %(sshd_log)s
```

![fail2ban-config](../screenshots/security/fail2ban-config.png)

| Setting | Value | Purpose |
| :--- | :--- | :--- |
| `bantime` | `1h` | Ban duration for offending source IPs |
| `findtime` | `10m` | Window used to count repeated failed attempts |
| `maxretry` | `5` | Failed attempts allowed before triggering a ban |
| `backend` | `systemd` | Reads `systemd` journal entries |
| `enabled` | `true` | Activates the `sshd` jail |

Enable, start, and verify the Fail2ban service and `sshd` jail:

```bash
sudo systemctl enable --now fail2ban
sudo systemctl status fail2ban --no-pager
```

![enable-fail2ban](../screenshots/security/enable-fail2ban.png)

![status-fail2ban](../screenshots/security/status-fail2ban.png)

```bash
sudo fail2ban-client status
sudo fail2ban-client status sshd
```

![active-jail](../screenshots/security/active-jail.png)

![jail-list](../screenshots/security/jail-list.png)

To unban an IP or inspect daemon logs:

```bash
sudo fail2ban-client set sshd unbanip <IP_ADDRESS>
sudo journalctl -u fail2ban --no-pager
```

> **Fail2ban Caveat:** Fail2ban complements—rather than replaces—key-based SSH hardening, AWS Security Groups, and UFW. Avoid testing bans from your sole administrative session and verify trusted IP rules carefully.

## 5. Users, Permissions, OS Updates & Audit Logs

### 5.1 Administrative User & SSH File Modes

Audit current accounts and group memberships (`whoami`, `id`, `getent group sudo`, `getent passwd`), provision a dedicated `sysadmin` account with `sudo` access, and enforce strict permissions on `~/.ssh` and `authorized_keys`:

```bash
sudo useradd -m -s /bin/bash sysadmin
```

![useradd](../screenshots/security/useadd.png)

```bash
sudo usermod -aG sudo sysadmin
id sysadmin
```

![verify](../screenshots/security/verify-group.png)

```bash
chmod 700 ~/.ssh
chmod 600 ~/.ssh/authorized_keys
ls -ld ~/.ssh
ls -l ~/.ssh/authorized_keys
```

![verify-ownership](../screenshots/security/verify-ownership.png)

### 5.2 OS Patching & Journal Log Review

Refresh package metadata, review upgradable packages, apply updates, and inspect system, SSH, and Fail2ban logs:

```bash
sudo apt update
apt list --upgradable
sudo apt upgrade
```

![list-upgrades](../screenshots/security/list-upgarde.png)

```bash
sudo journalctl -p warning -n 50 --no-pager
```

![warning](../screenshots/security/journal-warning.png)

```bash
sudo journalctl -u ssh -n 50 --no-pager
```

![ssh-log](../screenshots/security/journal-ssh.png)

```bash
sudo journalctl -u fail2ban -n 50 --no-pager
```

![journal-fail2ban](../screenshots/security/journal-fail2ban.png)

## 6. AWS Controls, Backups, Incident Response & Verification

### 6.1 AWS Layer & Backup Hygiene

* **Security Groups & Encryption:** Restrict inbound SSH to approved administrator IPs, expose HTTP/HTTPS only when needed, keep monitoring ports off the public internet, remove stale rules, and enable encryption on the EC2 EBS volume (`../screenshots/security/ebs-encryption.png`).

![ebs-encryption](../screenshots/security/ebs-encryption.png)

* **IAM & Backups:** Apply least-privilege IAM roles/policies (avoiding shared access keys or static secrets in scripts), use AWS Systems Manager Session Manager where configured, protect backup destinations and permissions, encrypt backups where supported, and test restores regularly.

### 6.2 Incident Response & Verification Ledger

If suspicious activity occurs, contain affected accounts/IPs, review system and authentication logs, investigate root cause and blast radius, restore hardened configurations, verify service health, and record actions in [Incident Response](./incident-response.md).

| Security Control | Verification Method | Status |
| :--- | :--- | :--- |
| SSH key authentication | Test SSH login | Successful |
| Root SSH login disabled | Inspect effective SSH settings (`sshd -T`) | Successful |
| Password authentication disabled | Inspect effective SSH settings (`sshd -T`) | Successful |
| SSH access restricted | Review AWS Security Group and UFW | Successful |
| UFW enabled | `sudo ufw status verbose` | Successful |
| Fail2ban installed | `fail2ban-client --version` | Successful |
| SSH jail active | `fail2ban-client status sshd` | Successful |
| User privileges reviewed | `id` and `getent group sudo` | Successful |
| System updated | Review package updates | Successful |
| Logs reviewed | Inspect journal and authentication logs | Successful |
| EBS encryption enabled | Inspect EC2 volume settings | Successful |

| Date | Security Control | Action Taken | Verification Result |
| :--- | :--- | :--- | :--- |
| Pending | SSH hardening | Disabled root login & password auth | Successful |
| Pending | UFW firewall | Enabled firewall & restricted ports | Successful |
| Pending | Fail2ban | Configured SSH jail & activated monitoring | Successful |
| Pending | User management | Audited `sudo` privileges & user account | Successful |
| Pending | System updates | Applied latest security patches | Successful |

> **Scope Note:** These controls establish strong foundational Linux and AWS hardening for a portfolio/lab deployment and should be expanded with workload-specific threat modeling, compliance controls, and live deployment evidence.