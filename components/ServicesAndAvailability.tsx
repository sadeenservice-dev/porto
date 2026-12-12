'use client';

import { useState, useEffect, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Send, X, AlertCircle } from 'lucide-react';
import { PROJECT_STAGES, type ProjectStage } from '@/lib/portfolio-data';
import { getValidContactLinks } from '@/lib/admin-helpers';
import { MOTION_EASE } from '@/lib/motion';
import type {
  ContactInfoData,
  PersonalInfoData,
  ServiceItemData,
} from '@/lib/portfolio-types';
import Reveal from './Reveal';
import SelectMenu from './SelectMenu';

const PROJECT_STAGE_OPTIONS = PROJECT_STAGES.map((stage) => ({
  value: stage,
  label: stage,
}));

interface ServicesAndAvailabilityProps {
  personalInfo: PersonalInfoData;
  services: ServiceItemData[];
  contactInfo: ContactInfoData;
  showServices: boolean;
  showAvailability: boolean;
  showContactForm: boolean;
  freelanceAvailable: boolean;
  collaborationOpen: boolean;
  selectedService: string;
  onSelectService: (serviceTitle: string) => void;
  onOpenCollaboration: (serviceTitle?: string) => void;
  onCloseCollaboration: () => void;
}

export default function ServicesAndAvailability({
  personalInfo,
  services,
  contactInfo,
  showServices,
  showAvailability,
  showContactForm,
  freelanceAvailable,
  collaborationOpen,
  selectedService,
  onSelectService,
  onOpenCollaboration,
  onCloseCollaboration,
}: ServicesAndAvailabilityProps) {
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

  const visibleServices = [...services]
    .filter((s) => s.visible)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const validContactLinks = getValidContactLinks(contactInfo);

  useEffect(() => {
    if (!collaborationOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseCollaboration();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [collaborationOpen, onCloseCollaboration]);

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
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: senderName.trim(),
          senderEmail: senderEmail.trim(),
          subject:
            subject.trim() ||
            `Project Inquiry: ${selectedService || 'Collaboration'}`,
          serviceInterest: selectedService,
          stage: selectedStage,
          message: message.trim(),
          website: websiteHoneypot,
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(
          body.error || 'Could not send your message. Please try again.'
        );
      }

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

  const handleModalClose = () => {
    setSubmitError(null);
    setSubmitSuccess(false);
    onCloseCollaboration();
  };

  return (
    <>
      {showServices && visibleServices.length > 0 && (
        <section
          id="services"
          className="bg-[#F6F7F9] py-20 lg:py-24 border-t border-[#ECEEF2]"
        >
          <div className="max-w-6xl mx-auto px-6">
            <Reveal className="max-w-xl space-y-2.5 mb-12">
              <p className="text-sm font-semibold text-[#E11D2E]">Services</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111318] leading-tight text-balance">
                What I Can Help You Build
              </h2>
              <p className="text-[15px] text-[#525866] leading-relaxed">
                I work remotely with startups and founders to build practical
                web apps and SaaS products.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {visibleServices.map((service, index) => (
                <Reveal
                  key={service.id}
                  as="article"
                  staggerIndex={index}
                  staggerStepMs={65}
                  className="group bg-white rounded-2xl border border-[#EAEDF2] p-6 sm:p-7 flex flex-col justify-between transition-[transform,border-color] duration-220 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#D3D8E2] hover:-translate-y-0.5"
                >
                  <div>
                    <span className="font-display text-sm font-bold text-[#E11D2E] tabular-nums">
                      {service.number || String(index + 1).padStart(2, '0')}.
                    </span>
                    <h3 className="font-display text-xl font-bold text-[#111318] mt-3 transition-colors duration-200 group-hover:text-[#111318]">
                      {service.title}
                    </h3>
                    <p className="text-sm text-[#525866] leading-relaxed mt-3">
                      {service.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-5 border-t border-[#F1F3F6] space-y-4">
                    {service.relatedSkills.length > 0 && (
                      <p className="text-xs font-medium text-[#646A76]">
                        {service.relatedSkills.join(' · ')}
                      </p>
                    )}
                    {showContactForm && (
                      <button
                        type="button"
                        onClick={() => onOpenCollaboration(service.title)}
                        aria-label={`Get in touch about ${service.title}`}
                        className="group/cta inline-flex items-center gap-2 text-sm font-semibold text-[#111318] hover:text-[#E11D2E] active:scale-[0.98] transition-[color,transform] duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] rounded-md py-1"
                      >
                        <span>Start a Conversation</span>
                        <ArrowRight
                          className="w-4 h-4 text-[#E11D2E] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cta:translate-x-1"
                          aria-hidden="true"
                        />
                      </button>
                    )}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {showAvailability && (
        <section id="availability" className="bg-white py-14 sm:py-16">
          <div className="max-w-6xl mx-auto px-6">
            <Reveal distance="md">
              <div className="rounded-[24px] bg-[#111318] px-7 py-10 sm:px-12 sm:py-12 border border-[#1E222C]">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                  <div className="space-y-3 max-w-2xl">
                    <p className="text-sm font-semibold text-[#FF5A68]">
                      Availability
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.15rem] font-bold tracking-tight text-white leading-tight text-balance">
                      Have a project in mind?
                    </h2>
                    <p className="text-[15px] text-white/75 leading-relaxed">
                      {freelanceAvailable
                        ? "I'm available for freelance work worldwide and remotely, mainly collaborating with international startups."
                        : "I'm currently focused on active client work, but feel free to send a note about upcoming projects."}
                    </p>
                    <p className="pt-1 text-xs font-medium text-white/55">
                      {freelanceAvailable
                        ? personalInfo.availability
                        : 'Currently Booked'}{' '}
                      · {personalInfo.location}
                      {personalInfo.targetAudience
                        ? ` · ${personalInfo.targetAudience}`
                        : ''}
                    </p>
                  </div>

                  {showContactForm && (
                    <div className="shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenCollaboration()}
                        className="group inline-flex items-center gap-2 rounded-full bg-[#E11D2E] hover:bg-[#C81626] active:scale-[0.98] text-white px-7 py-3.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#111318] cursor-pointer"
                      >
                        <span>Send a Message</span>
                        <ArrowRight
                          className="w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      <AnimatePresence>
        {collaborationOpen && showContactForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: MOTION_EASE }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#111318]/65 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto"
            onClick={handleModalClose}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="collaboration-dialog-title"
              initial={{ opacity: 0, y: 10, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.99 }}
              transition={{ duration: 0.24, ease: MOTION_EASE }}
              className="w-full max-w-xl rounded-2xl bg-white border border-[#E4E7EC] shadow-2xl overflow-hidden my-auto"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#ECEEF2]">
                <div>
                  <p className="text-xs font-semibold text-[#E11D2E]">
                    Contact
                  </p>
                  <h3
                    id="collaboration-dialog-title"
                    className="font-display text-xl font-bold text-[#111318] mt-0.5"
                  >
                    Work With {personalInfo.firstName}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={handleModalClose}
                  aria-label="Close contact dialog"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#5A6070] hover:text-[#111318] hover:bg-[#F4F5F8] active:scale-[0.95] transition-[background-color,color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E]"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              {submitSuccess ? (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, ease: MOTION_EASE }}
                  className="p-8 text-center space-y-4"
                >
                  <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="font-display text-xl font-bold text-[#111318]">
                      Message sent
                    </h4>
                    <p className="text-sm text-[#525866] max-w-sm mx-auto leading-relaxed">
                      Thanks for reaching out. Your note has been delivered and I
                      will get back to you soon.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleModalClose}
                    className="inline-flex items-center justify-center rounded-full bg-[#111318] hover:bg-[#232732] active:scale-[0.98] text-white px-6 py-2.5 text-sm font-semibold transition-[background-color,transform] duration-180 cursor-pointer"
                  >
                    Done
                  </button>
                </motion.div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="p-6 space-y-4"
                  noValidate
                >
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
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pb-3 border-b border-[#EEF0F4] text-xs text-[#5A6070]">
                      {validContactLinks.map((item) => (
                        <a
                          key={item.id}
                          href={item.href}
                          target={item.external ? '_blank' : undefined}
                          rel={item.external ? 'noopener noreferrer' : undefined}
                          className="font-medium text-[#111318] hover:text-[#E11D2E] transition-colors duration-180"
                        >
                          {item.label}
                        </a>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-semibold text-[#3F4552]"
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
                        className="w-full rounded-xl border border-[#DCE0E8] bg-white px-3.5 py-2.5 text-sm text-[#111318] placeholder:text-[#9AA1B0] transition-[border-color,box-shadow] duration-150 focus:outline-none focus:ring-2 focus:ring-[#E11D2E]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-semibold text-[#3F4552]"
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
                        className="w-full rounded-xl border border-[#DCE0E8] bg-white px-3.5 py-2.5 text-sm text-[#111318] placeholder:text-[#9AA1B0] transition-[border-color,box-shadow] duration-150 focus:outline-none focus:ring-2 focus:ring-[#E11D2E]"
                      />
                    </div>
                  </div>

                  {visibleServices.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-[#3F4552]">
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
                              className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center text-center border transition-[background-color,color,border-color,transform] duration-160 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] ${
                                isSelected
                                  ? 'bg-[#111318] text-white border-[#111318]'
                                  : 'bg-white text-[#2A2E38] border-[#DCE0E8] hover:border-[#111318]/40'
                              }`}
                            >
                              {service.title}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-subject"
                        className="block text-xs font-semibold text-[#3F4552]"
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
                        className="w-full rounded-xl border border-[#DCE0E8] bg-white px-3.5 py-2.5 text-sm text-[#111318] placeholder:text-[#9AA1B0] transition-[border-color,box-shadow] duration-150 focus:outline-none focus:ring-2 focus:ring-[#E11D2E]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        id="project-stage-label"
                        htmlFor="project-stage-select"
                        className="block text-xs font-semibold text-[#3F4552]"
                      >
                        Current Stage
                      </label>
                      <SelectMenu
                        id="project-stage-select"
                        value={selectedStage}
                        options={PROJECT_STAGE_OPTIONS}
                        onChange={(nextStage) => setSelectedStage(nextStage)}
                        ariaLabelledBy="project-stage-label"
                        variant="portfolio"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-semibold text-[#3F4552]"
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
                      className="w-full rounded-xl border border-[#DCE0E8] bg-white px-3.5 py-2.5 text-sm text-[#111318] placeholder:text-[#9AA1B0] transition-[border-color,box-shadow] duration-150 focus:outline-none focus:ring-2 focus:ring-[#E11D2E] resize-none"
                    />
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700"
                    >
                      <AlertCircle
                        className="w-4 h-4 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <p className="text-xs text-[#646A76]">
                      {freelanceAvailable
                        ? personalInfo.availability
                        : 'Currently Booked'}{' '}
                      · {personalInfo.location}
                    </p>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="group inline-flex items-center justify-center gap-2 rounded-full bg-[#E11D2E] hover:bg-[#C41625] active:scale-[0.98] disabled:opacity-60 text-white px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-[background-color,transform,opacity] duration-180 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E]"
                    >
                      <Send
                        className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                      <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
