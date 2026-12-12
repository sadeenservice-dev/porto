import { getValidContactLinks } from '@/lib/admin-helpers';
import type {
  ContactInfoData,
  PersonalInfoData,
  SectionVisibilityMap,
  SiteSettingsData,
} from '@/lib/portfolio-types';

interface FooterProps {
  personalInfo: PersonalInfoData;
  contactInfo: ContactInfoData;
  settings: SiteSettingsData;
  sectionVisibility: SectionVisibilityMap;
  linkPrefix?: string;
}

export default function Footer({
  personalInfo,
  contactInfo,
  settings,
  sectionVisibility,
  linkPrefix = '',
}: FooterProps) {
  const footerLinks = [
    sectionVisibility.hero && { label: 'Home', href: `${linkPrefix}#home` },
    sectionVisibility.skills && { label: 'Skills', href: `${linkPrefix}#skills` },
    (sectionVisibility.about || sectionVisibility.workingApproach) && {
      label: 'About',
      href: `${linkPrefix}#about`,
    },
    sectionVisibility.projects && {
      label: 'Projects',
      href: `${linkPrefix}#projects`,
    },
    sectionVisibility.services && {
      label: 'Services',
      href: `${linkPrefix}#services`,
    },
  ].filter(Boolean) as { label: string; href: string }[];

  const contactLinks = getValidContactLinks(contactInfo);
  const initials = [
    personalInfo.firstName.trim()[0] ?? 'E',
    personalInfo.lastName.trim()[0] ?? 'E',
  ];

  return (
    <footer className="bg-white border-t border-[#ECEEF2]">
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-[#F1F3F6]">
          <a
            href={`${linkPrefix}#home`}
            className="group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 rounded-md"
          >
            <span
              aria-hidden="true"
              className="font-display text-2xl font-extrabold tracking-tighter leading-none transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
            >
              <span className="text-[#111318]">{initials[0]}</span>
              <span className="text-[#E11D2E]">{initials[1]}</span>
            </span>
            <span className="font-display text-base font-bold text-[#111318] group-hover:text-[#E11D2E] transition-colors duration-200">
              {personalInfo.fullName}
            </span>
          </a>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-[#5A6070]"
          >
            {footerLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="relative py-0.5 hover:text-[#111318] transition-colors duration-200 whitespace-nowrap after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-[1.5px] after:bg-[#E11D2E] after:origin-left after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-200 after:ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <p className="text-xs font-medium text-[#5A6070] whitespace-nowrap">
            {settings.freelanceAvailable
              ? personalInfo.availability
              : 'Currently Booked'}{' '}
            · {personalInfo.location}
          </p>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#646A76]">
          <p>
            {settings.copyrightText ||
              `© 2026 ${personalInfo.fullName}. All rights reserved.`}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {contactLinks.map((link) => (
              <a
                key={link.id}
                href={link.href}
                target={link.external ? '_blank' : undefined}
                rel={link.external ? 'noopener noreferrer' : undefined}
                className="font-medium text-[#3F4552] hover:text-[#E11D2E] transition-colors duration-200"
              >
                {link.label}
              </a>
            ))}
            <span>{settings.footerText || personalInfo.title}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
