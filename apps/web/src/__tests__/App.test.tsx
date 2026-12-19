import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App.js';
import { AppProviders } from '../app/providers.js';
import { ConfirmTextModal } from '../components/ui/ConfirmTextModal.js';
import { FormattedAiText } from '../components/ui/FormattedAiText.js';
import { TopicLearningResources } from '../features/learning/TopicLearningResources.js';
import { COURSE_TOPIC_RESOURCES } from '../features/learning/topicResources.data.js';
import { buildTodayStudyPlan } from '../features/roadmap/dailyStudySession.js';
import { Educational3DVisualizer } from '../components/three/Educational3DVisualizer.js';
import { AiRouterDashboardPage } from '../features/admin/AiRouterDashboardPage.js';
import { BetaEvaluationPage } from '../features/admin/BetaEvaluationPage.js';
import { PostLessonAssessmentPanel } from '../features/lessons/PostLessonAssessmentPanel.js';
import { CsSpecializationsPage } from '../features/catalogue/CsSpecializationsPage.js';
import { DiagnosticAssessmentPage } from '../features/assessment/DiagnosticAssessmentPage.js';
import { ThreeLevelAssessmentPage } from '../features/assessment/ThreeLevelAssessmentPage.js';
import { ExplorePage } from '../features/catalogue/ExplorePage.js';
import { GamesPage } from '../features/games/GamesPage.js';
import { MyLearningPage } from '../features/learning/MyLearningPage.js';
import { CourseJourneyPage } from '../features/learning/CourseJourneyPage.js';
import { GuidedLearningPage } from '../features/learning/GuidedLearningPage.js';
import { LessonWorkspacePage } from '../features/lessons/LessonWorkspacePage.js';
import { LiveClassesPage } from '../features/meetings/LiveClassesPage.js';
import { MultimodalPage } from '../features/multimodal/MultimodalPage.js';
import { ProfileOnboardingPage } from '../features/onboarding/ProfileOnboardingPage.js';
import { OpportunitiesPage } from '../features/opportunities/OpportunitiesPage.js';
import { CodingPracticePage } from '../features/opportunities/CodingPracticePage.js';
import { AchievementsPage } from '../features/opportunities/AchievementsPage.js';
import { ProjectsProgressPage } from '../features/projects/ProjectsProgressPage.js';
import { RoadmapPage } from '../features/roadmap/RoadmapPage.js';
import { AiTutorPage } from '../features/tutor/AiTutorPage.js';
import { VideoLessonPage } from '../features/video/VideoLessonPage.js';
import { usePreferencesStore } from '../lib/preferencesStore.js';

