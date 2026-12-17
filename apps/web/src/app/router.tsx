import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell.js';
import { AdminCatalogPage } from '../features/admin/AdminCatalogPage.js';
import { AiRouterDashboardPage } from '../features/admin/AiRouterDashboardPage.js';
import { BetaEvaluationPage } from '../features/admin/BetaEvaluationPage.js';
import { DiagnosticAssessmentPage } from '../features/assessment/DiagnosticAssessmentPage.js';
import { ThreeLevelAssessmentPage } from '../features/assessment/ThreeLevelAssessmentPage.js';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from '../features/auth/AuthPages.js';
import { CsSpecializationsPage } from '../features/catalogue/CsSpecializationsPage.js';
import { ExplorePage } from '../features/catalogue/ExplorePage.js';
import { FeatureShellPage } from '../features/FeatureShellPage.js';
import { GamesPage } from '../features/games/GamesPage.js';
import { MyLearningPage } from '../features/learning/MyLearningPage.js';
import { CourseJourneyPage } from '../features/learning/CourseJourneyPage.js';
import { GuidedLearningPage } from '../features/learning/GuidedLearningPage.js';
import { LessonWorkspacePage } from '../features/lessons/LessonWorkspacePage.js';
import { LiveClassesPage } from '../features/meetings/LiveClassesPage.js';
import { MultimodalPage } from '../features/multimodal/MultimodalPage.js';
import { OverviewPage } from '../features/dashboard/DashboardPage.js';
import { ProfileOnboardingPage } from '../features/onboarding/ProfileOnboardingPage.js';
import { OpportunitiesPage } from '../features/opportunities/OpportunitiesPage.js';
import { CodingPracticePage } from '../features/opportunities/CodingPracticePage.js';
import { AchievementsPage } from '../features/opportunities/AchievementsPage.js';
import { ProjectsProgressPage } from '../features/projects/ProjectsProgressPage.js';
import { RoadmapPage } from '../features/roadmap/RoadmapPage.js';
import { AiTutorPage } from '../features/tutor/AiTutorPage.js';
import { VideoLessonPage } from '../features/video/VideoLessonPage.js';

export function AppRouter() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Navigate to="/overview" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/overview" element={<OverviewPage />} />
        <Route path="/dashboard" element={<Navigate to="/overview" replace />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/cs-specializations" element={<CsSpecializationsPage />} />
        <Route path="/assessment" element={<DiagnosticAssessmentPage />} />
        <Route path="/assessments/three-level" element={<ThreeLevelAssessmentPage />} />
        <Route
          path="/assessments/three-level/:specializationId"
          element={<ThreeLevelAssessmentPage />}
        />
        <Route path="/my-learning" element={<MyLearningPage />} />
        <Route path="/course-journey" element={<CourseJourneyPage />} />
        <Route path="/lesson-workspace" element={<LessonWorkspacePage />} />
        <Route path="/lessons/:lessonId" element={<LessonWorkspacePage />} />
        <Route path="/videos" element={<VideoLessonPage />} />
        <Route path="/videos/:videoId" element={<VideoLessonPage />} />
        <Route path="/multimodal" element={<MultimodalPage />} />
        <Route path="/projects" element={<ProjectsProgressPage />} />
        <Route path="/roadmap" element={<RoadmapPage />} />
        <Route path="/ai-tutor" element={<AiTutorPage />} />
        <Route path="/live-classes" element={<LiveClassesPage />} />
        <Route path="/opportunities" element={<OpportunitiesPage />} />
        <Route path="/coding-practice" element={<CodingPracticePage />} />
        <Route path="/achievements" element={<AchievementsPage />} />
        <Route path="/games" element={<GamesPage />} />
        <Route path="/onboarding" element={<ProfileOnboardingPage />} />
        <Route path="/profile" element={<ProfileOnboardingPage />} />
        <Route
          path="/instructor"
          element={
            <FeatureShellPage
              title="Instructor Console"
              description="Author courses, lessons, question banks, rubrics, and review project submissions."
              stageTag="Steps 07–08, 16"
              highlights={[
                'Course and diagnostic question bank management',
                'Rubric evaluation and appeal resolution',
              ]}
            />
          }
        />
        <Route
          path="/mentor"
          element={
            <FeatureShellPage
              title="Mentor Hub"
              description="Support assigned learners with roadmap reviews and mentoring sessions."
              stageTag="Steps 10, 17"
              highlights={[
                'Consent-based mentee mastery and roadmap overview',
                'Mentoring session scheduling',
              ]}
            />
          }
        />
        <Route
          path="/moderation"
          element={
            <FeatureShellPage
              title="Moderation Queue"
              description="Review flagged content, safeguarding reports, and audit trails."
              stageTag="Steps 17, 19"
              highlights={[
                'Safeguarding and minor-protection escalations',
                'Audited moderation actions',
              ]}
            />
          }
        />
        <Route path="/admin" element={<AdminCatalogPage />} />
        <Route path="/guided-learning" element={<GuidedLearningPage />} />
        <Route path="/guided-learning/:courseId" element={<GuidedLearningPage />} />
        <Route path="/admin/beta-evaluation" element={<BetaEvaluationPage />} />
        <Route path="/admin/ai-router" element={<AiRouterDashboardPage />} />
        <Route path="*" element={<Navigate to="/overview" replace />} />
      </Routes>
    </AppShell>
  );
}
