# Enterprise Linux Server Deployment – Server Assessment

Baseline technical assessment and post-implementation comparison record for the AWS EC2 Ubuntu server in **Enterprise Linux Server Deployment**, capturing system specifications, compute/storage/network health, service and access posture, and `.png` evidence before applying hardening, automation, monitoring, and observability controls.

For security controls, service operations, and observability details, see [Security Hardening](./security-hardening.md), [Monitoring README](./monitoring/README.md), and [Troubleshooting Guide](./troubleshooting.md).

## 1. Host Metadata & Baseline Scope

| Attribute | Recorded Value |
| :--- | :--- |
| **Server hostname** | `ip-10-0-1-121` |
| **Cloud provider** | AWS |
| **Instance ID** | `i-0641701fd5c30a11c` |
| **Instance type** | `t2.medium` |
| **AWS region** | `us-east-2` |
| **Operating system** | Ubuntu 26.04.1 LTS |
| **Kernel version** | `Linux 7.0.0-1014-aws` |
| **Private IP address** | `10.0.1.121` |
| **Public IP address** | `18.219.51.94` |
| **Assessment date** | `10-Nov-2026` |
| **Administrator** | `ubuntu` |

## 2. System, Compute, Memory & Storage Baseline

### 2.1 OS, Kernel, Hostname & CPU

Inspect distribution metadata, running kernel, hostname state, and CPU topology/count:

```bash
cat /etc/os-release
uname -r
hostnamectl
lscpu
nproc
```

![os-release](../screenshots/assessment/os-release.png)
![kernel-version](../screenshots/assessment/kernel-version.png)
![hostnamectl](../screenshots/assessment/hostnamectl.png)
![lscpu](../screenshots/assessment/lscpu.png)
![nproc](../screenshots/assessment/nproc.png)

### 2.2 Memory, Swap & Storage Layout

Check RAM/swap allocation alongside mounted filesystems, block devices, and partition layout:

```bash
free -h
swapon --show
df -h
lsblk
sudo fdisk -l
```

![memroy](../screenshots/assessment/memory.png)
![swapon](../screenshots/assessment/swapon.png)
![disk-size](../screenshots/assessment/disk-size.png)
![block-device](../screenshots/assessment/block-device.png)
![disk-partition](../screenshots/assessment/disk-partition.png)

## 3. Network, Users, SSH, Firewall, Services & Logs

### 3.1 Network & User Access

Verify network interfaces, routes, assigned addresses, outbound reachability (`ping -c 4 8.8.8.8`), and local user/sudo privileges (`whoami`, `id`, `getent group sudo`, `getent passwd` — avoiding unnecessary publication of sensitive account details):

```bash
ip addr
ip route
hostname -I
ping -c 4 8.8.8.8
whoami
id
getent group sudo
getent passwd
```

![network](../screenshots/assessment/network.png)
![user-management](../screenshots/assessment/user-management.png)

### 3.2 SSH, Firewall, Services, Load & Journal Logs

Inspect SSH daemon status/config/effective settings, UFW rules, active and failed `systemd` units, system load/uptime, and warning/SSH journal entries:

```bash
sudo systemctl status ssh --no-pager
sudo sshd -t
sudo sshd -T
sudo ufw status verbose
systemctl --type=service --state=running
sudo systemctl --failed
uptime
top -b -n 1 | head -20
sudo journalctl -p warning -n 50 --no-pager
sudo journalctl -u ssh -n 50 --no-pager
```

![ssh-status](../screenshots/assessment/ssh-status.png)
![ssh-config](../screenshots/assessment/sshd-configuration.png)
![ssh-setting](../screenshots/assessment/ssh-setting.png)
![firewall](../screenshots/assessment/firewall.png)
![service-running](../screenshots/assessment/service-running.png)
![failed-service](../screenshots/assessment/failed-service.png)
![uptime](../screenshots/assessment/uptime.png)
![journalctl-ssh](../screenshots/assessment/journalctl-ssh.png)

## 4. Baseline Findings & Post-Implementation Comparison

### 4.1 Initial Assessment Findings

| Area | Finding | Action Required |
| :--- | :--- | :--- |
| **Operating system** | Ubuntu 26.04.1 LTS | Verify OS release |
| **Kernel** | `7.0.0-1017-aws` (metadata table notes `Linux 7.0.0-1014-aws`) | Record and reconcile kernel version |
| **CPU** | `2` vCPUs | Review available resources |
| **Memory** | `3.8 GiB` total (`3.2 GiB` available, `603 MiB` used) | Review memory utilization |
| **Storage** | `28 GB` total (`2.6 GB` used, `26 GB` free) | Review disk usage |
| **Networking** | `enX0` `UP` (`10.0.1.121/24`); outbound & DNS OK; listening on `:22` (SSH), `:80` (HTTP) | Verify connectivity |
| **Users** | `ubuntu` and `sysadmin` (`sudo` enabled); `1` SSH key | Review privileges |
| **SSH** | Port `22`; `PermitRootLogin prohibit-password`; `PasswordAuthentication no`; active | Review access configuration |
| **Firewall** | UFW active (default deny incoming, allow outgoing); SSH (`22/tcp`) restricted; AWS SG aligned | Review firewall rules |
| **Services** | `24` running units (core OS, `ssh`, `ssm-agent`); `0` failed; no unnecessary daemons | Identify unnecessary services |
| **Logs** | `0` critical kernel/`systemd` errors; routine SSH probe noise in `auth.log` | Investigate warnings and errors |

### 4.2 Post-Implementation Comparison Matrix

Re-run baseline commands after completing hardening, automation, monitoring, and backup tasks to record actual post-change values:

| Area | Before Implementation | After Implementation |
| :--- | :--- | :--- |
| **Operating system** | Ubuntu 26.04.1 LTS | Ubuntu 26.04.1 LTS |
| **Kernel** | 7.0.0-1018-aws | 7.0.0-1018-aws |
| **CPU utilization** | Pending | Pending |
| **Memory utilization** | Pending | Pending |
| **Disk utilization** | Pending | Pending |
| **SSH security** | Pending | Pending |
| **Firewall** | Pending | Pending |
| **Running services** | Pending | Pending |
| **Monitoring** | successful | successful |
| **Backup** | Pending | Pending |

> **Baseline & Reproducibility Note:** Keep all recorded metrics and comparisons grounded in actual command output from the deployed host, and reconcile minor baseline details (such as the kernel version listed in the metadata table vs. initial findings) during post-implementation sign-off.


