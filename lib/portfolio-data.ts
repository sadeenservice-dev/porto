export type ProjectFilterKey = 'all' | 'saas' | 'ecommerce' | 'web' | 'other';

export interface PortfolioProject {
  id: string;
  index: string;
  name: string;
  category: string;
  filterKey: Exclude<ProjectFilterKey, 'all'>;
  description: string;
  technologies?: string[];
  status?: 'In Development' | 'Completed';
  liveUrl?: string;
  githubUrl?: string;
  focusAreas: string[];
}

export interface SkillGroup {
  id: string;
  title: string;
  subtitle: string;
  skills: string[];
}

export interface ApproachStep {
  number: string;
  title: string;
  description: string;
}

export interface ServiceItem {
  number: string;
  title: string;
  summary: string;
  relatedSkills: string[];
}

export const PERSONAL_INFO = {
  firstName: 'Eslam',
  lastName: 'Eldeep',
  fullName: 'Eslam Eldeep',
  title: 'Full-Stack Developer & SaaS Builder',
  location: 'Worldwide / Remote',
  availability: 'Available for Freelance',
  targetAudience: 'International Startups',
  introduction:
    'I build SaaS products and web apps from the ground up, handling both the product side and the code behind it.',
  portraitPath:
    '/assets/aistudio/WhatsApp_Image_2026-09-02_at_10.01.21_PM__2__b1c2a243.jpeg',
} as const;

export const WORKING_APPROACH = {
  heading: 'How I Work',
} as const;

export const ABOUT_CONTENT = {
  label: 'About Me',
  heading: 'A Little About Me',
  paragraphs: [
    "I'm Eslam, a Full-Stack Developer and SaaS Builder. I enjoy turning ideas into real products, figuring out how things should work, and building them from the ground up.",
    "I care about the little details just as much as the bigger picture. For me, good development isn't just about writing code. It's about making something people actually enjoy using.",
    "I build with AI in the loop, which is how one developer ships products at this size. Every line that goes out is one I have read, tested and can explain, so the speed shows up in the product, not in the handover.",
  ],
  philosophy:
    'I like building things that solve real problems. I care about how a product works, how it feels to use, and how everything fits together.',
} as const;

export const PROJECTS: readonly PortfolioProject[] = [
  {
    id: 'luma',
    index: '01',
    name: 'Luma',
    category: 'SaaS / Full-Stack Development',
    filterKey: 'saas',
    description:
      'A planning workspace that turns a long-term goal into small steps for today and shows progress across the year. Live in production with real accounts, a database and an AI assistant.',
    technologies: ['Next.js', 'TypeScript', 'Supabase', 'Clerk'],
    status: 'In Development',
    liveUrl: 'https://luma-luma-be42.vercel.app',
    focusAreas: [
      'Turns each goal into daily steps instead of a separate backlog',
      'Email and Google sign-in, with every account seeing only its own data',
      'An assistant that works on the plan inside the app',
    ],
  },
  {
    id: 'alba-coffee',
    index: '02',
    name: 'Alba Coffee',
    category: 'Café Operations / Four Surfaces',
    filterKey: 'saas',
    description:
      'A café system in four connected surfaces: cashier POS, barista display, guest QR ordering and manager admin, all reading and writing one shared store.',
    technologies: ['React', 'TypeScript', 'Vite', 'Tailwind CSS'],
    status: 'Completed',
    liveUrl: 'https://caffe-gamma.vercel.app',
    githubUrl: 'https://github.com/sadeenservice-dev/caffe',
    focusAreas: [
      'One order visible on all four surfaces without re-entry',
      'Guest QR orders merge into the table\'s open check',
      'Ingredient depletion, waste logging and shift cash reconciliation',
    ],
  },
  {
    id: 'orbia-store',
    index: '03',
    name: 'ORBIA',
    category: 'E-commerce / Full-Stack',
    filterKey: 'ecommerce',
    description:
      'A concept headphone storefront with the commerce backend behind it: catalog, variants, cart, checkout, orders, and a one-click demo admin sandbox.',
    technologies: ['React', 'TypeScript', 'Express', 'Prisma', 'PostgreSQL'],
    status: 'Completed',
    liveUrl: 'https://store-two-rose.vercel.app',
    githubUrl: 'https://github.com/sadeenservice-dev/store',
    focusAreas: [
      'Multi-tenant data model, so every demo sandbox is isolated',
      'Integer-cent pricing, stock reservation and idempotent webhooks',
      'A demo admin a visitor can open without signing up',
    ],
  },
  {
    id: 'luma-web',
    index: '04',
    name: 'Luma Web',
    category: 'Marketing Site / Frontend',
    filterKey: 'web',
    description:
      'The public landing page for Luma: hero, product mockup, year-in-view feature sections, an investor section with unit economics, and an FAQ.',
    technologies: ['HTML', 'CSS', 'JavaScript', 'Vite'],
    status: 'Completed',
    liveUrl: 'https://luma-web-steel.vercel.app',
    githubUrl: 'https://github.com/sadeenservice-dev/luma-web',
    focusAreas: [
      'Hand-written CSS design system, no UI framework',
      'Investor numbers and product pitch on the same page',
      'Reads cleanly from 390px up, with reduced-motion support',
    ],
  },
];

