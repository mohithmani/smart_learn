import type { CareerPathSummary, SpecializationSummary, StreamSummary } from '@focusly/shared';

/**
 * Initial 10 educational streams preserved from the FOCUSLY architecture blueprint (§2).
 * Treated as editable initial seed data, not globally universal qualifications.
 */
export const INITIAL_STREAMS: StreamSummary[] = [
  {
    id: 'stream-nursing',
    slug: 'nursing',
    name: 'Nursing',
    description: 'Clinical care, patient advocacy, public health, and healthcare practice.',
    typicalDuration: '3–4 years (varies by region)',
  },
  {
    id: 'stream-engineering',
    slug: 'engineering',
    name: 'Engineering',
    description:
      'Applied mathematics, systems design, civil, mechanical, and electrical engineering.',
    typicalDuration: '4 years (varies by region)',
  },
  {
    id: 'stream-computer-science',
    slug: 'computer-science',
    name: 'Computer Science',
    description: 'Software engineering, algorithms, data systems, and artificial intelligence.',
    typicalDuration: '3–4 years (varies by region)',
  },
  {
    id: 'stream-education',
    slug: 'education',
    name: 'Education',
    description: 'Pedagogy, curriculum design, inclusive teaching, and educational technology.',
    typicalDuration: '3–4 years (varies by region)',
  },
  {
    id: 'stream-business-finance',
    slug: 'business-finance',
    name: 'Business & Finance',
    description: 'Accounting, corporate finance, entrepreneurship, and operations management.',
    typicalDuration: '3–4 years (varies by region)',
  },
  {
    id: 'stream-psychology',
    slug: 'psychology',
    name: 'Psychology',
    description:
      'Cognitive science, developmental psychology, behavioral research, and counseling.',
    typicalDuration: '3–4 years (varies by region)',
  },
  {
    id: 'stream-biological-sciences',
    slug: 'biological-sciences',
    name: 'Biological Sciences',
    description: 'Molecular biology, genetics, ecology, biotechnology, and life sciences.',
    typicalDuration: '3–4 years (varies by region)',
  },
  {
    id: 'stream-arts-humanities',
    slug: 'arts-humanities',
    name: 'Arts & Humanities',
    description: 'Literature, history, philosophy, languages, and visual design.',
    typicalDuration: '3–4 years (varies by region)',
  },
  {
    id: 'stream-performing-arts',
    slug: 'performing-arts',
    name: 'Performing Arts',
    description: 'Music, theatre, dance, stage production, and audio-visual performance.',
    typicalDuration: '3–4 years (varies by region)',
  },
  {
    id: 'stream-criminal-justice',
    slug: 'criminal-justice',
    name: 'Criminal Justice',
    description: 'Criminology, legal studies, forensics, and public safety administration.',
    typicalDuration: '3–4 years (varies by region)',
  },
];

export const INITIAL_SPECIALIZATIONS: SpecializationSummary[] = [
  {
    id: 'spec-nursing-clinical',
    streamId: 'stream-nursing',
    name: 'Clinical & Community Nursing',
    description: 'Acute care, community health, and preventive medicine.',
  },
  {
    id: 'spec-eng-mechanical',
    streamId: 'stream-engineering',
    name: 'Mechanical & Mechatronics Engineering',
    description: 'Thermodynamics, robotics, and sustainable manufacturing.',
  },
  {
    id: 'spec-cs-mern',
    streamId: 'stream-computer-science',
    name: 'MERN Stack Development',
    description:
      'Full-stack web engineering with MongoDB, Express.js, React.js, Node.js, and TypeScript.',
  },
  {
    id: 'spec-cs-aiml',
    streamId: 'stream-computer-science',
    name: 'Artificial Intelligence & Machine Learning (AI/ML)',
    description:
      'Python, mathematics for AI, ML algorithms, deep learning, NLP/CV, RAG, LLMs, and MLOps.',
  },
  {
    id: 'spec-cs-cloud-devops',
    streamId: 'stream-computer-science',
    name: 'Cloud Computing & DevOps',
    description:
      'Linux, networking, AWS/Azure/GCP, Docker, Kubernetes, CI/CD, Terraform, and observability.',
  },
  {
    id: 'spec-cs-cybersecurity',
    streamId: 'stream-computer-science',
    name: 'Cybersecurity',
    description:
      'Network & web security, cryptography, OWASP Top 10, VAPT, SOC, forensics, and cloud security.',
  },
  {
    id: 'spec-edu-stem',
    streamId: 'stream-education',
    name: 'STEM & Digital Pedagogy',
    description: 'Instructional design, inclusive classrooms, and learning analytics.',
  },
  {
    id: 'spec-biz-fintech',
    streamId: 'stream-business-finance',
    name: 'Financial Analysis & Entrepreneurship',
    description: 'Financial modeling, venture strategy, and sustainable markets.',
  },
  {
    id: 'spec-psy-cognitive',
    streamId: 'stream-psychology',
    name: 'Cognitive & Learning Psychology',
    description: 'Human memory, motivation, and behavioral coaching.',
  },
  {
    id: 'spec-bio-biotech',
    streamId: 'stream-biological-sciences',
    name: 'Biotechnology & Genetics',
    description: 'Genomics, lab methods, and bioinformatics.',
  },
  {
    id: 'spec-arts-design',
    streamId: 'stream-arts-humanities',
    name: 'Digital Media & Communication',
    description: 'Technical writing, ethics, and visual storytelling.',
  },
  {
    id: 'spec-perf-production',
    streamId: 'stream-performing-arts',
    name: 'Music & Stage Production',
    description: 'Performance craft, sound design, and creative direction.',
  },
  {
    id: 'spec-cj-forensics',
    streamId: 'stream-criminal-justice',
    name: 'Forensic Science & Cyber Law',
    description: 'Digital forensics, legal frameworks, and ethical policing.',
  },
];

