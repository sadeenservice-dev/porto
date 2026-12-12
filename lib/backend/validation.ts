import { z } from 'zod';
import { isSafeUrl } from '@/lib/admin-helpers';
import { isSafePublicProjectLink } from '@/lib/project-showcase';

const safeOptionalUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => value === '' || isSafeUrl(value, { allowRelative: true }),
    'URL must be a valid http(s) link or relative asset path.'
  );

const safeOptionalExternalLinkSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => value === '' || isSafePublicProjectLink(value),
    'Demo and repository links must be valid http(s) URLs and cannot point to the portfolio admin route.'
  );

export const slugSchema = z
  .string()
  .trim()
  .min(1, 'Slug is required.')
  .max(120, 'Slug is too long.')
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Slug must contain lowercase letters, numbers, and hyphens only.'
  );

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().max(60).default(''),
  title: z.string().trim().min(1).max(160),
  introduction: z.string().trim().min(1).max(1000),
  location: z.string().trim().min(1).max(120),
  availability: z.string().trim().min(1).max(120),
  targetAudience: z.string().trim().max(160).default(''),
  profileImage: safeOptionalUrlSchema.default(''),
  resumeUrl: safeOptionalUrlSchema.default(''),
});

const projectScreenshotSchema = z.object({
  id: z.string().trim().min(1).max(80),
  url: safeOptionalUrlSchema.refine((v) => v.length > 0, 'Screenshot URL is required.'),
  caption: z.string().trim().max(240).default(''),
  alt: z.string().trim().max(180).default(''),
});

const projectFeatureSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(600).default(''),
  imageUrl: safeOptionalUrlSchema.default(''),
});

const projectTechCategorySchema = z
  .object({
    technologies: z.array(z.string().trim().min(1).max(60)).max(15).default([]),
    details: z.string().trim().max(1000).default(''),
  })
  .default({ technologies: [], details: '' });

const projectTechnicalDetailsSchema = z
  .object({
    frontend: projectTechCategorySchema,
    backend: projectTechCategorySchema,
    database: projectTechCategorySchema,
    authentication: projectTechCategorySchema,
    additionalTools: projectTechCategorySchema,
  })
  .default({
    frontend: { technologies: [], details: '' },
    backend: { technologies: [], details: '' },
    database: { technologies: [], details: '' },
    authentication: { technologies: [], details: '' },
    additionalTools: { technologies: [], details: '' },
  });

const projectStorySchema = z
  .object({
    whatItIs: z.string().trim().max(1200).default(''),
    whyBuilt: z.string().trim().max(1200).default(''),
    problemStatement: z.string().trim().max(1200).default(''),
    targetUsers: z.string().trim().max(800).default(''),
    objectives: z.string().trim().max(1200).default(''),
    howItWorks: z.string().trim().max(1200).default(''),
    developmentProcess: z.string().trim().max(1500).default(''),
    technicalDecisions: z.string().trim().max(1500).default(''),
    challengesAndSolutions: z.string().trim().max(1500).default(''),
  })
  .default({
    whatItIs: '',
    whyBuilt: '',
    problemStatement: '',
    targetUsers: '',
    objectives: '',
    howItWorks: '',
    developmentProcess: '',
    technicalDecisions: '',
    challengesAndSolutions: '',
  });

