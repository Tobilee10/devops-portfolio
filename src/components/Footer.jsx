import {
  ArrowUp,
  Mail
} from "lucide-react";

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">

        <div className="footer-main">
          <div className="footer-brand">
            <a href="#home" className="footer-logo">
              T<span>.</span>
            </a>

            <h3>Linux System Administrator &amp; DevOps Engineer</h3>

            <p>
              Building, automating and securing reliable
              cloud infrastructure through practical
              engineering.
            </p>
          </div>

          <div className="footer-navigation">
            <h4>Quick Links</h4>
            <a href="#home">Home</a>
            <a href="#about">About</a>
            <a href="#skills">Skills</a>
            <a href="#projects">Projects</a>
            <a href="#training">Training</a>
            <a href="#contact">Contact</a>
          </div>

          <div className="footer-social">
            <h4>Connect With Me</h4>

            <a
              href="https://github.com/Tobilee10"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="footer-github-icon">GH</span>
              GitHub
            </a>

            <a
              href="https://www.linkedin.com/in/oluwatobilobaadeje-2572b42a6"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="footer-linkedin-icon">in</span>
              LinkedIn
            </a>

            <a href="mailto:adejeoluwatobiloba@gmail.com">
              <Mail size={19} />
              Email
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            © {new Date().getFullYear()} Tobilee.
            All rights reserved.
          </p>

          <a href="#home" className="back-to-top">
            Back to Top
            <ArrowUp size={17} />
          </a>
        </div>

      </div>
    </footer>
  );
}

export default Footer;