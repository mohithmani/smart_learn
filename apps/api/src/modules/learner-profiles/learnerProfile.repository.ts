import {
  DEFAULT_RESUME_DATA,
  resumeDataSchema,
  type LearnerProfile,
  type LearnerProfileInput,
  type ResumeData,
  type ResumeUpdateInput,
} from '@focusly/shared';
import { LearnerProfileModel, type LearnerProfileDocument } from './learnerProfile.model.js';

export interface LearnerProfileRepository {
  findByUserId(userId: string): Promise<LearnerProfile | null>;
  upsertByUserId(userId: string, input: LearnerProfileInput): Promise<LearnerProfile>;
  updateResumeByUserId?(userId: string, patch: ResumeUpdateInput): Promise<LearnerProfile>;
}

function mergeResumeData(existing: ResumeData | undefined, patch: ResumeUpdateInput): ResumeData {
  const base = resumeDataSchema.parse(existing ?? DEFAULT_RESUME_DATA);
  return resumeDataSchema.parse({
    personal: { ...base.personal, ...(patch.personal ?? {}) },
    education: { ...base.education, ...(patch.education ?? {}) },
    careerObjective: patch.careerObjective ?? base.careerObjective,
    skills: {
      technical: patch.skills?.technical ?? base.skills.technical,
      programmingLanguages: patch.skills?.programmingLanguages ?? base.skills.programmingLanguages,
      frameworksAndTechnologies:
        patch.skills?.frameworksAndTechnologies ?? base.skills.frameworksAndTechnologies,
      softSkills: patch.skills?.softSkills ?? base.skills.softSkills,
    },
    certifications: patch.certifications ?? base.certifications,
    projects: patch.projects ?? base.projects,
    careerPreferences: {
      ...base.careerPreferences,
      ...(patch.careerPreferences ?? {}),
    },
  });
}

