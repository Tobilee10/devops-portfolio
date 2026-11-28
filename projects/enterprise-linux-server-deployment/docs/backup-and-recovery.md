# Backup and Recovery Guide

This guide covers automated backups, SHA-256 integrity checks, cron scheduling, and safe recovery validation for the **Enterprise Linux Server Deployment** project.

For initial server setup, security controls, and monitoring integration, refer to [`../deployment-guide.md`](../deployment-guide.md), [`security-hardening.md`](security-hardening.md), and [`monitoring/deployment-guide.md`](monitoring/deployment-guide.md).

## 1. Repository & Script Setup

Clone the repository onto your local workstation and review the backup/monitoring scripts in `scripts/`:

```bash
git clone <YOUR_REPOSITORY_URL>
cd <REPOSITORY_DIRECTORY>
ls -l scripts/backup.sh scripts/disk-monitor.sh
```

Deployed paths on the managed Ubuntu EC2 server:

| Item | Path / Value |
| :--- | :--- |
| **Backup script** | `/usr/local/sbin/backup.sh` |
| **Backup destination** | `/var/backups/enterprise-linux-server` (`0700` dir, `0600` archives/checksums) |
| **Backup log** | `/var/log/enterprise-linux-server/backup.log` |
| **Archive & checksum** | `.tar.gz` archives + `SHA-256` checksum files |
| **Retention & schedule** | `7` days retention; daily at `02:00` via `root` crontab |
| **Backup sources** | `/etc`, `/var/www`, `/home` |

## 2. Manual Backup & Cron Scheduling

Run a manual backup and inspect generated archives:

```bash
sudo env \
  BACKUP_DIR=/var/backups/enterprise-linux-server \
  RETENTION_DAYS=7 \
  /usr/local/sbin/backup.sh

sudo ls -lh /var/backups/enterprise-linux-server/
```
![backup-file](../screenshots/deployment/backup-lsit.png)

Configure scheduled execution in `root`'s crontab (`sudo crontab -e`):

```cron
0 2 * * * umask 0027; BACKUP_DIR=/var/backups/enterprise-linux-server RETENTION_DAYS=7 /usr/local/sbin/backup.sh >> /var/log/enterprise-linux-server/backup.log 2>&1
*/15 * * * * umask 0027; THRESHOLD=80 /usr/local/sbin/disk-monitor.sh >> /var/log/enterprise-linux-server/disk-monitor.log 2>&1
```

Verify cron daemon status and recent execution records:

```bash
sudo systemctl status cron --no-pager
```
![cron-status](../screenshots/deployment/cron-status.png)
```bash
sudo grep CRON /var/log/syslog | grep backup.sh | tail -10
```
![cron-exec-record](../screenshots/deployment/cron-exec-record.png)


Inspect backup logs

```bash
sudo tail -n 40 /var/log/enterprise-linux-server/backup.log
```
![backup-log](../screenshots/deployment/backup.log.png)

Inspect disk-monitoring logs

```bash
sudo tail -n 40 /var/log/enterprise-linux-server/disk-monitor.log
```
![disk-monitor-log](../screenshots/deployment/disk-monitor-log.png)

## 3. Integrity Verification & Safe Recovery Test

List backup files

```bash
sudo ls -lh /var/backups/enterprise-linux-server/
```
![backup-list](../screenshots/deployment/backup-lsit.png)

Always verify the SHA-256 checksum and test restoration in an isolated temporary directory before touching live system files:
```bash
sudo sha256sum -c /var/backups/enterprise-linux-server/backup-YYYYMMDD_HHMMSS.tar.gz.sha256
```
![archive-backup](../screenshots/deployment/archive-backup.png)

### **Recovery Procedure**

Recovery should be performed carefully to avoid overwriting working system configurations.

### Step 1: Identify the backup archive

```bash
sudo ls -lh /var/backups/enterprise-linux-server/
```

### Step 2: Verify archive integrity

```bash
sudo sha256sum -c /var/backups/enterprise-linux-server/backup-YYYYMMDD_HHMMSS.tar.gz.sha256
```
![archive-backup](../screenshots/deployment/archive-backup.png)

### Step 3: Inspect archive contents

```bash
sudo tar -tzf /var/backups/enterprise-linux-server/backup-YYYYMMDD_HHMMSS.tar.gz | head -30
```
![inspect-archive](../screenshots/deployment/inspect-archive.png)

### Step 4: Create a temporary restoration directory

```bash
RESTORE_DIR=$(mktemp -d /tmp/enterprise-backup-restore.XXXXXX)

echo "$RESTORE_DIR"
```
![tempory-restore-dir](../screenshots/deployment/tempory-restore-dir.png)

### Step 5: Extract the archive

Replace the archive filename with the actual backup being restored.

```bash
sudo tar -xzpf /var/backups/enterprise-linux-server/backup-YYYYMMDD_HHMMSS.tar.gz -C "$RESTORE_DIR"
```

### Step 6: Inspect restored files

```bash
sudo find "$RESTORE_DIR" -type f | head -30
```
![inspect-restored](../screenshots/deployment/inspect-restored.png)

### Step 7: Compare restored configuration files

compare the restored crontab with the current system crontab:

```bash
sudo cmp -s /etc/crontab "$RESTORE_DIR/etc/crontab" && echo "PASS: Restored file matches original" || echo "FAIL: Files differ"
```
![compare-restored](../screenshots/deployment/compare-restored.png)

### Step 8: Clean up the temporary restoration directory

After completing the restoration test:

```bash
sudo rm -rf -- "$RESTORE_DIR"
```
> **Recovery Rule:** Never extract a full archive directly over a live filesystem without an approved recovery plan; restore only targeted files/services and validate service health afterward.

## 4. Troubleshooting & Production Next Steps

* **Troubleshooting:** If archives are missing or cron jobs fail, check `/var/log/enterprise-linux-server/backup.log`, `/var/log/enterprise-linux-server/disk-monitor.log`, `sudo systemctl status cron`, and ensure `umask` and variable assignments are valid. For broader diagnostics or incidents, see [`troubleshooting.md`](troubleshooting.md) and [`incident-response.md`](incident-response.md).
* **Production Enhancements:** Offload encrypted archives to off-server/cloud storage (such as Amazon S3), alert on failed or missed backup runs, define formal RPO/RTO targets, and test full application/service recovery alongside AWS EBS snapshots.