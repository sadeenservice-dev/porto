import type { Metadata } from 'next';
import PortfolioShell from '@/components/PortfolioShell';
import { getPublishedPortfolio } from '@/lib/backend/repository';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await getPublishedPortfolio();
  const title =
    content.settings.seoTitle ||
    content.settings.siteTitle ||
    `${content.personalInfo.fullName} — ${content.personalInfo.title}`;
  const description =
    content.settings.seoDescription ||
    content.settings.siteDescription ||
    content.personalInfo.introduction;
  const ogImage =
    content.settings.ogImageUrl || content.personalInfo.profileImage;
  const metadataBase =
    process.env.APP_URL && process.env.APP_URL.startsWith('http')
      ? new URL(process.env.APP_URL)
      : undefined;

  return {
    ...(metadataBase ? { metadataBase } : {}),
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function HomePage() {
  const { content, projects } = await getPublishedPortfolio();

  const appUrl =
    process.env.APP_URL && process.env.APP_URL.startsWith('http')
      ? process.env.APP_URL
      : undefined;

  const sameAs = [
    content.contactInfo.githubUrl,
    content.contactInfo.linkedinUrl,
    ...content.contactInfo.otherLinks.map((l) => l.url),
  ].filter((u) => u && u.startsWith('https://'));

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        name: content.personalInfo.fullName,
        jobTitle: content.personalInfo.title,
        description: content.personalInfo.introduction,
        ...(appUrl ? { url: appUrl } : {}),
        ...(sameAs.length > 0 ? { sameAs } : {}),
        knowsAbout: content.skills
          .filter((s) => s.visible)
          .map((s) => s.name),
      },
      {
        '@type': 'WebSite',
        name: content.settings.siteTitle || content.personalInfo.fullName,
        description:
          content.settings.siteDescription || content.personalInfo.introduction,
        ...(appUrl ? { url: appUrl } : {}),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <PortfolioShell
        initialContent={content}
        initialProjects={projects}
      />
    </>
  );
}
