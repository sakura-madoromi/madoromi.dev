import { useState, type KeyboardEvent } from 'react';
import { ArrowUpRight, BookOpen, Github } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { PROJECTS, UI_COPY } from '../data/profile';

const OTOHA_PREVIEW = {
  context: '愿您能在此处，',
  pinyin: 'zhao dao nin suo xu yao de shu',
  candidates: [
    { text: '找到您所需要的书', diff: 'P@1' },
    { text: '找到您所虚要的书', diff: '需 / 虚' },
    { text: '找到您所需要的舒', diff: '书 / 舒' },
  ],
};

export function ProjectShowcase({ headingLevel = 'h2' }: { headingLevel?: 'h1' | 'h2' }) {
  const { locale } = useSite();
  const [otohaIdx, setOtohaIdx] = useState(0);

  const cycleCandidate = (delta = 1) => {
    const total = OTOHA_PREVIEW.candidates.length;
    setOtohaIdx((prev) => (prev + delta + total) % total);
  };

  const handleDemoKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault();
      cycleCandidate(1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      cycleCandidate(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      cycleCandidate(-1);
    } else if (event.key === 'Escape') {
      (event.currentTarget as HTMLElement).blur();
    }
  };

  return (
    <section id="projects" className="content-section">
      <div className="container">
        <div className="section-header">
          {headingLevel === 'h1' ? (
            <h1 className="section-title" style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.55rem)' }}>
              {UI_COPY.sections.projectsTitle[locale]}
            </h1>
          ) : (
            <h2 className="section-title">{UI_COPY.sections.projectsTitle[locale]}</h2>
          )}
          <a
            href="https://github.com/sakura-madoromi?tab=repositories"
            target="_blank"
            rel="noopener noreferrer"
            className="section-link"
          >
            <span>{UI_COPY.sections.allRepos[locale]}</span>
            <ArrowUpRight size={15} strokeWidth={1.7} />
          </a>
        </div>

        <div className="projects-layout">
          {PROJECTS.map((project) => {
            const isLead = Boolean(project.lead);
            return (
              <article
                key={project.id}
                className={`surface-panel interactive project-card ${isLead ? 'lead-project' : ''}`}
              >
                <div className="project-body">
                  {project.note && (
                    <span className="project-note">{project.note[locale]}</span>
                  )}

                  <div>
                    <h3 className="project-title">{project.name}</h3>
                    <p className="project-summary">{project.summary[locale]}</p>
                  </div>

                  <div className="project-footer-row">
                    <span className="project-stack-line">{project.stack.join(' · ')}</span>
                    <div className="project-links">
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-action"
                      >
                        <Github size={14} strokeWidth={1.7} />
                        <span>GitHub</span>
                      </a>
                      {project.docsUrl && (
                        <a
                          href={project.docsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-action"
                        >
                          <BookOpen size={14} strokeWidth={1.7} />
                          <span>otoha.madoromi.dev</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {isLead && (
                  <div
                    className="sunken-well otoha-demo"
                    tabIndex={0}
                    onKeyDown={handleDemoKeyDown}
                    aria-label={
                      locale === 'zh'
                        ? 'Otoha 输入法预览：按 Tab 或方向键切换同音整句，按 Esc 退出焦点'
                        : 'Otoha IME preview: press Tab or arrow keys to cycle candidates, Esc to leave'
                    }
                  >
                    <div className="otoha-demo-bar">
                      <span>otoha-runtime · SIMD</span>
                      <button type="button" className="kbd-hint" onClick={() => cycleCandidate(1)}>
                        Tab ↻
                      </button>
                    </div>

                    <div className="otoha-context-line">
                      <span>{OTOHA_PREVIEW.context}</span>
                      <span className="otoha-preedit">
                        {OTOHA_PREVIEW.candidates[otohaIdx].text}
                      </span>
                      <div className="otoha-pinyin">{OTOHA_PREVIEW.pinyin}</div>
                    </div>

                    <div className="otoha-candidates">
                      {OTOHA_PREVIEW.candidates.map((cand, i) => (
                        <button
                          key={cand.text}
                          type="button"
                          className="otoha-cand"
                          data-selected={otohaIdx === i}
                          onClick={() => setOtohaIdx(i)}
                        >
                          <span>
                            <span className="mono tabular otoha-cand-idx">{i + 1}.</span>
                            {cand.text}
                          </span>
                          <span className="otoha-cand-diff">{cand.diff}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
