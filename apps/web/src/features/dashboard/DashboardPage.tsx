import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  CalendarClock,
  Code2,
  Compass,
  Cpu,
  Eye,
  Gamepad2,
  GitBranch,
  Headphones,
  Layers,
  PlayCircle,
  RefreshCw,
  Rocket,
  Sparkles,
  Target,
  Trophy,
  UserCheck,
  Video,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageSection } from '../../components/layout/PageSection.js';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '../../components/ui/index.js';
import { usePreferencesStore } from '../../lib/preferencesStore.js';
import { OverviewPipeline3D, type PipelineNodeMeta } from './OverviewPipeline3D.js';

interface WorkflowStage extends PipelineNodeMeta {
  title: string;
  route: string;
  routeLabel: string;
  tint: string;
  highlights: string[];
  outcome: string;
}

const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    id: 'auth-profile',
    step: 1,
    label: 'Login & Profile',
    title: 'Sign In & Resume Learner Profile',
    color: '#38bdf8',
    route: '/profile',
    routeLabel: 'Open Profile',
    tint: 'neu-tint-sky',
    highlights: [
      'Secure JWT + refresh cookie sign-in & registration',
      'Auto-synced resume profile from MongoDB learner records',
      'Captures education, target role, skills & weekly study hours',
    ],
    outcome: 'Establishes persistent Learner Memory for every personalized step.',
  },
  {
    id: 'course-register',
    step: 2,
    label: 'Course Register',
    title: 'Explore & Enroll in Structured Specializations',
    color: '#34d399',
    route: '/explore',
    routeLabel: 'Explore Courses',
    tint: 'neu-tint-mint',
    highlights: [
      '5-level CS & Full-Stack tracks (MERN, Java, Python, AI/ML, Cloud)',
      'Curated Documentation & YouTube Learning Resources per topic',
      'Diagnostic & 3-level readiness check to calibrate starting level',
    ],
    outcome: 'Maps your syllabus into trackable levels, topics, and milestones.',
  },
  {
    id: 'daily-routine',
    step: 3,
    label: 'Daily Routine',
    title: 'Daily Study Planner & Cognitive Breaks',
    color: '#fbbf24',
    route: '/roadmap',
    routeLabel: 'Daily Goals & Routines',
    tint: 'neu-tint-amber',
    highlights: [
      'Minimum 3-hour (up to 6+ hr) daily routine auto-built from your course',
      'Pairs concept teaching, assessments & coding platform tasks',
      'Inserts Brain Games & Learning Strategy breaks to prevent burnout',
    ],
    outcome: 'Turns long-term goals into consistent daily execution.',
  },
  {
    id: 'ai-teaching',
    step: 4,
    label: 'AI Teaching',
    title: 'Guided Teaching, AI Tutor, Whiteboard & Live Classes',
    color: '#a78bfa',
    route: '/course-journey',
    routeLabel: 'Course Journey',
    tint: 'neu-tint-lavender',
    highlights: [
      'Guided Learning breaks topics into sequential, resumable sections',
      'AI Tutor supports text/voice input, TTS voice replies & real-world examples',
      'Interactive AI Whiteboard (Gemma 3 4B) + YouTube timestamped AI summaries',
      'LiveKit classrooms with screen share & 2-min chunked AI audio summaries',
    ],
    outcome: 'Adapts explanations to your understanding level and learning style.',
  },
  {
    id: 'assessment-revision',
    step: 5,
    label: 'Tests & Revision',
    title: 'Topic Assessments & Adaptive Revision Loop',
    color: '#fb7185',
    route: '/assessments/three-level',
    routeLabel: 'View Assessments',
    tint: 'neu-tint-peach',
    highlights: [
      'Conceptual, application & practical tests after teaching sections',
      'Scores below mastery threshold trigger targeted weak-concept revision',
      'Re-teaches with fresh examples + Whiteboard diagrams & new questions',
    ],
    outcome: 'Ensures true mastery before unlocking the next stage.',
  },
  {
    id: 'coding-platforms',
    step: 6,
    label: 'Coding Platforms',
    title: 'Built-In Code Practice & External Coding Sync',
    color: '#60a5fa',
    route: '/coding-practice',
    routeLabel: 'Coding Practice',
    tint: 'neu-tint-sky',
    highlights: [
      'Easy, medium & hard topic-aligned problems with built-in code runner',
      'Automated test-case evaluation & coding performance memory',
      'Links LeetCode, HackerRank, CodeChef & GitHub into daily tracking',
    ],
    outcome: 'Bridges theory directly into interview-grade problem solving.',
  },
  {
    id: 'hackathons-career',
    step: 7,
    label: 'Hackathons & Goals',
    title: 'Hackathons, Internships & Career Proof',
    color: '#2dd4bf',
    route: '/achievements',
    routeLabel: 'Achievements & Opportunities',
    tint: 'neu-tint-mint',
    highlights: [
      'Integrates Unstop, Devpost & DoraHacks for hackathons & events',
      'Tracks Internshala & Unstop internships alongside 2026 activity heatmaps',
      'Updates your verified badges, projects & resume profile automatically',
    ],
    outcome: 'Converts learning progress into real-world credentials.',
  },
];

