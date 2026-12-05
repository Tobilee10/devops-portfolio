const projects = [
  {
    number: "01",
    title: "Enterprise Linux Server Deployment",
    category: "Linux System Administration & Observability",
    description:
      "Deployed, secured and monitored an Ubuntu Linux server environment on AWS EC2 using Ansible automation, security hardening and infrastructure monitoring.",
    technologies: [
      "AWS EC2",
      "Ubuntu Linux",
      "Ansible",
      "Bash",
      "Nginx",
      "Fail2Ban",
      "Prometheus",
      "Grafana",
      "Docker Compose"
    ],
    features: [
      "SSH hardening and firewall configuration",
      "Ansible configuration management",
      "Automated backups and disk monitoring",
      "Prometheus and Grafana observability"
    ],
    github:
      "https://github.com/Tobilee10/DevOps-portfolio/tree/main/projects/enterprise-linux-server-deployment"
  },
  {
    number: "02",
    title: "Terraform & Ansible EpicBook",
    category: "AWS Cloud Infrastructure & Automation",
    description:
      "Designed and provisioned a two-tier AWS application architecture using Terraform for infrastructure provisioning and Ansible for application configuration and deployment.",
    technologies: [
      "AWS",
      "Terraform",
      "Ansible",
      "VPC",
      "EC2",
      "RDS MySQL",
      "Nginx",
      "Node.js",
      "PM2"
    ],
    features: [
      "Custom VPC and subnet architecture",
      "Public application and private database tiers",
      "Security Group-based database isolation",
      "Automated application deployment"
    ],
    github:
      "https://github.com/Tobilee10/DevOps-portfolio/tree/main/projects/terraform-ansible-epicbook"
  }
];

function Projects() {
  return (
    <section className="projects section" id="projects">
      <div className="section-container">

        <div className="section-heading">
          <span className="section-label">
            MY ENGINEERING WORK
          </span>

          <h2>
            Featured <span>Projects</span>
          </h2>

          <p>
            Practical engineering projects demonstrating
            infrastructure, automation, security and reliability.
          </p>
        </div>

        <div className="projects-grid">
          {projects.map((project) => (
            <article className="project-card" key={project.number}>

              <div className="project-top">
                <span className="project-number">
                  PROJECT {project.number}
                </span>

                <span className="project-icon">{"</>"}</span>
              </div>

              <span className="project-category">
                {project.category}
              </span>

              <h3>{project.title}</h3>

              <p className="project-description">
                {project.description}
              </p>

              <h4>Key Implementations</h4>

              <ul className="project-features">
                {project.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>

              <h4>Technology Stack</h4>

              <div className="project-tags">
                {project.technologies.map((technology) => (
                  <span key={technology}>
                    {technology}
                  </span>
                ))}
              </div>

              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                className="project-link"
              >
                Explore GitHub Repository ↗
              </a>

            </article>
          ))}
        </div>

      </div>
    </section>
  );
}

export default Projects;