describe('Step 04 UX Design System & Role-Aware Navigation', () => {
  beforeEach(() => {
    usePreferencesStore.setState({
      lowBandwidthMode: false,
      captionsEnabled: true,
      previewRole: 'learner',
    });
  });

  it('renders the skip link and all 9 main learner navigation areas', () => {
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main-content',
    );

    const expectedLearnerLinks = [
      'Overview',
      'Explore Course',
      'My Learning',
      'Course Journey',
      'Daily Goals & Routines',
      'AI Tutor',
      'Live Classes',
      'Achievements & Opportunities',
      'Games',
      'Profile',
    ];

    for (const label of expectedLearnerLinks) {
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument();
    }

    const collapseBtn = screen.getByRole('button', { name: 'Collapse sidebar' });
    fireEvent.click(collapseBtn);
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Primary navigation' }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }));
    expect(screen.getByRole('navigation', { name: 'Primary navigation' })).toBeInTheDocument();
  });

  it('updates navigation links when preview role changes to admin', () => {
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    const roleSelect = screen.getByLabelText('Preview navigation role');
    fireEvent.change(roleSelect, { target: { value: 'admin' } });

    expect(screen.getByRole('link', { name: /Admin Console/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Instructor Console/i })).toBeInTheDocument();
  });

  it('toggles low-bandwidth mode and captions with accessible aria-pressed state', () => {
    const { container } = render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    const lowBandwidthBtn = screen.getByRole('button', { name: /Low-Bandwidth:/i });
    expect(lowBandwidthBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(lowBandwidthBtn);
    expect(lowBandwidthBtn).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('[data-low-bandwidth="true"]')).toBeInTheDocument();

    const captionsBtn = screen.getByRole('button', { name: /Captions:/i });
    expect(captionsBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(captionsBtn);
    expect(captionsBtn).toHaveAttribute('aria-pressed', 'false');
  });

  it('opens mobile menu and closes it on Escape key', () => {
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    const menuButton = screen.getByRole('button', { name: 'Open navigation menu' });
    fireEvent.click(menuButton);
    expect(screen.getByRole('navigation', { name: 'Mobile navigation' })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument();
  });

  it('renders Sign in and Register links when signed out', () => {
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Register' })).toHaveAttribute('href', '/register');
  });

  it('renders resume-based learner profile page with structured sections', () => {
    render(
      <AppProviders>
        <ProfileOnboardingPage />
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: 'Resume-Based Learner Profile' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Personal Information' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Career Objective' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Education' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Skills' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Learning & Certifications' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Career Preferences & Study Settings' }),
    ).toBeInTheDocument();
  });

  it('renders Explore Catalogue with Computer Science stream filter only', () => {
    render(
      <AppProviders>
        <ExplorePage />
      </AppProviders>,
    );

    expect(screen.getByRole('heading', { name: 'Explore Catalogue' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Search Courses & Skills')).not.toBeInTheDocument();
    const streamSelect = screen.getByLabelText('Filter by Stream') as HTMLSelectElement;
    expect(streamSelect.options).toHaveLength(1);
    expect(streamSelect.options[0]?.text).toBe('Computer Science');
    const enrollmentSelect = screen.getByLabelText('Filter by Enrollment') as HTMLSelectElement;
    expect(Array.from(enrollmentSelect.options).map((o) => o.text)).toEqual([
      'All Courses',
      'Enrolled',
      'Not Enrolled',
    ]);
    expect(
      screen.queryByRole('checkbox', { name: /Standalone courses only/i }),
    ).not.toBeInTheDocument();
  });

  it('renders Baseline Knowledge Assessment page with Start Diagnostic action', () => {
    render(
      <AppProviders>
        <DiagnosticAssessmentPage />
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: 'Baseline Knowledge Assessment' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start Diagnostic' })).toBeInTheDocument();
  });

  it('renders My Learning & Concept Mastery page', () => {
    render(
      <AppProviders>
        <MyLearningPage />
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: 'My Learning & Concept Mastery' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Enrolled Courses' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'All Enrolled' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'In Progression' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Finished' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Take Diagnostic Assessment' })).toHaveAttribute(
      'href',
      '/assessment',
    );
  });

  it('renders Daily Goals & Routines page with Course Daily Plan default and Coding Challenges tab', () => {
    render(
      <AppProviders>
        <RoadmapPage />
      </AppProviders>,
    );

    expect(screen.getByRole('heading', { name: 'Daily Goals & Routines' })).toBeInTheDocument();
    expect(screen.getByText(/course tasks completed in the past one year/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Generate Course Daily Routine' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Daily Problem Solves Routine (Coding Challenges)' }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Coding Challenges' }));
    expect(screen.getByText(/submissions in the past one year/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Daily Problem Solves Routine (Coding Challenges)' }),
    ).toBeInTheDocument();
  });

  it('renders Achievements & Opportunities page with Achievements default and Opportunities tab', () => {
    render(
      <AppProviders>
        <AchievementsPage />
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: 'Achievements & Opportunities' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Platform Connections/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Include Unstop' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Include Devpost' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Include DoraHacks' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Include Internshala' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Achievements' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Opportunities' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Hackathons Participated/i })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /Events & Coding Competitions/i }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Events & Competitions' }));
    expect(
      screen.getByRole('heading', { name: /Events & Coding Competitions/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Internships Attended' }));
    expect(screen.getByRole('heading', { name: /Internships Attended/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Opportunities' }));
    expect(
      screen.getByRole('heading', { name: /Profile-Matched Opportunities/i }),
    ).toBeInTheDocument();
  });

  it('renders Course Journey page for enrolled course start-to-end roadmap', () => {
    render(
      <AppProviders>
        <CourseJourneyPage />
      </AppProviders>,
    );

    expect(screen.getByRole('heading', { name: 'Course Journey' })).toBeInTheDocument();
  });

  it('renders AI Tutor page with Course selector (including General) and no Topic box', () => {
    render(
      <AppProviders>
        <AiTutorPage />
      </AppProviders>,
    );

    expect(screen.getByRole('heading', { name: 'AI Tutor' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Course \/ Study Context/i)).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'General (Study Doubts)' })).toBeInTheDocument();
    expect(screen.queryByLabelText(/Topic \(for Prompt Cache Key\)/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ask AI' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ask AI Tutor' })).not.toBeInTheDocument();

    const taskModeSelect = screen.getByLabelText('Task Mode') as HTMLSelectElement;
    const tutorRouter = screen.getByLabelText('AI Router Option') as HTMLSelectElement;
    expect(tutorRouter.value).toBe('follow_up');
    expect(screen.getByRole('option', { name: 'Standard Tutor' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Whiteboard Explanation' })).toBeInTheDocument();

    fireEvent.change(taskModeSelect, { target: { value: 'explanation' } });
    const explanationRouter = screen.getByLabelText('AI Router Option') as HTMLSelectElement;
    expect(explanationRouter.value).toBe('basic_explanation');
    expect(
      screen.queryByRole('option', { name: 'Whiteboard Explanation' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Basic Explanation' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Deep Explanation' })).toBeInTheDocument();

    fireEvent.change(taskModeSelect, { target: { value: 'assessment_draft' } });
    const assessmentRouter = screen.getByLabelText('AI Router Option') as HTMLSelectElement;
    expect(assessmentRouter.value).toBe('medium_assessment');
    expect(screen.getByRole('option', { name: 'Easy Assessment' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Medium Assessment' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Hard Assessment' })).toBeInTheDocument();
  });

  it('renders AI Lesson Workspace & Whiteboard page', () => {
    render(
      <AppProviders>
        <LessonWorkspacePage />
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: 'AI Lesson Workspace & Whiteboard' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start Lesson Session' })).toBeInTheDocument();
  });

  it('renders Integrated YouTube AI Tutor page with player controls and AI tutor chat', () => {
    render(
      <AppProviders>
        <VideoLessonPage />
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: 'Integrated YouTube AI Tutor' }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: /Explain Current Moment/i }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Ask AI Tutor' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Voice Ask' })).toBeInTheDocument();
  });

  it('renders Image, Document & Voice Studio with microphone consent checkbox', () => {
    render(
      <AppProviders>
        <MultimodalPage />
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: 'Image, Document & Voice Studio' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: /explicit microphone consent/i }),
    ).toBeInTheDocument();
  });

  it('renders Projects, Practice & Adaptive Feedback page', () => {
    render(
      <AppProviders>
        <ProjectsProgressPage />
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: 'Projects, Practice & Adaptive Feedback' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit for Evaluation' })).toBeInTheDocument();
  });

  it('renders Live Classes & Mentoring page', () => {
    render(
      <AppProviders>
        <LiveClassesPage />
      </AppProviders>,
    );

    expect(screen.getByRole('heading', { name: 'Live Classes & Mentoring' })).toBeInTheDocument();
    expect(screen.getByText('Meeting Provider Separation')).toBeInTheDocument();
  });

  it('renders Career Opportunities and non-clinical Cognitive Practice Games pages', () => {
    render(
      <AppProviders>
        <OpportunitiesPage />
        <GamesPage />
      </AppProviders>,
    );

    expect(screen.getByRole('heading', { name: 'Career Opportunities' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cognitive Practice Games' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Brain Games \/ Cognitive Training/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Play Game/i }).length).toBe(5);
    expect(screen.getAllByRole('link', { name: /View in Store/i }).length).toBe(5);
    expect(screen.getByText(/not clinical tests/i)).toBeInTheDocument();
  });

  it('renders Coding Practice & Challenges and Competitive Programming Platforms sections', () => {
    render(
      <AppProviders>
        <CodingPracticePage />
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: /Coding Practice & Challenges/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Competitive Programming Platforms/i }),
    ).toBeInTheDocument();
  });

  it('renders Closed Beta Evaluation page with admin guard when signed out', () => {
    render(
      <AppProviders>
        <BetaEvaluationPage />
      </AppProviders>,
    );

    expect(screen.getByRole('heading', { name: 'Closed Beta Evaluation' })).toBeInTheDocument();
    expect(screen.getByText(/Admin access required/i)).toBeInTheDocument();
  });

  it('renders Computer Science Specializations page', () => {
    render(
      <AppProviders>
        <CsSpecializationsPage />
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: 'Computer Science Specializations & Syllabuses' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Computer Science Specializations' }),
    ).toBeInTheDocument();
  });

  it('renders Three-Level Initial Knowledge Assessment page', () => {
    render(
      <AppProviders>
        <ThreeLevelAssessmentPage />
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: 'Initial Knowledge Assessment (3 Levels)' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: 'What is your current knowledge level in this specialization?',
      }),
    ).toBeInTheDocument();
  });

  it('renders developer-only AI Router Performance Dashboard guard when signed out', () => {
    render(
      <AppProviders>
        <AiRouterDashboardPage />
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: 'AI Router Performance Dashboard' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Developer \/ Admin access required/i)).toBeInTheDocument();
  });

  it('renders Post-Lesson Completion Summary and Start Assessment button', () => {
    render(
      <AppProviders>
        <PostLessonAssessmentPanel
          sessionId="sess-java-1"
          lessonTitle="Java OOP"
          conceptsCovered={['Classes and Objects', 'Polymorphism']}
          recap="Core OOP concepts."
        />
      </AppProviders>,
    );

    expect(screen.getByText(/Lesson Completion Summary — Java OOP/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start Assessment' })).toBeInTheDocument();
  });

  it('renders Educational3DVisualizer with 2D fallback, playback controls, and synced stages', () => {
    render(
      <AppProviders>
        <Educational3DVisualizer
          scene={{
            sceneType: 'java_inheritance',
            title: 'Java Inheritance',
            summary: 'Parent to Child inheritance.',
            nodes: [
              {
                id: 'parent',
                label: 'Vehicle',
                kind: 'parent',
                color: '#5C3422',
                position: [0, 1, 0],
                properties: ['int speed'],
                methods: ['move()'],
              },
              {
                id: 'child',
                label: 'Car',
                kind: 'child',
                color: '#F4A972',
                position: [0, -1, 0],
                properties: ['int doors'],
                methods: ['honk()'],
              },
            ],
            edges: [{ from: 'parent', to: 'child', label: 'extends', animatedPacket: true }],
            stages: [
              {
                stageIndex: 0,
                label: 'Stage 1: Parent',
                narration: 'Vehicle defines shared behavior.',
                highlightIds: ['parent'],
              },
            ],
          }}
        />
      </AppProviders>,
    );

    expect(screen.getByText('Java Inheritance')).toBeInTheDocument();
    expect(screen.getByText('2D Diagram Fallback')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Replay' })).toBeInTheDocument();
    expect(screen.getByText(/Vehicle defines shared behavior/i)).toBeInTheDocument();
  });

  it('requires typing CONFIRM in all caps in ConfirmTextModal before finalizing', () => {
    const onConfirm = vi.fn();
    render(
      <AppProviders>
        <ConfirmTextModal
          open
          title="Confirm Enrollment"
          description="Are you sure?"
          confirmLabel="Confirm Enrollment"
          onConfirm={onConfirm}
          onCancel={vi.fn()}
        />
      </AppProviders>,
    );

    const confirmBtn = screen.getByRole('button', { name: 'Confirm Enrollment' });
    const input = screen.getByPlaceholderText('Type CONFIRM');

    expect(confirmBtn).toBeDisabled();

    fireEvent.change(input, { target: { value: 'confirm' } });
    expect(confirmBtn).toBeDisabled();

    fireEvent.change(input, { target: { value: 'CONFIRM' } });
    expect(confirmBtn).toBeEnabled();

    fireEvent.click(confirmBtn);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('formats Markdown headings, bold, inline code, lists, and GFM tables in FormattedAiText', () => {
    render(
      <AppProviders>
        <FormattedAiText
          text={`## Key Concepts\n\n1. **Encapsulation**: Uses \`private\` and \`public\` modifiers.\n\n| Feature | Purpose |\n| --- | --- |\n| Class | Blueprint |`}
        />
      </AppProviders>,
    );

    expect(screen.getByText('Key Concepts')).toBeInTheDocument();
    const strongEl = screen.getByText('Encapsulation');
    expect(strongEl.tagName).toBe('STRONG');
    const codeEl = screen.getByText('private');
    expect(codeEl.tagName).toBe('CODE');
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Blueprint')).toBeInTheDocument();
  });

  it('provides Learning Resources for all 12 MERN topics and renders collapsible tabs', () => {
    const expectedTopicIds = [
      'mern-html-css',
      'mern-js-fundamentals',
      'mern-git-tooling',
      'mern-typescript',
      'mern-react',
      'mern-node-express',
      'mern-mongodb',
      'mern-auth-rest',
      'mern-fullstack-app',
      'mern-security-perf',
      'mern-testing-cicd',
      'mern-capstone',
    ];

    for (const id of expectedTopicIds) {
      const res = COURSE_TOPIC_RESOURCES[id];
      expect(res).toBeDefined();
      expect(res!.documentation.length).toBeGreaterThan(0);
      expect(res!.youtube.length).toBeGreaterThan(0);
    }

    render(
      <AppProviders>
        <TopicLearningResources resources={COURSE_TOPIC_RESOURCES['mern-auth-rest']!} />
      </AppProviders>,
    );

    const toggleBtn = screen.getByRole('button', { name: /Learning Resources/i });
    fireEvent.click(toggleBtn);

    expect(screen.getByText('OWASP Authentication')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Recommended YouTube Videos/i }));
    expect(screen.getByText(/Sheryians Coding School/i)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Watch with AI Tutor/i })[0]).toHaveAttribute(
      'href',
      expect.stringContaining('/videos/pkKn8q5AvsY'),
    );
  });

  it('builds 3-hour plan without game break and 6-hour plan with sequential topics + Brain Game break', () => {
    const threeHourPlan = buildTodayStudyPlan({
      totalDailyHours: 3,
      syllabus: null,
      topicStatuses: {},
      fallbackCourseTitle: 'MERN Stack Development',
    });
    expect(threeHourPlan).toHaveLength(1);
    expect(threeHourPlan[0]!.steps.map((s) => s.kind)).toEqual([
      'teaching',
      'assessment',
      'coding_challenge',
    ]);

    const mockSyllabus = {
      specializationId: 'mern',
      streamId: 'stream-computer-science',
      name: 'MERN Stack Development',
      shortDescription: 'Full-stack MERN engineering',
      importantTechnologies: ['React', 'Node.js'],
      careerOpportunities: ['Full-Stack Developer'],
      totalEstimatedHours: 120,
      capstoneProjects: ['SaaS App'],
      levels: [
        {
          level: 1 as const,
          title: 'Fundamentals',
          summary: 'Web basics',
          estimatedHours: 20,
          projectMilestone: 'Portfolio page',
          topics: [
            {
              id: 'mern-html-css',
              conceptId: 'html-css',
              title: 'HTML, CSS & Responsive Web Design',
              description: 'Semantic HTML & CSS',
              prerequisites: [],
              skills: ['HTML'],
              tools: ['VS Code'],
              practicalExercises: ['Build layout'],
              learningObjectives: ['Build responsive UI'],
              estimatedHours: 8,
            },
            {
              id: 'mern-js-fundamentals',
              conceptId: 'js-es6',
              title: 'JavaScript Fundamentals & Modern ES6+',
              description: 'Core JS',
              prerequisites: [],
              skills: ['JavaScript'],
              tools: ['Node'],
              practicalExercises: ['Async fetch'],
              learningObjectives: ['Master ES6+'],
              estimatedHours: 12,
            },
          ],
        },
        {
          level: 2 as const,
          title: 'Core',
          summary: 'TS',
          estimatedHours: 20,
          projectMilestone: 'TS API',
          topics: [
            {
              id: 'mern-typescript',
              conceptId: 'ts',
              title: 'Modern JavaScript & TypeScript',
              description: 'Type safety',
              prerequisites: [],
              skills: ['TypeScript'],
              tools: ['tsc'],
              practicalExercises: ['Typed client'],
              learningObjectives: ['Generics'],
              estimatedHours: 10,
            },
          ],
        },
        {
          level: 3 as const,
          title: 'Intermediate',
          summary: 'DB',
          estimatedHours: 20,
          projectMilestone: 'REST API',
          topics: [
            {
              id: 'mern-mongodb',
              conceptId: 'mongodb',
              title: 'MongoDB & Database Design',
              description: 'NoSQL',
              prerequisites: [],
              skills: ['MongoDB'],
              tools: ['Atlas'],
              practicalExercises: ['Schemas'],
              learningObjectives: ['Indexes'],
              estimatedHours: 10,
            },
          ],
        },
        {
          level: 4 as const,
          title: 'Advanced',
          summary: 'Security',
          estimatedHours: 20,
          projectMilestone: 'CI/CD',
          topics: [
            {
              id: 'mern-security-perf',
              conceptId: 'sec',
              title: 'Web Security & Performance Optimization',
              description: 'OWASP',
              prerequisites: [],
              skills: ['Security'],
              tools: ['Helmet'],
              practicalExercises: ['CSP'],
              learningObjectives: ['Secure headers'],
              estimatedHours: 10,
            },
          ],
        },
        {
          level: 5 as const,
          title: 'Capstone',
          summary: 'Production',
          estimatedHours: 20,
          projectMilestone: 'SaaS',
          topics: [
            {
              id: 'mern-capstone',
              conceptId: 'capstone',
              title: 'Industry-Level Full-Stack Capstone',
              description: 'End-to-end app',
              prerequisites: [],
              skills: ['MERN'],
              tools: ['Docker'],
              practicalExercises: ['Deploy'],
              learningObjectives: ['Ship production app'],
              estimatedHours: 20,
            },
          ],
        },
      ],
    };

    const sixHourPlan = buildTodayStudyPlan({
      totalDailyHours: 6,
      syllabus: mockSyllabus,
      topicStatuses: { 'mern-html-css': 'ongoing' },
    });

    expect(sixHourPlan).toHaveLength(2);
    expect(sixHourPlan[0]!.topicId).toBe('mern-html-css');
    expect(sixHourPlan[0]!.steps[0]!.youtubeVideos?.length).toBeGreaterThan(0);
    expect(sixHourPlan[0]!.steps[0]!.websites?.length).toBeGreaterThan(0);
    expect(sixHourPlan[0]!.steps.map((s) => s.kind)).toEqual([
      'teaching',
      'assessment',
      'coding_challenge',
      'brain_game',
    ]);
    expect(sixHourPlan[1]!.topicId).toBe('mern-js-fundamentals');
    expect(sixHourPlan[1]!.steps.map((s) => s.kind)).toEqual([
      'teaching',
      'assessment',
      'coding_challenge',
      'brain_game',
    ]);
  });

  it('toggles standalone AI Whiteboard inside YouTube Learning Page without replacing video or tutor controls', () => {
    render(
      <AppProviders>
        <VideoLessonPage />
      </AppProviders>,
    );

    const wbBtn = screen.getByRole('button', { name: 'AI Whiteboard' });
    fireEvent.click(wbBtn);

    expect(screen.getByText('Interactive Visual Explanation Canvas')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ask AI Tutor' })).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: /Explain Current Moment/i }).length,
    ).toBeGreaterThan(0);
  });

  it('toggles standalone AI Whiteboard inside Main AI Tutor Page while preserving existing form', () => {
    render(
      <AppProviders>
        <AiTutorPage />
      </AppProviders>,
    );

    const wbBtn = screen.getByRole('button', { name: 'AI Whiteboard' });
    fireEvent.click(wbBtn);

    expect(screen.getByText('Interactive Visual Explanation Canvas')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ask AI' })).toBeInTheDocument();
  });

  it('accepts voice input via SpeechRecognition in both AiTutorPage and VideoLessonPage', () => {
    const instances: MockSpeechRecognition[] = [];

    class MockSpeechRecognition {
      lang = 'en-US';
      continuous = false;
      interimResults = false;
      maxAlternatives = 1;
      onresult:
        | ((event: {
            results: ArrayLike<{ isFinal?: boolean; 0: { transcript: string } }>;
          }) => void)
        | null = null;
      onerror: ((event: { error?: string }) => void) | null = null;
      onend: (() => void) | null = null;
      start = vi.fn(() => {
        instances.push(this);
      });
      stop = vi.fn();
    }

    const originalSpeech = (window as unknown as Record<string, unknown>).SpeechRecognition;
    (window as unknown as Record<string, unknown>).SpeechRecognition = MockSpeechRecognition;

    try {
      const { unmount } = render(
        <AppProviders>
          <AiTutorPage />
        </AppProviders>,
      );

      fireEvent.click(screen.getByRole('button', { name: 'Speak Question' }));
      expect(screen.getByText('Listening... Speak your study question.')).toBeInTheDocument();
      const firstInstance = instances[0];
      act(() => {
        firstInstance?.onresult?.({
          results: [{ isFinal: true, 0: { transcript: 'What is a React hook?' } }],
        });
        firstInstance?.onend?.();
      });

      expect(screen.getByText('Heard: "What is a React hook?"')).toBeInTheDocument();
      expect(screen.getByLabelText('Your Question')).toHaveValue('What is a React hook?');
      unmount();

      render(
        <AppProviders>
          <VideoLessonPage />
        </AppProviders>,
      );

      fireEvent.click(screen.getByRole('button', { name: 'Voice Ask' }));
      expect(
        screen.getByText('Listening... Ask your question about this video.'),
      ).toBeInTheDocument();
      const secondInstance = instances[1];
      act(() => {
        secondInstance?.onresult?.({
          results: [{ isFinal: true, 0: { transcript: 'Explain Zod schemas' } }],
        });
        secondInstance?.onend?.();
      });

      expect(screen.getByText('Heard: "Explain Zod schemas"')).toBeInTheDocument();
      expect(screen.getByLabelText('Ask about this video or timestamp')).toHaveValue(
        'Explain Zod schemas',
      );
    } finally {
      (window as unknown as Record<string, unknown>).SpeechRecognition = originalSpeech;
    }
  });

  it('renders Guided Learning Mode foundation page with start and daily routine actions', () => {
    render(
      <AppProviders>
        <GuidedLearningPage />
      </AppProviders>,
    );

    expect(screen.getByRole('heading', { name: 'Guided Learning Mode' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Start MERN Stack Guided Session' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go to Daily Routine' })).toBeInTheDocument();
  });

  it('opens the sign-in modal automatically with pre-filled demo credentials when signed out', () => {
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Sign in to FOCUSLY' });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveValue('demo@gmail.com');
    expect(screen.getByLabelText('Password')).toHaveValue('demo@123');
    expect(screen.queryByRole('button', { name: 'Continue as guest' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close sign in dialog' }));
    expect(screen.queryByRole('dialog', { name: 'Sign in to FOCUSLY' })).not.toBeInTheDocument();
  });
});