export const projectInputSchema = z.object({
  id: z.string().trim().max(128).optional(),
  slug: slugSchema,
  name: z.string().trim().min(1, 'Project name is required.').max(120),
  category: z.string().trim().min(1, 'Category is required.').max(80),
  filterKey: z.enum(['saas', 'ecommerce', 'web', 'other']),
  shortDescription: z
    .string()
    .trim()
    .min(1, 'Short description is required.')
    .max(400),
  fullDescription: z.string().trim().max(4000).default(''),
  technologies: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  focusAreas: z.array(z.string().trim().min(1).max(200)).max(10).default([]),
  thumbnailImage: safeOptionalUrlSchema.default(''),
  coverImage: safeOptionalUrlSchema.default(''),
  galleryImages: z.array(safeOptionalUrlSchema).max(12).default([]),
  screenshots: z.array(projectScreenshotSchema).max(12).default([]),
  liveUrl: safeOptionalExternalLinkSchema.default(''),
  liveDemoPublic: z.boolean().default(false),
  adminDemoUrl: safeOptionalExternalLinkSchema.default(''),
  adminDemoPublic: z.boolean().default(false),
  adminDemoNote: z.string().trim().max(300).default(''),
  githubUrl: safeOptionalExternalLinkSchema.default(''),
  technicalDetails: projectTechnicalDetailsSchema,
  features: z.array(projectFeatureSchema).max(12).default([]),
  story: projectStorySchema,
  status: z.enum(['In Development', 'Completed', 'Archived']),
  featured: z.boolean().default(false),
  displayOrder: z.number().int().min(0).max(1000).default(0),
  visible: z.boolean().default(true),
  published: z.boolean().default(false),
});

export const skillItemSchema = z.object({
  id: z.string().trim().min(1).max(128),
  name: z.string().trim().min(1).max(80),
  category: z.enum(['Frontend', 'Backend', 'Database', 'Tools']),
  displayOrder: z.number().int().min(0).max(1000),
  visible: z.boolean(),
});

export const skillsListSchema = z.array(skillItemSchema).max(80);

export const workingStepSchema = z.object({
  id: z.string().trim().min(1).max(128),
  number: z.string().trim().min(1).max(16),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(600),
  displayOrder: z.number().int().min(0).max(100),
  visible: z.boolean(),
});

export const workingApproachSchema = z.object({
  heading: z.string().trim().min(1).max(120),
  steps: z.array(workingStepSchema).max(15),
});

export const serviceItemSchema = z.object({
  id: z.string().trim().min(1).max(128),
  number: z.string().trim().min(1).max(16),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(600),
  relatedSkills: z.array(z.string().trim().min(1).max(60)).max(12),
  displayOrder: z.number().int().min(0).max(100),
  visible: z.boolean(),
});

export const servicesListSchema = z.array(serviceItemSchema).max(20);

export const siteSettingsSchema = z.object({
  siteTitle: z.string().trim().min(1).max(160),
  siteDescription: z.string().trim().max(400),
  seoTitle: z.string().trim().max(160),
  seoDescription: z.string().trim().max(400),
  faviconUrl: safeOptionalUrlSchema.default(''),
  ogImageUrl: safeOptionalUrlSchema.default(''),
  freelanceAvailable: z.boolean(),
  footerText: z.string().trim().max(240),
  copyrightText: z.string().trim().max(240),
  sectionVisibility: z.object({
    hero: z.boolean(),
    skills: z.boolean(),
    about: z.boolean(),
    workingApproach: z.boolean(),
    projects: z.boolean(),
    services: z.boolean(),
    availability: z.boolean(),
    contact: z.boolean(),
  }),
});

export const contactMessageInputSchema = z.object({
  senderName: z.string().trim().min(1, 'Please enter your name.').max(120),
  senderEmail: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .max(200),
  subject: z.string().trim().min(1, 'Please enter a subject.').max(180),
  serviceInterest: z.string().trim().max(120).optional().default(''),
  stage: z.string().trim().max(120).optional().default(''),
  message: z
    .string()
    .trim()
    .min(5, 'Please write a short message (at least 5 characters).')
    .max(4000, 'Message is too long (maximum 4000 characters).'),
  website: z.string().optional().default(''),
});

export const messageStatusSchema = z.enum(['unread', 'read', 'archived']);

export const paginationSchema = z.object({
  page: z.number().int().min(1).max(1000).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

export function paginateItems<T>(
  items: T[],
  page = 1,
  pageSize = 20
): {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
} {
  const safePageSize = Math.max(1, Math.min(100, Math.floor(pageSize)));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.floor(page)));
  const start = (safePage - 1) * safePageSize;

  return {
    items: items.slice(start, start + safePageSize),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
  };
}
