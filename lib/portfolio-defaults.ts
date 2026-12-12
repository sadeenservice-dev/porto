import {
  ABOUT_CONTENT,
  APPROACH_STEPS,
  PERSONAL_INFO,
  PROJECTS,
  SERVICES,
  SKILL_GROUPS,
  WORKING_APPROACH,
} from './portfolio-data';
import type {
  CmsProjectItem,
  PortfolioDocumentData,
  SkillCategory,
  SkillItem,
} from './portfolio-types';

const GROUP_TO_CATEGORY: Record<string, SkillCategory> = {
  frontend: 'Frontend',
  backend: 'Backend',
  database: 'Database',
  'auth-tools': 'Tools',
};

export function createDefaultPortfolioDocument(
  stateKey: 'published' | 'draft' = 'published'
): PortfolioDocumentData {
  const skills: SkillItem[] = [];
  let order = 0;

  for (const group of SKILL_GROUPS) {
    const category = GROUP_TO_CATEGORY[group.id] ?? 'Tools';
    for (const skillName of group.skills) {
      skills.push({
        id: `skill-${order + 1}`,
        name: skillName,
        category,
        displayOrder: order,
        visible: true,
      });
      order += 1;
    }
  }

  return {
    stateKey,
    personalInfo: {
      fullName: PERSONAL_INFO.fullName,
      firstName: PERSONAL_INFO.firstName,
      lastName: PERSONAL_INFO.lastName,
      title: PERSONAL_INFO.title,
      introduction: PERSONAL_INFO.introduction,
      location: PERSONAL_INFO.location,
      availability: PERSONAL_INFO.availability,
      targetAudience: PERSONAL_INFO.targetAudience,
      profileImage: PERSONAL_INFO.portraitPath,
      resumeUrl: '',
    },
    hero: {
      greeting: "Hi, I'm",
      heading: PERSONAL_INFO.fullName,
      subheading: PERSONAL_INFO.title,
      supportingText: PERSONAL_INFO.introduction,
      availabilityLabel: PERSONAL_INFO.availability,
      editorialNote: 'I balance product thinking, design, and engineering.',
      portraitImage: PERSONAL_INFO.portraitPath,
      primaryCtaLabel: 'See My Projects',
      secondaryCtaLabel: 'Work Together',
    },
    about: {
      label: ABOUT_CONTENT.label,
      heading: ABOUT_CONTENT.heading,
      paragraphs: [...ABOUT_CONTENT.paragraphs],
      philosophy: ABOUT_CONTENT.philosophy,
      supportingContent: '',
    },
    workingApproach: {
      heading: WORKING_APPROACH.heading,
      steps: APPROACH_STEPS.map((step, index) => ({
        id: `step-${index + 1}`,
        number: step.number,
        title: step.title,
        description: step.description,
        displayOrder: index,
        visible: true,
      })),
    },
    skills,
    services: SERVICES.map((service, index) => ({
      id: `service-${index + 1}`,
      number: service.number,
      title: service.title,
      description: service.summary,
      relatedSkills: [...service.relatedSkills],
      displayOrder: index,
      visible: true,
    })),
    contactInfo: {
      email: '',
      githubUrl: '',
      linkedinUrl: '',
      otherLinks: [],
    },
    settings: {
      siteTitle: 'Eslam Eldeep — Full-Stack Developer & SaaS Builder',
      siteDescription:
        "I'm Eslam Eldeep, a Full-Stack Developer and SaaS Builder creating practical web apps and SaaS products.",
      seoTitle: 'Eslam Eldeep — Full-Stack Developer & SaaS Builder',
      seoDescription:
        "I'm Eslam Eldeep, a Full-Stack Developer and SaaS Builder creating practical web apps and SaaS products.",
      faviconUrl: '',
      ogImageUrl: PERSONAL_INFO.portraitPath,
      freelanceAvailable: true,
      footerText: PERSONAL_INFO.title,
      copyrightText: `© 2026 ${PERSONAL_INFO.fullName}. All rights reserved.`,
      sectionVisibility: {
        hero: true,
        skills: true,
        about: true,
        workingApproach: true,
        projects: true,
        services: true,
        availability: true,
        contact: true,
      },
    },
  };
}