export const INITIAL_CAREER_PATHS: CareerPathSummary[] = [
  {
    id: 'career-registered-nurse',
    specializationId: 'spec-nursing-clinical',
    title: 'Registered Nurse / Community Health Specialist',
    description: 'Provide patient-centred care in clinics, hospitals, and community programs.',
    region: 'Global (Initial Seed)',
  },
  {
    id: 'career-mechatronics-eng',
    specializationId: 'spec-eng-mechanical',
    title: 'Mechatronics & Automation Engineer',
    description: 'Design intelligent electro-mechanical systems and robotics.',
    region: 'Global (Initial Seed)',
  },
  {
    id: 'career-mern-fullstack',
    specializationId: 'spec-cs-mern',
    title: 'Full-Stack MERN Developer',
    description: 'Build scalable full-stack web applications with React, Node.js, and MongoDB.',
    region: 'Global (Initial Seed)',
  },
  {
    id: 'career-aiml-engineer',
    specializationId: 'spec-cs-aiml',
    title: 'AI & Machine Learning Engineer',
    description: 'Design ML models, grounded RAG assistants, and production AI services.',
    region: 'Global (Initial Seed)',
  },
  {
    id: 'career-cloud-devops',
    specializationId: 'spec-cs-cloud-devops',
    title: 'Cloud & DevOps Engineer',
    description: 'Automate Kubernetes, Terraform infrastructure, CI/CD, and cloud observability.',
    region: 'Global (Initial Seed)',
  },
  {
    id: 'career-security-analyst',
    specializationId: 'spec-cs-cybersecurity',
    title: 'Application & Cloud Security Engineer',
    description: 'Protect applications, identities, networks, and cloud infrastructure.',
    region: 'Global (Initial Seed)',
  },
  {
    id: 'career-learning-designer',
    specializationId: 'spec-edu-stem',
    title: 'Curriculum & Learning Experience Designer',
    description: 'Create accessible, evidence-based educational programs.',
    region: 'Global (Initial Seed)',
  },
  {
    id: 'career-financial-analyst',
    specializationId: 'spec-biz-fintech',
    title: 'Financial & Business Analyst',
    description: 'Evaluate investments, unit economics, and operational growth.',
    region: 'Global (Initial Seed)',
  },
  {
    id: 'career-ux-researcher',
    specializationId: 'spec-psy-cognitive',
    title: 'Behavioral & UX Researcher',
    description: 'Apply cognitive research to human-centred product design.',
    region: 'Global (Initial Seed)',
  },
  {
    id: 'career-bioinformatician',
    specializationId: 'spec-bio-biotech',
    title: 'Bioinformatics & Lab Research Associate',
    description: 'Analyze biological datasets and support life-science R&D.',
    region: 'Global (Initial Seed)',
  },
  {
    id: 'career-content-strategist',
    specializationId: 'spec-arts-design',
    title: 'Digital Content & Communication Specialist',
    description: 'Lead accessible storytelling and editorial strategy.',
    region: 'Global (Initial Seed)',
  },
  {
    id: 'career-audio-director',
    specializationId: 'spec-perf-production',
    title: 'Creative Producer & Sound Designer',
    description: 'Direct live and digital audio-visual productions.',
    region: 'Global (Initial Seed)',
  },
  {
    id: 'career-digital-forensics',
    specializationId: 'spec-cj-forensics',
    title: 'Digital Forensics & Compliance Analyst',
    description: 'Investigate cyber incidents and uphold legal compliance.',
    region: 'Global (Initial Seed)',
  },
];
