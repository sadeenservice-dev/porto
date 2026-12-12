export type SkillCategory = 'Frontend' | 'Backend' | 'Database' | 'Tools';

export type ProjectStatus = 'In Development' | 'Completed' | 'Archived';

export type ProjectFilterType = 'saas' | 'ecommerce' | 'web' | 'other';

export type MessageStatus = 'unread' | 'read' | 'archived';

export interface PersonalInfoData {
  fullName: string;
  firstName: string;
  lastName: string;
  title: string;
  introduction: string;
  location: string;
  availability: string;
  targetAudience: string;
  profileImage: string;
  resumeUrl: string;
}

export interface HeroSectionData {
  greeting: string;
  heading: string;
  subheading: string;
  supportingText: string;
  availabilityLabel: string;
  editorialNote: string;
  portraitImage: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
}

export interface AboutSectionData {
  label: string;
  heading: string;
  paragraphs: string[];
  philosophy: string;
  supportingContent: string;
}

export interface ApproachStepItem {
  id: string;
  number: string;
  title: string;
  description: string;
  displayOrder: number;
  visible: boolean;
}

export interface WorkingApproachData {
  heading: string;
  steps: ApproachStepItem[];
}

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategory;
  displayOrder: number;
  visible: boolean;
}

export interface ServiceItemData {
  id: string;
  number: string;
  title: string;
  description: string;
  relatedSkills: string[];
  displayOrder: number;
  visible: boolean;
}

export interface SocialLinkItem {
  id: string;
  label: string;
  url: string;
}

export interface ContactInfoData {
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  otherLinks: SocialLinkItem[];
}

export interface SectionVisibilityMap {
  hero: boolean;
  skills: boolean;
  about: boolean;
  workingApproach: boolean;
  projects: boolean;
  services: boolean;
  availability: boolean;
  contact: boolean;
}

export interface SiteSettingsData {
  siteTitle: string;
  siteDescription: string;
  seoTitle: string;
  seoDescription: string;
  faviconUrl: string;
  ogImageUrl: string;
  freelanceAvailable: boolean;
  footerText: string;
  copyrightText: string;
  sectionVisibility: SectionVisibilityMap;
}

export interface PortfolioDocumentData {
  stateKey: 'published' | 'draft';
  personalInfo: PersonalInfoData;
  hero: HeroSectionData;
  about: AboutSectionData;
  workingApproach: WorkingApproachData;
  skills: SkillItem[];
  services: ServiceItemData[];
  contactInfo: ContactInfoData;
  settings: SiteSettingsData;
  updatedBy?: string;
  updatedAt?: string;
}

export interface ProjectScreenshotItem {
  id: string;
  url: string;
  caption: string;
  alt: string;
}

export interface ProjectFeatureItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
}

export interface ProjectTechCategoryDetail {
  technologies: string[];
  details: string;
}

export interface ProjectTechnicalDetails {
  frontend: ProjectTechCategoryDetail;
  backend: ProjectTechCategoryDetail;
  database: ProjectTechCategoryDetail;
  authentication: ProjectTechCategoryDetail;
  additionalTools: ProjectTechCategoryDetail;
}

export interface ProjectStoryData {
  whatItIs: string;
  whyBuilt: string;
  problemStatement: string;
  targetUsers: string;
  objectives: string;
  howItWorks: string;
  developmentProcess: string;
  technicalDecisions: string;
  challengesAndSolutions: string;
}

export interface CmsProjectItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  filterKey: ProjectFilterType;
  shortDescription: string;
  fullDescription: string;
  technologies: string[];
  focusAreas: string[];
  thumbnailImage: string;
  coverImage: string;
  galleryImages: string[];
  screenshots: ProjectScreenshotItem[];
  liveUrl: string;
  liveDemoPublic: boolean;
  adminDemoUrl: string;
  adminDemoPublic: boolean;
  adminDemoNote: string;
  githubUrl: string;
  technicalDetails: ProjectTechnicalDetails;
  features: ProjectFeatureItem[];
  story: ProjectStoryData;
  status: ProjectStatus;
  featured: boolean;
  displayOrder: number;
  visible: boolean;
  published: boolean;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ContactMessageRecord {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  serviceInterest: string;
  stage: string;
  message: string;
  status: MessageStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAssetRecord {
  id: string;
  name: string;
  storageKey: string;
  url: string;
  mimeType:
    | 'image/jpeg'
    | 'image/png'
    | 'image/webp'
    | 'image/gif'
    | 'image/x-icon';
  sizeBytes: number;
  width: number;
  height: number;
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityLabel: string;
  createdAt: string;
}

export interface PortfolioPayload {
  content: PortfolioDocumentData;
  projects: CmsProjectItem[];
  isDraftPreview?: boolean;
}
