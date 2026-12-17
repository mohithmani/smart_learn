import {
  EDUCATION_LEVELS,
  type AccessibilityPrefs,
  type EducationLevel,
  type ResumeData,
} from '@focusly/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface LearnerProfileDocument extends Document {
  userId: string;
  locale: string;
  timezone: string;
  preferredLanguage: string;
  educationLevel: EducationLevel;
  standaloneMode: boolean;
  streamId: string | null;
  specializationId: string | null;
  careerPathId: string | null;
  careerPurpose: string;
  weeklyHoursTarget: number;
  accessibility: AccessibilityPrefs;
  onboardingCompleted: boolean;
  resume?: ResumeData;
  createdAt: Date;
  updatedAt: Date;
}

const accessibilitySchema = new Schema<AccessibilityPrefs>(
  {
    captionsEnabled: { type: Boolean, default: true },
    lowBandwidthMode: { type: Boolean, default: false },
    highContrast: { type: Boolean, default: false },
    screenReaderOptimized: { type: Boolean, default: false },
  },
  { _id: false },
);

const resumeSchema = new Schema<ResumeData>(
  {
    personal: {
      phoneNumber: { type: String, default: '' },
      location: { type: String, default: '' },
      linkedinUrl: { type: String, default: '' },
      githubUrl: { type: String, default: '' },
      portfolioUrl: { type: String, default: '' },
      photoUrl: { type: String, default: '' },
    },
    education: {
      institutionName: { type: String, default: '' },
      degreeOrCourse: { type: String, default: '' },
      academicYear: { type: String, default: '' },
      graduationYear: { type: String, default: '' },
    },
    careerObjective: { type: String, default: '' },
    skills: {
      technical: { type: [String], default: [] },
      programmingLanguages: { type: [String], default: [] },
      frameworksAndTechnologies: { type: [String], default: [] },
      softSkills: { type: [String], default: [] },
    },
    certifications: {
      type: [
        {
          id: { type: String, required: true },
          name: { type: String, required: true },
          issuer: { type: String, required: true },
          issueDate: { type: String, default: '' },
          credentialUrl: { type: String, default: '' },
        },
      ],
      default: [],
    },
    projects: {
      type: [
        {
          id: { type: String, required: true },
          name: { type: String, required: true },
          description: { type: String, required: true },
          technologies: { type: [String], default: [] },
          githubUrl: { type: String, default: '' },
          liveDemoUrl: { type: String, default: '' },
        },
      ],
      default: [],
    },
    careerPreferences: {
      targetJobRole: { type: String, default: '' },
      preferredCareerDomain: { type: String, default: '' },
    },
  },
  { _id: false },
);

const learnerProfileSchema = new Schema<LearnerProfileDocument>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    locale: { type: String, default: 'en' },
    timezone: { type: String, default: 'UTC' },
    preferredLanguage: { type: String, default: 'en' },
    educationLevel: { type: String, enum: EDUCATION_LEVELS, default: 'undergraduate' },
    standaloneMode: { type: Boolean, default: false },
    streamId: { type: String, default: null },
    specializationId: { type: String, default: null },
    careerPathId: { type: String, default: null },
    careerPurpose: { type: String, default: '' },
    weeklyHoursTarget: { type: Number, default: 5 },
    accessibility: { type: accessibilitySchema, default: () => ({}) },
    onboardingCompleted: { type: Boolean, default: false },
    resume: { type: resumeSchema, default: () => ({}) },
  },
  { timestamps: true },
);

export const LearnerProfileModel: mongoose.Model<LearnerProfileDocument> =
  (mongoose.models.LearnerProfile as mongoose.Model<LearnerProfileDocument> | undefined) ??
  mongoose.model<LearnerProfileDocument>('LearnerProfile', learnerProfileSchema, 'learnerProfiles');