const LEARNING_STYLES = [
  {
    title: 'Visual Learners',
    icon: Eye,
    tint: 'neu-tint-sky',
    tools: ['AI Whiteboard (Gemma 3 4B)', 'Course Journey Map', '3D & Concept Diagrams'],
  },
  {
    title: 'Auditory & Voice',
    icon: Headphones,
    tint: 'neu-tint-lavender',
    tools: ['Voice Input AI Tutor', 'Text-to-Speech Replies', 'LiveKit 2-Min Audio Summary'],
  },
  {
    title: 'Video-First',
    icon: PlayCircle,
    tint: 'neu-tint-peach',
    tools: ['Embedded YouTube Player', 'Timestamped AI Summaries', 'Explain Current Moment'],
  },
  {
    title: 'Hands-On Practice',
    icon: Code2,
    tint: 'neu-tint-mint',
    tools: ['In-App Code Editor & Tests', 'Brain Games Breaks', 'Real-World Projects'],
  },
];

const PLATFORM_GROUPS = [
  {
    category: 'Coding & Dev Platforms',
    icon: Code2,
    tint: 'neu-tint-sky',
    glowClass:
      'ring-1 ring-cyan-400/50 bg-gradient-to-br from-sky-50 via-indigo-50 to-fuchsia-50 shadow-[0_0_24px_rgba(56,189,248,0.28)]',
    pillClass:
      'bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 text-white shadow-[0_0_12px_rgba(59,130,246,0.4)]',
    items: ['Focusly Code Runner', 'LeetCode', 'HackerRank', 'CodeChef', 'GitHub'],
  },
  {
    category: 'Hackathons & Competitions',
    icon: Trophy,
    tint: 'neu-tint-amber',
    glowClass:
      'ring-1 ring-amber-400/60 bg-gradient-to-br from-amber-50 via-rose-50 to-purple-50 shadow-[0_0_24px_rgba(251,191,36,0.3)]',
    pillClass:
      'bg-gradient-to-r from-amber-500 via-pink-500 to-purple-600 text-white shadow-[0_0_12px_rgba(236,72,153,0.4)]',
    items: ['Unstop', 'Devpost', 'DoraHacks'],
  },
  {
    category: 'Internships & Career',
    icon: Award,
    tint: 'neu-tint-mint',
    glowClass:
      'ring-1 ring-emerald-400/60 bg-gradient-to-br from-emerald-50 via-cyan-50 to-sky-50 shadow-[0_0_24px_rgba(16,185,129,0.3)]',
    pillClass:
      'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white shadow-[0_0_12px_rgba(20,184,166,0.42)]',
    items: ['Internshala', 'Unstop Internships', 'Resume Profile'],
  },
  {
    category: 'AI & Live Media Stack',
    icon: Cpu,
    tint: 'neu-tint-lavender',
    glowClass:
      'ring-1 ring-violet-400/60 bg-gradient-to-br from-violet-50 via-fuchsia-50 to-sky-50 shadow-[0_0_24px_rgba(168,85,247,0.3)]',
    pillClass:
      'bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 text-white shadow-[0_0_12px_rgba(168,85,247,0.42)]',
    items: ['Ollama (Gemma 3 4B)', 'Gemini AI', 'LiveKit WebRTC', 'YouTube IFrame API'],
  },
];

const TREND_ALIGNMENTS = [
  {
    title: 'AI-Native Learning Workflow',
    icon: Sparkles,
    points: ['Local Gemma 3 4B privacy + Gemini enrichment', 'Interactive AI Whiteboard diagrams on demand'],
  },
  {
    title: 'Industry-Aligned 5-Level Depth',
    icon: Layers,
    points: ['From fundamentals to production SaaS capstones', 'Security, CI/CD, Docker & observability'],
  },
  {
    title: 'Habit & Focus Engineering',
    icon: CalendarClock,
    points: ['3–6+ hr structured daily study routines', 'Cognitive Brain Games to sustain deep focus'],
  },
  {
    title: 'Outcome-Driven Career Readiness',
    icon: Rocket,
    points: ['Coding challenges + Hackathons + Internships', 'Auto-updated resume & mastery proof'],
  },
];