function toLearnerProfile(doc: LearnerProfileDocument): LearnerProfile {
  return {
    userId: doc.userId,
    locale: doc.locale,
    timezone: doc.timezone,
    preferredLanguage: doc.preferredLanguage,
    educationLevel: doc.educationLevel,
    standaloneMode: doc.standaloneMode,
    streamId: doc.streamId ?? null,
    specializationId: doc.specializationId ?? null,
    careerPathId: doc.careerPathId ?? null,
    careerPurpose: doc.careerPurpose,
    weeklyHoursTarget: doc.weeklyHoursTarget,
    accessibility: doc.accessibility,
    onboardingCompleted: doc.onboardingCompleted,
    resume: resumeDataSchema.parse(doc.resume ?? DEFAULT_RESUME_DATA),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export class MongooseLearnerProfileRepository implements LearnerProfileRepository {
  async findByUserId(userId: string): Promise<LearnerProfile | null> {
    const doc = await LearnerProfileModel.findOne({ userId });
    return doc ? toLearnerProfile(doc) : null;
  }

  async upsertByUserId(userId: string, input: LearnerProfileInput): Promise<LearnerProfile> {
    const existing = await this.findByUserId(userId);
    const { resume: inputResume, ...rest } = input;
    const preservedResume = inputResume
      ? resumeDataSchema.parse(inputResume)
      : (existing?.resume ?? DEFAULT_RESUME_DATA);

    const doc = await LearnerProfileModel.findOneAndUpdate(
      { userId },
      {
        $set: {
          ...rest,
          streamId: input.standaloneMode ? null : (input.streamId ?? null),
          specializationId: input.standaloneMode ? null : (input.specializationId ?? null),
          careerPathId: input.standaloneMode ? null : (input.careerPathId ?? null),
          resume: preservedResume,
        },
      },
      { new: true, upsert: true },
    );
    return toLearnerProfile(doc);
  }

  async updateResumeByUserId(userId: string, patch: ResumeUpdateInput): Promise<LearnerProfile> {
    const existing = await this.findByUserId(userId);
    const nextResume = mergeResumeData(existing?.resume, patch);
    const standalone = patch.standaloneMode ?? existing?.standaloneMode ?? false;

    const doc = await LearnerProfileModel.findOneAndUpdate(
      { userId },
      {
        $set: {
          locale: patch.locale ?? existing?.locale ?? 'en',
          timezone: patch.timezone ?? existing?.timezone ?? 'UTC',
          preferredLanguage: patch.preferredLanguage ?? existing?.preferredLanguage ?? 'en',
          educationLevel: patch.educationLevel ?? existing?.educationLevel ?? 'undergraduate',
          standaloneMode: standalone,
          streamId: standalone
            ? null
            : patch.streamId !== undefined
              ? patch.streamId
              : (existing?.streamId ?? null),
          specializationId: standalone
            ? null
            : patch.specializationId !== undefined
              ? patch.specializationId
              : (existing?.specializationId ?? null),
          careerPathId: standalone
            ? null
            : patch.careerPathId !== undefined
              ? patch.careerPathId
              : (existing?.careerPathId ?? null),
          careerPurpose: patch.careerPurpose ?? existing?.careerPurpose ?? '',
          weeklyHoursTarget: patch.weeklyHoursTarget ?? existing?.weeklyHoursTarget ?? 5,
          accessibility: patch.accessibility ??
            existing?.accessibility ?? {
              captionsEnabled: true,
              lowBandwidthMode: false,
              highContrast: false,
              screenReaderOptimized: false,
            },
          onboardingCompleted: existing?.onboardingCompleted ?? true,
          resume: nextResume,
        },
      },
      { new: true, upsert: true },
    );
    return toLearnerProfile(doc);
  }
}

export class InMemoryLearnerProfileRepository implements LearnerProfileRepository {
  private readonly profiles = new Map<string, LearnerProfile>();

  async findByUserId(userId: string): Promise<LearnerProfile | null> {
    return this.profiles.get(userId) ?? null;
  }

  async upsertByUserId(userId: string, input: LearnerProfileInput): Promise<LearnerProfile> {
    const existing = this.profiles.get(userId);
    const preservedResume = input.resume
      ? resumeDataSchema.parse(input.resume)
      : (existing?.resume ?? DEFAULT_RESUME_DATA);

    const record: LearnerProfile = {
      userId,
      locale: input.locale,
      timezone: input.timezone,
      preferredLanguage: input.preferredLanguage,
      educationLevel: input.educationLevel,
      standaloneMode: input.standaloneMode,
      streamId: input.standaloneMode ? null : (input.streamId ?? null),
      specializationId: input.standaloneMode ? null : (input.specializationId ?? null),
      careerPathId: input.standaloneMode ? null : (input.careerPathId ?? null),
      careerPurpose: input.careerPurpose,
      weeklyHoursTarget: input.weeklyHoursTarget,
      accessibility: { ...input.accessibility },
      onboardingCompleted: input.onboardingCompleted,
      resume: preservedResume,
      updatedAt: new Date().toISOString(),
    };
    this.profiles.set(userId, record);
    return record;
  }

  async updateResumeByUserId(userId: string, patch: ResumeUpdateInput): Promise<LearnerProfile> {
    const existing = this.profiles.get(userId);
    const nextResume = mergeResumeData(existing?.resume, patch);
    const standalone = patch.standaloneMode ?? existing?.standaloneMode ?? false;

    const record: LearnerProfile = {
      userId,
      locale: patch.locale ?? existing?.locale ?? 'en',
      timezone: patch.timezone ?? existing?.timezone ?? 'UTC',
      preferredLanguage: patch.preferredLanguage ?? existing?.preferredLanguage ?? 'en',
      educationLevel: patch.educationLevel ?? existing?.educationLevel ?? 'undergraduate',
      standaloneMode: standalone,
      streamId: standalone
        ? null
        : patch.streamId !== undefined
          ? patch.streamId
          : (existing?.streamId ?? null),
      specializationId: standalone
        ? null
        : patch.specializationId !== undefined
          ? patch.specializationId
          : (existing?.specializationId ?? null),
      careerPathId: standalone
        ? null
        : patch.careerPathId !== undefined
          ? patch.careerPathId
          : (existing?.careerPathId ?? null),
      careerPurpose: patch.careerPurpose ?? existing?.careerPurpose ?? '',
      weeklyHoursTarget: patch.weeklyHoursTarget ?? existing?.weeklyHoursTarget ?? 5,
      accessibility: patch.accessibility ??
        existing?.accessibility ?? {
          captionsEnabled: true,
          lowBandwidthMode: false,
          highContrast: false,
          screenReaderOptimized: false,
        },
      onboardingCompleted: existing?.onboardingCompleted ?? true,
      resume: nextResume,
      updatedAt: new Date().toISOString(),
    };
    this.profiles.set(userId, record);
    return record;
  }
}
