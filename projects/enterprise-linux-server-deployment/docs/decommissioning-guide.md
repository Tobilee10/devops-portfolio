# EC2 Server Decommissioning Guide

Controlled procedure for retiring AWS EC2 and supporting project resources for the **Enterprise Linux Server Deployment** environment while preserving project evidence, local monitoring artifacts, and cost accountability.

For initial setup and architecture details, refer to [`../deployment-guide.md`](../deployment-guide.md), [`architecture.md`](architecture.md), and [`monitoring/deployment-guide.md`](monitoring/deployment-guide.md).

## 1. Repository & Pre-Cleanup Gate

Ensure your local repository and portfolio evidence are up to date before removing cloud resources:

```bash
git clone https://github.com/tobilee10/enterprise-linux-server-deployment.git
cd enterprise-linux-server-deployment
git status
```

**Do not proceed until all of the following are true:**

* Deployment, Ansible/Bash automation, backups, and monitoring tests are complete and documented.
* Screenshots and command outputs are saved under `screenshots/`, and configs/scripts are sanitized (no private keys, passwords, SMTP credentials, or exposed secrets).
* You have verified the actual AWS region, resource IDs, and ownership so shared or unrelated resources are never touched.

## 2. Decommission Workflow

### Step 1: Detach EC2 Target from Local Monitoring

Update `monitoring/prometheus/prometheus.yml` to remove the retired EC2 target (`<PUBLIC_IP>:9100`) and review EC2-specific alert rules (`NodeExporterDown`, `PrometheusTargetMissing`, and host resource alerts). Keep self-monitoring rules and preserve the local Docker Compose stack, Grafana dashboards, and persistent volumes as portfolio evidence:

```bash
docker compose -f monitoring/docker-compose.yml exec prometheus \
  promtool check config /etc/prometheus/prometheus.yml

docker compose -f monitoring/docker-compose.yml exec prometheus \
  promtool check rules /etc/prometheus/alerts/*.yml

curl -X POST http://localhost:9090/-/reload || \
  docker compose -f monitoring/docker-compose.yml restart prometheus
```

### Step 2: Terminate EC2 & Clean Up Dependent AWS Resources

1. **EC2 Instance:** In the AWS EC2 console for the verified region, select `enterprise-linux-server`, confirm its instance ID, and **Terminate** it (`terminated` state).
2. **EBS Volumes & Snapshots:** Check **EC2 -> Volumes** and **EC2 -> Snapshots**; delete any orphaned or project-specific volumes/snapshots no longer needed so storage charges stop.
3. **Elastic IPs, Security Groups & Key Pairs:** Release any project-specific Elastic IP, delete unused project security groups (once no ENIs or rules reference them), and remove `enterprise-linux-server-key` from AWS if no longer needed *(deleting the AWS key pair does not remove local `.pem` files—clean up local keys securely if unused and never commit them to Git)*.
4. **Other Project Resources:** Review and remove any project-specific CloudWatch alarms/logs, ENIs, or extra resources while leaving shared resources untouched.

### Step 3: Final Audit & Cost Verification

Confirm no billable resources remain in the target region and check **AWS Billing and Cost Management** (noting billing updates can lag slightly):

| Resource | Target State |
| :--- | :--- |
| **EC2 Instance (`enterprise-linux-server`)** | `terminated` |
| **EBS Volumes & Snapshots** | Removed if project-only and unneeded |
| **Elastic IP & Security Groups** | Released / unused project groups deleted |
| **AWS Key Pair & Local `.pem`** | Removed from AWS; local copy handled safely |
| **Local Monitoring Stack & Repo** | Preserved (`monitoring/`, `screenshots/`, `docs/`) |

## 3. Decommissioning Record & Future Automation

Record the completed cleanup for your operational log:

| Field | Entry |
| :--- | :--- |
| **Instance ID & Region** | `i-0641701fd5c30a11c` / `us-east-2` |
| **Date & Final State** | `YYYY-MM-DD` — Terminated |
| **Remaining Billable Resources** | None / list any retained items |
| **Billing & Evidence Check** | Cost console checked; `screenshots/` & docs verified |

**Future Improvements:** Automate provisioning and teardown safely with **Terraform** (`terraform destroy` with explicit state/tag guardrails), enforce consistent cost-allocation tags, and add AWS cost/budget alerts.