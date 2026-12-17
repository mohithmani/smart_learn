export interface TopicDocumentationResource {
  title: string;
  description: string;
  websiteName: string;
  url: string;
}

export interface TopicYouTubeResource {
  title: string;
  channelOrSource: string;
  description: string;
  url: string;
  kind: 'video' | 'search';
  thumbnailUrl?: string;
}

export interface TopicLearningResources {
  documentation: TopicDocumentationResource[];
  youtube: TopicYouTubeResource[];
}

export const COURSE_TOPIC_RESOURCES: Record<string, TopicLearningResources> = {
  // LEVEL 1 – Fundamentals and Prerequisites
  'mern-html-css': {
    documentation: [
      {
        title: 'MDN HTML',
        description:
          'Official HTML elements, semantic markup, forms, and document structure reference.',
        websiteName: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTML',
      },
      {
        title: 'MDN CSS',
        description: 'Core CSS selectors, box model, typography, styling, and layout fundamentals.',
        websiteName: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/docs/Web/CSS',
      },
      {
        title: 'CSS Flexbox Guide',
        description:
          'Visual reference for 1D flexible box alignment, wrapping, and responsive spacing.',
        websiteName: 'CSS-Tricks',
        url: 'https://css-tricks.com/snippets/css/a-guide-to-flexbox/',
      },
      {
        title: 'CSS Grid Guide',
        description:
          'Complete visual guide to 2D CSS Grid tracks, areas, and responsive page layouts.',
        websiteName: 'CSS-Tricks',
        url: 'https://css-tricks.com/snippets/css/complete-guide-grid/',
      },
      {
        title: 'WCAG Accessibility Guidelines',
        description:
          'Web Content Accessibility Guidelines for semantic, keyboard, and screen-reader UI.',
        websiteName: 'W3C WAI',
        url: 'https://www.w3.org/WAI/standards-guidelines/wcag/',
      },
    ],
    youtube: [
      {
        title: 'Responsive HTML & CSS – Coder Coder',
        channelOrSource: 'Coder Coder',
        description: 'Full practical walkthrough on building responsive layouts with HTML and CSS.',
        url: 'https://www.youtube.com/watch?v=geRlpbhSwqM',
        kind: 'video',
        thumbnailUrl: 'https://i.ytimg.com/vi/geRlpbhSwqM/hqdefault.jpg',
      },
    ],
  },

  'mern-js-fundamentals': {
    documentation: [
      {
        title: 'MDN JavaScript Guide',
        description: 'Comprehensive guide to JavaScript syntax, functions, closures, and objects.',
        websiteName: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide',
      },
      {
        title: 'JavaScript.info',
        description:
          'Modern JavaScript tutorial covering core language mechanics and browser DOM APIs.',
        websiteName: 'JavaScript.info',
        url: 'https://javascript.info/',
      },
      {
        title: 'MDN Promises',
        description: 'Asynchronous control flow with Promises, chaining, and error handling.',
        websiteName: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises',
      },
      {
        title: 'JavaScript Modules',
        description: 'ES module import/export syntax and modular JavaScript architecture.',
        websiteName: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules',
      },
    ],
    youtube: [
      {
        title: 'Modern JavaScript ES6+ Full Course',
        channelOrSource: 'YouTube Topic Discovery',
        description:
          'Search YouTube for freeCodeCamp Modern JavaScript ES6+ full course tutorials.',
        url: 'https://www.youtube.com/results?search_query=freeCodeCamp+modern+JavaScript+ES6+full+course',
        kind: 'search',
      },
    ],
  },

  'mern-git-tooling': {
    documentation: [
      {
        title: 'Git Documentation',
        description: 'Official Git manual covering commits, branching, merging, and rebasing.',
        websiteName: 'Git SCM',
        url: 'https://git-scm.com/doc',
      },
      {
        title: 'GitHub Pull Requests',
        description: 'Collaborating with branches, code reviews, and pull requests on GitHub.',
        websiteName: 'GitHub Docs',
        url: 'https://docs.github.com/en/pull-requests',
      },
      {
        title: 'npm Workspaces',
        description: 'Managing multi-package monorepos and shared libraries with npm workspaces.',
        websiteName: 'npm Docs',
        url: 'https://docs.npmjs.com/cli/using-npm/workspaces',
      },
      {
        title: 'ESLint',
        description: 'Static code analysis rules for catching bugs and enforcing code quality.',
        websiteName: 'ESLint Docs',
        url: 'https://eslint.org/docs/latest/',
      },
      {
        title: 'Prettier',
        description: 'Opinionated code formatter for consistent formatting across teams.',
        websiteName: 'Prettier Docs',
        url: 'https://prettier.io/docs/',
      },
    ],
    youtube: [
      {
        title: 'Git, GitHub, Branching and Pull Requests',
        channelOrSource: 'YouTube Topic Discovery',
        description:
          'Search YouTube for freeCodeCamp Git & GitHub branching and pull request tutorials.',
        url: 'https://www.youtube.com/results?search_query=freeCodeCamp+Git+GitHub+branching+pull+requests+tutorial',
        kind: 'search',
      },
    ],
  },

  // LEVEL 2 – Core Technical Concepts
  'mern-typescript': {
    documentation: [
      {
        title: 'TypeScript Handbook',
        description: 'Official introduction to static types, interfaces, and TypeScript tooling.',
        websiteName: 'TypeScript Docs',
        url: 'https://www.typescriptlang.org/docs/handbook/intro.html',
      },
      {
        title: 'TypeScript Generics',
        description:
          'Writing reusable, type-safe functions, classes, and API wrappers with generics.',
        websiteName: 'TypeScript Docs',
        url: 'https://www.typescriptlang.org/docs/handbook/2/generics.html',
      },
      {
        title: 'TypeScript Narrowing',
        description: 'Type guards, discriminated unions, and runtime control-flow narrowing.',
        websiteName: 'TypeScript Docs',
        url: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html',
      },
      {
        title: 'Zod Documentation',
        description:
          'TypeScript-first schema validation and static type inference for APIs and forms.',
        websiteName: 'Zod',
        url: 'https://zod.dev/',
      },
    ],
    youtube: [
      {
        title: 'TypeScript Generics and Advanced Concepts',
        channelOrSource: 'YouTube Topic Discovery',
        description:
          'Search YouTube for freeCodeCamp TypeScript generics and discriminated unions courses.',
        url: 'https://www.youtube.com/results?search_query=freeCodeCamp+TypeScript+generics+discriminated+unions+full+course',
        kind: 'search',
      },
    ],
  },

  'mern-react': {
    documentation: [
      {
        title: 'React Documentation',
        description: 'Official React guide to components, props, state, hooks, and rendering.',
        websiteName: 'React.dev',
        url: 'https://react.dev/learn',
      },
      {
        title: 'React Router',
        description:
          'Declarative client-side routing, nested layouts, and URL parameters for React.',
        websiteName: 'React Router Docs',
        url: 'https://reactrouter.com/',
      },
      {
        title: 'TanStack Query',
        description: 'Server-state caching, background refetching, and mutations for React apps.',
        websiteName: 'TanStack Docs',
        url: 'https://tanstack.com/query/latest',
      },
      {
        title: 'Zustand',
        description: 'Lightweight client state management for React using clean hooks.',
        websiteName: 'Zustand Docs',
        url: 'https://zustand.docs.pmnd.rs/',
      },
    ],
    youtube: [
      {
        title: 'React.js Full Course',
        channelOrSource: 'YouTube Topic Discovery',
        description: 'Search YouTube for freeCodeCamp React.js hooks and state management courses.',
        url: 'https://www.youtube.com/results?search_query=freeCodeCamp+React+JS+full+course+hooks+state+management',
        kind: 'search',
      },
    ],
  },

  'mern-node-express': {
    documentation: [
      {
        title: 'Node.js Documentation',
        description:
          'Official Node.js learning guide covering runtime internals, async I/O, and modules.',
        websiteName: 'Node.js',
        url: 'https://nodejs.org/en/learn',
      },
      {
        title: 'Express.js Documentation',
        description: 'Core Express routing, request/response lifecycle, and backend API setup.',
        websiteName: 'Express.js',
        url: 'https://expressjs.com/',
      },
      {
        title: 'Express Middleware',
        description:
          'Writing and chaining Express middleware for auth, validation, and error handling.',
        websiteName: 'Express.js',
        url: 'https://expressjs.com/guide/using-middleware/',
      },
      {
        title: 'REST API Tutorial',
        description:
          'RESTful resource naming, HTTP methods, status codes, and API design principles.',
        websiteName: 'RESTfulAPI.net',
        url: 'https://restfulapi.net/',
      },
    ],
    youtube: [
      {
        title: 'Node.js and Express.js Full Course',
        channelOrSource: 'YouTube Topic Discovery',
        description:
          'Search YouTube for freeCodeCamp Node.js & Express REST API full course videos.',
        url: 'https://www.youtube.com/results?search_query=freeCodeCamp+Node.js+Express+REST+API+full+course',
        kind: 'search',
      },
    ],
  },

  // LEVEL 3 – Intermediate Concepts and Practical Implementation
  'mern-mongodb': {
    documentation: [
      {
        title: 'MongoDB University',
        description: 'Official MongoDB learning paths, labs, and developer fundamentals.',
        websiteName: 'MongoDB University',
        url: 'https://learn.mongodb.com/',
      },
      {
        title: 'MongoDB Data Modeling',
        description: 'Schema design patterns: embedding vs referencing for document databases.',
        websiteName: 'MongoDB Docs',
        url: 'https://www.mongodb.com/docs/manual/data-modeling/',
      },
      {
        title: 'MongoDB Indexes',
        description: 'Single-field, compound, and unique indexes for fast query execution.',
        websiteName: 'MongoDB Docs',
        url: 'https://www.mongodb.com/docs/manual/indexes/',
      },
      {
        title: 'MongoDB Aggregation',
        description: 'Aggregation pipelines for filtering, grouping, and transforming data.',
        websiteName: 'MongoDB Docs',
        url: 'https://www.mongodb.com/docs/manual/aggregation/',
      },
      {
        title: 'Mongoose Documentation',
        description: 'Object Data Modeling (ODM) schemas, validation, and queries for Node.js.',
        websiteName: 'Mongoose',
        url: 'https://mongoosejs.com/docs/',
      },
    ],
    youtube: [
      {
        title: 'MongoDB Tutorial – Net Ninja',
        channelOrSource: 'YouTube Topic Discovery',
        description: 'Search YouTube for Net Ninja Complete MongoDB tutorial playlist.',
        url: 'https://www.youtube.com/results?search_query=Net+Ninja+Complete+MongoDB+Tutorial',
        kind: 'search',
      },
    ],
  },

  'mern-auth-rest': {
    documentation: [
      {
        title: 'OWASP Authentication',
        description:
          'Industry-standard password hashing, session lifecycle, and auth security practices.',
        websiteName: 'OWASP Cheat Sheet',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html',
      },
      {
        title: 'OWASP REST Security',
        description:
          'Security controls for REST endpoints: access control, input validation, and headers.',
        websiteName: 'OWASP Cheat Sheet',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html',
      },
      {
        title: 'JWT Introduction',
        description: 'JSON Web Token structure (header, payload, signature) and verification flow.',
        websiteName: 'JWT.io',
        url: 'https://jwt.io/introduction',
      },
      {
        title: 'MDN HTTP Authentication',
        description: 'HTTP authentication schemes, Bearer tokens, and authorization headers.',
        websiteName: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Authentication',
      },
    ],
    youtube: [
      {
        title: 'Complete Authentication System – JWT, Refresh Tokens and Session Management',
        channelOrSource: 'Sheryians Coding School',
        description:
          'End-to-end authentication implementation with JWT, refresh tokens, and sessions.',
        url: 'https://www.youtube.com/watch?v=pkKn8q5AvsY',
        kind: 'video',
        thumbnailUrl: 'https://i.ytimg.com/vi/pkKn8q5AvsY/hqdefault.jpg',
      },
      {
        title: 'JWT Authentication and Refresh Tokens',
        channelOrSource: 'TomDoesTech',
        description: 'Practical Node.js JWT access and refresh token authentication walkthrough.',
        url: 'https://www.youtube.com/watch?v=XYjOteYbCMo',
        kind: 'video',
        thumbnailUrl: 'https://i.ytimg.com/vi/XYjOteYbCMo/hqdefault.jpg',
      },
    ],
  },

  'mern-fullstack-app': {
    documentation: [
      {
        title: 'React',
        description: 'Building interactive client-side interfaces connected to backend APIs.',
        websiteName: 'React.dev',
        url: 'https://react.dev/learn',
      },
      {
        title: 'Express',
        description: 'Building REST API servers and middleware layers in Node.js.',
        websiteName: 'Express.js',
        url: 'https://expressjs.com/',
      },
      {
        title: 'MongoDB Node.js Driver',
        description:
          'Official MongoDB Node.js driver docs for database connections and operations.',
        websiteName: 'MongoDB Docs',
        url: 'https://www.mongodb.com/docs/drivers/node/current/',
      },
      {
        title: 'Axios',
        description:
          'Promise-based HTTP client with interceptors for frontend-backend integration.',
        websiteName: 'Axios Docs',
        url: 'https://axios-http.com/docs/intro',
      },
    ],
    youtube: [
      {
        title: 'Complete MERN Stack Project Tutorials – Dave Gray',
        channelOrSource: 'YouTube Topic Discovery',
        description: 'Search YouTube for Dave Gray complete MERN stack project tutorials.',
        url: 'https://www.youtube.com/results?search_query=Dave+Gray+complete+MERN+stack+project+tutorial',
        kind: 'search',
      },
    ],
  },

  // LEVEL 4 – Advanced Concepts and Industry Tools
  'mern-security-perf': {
    documentation: [
      {
        title: 'OWASP Top 10',
        description: 'Most critical web application security risks and how to mitigate them.',
        websiteName: 'OWASP',
        url: 'https://owasp.org/www-project-top-ten/',
      },
      {
        title: 'Content Security Policy',
        description: 'Mitigating XSS and injection attacks with CSP directives.',
        websiteName: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP',
      },
      {
        title: 'CORS',
        description: 'Cross-Origin Resource Sharing headers and safe origin configuration.',
        websiteName: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS',
      },
      {
        title: 'CSRF Prevention',
        description: 'Defending state-changing endpoints against Cross-Site Request Forgery.',
        websiteName: 'OWASP Cheat Sheet',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html',
      },
      {
        title: 'Web Performance',
        description: 'Core Web Vitals, bundle optimization, caching, and fast rendering.',
        websiteName: 'web.dev',
        url: 'https://web.dev/learn/performance/',
      },
    ],
    youtube: [
      {
        title: 'Web Security – CSP, CORS and CSRF',
        channelOrSource: 'YouTube Topic Discovery',
        description:
          'Search YouTube for Web Security OWASP, CSP, CORS, and CSRF Node.js tutorials.',
        url: 'https://www.youtube.com/results?search_query=Web+Security+OWASP+CSP+CORS+CSRF+Node.js+tutorial',
        kind: 'search',
      },
    ],
  },

  'mern-testing-cicd': {
    documentation: [
      {
        title: 'Vitest',
        description:
          'Fast unit and integration testing framework for TypeScript, React, and Node.js.',
        websiteName: 'Vitest Docs',
        url: 'https://vitest.dev/guide/',
      },
      {
        title: 'Supertest',
        description: 'HTTP assertions library for testing Express REST API endpoints.',
        websiteName: 'GitHub / Supertest',
        url: 'https://github.com/ladjs/supertest',
      },
      {
        title: 'Docker',
        description:
          'Containerizing full-stack services for consistent dev and production environments.',
        websiteName: 'Docker Docs',
        url: 'https://docs.docker.com/',
      },
      {
        title: 'Docker Multi-stage Builds',
        description:
          'Optimizing production Docker images with smaller multi-stage build pipelines.',
        websiteName: 'Docker Docs',
        url: 'https://docs.docker.com/build/building/multi-stage/',
      },
      {
        title: 'GitHub Actions',
        description: 'Automating lint, test, build, and deployment workflows in CI/CD.',
        websiteName: 'GitHub Docs',
        url: 'https://docs.github.com/en/actions',
      },
    ],
    youtube: [
      {
        title: 'GitHub Actions CI/CD with Docker – TechWorld with Nana',
        channelOrSource: 'YouTube Topic Discovery',
        description:
          'Search YouTube for TechWorld with Nana GitHub Actions & Docker CI/CD tutorials.',
        url: 'https://www.youtube.com/results?search_query=TechWorld+with+Nana+GitHub+Actions+Docker+CI+CD',
        kind: 'search',
      },
    ],
  },

  // LEVEL 5 – Industry-Level Projects and Real-World Problem Solving
  'mern-capstone': {
    documentation: [
      {
        title: 'MongoDB Architecture',
        description: 'Production MongoDB replication, sharding, and storage engine architecture.',
        websiteName: 'MongoDB Docs',
        url: 'https://www.mongodb.com/docs/manual/architecture/',
      },
      {
        title: 'React',
        description: 'Production React patterns for scalable full-stack applications.',
        websiteName: 'React.dev',
        url: 'https://react.dev/learn',
      },
      {
        title: 'Express',
        description: 'Production Express backend best practices, routing, and error handling.',
        websiteName: 'Express.js',
        url: 'https://expressjs.com/',
      },
      {
        title: 'Docker',
        description: 'Packaging and running production full-stack containers.',
        websiteName: 'Docker Docs',
        url: 'https://docs.docker.com/',
      },
      {
        title: 'OpenTelemetry',
        description: 'Distributed tracing, metrics, and observability for production services.',
        websiteName: 'OpenTelemetry Docs',
        url: 'https://opentelemetry.io/docs/',
      },
    ],
    youtube: [
      {
        title: 'Production-Level MERN SaaS Project',
        channelOrSource: 'YouTube Topic Discovery',
        description: 'Search YouTube for production-level MERN stack SaaS project tutorials.',
        url: 'https://www.youtube.com/results?search_query=MERN+Stack+SaaS+production+level+project+tutorial',
        kind: 'search',
      },
    ],
  },
};
