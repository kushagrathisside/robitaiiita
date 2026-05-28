// Site-wide footer with three columns and social links.
import { Link } from "react-router-dom";
import { Bot, Globe, MessageSquare, Briefcase, GitBranch, PlayCircle, MapPin, Phone, Mail } from "lucide-react";
import { navLinks } from "../../data/navLinks";

const socialLinks = [
  { icon: GitBranch, href: "#", label: "GitHub" },
  { icon: Briefcase, href: "#", label: "LinkedIn" },
  { icon: MessageSquare, href: "#", label: "Twitter/X" },
  { icon: PlayCircle, href: "#", label: "YouTube" },
  { icon: Globe, href: "#", label: "Website" },
];

export function Footer() {
  return (
    <footer className="bg-surface border-t-2 border-accent/30 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Col 1: Logo + description + socials */}
          <div className="flex flex-col gap-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-accent/10 border border-accent/30 rounded-lg flex items-center justify-center">
                <Bot size={20} className="text-accent" />
              </div>
              <span className="font-heading font-bold text-light text-lg">
                IIIT-A <span className="text-accent">Robotics</span>
              </span>
            </Link>
            <p className="text-muted text-sm leading-relaxed">
              Official Robotics Club of IIIT Allahabad, under the Center for Intelligent Robotics (CIR).
              Fostering student-driven robotics research and machine intelligence since 2001.
            </p>
            <div className="flex items-center gap-3 mt-1">
              {socialLinks.map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="w-9 h-9 rounded-lg bg-white/5 border border-border flex items-center justify-center text-muted hover:text-accent hover:border-accent/40 transition-all duration-200"
                >
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          {/* Col 2: Quick links */}
          <div>
            <h3 className="font-heading font-semibold text-light mb-4">Quick Links</h3>
            <div className="flex flex-col gap-2">
              {navLinks.map((link) => {
                if (link.dropdown) {
                  return link.dropdown.map((d) => (
                    <Link
                      key={d.path}
                      to={d.path}
                      className="text-muted text-sm hover:text-accent transition-colors"
                    >
                      {d.label}
                    </Link>
                  ));
                }
                if (link.external) return null;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className="text-muted text-sm hover:text-accent transition-colors"
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Col 3: Contact */}
          <div>
            <h3 className="font-heading font-semibold text-light mb-4">Contact</h3>
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-3 text-sm text-muted">
                <MapPin size={15} className="text-accent mt-0.5 flex-shrink-0" />
                <span>
                  Center for Intelligent Robotics<br />
                  IIIT Allahabad<br />
                  Devghat, Jhalwa, Prayagraj – 211015
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted">
                <Mail size={15} className="text-accent flex-shrink-0" />
                <a href="mailto:robita@iiita.ac.in" className="hover:text-accent transition-colors">
                  robita@iiita.ac.in
                </a>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted">
                <Phone size={15} className="text-accent flex-shrink-0" />
                <span>+91-532-290-xxxx</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-muted text-xs">
            © 2025 Robita — Center for Intelligent Robotics, IIIT Allahabad
          </p>
          <p className="text-muted text-xs">
            Developed by <span className="text-accent">Robita</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
