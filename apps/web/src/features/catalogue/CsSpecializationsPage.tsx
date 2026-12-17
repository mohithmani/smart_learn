import { PageSection } from '../../components/layout/PageSection.js';
import { CsSpecializationExplorer } from './CsSpecializationExplorer.js';

export function CsSpecializationsPage() {
  return (
    <PageSection
      title="Computer Science Specializations & Syllabuses"
      description="Explore industry-ready 5-level syllabuses for MERN Stack, AI/ML, Cloud & DevOps, and Cybersecurity, then personalize your Focusly roadmap."
      stageTag="CS Track"
    >
      <CsSpecializationExplorer />
    </PageSection>
  );
}
