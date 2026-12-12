'use client';

import { useState, useEffect, type FormEvent } from 'react';
import { AlertCircle, Check, Send, X } from 'lucide-react';
import { PROJECT_STAGES, type ProjectStage } from '@/lib/portfolio-data';
import { getValidContactLinks } from '@/lib/admin-helpers';
import type {
  ContactInfoData,
  PersonalInfoData,
  ServiceItemData,
} from '@/lib/portfolio-types';
import SelectMenu from './SelectMenu';

const PROJECT_STAGE_OPTIONS = PROJECT_STAGES.map((stage) => ({
  value: stage,
  label: stage,
}));

interface ContactModalProps {
  personalInfo: PersonalInfoData;
  visibleServices: ServiceItemData[];
  contactInfo: ContactInfoData;
  freelanceAvailable: boolean;
  selectedService: string;
  onSelectService: (serviceTitle: string) => void;
  onClose: () => void;
}

export default function ContactModal({
  personalInfo,
  visibleServices,
  contactInfo,
  freelanceAvailable,
  selectedService,
  onSelectService,
  onClose,
}: ContactModalProps) {
  const [selectedStage, setSelectedStage] = useState<ProjectStage>(
    PROJECT_STAGES[0]
  );
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const validContactLinks = getValidContactLinks(contactInfo);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    if (!senderName.trim()) {
      setSubmitError('Please enter your name.');
      return;
    }
    if (!senderEmail.trim()) {
      setSubmitError('Please enter your email address.');
      return;
    }
    if (message.trim().length < 5) {
      setSubmitError('Please share a brief message (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      // Load Firestore write module on demand only when a visitor actually submits.
      const { submitPublicContactMessage } = await import(
        '@/lib/portfolio-firestore'
      );

      await submitPublicContactMessage({
        senderName: senderName.trim(),
        senderEmail: senderEmail.trim(),
        subject:
          subject.trim() ||
          `Project Inquiry: ${selectedService || 'Collaboration'}`,
        serviceInterest: selectedService,
        stage: selectedStage,
        message: message.trim(),
        website: websiteHoneypot,
      });

      setSubmitSuccess(true);
      setSenderName('');
      setSenderEmail('');
      setSubject('');
      setMessage('');
      setWebsiteHoneypot('');
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Could not send your message. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]/85 p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="collaboration-dialog-title"
        className="w-full max-w-xl bg-[#111111] border border-[#292929] rounded-[2px] overflow-hidden my-auto"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-[#292929]">
          <div>
            <p className="text-xs font-medium text-[#E02441]">Contact</p>
            <h3
              id="collaboration-dialog-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F5] mt-0.5 uppercase"
            >
              Work With {personalInfo.firstName}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact dialog"
            className="inline-flex items-center justify-center w-10 h-10 border border-[#292929] text-[#A0A0A0] hover:text-[#F5F5F5] hover:border-[#F5F5F5]/40 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8102E]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {submitSuccess ? (
          <div className="p-8 sm:p-10 text-center space-y-5">
            <div className="w-12 h-12 border border-[#C8102E] bg-[#C8102E]/15 text-[#F5F5F5] flex items-center justify-center mx-auto">
              <Check className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h4 className="font-display text-2xl font-bold uppercase tracking-tight text-[#F5F5F5]">
                Message sent
              </h4>
              <p className="text-sm text-[#A0A0A0] max-w-sm mx-auto leading-relaxed">
                Thanks for reaching out. Your note has been delivered and I will
                get back to you soon.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center bg-[#C8102E] hover:bg-[#8F071D] text-[#F5F5F5] px-6 py-2.5 text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F5F5]"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
            {/* Hidden Honeypot Spam Field */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="contact-website-hp">Website</label>
              <input
                id="contact-website-hp"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={websiteHoneypot}
                onChange={(e) => setWebsiteHoneypot(e.target.value)}
              />
            </div>

            {validContactLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pb-3 border-b border-[#292929] text-xs text-[#A0A0A0]">
                {validContactLinks.map((item) => (
                  <a
                    key={item.id}
                    href={item.href}
                    target={item.external ? '_blank' : undefined}
                    rel={item.external ? 'noopener noreferrer' : undefined}
                    className="font-medium text-[#F5F5F5] hover:text-[#E02441] transition-colors duration-150"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-medium text-[#A0A0A0]"
                >
                  Your Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  maxLength={120}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:border-[#C8102E] focus:ring-1 focus:ring-[#C8102E]"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-medium text-[#A0A0A0]"
                >
                  Email Address *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  maxLength={200}
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="alex@company.com"
                  className="w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:border-[#C8102E] focus:ring-1 focus:ring-[#C8102E]"
                />
              </div>
            </div>

            {visibleServices.length > 0 && (
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#A0A0A0]">
                  What do you need help with?
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {visibleServices.slice(0, 3).map((service) => {
                    const isSelected = selectedService === service.title;
                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => onSelectService(service.title)}
                        aria-pressed={isSelected}
                        className={`min-h-[44px] px-3 py-2 text-xs font-medium flex items-center justify-center text-center border transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8102E] ${
                          isSelected
                            ? 'bg-[#C8102E] text-[#F5F5F5] border-[#C8102E]'
                            : 'bg-[#080808] text-[#A0A0A0] border-[#292929] hover:text-[#F5F5F5] hover:border-[#F5F5F5]/40'
                        }`}
                      >
                        {service.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="contact-subject"
                  className="block text-xs font-medium text-[#A0A0A0]"
                >
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  maxLength={180}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="New SaaS MVP"
                  className="w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:border-[#C8102E] focus:ring-1 focus:ring-[#C8102E]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  id="project-stage-label"
                  htmlFor="project-stage-select"
                  className="block text-xs font-medium text-[#A0A0A0]"
                >
                  Current Stage
                </label>
                <SelectMenu
                  id="project-stage-select"
                  value={selectedStage}
                  options={PROJECT_STAGE_OPTIONS}
                  onChange={(nextStage) => setSelectedStage(nextStage)}
                  ariaLabelledBy="project-stage-label"
                  variant="dark"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contact-message"
                className="block text-xs font-medium text-[#A0A0A0]"
              >
                Message *
              </label>
              <textarea
                id="contact-message"
                rows={3}
                required
                maxLength={4000}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Tell me a bit about what you're building and your timeline..."
                className="w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:border-[#C8102E] focus:ring-1 focus:ring-[#C8102E] resize-none"
              />
            </div>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 bg-[#8F071D]/25 border border-[#C8102E] px-3.5 py-2.5 text-xs text-[#F5F5F5]"
              >
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5 text-[#E02441]"
                  aria-hidden="true"
                />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#292929]">
              <p className="text-xs text-[#A0A0A0]">
                {freelanceAvailable
                  ? personalInfo.availability
                  : 'Currently Booked'}{' '}
                · {personalInfo.location}
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 bg-[#C8102E] hover:bg-[#8F071D] disabled:opacity-60 text-[#F5F5F5] px-5 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F5F5]"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'Sending...' : 'Send Message'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
