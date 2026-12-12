import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProjectDetailView from '@/components/ProjectDetailView';
import { getPublishedPortfolio } from '@/lib/backend/repository';
import { slugSchema } from '@/lib/backend/validation';

interface ProjectDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProjectDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const parsedSlug = slugSchema.safeParse(slug.toLowerCase());
  if (!parsedSlug.success) {
    return { title: 'Project Not Found' };
  }

  const { content, projects } = await getPublishedPortfolio();
  const project = projects.find((p) => p.slug === parsedSlug.data);
  if (!project) {
    return {
      title: `Project Not Found | ${content.personalInfo.fullName}`,
    };
  }

  const title = `${project.name} — ${content.personalInfo.fullName}`;
  const description = project.shortDescription || project.fullDescription;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: ProjectDetailPageProps) {
  const { slug } = await params;
  const parsedSlug = slugSchema.safeParse(slug.toLowerCase());
  if (!parsedSlug.success) {
    notFound();
  }

  const { content, projects } = await getPublishedPortfolio();
  const projectIndex = projects.findIndex((p) => p.slug === parsedSlug.data);
  if (projectIndex === -1) {
    notFound();
  }

  const project = projects[projectIndex];
  const indexLabel = String(projectIndex + 1).padStart(2, '0');
  const otherProjects = projects.filter((p) => p.id !== project.id);

  return (
    <ProjectDetailView
      project={project}
      indexLabel={indexLabel}
      otherProjects={otherProjects}
      content={content}
    />
  );
}
