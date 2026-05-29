// Research page — completed and ongoing projects with lab equipment details.
import { useState } from "react";
import { Database, ExternalLink, FlaskConical } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import Badge from "../../components/ui/Badge";
// Projects are now managed in the DB via the portal. This page shows static
// lab equipment and links to the live research groups page.
const researchProjects = [];

const labEquipment = [
  "HOAP Humanoid Robot", "IGRIP Simulation Suite", "WEBOTS Simulator",
  "PLC Controllers", "dSPACE Real-Time System", "Bioloid Robot Kits",
  "Hexapod Platform", "ROS 2 Workstations", "NVIDIA Jetson Boards",
  "Intel RealSense D435", "LiDAR (Velodyne VLP-16)", "IMU Sensor Array",
];

function ProjectCard({ project }) {
  return (
    <div className="bg-surface border border-border rounded-xl p-6 hover:border-accent/40 transition-all duration-200">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <span className="text-accent font-heading font-bold text-2xl">{project.acronym}</span>
          <h3 className="text-light font-semibold text-sm mt-0.5 leading-snug">{project.name}</h3>
        </div>
        <Badge variant={project.status === "completed" ? "gray" : "teal"}>
          {project.status === "completed" ? "Completed" : "Ongoing"}
        </Badge>
      </div>
      <p className="text-muted text-sm leading-relaxed mb-4">{project.description}</p>
      {project.hasDataset && project.datasetUrl && (
        <a
          href={project.datasetUrl}
          className="inline-flex items-center gap-1.5 text-accent text-xs font-medium hover:underline"
        >
          <Database size={13} />
          View Dataset <ExternalLink size={11} />
        </a>
      )}
    </div>
  );
}

export function Research() {
  const [tab, setTab] = useState("ongoing");
  const filtered = researchProjects.filter((p) => p.status === tab);

  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="Research"
        subtitle="Ongoing and completed research projects at the Center for Intelligent Robotics."
        crumbs={[{ label: "Research" }]}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Einstein quote */}
        <div className="bg-surface border-l-4 border-accent rounded-r-xl px-6 py-5 mb-12">
          <p className="text-light italic text-lg font-heading">
            "Imagination is more important than knowledge. Knowledge is limited. Imagination encircles the world."
          </p>
          <cite className="text-muted text-sm mt-2 block not-italic">— Albert Einstein</cite>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8">
          {["ongoing", "completed"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2 rounded-lg text-sm font-medium capitalize transition-all
                ${tab === t
                  ? "bg-accent/10 text-accent border border-accent/40"
                  : "text-muted border border-border hover:border-accent/30 hover:text-light"
                }`}
            >
              {t} Projects
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-16">
          {filtered.map((p) => <ProjectCard key={p.id} project={p} />)}
        </div>

        {/* Lab section */}
        <div className="bg-surface border border-border rounded-2xl p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center">
              <FlaskConical size={20} className="text-accent" />
            </div>
            <h2 className="text-2xl font-heading font-bold text-light">Research Laboratory</h2>
          </div>
          <p className="text-muted leading-relaxed mb-6">
            The CIR laboratory at IIIT Allahabad is equipped with state-of-the-art robotics platforms,
            simulation environments, and sensing infrastructure. The lab supports research spanning
            humanoid locomotion, autonomous navigation, computer vision, and embedded control systems.
            It has been the proving ground for over 15 research publications and multiple nationally
            recognized student robotics projects.
          </p>
          <h3 className="font-heading font-semibold text-light mb-3">Available Equipment</h3>
          <div className="flex flex-wrap gap-2">
            {labEquipment.map((eq) => (
              <span
                key={eq}
                className="bg-accent/10 text-accent text-xs font-medium px-3 py-1.5 rounded-full border border-accent/20"
              >
                {eq}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Research;
