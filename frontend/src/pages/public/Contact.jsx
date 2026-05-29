// Contact page — contact info, map placeholder, and contact form wired to POST /api/public/contact.
import { useState } from "react";
import { MapPin, Mail, Phone, Printer, Send } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import { useToast } from "../../components/ui/Toast";
import { publicApi } from "../../lib/api";

export function Contact() {
  const addToast = useToast();
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await publicApi.contact(form);
      setForm({ name: "", email: "", subject: "", message: "" });
      addToast("Message sent! We'll get back to you soon.", "success");
    } catch {
      addToast("Failed to send message. Please email robita@iiita.ac.in directly.", "error");
    } finally {
      setLoading(false);
    }
  };

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const inputCls = "w-full bg-primary border border-border rounded-lg px-4 py-2.5 text-light text-sm focus:outline-none focus:border-accent transition-colors";

  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="Contact Us"
        subtitle="Get in touch with the Robita team at CIR, IIIT Allahabad."
        crumbs={[{ label: "Contact Us" }]}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid lg:grid-cols-2 gap-10">
          {/* Contact Info */}
          <div className="space-y-6">
            <div className="bg-surface border border-border rounded-2xl p-7 space-y-5">
              <h2 className="font-heading font-bold text-light text-xl mb-2">Get in Touch</h2>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <MapPin size={18} className="text-accent" />
                </div>
                <div>
                  <p className="text-light text-sm font-semibold mb-1">Address</p>
                  <p className="text-muted text-sm leading-relaxed">
                    Center for Intelligent Robotics<br />
                    Indian Institute of Information Technology, Allahabad<br />
                    Devghat, Jhalwa<br />
                    Prayagraj – 211015, Uttar Pradesh
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Mail size={18} className="text-accent" />
                </div>
                <div>
                  <p className="text-light text-sm font-semibold mb-1">Email</p>
                  <a href="mailto:robita@iiita.ac.in" className="text-muted text-sm hover:text-accent transition-colors">
                    robita@iiita.ac.in
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Phone size={18} className="text-accent" />
                </div>
                <div>
                  <p className="text-light text-sm font-semibold mb-1">Phone</p>
                  <p className="text-muted text-sm">+91-532-290-xxxx</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Printer size={18} className="text-accent" />
                </div>
                <div>
                  <p className="text-light text-sm font-semibold mb-1">Fax</p>
                  <p className="text-muted text-sm">+91-532-290-xxxx</p>
                </div>
              </div>
            </div>

            {/* Map Placeholder */}
            <div className="bg-surface border border-border rounded-2xl overflow-hidden h-56 flex items-center justify-center relative">
              <div className="absolute inset-0 bg-grid-pattern opacity-20" />
              <div className="text-center z-10">
                <MapPin size={32} className="text-muted mx-auto mb-2" />
                <p className="text-muted text-sm">Map will be embedded here</p>
                <p className="text-muted text-xs mt-1">IIIT Allahabad, Prayagraj</p>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="bg-surface border border-border rounded-2xl p-7">
            <h2 className="font-heading font-bold text-light text-xl mb-6">Send a Message</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-muted text-xs mb-1.5">Your Name</label>
                  <input value={form.name} onChange={update("name")} required placeholder="Full name" className={inputCls} />
                </div>
                <div>
                  <label className="block text-muted text-xs mb-1.5">Email Address</label>
                  <input type="email" value={form.email} onChange={update("email")} required placeholder="you@email.com" className={inputCls} />
                </div>
              </div>
              <div>
                <label className="block text-muted text-xs mb-1.5">Subject</label>
                <input value={form.subject} onChange={update("subject")} required placeholder="What's this about?" className={inputCls} />
              </div>
              <div>
                <label className="block text-muted text-xs mb-1.5">Message</label>
                <textarea
                  value={form.message}
                  onChange={update("message")}
                  required
                  rows={5}
                  placeholder="Your message..."
                  className={`${inputCls} resize-none`}
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-accent text-primary font-semibold py-3 rounded-lg hover:bg-accent/90 transition-colors shadow-teal-glow disabled:opacity-60 mt-2"
              >
                {loading ? "Sending..." : <><Send size={16} /> Send Message</>}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Contact;
