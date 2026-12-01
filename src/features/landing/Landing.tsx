import { Link } from 'react-router-dom';
import { posthog } from '@/lib/analytics';

/**
 * Public landing page for signed-out visitors at "/". Explains who Penge is
 * for and why it exists (see docs/vision-and-research.md), using real
 * phone screenshots from public/landing.
 */

// Screens to show, in the order a new user meets them.
const FEATURES = [
  {
    title: 'Count up, not down',
    body: 'Your home screen leads with what you’ve paid, not what’s left, in terms that mean something to you. Every $5,000 is a new level, so the next win is always close. Skip a takeout night and it goes in your skip jar, ready to add to your next payment.',
    image: '/landing/home.jpg',
    alt: 'Penge home screen showing $16,333 paid off, Level 4, a streak, and a skip jar',
  },
  {
    title: 'Log a payment in 30 seconds',
    body: 'Enter what you paid and your new balance. That’s it. Penge works out how much hit principal, moves your debt-free date, and celebrates it with you.',
    image: '/landing/log.jpg',
    alt: 'Log a payment screen with fields for amount paid and new balance',
  },
  {
    title: 'Pause before you buy',
    body: 'Tempted by something? Weigh it in Penge first and see what it costs your debt-free date. Skip it, wait 48 hours, or buy it with no guilt.',
    image: '/landing/pause.jpg',
    alt: 'Pause screen with Skip it, Wait 48h, and Buy it options',
  },
];

const PRINCIPLES = [
  {
    title: 'No bank sync',
    body: 'Bank connections break, and they’re the top reason people quit money apps. Two numbers a month is all Penge needs.',
  },
  {
    title: 'Knows your plan',
    body: 'On an income-driven plan or PSLF? Paying extra can cost you forgiveness, so Penge won’t push you to.',
  },
];

function SignUpLink({ location, label }: { location: string; label: string }) {
  return (
    <Link
      to="/signin?mode=signup"
      onClick={() => posthog.capture('landing_cta_clicked', { location })}
      className="rounded-lg bg-emerald-500 px-5 py-3 font-medium text-slate-950 transition hover:bg-emerald-400"
    >
      {label}
    </Link>
  );
}

function Screenshot({ src, alt }: { src: string; alt: string }) {
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className="w-full max-w-[280px] rounded-3xl border border-slate-800 shadow-2xl shadow-emerald-500/10"
    />
  );
}

export function Landing() {
  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      <header className="mx-auto flex max-w-5xl items-center justify-between p-6">
        <p className="text-sm font-medium tracking-widest text-emerald-400 uppercase">
          Penge
        </p>
        <Link
          to="/signin"
          className="text-sm text-slate-400 hover:text-slate-200"
        >
          Sign in
        </Link>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-24 px-6 pb-24">
        {/* Hero */}
        <section className="mx-auto flex max-w-2xl flex-col items-center gap-5 pt-12 text-center">
          <h1 className="text-4xl font-bold md:text-5xl">
            See the progress your balance hides.
          </h1>
          <p className="text-lg text-slate-300">
            Penge is for people paying off a big, slow debt, like student loans,
            who are doing everything right and still feel stuck.
          </p>
          <SignUpLink location="hero" label="Start tracking" />
        </section>

        {/* Why: the problem in one example. */}
        <section className="mx-auto flex max-w-2xl flex-col gap-4 text-center">
          <p className="text-sm font-medium tracking-widest text-emerald-400 uppercase">
            Why Penge
          </p>
          <h2 className="text-3xl font-semibold">
            You’ve paid $11,000. Your balance still says $139,000.
          </h2>
          <p className="text-slate-300">
            On a large loan, much of each payment goes to interest, so the
            balance barely moves. Your progress is real, but you can’t see it.
            That’s when people give up. Penge shows you the wins the balance
            hides: what you’ve paid, how much more of each payment now hits
            principal, and how much interest you’ll never pay.
          </p>
        </section>

        {/* What it does, with real screens. */}
        <section className="flex flex-col gap-20">
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              className={`flex flex-col items-center gap-8 md:flex-row md:justify-between ${
                i % 2 === 1 ? 'md:flex-row-reverse' : ''
              }`}
            >
              <div className="flex max-w-md flex-col gap-3 text-center md:text-left">
                <h3 className="text-2xl font-semibold">{f.title}</h3>
                <p className="text-slate-300">{f.body}</p>
              </div>
              <Screenshot src={f.image} alt={f.alt} />
            </div>
          ))}
        </section>

        {/* Cheer squad: not built yet, so it is marked as coming soon. */}
        <section className="mx-auto flex max-w-2xl flex-col items-center gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-8 text-center">
          <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-0.5 text-xs font-medium text-amber-200">
            Coming soon
          </span>
          <h2 className="text-3xl font-semibold">Bring a cheer squad</h2>
          <p className="text-slate-300">
            A long payoff is easier with people in your corner. Invite a few
            friends or family. They see your progress, get a heads-up when you
            log a payment, and cheer you on. It’s accountability, not
            competition: no leaderboards, and nobody compares dollar amounts.
            Just people who know you, celebrating the wins along the way.
          </p>
        </section>

        {/* How it's different. */}
        <section className="grid gap-4 md:grid-cols-2">
          {PRINCIPLES.map((p) => (
            <div
              key={p.title}
              className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-900/50 p-5"
            >
              <h3 className="font-semibold text-emerald-300">{p.title}</h3>
              <p className="text-sm text-slate-300">{p.body}</p>
            </div>
          ))}
        </section>

        {/* Final call to action. */}
        <section className="flex flex-col items-center gap-5 text-center">
          <h2 className="text-3xl font-semibold">
            The balance is slow. Your progress isn’t.
          </h2>
          <p className="text-slate-300">
            Set up your debt in two minutes. Add Penge to your home screen and
            log each payment as you make it.
          </p>
          <SignUpLink location="footer" label="Create your account" />
        </section>
      </main>
    </div>
  );
}
