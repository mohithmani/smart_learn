import mongoose from 'mongoose';
import type { LearnerProfileRepository } from '../learner-profiles/learnerProfile.repository.js';
import type { MasteryRepository } from '../mastery/mastery.repository.js';
import type { RemedialRepository } from '../remedial/remedial.repository.js';

/**
 * Loads the learner's ability and understanding summary from MongoDB (adaptive profile,
 * mastery records, and learner profile) without exposing PII so Gemini can tailor
 * explanations and assessments to the student's current level.
 */
export async function buildLearnerUnderstandingContext(params: {
  userId?: string;
  remedialRepo?: RemedialRepository;
  profileRepo?: LearnerProfileRepository;
  masteryRepo?: MasteryRepository;
}): Promise<string | null> {
  if (!params.userId) return null;

  const mongoReady = mongoose.connection.readyState === 1;
  const canReadRepo = (repo: unknown): boolean =>
    Boolean(repo) && (mongoReady || !repo?.constructor?.name?.startsWith('Mongoose'));

  const [adaptiveProfile, learnerProfile, masteryRecords] = await Promise.all([
    canReadRepo(params.remedialRepo) ? params.remedialRepo!.getProfile(params.userId) : null,
    canReadRepo(params.profileRepo) ? params.profileRepo!.findByUserId(params.userId) : null,
    canReadRepo(params.masteryRepo) ? params.masteryRepo!.listByLearner(params.userId) : [],
  ]);

  const parts: string[] = [];

  if (learnerProfile?.specializationId) {
    parts.push(`Enrolled Specialization: ${learnerProfile.specializationId}`);
  }
  if (learnerProfile?.educationLevel) {
    parts.push(`Education Level: ${learnerProfile.educationLevel}`);
  }

  if (adaptiveProfile) {
    parts.push(`Current Assessment Score: ${adaptiveProfile.currentScorePercentage}%`);
    if (adaptiveProfile.conceptsMastered.length > 0) {
      parts.push(`Concepts Mastered: ${adaptiveProfile.conceptsMastered.slice(0, 8).join(', ')}`);
    }
    if (adaptiveProfile.conceptsRequiringRevision.length > 0) {
      parts.push(
        `Concepts Needing Revision: ${adaptiveProfile.conceptsRequiringRevision.slice(0, 8).join(', ')}`,
      );
    }
    if (adaptiveProfile.repeatedMistakes.length > 0) {
      const mistakes = adaptiveProfile.repeatedMistakes
        .slice(0, 4)
        .map((m) => `${m.concept} (${m.lastMistake})`)
        .join('; ');
      parts.push(`Recent Repeated Mistakes: ${mistakes}`);
    }
    if (adaptiveProfile.workingLearningPreference) {
      parts.push(`Preferred Teaching Style: ${adaptiveProfile.workingLearningPreference}`);
    }
  } else if (masteryRecords.length > 0) {
    const mastered = masteryRecords
      .filter((m) => m.masteryScore >= 75)
      .slice(0, 6)
      .map((m) => `${m.conceptName} (${m.masteryScore}%)`);
    const weak = masteryRecords
      .filter((m) => m.masteryScore < 60)
      .slice(0, 6)
      .map((m) => `${m.conceptName} (${m.masteryScore}%)`);
    if (mastered.length > 0) parts.push(`Mastered Concepts: ${mastered.join(', ')}`);
    if (weak.length > 0) parts.push(`Weak Concepts: ${weak.join(', ')}`);
  }

  if (parts.length === 0) return null;
  return `Learner Understanding & Ability (from profile):\n- ${parts.join('\n- ')}`;
}
