import { useState, useEffect } from "react";
import PageHero from "../../components/ui/PageHero";
import { Shield, BookOpen } from "lucide-react";
import { pageContentApi } from "../../lib/api";

const DEFAULT_SECTIONS = [
  {
    title: "Academic Integrity",
    body: "All members must uphold the highest standards of academic honesty. Fabrication, falsification, or plagiarism of research data, publications, or institutional records is strictly prohibited.",
  },
  {
    title: "Respectful Conduct",
    body: "Members must treat all peers, faculty, staff, and external collaborators with respect and professionalism. Harassment, discrimination, or intimidation of any form will not be tolerated.",
  },
  {
    title: "Responsible Use of Resources",
    body: "Institutional hardware, software, lab equipment, and computing resources are provided for academic and research purposes only. Misuse, unauthorised removal, or damage to institutional assets is a disciplinary matter.",
  },
  {
    title: "Confidentiality",
    body: "Members must not disclose confidential research data, unpublished findings, or sensitive institutional information without authorisation from the Head, CIR.",
  },
  {
    title: "Research Group Obligations",
    body: "Research Group Leads must submit monthly progress updates. Members must actively contribute to group activities and maintain documentation of their work.",
  },
  {
    title: "Conflict of Interest",
    body: "Members must disclose any conflict of interest that could affect their objectivity in research, governance, or resource allocation decisions.",
  },
  {
    title: "Compliance with Constitution",
    body: "All members are required to act in accordance with the Provisional Constitution of Robita and all institutional policies of IIIT Allahabad and CIR.",
  },
  {
    title: "Reporting Violations",
    body: "Concerns about conduct violations should be raised with the Moderator or Head, CIR. Complaints are treated confidentially and reviewed by the relevant Disciplinary Committee.",
  },
];

function parseSections(body) {
  const sections = [];
  const lines = body.split("\n");
  let current = null;
  for (const line of lines) {
    const h2 = line.match(/^##\s+(.+)/);
    if (h2) {
      if (current) sections.push(current);
      current = { title: h2[1].trim(), body: "" };
    } else if (current) {
      current.body += (current.body ? "\n" : "") + line;
    }
  }
  if (current) sections.push(current);
  return sections.length > 0
    ? sections.map((s) => ({ ...s, body: s.body.trim() }))
    : null;
}

export function Conduct() {
  const [sections, setSections] = useState(DEFAULT_SECTIONS);

  useEffect(() => {
    pageContentApi.get("conduct")
      .then(({ data }) => {
        if (data?.body) {
          const parsed = parseSections(data.body);
          if (parsed) setSections(parsed);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="Code of Conduct"
        subtitle="Standards and responsibilities for all members of Robita, the Robotics Club of IIIT Allahabad."
        crumbs={[{ label: "Robita", path: "/robita/about" }, { label: "Code of Conduct" }]}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">

        <div className="flex items-start gap-4 bg-surface border border-accent/20 rounded-2xl p-6">
          <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
            <Shield size={18} className="text-accent" />
          </div>
          <div>
            <p className="text-light text-sm font-semibold mb-1">Institutional Standards</p>
            <p className="text-muted text-sm leading-relaxed">
              This Code of Conduct applies to all members of Robita — students, alumni, faculty advisors, and
              external collaborators — across all research, operational, and institutional activities. It is
              grounded in Chapter 16 of the Provisional Constitution of Robita.
            </p>
          </div>
        </div>

        <div className="grid gap-5">
          {sections.map((section, i) => (
            <div key={i} className="bg-surface border border-border rounded-2xl p-6">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-7 h-7 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                  <BookOpen size={13} className="text-accent" />
                </div>
                <h3 className="font-heading font-bold text-light text-base">{section.title}</h3>
              </div>
              <p className="text-muted text-sm leading-relaxed pl-10">{section.body}</p>
            </div>
          ))}
        </div>

        <p className="text-muted text-xs text-center leading-relaxed">
          This code is editable by the Head, CIR via the Admin Panel. Last updated on institution of the current Management Committee.
        </p>
      </div>
    </div>
  );
}

export default Conduct;
