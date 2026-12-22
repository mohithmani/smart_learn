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
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PencilLaptopDoodle,
  PencilLightbulbDoodle,
  PencilNotebookDoodle,
  PencilPaperPlaneDoodle,
  PencilRocketDoodle,
  PencilSproutDoodle,
  PencilTargetDoodle,
} from '../../components/ui/index.js';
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
    glowClass: 'bg-gradient-to-br from-sky-50 via-indigo-50 to-fuchsia-50 border-[2.5px] border-[#0E3B94]',
    pillClass:
      'pencil-grain bg-sky-600 text-white border-2 border-[#082359] shadow-[2px_2px_0px_rgba(14,59,148,0.32)]',
    items: ['Focusly Code Runner', 'LeetCode', 'HackerRank', 'CodeChef', 'GitHub'],
  },
  {
    category: 'Hackathons & Competitions',
    icon: Trophy,
    tint: 'neu-tint-amber',
    glowClass: 'bg-gradient-to-br from-amber-50 via-rose-50 to-purple-50 border-[2.5px] border-[#9A3412]',
    pillClass:
      'pencil-grain bg-amber-600 text-white border-2 border-[#7C2D12] shadow-[2px_2px_0px_rgba(154,52,18,0.32)]',
    items: ['Unstop', 'Devpost', 'DoraHacks'],
  },
  {
    category: 'Internships & Career',
    icon: Award,
    tint: 'neu-tint-mint',
    glowClass: 'bg-gradient-to-br from-emerald-50 via-cyan-50 to-sky-50 border-[2.5px] border-[#065F46]',
    pillClass:
      'pencil-grain bg-emerald-600 text-white border-2 border-[#064E3B] shadow-[2px_2px_0px_rgba(6,95,70,0.32)]',
    items: ['Internshala', 'Unstop Internships', 'Resume Profile'],
  },
  {
    category: 'AI & Live Media Stack',
    icon: Cpu,
    tint: 'neu-tint-lavender',
    glowClass: 'bg-gradient-to-br from-violet-50 via-fuchsia-50 to-sky-50 border-[2.5px] border-[#5B21B6]',
    pillClass:
      'pencil-grain bg-violet-600 text-white border-2 border-[#4C1D95] shadow-[2px_2px_0px_rgba(91,33,182,0.32)]',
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
      {/* Colored-Pencil Sketchbook Hero Banner */}
      <Card className="relative overflow-hidden bg-white sketch-hatch-green">
        <CardContent className="relative py-6 sm:px-8">
          <div className="flex flex-col items-center text-center">
            <div className="flex w-full items-center justify-between gap-2">
              <PencilRocketDoodle className="h-12 w-12 shrink-0 sm:h-14 sm:w-14" />
              <div className="flex flex-col items-center">
                <span className="font-sketch inline-flex items-center gap-2 text-3xl font-bold tracking-wider sm:text-4xl">
                  <span className="pencil-fill-blue">IDEA</span>
                  <span className="pencil-fill-green">SPROUT</span>
                  <PencilSproutDoodle className="h-8 w-8" />
                </span>
                <div className="sketch-brush-navy mt-2 px-5 py-1.5">
                  <span className="font-brush text-sm font-bold tracking-wide text-white sm:text-base">
                    Learn Today, Grow Tomorrow!
                  </span>
                </div>
              </div>
              <PencilPaperPlaneDoodle className="h-11 w-11 shrink-0 sm:h-12 sm:w-12" />
            </div>

            <h2 className="font-sketch mt-5 text-xl font-bold text-[#1D3F8B] sm:text-2xl">
              Got a career goal? Let&apos;s help it take flight!
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[#4E5F80]">
              Build your personalized roadmap, practice with AI tutoring and coding challenges,
              and track real mastery every step of the way.
            </p>

            <div className="mt-5 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
              <Link
                to="/explore"
                className="group flex flex-col items-center gap-1.5 rounded-2xl border-2 border-[#133478] bg-[#FAF3DC] p-3 text-center shadow-[3px_3px_0px_rgba(19,52,120,0.14)] transition-transform hover:-translate-y-0.5"
              >
                <PencilLightbulbDoodle className="h-9 w-9" />
                <span className="text-xs font-bold text-[#133478] group-hover:text-[#4F9B27]">
                  Explore Ideas
                </span>
              </Link>
              <Link
                to="/roadmap"
                className="group flex flex-col items-center gap-1.5 rounded-2xl border-2 border-[#133478] bg-[#FAF3DC] p-3 text-center shadow-[3px_3px_0px_rgba(19,52,120,0.14)] transition-transform hover:-translate-y-0.5"
              >
                <PencilNotebookDoodle className="h-9 w-9" />
                <span className="text-xs font-bold text-[#133478] group-hover:text-[#4F9B27]">
                  Daily Plan
                </span>
              </Link>
              <Link
                to="/coding-practice"
                className="group flex flex-col items-center gap-1.5 rounded-2xl border-2 border-[#133478] bg-[#FAF3DC] p-3 text-center shadow-[3px_3px_0px_rgba(19,52,120,0.14)] transition-transform hover:-translate-y-0.5"
              >
                <PencilLaptopDoodle className="h-9 w-9" />
                <span className="text-xs font-bold text-[#133478] group-hover:text-[#4F9B27]">
                  Code &amp; Practice
                </span>
              </Link>
              <Link
                to="/achievements"
                className="group flex flex-col items-center gap-1.5 rounded-2xl border-2 border-[#133478] bg-[#FAF3DC] p-3 text-center shadow-[3px_3px_0px_rgba(19,52,120,0.14)] transition-transform hover:-translate-y-0.5"
              >
                <PencilTargetDoodle className="h-9 w-9" />
                <span className="text-xs font-bold text-[#133478] group-hover:text-[#4F9B27]">
                  Focus &amp; Goals
                </span>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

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
                <div key={style.title} className={`rounded-2xl p-4 ${style.tint} border-[2.5px] shadow-[3px_4px_0px_rgba(19,52,120,0.12)] space-y-2.5`}>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#133478]/25 bg-white/90 text-[#1F2024] shadow-sm">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h4 className="text-sm font-bold text-[#1F2024]">{style.title}</h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {style.tools.map((tool) => (
                      <span
                        key={tool}
                        className="glass-aqua-pill rounded-full px-2.5 py-1 text-[11px] font-bold"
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
                glow: 'bg-gradient-to-r from-sky-50 via-indigo-50 to-violet-50 border-[#0E3B94]',
                badge:
                  'pencil-grain bg-sky-600 text-white border-2 border-[#082359] shadow-[2px_2px_0px_rgba(14,59,148,0.3)]',
              },
              {
                step: '2. Assess',
                desc: 'Conceptual, applied & practical check',
                glow: 'bg-gradient-to-r from-violet-50 via-fuchsia-50 to-pink-50 border-[#6B21A8]',
                badge:
                  'pencil-grain bg-fuchsia-600 text-white border-2 border-[#581C87] shadow-[2px_2px_0px_rgba(107,33,168,0.3)]',
              },
              {
                step: '3. Diagnose',
                desc: 'Pinpoints weak concepts & repeated gaps',
                glow: 'bg-gradient-to-r from-rose-50 via-orange-50 to-amber-50 border-[#9F1239]',
                badge:
                  'pencil-grain bg-rose-600 text-white border-2 border-[#881337] shadow-[2px_2px_0px_rgba(159,18,57,0.3)]',
              },
              {
                step: '4. Re-Teach',
                desc: 'New examples + AI Whiteboard diagram',
                glow: 'bg-gradient-to-r from-amber-50 via-emerald-50 to-teal-50 border-[#92400E]',
                badge:
                  'pencil-grain bg-amber-600 text-white border-2 border-[#78350F] shadow-[2px_2px_0px_rgba(146,64,14,0.3)]',
              },
              {
                step: '5. Master',
                desc: 'Fresh re-test unlocks next syllabus stage',
                glow: 'bg-gradient-to-r from-emerald-50 via-cyan-50 to-sky-50 border-[#065F46]',
                badge:
                  'pencil-grain bg-emerald-600 text-white border-2 border-[#064E3B] shadow-[2px_2px_0px_rgba(6,95,70,0.3)]',
              },
            ].map((item) => (
              <div
                key={item.step}
                className={`tactile-surface flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${item.glow}`}
              >
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${item.badge}`}>
                  {item.step}
                </span>
                <span className="text-right font-medium text-[#344363]">{item.desc}</span>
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
              <div key={trend.title} className="tactile-surface !bg-[#FAF3DC] space-y-2 rounded-2xl p-4">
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-4 tactile-surface bg-gradient-to-r from-cyan-100/80 via-fuchsia-100/75 to-amber-100/80 border-2 border-[#0E3B94]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1D3F8B]">
          <UserCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>Ready to jump into your active workflow?</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/ai-tutor">
            <Button
              size="sm"
              variant="outline"
              className="pencil-grain !bg-sky-600 !text-white !border-[#082359] !shadow-[2px_2px_0px_#082359]"
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              AI Tutor
            </Button>
          </Link>
          <Link to="/live-classes">
            <Button
              size="sm"
              variant="outline"
              className="pencil-grain !bg-fuchsia-600 !text-white !border-[#581C87] !shadow-[2px_2px_0px_#581C87]"
            >
              <Video className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Live Classes
            </Button>
          </Link>
          <Link to="/games">
            <Button
              size="sm"
              variant="outline"
              className="pencil-grain !bg-emerald-600 !text-white !border-[#064E3B] !shadow-[2px_2px_0px_#064E3B]"
            >
              <Gamepad2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Brain Games
            </Button>
          </Link>
        </div>
      </div>
    </PageSection>
  );
}
