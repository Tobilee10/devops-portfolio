function About() {
  return (
    <section className="about section" id="about">
      <div className="section-container">

        <div className="section-heading">
          <span className="section-label">GET TO KNOW ME</span>
          <h2>About <span>Me</span></h2>
          <p>A little about my engineering journey.</p>
        </div>

        <div className="about-content">
          <div className="about-text">
            <h3>
              I enjoy building systems that are reliable,
              secure and scalable.
            </h3>

            <p>
              I am a Linux System Administrator and DevOps
              Engineer focused on cloud infrastructure,
              automation, deployment and system reliability.
            </p>

            <p>
              My practical experience includes provisioning
              AWS infrastructure with Terraform, automating
              server configuration with Ansible, deploying
              applications on Linux servers, and implementing
              monitoring and alerting with Prometheus and Grafana.
            </p>

            <p>
              I enjoy understanding how systems work,
              troubleshooting technical challenges, and
              continuously improving my engineering skills
              through hands-on projects.
            </p>
          </div>

          <div className="about-highlights">
            <div className="highlight-card">
              <span>01</span>
              <h4>Infrastructure</h4>
              <p>Building and managing cloud infrastructure.</p>
            </div>

            <div className="highlight-card">
              <span>02</span>
              <h4>Automation</h4>
              <p>Reducing manual operations through automation.</p>
            </div>

            <div className="highlight-card">
              <span>03</span>
              <h4>Reliability</h4>
              <p>Securing, monitoring and troubleshooting systems.</p>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}

export default About;
