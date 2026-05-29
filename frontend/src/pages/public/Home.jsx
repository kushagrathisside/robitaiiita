// Home page — hero, stats, about CIR, research areas, groups preview, news.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown, Brain, Navigation, Eye, Cpu, Network, MessageSquare,
  ArrowRight, Quote
} from "lucide-react";
import { researchGroupsApi, newsApi } from "../../lib/api";
import { SkeletonCard } from "../../components/ui/Skeleton";
import SectionHeader from "../../components/ui/SectionHeader";
import Badge from "../../components/ui/Badge";

const researchAreas = [
  { icon: Brain, title: "Human-Robot Interaction", desc: "Gesture recognition, emotion-aware systems, and socially intelligent robots that understand human context." },
  { icon: Navigation, title: "Mobile Robot Navigation", desc: "SLAM, path planning, and autonomous navigation in complex, unstructured indoor and outdoor environments." },
  { icon: Eye, title: "Computer Vision", desc: "Object detection, semantic segmentation, and real-time visual perception for robotic platforms." },
  { icon: Brain, title: "Machine Learning & Deep Learning", desc: "Neural architectures, reinforcement learning, and sim-to-real transfer for adaptive robot behavior." },
  { icon: Cpu, title: "Embedded Systems & Control", desc: "Real-time control systems, sensor fusion, and hardware-software co-design for robotic actuators." },
  { icon: MessageSquare, title: "NLP for Robots", desc: "Language grounding, speech-based robot control, and LLM-based interfaces for social robotics." },
];

