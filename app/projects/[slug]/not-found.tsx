import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function ProjectNotFound() {
  return (
    <main className="min-h-screen bg-white text-[#111318] flex items-center justify-center px-6 py-20">
      <div className="max-w-md w-full text-center space-y-5">
        <p className="text-sm font-semibold text-[#E11D2E]">404</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#111318]">
          Project not found
        </h1>
        <p className="text-sm text-[#525866] leading-relaxed">
          The project you&apos;re looking for isn&apos;t published or the link
          may have changed.
        </p>
        <div className="pt-2">
          <Link
            href="/#projects"
            className="inline-flex items-center gap-2 rounded-full bg-[#111318] hover:bg-[#232732] text-white px-5 py-2.5 text-sm font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#E11D2E]" aria-hidden="true" />
            <span>Back to Projects</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
