import type { SpecializationSyllabus } from '@focusly/shared';

/**
 * Industry-ready common syllabuses for the 4 Computer Science specializations.
 * Maintained independently from UI components and personalized roadmap generation.
 */
export const CS_SPECIALIZATION_SYLLABUSES: SpecializationSyllabus[] = [
  {
    specializationId: 'spec-cs-mern',
    streamId: 'stream-computer-science',
    name: 'MERN Stack Development',
    shortDescription:
      'Design, build, secure, and deploy production-grade full-stack web applications with MongoDB, Express.js, React.js, Node.js, and TypeScript.',
    importantTechnologies: [
      'HTML5 & CSS3',
      'JavaScript (ES6+)',
      'TypeScript',
      'React.js',
      'Node.js',
      'Express.js',
      'MongoDB & Mongoose',
      'Tailwind CSS',
      'Docker & GitHub Actions',
    ],
    careerOpportunities: [
      'Full-Stack MERN Developer',
      'Frontend React Engineer',
      'Backend Node.js Engineer',
      'JavaScript / TypeScript Software Engineer',
    ],
    totalEstimatedHours: 140,
    capstoneProjects: [
      'Multi-Role SaaS Workspace with JWT/RBAC, MongoDB Aggregations, and CI/CD Deployment',
      'Real-Time Collaborative Learning & Analytics Platform with Automated Test Suite',
    ],
    levels: [
      {
        level: 1,
        title: 'Level 1: Fundamentals and prerequisites',
        summary: 'Semantic web markup, responsive styling, modern JavaScript, and version control.',
        estimatedHours: 24,
        projectMilestone: 'Build and deploy a responsive, accessible personal portfolio site.',
        topics: [
          {
            id: 'mern-html-css',
            conceptId: 'concept-mern-html-css',
            title: 'HTML, CSS & Responsive Web Design',
            description:
              'Semantic HTML5 landmarks, Flexbox, CSS Grid, and WCAG accessibility fundamentals.',
            prerequisites: [],
            skills: ['Semantic HTML5', 'CSS Grid & Flexbox', 'Accessible UI layout'],
            tools: ['HTML5', 'CSS3', 'Tailwind CSS', 'Chrome DevTools'],
            practicalExercises: [
              'Build a responsive 3-column dashboard layout with keyboard-accessible navigation.',
            ],
            learningObjectives: [
              'Structure accessible web pages using semantic landmarks.',
              'Create responsive layouts across mobile, tablet, and desktop breakpoints.',
            ],
            estimatedHours: 8,
          },
          {
            id: 'mern-js-fundamentals',
            conceptId: 'concept-mern-js',
            title: 'JavaScript Fundamentals & Modern ES6+',
            description:
              'Closures, async/await, Promises, array transformations, ES modules, and DOM APIs.',
            prerequisites: ['mern-html-css'],
            skills: ['Asynchronous JS', 'DOM manipulation', 'Modular JavaScript'],
            tools: ['JavaScript ES2023', 'Node.js REPL', 'ESLint'],
            practicalExercises: [
              'Implement an async API data fetcher with debounced search and error states.',
            ],
            learningObjectives: [
              'Write clean asynchronous code using Promises and async/await.',
              'Manage immutable state updates with modern ES6+ syntax.',
            ],
            estimatedHours: 10,
          },
          {
            id: 'mern-git-tooling',
            conceptId: 'concept-mern-git',
            title: 'Git Workflows & Developer Tooling',
            description:
              'Branching strategies, pull requests, npm workspaces, and linting/formatting.',
            prerequisites: ['mern-js-fundamentals'],
            skills: ['Git branching & PRs', 'Package management', 'Code quality automation'],
            tools: ['Git', 'GitHub', 'npm', 'Prettier'],
            practicalExercises: [
              'Initialize a monorepo project with ESLint, Prettier, and feature-branch PR workflow.',
            ],
            learningObjectives: [
              'Collaborate safely using branches, rebases, and pull request reviews.',
            ],
            estimatedHours: 6,
          },
        ],
      },
      {
        level: 2,
        title: 'Level 2: Core technical concepts',
        summary: 'TypeScript, React.js component architecture, and Node.js + Express.js APIs.',
        estimatedHours: 32,
        projectMilestone: 'Build a TypeScript React SPA backed by an Express REST API.',
        topics: [
          {
            id: 'mern-typescript',
            conceptId: 'concept-mern-ts',
            title: 'Modern JavaScript & TypeScript',
            description:
              'Strict static typing, discriminated unions, generics, and runtime schema validation.',
            prerequisites: ['mern-js-fundamentals'],
            skills: ['Type-safe modeling', 'Generics & utility types', 'Runtime validation'],
            tools: ['TypeScript', 'Zod', 'tsc'],
            practicalExercises: [
              'Share Zod request/response contracts between backend and frontend workspaces.',
            ],
            learningObjectives: [
              'Eliminate common runtime bugs with strict TypeScript and Zod schemas.',
            ],
            estimatedHours: 10,
          },
          {
            id: 'mern-react',
            conceptId: 'concept-mern-react',
            title: 'React.js Architecture & State Management',
            description:
              'Functional components, custom hooks, React Router, TanStack Query, and Zustand.',
            prerequisites: ['mern-typescript'],
            skills: ['Component composition', 'Server-state caching', 'Client routing'],
            tools: ['React.js', 'Vite', 'React Router', 'TanStack Query', 'Zustand'],
            practicalExercises: [
              'Build a multi-view learning tracker with optimistic mutations and cached queries.',
            ],
            learningObjectives: [
              'Separate server state from UI state cleanly in production React apps.',
            ],
            estimatedHours: 12,
          },
          {
            id: 'mern-node-express',
            conceptId: 'concept-mern-express',
            title: 'Node.js & Express.js Backend Services',
            description:
              'Middleware pipelines, modular routers, centralized error handling, and REST design.',
            prerequisites: ['mern-typescript'],
            skills: ['RESTful routing', 'Express middleware', 'Structured error handling'],
            tools: ['Node.js', 'Express.js', 'tsx', 'Postman'],
            practicalExercises: [
              'Implement a versioned `/api/v1` Express service with Zod request validation.',
            ],
            learningObjectives: [
              'Design maintainable, layered Express APIs with clean separation of concerns.',
            ],
            estimatedHours: 10,
          },
        ],
      },
      {
        level: 3,
        title: 'Level 3: Intermediate concepts and practical implementation',
        summary: 'MongoDB database modeling, authentication/RBAC, and full-stack integration.',
        estimatedHours: 32,
        projectMilestone: 'Deliver an authenticated full-stack CRUD application with MongoDB.',
        topics: [
          {
            id: 'mern-mongodb',
            conceptId: 'concept-mern-mongodb',
            title: 'MongoDB & Database Design',
            description:
              'Document modeling, embedding vs referencing, indexing, and aggregation pipelines.',
            prerequisites: ['mern-node-express'],
            skills: ['Schema modeling', 'Compound indexing', 'Aggregation queries'],
            tools: ['MongoDB', 'Mongoose', 'MongoDB Compass'],
            practicalExercises: [
              'Design indexed Mongoose schemas for users, courses, and progress records.',
            ],
            learningObjectives: ['Model relational and hierarchical data efficiently in MongoDB.'],
            estimatedHours: 12,
          },
          {
            id: 'mern-auth-rest',
            conceptId: 'concept-mern-auth',
            title: 'REST APIs, Authentication & RBAC',
            description:
              'Argon2/bcrypt password hashing, JWT access tokens, HttpOnly refresh rotation, and RBAC.',
            prerequisites: ['mern-mongodb'],
            skills: ['Stateless JWT auth', 'Refresh token rotation', 'Role-based authorization'],
            tools: ['jsonwebtoken', 'bcryptjs', 'cookie-parser'],
            practicalExercises: [
              'Build register, login, refresh, logout, and admin-only protected endpoints.',
            ],
            learningObjectives: [
              'Implement secure authentication and ownership/role checks across API routes.',
            ],
            estimatedHours: 10,
          },
          {
            id: 'mern-fullstack-app',
            conceptId: 'concept-mern-fullstack',
            title: 'Full-Stack Application Development',
            description:
              'End-to-end integration of React UI, Express APIs, pagination, filtering, and real-time updates.',
            prerequisites: ['mern-react', 'mern-auth-rest'],
            skills: ['End-to-end feature delivery', 'API client error handling', 'Pagination'],
            tools: ['React', 'Express', 'Socket.IO', 'MongoDB'],
            practicalExercises: [
              'Connect frontend search, filters, and protected mutations to MongoDB-backed APIs.',
            ],
            learningObjectives: [
              'Deliver complete full-stack user journeys from database schema to UI feedback.',
            ],
            estimatedHours: 10,
          },
        ],
      },
      {
        level: 4,
        title: 'Level 4: Advanced concepts and industry tools',
        summary: 'Web security, performance optimization, automated testing, Docker, and CI/CD.',
        estimatedHours: 28,
        projectMilestone: 'Containerize the MERN app with automated tests and CI pipeline.',
        topics: [
          {
            id: 'mern-security-perf',
            conceptId: 'concept-mern-security',
            title: 'Web Security & Performance Optimization',
            description:
              'CSP headers, CORS allowlists, CSRF origin protection, rate limiting, and bundle splitting.',
            prerequisites: ['mern-fullstack-app'],
            skills: ['OWASP defense', 'Rate limiting & CSP', 'Core Web Vitals tuning'],
            tools: ['Helmet', 'express-rate-limit', 'Redis', 'Lighthouse'],
            practicalExercises: [
              'Harden Express with CSP, CORS allowlist, CSRF checks, and Redis caching.',
            ],
            learningObjectives: [
              'Protect production web apps against XSS, CSRF, brute-force, and injection.',
            ],
            estimatedHours: 10,
          },
          {
            id: 'mern-testing-cicd',
            conceptId: 'concept-mern-cicd',
            title: 'Deployment, CI/CD & Automated Testing',
            description:
              'Unit/integration testing, multi-stage Docker builds, GitHub Actions, and rollback runbooks.',
            prerequisites: ['mern-security-perf'],
            skills: ['API & UI testing', 'Docker containerization', 'CI/CD pipelines'],
            tools: ['Vitest', 'Supertest', 'Testing Library', 'Docker', 'GitHub Actions'],
            practicalExercises: [
              'Write Supertest + Vitest suites and build production Dockerfiles with CI checks.',
            ],
            learningObjectives: [
              'Automate quality gates and deploy reproducible MERN containers to staging/prod.',
            ],
            estimatedHours: 18,
          },
        ],
      },
      {
        level: 5,
        title: 'Level 5: Industry-level projects and real-world problem solving',
        summary: 'Portfolio-ready full-stack capstone engineering and production operations.',
        estimatedHours: 24,
        projectMilestone: 'Launch a documented, tested, containerized full-stack capstone.',
        topics: [
          {
            id: 'mern-capstone',
            conceptId: 'concept-mern-capstone',
            title: 'Industry-Level Full-Stack Capstone',
            description:
              'Architect and ship a multi-role MERN SaaS platform with observability, tests, and deployment docs.',
            prerequisites: ['mern-testing-cicd'],
            skills: ['System architecture', 'Production debugging', 'Technical documentation'],
            tools: ['MERN Stack', 'TypeScript', 'Docker', 'GitHub Actions'],
            practicalExercises: [
              'Build, test, containerize, and present an end-to-end multi-role web platform.',
            ],
            learningObjectives: [
              'Demonstrate entry-level to mid-level full-stack engineering readiness.',
            ],
            estimatedHours: 24,
          },
        ],
      },
    ],
  },
  {
    specializationId: 'spec-cs-aiml',
    streamId: 'stream-computer-science',
    name: 'Artificial Intelligence & Machine Learning (AI/ML)',
    shortDescription:
      'Master Python, math for AI, classical ML, deep learning, NLP/CV, Generative AI, RAG, and MLOps deployment.',
    importantTechnologies: [
      'Python',
      'NumPy & Pandas',
      'Scikit-Learn',
      'PyTorch',
      'Hugging Face',
      'LangChain / RAG',
      'Ollama & Gemini API',
      'MongoDB Vector Search',
      'FastAPI & Docker',
    ],
    careerOpportunities: [
      'Machine Learning Engineer',
      'AI / LLM Application Engineer',
      'Data Scientist',
      'MLOps Engineer',
    ],
    totalEstimatedHours: 160,
    capstoneProjects: [
      'Grounded RAG Knowledge Assistant with Citation Verification & Hallucination Guardrails',
      'End-to-End Predictive ML Pipeline with Experiment Tracking and Containerized Inference API',
    ],
    levels: [
      {
        level: 1,
        title: 'Level 1: Fundamentals and prerequisites',
        summary: 'Python programming, mathematics/statistics for AI, and core data structures.',
        estimatedHours: 32,
        projectMilestone: 'Implement statistical simulation and algorithm benchmarks in Python.',
        topics: [
          {
            id: 'aiml-python',
            conceptId: 'concept-aiml-python',
            title: 'Python Programming for AI',
            description:
              'Functions, OOP, type hints, virtual environments, list comprehensions, and file I/O.',
            prerequisites: [],
            skills: ['Clean Python code', 'Type-annotated modules', 'Environment management'],
            tools: ['Python 3.12', 'uv / venv', 'pytest'],
            practicalExercises: ['Build a typed CLI dataset summary tool with pytest unit tests.'],
            learningObjectives: ['Write modular, testable Python code for data and ML workflows.'],
            estimatedHours: 10,
          },
          {
            id: 'aiml-math-stats',
            conceptId: 'concept-aiml-math',
            title: 'Mathematics & Statistics for AI',
            description:
              'Vectors, matrices, eigenvalues, gradients, probability distributions, and hypothesis testing.',
            prerequisites: ['aiml-python'],
            skills: ['Linear algebra intuition', 'Probability & Bayes', 'Gradient calculus'],
            tools: ['Python', 'NumPy', 'JupyterLab'],
            practicalExercises: [
              'Implement gradient descent from scratch on a linear regression objective.',
            ],
            learningObjectives: [
              'Understand the mathematical mechanics behind optimization and model uncertainty.',
            ],
            estimatedHours: 12,
          },
          {
            id: 'aiml-dsa',
            conceptId: 'concept-aiml-dsa',
            title: 'Data Structures & Algorithms',
            description:
              'Complexity analysis, hash maps, trees, graphs, heaps, and dynamic programming.',
            prerequisites: ['aiml-python'],
            skills: ['Big-O optimization', 'Graph & tree traversal', 'Algorithmic problem solving'],
            tools: ['Python', 'pytest'],
            practicalExercises: [
              'Implement a priority-queue A* pathfinder and similarity index lookup.',
            ],
            learningObjectives: ['Choose efficient data structures for high-volume AI pipelines.'],
            estimatedHours: 10,
          },
        ],
      },
      {
        level: 2,
        title: 'Level 2: Core technical concepts',
        summary: 'NumPy, Pandas, data visualization, feature engineering, and ML foundations.',
        estimatedHours: 32,
        projectMilestone: 'Deliver an exploratory data analysis & feature pipeline notebook.',
        topics: [
          {
            id: 'aiml-numpy-pandas',
            conceptId: 'concept-aiml-pandas',
            title: 'NumPy, Pandas & Data Visualization',
            description:
              'Vectorized array math, DataFrame joins/aggregations, and exploratory plotting.',
            prerequisites: ['aiml-math-stats'],
            skills: ['Vectorized computation', 'Data wrangling', 'Visual storytelling'],
            tools: ['NumPy', 'Pandas', 'Matplotlib', 'Seaborn'],
            practicalExercises: [
              'Analyze learner engagement logs to surface retention patterns and anomalies.',
            ],
            learningObjectives: ['Clean, transform, and visualize tabular datasets efficiently.'],
            estimatedHours: 10,
          },
          {
            id: 'aiml-preprocessing',
            conceptId: 'concept-aiml-features',
            title: 'Data Preprocessing & Feature Engineering',
            description:
              'Missing-value imputation, encoding, scaling, leakage prevention, and train/val/test splits.',
            prerequisites: ['aiml-numpy-pandas'],
            skills: ['Pipeline hygiene', 'Feature encoding', 'Leakage-free validation'],
            tools: ['Scikit-Learn Pipelines', 'Pandas'],
            practicalExercises: [
              'Build a reproducible Scikit-Learn ColumnTransformer without data leakage.',
            ],
            learningObjectives: ['Prepare reliable, leak-free feature matrices for training.'],
            estimatedHours: 10,
          },
          {
            id: 'aiml-learning-types',
            conceptId: 'concept-aiml-paradigms',
            title: 'Supervised & Unsupervised Learning',
            description:
              'Regression, classification, clustering, dimensionality reduction, and bias-variance tradeoff.',
            prerequisites: ['aiml-preprocessing'],
            skills: ['Problem framing', 'Cross-validation', 'Error analysis'],
            tools: ['Scikit-Learn', 'JupyterLab'],
            practicalExercises: [
              'Compare k-means clustering and supervised classifiers on real tabular benchmarks.',
            ],
            learningObjectives: ['Select appropriate learning paradigms and evaluation metrics.'],
            estimatedHours: 12,
          },
        ],
      },
      {
        level: 3,
        title: 'Level 3: Intermediate concepts and practical implementation',
        summary:
          'Classical ML algorithms, deep learning neural networks, NLP, and computer vision.',
        estimatedHours: 36,
        projectMilestone: 'Train and evaluate both an ensemble model and a PyTorch neural net.',
        topics: [
          {
            id: 'aiml-algorithms',
            conceptId: 'concept-aiml-algos',
            title: 'Machine Learning Algorithms',
            description:
              'Tree ensembles (Random Forest, XGBoost), SVMs, hyperparameter tuning, and SHAP.',
            prerequisites: ['aiml-learning-types'],
            skills: ['Gradient boosting', 'Hyperparameter search', 'Model interpretability'],
            tools: ['Scikit-Learn', 'XGBoost', 'Optuna'],
            practicalExercises: [
              'Train, tune, and explain a gradient-boosted classifier using ROC-AUC and SHAP.',
            ],
            learningObjectives: ['Build high-accuracy classical ML models for structured data.'],
            estimatedHours: 12,
          },
          {
            id: 'aiml-deep-learning',
            conceptId: 'concept-aiml-dl',
            title: 'Deep Learning & Neural Networks',
            description:
              'Backpropagation, CNNs, normalization, regularization, and PyTorch training loops.',
            prerequisites: ['aiml-algorithms'],
            skills: ['PyTorch tensors & autograd', 'Custom training loops', 'GPU optimization'],
            tools: ['PyTorch', 'Weights & Biases'],
            practicalExercises: ['Train a PyTorch image/tabular classifier with early stopping.'],
            learningObjectives: ['Design, debug, and regularize multi-layer neural architectures.'],
            estimatedHours: 12,
          },
          {
            id: 'aiml-nlp-cv',
            conceptId: 'concept-aiml-nlp-cv',
            title: 'NLP & Computer Vision',
            description:
              'Tokenization, transformers, embeddings, object classification, and OCR pipelines.',
            prerequisites: ['aiml-deep-learning'],
            skills: ['Text embeddings', 'Fine-tuning transformers', 'Vision inference'],
            tools: ['Hugging Face Transformers', 'Sentence-Transformers', 'OpenCV'],
            practicalExercises: [
              'Build a semantic document search index and an image classification pipeline.',
            ],
            learningObjectives: ['Apply pretrained transformer models to text and visual tasks.'],
            estimatedHours: 12,
          },
        ],
      },
      {
        level: 4,
        title: 'Level 4: Advanced concepts and industry tools',
        summary: 'Generative AI, LLMs, RAG grounding, AI agents, and model deployment.',
        estimatedHours: 32,
        projectMilestone: 'Deploy a citation-grounded RAG microservice with safety guardrails.',
        topics: [
          {
            id: 'aiml-genai-llms',
            conceptId: 'concept-aiml-llm',
            title: 'Generative AI & Large Language Models',
            description:
              'Transformer attention, prompting, structured JSON outputs, and local vs cloud models.',
            prerequisites: ['aiml-nlp-cv'],
            skills: ['Structured prompting', 'Local Gemma inference', 'Safety & PII redaction'],
            tools: ['Ollama (Gemma 3 4B)', 'Gemini API', 'Zod / Pydantic'],
            practicalExercises: [
              'Build a schema-validated AI gateway with prompt-injection defense and PII scrubbing.',
            ],
            learningObjectives: ['Build reliable, schema-constrained LLM features safely.'],
            estimatedHours: 14,
          },
          {
            id: 'aiml-rag-agents',
            conceptId: 'concept-aiml-rag',
            title: 'RAG, AI Agents & Model Deployment',
            description:
              'Chunking, vector search, grounded citations, tool-calling agents, and FastAPI serving.',
            prerequisites: ['aiml-genai-llms'],
            skills: ['Vector retrieval', 'Citation verification', 'Model serving APIs'],
            tools: ['MongoDB Atlas Vector Search', 'FastAPI', 'Docker'],
            practicalExercises: [
              'Implement a RAG endpoint that refuses unsupported claims and cites retrieved docs.',
            ],
            learningObjectives: ['Reduce hallucinations with retrieval grounding and deploy APIs.'],
            estimatedHours: 18,
          },
        ],
      },
      {
        level: 5,
        title: 'Level 5: Industry-level projects and real-world problem solving',
        summary: 'MLOps lifecycle, evaluation suites, latency/cost monitoring, and AI capstones.',
        estimatedHours: 28,
        projectMilestone: 'Ship an evaluated, monitored AI system with MLOps automation.',
        topics: [
          {
            id: 'aiml-mlops-capstone',
            conceptId: 'concept-aiml-capstone',
            title: 'MLOps & Industry-Level AI Projects',
            description:
              'Model versioning, automated hallucination/accuracy evals, drift alerts, and cost tracking.',
            prerequisites: ['aiml-rag-agents'],
            skills: ['AI evaluation harnesses', 'Cost & latency optimization', 'MLOps CI/CD'],
            tools: ['Docker', 'GitHub Actions', 'Prometheus', 'FastAPI'],
            practicalExercises: [
              'Build and benchmark a production RAG + ML service with automated eval gates.',
            ],
            learningObjectives: [
              'Operate AI/ML systems reliably in production with measurable KPIs.',
            ],
            estimatedHours: 28,
          },
        ],
      },
    ],
  },
  {
    specializationId: 'spec-cs-cloud-devops',
    streamId: 'stream-computer-science',
    name: 'Cloud Computing & DevOps',
    shortDescription:
      'Automate cloud infrastructure, containers, Kubernetes, CI/CD, Terraform, observability, and FinOps security.',
    importantTechnologies: [
      'Linux & Bash',
      'AWS / Azure / GCP',
      'Docker',
      'Kubernetes',
      'GitHub Actions',
      'Terraform',
      'Ansible',
      'Prometheus & Grafana',
    ],
    careerOpportunities: [
      'DevOps Engineer',
      'Cloud Infrastructure Engineer',
      'Site Reliability Engineer (SRE)',
      'Platform Engineer',
    ],
    totalEstimatedHours: 144,
    capstoneProjects: [
      'Multi-Environment Cloud Platform Provisioned with Terraform, Kubernetes, and GitOps CI/CD',
      'Full Observability & Automated Rollback Pipeline with Security & Cost Guardrails',
    ],
    levels: [
      {
        level: 1,
        title: 'Level 1: Fundamentals and prerequisites',
        summary: 'Networking protocols, Linux administration, shell scripting, and Git.',
        estimatedHours: 28,
        projectMilestone: 'Configure a hardened Linux server with automated Bash health checks.',
        topics: [
          {
            id: 'devops-networking',
            conceptId: 'concept-devops-net',
            title: 'Computer Networking Fundamentals',
            description:
              'OSI/TCP-IP, subnetting, DNS, HTTP/HTTPS, TLS handshakes, and load balancing.',
            prerequisites: [],
            skills: ['Subnetting & routing', 'DNS & TLS debugging', 'Traffic inspection'],
            tools: ['curl', 'dig', 'tcpdump', 'Nginx'],
            practicalExercises: [
              'Trace DNS resolution and configure an Nginx HTTPS reverse proxy.',
            ],
            learningObjectives: ['Diagnose connectivity, routing, and TLS issues confidently.'],
            estimatedHours: 12,
          },
          {
            id: 'devops-linux',
            conceptId: 'concept-devops-linux',
            title: 'Linux & Operating System Fundamentals',
            description:
              'Processes, systemd services, permissions, SSH hardening, and Bash scripting.',
            prerequisites: ['devops-networking'],
            skills: ['Linux CLI mastery', 'Process & disk management', 'Shell automation'],
            tools: ['Ubuntu Linux', 'Bash', 'systemd', 'ufw'],
            practicalExercises: [
              'Write a Bash backup and log-rotation script scheduled via systemd timer.',
            ],
            learningObjectives: [
              'Administer Linux hosts securely and automate routine operations.',
            ],
            estimatedHours: 16,
          },
        ],
      },
      {
        level: 2,
        title: 'Level 2: Core technical concepts',
        summary:
          'Cloud architecture, AWS/Azure/GCP core services, and containerization foundations.',
        estimatedHours: 30,
        projectMilestone: 'Deploy a multi-tier app into a cloud VPC with least-privilege IAM.',
        topics: [
          {
            id: 'devops-cloud-concepts',
            conceptId: 'concept-devops-cloud',
            title: 'Cloud Computing & Multi-Cloud Fundamentals',
            description:
              'IaaS/PaaS/SaaS, IAM least privilege, VPC networking, compute, and object storage on AWS/Azure/GCP.',
            prerequisites: ['devops-linux'],
            skills: ['IAM policy design', 'VPC & subnet design', 'Cloud storage & compute'],
            tools: ['AWS CLI', 'Azure CLI / gcloud', 'IAM'],
            practicalExercises: [
              'Create a private/public VPC topology with least-privilege service roles.',
            ],
            learningObjectives: [
              'Architect resilient, isolated cloud environments across providers.',
            ],
            estimatedHours: 18,
          },
          {
            id: 'devops-virtualization',
            conceptId: 'concept-devops-virt',
            title: 'Virtualization & Containers',
            description:
              'VMs vs containers, Linux namespaces/cgroups, container images, and registries.',
            prerequisites: ['devops-cloud-concepts'],
            skills: ['Container isolation', 'Image layering', 'Registry management'],
            tools: ['Docker Engine', 'containerd', 'QEMU / VirtualBox'],
            practicalExercises: [
              'Compare VM resource footprint against multi-stage Alpine containers.',
            ],
            learningObjectives: [
              'Package applications into minimal, reproducible container images.',
            ],
            estimatedHours: 12,
          },
        ],
      },
      {
        level: 3,
        title: 'Level 3: Intermediate concepts and practical implementation',
        summary: 'Docker, Kubernetes orchestration, and automated CI/CD pipelines.',
        estimatedHours: 32,
        projectMilestone: 'Run a multi-service app on Kubernetes updated automatically by CI/CD.',
        topics: [
          {
            id: 'devops-docker-k8s',
            conceptId: 'concept-devops-k8s',
            title: 'Docker & Kubernetes Orchestration',
            description:
              'Docker Compose, K8s Pods, Deployments, Services, Ingress, ConfigMaps, and HPA.',
            prerequisites: ['devops-virtualization'],
            skills: ['Multi-stage Dockerfiles', 'Kubernetes manifests', 'Rolling deployments'],
            tools: ['Docker', 'Kubernetes', 'kubectl', 'Helm', 'kind'],
            practicalExercises: [
              'Deploy an API, Redis, and web frontend on Kubernetes with readiness probes and HPA.',
            ],
            learningObjectives: [
              'Operate self-healing, horizontally scaled containerized workloads.',
            ],
            estimatedHours: 18,
          },
          {
            id: 'devops-cicd',
            conceptId: 'concept-devops-cicd',
            title: 'CI/CD Pipelines & Artifact Promotion',
            description:
              'Automated build/test/scan gates, semantic tagging, staging promotion, and blue/green rollbacks.',
            prerequisites: ['devops-docker-k8s'],
            skills: ['Pipeline authoring', 'Artifact signing', 'Zero-downtime release'],
            tools: ['GitHub Actions', 'Trivy', 'Docker Hub / GHCR'],
            practicalExercises: [
              'Build a GitHub Actions pipeline with lint, tests, vulnerability scan, and staging deploy.',
            ],
            learningObjectives: ['Automate safe software delivery from commit to production.'],
            estimatedHours: 14,
          },
        ],
      },
      {
        level: 4,
        title: 'Level 4: Advanced concepts and industry tools',
        summary: 'Infrastructure as Code (Terraform/Ansible), observability, security, and FinOps.',
        estimatedHours: 30,
        projectMilestone:
          'Provision cloud infra with Terraform and wire Prometheus/Grafana alerts.',
        topics: [
          {
            id: 'devops-iac-terraform',
            conceptId: 'concept-devops-iac',
            title: 'Infrastructure as Code, Terraform & Configuration Management',
            description:
              'Declarative state, reusable Terraform modules, remote state locking, and Ansible playbooks.',
            prerequisites: ['devops-cicd'],
            skills: ['Terraform modules', 'Remote state management', 'Ansible automation'],
            tools: ['Terraform', 'Ansible', 'S3 / State Locking'],
            practicalExercises: [
              'Provision a VPC, managed database, and container cluster using modular Terraform.',
            ],
            learningObjectives: ['Eliminate manual console drift with versioned IaC workflows.'],
            estimatedHours: 15,
          },
          {
            id: 'devops-observability-sec',
            conceptId: 'concept-devops-obs',
            title: 'Monitoring, Observability, Cloud Security & FinOps',
            description:
              'Metrics, structured logs, OpenTelemetry traces, SLO alerting, secrets managers, and cost optimization.',
            prerequisites: ['devops-iac-terraform'],
            skills: ['SLI/SLO dashboards', 'Centralized logging', 'FinOps & cloud hardening'],
            tools: ['Prometheus', 'Grafana', 'OpenTelemetry', 'AWS Secrets Manager'],
            practicalExercises: [
              'Configure latency/error-rate SLO alerts and right-size cluster autoscaling budgets.',
            ],
            learningObjectives: [
              'Detect incidents early while enforcing security and cloud budgets.',
            ],
            estimatedHours: 15,
          },
        ],
      },
      {
        level: 5,
        title: 'Level 5: Industry-level projects and real-world problem solving',
        summary: 'Production deployment architecture, chaos/rollback drills, and DevOps capstones.',
        estimatedHours: 24,
        projectMilestone: 'Execute a production promotion and verified disaster-recovery drill.',
        topics: [
          {
            id: 'devops-capstone',
            conceptId: 'concept-devops-capstone',
            title: 'Production Deployment & Real-World DevOps Projects',
            description:
              'End-to-end IaC, Kubernetes, CI/CD, observability, backup restore, and incident postmortems.',
            prerequisites: ['devops-observability-sec'],
            skills: ['Production readiness', 'Disaster recovery', 'Incident runbooks'],
            tools: ['Terraform', 'Kubernetes', 'GitHub Actions', 'Grafana'],
            practicalExercises: [
              'Run a full staging-to-production release, simulated failure, and automated rollback.',
            ],
            learningObjectives: ['Operate production cloud platforms with SRE-grade reliability.'],
            estimatedHours: 24,
          },
        ],
      },
    ],
  },
  {
    specializationId: 'spec-cs-cybersecurity',
    streamId: 'stream-computer-science',
    name: 'Cybersecurity',
    shortDescription:
      'Defend networks, web apps, and cloud workloads through ethical security testing in authorized labs and controlled environments.',
    importantTechnologies: [
      'Linux & Windows Admin',
      'Python & Bash',
      'Wireshark & Nmap (Lab)',
      'OWASP ZAP / Burp (Lab)',
      'OpenSSL & PKI',
      'SIEM & Splunk / Wazuh',
      'Docker Sandbox Labs',
      'Cloud IAM & Zero Trust',
    ],
    careerOpportunities: [
      'Security Operations (SOC) Analyst',
      'Application Security (AppSec) Engineer',
      'Penetration Tester / Ethical Hacker',
      'Cloud Security Engineer',
    ],
    totalEstimatedHours: 152,
    capstoneProjects: [
      'Authorized Lab Web & API Vulnerability Assessment (OWASP Top 10) with Remediation Patches',
      'SOC Incident Detection, Log Forensics & Cloud Hardening Playbook in Controlled Sandbox',
    ],
    levels: [
      {
        level: 1,
        title: 'Level 1: Fundamentals and prerequisites',
        summary: 'Networking, Linux/Windows internals, and security scripting in isolated labs.',
        estimatedHours: 30,
        projectMilestone: 'Build a controlled virtual lab and automate log parsing with Python.',
        topics: [
          {
            id: 'sec-networking',
            conceptId: 'concept-sec-net',
            title: 'Computer Networking Fundamentals',
            description:
              'TCP/UDP, ARP, DNS, HTTP/TLS, ports, and packet inspection in an isolated lab.',
            prerequisites: [],
            skills: ['Packet analysis', 'Protocol fundamentals', 'Traffic baseline profiling'],
            tools: ['Wireshark (Authorized Lab)', 'tcpdump', 'Netcat'],
            practicalExercises: [
              'In an authorized local lab VM, capture and inspect DNS, HTTP, and TLS handshakes.',
            ],
            learningObjectives: [
              'Read packet captures to distinguish normal vs anomalous traffic.',
            ],
            estimatedHours: 10,
          },
          {
            id: 'sec-os-admin',
            conceptId: 'concept-sec-os',
            title: 'Linux & Windows Fundamentals',
            description:
              'File permissions, Registry/Active Directory basics, PAM, Event Viewer, and OS hardening.',
            prerequisites: ['sec-networking'],
            skills: ['OS privilege boundaries', 'Service hardening', 'Audit log review'],
            tools: ['Ubuntu Linux', 'Windows VM Lab', 'PowerShell', 'journalctl'],
            practicalExercises: [
              'Harden SSH, user sudoers, and Windows firewall policies in a controlled VM lab.',
            ],
            learningObjectives: [
              'Lock down host operating systems and locate security audit trails.',
            ],
            estimatedHours: 10,
          },
          {
            id: 'sec-scripting',
            conceptId: 'concept-sec-script',
            title: 'Programming & Security Scripting',
            description:
              'Python and Bash automation for log parsing, hash verification, and security checks.',
            prerequisites: ['sec-os-admin'],
            skills: ['Log parsing', 'HTTP API scripting', 'Automated compliance checks'],
            tools: ['Python 3', 'Bash', 'pytest'],
            practicalExercises: [
              'Write a Python script in your sandbox to flag brute-force patterns in auth logs.',
            ],
            learningObjectives: ['Automate repetitive defensive and assessment workflows safely.'],
            estimatedHours: 10,
          },
        ],
      },
      {
        level: 2,
        title: 'Level 2: Core technical concepts',
        summary:
          'Applied cryptography, network defense, and authentication/authorization security.',
        estimatedHours: 30,
        projectMilestone: 'Audit TLS certificates, firewall rules, and JWT/OAuth2 flows in a lab.',
        topics: [
          {
            id: 'sec-crypto',
            conceptId: 'concept-sec-crypto',
            title: 'Cryptography Fundamentals',
            description:
              'Symmetric/asymmetric encryption, SHA-256 hashing, Argon2, TLS, and PKI certificates.',
            prerequisites: ['sec-scripting'],
            skills: ['Hashing vs encryption', 'TLS & PKI validation', 'Key management hygiene'],
            tools: ['OpenSSL', 'Python cryptography'],
            practicalExercises: [
              'Generate a local lab CA and verify TLS certificate chains using OpenSSL.',
            ],
            learningObjectives: [
              'Select proper cryptographic primitives and avoid weak algorithms.',
            ],
            estimatedHours: 10,
          },
          {
            id: 'sec-network-sec',
            conceptId: 'concept-sec-netsec',
            title: 'Network Security & Defense',
            description:
              'Firewalls, network segmentation, VPNs, IDS/IPS rules, and port-scan detection in lab.',
            prerequisites: ['sec-crypto'],
            skills: ['Firewall policy design', 'Network segmentation', 'Intrusion detection'],
            tools: ['Suricata (Lab)', 'Nmap (Authorized Lab)', 'iptables / nftables'],
            practicalExercises: [
              'Run authorized Nmap scans against your isolated lab subnet and write Suricata alerts.',
            ],
            learningObjectives: [
              'Design segmented networks that detect and contain lateral movement.',
            ],
            estimatedHours: 10,
          },
          {
            id: 'sec-auth-iam',
            conceptId: 'concept-sec-auth',
            title: 'Authentication & Authorization Security',
            description:
              'OAuth 2.0, OIDC, JWT pitfalls, MFA, RBAC/ABAC, and session cookie hardening.',
            prerequisites: ['sec-crypto'],
            skills: ['Secure session design', 'RBAC verification', 'OAuth2 threat modeling'],
            tools: ['JWT.io (offline)', 'Express / Zod', 'FIDO2 / TOTP'],
            practicalExercises: [
              'Identify and fix broken object-level authorization (IDOR) in a controlled lab API.',
            ],
            learningObjectives: ['Prevent privilege escalation and session hijacking flaws.'],
            estimatedHours: 10,
          },
        ],
      },
      {
        level: 3,
        title: 'Level 3: Intermediate concepts and practical implementation',
        summary: 'Web application security, OWASP Top 10, and authorized vulnerability assessment.',
        estimatedHours: 34,
        projectMilestone: 'Complete an authorized OWASP Top 10 lab audit and patch all findings.',
        topics: [
          {
            id: 'sec-webapp-owasp',
            conceptId: 'concept-sec-owasp',
            title: 'Web Application Security & OWASP Top 10',
            description:
              'Injection, XSS, CSRF, SSRF, broken access control, and secure coding mitigations.',
            prerequisites: ['sec-auth-iam'],
            skills: ['OWASP Top 10 remediation', 'CSP & input validation', 'Secure code review'],
            tools: ['OWASP Juice Shop (Local Lab)', 'OWASP ZAP (Authorized Lab)'],
            practicalExercises: [
              'Reproduce and patch XSS, SQL/NoSQL injection, and CSRF in a local Juice Shop lab.',
            ],
            learningObjectives: ['Detect and remediate the most critical web security flaws.'],
            estimatedHours: 18,
          },
          {
            id: 'sec-pentest-methodology',
            conceptId: 'concept-sec-vapt',
            title: 'Vulnerability Assessment & Penetration Testing (Authorized Labs)',
            description:
              'Scoping, rules of engagement, enumeration, vulnerability validation, and reporting.',
            prerequisites: ['sec-network-sec', 'sec-webapp-owasp'],
            skills: ['Authorized scoping', 'Risk prioritization (CVSS)', 'Actionable reporting'],
            tools: ['Burp Suite Community (Lab)', 'Nikto / Trivy (Lab)'],
            practicalExercises: [
              'Conduct a scoped assessment on an authorized Docker target and write an executive report.',
            ],
            learningObjectives: [
              'Follow ethical, legal VAPT workflows strictly inside authorized scopes.',
            ],
            estimatedHours: 16,
          },
        ],
      },
      {
        level: 4,
        title: 'Level 4: Advanced concepts and industry tools',
        summary:
          'Security operations (SOC), incident response, digital forensics, and cloud security.',
        estimatedHours: 34,
        projectMilestone: 'Investigate a simulated breach in a controlled SIEM & forensics lab.',
        topics: [
          {
            id: 'sec-soc-ir',
            conceptId: 'concept-sec-soc',
            title: 'Security Operations & Incident Response',
            description:
              'SIEM correlation, MITRE ATT&CK mapping, containment, eradication, and recovery.',
            prerequisites: ['sec-pentest-methodology'],
            skills: ['SIEM alert triage', 'Incident playbooks', 'Threat hunting'],
            tools: ['Wazuh / Elastic SIEM (Lab)', 'MITRE ATT&CK'],
            practicalExercises: [
              'Triage simulated credential-stuffing and malware alerts in a local SIEM lab.',
            ],
            learningObjectives: [
              'Respond rapidly to security incidents with structured playbooks.',
            ],
            estimatedHours: 12,
          },
          {
            id: 'sec-forensics',
            conceptId: 'concept-sec-forensics',
            title: 'Digital Forensics Fundamentals',
            description:
              'Chain of custody, disk/memory artifact acquisition, and timeline reconstruction in lab.',
            prerequisites: ['sec-soc-ir'],
            skills: ['Evidence integrity', 'Memory & log forensics', 'Timeline analysis'],
            tools: ['Volatility (Lab)', 'Autopsy (Lab)', 'sha256sum'],
            practicalExercises: [
              'Analyze a provided lab memory image to trace a simulated attacker process.',
            ],
            learningObjectives: ['Preserve forensic evidence and reconstruct incident timelines.'],
            estimatedHours: 10,
          },
          {
            id: 'sec-cloud-sec',
            conceptId: 'concept-sec-cloud',
            title: 'Cloud Security & Zero-Trust Architecture',
            description:
              'Cloud IAM posture, container scanning, secrets rotation, and zero-trust policies.',
            prerequisites: ['sec-soc-ir'],
            skills: ['CSPM auditing', 'Container image hardening', 'Zero-trust networking'],
            tools: ['Trivy', 'Checkov', 'Cloud IAM'],
            practicalExercises: [
              'Scan Terraform and Dockerfiles with Checkov/Trivy and remediate misconfigurations.',
            ],
            learningObjectives: ['Secure cloud-native workloads before and after deployment.'],
            estimatedHours: 12,
          },
        ],
      },
      {
        level: 5,
        title: 'Level 5: Industry-level projects and real-world problem solving',
        summary:
          'Ethical hacking exercises in authorized sandboxes and full-scope security capstones.',
        estimatedHours: 24,
        projectMilestone: 'Deliver a full-scope authorized lab audit, patches, and SOC runbook.',
        topics: [
          {
            id: 'sec-capstone',
            conceptId: 'concept-sec-capstone',
            title: 'Ethical Hacking & Practical Security Projects (Authorized Labs)',
            description:
              'End-to-end red/blue team simulation in controlled sandbox labs with remediation and detection rules.',
            prerequisites: ['sec-forensics', 'sec-cloud-sec'],
            skills: [
              'Purple-team collaboration',
              'Remediation verification',
              'Executive reporting',
            ],
            tools: ['Docker Security Lab', 'OWASP ZAP', 'Wazuh', 'Trivy'],
            practicalExercises: [
              'Execute an authorized sandbox audit, ship code patches, and verify SIEM detection.',
            ],
            learningObjectives: [
              'Demonstrate ethical, job-ready defensive and offensive security skills.',
            ],
            estimatedHours: 24,
          },
        ],
      },
    ],
  },
];

export function findCsSyllabusById(specializationId: string): SpecializationSyllabus | undefined {
  return CS_SPECIALIZATION_SYLLABUSES.find((s) => s.specializationId === specializationId);
}
