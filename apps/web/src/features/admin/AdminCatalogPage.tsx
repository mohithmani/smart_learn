import type { CourseRecord } from '@focusly/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { PageSection } from '../../components/layout/PageSection.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';

export function AdminCatalogPage() {
  const { accessToken, user } = useAuthStore();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [summary, setSummary] = useState('');
  const [region, setRegion] = useState('Global');
  const [currency, setCurrency] = useState('USD');
  const [source, setSource] = useState('FOCUSLY Curriculum Team');
  const [publishingState, setPublishingState] = useState<'draft' | 'published'>('published');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = user?.roles.includes('admin') ?? false;

  const coursesQuery = useQuery({
    queryKey: ['admin', 'catalog', 'courses'],
    queryFn: () =>
      apiRequest<{ courses: CourseRecord[] }>('/admin/catalog/courses', { accessToken }),
    enabled: Boolean(accessToken && isAdmin),
  });

  async function handleCreateCourse(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    if (!accessToken || !isAdmin) {
      setError('Admin authentication is required.');
      return;
    }
    try {
      await apiRequest('/admin/catalog/courses', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          title,
          slug,
          summary,
          region,
          currency,
          source,
          publishingState,
          isStandalone: true,
        }),
      });
      setTitle('');
      setSlug('');
      setSummary('');
      setMessage('Course created and recorded in audit logs.');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'catalog', 'courses'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create course');
    }
  }

  return (
    <PageSection
      title="Admin Catalogue Console"
      description="Manage streams, courses, publishing states, and regional/currency metadata."
      stageTag="Step 07 Admin"
    >
      {!isAdmin && (
        <Alert tone="warning" title="Admin Role Required">
          Sign in with an <code>admin</code> account to create or publish catalogue courses.
        </Alert>
      )}

      {message && <Alert tone="success">{message}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Create Course</CardTitle>
          <CardDescription>Include region, currency, and source metadata</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateCourse} className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Course Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <Input label="Slug" value={slug} onChange={(e) => setSlug(e.target.value)} required />
            <div className="sm:col-span-2">
              <Input
                label="Summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                required
              />
            </div>
            <Input label="Region" value={region} onChange={(e) => setRegion(e.target.value)} />
            <Input
              label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            />
            <Input label="Source" value={source} onChange={(e) => setSource(e.target.value)} />
            <Select
              label="Publishing State"
              value={publishingState}
              onChange={(e) => setPublishingState(e.target.value as 'draft' | 'published')}
              options={[
                { value: 'draft', label: 'Draft' },
                { value: 'published', label: 'Published' },
              ]}
            />
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit">Create Course</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {coursesQuery.data && (
        <Card>
          <CardHeader>
            <CardTitle>Managed Courses ({coursesQuery.data.courses.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {coursesQuery.data.courses.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <div>
                  <span className="font-medium text-slate-900">{c.title}</span>{' '}
                  <span className="text-xs text-slate-500">({c.region})</span>
                </div>
                <Badge tone={c.publishingState === 'published' ? 'success' : 'warning'}>
                  {c.publishingState}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </PageSection>
  );
}
