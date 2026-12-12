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
      email: 'sadeenservice@gmail.com',
      githubUrl: 'https://github.com/sadeenservice-dev',
      linkedinUrl: '',
      otherLinks: [
        {
          id: 'whatsapp',
          label: 'WhatsApp',
          url: 'https://wa.me/201033379994',
        },
      ],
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
        'Luma is a personal planning workspace I am building: it takes a long-term goal, breaks it into steps small enough to finish today, and shows progress across weeks and months so slow drift is visible early. It is a full-stack product rather than a prototype: real accounts, a relational database, an assistant, and a deployment with health checks.',
      technicalDetails: {
        frontend: {
          technologies: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
          details:
            'Next.js App Router with separate routes for today, plans, goals, the dashboard and the assistant, built from modular React components and one shared design system.',
        },
        backend: {
          technologies: ['Next.js Route Handlers', 'TypeScript'],
          details:
            'Server-side handlers for plans, goals and account data, plus webhook endpoints for Clerk and Resend that verify their signatures before accepting a request.',
        },
        database: {
          technologies: ['Supabase', 'PostgreSQL'],
          details:
            'Relational model for users, goals, plans and daily steps, with row-level security so an account only ever reads its own rows.',
        },
        authentication: {
          technologies: ['Clerk'],
          details:
            'Hosted sign-in with email and Google, server-side session checks, and webhook-driven user sync into the database.',
        },
        additionalTools: {
          technologies: ['Gemini API', 'Resend', 'Vercel', 'Git'],
          details:
            'Gemini for the in-app assistant, Resend for transactional email, and Vercel for deployment and health checks.',
        },
      },
      features: [
        {
          id: 'luma-feat-1',
          title: 'A daily view you can finish',
          description:
            'Today shows only the steps that belong to today, so the plan stays an action list instead of a backlog.',
          imageUrl: '',
        },
        {
          id: 'luma-feat-2',
          title: 'Goals broken into steps',
          description:
            'Every goal carries its own steps and progress, so a long-term outcome always has a concrete next action.',
          imageUrl: '',
        },
        {
          id: 'luma-feat-3',
          title: 'Progress over the year',
          description:
            'Weeks and months are visible together, which makes a goal that has quietly stalled show up before it is too late.',
          imageUrl: '',
        },
        {
          id: 'luma-feat-4',
          title: 'An assistant inside the plan',
          description:
            'Gemini answers against the user\'s own plans, so help arrives in the same place the work lives.',
          imageUrl: '',
        },
      ],
      story: {
        whatItIs:
          'A web app for setting goals, planning them, and following through day by day.',
        whyBuilt:
          'My long-term goals lived in notes while my daily work lived in a task list, so nothing connected the two. I built Luma so the plan and today sit on the same screen.',
        problemStatement:
          'Planning tools either stay too abstract to act on or turn into an endless backlog that never says whether you are actually moving toward the goal.',
        targetUsers:
          'Individuals and independent builders who hold a few real goals and want daily progress without running a complicated system.',
        objectives:
          'Make the daily view small enough to finish, keep goal progress visible, and ship a real product with accounts, data and deployment instead of a demo.',
        howItWorks:
          'A user signs in, sets a goal, breaks it into steps, and the app shows today\'s steps alongside progress across the weeks and months.',
        developmentProcess:
          'Built iteratively in Next.js: data model and authentication first, then the daily view, plans and goals, and finally the assistant and email flows.',
        technicalDecisions:
          'Next.js App Router for server-rendered pages, Supabase and PostgreSQL for relational data with row-level security, and Clerk for authentication so account handling did not have to be written from scratch.',
        challengesAndSolutions:
          'Keeping the daily view calm while the data underneath stays relational was the hard part. Queries are narrow and the UI is one column of today\'s steps, so the page stays fast as the plan grows.',
      },
    },
    'alba-coffee': {
      fullDescription:
        'Alba Coffee is a café operations system built as four connected surfaces: a cashier POS, a barista kitchen display, guest QR ordering, and a manager admin. All four read and write one deterministic store, so an order taken at the counter appears on the barista queue, a guest adding to an open table merges into the same check, and stock and shift cash stay consistent across every surface.',
      technicalDetails: {
        frontend: {
          technologies: ['React', 'TypeScript', 'Vite', 'Tailwind CSS'],
          details:
            'Four surface shells sharing one component library and a warm, low-contrast design system, each with its own routes for the counter, the bar, the guest phone and the back office.',
        },
        backend: {
          technologies: ['TypeScript', 'Express', 'Command/Event store'],
          details:
            'Ninety-three typed store commands emit fifty-five domain events over one event bus, with a simulated clock so a whole trading day can be replayed deterministically.',
        },
        database: {
          technologies: ['In-memory deterministic store'],
          details:
            'Forty typed entities (orders, tickets, recipes, ingredients, stock movements, shifts) in a single store, with stock deducted idempotently when an order is sent to the stations.',
        },
        authentication: {
          technologies: ['Role-separated surfaces'],
          details:
            'Surfaces are split by role rather than by login, so any door (cashier, barista, manager, guest) can be opened directly, which is how a demo of a counter, a bar and an office should behave.',
        },
        additionalTools: {
          technologies: ['Vitest', 'axe-core', 'Gemini API'],
          details:
            'Twenty-four automated tests over pricing, stock and order transitions, an accessibility pass with axe-core, and an "Explain this site" annotation on every meaningful component.',
        },
      },
      features: [
        {
          id: 'alba-feat-1',
          title: 'One order, four views',
          description:
            'A counter order lands on the barista queue, updates the guest status screen and counts toward shift totals without anyone re-entering it.',
          imageUrl: '',
        },
        {
          id: 'alba-feat-2',
          title: 'Table checks that merge',
          description:
            'When a guest orders by QR on a table that already has an open check, the new lines join that check instead of creating a second bill.',
          imageUrl: '',
        },
        {
          id: 'alba-feat-3',
          title: 'Stock and waste tracking',
          description:
            'Recipes deplete ingredients as orders are sent, and a remake logs waste and recomputes what is still available.',
          imageUrl: '',
        },
        {
          id: 'alba-feat-4',
          title: 'Shift reconciliation',
          description:
            'A drawer opens and closes with denomination counting, expected cash, and a neutral note when the count does not match.',
          imageUrl: '',
        },
      ],
      story: {
        whatItIs:
          'A four-surface café system covering the counter, the barista bar, guest QR ordering and the manager back office.',
        whyBuilt:
          'Most café demos show one screen. I wanted to build the part that is actually hard: the same order staying correct across four screens, stock and cash at once.',
        problemStatement:
          'When the counter, the bar and the books run on separate tools, the same order is typed twice, stock drifts, and nobody can say where the day\'s cash went.',
        targetUsers:
          'Independent coffee shops that want one system for the counter, the bar and the books, and anyone reviewing how I model an operational domain.',
        objectives:
          'Keep one order consistent across four surfaces, make stock and waste visible as they happen, and let a reviewer open any surface without an account.',
        howItWorks:
          'A cashier takes an order, the barista sees the ticket and bumps it, the guest follows status on their phone, and the manager watches stock and closes the shift against the day\'s takings.',
        developmentProcess:
          'Built phase by phase: the domain model and event bus first, then the POS, the barista display, guest QR ordering, and finally the manager admin and the tour that ties them together.',
        technicalDecisions:
          'One deterministic store with typed commands and domain events, rather than four apps sharing a database, so every surface sees the same state and a demo can replay a full day.',
        challengesAndSolutions:
          'Stock going negative during a rush was the recurring bug: ingredient deduction moved into the send-to-stations command and became idempotent, with tests that race two orders for the last of an ingredient.',
      },
    },
    'orbia-store': {
      fullDescription:
        'ORBIA is a concept headphone storefront paired with a multi-tenant commerce backend. The storefront is editorial: four finishes, live product previews, spec panels and a short cart. Behind it, an Express API serves a Prisma and PostgreSQL schema in which every catalog row, cart, order and customer belongs to a tenant, so the same code can hand a visitor an isolated copy of the store to run as an admin.',
      technicalDetails: {
        frontend: {
          technologies: ['React', 'TypeScript', 'Tailwind CSS'],
          details:
            'Editorial storefront with finish previews, spec panels, cart and checkout, where every meaningful component carries an "Explain this site" annotation.',
        },
        backend: {
          technologies: ['Express', 'REST APIs', 'TypeScript'],
          details:
            'REST routes for catalog, cart, checkout, orders and admin, with startup environment validation, signed guest cart cookies and idempotent webhook handling.',
        },
        database: {
          technologies: ['Prisma', 'PostgreSQL', 'SQLite'],
          details:
            'Multi-tenant schema for products, variants, carts, orders and customers, with money stored as integer cents and composite unique keys scoped per tenant.',
        },
        authentication: {
          technologies: ['Salted scrypt sessions'],
          details:
            'Session-based accounts for customers and demo admins, with separate customer, demo_admin and admin roles.',
        },
        additionalTools: {
          technologies: ['Vitest', 'Playwright', 'Dockerfile'],
          details:
            'Unit and HTTP integration tests for pricing, stock races, cart merge, tenant isolation and webhook idempotency, plus an end-to-end checkout flow.',
        },
      },
      features: [
        {
          id: 'orbia-feat-1',
          title: 'Multi-tenant from the schema up',
          description:
            'Every row that holds visitor-editable state carries a tenant id, so one demo sandbox can never read another tenant\'s data.',
          imageUrl: '',
        },
        {
          id: 'orbia-feat-2',
          title: 'A demo admin in one click',
          description:
            'A visitor gets an isolated copy of the store with its own catalog and orders, then can open the admin screens and change things safely.',
          imageUrl: '',
        },
        {
          id: 'orbia-feat-3',
          title: 'Stock that holds under a race',
          description:
            'Variant stock and reserved stock move in the same transaction as the order, so the last unit cannot be sold twice.',
          imageUrl: '',
        },
        {
          id: 'orbia-feat-4',
          title: 'Explanations built in',
          description:
            'Pressing E on any component shows what it does and which backend boundary it calls, which is how the store doubles as an engineering showcase.',
          imageUrl: '',
        },
      ],
      story: {
        whatItIs:
          'A concept storefront for wireless headphones, plus the multi-tenant commerce API behind it.',
        whyBuilt:
          'I wanted to build the part store demos usually skip: tenancy, stock integrity and an admin a visitor can actually touch.',
        problemStatement:
          'Storefront demos stop at the product grid, while the things a real shop needs (stock, isolation between tenants, order state) are exactly what is missing.',
        targetUsers:
          'Small brands and agencies that need a storefront with a real backend, and reviewers who want to see how I model commerce data.',
        objectives:
          'Ship a complete browse-to-order flow, keep tenant data isolated, and make the admin reviewable without a login.',
        howItWorks:
          'A visitor browses the catalog, picks a finish, adds to cart and checks out against a simulated payment; a demo admin can then inspect the order and the stock it consumed.',
        developmentProcess:
          'Started with the schema and money as integer cents, then the REST routes, then the storefront, then the admin sandbox and the test suite.',
        technicalDecisions:
          'Prisma with PostgreSQL for the real database and built-in SQLite for zero-setup local runs, integer cents everywhere, and per-tenant composite unique keys instead of a separate schema per tenant.',
        challengesAndSolutions:
          'Two shoppers buying the last unit at once was the interesting bug: reservation moved inside the order transaction, and a test now races both requests to prove one fails cleanly.',
      },
    },
    'luma-web': {
      fullDescription:
        'Luma Web is the public landing page for Luma. It is one self-contained HTML page with hand-written CSS and a small script: a hero, a phone mockup, a year-in-view feature section, core features, a testimonial, an investor section with unit economics and a competitive table, and an FAQ. No UI framework, no component library, and no build step beyond Vite.',
      technicalDetails: {
        frontend: {
          technologies: ['HTML', 'CSS', 'JavaScript'],
          details:
            'One page with a tokenised CSS design system (colors, type scale, spacing, radii, motion curves) written by hand, responsive from 390px up.',
        },
        backend: {
          technologies: [],
          details:
            'Static page. The only script is a small block that sets the investor contact link and enables entry animations when motion is allowed.',
        },
        database: {
          technologies: [],
          details: 'No data layer: every number on the page is written into the markup.',
        },
        authentication: {
          technologies: [],
          details: 'No accounts. Product sign-in lives in the Luma app itself.',
        },
        additionalTools: {
          technologies: ['Vite', 'Vercel'],
          details:
            'Built with Vite and deployed on Vercel, with a reduced-motion path that skips the animations entirely.',
        },
      },
      features: [
        {
          id: 'lumaweb-feat-1',
          title: 'A hand-written design system',
          description:
            'Colors, type scale, spacing and motion live as CSS tokens at the top of the file, so the whole page can be restyled from one block.',
          imageUrl: '',
        },
        {
          id: 'lumaweb-feat-2',
          title: 'The year view, drawn in CSS',
          description:
            'The twelve-month progress section is built from markup and CSS rather than shipped as a screenshot, so it stays sharp on any screen.',
          imageUrl: '',
        },
        {
          id: 'lumaweb-feat-3',
          title: 'Investor numbers on the page',
          description:
            'Unit economics and a competitive table sit next to the product pitch, so a reader does not need a deck to see the business case.',
          imageUrl: '',
        },
      ],
      story: {
        whatItIs: 'The marketing site for Luma, aimed at people who want a calmer way to plan their goals.',
        whyBuilt:
          'Luma needed a page that could be sent to a prospective user or an investor without a meeting first.',
        problemStatement:
          'A planning product has to explain itself in a few seconds, on a phone, without a video or a signup.',
        targetUsers:
          'Prospective Luma users and investors reading about the product for the first time.',
        objectives:
          'Explain the product in one screen, show the year view, and give investors the numbers on the same page.',
        howItWorks:
          'One page read top to bottom: hero, product mockup, feature sections, testimonial, investor section, FAQ, and a contact call to action.',
        developmentProcess:
          'Written as a single HTML file first so copy and layout could move quickly, then wired into a Vite build for deployment.',
        technicalDecisions:
          'Kept it framework-free: the page holds no client state, so React would have added weight without a benefit.',
        challengesAndSolutions:
          'Making the page read well at 390px without a framework meant writing the layout mobile-first with a small set of breakpoints rather than a grid system.',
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
      thumbnailImage: `/assets/projects/${project.id}.png`,
      coverImage: `/assets/projects/${project.id}.png`,
      galleryImages: [],
      screenshots: [
        {
          id: `${project.id}-shot-1`,
          url: `/assets/projects/${project.id}.png`,
          caption: `${project.name} — live site`,
          alt: `Screenshot of the ${project.name} live site`,
        },
      ],
      liveUrl: project.liveUrl ?? '',
      liveDemoPublic: Boolean(project.liveUrl),
      adminDemoUrl: '',
      adminDemoPublic: false,
      adminDemoNote: '',
      githubUrl: project.githubUrl ?? '',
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
      status: project.status ?? 'In Development',
      featured: index === 0,
      displayOrder: index,
      visible: true,
      published: true,
    };
  });
}
