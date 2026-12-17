import {
  DEFAULT_RESUME_DATA,
  EDUCATION_LEVELS,
  type CareerPathSummary,
  type EducationLevel,
  type ResumeCertification,
  type ResumeData,
  type ResumeProfilePayload,
  type ResumeProject,
  type ResumeUpdateInput,
  type SpecializationSummary,
  type StreamSummary,
  type StudentAchievementsState,
} from '@focusly/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Code2,
  ExternalLink,
  FolderGit2,
  Globe,
  GraduationCap,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageSection } from '../../components/layout/PageSection.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Select,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';
import { usePreferencesStore } from '../../lib/preferencesStore.js';

type EditableSection =
  | 'personal'
  | 'objective'
  | 'education'
  | 'skills'
  | 'certifications'
  | 'projects'
  | 'preferences'
  | null;

function SectionBanner({
  tint,
  eyebrow,
  title,
  icon,
  sourceLabel,
  isEditing,
  onToggleEdit,
  disabled,
}: {
  tint: 'sky' | 'mint' | 'peach' | 'lavender' | 'amber';
  eyebrow: string;
  title: string;
  icon: React.ReactNode;
  sourceLabel: string;
  isEditing: boolean;
  onToggleEdit: () => void;
  disabled?: boolean;
}) {
  return (
    <div
      className={`neu-tint-${tint} mx-5 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5 shadow-[-3px_-3px_8px_rgba(255,255,255,0.85),4px_5px_12px_rgba(148,163,184,0.22)]`}
    >
      <div className="flex items-center gap-3">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/75 shadow-sm">
          {icon}
        </span>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">{eyebrow}</p>
          <h2 className="text-base font-bold">{title}</h2>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Badge tone="neutral">{sourceLabel}</Badge>
        <Button size="sm" variant="outline" onClick={onToggleEdit} disabled={disabled}>
          {isEditing ? (
            <>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Close</span>
            </>
          ) : (
            <>
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

export function ProfileOnboardingPage() {
  const { user, accessToken } = useAuthStore();
  const { lowBandwidthMode, captionsEnabled } = usePreferencesStore();
  const queryClient = useQueryClient();

  const [editingSection, setEditingSection] = useState<EditableSection>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Manual Resume Draft States
  const [personalDraft, setPersonalDraft] = useState(DEFAULT_RESUME_DATA.personal);
  const [objectiveDraft, setObjectiveDraft] = useState('');
  const [educationDraft, setEducationDraft] = useState(DEFAULT_RESUME_DATA.education);
  const [educationLevelDraft, setEducationLevelDraft] = useState<EducationLevel>('undergraduate');
  const [standaloneDraft, setStandaloneDraft] = useState(false);
  const [streamIdDraft, setStreamIdDraft] = useState('');
  const [specializationIdDraft, setSpecializationIdDraft] = useState('');
  const [careerPathIdDraft, setCareerPathIdDraft] = useState('');

  const [skillsDraft, setSkillsDraft] = useState(DEFAULT_RESUME_DATA.skills);
  const [newSkillCategory, setNewSkillCategory] = useState<keyof ResumeData['skills']>('technical');
  const [newSkillText, setNewSkillText] = useState('');

  const [certificationsDraft, setCertificationsDraft] = useState<ResumeCertification[]>([]);
  const [newCert, setNewCert] = useState({
    name: '',
    issuer: '',
    issueDate: '',
    credentialUrl: '',
  });

  const [projectsDraft, setProjectsDraft] = useState<ResumeProject[]>([]);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projectForm, setProjectForm] = useState({
    name: '',
    description: '',
    technologiesText: '',
    githubUrl: '',
    liveDemoUrl: '',
  });

  const [careerPrefsDraft, setCareerPrefsDraft] = useState(DEFAULT_RESUME_DATA.careerPreferences);
  const [careerPurposeDraft, setCareerPurposeDraft] = useState('');
  const [weeklyHoursDraft, setWeeklyHoursDraft] = useState('6');
  const [localeDraft, setLocaleDraft] = useState('en');
  const [timezoneDraft, setTimezoneDraft] = useState(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  );
  const [preferredLanguageDraft, setPreferredLanguageDraft] = useState('en');
  const [highContrastDraft, setHighContrastDraft] = useState(false);
  const [screenReaderDraft, setScreenReaderDraft] = useState(false);

  const resumeQuery = useQuery({
    queryKey: ['learners', 'me', 'resume', user?.id],
    queryFn: () => apiRequest<ResumeProfilePayload>('/learners/me/resume', { accessToken }),
    enabled: Boolean(user && accessToken),
    retry: false,
  });

  const achievementsQuery = useQuery({
    queryKey: ['achievements', user?.id],
    queryFn: () =>
      apiRequest<{ state: StudentAchievementsState }>('/achievements', { accessToken }),
    enabled: Boolean(user && accessToken),
    retry: false,
  });

  const streamsQuery = useQuery({
    queryKey: ['catalog', 'streams'],
    queryFn: () => apiRequest<{ streams: StreamSummary[] }>('/catalog/streams'),
  });

  const specializationsQuery = useQuery({
    queryKey: ['catalog', 'specializations', streamIdDraft],
    queryFn: () =>
      apiRequest<{ specializations: SpecializationSummary[] }>(
        `/catalog/streams/${streamIdDraft}/specializations`,
      ),
    enabled: !standaloneDraft && Boolean(streamIdDraft),
  });

  const careersQuery = useQuery({
    queryKey: ['catalog', 'careers', specializationIdDraft],
    queryFn: () =>
      apiRequest<{ careers: CareerPathSummary[] }>(
        `/catalog/specializations/${specializationIdDraft}/careers`,
      ),
    enabled: !standaloneDraft && Boolean(specializationIdDraft),
  });

  useEffect(() => {
    const data = resumeQuery.data;
    if (!data) return;
    setPersonalDraft(data.manual.personal);
    setObjectiveDraft(data.manual.careerObjective);
    setEducationDraft(data.manual.education);
    setSkillsDraft(data.manual.skills);
    setCertificationsDraft(data.manual.certifications);
    setProjectsDraft(data.manual.projects);
    setCareerPrefsDraft(data.manual.careerPreferences);

    setEducationLevelDraft(data.auto.educationLevel);
    setStandaloneDraft(data.auto.standaloneMode);
    setStreamIdDraft(data.auto.streamId ?? '');
    setSpecializationIdDraft(data.auto.specializationId ?? '');
    setCareerPathIdDraft(data.auto.careerPathId ?? '');
    setCareerPurposeDraft(data.auto.careerPurpose);
    setWeeklyHoursDraft(String(data.auto.weeklyHoursTarget));

    if (data.profile) {
      setLocaleDraft(data.profile.locale);
      setTimezoneDraft(data.profile.timezone);
      setPreferredLanguageDraft(data.profile.preferredLanguage);
      setHighContrastDraft(data.profile.accessibility.highContrast);
      setScreenReaderDraft(data.profile.accessibility.screenReaderOptimized);
    }
  }, [resumeQuery.data]);

  async function saveResumePatch(patch: ResumeUpdateInput, successMsg: string) {
    setError(null);
    setSaveMessage(null);
    if (!accessToken) {
      setError('Please sign in to save your resume profile.');
      return;
    }
    setSaving(true);
    try {
      const updated = await apiRequest<ResumeProfilePayload>('/learners/me/resume', {
        method: 'PATCH',
        accessToken,
        body: JSON.stringify(patch),
      });
      queryClient.setQueryData(['learners', 'me', 'resume', user?.id], updated);
      await queryClient.invalidateQueries({ queryKey: ['learners', 'me', 'profile'] });
      setSaveMessage(successMsg);
      setEditingSection(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save profile changes.');
    } finally {
      setSaving(false);
    }
  }

  function handleAddSkill() {
    const trimmed = newSkillText.trim();
    if (!trimmed) return;
    const existing = skillsDraft[newSkillCategory];
    if (existing.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setNewSkillText('');
      return;
    }
    setSkillsDraft((prev) => ({
      ...prev,
      [newSkillCategory]: [...prev[newSkillCategory], trimmed],
    }));
    setNewSkillText('');
  }

  function handleRemoveSkill(category: keyof ResumeData['skills'], skill: string) {
    setSkillsDraft((prev) => ({
      ...prev,
      [category]: prev[category].filter((s) => s !== skill),
    }));
  }

  function handleAddCertification() {
    if (!newCert.name.trim() || !newCert.issuer.trim()) return;
    const item: ResumeCertification = {
      id: `cert-${Date.now()}`,
      name: newCert.name.trim(),
      issuer: newCert.issuer.trim(),
      issueDate: newCert.issueDate.trim(),
      credentialUrl: newCert.credentialUrl.trim(),
    };
    setCertificationsDraft((prev) => [...prev, item]);
    setNewCert({ name: '', issuer: '', issueDate: '', credentialUrl: '' });
  }

  function handleRemoveCertification(id: string) {
    setCertificationsDraft((prev) => prev.filter((c) => c.id !== id));
  }

  function handleSaveProjectDraft() {
    if (!projectForm.name.trim() || !projectForm.description.trim()) return;
    const technologies = projectForm.technologiesText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (editingProjectId) {
      setProjectsDraft((prev) =>
        prev.map((p) =>
          p.id === editingProjectId
            ? {
                ...p,
                name: projectForm.name.trim(),
                description: projectForm.description.trim(),
                technologies,
                githubUrl: projectForm.githubUrl.trim(),
                liveDemoUrl: projectForm.liveDemoUrl.trim(),
              }
            : p,
        ),
      );
      setEditingProjectId(null);
    } else {
      setProjectsDraft((prev) => [
        ...prev,
        {
          id: `proj-${Date.now()}`,
          name: projectForm.name.trim(),
          description: projectForm.description.trim(),
          technologies,
          githubUrl: projectForm.githubUrl.trim(),
          liveDemoUrl: projectForm.liveDemoUrl.trim(),
        },
      ]);
    }
    setProjectForm({
      name: '',
      description: '',
      technologiesText: '',
      githubUrl: '',
      liveDemoUrl: '',
    });
  }

  function handleEditProject(proj: ResumeProject) {
    setEditingProjectId(proj.id);
    setProjectForm({
      name: proj.name,
      description: proj.description,
      technologiesText: proj.technologies.join(', '),
      githubUrl: proj.githubUrl,
      liveDemoUrl: proj.liveDemoUrl,
    });
  }

  function handleDeleteProject(id: string) {
    setProjectsDraft((prev) => prev.filter((p) => p.id !== id));
  }

  const auto = resumeQuery.data?.auto;
  const manual = resumeQuery.data?.manual ?? DEFAULT_RESUME_DATA;
  const fullName = auto?.fullName ?? user?.displayName ?? 'Learner';
  const email = auto?.email ?? user?.email ?? 'Sign in to load account email';
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const streams = streamsQuery.data?.streams ?? [];
  const specializations = specializationsQuery.data?.specializations ?? [];
  const careers = careersQuery.data?.careers ?? [];
  const hackathons = achievementsQuery.data?.state.hackathons ?? [];
  const internships = achievementsQuery.data?.state.internships ?? [];

  return (
    <PageSection
      title="Resume-Based Learner Profile"
      description="Auto-synchronized from your Focusly learning records with editable personal, education, skill, certification, and project sections."
      stageTag="Resume Profile"
    >
      {!user && (
        <Alert tone="warning" title="Sign in to view & edit your saved resume profile">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          or{' '}
          <Link to="/register" className="font-semibold underline">
            register
          </Link>{' '}
          to automatically retrieve your Focusly learning records and persist manual edits to
          MongoDB.
        </Alert>
      )}

      {error && <Alert tone="error">{error}</Alert>}
      {saveMessage && <Alert tone="success">{saveMessage}</Alert>}

      {/* Top Resume Header Card */}
      <Card className="overflow-hidden">
        <div className="neu-tint-sky mx-5 mt-5 rounded-2xl px-6 py-5 shadow-[-3px_-3px_8px_rgba(255,255,255,0.85),4px_5px_12px_rgba(148,163,184,0.22)]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {manual.personal.photoUrl ? (
                <img
                  src={manual.personal.photoUrl}
                  alt={fullName}
                  className="h-20 w-20 rounded-2xl border-2 border-white object-cover shadow-md"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/90 text-2xl font-extrabold text-[#1D4ED8] shadow-[-3px_-3px_8px_rgba(255,255,255,0.9),4px_5px_12px_rgba(148,163,184,0.28)]">
                  {initials || 'FL'}
                </div>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-extrabold tracking-tight text-[#18212F]">
                    {fullName}
                  </h2>
                  <Badge tone="success">Auto-Synced</Badge>
                </div>
                <p className="mt-0.5 text-sm font-medium text-[#334155]">
                  {manual.careerPreferences.targetJobRole ||
                    auto?.careerPathTitle ||
                    auto?.specializationName ||
                    'Computer Science Learner'}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#334155]">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    {email}
                  </span>
                  {manual.personal.phoneNumber && (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      {manual.personal.phoneNumber}
                    </span>
                  )}
                  {manual.personal.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {manual.personal.location}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {manual.personal.linkedinUrl && (
                <a
                  href={manual.personal.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="tactile-pill-neutral inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                >
                  <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>LinkedIn</span>
                </a>
              )}
              {manual.personal.githubUrl && (
                <a
                  href={manual.personal.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="tactile-pill-neutral inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                >
                  <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>GitHub</span>
                </a>
              )}
              {manual.personal.portfolioUrl && (
                <a
                  href={manual.personal.portfolioUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="tactile-pill-neutral inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Portfolio</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <CardContent className="grid gap-3 pt-5 sm:grid-cols-4">
          <div className="neu-tint-mint rounded-2xl p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide">Learning Progress</p>
            <p className="mt-1 text-xl font-extrabold">{auto?.learningProgressPercent ?? 0}%</p>
          </div>
          <div className="neu-tint-sky rounded-2xl p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide">Active Courses</p>
            <p className="mt-1 text-xl font-extrabold">{auto?.courses.length ?? 0}</p>
          </div>
          <div className="neu-tint-lavender rounded-2xl p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide">Mastered Concepts</p>
            <p className="mt-1 text-xl font-extrabold">{auto?.masteredConcepts.length ?? 0}</p>
          </div>
          <div className="neu-tint-amber rounded-2xl p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide">
              Hackathons &amp; Internships
            </p>
            <p className="mt-1 text-xl font-extrabold">
              {(auto?.achievementsCount ?? 0) + (auto?.internshipsCount ?? 0)}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 1. Personal Information */}
      <Card className="overflow-hidden">
        <SectionBanner
          tint="sky"
          eyebrow="Section 1"
          title="Personal Information"
          icon={<User className="h-4 w-4 text-[#0C548A]" aria-hidden="true" />}
          sourceLabel="Auto + Manual"
          isEditing={editingSection === 'personal'}
          onToggleEdit={() => setEditingSection(editingSection === 'personal' ? null : 'personal')}
          disabled={!user}
        />
        <CardContent className="pt-5">
          {editingSection === 'personal' ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Full Name (Auto-Synced)" value={fullName} disabled />
                <Input label="Email Address (Auto-Synced)" value={email} disabled />
                <Input
                  label="Phone Number"
                  value={personalDraft.phoneNumber}
                  onChange={(e) => setPersonalDraft((p) => ({ ...p, phoneNumber: e.target.value }))}
                  placeholder="+91 98765 43210"
                />
                <Input
                  label="Location"
                  value={personalDraft.location}
                  onChange={(e) => setPersonalDraft((p) => ({ ...p, location: e.target.value }))}
                  placeholder="Chennai, India"
                />
                <Input
                  label="LinkedIn Profile URL"
                  value={personalDraft.linkedinUrl}
                  onChange={(e) => setPersonalDraft((p) => ({ ...p, linkedinUrl: e.target.value }))}
                  placeholder="https://linkedin.com/in/username"
                />
                <Input
                  label="GitHub Profile URL"
                  value={personalDraft.githubUrl}
                  onChange={(e) => setPersonalDraft((p) => ({ ...p, githubUrl: e.target.value }))}
                  placeholder="https://github.com/username"
                />
                <Input
                  label="Portfolio URL"
                  value={personalDraft.portfolioUrl}
                  onChange={(e) =>
                    setPersonalDraft((p) => ({ ...p, portfolioUrl: e.target.value }))
                  }
                  placeholder="https://yourportfolio.dev"
                />
                <Input
                  label="Profile Photo URL (Optional)"
                  value={personalDraft.photoUrl}
                  onChange={(e) => setPersonalDraft((p) => ({ ...p, photoUrl: e.target.value }))}
                  placeholder="https://..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditingSection(null)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() =>
                    saveResumePatch({ personal: personalDraft }, 'Personal information saved.')
                  }
                >
                  {saving ? 'Saving...' : 'Save Personal Info'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-xs font-semibold text-[#64748B]">Full Name (Auto)</p>
                <p className="mt-0.5 font-semibold text-[#18212F]">{fullName}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#64748B]">Email (Auto)</p>
                <p className="mt-0.5 font-semibold text-[#18212F]">{email}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#64748B]">Phone Number (Manual)</p>
                <p className="mt-0.5 text-[#3F4B5E]">
                  {manual.personal.phoneNumber || 'Not added yet'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#64748B]">Location (Manual)</p>
                <p className="mt-0.5 text-[#3F4B5E]">
                  {manual.personal.location || 'Not added yet'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#64748B]">LinkedIn (Manual)</p>
                <p className="mt-0.5 truncate text-[#3F4B5E]">
                  {manual.personal.linkedinUrl || 'Not added yet'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#64748B]">GitHub (Manual)</p>
                <p className="mt-0.5 truncate text-[#3F4B5E]">
                  {manual.personal.githubUrl || 'Not added yet'}
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. Career Objective */}
      <Card className="overflow-hidden">
        <SectionBanner
          tint="lavender"
          eyebrow="Section 2"
          title="Career Objective"
          icon={<Sparkles className="h-4 w-4 text-[#5B21B6]" aria-hidden="true" />}
          sourceLabel="Manual"
          isEditing={editingSection === 'objective'}
          onToggleEdit={() =>
            setEditingSection(editingSection === 'objective' ? null : 'objective')
          }
          disabled={!user}
        />
        <CardContent className="pt-5">
          {editingSection === 'objective' ? (
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-[#18212F]">
                Professional Summary / Career Objective
                <textarea
                  rows={4}
                  value={objectiveDraft}
                  onChange={(e) => setObjectiveDraft(e.target.value)}
                  placeholder="Write a concise 2–3 sentence summary of your engineering strengths, specialization, and target roles..."
                  className="tactile-input mt-1.5 block w-full rounded-2xl px-4 py-3 text-sm text-[#18212F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                />
              </label>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditingSection(null)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() =>
                    saveResumePatch({ careerObjective: objectiveDraft }, 'Career objective saved.')
                  }
                >
                  {saving ? 'Saving...' : 'Save Objective'}
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-[#3F4B5E]">
              {manual.careerObjective ||
                'No career objective written yet. Click Edit to add a short professional introduction.'}
            </p>
          )}
        </CardContent>
      </Card>

      {/* 3. Education */}
      <Card className="overflow-hidden">
        <SectionBanner
          tint="mint"
          eyebrow="Section 3"
          title="Education"
          icon={<GraduationCap className="h-4 w-4 text-[#135E3D]" aria-hidden="true" />}
          sourceLabel="Auto + Manual"
          isEditing={editingSection === 'education'}
          onToggleEdit={() =>
            setEditingSection(editingSection === 'education' ? null : 'education')
          }
          disabled={!user}
        />
        <CardContent className="pt-5">
          {editingSection === 'education' ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Institution Name"
                  value={educationDraft.institutionName}
                  onChange={(e) =>
                    setEducationDraft((p) => ({ ...p, institutionName: e.target.value }))
                  }
                  placeholder="e.g. Sri Eshwar College of Engineering"
                />
                <Input
                  label="Degree / Course"
                  value={educationDraft.degreeOrCourse}
                  onChange={(e) =>
                    setEducationDraft((p) => ({ ...p, degreeOrCourse: e.target.value }))
                  }
                  placeholder="e.g. B.E. Computer Science and Engineering"
                />
                <Input
                  label="Academic Year"
                  value={educationDraft.academicYear}
                  onChange={(e) =>
                    setEducationDraft((p) => ({ ...p, academicYear: e.target.value }))
                  }
                  placeholder="e.g. 2nd Year"
                />
                <Input
                  label="Graduation Year"
                  value={educationDraft.graduationYear}
                  onChange={(e) =>
                    setEducationDraft((p) => ({ ...p, graduationYear: e.target.value }))
                  }
                  placeholder="e.g. 2029"
                />
                <Select
                  label="Education Level (Synced)"
                  value={educationLevelDraft}
                  onChange={(e) => setEducationLevelDraft(e.target.value as EducationLevel)}
                  options={EDUCATION_LEVELS.map((lvl) => ({
                    value: lvl,
                    label: lvl.replace(/_/g, ' '),
                  }))}
                />
                <Select
                  label="Educational Stream (Synced)"
                  value={streamIdDraft}
                  onChange={(e) => {
                    setStreamIdDraft(e.target.value);
                    setSpecializationIdDraft('');
                    setCareerPathIdDraft('');
                    setStandaloneDraft(false);
                  }}
                  options={[
                    { value: '', label: 'Select stream...' },
                    ...streams.map((s) => ({ value: s.id, label: s.name })),
                  ]}
                />
                <Select
                  label="Specialization (Synced)"
                  value={specializationIdDraft}
                  onChange={(e) => {
                    setSpecializationIdDraft(e.target.value);
                    setCareerPathIdDraft('');
                  }}
                  disabled={!streamIdDraft}
                  options={[
                    { value: '', label: 'Select specialization...' },
                    ...specializations.map((sp) => ({ value: sp.id, label: sp.name })),
                  ]}
                />
                <Select
                  label="Target Career Pathway (Synced)"
                  value={careerPathIdDraft}
                  onChange={(e) => setCareerPathIdDraft(e.target.value)}
                  disabled={!specializationIdDraft}
                  options={[
                    { value: '', label: 'Select career pathway...' },
                    ...careers.map((c) => ({ value: c.id, label: c.title })),
                  ]}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditingSection(null)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() =>
                    saveResumePatch(
                      {
                        education: educationDraft,
                        educationLevel: educationLevelDraft,
                        standaloneMode: standaloneDraft,
                        streamId: streamIdDraft || null,
                        specializationId: specializationIdDraft || null,
                        careerPathId: careerPathIdDraft || null,
                      },
                      'Education details saved.',
                    )
                  }
                >
                  {saving ? 'Saving...' : 'Save Education'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="tactile-surface rounded-2xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                    Academic Institution
                  </p>
                  <Badge tone="neutral">Manual</Badge>
                </div>
                <p className="mt-1.5 text-base font-bold text-[#18212F]">
                  {manual.education.institutionName || 'Institution not specified'}
                </p>
                <p className="mt-0.5 text-sm text-[#3F4B5E]">
                  {manual.education.degreeOrCourse || 'Degree / Course not specified'}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#64748B]">
                  <span>Year: {manual.education.academicYear || '—'}</span>
                  <span>&middot;</span>
                  <span>Graduation: {manual.education.graduationYear || '—'}</span>
                </div>
              </div>

              <div className="tactile-surface rounded-2xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                    Focusly Academic Pathway
                  </p>
                  <Badge tone="success">Auto-Synced</Badge>
                </div>
                <p className="mt-1.5 text-base font-bold text-[#18212F]">
                  {auto?.specializationName || 'No specialization selected'}
                </p>
                <p className="mt-0.5 text-sm text-[#3F4B5E]">
                  Stream: {auto?.streamName || (auto?.standaloneMode ? 'Standalone' : 'Not set')}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#64748B]">
                  <span className="capitalize">
                    Level: {(auto?.educationLevel ?? 'undergraduate').replace(/_/g, ' ')}
                  </span>
                  {auto?.careerPathTitle && (
                    <>
                      <span>&middot;</span>
                      <span>Pathway: {auto.careerPathTitle}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. Skills */}
      <Card className="overflow-hidden">
        <SectionBanner
          tint="peach"
          eyebrow="Section 4"
          title="Skills"
          icon={<Code2 className="h-4 w-4 text-[#9A4312]" aria-hidden="true" />}
          sourceLabel="Auto + Manual"
          isEditing={editingSection === 'skills'}
          onToggleEdit={() => setEditingSection(editingSection === 'skills' ? null : 'skills')}
          disabled={!user}
        />
        <CardContent className="space-y-4 pt-5">
          {editingSection === 'skills' ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <Select
                  label="Skill Category"
                  value={newSkillCategory}
                  onChange={(e) =>
                    setNewSkillCategory(e.target.value as keyof ResumeData['skills'])
                  }
                  options={[
                    { value: 'technical', label: 'Technical Skills' },
                    { value: 'programmingLanguages', label: 'Programming Languages' },
                    { value: 'frameworksAndTechnologies', label: 'Frameworks & Technologies' },
                    { value: 'softSkills', label: 'Soft Skills' },
                  ]}
                />
                <Input
                  label="Add Skill"
                  value={newSkillText}
                  onChange={(e) => setNewSkillText(e.target.value)}
                  placeholder="e.g. TypeScript, Docker, Teamwork"
                />
                <div className="flex items-end">
                  <Button type="button" variant="secondary" size="md" onClick={handleAddSkill}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Skill</span>
                  </Button>
                </div>
              </div>

              {(
                [
                  { key: 'technical', label: 'Technical Skills' },
                  { key: 'programmingLanguages', label: 'Programming Languages' },
                  { key: 'frameworksAndTechnologies', label: 'Frameworks & Technologies' },
                  { key: 'softSkills', label: 'Soft Skills' },
                ] as const
              ).map((group) => (
                <div key={group.key} className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                    {group.label}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {skillsDraft[group.key].length === 0 ? (
                      <span className="text-xs text-[#64748B]">None added yet</span>
                    ) : (
                      skillsDraft[group.key].map((skill) => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => handleRemoveSkill(group.key, skill)}
                          className="tactile-pill-neutral inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold hover:text-red-700"
                          title={`Remove ${skill}`}
                        >
                          <span>{skill}</span>
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ))}

              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditingSection(null)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() => saveResumePatch({ skills: skillsDraft }, 'Skills updated.')}
                >
                  {saving ? 'Saving...' : 'Save Skills'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                    Auto-Retrieved from Courses &amp; Mastery
                  </p>
                  <Badge tone="success">Auto-Synced</Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(auto?.autoSkills ?? []).length === 0 &&
                  (auto?.masteredConcepts ?? []).length === 0 ? (
                    <span className="text-xs text-[#64748B]">
                      Enroll in a specialization or complete assessments to auto-populate skills.
                    </span>
                  ) : (
                    Array.from(
                      new Set([...(auto?.autoSkills ?? []), ...(auto?.masteredConcepts ?? [])]),
                    ).map((skill) => (
                      <Badge key={skill} tone="brand">
                        {skill}
                      </Badge>
                    ))
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {(
                  [
                    { key: 'technical', label: 'Technical Skills' },
                    { key: 'programmingLanguages', label: 'Programming Languages' },
                    { key: 'frameworksAndTechnologies', label: 'Frameworks & Technologies' },
                    { key: 'softSkills', label: 'Soft Skills' },
                  ] as const
                ).map((group) => (
                  <div key={group.key} className="tactile-surface rounded-2xl p-3.5">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#64748B]">
                      {group.label}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {manual.skills[group.key].length === 0 ? (
                        <span className="text-xs text-[#64748B]">No manual entries</span>
                      ) : (
                        manual.skills[group.key].map((skill) => (
                          <Badge key={skill} tone="neutral">
                            {skill}
                          </Badge>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 5. Learning & Certifications */}
      <Card className="overflow-hidden">
        <SectionBanner
          tint="amber"
          eyebrow="Section 5"
          title="Learning & Certifications"
          icon={<Award className="h-4 w-4 text-[#854D0E]" aria-hidden="true" />}
          sourceLabel="Auto + Manual"
          isEditing={editingSection === 'certifications'}
          onToggleEdit={() =>
            setEditingSection(editingSection === 'certifications' ? null : 'certifications')
          }
          disabled={!user}
        />
        <CardContent className="space-y-4 pt-5">
          {/* Auto-Synced Courses */}
          <div>
            <div className="mb-2 flex items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                Course Progress &amp; Completed Courses
              </p>
              <Badge tone="success">Auto-Synced</Badge>
            </div>
            {(auto?.courses ?? []).length === 0 ? (
              <p className="text-xs text-[#64748B]">No enrolled courses recorded yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {(auto?.courses ?? []).map((course) => (
                  <div key={course.id} className="tactile-surface rounded-2xl p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                        <p className="text-sm font-bold text-[#18212F]">{course.title}</p>
                      </div>
                      <Badge tone={course.status === 'completed' ? 'success' : 'warning'}>
                        {course.status === 'completed' ? 'Completed' : 'In Progress'}
                      </Badge>
                    </div>
                    <p className="mt-2 text-xs text-[#3F4B5E]">
                      {course.completedTopics} / {course.totalTopics} topics completed (
                      {course.progressPercent}%)
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Synced Achievements & Internships */}
          {(hackathons.length > 0 || internships.length > 0) && (
            <div className="grid gap-3 sm:grid-cols-2">
              {hackathons.map((h) => (
                <div key={h.id} className="tactile-surface rounded-2xl p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#18212F]">{h.title}</span>
                    <Badge tone="brand">{h.status}</Badge>
                  </div>
                  <p className="mt-1 text-[#64748B]">
                    {h.platform} &middot; {h.date}
                  </p>
                </div>
              ))}
              {internships.map((intern) => (
                <div key={intern.id} className="tactile-surface rounded-2xl p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#18212F]">
                      {intern.role} — {intern.company}
                    </span>
                    <Badge tone={intern.status === 'completed' ? 'success' : 'warning'}>
                      {intern.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[#64748B]">
                    {intern.domain} &middot; {intern.duration}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Manual Certifications */}
          <div>
            <div className="mb-2 flex items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                Certifications
              </p>
              <Badge tone="neutral">Manual</Badge>
            </div>
            {editingSection === 'certifications' ? (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Certification Name"
                    value={newCert.name}
                    onChange={(e) => setNewCert((c) => ({ ...c, name: e.target.value }))}
                    placeholder="e.g. AWS Certified Cloud Practitioner"
                  />
                  <Input
                    label="Issuing Organization"
                    value={newCert.issuer}
                    onChange={(e) => setNewCert((c) => ({ ...c, issuer: e.target.value }))}
                    placeholder="e.g. Amazon Web Services"
                  />
                  <Input
                    label="Issue Date"
                    value={newCert.issueDate}
                    onChange={(e) => setNewCert((c) => ({ ...c, issueDate: e.target.value }))}
                    placeholder="e.g. Oct 2026"
                  />
                  <Input
                    label="Credential URL (Optional)"
                    value={newCert.credentialUrl}
                    onChange={(e) => setNewCert((c) => ({ ...c, credentialUrl: e.target.value }))}
                    placeholder="https://..."
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleAddCertification}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Certification</span>
                </Button>

                {certificationsDraft.length > 0 && (
                  <div className="space-y-2">
                    {certificationsDraft.map((cert) => (
                      <div
                        key={cert.id}
                        className="tactile-surface flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#18212F]">{cert.name}</p>
                          <p className="text-[#64748B]">
                            {cert.issuer} {cert.issueDate ? `· ${cert.issueDate}` : ''}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleRemoveCertification(cert.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" aria-hidden="true" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditingSection(null)}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    disabled={saving}
                    onClick={() =>
                      saveResumePatch(
                        { certifications: certificationsDraft },
                        'Certifications saved.',
                      )
                    }
                  >
                    {saving ? 'Saving...' : 'Save Certifications'}
                  </Button>
                </div>
              </div>
            ) : manual.certifications.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                No manual certifications added yet. Click Edit to add certificates.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {manual.certifications.map((cert) => (
                  <div key={cert.id} className="tactile-surface rounded-2xl p-4 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#18212F]">{cert.name}</p>
                        <p className="mt-0.5 text-[#3F4B5E]">
                          {cert.issuer} {cert.issueDate ? `· ${cert.issueDate}` : ''}
                        </p>
                      </div>
                      <CheckCircle2 className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                    </div>
                    {cert.credentialUrl && (
                      <a
                        href={cert.credentialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 font-semibold text-[#2563EB] underline"
                      >
                        <span>View Credential</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 6. Projects */}
      <Card className="overflow-hidden">
        <SectionBanner
          tint="sky"
          eyebrow="Section 6"
          title="Projects"
          icon={<FolderGit2 className="h-4 w-4 text-[#0C548A]" aria-hidden="true" />}
          sourceLabel="Manual"
          isEditing={editingSection === 'projects'}
          onToggleEdit={() => setEditingSection(editingSection === 'projects' ? null : 'projects')}
          disabled={!user}
        />
        <CardContent className="pt-5">
          {editingSection === 'projects' ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Project Name"
                  value={projectForm.name}
                  onChange={(e) => setProjectForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Focusly Adaptive LMS"
                />
                <Input
                  label="Technologies Used (comma-separated)"
                  value={projectForm.technologiesText}
                  onChange={(e) =>
                    setProjectForm((p) => ({ ...p, technologiesText: e.target.value }))
                  }
                  placeholder="React, TypeScript, Node.js, MongoDB"
                />
                <Input
                  label="GitHub Repository URL"
                  value={projectForm.githubUrl}
                  onChange={(e) => setProjectForm((p) => ({ ...p, githubUrl: e.target.value }))}
                  placeholder="https://github.com/..."
                />
                <Input
                  label="Live Demo URL"
                  value={projectForm.liveDemoUrl}
                  onChange={(e) => setProjectForm((p) => ({ ...p, liveDemoUrl: e.target.value }))}
                  placeholder="https://..."
                />
              </div>
              <label className="block text-sm font-semibold text-[#18212F]">
                Project Description
                <textarea
                  rows={3}
                  value={projectForm.description}
                  onChange={(e) => setProjectForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe what you built, your role, and measurable outcomes..."
                  className="tactile-input mt-1.5 block w-full rounded-2xl px-4 py-2.5 text-sm text-[#18212F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                />
              </label>
              <Button type="button" size="sm" variant="secondary" onClick={handleSaveProjectDraft}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{editingProjectId ? 'Update Project' : 'Add Project'}</span>
              </Button>

              {projectsDraft.length > 0 && (
                <div className="space-y-2">
                  {projectsDraft.map((proj) => (
                    <div
                      key={proj.id}
                      className="tactile-surface flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#18212F]">{proj.name}</p>
                        <p className="text-[#64748B]">{proj.technologies.join(', ')}</p>
                      </div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" onClick={() => handleEditProject(proj)}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteProject(proj.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditingSection(null)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() => saveResumePatch({ projects: projectsDraft }, 'Projects saved.')}
                >
                  {saving ? 'Saving...' : 'Save Projects'}
                </Button>
              </div>
            </div>
          ) : manual.projects.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              No projects added yet. Click Edit to showcase your work with technology tags and
              links.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {manual.projects.map((proj) => (
                <div key={proj.id} className="tactile-surface rounded-2xl p-4">
                  <p className="text-base font-bold text-[#18212F]">{proj.name}</p>
                  <p className="mt-1 text-sm text-[#3F4B5E]">{proj.description}</p>
                  {proj.technologies.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {proj.technologies.map((tech) => (
                        <Badge key={tech} tone="brand">
                          {tech}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {proj.githubUrl && (
                      <a
                        href={proj.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="tactile-pill-neutral inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                      >
                        <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>GitHub</span>
                      </a>
                    )}
                    {proj.liveDemoUrl && (
                      <a
                        href={proj.liveDemoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="tactile-pill-mint inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Live Demo</span>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 7. Career Preferences & Accessibility */}
      <Card className="overflow-hidden">
        <SectionBanner
          tint="lavender"
          eyebrow="Section 7"
          title="Career Preferences & Study Settings"
          icon={<Briefcase className="h-4 w-4 text-[#5B21B6]" aria-hidden="true" />}
          sourceLabel="Auto + Manual"
          isEditing={editingSection === 'preferences'}
          onToggleEdit={() =>
            setEditingSection(editingSection === 'preferences' ? null : 'preferences')
          }
          disabled={!user}
        />
        <CardContent className="pt-5">
          {editingSection === 'preferences' ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Career Purpose"
                  value={careerPurposeDraft}
                  onChange={(e) => setCareerPurposeDraft(e.target.value)}
                  placeholder="e.g. Build scalable full-stack web applications"
                />
                <Input
                  label="Target Job Role"
                  value={careerPrefsDraft.targetJobRole}
                  onChange={(e) =>
                    setCareerPrefsDraft((p) => ({ ...p, targetJobRole: e.target.value }))
                  }
                  placeholder="e.g. Full-Stack MERN Developer"
                />
                <Input
                  label="Preferred Career Domain"
                  value={careerPrefsDraft.preferredCareerDomain}
                  onChange={(e) =>
                    setCareerPrefsDraft((p) => ({ ...p, preferredCareerDomain: e.target.value }))
                  }
                  placeholder="e.g. Web Engineering / SaaS"
                />
                <Input
                  label="Weekly Study Hours"
                  type="number"
                  min={1}
                  max={80}
                  value={weeklyHoursDraft}
                  onChange={(e) => setWeeklyHoursDraft(e.target.value)}
                />
                <Input
                  label="Locale"
                  value={localeDraft}
                  onChange={(e) => setLocaleDraft(e.target.value)}
                />
                <Input
                  label="Timezone"
                  value={timezoneDraft}
                  onChange={(e) => setTimezoneDraft(e.target.value)}
                />
                <Input
                  label="Preferred Learning Language"
                  value={preferredLanguageDraft}
                  onChange={(e) => setPreferredLanguageDraft(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap gap-6 pt-1 text-sm text-[#18212F]">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={highContrastDraft}
                    onChange={(e) => setHighContrastDraft(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>High-contrast visual cues</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={screenReaderDraft}
                    onChange={(e) => setScreenReaderDraft(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>Screen-reader optimized summaries</span>
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditingSection(null)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() =>
                    saveResumePatch(
                      {
                        careerPreferences: careerPrefsDraft,
                        careerPurpose: careerPurposeDraft,
                        weeklyHoursTarget: Number(weeklyHoursDraft) || 6,
                        locale: localeDraft,
                        timezone: timezoneDraft,
                        preferredLanguage: preferredLanguageDraft,
                        accessibility: {
                          captionsEnabled,
                          lowBandwidthMode,
                          highContrast: highContrastDraft,
                          screenReaderOptimized: screenReaderDraft,
                        },
                      },
                      'Career preferences & study settings saved.',
                    )
                  }
                >
                  {saving ? 'Saving...' : 'Save Preferences'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div className="tactile-surface rounded-2xl p-3.5">
                <p className="text-xs font-semibold text-[#64748B]">Career Purpose (Synced)</p>
                <p className="mt-1 font-semibold text-[#18212F]">
                  {auto?.careerPurpose || 'Not specified'}
                </p>
              </div>
              <div className="tactile-surface rounded-2xl p-3.5">
                <p className="text-xs font-semibold text-[#64748B]">Target Job Role (Manual)</p>
                <p className="mt-1 font-semibold text-[#18212F]">
                  {manual.careerPreferences.targetJobRole || 'Not specified'}
                </p>
              </div>
              <div className="tactile-surface rounded-2xl p-3.5">
                <p className="text-xs font-semibold text-[#64748B]">Preferred Domain (Manual)</p>
                <p className="mt-1 font-semibold text-[#18212F]">
                  {manual.careerPreferences.preferredCareerDomain || 'Not specified'}
                </p>
              </div>
              <div className="tactile-surface rounded-2xl p-3.5">
                <p className="text-xs font-semibold text-[#64748B]">Weekly Study Hours (Synced)</p>
                <p className="mt-1 font-semibold text-[#18212F]">
                  {auto?.weeklyHoursTarget ?? 6} hrs/week
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </PageSection>
  );
}
