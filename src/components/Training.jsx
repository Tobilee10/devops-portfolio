const training = [
  {
    number: "01",
    provider: "Udemy",
    title: "Terraform Ultimate Agentic AI DevOps with Claude Code",
    category: "Agentic AI & DevOps",
    description:
      "Practical training focused on using Claude Code and AI-assisted workflows in DevOps engineering."
  },
  {
    number: "02",
    provider: "Udemy",
    title: "DevOps for Beginners: Docker, K8S, AWS & Azure",
    category: "Cloud & DevOps",
    description:
      "Hands-on learning covering containerization, Kubernetes and cloud platforms."
  },
  {
    number: "03",
    provider: "Udemy",
    title: "Ultimate Terraform Bootcamp for Absolute Beginners",
    category: "Infrastructure as Code",
    description:
      "Learning Terraform fundamentals and infrastructure provisioning."
  },
  {
    number: "04",
    provider: "DMI Cohort 3",
    title: "DevOps & Cloud Engineering Training",
    category: "Professional Training",
    description:
      "Practical training covering Docker, Kubernetes, AWS, Azure and Agentic AI DevOps. Currently working on the final project.",
    status: "In Progress"
  }
];

function Training() {
  return (
    <section className="training section" id="training">
      <div className="section-container">
        <div className="section-heading">
          <span className="section-label">
            LEARNING &amp; DEVELOPMENT
          </span>
          <h2>
            Training &amp; <span>Professional Development</span>
          </h2>
          <p>
            Courses and practical training supporting my
            continuous growth in Linux, Cloud and DevOps.
          </p>
        </div>

        <div className="training-grid">
          {training.map((item) => (
            <article className="training-card" key={item.number}>
              <div className="training-top">
                <span>{item.provider}</span>
                <span>{item.number}</span>
              </div>

              <span className="training-category">
                {item.category}
              </span>

              <h3>{item.title}</h3>

              <p>{item.description}</p>

              <span className="completion-label">
                {item.status || "Course Completed"}
              </span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Training;
