import {
  Mail,
  Phone,
  ArrowUpRight
} from "lucide-react";

function Contact() {
  return (
    <section className="contact section" id="contact">
      <div className="section-container">

        <div className="section-heading">
          <span className="section-label">
            LET&apos;S CONNECT
          </span>
          <h2>
            Get In <span>Touch</span>
          </h2>
          <p>
            Have an opportunity, a project or a technical
            challenge? I&apos;d love to hear from you.
          </p>
        </div>

        <div className="contact-content">

          <div className="contact-message">
            <h3>
              Let&apos;s build reliable systems together.
            </h3>
            <p>
              I&apos;m open to opportunities in Linux System
              Administration, DevOps and Cloud Engineering.
              Feel free to reach out.
            </p>

            <div className="contact-availability">
              <span className="availability-dot"></span>
              Open to opportunities
            </div>
          </div>

          <div className="contact-details">

            <a
              href="mailto:adejeoluwatobiloba@gmail.com"
              className="contact-card"
            >
              <div className="contact-icon">
                <Mail size={22} />
              </div>
              <div className="contact-info">
                <span>Email</span>
                <strong>adejeoluwatobiloba@gmail.com</strong>
              </div>
              <ArrowUpRight className="contact-arrow" size={18} />
            </a>

            <a
              href="tel:+2347050421314"
              className="contact-card"
            >
              <div className="contact-icon">
                <Phone size={22} />
              </div>
              <div className="contact-info">
                <span>Phone 1</span>
                <strong>07050421314</strong>
              </div>
              <ArrowUpRight className="contact-arrow" size={18} />
            </a>

            <a
              href="tel:+2347012789041"
              className="contact-card"
            >
              <div className="contact-icon">
                <Phone size={22} />
              </div>
              <div className="contact-info">
                <span>Phone 2</span>
                <strong>07012789041</strong>
              </div>
              <ArrowUpRight className="contact-arrow" size={18} />
            </a>

            <a
              href="https://github.com/Tobilee10"
              target="_blank"
              rel="noopener noreferrer"
              className="contact-card"
            >
              <div className="contact-icon">
                <span className="github-icon">GH</span>
              </div>
              <div className="contact-info">
                <span>GitHub</span>
                <strong>github.com/Tobilee10</strong>
              </div>
              <ArrowUpRight className="contact-arrow" size={18} />
            </a>

            <a
              href="https://www.linkedin.com/in/oluwatobilobaadeje-2572b42a6"
              target="_blank"
              rel="noopener noreferrer"
              className="contact-card"
            >
              <div className="contact-icon">
                <span className="linkedin-icon">in</span>
              </div>
              <div className="contact-info">
                <span>LinkedIn</span>
                <strong>Visit LinkedIn Profile</strong>
              </div>
              <ArrowUpRight className="contact-arrow" size={18} />
            </a>

          </div>
        </div>
      </div>
    </section>
  );
}

export default Contact;