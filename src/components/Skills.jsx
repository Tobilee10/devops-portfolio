const skillGroups = [
  {
    title: "Linux & System Administration",
    description: "Server management and administration",
    skills: [
      "Ubuntu Linux",
      "Bash Scripting",
      "SSH",
      "Nginx",
      "Systemd",
      "User Management",
      "File Permissions",
      "UFW",
      "Fail2Ban",
      "Log Management",
      "Backup & Recovery"
    ]
  },
  {
    title: "Cloud Platforms",
    description: "Cloud infrastructure and services",
    skills: [
      "AWS EC2",
      "AWS VPC",
      "AWS IAM",
      "AWS S3",
      "AWS RDS",
      "Load Balancers",
      "Auto Scaling",
      "Azure VMs",
      "Azure VNet",
      "Azure NSG"
    ]
  },
  {
    title: "Infrastructure as Code & Automation",
    description: "Infrastructure provisioning and configuration",
    skills: [
      "Terraform",
      "Terraform Modules",
      "Remote State",
      "Ansible",
      "Ansible Roles",
      "Dynamic Inventory",
      "Bash Automation"
    ]
  },
  {
    title: "Containers & Orchestration",
    description: "Application containerization and orchestration",
    skills: [
      "Docker",
      "Docker Compose",
      "Kubernetes",
      "Amazon EKS",
      "Kind"
    ]
  },
  {
    title: "CI/CD & Version Control",
    description: "Automated software delivery workflows",
    skills: [
      "Git",
      "GitHub",
      "GitHub Actions",
      "Jenkins",
      "Azure DevOps"
    ]
  },
  {
    title: "Monitoring & Observability",
    description: "Infrastructure monitoring and alerting",
    skills: [
      "Prometheus",
      "Grafana",
      "Node Exporter",
      "Alertmanager",
      "Linux Monitoring",
      "Alert Configuration"
    ]
  }
];

function Skills() {
  return (
    <section className="skills section" id="skills">
      <div className="section-container">

        <div className="section-heading">
          <span className="section-label">MY TECHNICAL STACK</span>
          <h2>Technical <span>Skills</span></h2>
          <p>
            Technologies and tools I use to build,
            automate and manage infrastructure.
          </p>
        </div>

        <div className="skills-grid">
          {skillGroups.map((group, index) => (
            <div className="skill-card" key={group.title}>

              <span className="skill-number">
                0{index + 1}
              </span>

              <h3>{group.title}</h3>

              <p>{group.description}</p>

              <div className="skill-tags">
                {group.skills.map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>

            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

export default Skills;