export function OverviewPage() {
  const { lowBandwidthMode } = usePreferencesStore();
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const activeStage = WORKFLOW_STAGES[activeStageIdx] ?? WORKFLOW_STAGES[0]!;

  const pipelineNodes = useMemo<PipelineNodeMeta[]>(
    () =>
      WORKFLOW_STAGES.map(({ id, step, label, color }) => ({
        id,
        step,
        label,
        color,
      })),
    [],
  );

  return (
    <PageSection
      title="Overview"
      description="Visual architecture of Focusly's end-to-end personalized learning, coding, and career pipeline."
      stageTag="3D Workflow Map"
    >
      {/* 1. Interactive 3D Workflow Pipeline */}
      <motion.div
        initial={lowBandwidthMode ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
      >
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <GitBranch className="h-5 w-5 text-blue-600" aria-hidden="true" />
                  End-to-End Learning & Career Pipeline
                </CardTitle>
                <p className="mt-1 text-xs text-[#63656B]">
                  Select any stage in the 3D pipeline or stepper to inspect how Focusly guides a learner from login to career outcomes.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to="/explore">
                  <Button size="sm" variant="outline">
                    <Compass className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Explore Course
                  </Button>
                </Link>
                <Link to="/course-journey">
                  <Button size="sm">
                    Start Learning
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </Link>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Stepper Pills */}
            <div className="flex flex-wrap gap-2">
              {WORKFLOW_STAGES.map((stage, idx) => {
                const isSelected = idx === activeStageIdx;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setActiveStageIdx(idx)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      isSelected
                        ? 'bg-[#1F2024] text-white shadow-md'
                        : 'tactile-surface text-[#3A3D45] hover:bg-white/80'
                    }`}
                  >
                    {stage.step}. {stage.label}
                  </button>
                );
              })}
            </div>

            {/* 3D Scene + Active Stage Card */}
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <OverviewPipeline3D
                  nodes={pipelineNodes}
                  activeIndex={activeStageIdx}
                  lowBandwidthMode={lowBandwidthMode}
                  onSelectNode={setActiveStageIdx}
                />
              </div>

              <div className={`rounded-2xl p-5 lg:col-span-5 ${activeStage.tint} tactile-surface flex flex-col justify-between gap-4`}>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="brand">Stage {activeStage.step} of {WORKFLOW_STAGES.length}</Badge>
                    <span
                      className="h-3 w-3 rounded-full shadow-sm"
                      style={{ backgroundColor: activeStage.color }}
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="text-base font-bold text-[#1F2024]">{activeStage.title}</h3>
                  <ul className="space-y-2 text-xs text-[#3A3D45]">
                    {activeStage.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3 border-t border-black/5 pt-3">
                  <p className="text-xs font-medium text-[#1F2024]">
                    <span className="font-bold text-blue-700">Impact: </span>
                    {activeStage.outcome}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setActiveStageIdx((prev) => (prev - 1 + WORKFLOW_STAGES.length) % WORKFLOW_STAGES.length)
                        }
                      >
                        Prev
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setActiveStageIdx((prev) => (prev + 1) % WORKFLOW_STAGES.length)}
                      >
                        Next
                      </Button>
                    </div>
                    <Link to={activeStage.route}>
                      <Button size="sm">
                        {activeStage.routeLabel}
                        <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* 2. Personalized Learning & Learning-Style Alignment */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Brain className="h-4 w-4 text-violet-600" aria-hidden="true" />
              Personalized Learning & Learning-Style Alignment
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {LEARNING_STYLES.map((style) => {
              const Icon = style.icon;
              return (
                <div key={style.title} className={`rounded-2xl p-4 ${style.tint} tactile-surface space-y-2.5`}>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/80 text-[#1F2024] shadow-sm">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h4 className="text-sm font-bold text-[#1F2024]">{style.title}</h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {style.tools.map((tool) => (
                      <span
                        key={tool}
                        className="rounded-lg bg-white/75 px-2.5 py-1 text-[11px] font-semibold text-[#3A3D45]"
                      >
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Adaptive Revision Loop Visual */}
        <Card className="lg:col-span-4">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <RefreshCw className="h-4 w-4 text-rose-600" aria-hidden="true" />
              Adaptive Mastery Loop
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {[
              {
                step: '1. Teach',
                desc: 'Learner-memory tailored section delivery',
                glow: 'bg-gradient-to-r from-sky-50 via-indigo-50 to-violet-50 ring-1 ring-sky-400/50 shadow-[0_0_14px_rgba(56,189,248,0.22)]',
                badge: 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white',
              },
              {
                step: '2. Assess',
                desc: 'Conceptual, applied & practical check',
                glow: 'bg-gradient-to-r from-violet-50 via-fuchsia-50 to-pink-50 ring-1 ring-fuchsia-400/50 shadow-[0_0_14px_rgba(217,70,239,0.22)]',
                badge: 'bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white',
              },
              {
                step: '3. Diagnose',
                desc: 'Pinpoints weak concepts & repeated gaps',
                glow: 'bg-gradient-to-r from-rose-50 via-orange-50 to-amber-50 ring-1 ring-rose-400/50 shadow-[0_0_14px_rgba(244,63,94,0.22)]',
                badge: 'bg-gradient-to-r from-rose-500 to-amber-500 text-white',
              },
              {
                step: '4. Re-Teach',
                desc: 'New examples + AI Whiteboard diagram',
                glow: 'bg-gradient-to-r from-amber-50 via-emerald-50 to-teal-50 ring-1 ring-amber-400/50 shadow-[0_0_14px_rgba(245,158,11,0.22)]',
                badge: 'bg-gradient-to-r from-amber-500 to-emerald-500 text-white',
              },
              {
                step: '5. Master',
                desc: 'Fresh re-test unlocks next syllabus stage',
                glow: 'bg-gradient-to-r from-emerald-50 via-cyan-50 to-sky-50 ring-1 ring-emerald-400/50 shadow-[0_0_14px_rgba(16,185,129,0.24)]',
                badge: 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-white',
              },
            ].map((item) => (
              <div
                key={item.step}
                className={`tactile-surface flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${item.glow}`}
              >
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-sm ${item.badge}`}>
                  {item.step}
                </span>
                <span className="text-right font-medium text-[#3A3D45]">{item.desc}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* 3. Integrated Platforms Matrix */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            Integrated Coding, Hackathon, Internship & AI Platforms
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORM_GROUPS.map((group) => {
            const Icon = group.icon;
            return (
              <div key={group.category} className={`rounded-2xl p-4 ${group.tint} ${group.glowClass} tactile-surface space-y-3`}>
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-[#1F2024]" aria-hidden="true" />
                  <h4 className="text-xs font-bold uppercase tracking-wide text-[#1F2024]">
                    {group.category}
                  </h4>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((item) => (
                    <span
                      key={item}
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${group.pillClass}`}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* 4. Industry Trend & Career Goal Alignment */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Target className="h-4 w-4 text-amber-600" aria-hidden="true" />
            How Focusly Aligns with Current Industry Trends & Learner Goals
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TREND_ALIGNMENTS.map((trend) => {
            const Icon = trend.icon;
            return (
              <div key={trend.title} className="tactile-surface space-y-2 rounded-2xl p-4">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  <h4 className="text-sm font-bold text-[#1F2024]">{trend.title}</h4>
                </div>
                <ul className="space-y-1 text-xs text-[#63656B]">
                  {trend.points.map((pt) => (
                    <li key={pt}>• {pt}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Quick Navigation Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-4 tactile-surface bg-gradient-to-r from-cyan-100/90 via-fuchsia-100/85 to-amber-100/90 ring-1 ring-fuchsia-400/50 shadow-[0_0_30px_rgba(217,70,239,0.26),0_0_18px_rgba(56,189,248,0.22)]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1F2024]">
          <UserCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>Ready to jump into your active workflow?</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/ai-tutor">
            <Button
              size="sm"
              variant="outline"
              className="ring-1 ring-sky-400/60 shadow-[0_0_14px_rgba(56,189,248,0.4),0_0_8px_rgba(168,85,247,0.3)]"
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
              AI Tutor
            </Button>
          </Link>
          <Link to="/live-classes">
            <Button
              size="sm"
              variant="outline"
              className="ring-1 ring-fuchsia-400/60 shadow-[0_0_14px_rgba(217,70,239,0.4),0_0_8px_rgba(245,158,11,0.3)]"
            >
              <Video className="mr-1.5 h-3.5 w-3.5 text-fuchsia-600" aria-hidden="true" />
              Live Classes
            </Button>
          </Link>
          <Link to="/games">
            <Button
              size="sm"
              variant="outline"
              className="ring-1 ring-emerald-400/60 shadow-[0_0_14px_rgba(16,185,129,0.4),0_0_8px_rgba(56,189,248,0.3)]"
            >
              <Gamepad2 className="mr-1.5 h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Brain Games
            </Button>
          </Link>
        </div>
      </div>
    </PageSection>
  );
}