function StatBar() {
  return (
    <div className="bg-surface border-y border-border py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { value: "Est. 2001", label: "Since Inception" },
            { value: "6+", label: "Research Groups" },
            { value: "40+", label: "Researchers & Students" },
            { value: "15+", label: "Research Papers" },
          ].map(({ value, label }) => (
            <div key={label} className="text-center">
              <p className="text-3xl md:text-4xl font-heading font-bold text-accent">{value}</p>
              <p className="text-muted text-sm mt-1">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Home() {
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]);
  const [recentNews, setRecentNews] = useState([]);

  useEffect(() => {
    Promise.all([researchGroupsApi.list(), newsApi.list({ limit: 3 })])
      .then(([gr, nr]) => { setGroups(gr.data); setRecentNews(nr.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-primary">
      {/* Hero */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-grid-pattern">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: "radial-gradient(ellipse 80% 60% at 50% 40%, rgba(0,201,167,0.07) 0%, transparent 70%)",
          }}
        />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center py-24">
          <Badge variant="teal" className="mb-6 text-xs tracking-widest uppercase">
            Center for Intelligent Robotics · IIIT Allahabad
          </Badge>
          <h1
            className="text-5xl md:text-7xl font-heading font-bold text-light leading-tight mb-4"
            style={{ textShadow: "0 0 80px rgba(0,201,167,0.25)" }}
          >
            Center for<br />
            <span className="text-accent">Intelligent Robotics</span>
          </h1>
          <p className="text-xl md:text-2xl font-heading font-medium text-muted mb-6">
            IIIT Allahabad's Premier Robotics Research Organization
          </p>
          <p className="text-muted text-base md:text-lg max-w-2xl mx-auto leading-relaxed mb-10">
            Robita is the official student robotics society of IIIT Allahabad, operating under CIR.
            We foster student-driven research in robotics, machine intelligence, and intelligent systems —
            contributing to the global frontier of embodied AI.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/research-groups"
              className="inline-flex items-center gap-2 bg-accent text-primary font-semibold px-7 py-3 rounded-lg hover:bg-accent/90 shadow-teal-glow transition-all"
            >
              Explore Research <ArrowRight size={16} />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 border border-accent text-accent font-medium px-7 py-3 rounded-lg hover:bg-accent/10 transition-all"
            >
              Join Robita
            </Link>
          </div>
        </div>
        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-muted animate-bounce">
          <ChevronDown size={22} />
        </div>
      </section>

      <StatBar />

      {/* About CIR */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <SectionHeader title="About CIR" subtitle="A legacy of robotics research and innovation since 2001." />
              <p className="text-muted leading-relaxed mb-6">
                The Center for Intelligent Robotics (CIR) at IIIT Allahabad was founded in 2001 by Prof. G.C. Nandi
                with a vision to establish a world-class robotics research ecosystem within a student institution.
                Over two decades, CIR has produced seminal research in humanoid robotics, biometric gait analysis,
                human-robot interaction, and mobile robot navigation.
              </p>
              <p className="text-muted leading-relaxed mb-8">
                Robita, the student society of CIR, structures this research through six active Research Groups
                focused on HRI, mobile robotics, computer vision, embedded systems, machine learning, and natural
                language interfaces. Each group operates with academic autonomy under faculty supervision, contributing
                to both national and international research.
              </p>

              <blockquote className="border-l-4 border-accent pl-5 py-2">
                <p className="text-light text-lg italic leading-relaxed">
                  "One day every household will have a Personal Robot."
                </p>
                <cite className="text-muted text-sm mt-2 block not-italic">— Prof. G.C. Nandi, Founder, CIR</cite>
              </blockquote>
            </div>
            <div className="flex items-center justify-center">
              <div className="w-full max-w-md aspect-square bg-surface border border-border rounded-2xl flex flex-col items-center justify-center gap-4 relative overflow-hidden">
                <div className="absolute inset-0 bg-grid-pattern opacity-30" />
                <div className="w-20 h-20 bg-accent/10 border border-accent/30 rounded-full flex items-center justify-center">
                  <Brain size={40} className="text-accent" />
                </div>
                <p className="text-muted text-sm font-medium z-10">CIR Research Lab</p>
                <p className="text-muted text-xs z-10">IIIT Allahabad</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Research Focus Areas */}
      <section className="py-20 bg-surface/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="What We Research"
            subtitle="Six active domains at the frontier of robotics and machine intelligence."
            align="center"
          />
          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array(6).fill(0).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {researchAreas.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="bg-surface border border-border rounded-xl p-6 hover:border-accent/50 transition-all duration-200 group"
                >
                  <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-accent/20 transition-colors">
                    <Icon size={22} className="text-accent" />
                  </div>
                  <h3 className="font-heading font-semibold text-light mb-2">{title}</h3>
                  <p className="text-muted text-sm leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Research Groups Preview */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-10">
            <SectionHeader
              title="Our Research Groups"
              subtitle="The core research entities of Robita, each with full internal autonomy."
            />
            <Link
              to="/research-groups"
              className="hidden md:flex items-center gap-2 text-accent text-sm font-medium hover:gap-3 transition-all"
            >
              View All <ArrowRight size={15} />
            </Link>
          </div>
          {loading ? (
            <div className="grid md:grid-cols-3 gap-6">
              {Array(3).fill(0).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-6">
              {groups.slice(0, 3).map((group) => (
                <div
                  key={group.id}
                  className="bg-surface border border-border rounded-xl p-6 hover:border-accent/50 transition-all duration-200"
                >
                  <Badge variant="teal" className="mb-3">{group.short_name}</Badge>
                  <h3 className="font-heading font-semibold text-light text-lg mb-2">{group.name}</h3>
                  <p className="text-muted text-sm mb-4 leading-relaxed line-clamp-2">{group.description}</p>
                  <div className="flex items-center justify-between text-xs text-muted border-t border-border pt-3">
                    <span>{group.member_count} members</span>
                    <span>Led by {group.lead_name || "—"}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="text-center mt-8">
            <Link
              to="/research-groups"
              className="inline-flex items-center gap-2 border border-accent text-accent px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-accent/10 transition-all"
            >
              View All Research Groups <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* News Preview */}
      <section className="py-20 bg-surface/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-10">
            <SectionHeader title="Latest from Robita" />
            <Link to="/news" className="hidden md:flex items-center gap-2 text-accent text-sm font-medium hover:gap-3 transition-all">
              All News <ArrowRight size={15} />
            </Link>
          </div>
          {loading ? (
            <div className="grid md:grid-cols-3 gap-6">
              {Array(3).fill(0).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-6">
              {recentNews.map((item) => (
                <div key={item.id} className="bg-surface border border-border rounded-xl p-6 hover:border-accent/50 transition-all duration-200">
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant={item.category === "Announcement" ? "blue" : item.category === "Workshop" ? "teal" : "amber"}>
                      {item.category}
                    </Badge>
                    <span className="text-muted text-xs">
                      {item.published_date ? new Date(item.published_date).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : ""}
                    </span>
                  </div>
                  <h3 className="font-heading font-semibold text-light text-sm leading-snug mb-3 line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-muted text-sm leading-relaxed mb-4 line-clamp-2">{item.excerpt}</p>
                  <Link to={`/news/${item.id}`} className="text-accent text-sm font-medium hover:underline">
                    Read More →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Vision Quote */}
      <section className="py-20 bg-primary">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Quote size={40} className="text-accent/30 mx-auto mb-6" />
          <blockquote className="text-xl md:text-2xl text-light font-heading font-medium leading-relaxed italic">
            "To establish a sustainable, student-driven robotics research ecosystem that contributes to
            the advancement of robotics and machine intelligence, while nurturing the next generation
            of researchers and innovators at IIIT Allahabad."
          </blockquote>
          <cite className="text-muted text-sm mt-6 block not-italic">
            — Robita Constitution, Chapter 2: Vision Statement
          </cite>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-16 bg-surface border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-heading font-bold text-light mb-3">Want to collaborate or join?</h2>
          <p className="text-muted mb-8 max-w-xl mx-auto">
            Whether you're a student, researcher, or industry professional — we'd love to hear from you.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/contact" className="inline-flex items-center gap-2 bg-accent text-primary font-semibold px-7 py-3 rounded-lg hover:bg-accent/90 shadow-teal-glow transition-all">
              Contact Us <ArrowRight size={16} />
            </Link>
            <Link to="/members/students" className="inline-flex items-center gap-2 border border-border text-muted px-7 py-3 rounded-lg hover:border-accent/40 hover:text-light transition-all">
              View Members
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