export const SKILL_GROUPS: readonly SkillGroup[] = [
  {
    id: 'frontend',
    title: 'Frontend Development',
    subtitle: 'UI & web apps',
    skills: ['JavaScript', 'TypeScript', 'React', 'Next.js', 'Tailwind CSS'],
  },
  {
    id: 'backend',
    title: 'Backend Development',
    subtitle: 'APIs & server logic',
    skills: ['Node.js', 'Python', 'REST APIs'],
  },
  {
    id: 'database',
    title: 'Database',
    subtitle: 'Data & storage',
    skills: ['Supabase', 'PostgreSQL'],
  },
  {
    id: 'auth-tools',
    title: 'Authentication & Tools',
    subtitle: 'Auth & workflow',
    skills: ['Clerk', 'Git', 'GitHub'],
  },
];

export const APPROACH_STEPS: readonly ApproachStep[] = [
  {
    number: '01',
    title: 'Get the Idea',
    description:
      "Every project starts with an idea. I take the time to understand what we're trying to build and why.",
  },
  {
    number: '02',
    title: 'Figure Things Out',
    description:
      'I work out the features, structure, and tools that make sense for the project.',
  },
  {
    number: '03',
    title: 'Make It Feel Right',
    description:
      "I focus on creating an experience that's simple, clear, and enjoyable to use.",
  },
  {
    number: '04',
    title: 'Bring It to Life',
    description:
      'I build the frontend and backend, making sure everything works together.',
  },
  {
    number: '05',
    title: 'Make It Better',
    description:
      'I test, fix, and improve things until the product feels right.',
  },
];

export const SERVICES: readonly ServiceItem[] = [
  {
    number: '01',
    title: 'SaaS Development',
    summary:
      'Building SaaS products from an early idea to a working app, including the interface, database, and user accounts.',
    relatedSkills: ['Next.js', 'TypeScript', 'Supabase', 'Clerk'],
  },
  {
    number: '02',
    title: 'Full-Stack Web Development',
    summary:
      'Creating fast, clean web apps where the frontend and backend work smoothly together.',
    relatedSkills: ['React', 'Next.js', 'Tailwind CSS', 'Node.js'],
  },
  {
    number: '03',
    title: 'Backend Development',
    summary:
      'Setting up APIs, server logic, and databases that keep your app fast and reliable.',
    relatedSkills: ['Node.js', 'Python', 'REST APIs', 'PostgreSQL'],
  },
];

export const PROJECT_FILTERS: readonly {
  key: ProjectFilterKey;
  label: string;
}[] = [
  { key: 'all', label: 'All' },
  { key: 'saas', label: 'SaaS' },
  { key: 'ecommerce', label: 'E-commerce' },
];

export const PROJECT_STAGES = [
  'Just an idea',
  'Ready to plan and design',
  'Already building',
] as const;

export type ProjectStage = (typeof PROJECT_STAGES)[number];

export function filterProjectsByCategory(
  projects: readonly PortfolioProject[],
  filter: ProjectFilterKey
): PortfolioProject[] {
  if (filter === 'all') {
    return [...projects];
  }
  return projects.filter((project) => project.filterKey === filter);
}

export function getTotalSkillCount(groups: readonly SkillGroup[]): number {
  return groups.reduce((total, group) => total + group.skills.length, 0);
}

export interface ScopeBriefInput {
  service: string;
  stage: ProjectStage;
  projectNotes: string;
}

export function buildScopeSummary(input: ScopeBriefInput): string {
  const cleanedNotes = input.projectNotes.trim();
  const lines = [
    `Project Note for ${PERSONAL_INFO.fullName}`,
    `Looking for: ${input.service}`,
    `Current stage: ${input.stage}`,
    `Availability: ${PERSONAL_INFO.availability} (${PERSONAL_INFO.location})`,
  ];

  if (cleanedNotes.length > 0) {
    lines.push(`Details: ${cleanedNotes}`);
  } else {
    lines.push('Details: Would like to chat about the idea and next steps.');
  }

  return lines.join('\n');
}