export function createDefaultProjects(): CmsProjectItem[] {
  const projectDetailsBySlug: Record<
    string,
    Pick<
      CmsProjectItem,
      'fullDescription' | 'technicalDetails' | 'features' | 'story'
    >
  > = {
    luma: {
      fullDescription:
        "Luma is a personal organization platform I'm building to bring goals, plans, and daily routines into one calm, practical workspace. Instead of splitting tasks, long-term goals, and everyday schedules across disconnected apps, Luma keeps everything connected so people can actually follow through.",
      technicalDetails: {
        frontend: {
          technologies: ['Next.js', 'TypeScript', 'React', 'Tailwind CSS'],
          details:
            'Built with the Next.js App Router and modular React components focused on fast navigation, clear daily views, and responsive layouts across desktop and mobile.',
        },
        backend: {
          technologies: ['Next.js API Routes', 'TypeScript'],
          details:
            'Server-side handlers and validation keep goal progress, recurring routines, and user settings reliable and consistent.',
        },
        database: {
          technologies: ['Supabase', 'PostgreSQL'],
          details:
            'Relational data model connecting user goals, milestones, daily plans, and routines with row-level access boundaries.',
        },
        authentication: {
          technologies: ['Supabase Auth'],
          details:
            'Per-user authentication so each person manages their own private goals and schedules.',
        },
        additionalTools: {
          technologies: ['Git', 'GitHub'],
          details:
            'Structured version control and iterative releases as core features are refined.',
        },
      },
      features: [
        {
          id: 'luma-feat-1',
          title: 'Unified Goals & Daily Planning',
          description:
            'Connects long-term goals directly to daily actions so users always see what matters today.',
          imageUrl: '',
        },
        {
          id: 'luma-feat-2',
          title: 'Flexible Everyday Routines',
          description:
            'Adapts to real schedules rather than forcing rigid checklists that break after a busy day.',
          imageUrl: '',
        },
        {
          id: 'luma-feat-3',
          title: 'Clean, Distraction-Free Interface',
          description:
            'Designed to feel lightweight and straightforward so planning takes minutes instead of feeling like extra work.',
          imageUrl: '',
        },
      ],
      story: {
        whatItIs:
          'A web platform for organizing personal goals, weekly plans, and everyday routines in one place.',
        whyBuilt:
          'Most productivity apps either feel too basic to handle real goals or too complicated to use every day. I wanted to build something practical that fits real routines.',
        problemStatement:
          'People often keep long-term goals in notes, tasks in a to-do app, and routines in a calendar, making it hard to see how daily work connects to bigger plans.',
        targetUsers:
          'Individuals, builders, and busy professionals looking for a simple system to stay organized without complex setup.',
        objectives:
          'Make planning fast, keep the interface calm and clear, and build a reliable full-stack foundation ready to grow with real user feedback.',
        howItWorks:
          'Users define their key goals, break them into practical steps, and organize their day from a single focused view.',
        developmentProcess:
          'Started by mapping real daily planning habits, designing the core data structure around goals and routines, and iteratively building the interface and backend together.',
        technicalDecisions:
          'Chose Next.js and TypeScript for end-to-end type safety paired with Supabase and PostgreSQL for structured relational data and straightforward auth.',
        challengesAndSolutions:
          'Balancing flexibility with simplicity is tricky in planning tools. I kept the core flows opinionated and uncluttered so adding or adjusting a plan takes just a few seconds.',
      },
    },
    'ecommerce-website': {
      fullDescription:
        'An online shopping project focused on making product discovery, cart management, and checkout clean and straightforward. The priority is fast page loads, clear product presentation, and removing the clutter that usually slows shoppers down.',
      technicalDetails: {
        frontend: {
          technologies: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
          details:
            'Responsive storefront layout built around clean product grids, quick filtering, and clear cart feedback on both desktop and mobile.',
        },
        backend: {
          technologies: ['Node.js', 'REST APIs'],
          details:
            'Structured endpoints for catalog browsing, cart state, and order flow validation.',
        },
        database: {
          technologies: ['PostgreSQL'],
          details:
            'Relational catalog structure for products, categories, variants, and customer orders.',
        },
        authentication: {
          technologies: [],
          details: '',
        },
        additionalTools: {
          technologies: ['Git', 'GitHub'],
          details: '',
        },
      },
      features: [
        {
          id: 'ecom-feat-1',
          title: 'Clutter-Free Product Browsing',
          description:
            'Clean category filtering and clear product cards that keep pricing, imagery, and options easy to scan.',
          imageUrl: '',
        },
        {
          id: 'ecom-feat-2',
          title: 'Straightforward Cart & Checkout',
          description:
            'Smooth quantity updates, transparent order totals, and a focused checkout flow with minimal friction.',
          imageUrl: '',
        },
        {
          id: 'ecom-feat-3',
          title: 'Mobile-First Storefront Experience',
          description:
            'Designed so browsing products and completing an order feels just as comfortable on a phone as on desktop.',
          imageUrl: '',
        },
      ],
      story: {
        whatItIs:
          'A full-stack e-commerce web application designed for clean browsing and reliable order flows.',
        whyBuilt:
          'Many online stores overload shoppers with popups and confusing navigation. This project focuses on clarity, speed, and trust from the homepage to checkout.',
        problemStatement:
          'Slow product pages and cluttered checkout steps cause shoppers to abandon carts even when they want the product.',
        targetUsers:
          'Online shoppers and small brands looking for a clean, modern storefront experience.',
        objectives:
          'Deliver fast product browsing, clear cart interactions, and a maintainable full-stack architecture.',
        howItWorks:
          'Visitors browse or filter the catalog, inspect product details, add items to their cart, and move cleanly through checkout.',
        developmentProcess:
          'Designing the storefront user journey first, then building the product catalog data model, cart interactions, and responsive storefront pages.',
        technicalDecisions:
          'Using TypeScript across the frontend and API layer keeps product pricing, cart calculations, and order states predictable.',
        challengesAndSolutions:
          'Keeping product browsing responsive while handling variants and cart state cleanly required clear state separation between catalog data and active cart items.',
      },
    },
    'saas-management-system': {
      fullDescription:
        "A SaaS management platform I'm building to help teams keep everyday tasks, recurring workflows, and operations organized in one structured place. Built around practical daily usage instead of bloated dashboards.",
      technicalDetails: {
        frontend: {
          technologies: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
          details:
            'Structured dashboard workspace with clean tables, clear status indicators, and responsive navigation.',
        },
        backend: {
          technologies: ['Node.js', 'TypeScript', 'REST APIs'],
          details:
            'Role-aware API layer handling operational records, workflow status updates, and validation.',
        },
        database: {
          technologies: ['PostgreSQL', 'Supabase'],
          details:
            'Normalized workspace schema organizing accounts, recurring tasks, team workflows, and activity history.',
        },
        authentication: {
          technologies: ['Clerk'],
          details:
            'Workspace user accounts and role-based access boundaries.',
        },
        additionalTools: {
          technologies: ['Git', 'GitHub'],
          details: '',
        },
      },
      features: [
        {
          id: 'mgmt-feat-1',
          title: 'Clear Daily Operations View',
          description:
            'Brings active tasks, statuses, and priorities into a single readable workspace.',
          imageUrl: '',
        },
        {
          id: 'mgmt-feat-2',
          title: 'Repeatable Workflow Tracking',
          description:
            'Makes recurring operational checklists easy to follow so important steps are not missed.',
          imageUrl: '',
        },
        {
          id: 'mgmt-feat-3',
          title: 'Role-Structured Workspace',
          description:
            'Separates everyday operational views from administrative configuration cleanly.',
          imageUrl: '',
        },
      ],
      story: {
        whatItIs:
          'A web-based management system for organizing daily tasks, recurring processes, and team operations.',
        whyBuilt:
          'Small teams often rely on scattered spreadsheets and chat threads to run day-to-day operations. I wanted to build a cleaner, dedicated workspace for recurring work.',
        problemStatement:
          'When tasks and status updates live across spreadsheets and messages, teams lose track of what is done and what needs attention next.',
        targetUsers:
          'Small teams, operators, and founders managing recurring client or internal workflows.',
        objectives:
          'Make everyday operations easy to follow, reduce manual tracking overhead, and keep the system fast and predictable.',
        howItWorks:
          'Team members open their workspace, check active tasks and workflow stages, update progress, and keep records aligned in one place.',
        developmentProcess:
          'Focusing first on core workflow clarity and data modeling before expanding into deeper reporting and workspace management tools.',
        technicalDecisions:
          'Paired a relational PostgreSQL schema with typed API endpoints and role-scoped auth so team data stays organized and isolated.',
        challengesAndSolutions:
          'Designing operational screens that hold enough detail without feeling crowded required careful visual hierarchy and clear status groupings.',
      },
    },
  };

  return PROJECTS.map((project, index) => {
    const extra = projectDetailsBySlug[project.id];
    return {
      id: project.id,
      slug: project.id,
      name: project.name,
      category: project.category,
      filterKey: project.filterKey,
      shortDescription: project.description,
      fullDescription: extra?.fullDescription ?? project.description,
      technologies: project.technologies ? [...project.technologies] : [],
      focusAreas: [...project.focusAreas],
      thumbnailImage: '',
      coverImage: '',
      galleryImages: [],
      screenshots: [],
      liveUrl: '',
      liveDemoPublic: false,
      adminDemoUrl: '',
      adminDemoPublic: false,
      adminDemoNote: '',
      githubUrl: '',
      technicalDetails: extra?.technicalDetails ?? {
        frontend: { technologies: [], details: '' },
        backend: { technologies: [], details: '' },
        database: { technologies: [], details: '' },
        authentication: { technologies: [], details: '' },
        additionalTools: { technologies: [], details: '' },
      },
      features: extra?.features ?? [],
      story: extra?.story ?? {
        whatItIs: '',
        whyBuilt: '',
        problemStatement: '',
        targetUsers: '',
        objectives: '',
        howItWorks: '',
        developmentProcess: '',
        technicalDecisions: '',
        challengesAndSolutions: '',
      },
      status:
        project.status === 'In Development'
          ? 'In Development'
          : 'In Development',
      featured: index === 0,
      displayOrder: index,
      visible: true,
      published: true,
    };
  });
}
