import { useSite } from '../context/SiteContext';
import { PROFILE, UI_COPY } from '../data/profile';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ProjectShowcase } from '../components/ProjectShowcase';

export function ProjectsPage() {
  const { locale } = useSite();
  useDocumentTitle(`${UI_COPY.sections.projectsTitle[locale]} · ${PROFILE.name}`);

  return (
    <main className="page-main">
      <ProjectShowcase headingLevel="h1" />
    </main>
  );
}
