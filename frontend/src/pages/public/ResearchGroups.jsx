// Research Groups page — grid of groups with detail modal.
import { useState } from "react";
import { Users, BookOpen, ArrowRight, X } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import Badge from "../../components/ui/Badge";
import Modal from "../../components/ui/Modal";
import { researchGroups } from "../../data/researchGroups";

function GroupCard({ group, onView }) {
  return (
    <div className="bg-surface border border-border rounded-xl p-6 hover:border-accent/50 transition-all duration-200 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Badge variant="teal" className="mb-2">{group.shortName}</Badge>
          <h3 className="text-light font-heading font-bold text-xl leading-tight">{group.name}</h3>
        </div>
        <Badge variant="green">Active</Badge>
      </div>

      <p className="text-muted text-sm leading-relaxed flex-1">{group.description}</p>

      <div className="flex flex-wrap gap-1.5">
        {group.tags.slice(0, 3).map((tag) => (
          <span key={tag} className="bg-white/5 text-muted text-xs px-2.5 py-1 rounded-full border border-border">
            {tag}
          </span>
        ))}
      </div>

      <div className="border-t border-border pt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-muted text-xs mb-1">Supervisor</p>
          <p className="text-light text-sm font-medium">{group.supervisor}</p>
        </div>
        <div>
          <p className="text-muted text-xs mb-1">Group Lead</p>
          <p className="text-light text-sm font-medium">{group.lead.name}</p>
          <p className="text-muted text-xs">Batch {group.lead.batch}</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-muted text-xs">
          <Users size={13} />
          {group.memberCount} members · Formed {group.formed}
        </div>
        <button
          onClick={() => onView(group)}
          className="flex items-center gap-1.5 text-accent text-sm font-medium hover:gap-2.5 transition-all"
        >
          View Group <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}

function GroupModal({ group, onClose }) {
  if (!group) return null;
  return (
    <Modal isOpen={!!group} onClose={onClose} title={group.name} maxWidth="max-w-2xl">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <Badge variant="teal">{group.shortName}</Badge>
          <Badge variant="green">Active</Badge>
          <Badge variant="gray">Formed {group.formed}</Badge>
        </div>

        <p className="text-muted leading-relaxed">{group.description}</p>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="bg-primary rounded-xl p-4">
            <p className="text-muted text-xs mb-1">Academic Supervisor</p>
            <p className="text-light font-semibold">{group.supervisor}</p>
          </div>
          <div className="bg-primary rounded-xl p-4">
            <p className="text-muted text-xs mb-1">Research Group Lead</p>
            <p className="text-light font-semibold">{group.lead.name}</p>
            <p className="text-muted text-xs">Batch {group.lead.batch}</p>
          </div>
          <div className="bg-primary rounded-xl p-4">
            <p className="text-muted text-xs mb-1">Active Members</p>
            <p className="text-light font-semibold">{group.memberCount}</p>
          </div>
          <div className="bg-primary rounded-xl p-4">
            <p className="text-muted text-xs mb-1">Domain</p>
            <p className="text-light font-semibold">{group.domain}</p>
          </div>
        </div>

        <div>
          <p className="text-muted text-xs mb-2">Research Keywords</p>
          <div className="flex flex-wrap gap-2">
            {group.tags.map((tag) => (
              <span key={tag} className="bg-accent/10 text-accent text-xs px-3 py-1.5 rounded-full border border-accent/20">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function ResearchGroups() {
  const [selectedGroup, setSelectedGroup] = useState(null);

  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="Research Groups"
        subtitle="The primary research entities of Robita, each focused on a specific domain within robotics and machine intelligence."
        crumbs={[{ label: "Research Groups" }]}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Explainer box */}
        <div className="bg-surface border border-accent/20 rounded-xl p-5 mb-12 flex items-start gap-4">
          <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
            <BookOpen size={18} className="text-accent" />
          </div>
          <div>
            <h3 className="text-light font-semibold mb-1">About Research Groups</h3>
            <p className="text-muted text-sm leading-relaxed">
              Research Groups operate with full internal autonomy under CIR academic supervision.
              Each group is led by a Research Group Lead and contributes to Robita's institutional
              research ecosystem through projects, publications, and monthly progress reporting.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {researchGroups.map((group) => (
            <GroupCard key={group.id} group={group} onView={setSelectedGroup} />
          ))}
        </div>

        <div className="mt-12 text-center bg-surface border border-border rounded-xl p-8">
          <p className="text-muted text-sm mb-4">
            Interested in starting a new Research Group at CIR?
          </p>
          <a href="#" className="text-accent text-sm font-medium hover:underline">
            Read the constitution guidelines →
          </a>
        </div>
      </div>

      <GroupModal group={selectedGroup} onClose={() => setSelectedGroup(null)} />
    </div>
  );
}

export default ResearchGroups;
