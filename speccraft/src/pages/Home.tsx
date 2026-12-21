import {
  ArrowRight,
  Check,
  ChevronDown,
  FileDown,
  FileText,
  FolderKanban,
  Layers,
  ListChecks,
  Sparkles,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';

const STEPS = [
  {
    number: '01',
    title: 'Enter project details',
    description: 'Objectives, user roles, and scope.',
    icon: FolderKanban,
  },
  {
    number: '02',
    title: 'Add requirements',
    description: 'Functional, non-functional, technical, and system requirements.',
    icon: ListChecks,
  },
  {
    number: '03',
    title: 'Analyze with AI',
    description: 'Spot gaps and unclear wording.',
    icon: Sparkles,
  },
  {
    number: '04',
    title: 'Generate SRS',
    description: 'Build a structured specification document.',
    icon: FileText,
  },
  {
    number: '05',
    title: 'Edit and export',
    description: 'Download as PDF or DOCX.',
    icon: FileDown,
  },
];

const FEATURES = [
  {
    title: 'AI-powered SRS generation',
    description: 'Generate structured SRS documents with tables and use cases.',
    icon: FileText,
    tone: 'mint' as const,
  },
  {
    title: 'Requirement analysis',
    description: 'Detect missing sections and unclear phrasing before export.',
    icon: Sparkles,
    tone: 'amber' as const,
  },
  {
    title: 'Editable preview',
    description: 'Edit, reorder sections, undo/redo, and auto-save documents.',
    icon: ListChecks,
    tone: 'neutral' as const,
  },
  {
    title: 'PDF and DOCX export',
    description: 'Download formatted PDF and editable Word documents.',
    icon: FileDown,
    tone: 'mint' as const,
  },
  {
    title: 'Project management',
    description: 'Save drafts, duplicate revisions, and filter by status.',
    icon: FolderKanban,
    tone: 'neutral' as const,
  },
  {
    title: 'Ready-made templates',
    description: 'Start from 9 editable templates and customize every section.',
    icon: Layers,
    tone: 'amber' as const,
  },
];

const FAQS = [
  {
    q: 'Are generated SRS documents editable?',
    a: 'Yes. Edit text, add or reorder sections, insert tables, and undo or redo changes.',
  },
  {
    q: 'Which export formats are supported?',
    a: 'PDF and Microsoft Word (.docx).',
  },
  {
    q: 'Where are projects saved?',
    a: 'Locally in your browser.',
  },
  {
    q: 'Are templates included?',
    a: 'Yes, 9 editable templates covering common software domains.',
  },
];

const HERO_LINE_1 = ['Transform', 'Your', 'Ideas', 'Into'];
const HERO_LINE_2 = ['Professional', 'SRS', 'Documents.'];

function useRevealOnScroll<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

export default function Home() {
  const { user } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [hoveredHow, setHoveredHow] = useState(false);
  const [touchingHow, setTouchingHow] = useState(false);
  const [stepSelection, setStepSelection] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const stepScrollerRef = useRef<HTMLDivElement | null>(null);
  const stepButtonsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeFeature, setActiveFeature] = useState<number | null>(null);
  const [hoveredFeature, setHoveredFeature] = useState<number | null>(null);

  const howReveal = useRevealOnScroll<HTMLElement>();
  const featuresReveal = useRevealOnScroll<HTMLElement>();
  const faqReveal = useRevealOnScroll<HTMLElement>();

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  // Restart the interval after each step or manual selection.
  useEffect(() => {
    if (!howReveal.visible || hoveredHow || touchingHow || reducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % STEPS.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [activeStep, stepSelection, howReveal.visible, hoveredHow, touchingHow, reducedMotion]);

  // Keep the active button visible in the horizontal list on smaller screens.
  useEffect(() => {
    const scroller = stepScrollerRef.current;
    const button = stepButtonsRef.current[activeStep];
    if (!howReveal.visible || !scroller || !button) return;
    const bounds = scroller.getBoundingClientRect();
    const buttonBounds = button.getBoundingClientRect();
    const offset = buttonBounds.left < bounds.left
      ? buttonBounds.left - bounds.left
      : buttonBounds.right > bounds.right ? buttonBounds.right - bounds.right : 0;
    if (offset) {
      scroller.scrollTo({ left: scroller.scrollLeft + offset, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  }, [activeStep, howReveal.visible, reducedMotion]);

  const selectStep = (index: number) => {
    setActiveStep(index);
    setStepSelection((value) => value + 1);
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#09192F] dark:bg-[#1E293B] dark:text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        {/* Hero — gentle word-by-word entrance + soft ambient orbs + floating illustration */}
        <section className="sc-animate-rise relative overflow-hidden rounded-[28px] border border-[#EBEAE6] bg-white px-7 py-14 shadow-[0_6px_30px_rgba(9,25,47,0.04)] sm:px-12 lg:px-16 lg:py-20 dark:border-slate-600/80 dark:bg-[#2A374C]">
          {/* Soft ambient floating glow accents */}
          <div
            aria-hidden="true"
            className="sc-ambient-orb pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-[#FFF0CF]/65 blur-3xl dark:bg-amber-500/10"
          />
          <div
            aria-hidden="true"
            className="sc-ambient-orb pointer-events-none absolute -bottom-24 -left-12 h-56 w-56 rounded-full bg-[#E8F2FF]/60 blur-3xl dark:bg-blue-400/10"
            style={{ animationDelay: '-4s' }}
          />

          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-6">
            {/* Left column: left-aligned two-tone bold headline + pill CTAs */}
            <div className="relative z-10 text-left lg:col-span-7">
              <h1 className="text-[clamp(2.4rem,4.8vw,3.9rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[#09192F] dark:text-white">
                <span className="inline-flex flex-wrap gap-x-[0.26em]">
                  {HERO_LINE_1.map((word, idx) => (
                    <span
                      key={word}
                      className="sc-word-in"
                      style={{ animationDelay: `${60 + idx * 70}ms` }}
                    >
                      {word}
                    </span>
                  ))}
                </span>{' '}
                <span className="relative inline-flex flex-wrap gap-x-[0.26em] text-[#F59E0B] dark:text-amber-400">
                  {HERO_LINE_2.map((word, idx) => (
                    <span
                      key={word}
                      className="sc-word-in"
                      style={{ animationDelay: `${360 + idx * 80}ms` }}
                    >
                      {word}
                    </span>
                  ))}
                  <span
                    aria-hidden="true"
                    className="sc-underline-draw absolute right-0 -bottom-1 left-0 h-[3px] rounded-full bg-[#F59E0B]/45 dark:bg-amber-400/45"
                  />
                </span>
              </h1>

              <div className="sc-animate-rise sc-delay-4 mt-9 flex flex-wrap items-center gap-3">
                <Link
                  to={user ? '/projects/new' : '/login'}
                  className="group inline-flex items-center gap-2 rounded-full bg-[#09192F] px-6 py-3 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(9,25,47,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#132C4E] hover:shadow-[0_10px_22px_rgba(9,25,47,0.2)] whitespace-nowrap dark:bg-blue-500 dark:hover:bg-blue-600"
                >
                  <span>Generate Your First SRS</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center rounded-full border border-[#E4E3DD] bg-white px-6 py-3 text-sm font-semibold text-[#09192F] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4D2C8] hover:bg-[#F7F7F5] whitespace-nowrap dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
                >
                  Explore Features
                </a>
              </div>
            </div>

            {/* Right column: editorial 3D illustration with gentle entrance + soft hover lift */}
            <div className="sc-hero-media-in relative flex items-center justify-center lg:col-span-5 lg:justify-end">
              <div className="sc-float-slow relative w-full max-w-[400px] transition-transform duration-500 ease-out hover:scale-[1.03] lg:max-w-[460px]">
                <img
                  src="/src/assets/images/hero_srs_documents_1797685995937.jpg"
                  alt="Software ideas transforming into structured SRS documents and checklists"
                  className="h-auto w-full rounded-3xl object-contain mix-blend-multiply select-none dark:mix-blend-normal dark:rounded-3xl dark:shadow-xl"
                />
              </div>
            </div>
          </div>
        </section>

        {/* How it works — scroll reveal + smooth active step crossfade */}
        <section
          ref={howReveal.ref}
          id="how-it-works"
          className={`mt-12 transition-all duration-700 ease-out ${
            howReveal.visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
          }`}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') setHoveredHow(true);
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse') setHoveredHow(false);
          }}
          onTouchStart={() => setTouchingHow(true)}
          onTouchEnd={() => setTouchingHow(false)}
          onTouchCancel={() => setTouchingHow(false)}
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 px-1">
            <h2 className="text-2xl font-bold tracking-tight text-[#09192F] sm:text-3xl dark:text-white">
              How it works
            </h2>
            <Link
              to="/templates"
              className="rounded-full border border-[#E4E3DD] bg-white px-4 py-2 text-xs font-semibold text-[#09192F] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F2F2EE] whitespace-nowrap dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
            >
              Browse templates
            </Link>
          </div>

          <div ref={stepScrollerRef} className="overflow-x-auto pb-2">
            <div className="flex min-w-[720px] items-stretch divide-x divide-[#EFEEE9] rounded-full border border-[#EBEAE6] bg-white p-2 shadow-[0_4px_20px_rgba(9,25,47,0.035)] dark:divide-slate-600/70 dark:border-slate-600/80 dark:bg-[#2A374C]">
              {STEPS.map((step, idx) => {
                const Icon = step.icon;
                const isDone = idx < activeStep;
                const isActive = idx === activeStep;
                return (
                  <button
                    key={step.number}
                    type="button"
                    ref={(element) => { stepButtonsRef.current[idx] = element; }}
                    aria-current={isActive ? 'step' : undefined}
                    onClick={() => selectStep(idx)}
                    onKeyDown={(event) => {
                      let next: number;
                      if (event.key === 'ArrowRight') next = (idx + 1) % STEPS.length;
                      else if (event.key === 'ArrowLeft') next = (idx - 1 + STEPS.length) % STEPS.length;
                      else if (event.key === 'Home') next = 0;
                      else if (event.key === 'End') next = STEPS.length - 1;
                      else return;
                      event.preventDefault();
                      selectStep(next);
                      stepButtonsRef.current[next]?.focus({ preventScroll: true });
                    }}
                    className={`flex flex-1 items-center gap-3 rounded-full px-4 py-2.5 text-left transition-all duration-300 ${
                      howReveal.visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                    } ${
                      isActive
                        ? 'bg-[#FFF9EE] dark:bg-amber-900/30'
                        : 'hover:bg-[#FAF9F6] dark:hover:bg-slate-700/50'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
                        isActive
                          ? 'sc-active-ring scale-105 bg-[#F59E0B] text-white'
                          : isDone
                          ? 'bg-[#FFF1D6] text-[#D97706] dark:bg-amber-900/40 dark:text-amber-300'
                          : 'bg-[#F3F2EE] text-[#6B7280] dark:bg-slate-700 dark:text-slate-400'
                      }`}
                    >
                      {isDone ? <Check className="h-4 w-4 stroke-[2.5]" /> : <Icon className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0">
                      <span className={`block font-mono text-[11px] tabular-nums ${isActive
                        ? 'font-semibold text-[#B45309] dark:text-amber-300'
                        : 'font-medium text-[#8B929E]'}`}>
                        {step.number}
                      </span>
                      <span className="block truncate text-xs font-semibold text-[#09192F] dark:text-white">
                        {step.title}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 rounded-3xl border border-[#EBEAE6] bg-white p-5 shadow-[0_4px_24px_rgba(9,25,47,0.03)] sm:p-6 dark:border-slate-600/80 dark:bg-[#2A374C]">
            <div className="rounded-2xl border border-dashed border-[#F7CE8A] bg-[#FFF8EB] p-5 transition-all duration-300 dark:border-amber-700/60 dark:bg-amber-900/25">
              <div key={activeStep} className="sc-section-enter flex items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F59E0B] text-white shadow-sm">
                  {(() => {
                    const ActiveIcon = STEPS[activeStep].icon;
                    return <ActiveIcon className="h-4 w-4" />;
                  })()}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-[#09192F] dark:text-white">
                    {STEPS[activeStep].title}
                  </h3>
                  <p className="mt-0.5 text-sm text-[#5A6270] dark:text-slate-300">
                    {STEPS[activeStep].description}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#B45309] tabular-nums dark:text-amber-300">
                  {STEPS[activeStep].number}
                </span>
              </div>

              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#F3E5C8] dark:bg-slate-700">
                <div
                  className="sc-shimmer-track h-full rounded-full bg-[#09192F] transition-all duration-500 ease-out dark:bg-blue-400"
                  style={{ width: `${((activeStep + 1) / STEPS.length) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Features — scroll reveal + existing hover/touch animated pop-up */}
        <section
          ref={featuresReveal.ref}
          id="features"
          className={`mt-12 transition-all duration-700 ease-out ${
            featuresReveal.visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
          }`}
        >
          <div className="rounded-[28px] border border-[#EBEAE6] bg-white p-7 shadow-[0_6px_30px_rgba(9,25,47,0.035)] sm:p-10 dark:border-slate-600/80 dark:bg-[#2A374C]">
            <h2 className="text-2xl font-bold tracking-tight text-[#09192F] sm:text-3xl dark:text-white">
              Features
            </h2>

            <div className="mt-7 grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feat, idx) => {
                const Icon = feat.icon;
                const isOpen = activeFeature === idx || hoveredFeature === idx;
                const innerStyles =
                  feat.tone === 'mint'
                    ? 'border-[#D4ECD9] bg-[#F2FBF4] dark:border-emerald-700/60 dark:bg-emerald-900/25'
                    : feat.tone === 'amber'
                    ? 'border-[#F7DCAA] bg-[#FFF8EB] dark:border-amber-700/60 dark:bg-amber-900/25'
                    : 'border-[#EAE9E4] bg-[#F8F8F6] dark:border-slate-500/70 dark:bg-slate-700/40';
                const iconWellStyles =
                  feat.tone === 'mint'
                    ? 'bg-[#E5F6E9] text-[#2B7A3E] dark:bg-emerald-900/40 dark:text-emerald-300'
                    : feat.tone === 'amber'
                    ? 'bg-[#FCECCE] text-[#C26A08] dark:bg-amber-900/40 dark:text-amber-300'
                    : 'bg-[#F0EFEA] text-[#09192F] dark:bg-slate-700 dark:text-slate-200';

                return (
                  <button
                    key={feat.title}
                    type="button"
                    aria-expanded={isOpen}
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') setHoveredFeature(idx);
                    }}
                    onPointerLeave={(e) => {
                      if (e.pointerType === 'mouse') setHoveredFeature(null);
                    }}
                    onFocus={() => setHoveredFeature(idx)}
                    onBlur={() => setHoveredFeature(null)}
                    onClick={() => setActiveFeature((prev) => (prev === idx ? null : idx))}
                    className={`w-full cursor-pointer rounded-2xl border p-5 text-left transition-all duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#09192F] dark:bg-[#324259] ${
                      featuresReveal.visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
                    } ${
                      isOpen
                        ? '-translate-y-1.5 scale-[1.02] border-[#D9D7CF] bg-white shadow-[0_14px_30px_rgba(9,25,47,0.09)] dark:border-slate-500 dark:shadow-[0_14px_30px_rgba(0,0,0,0.35)]'
                        : 'border-[#ECEBE6] bg-white hover:border-[#D9D7CF] dark:border-slate-600/80'
                    }`}
                    style={{
                      transitionDelay: featuresReveal.visible && !isOpen ? `${idx * 40}ms` : '0ms',
                    }}
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-transform duration-300 ${
                          isOpen ? 'scale-110' : ''
                        } ${iconWellStyles}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="text-sm font-semibold text-[#09192F] dark:text-white">
                        {feat.title}
                      </h3>
                    </div>

                    <div
                      className={`grid transition-all duration-300 ease-out ${
                        isOpen ? 'mt-4 grid-rows-[1fr] opacity-100' : 'mt-0 grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div
                          className={`rounded-xl border px-4 py-3 transition-transform duration-300 ease-out ${
                            isOpen ? 'translate-y-0' : '-translate-y-1'
                          } ${innerStyles}`}
                        >
                          <p className="text-xs leading-relaxed text-[#3F4856] sm:text-sm dark:text-slate-300">
                            {feat.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ — scroll reveal + smooth height accordion */}
        <section
          ref={faqReveal.ref}
          id="about"
          className={`mt-12 transition-all duration-700 ease-out ${
            faqReveal.visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
          }`}
        >
          <div className="rounded-[28px] border border-[#EBEAE6] bg-white p-7 shadow-[0_6px_30px_rgba(9,25,47,0.035)] sm:p-10 dark:border-slate-600/80 dark:bg-[#2A374C]">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <h2 className="text-2xl font-bold tracking-tight text-[#09192F] sm:text-3xl dark:text-white">
                  FAQ
                </h2>
              </div>

              <div className="space-y-3 lg:col-span-8">
                {FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={item.q}
                      style={{
                        transitionDelay: faqReveal.visible ? `${idx * 55}ms` : '0ms',
                      }}
                      className={`rounded-2xl border transition-all duration-300 ${
                        faqReveal.visible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                      } ${
                        isOpen
                          ? 'border-[#F7DCAA] bg-[#FFFDF8] dark:border-amber-700/60 dark:bg-amber-900/25'
                          : 'border-[#ECEBE6] bg-white hover:border-[#D9D7CF] dark:border-slate-600/80 dark:bg-[#324259]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#09192F] transition-colors dark:text-white"
                      >
                        <span>{item.q}</span>
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
                            isOpen
                              ? 'bg-[#F59E0B] text-white'
                              : 'bg-[#F3F2EE] text-[#5A6270] dark:bg-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </span>
                      </button>
                      <div
                        className={`grid transition-all duration-300 ease-out ${
                          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div className="px-5 pb-4 text-sm leading-relaxed text-[#5A6270] dark:text-slate-300">
                            {item.a}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
