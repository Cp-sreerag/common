import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  GitBranch,
  MessageSquare,
  Sparkles,
  Users,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { CreateType } from '../../types';
import { CommunityCreator } from './CommunityCreator';
import { DiscussionCreator } from './DiscussionCreator';
import { EventCreator } from './EventCreator';
import { ProjectCreator } from './ProjectCreator';
import { ShowcaseCreator } from './ShowcaseCreator';

const OPTIONS: {
  type: CreateType;
  title: string;
  desc: string;
  icon: React.ReactNode;
  accent?: 'lime' | 'violet';
}[] = [
  {
    type: 'discussion',
    title: 'Start a discussion',
    desc: 'Ask a thoughtful question, debate an idea, or share knowledge that can evolve into a project.',
    icon: <MessageSquare size={22} />,
    accent: 'violet',
  },
  {
    type: 'community',
    title: 'Create a community',
    desc: 'Build a lasting home around any interest — from origami and poetry to robotics and astronomy.',
    icon: <Users size={22} />,
  },
  {
    type: 'experience',
    title: 'Organize an experience',
    desc: 'Host a workshop, meetup, walk, exhibition, or online session with live preview and INR ticketing.',
    icon: <Calendar size={22} />,
    accent: 'lime',
  },
  {
    type: 'project',
    title: 'Launch a project',
    desc: 'Turn curiosity into action. Share a problem statement, list skills needed, and invite collaborators.',
    icon: <GitBranch size={22} />,
  },
  {
    type: 'showcase',
    title: 'Showcase your work',
    desc: 'Present photography, craft, prototypes, music, or research — and invite appreciation or collaboration.',
    icon: <Sparkles size={22} />,
    accent: 'violet',
  },
];

export const CreateHub: React.FC<{ initialType?: CreateType }> = ({ initialType }) => {
  const { navigate } = useApp();
  const [selected, setSelected] = useState<CreateType | null>(initialType || null);

  useEffect(() => {
    setSelected(initialType || null);
  }, [initialType]);

  const choose = (type: CreateType) => {
    setSelected(type);
    navigate('create', { createType: type });
  };

  const reset = () => {
    setSelected(null);
    navigate('create');
  };

  const activeMeta = OPTIONS.find((o) => o.type === selected);

  return (
    <section className="animate-in">
      <div className="page-header">
        {selected && (
          <button
            className="btn btn-sm btn-ghost"
            style={{ alignSelf: 'flex-start', marginBottom: 4 }}
            onClick={reset}
          >
            <ArrowLeft size={15} /> All creation options
          </button>
        )}
        <h1 className="page-title">
          {activeMeta ? activeMeta.title : 'What would you like to start?'}
        </h1>
        <p className="page-subtitle">
          {activeMeta
            ? activeMeta.desc
            : 'Every member on COMMON can be a creator, collaborator, or organizer — regardless of domain or background.'}
        </p>
      </div>

      {!selected && (
        <div className="create-options-grid">
          {OPTIONS.map((opt) => (
            <button
              key={opt.type}
              className="create-option-card"
              onClick={() => choose(opt.type)}
            >
              <div
                className={`create-icon-box ${
                  opt.accent === 'lime'
                    ? 'create-icon-box--lime'
                    : opt.accent === 'violet'
                    ? 'create-icon-box--violet'
                    : ''
                }`}
              >
                {opt.icon}
              </div>
              <div>
                <h2 style={{ fontSize: 17.5, fontWeight: 800, marginBottom: 5 }}>
                  {opt.title}
                </h2>
                <p className="small muted" style={{ lineHeight: 1.5 }}>
                  {opt.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {selected === 'discussion' && <DiscussionCreator onBack={reset} />}
      {selected === 'community' && <CommunityCreator onBack={reset} />}
      {selected === 'experience' && <EventCreator onBack={reset} />}
      {selected === 'project' && <ProjectCreator onBack={reset} />}
      {selected === 'showcase' && <ShowcaseCreator onBack={reset} />}
    </section>
  );
};
