function Hero() {
  return (
    <section className="hero" id="home">
      <div className="hero-content">
        <span className="hero-label">
          LINUX SYSTEM ADMINISTRATOR &amp; DEVOPS ENGINEER
        </span>

        <h1>
          Building, Automating &amp; Securing
          <span> Cloud Infrastructure.</span>
        </h1>

        <p className="hero-description">
          I am a Linux System Administrator and DevOps Engineer
          passionate about building reliable infrastructure,
          automating operational workflows, and deploying
          scalable applications using modern cloud technologies.
        </p>

        <div className="hero-buttons">
          <a href="#projects" className="primary-button">
            Explore My Projects
          </a>

          <a
            href="https://github.com/tobilee10"
            target="_blank"
            rel="noopener noreferrer"
            className="secondary-button"
          >
            GitHub Profile ↗
          </a>

          <a
            href="/resume.pdf"

            download="Oluwatobiloba_Reuben_Adeje_DevOps_CV.pdf"
            className="secondary-button"
          >
            Download My Resume ↗
          </a>
        </div>

        <div className="hero-technologies">
          <span>AWS</span>
          <span>Linux</span>
          <span>Terraform</span>
          <span>Docker</span>
          <span>Kubernetes</span>
          <span>Ansible</span>
        </div>
      </div>
    </section>
  );
}

export default Hero;
