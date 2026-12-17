import { PageSection } from '../components/layout/PageSection.js';
import {
  Alert,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/index.js';

interface FeatureShellPageProps {
  title: string;
  description: string;
  stageTag: string;
  highlights: string[];
}

export function FeatureShellPage({
  title,
  description,
  stageTag,
  highlights,
}: FeatureShellPageProps) {
  return (
    <PageSection title={title} description={description} stageTag={stageTag}>
      <Alert tone="info" title="Step 04 UX Shell">
        This light-theme route is wired into the accessible navigation shell. Functional data and
        API integration will be implemented in {stageTag}.
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Planned Capabilities</CardTitle>
          <CardDescription>Scoped deliverables for this workspace area</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
            {highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </PageSection>
  );
}
