import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { getImpulses } from '@/lib/pause';
import { readyToDecide } from '@/lib/tradeoff';

/**
 * Bottom tab bar, mobile-app style: square icon tiles. Log payment sits in the
 * middle as the primary action. Pause shows a badge when a 48-hour wait is up.
 */
export function TabLayout() {
  const location = useLocation();
  const [ready, setReady] = useState(0);

  useEffect(() => {
    getImpulses()
      .then((items) =>
        setReady(items.filter((i) => i.status === 'waiting' && readyToDecide(i.decide_after)).length),
      )
      .catch(() => {});
  }, [location.pathname]);

  return (
    <div className="min-h-dvh bg-slate-950">
      <div className="pb-28">
        <Outlet />
      </div>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 backdrop-blur"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-auto flex max-w-md items-end justify-around px-4 pt-2 pb-2">
          <Tab to="/home" label="Home" icon={<HomeIcon />} />
          <Tab to="/pause" label="Pause" icon={<PauseIcon />} badge={ready} />
          <Tab to="/log" label="Log" icon={<PlusIcon />} primary />
          <Tab to="/settings" label="Settings" icon={<GearIcon />} />
        </div>
      </nav>
    </div>
  );
}

function Tab({
  to,
  label,
  icon,
  primary = false,
  badge = 0,
}: {
  to: string;
  label: string;
  icon: ReactNode;
  primary?: boolean;
  badge?: number;
}) {
  return (
    <NavLink to={to} className="flex w-16 flex-col items-center gap-1">
      {({ isActive }) => (
        <>
          <span
            className={[
              'relative flex h-12 w-12 items-center justify-center rounded-2xl transition',
              primary
                ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                : isActive
                  ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40'
                  : 'bg-slate-900 text-slate-400 ring-1 ring-slate-800',
            ].join(' ')}
          >
            {icon}
            {badge > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-slate-950">
                {badge}
              </span>
            )}
          </span>
          <span className={`text-[11px] ${isActive ? 'text-emerald-300' : 'text-slate-500'}`}>
            {label}
          </span>
        </>
      )}
    </NavLink>
  );
}

const svg = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

function HomeIcon() {
  return (
    <svg {...svg}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg {...svg}>
      <circle cx="12" cy="12" r="9" />
      <path d="M10 9v6M14 9v6" />
    </svg>
  );
}
function PlusIcon() {
  return (
    <svg {...svg} strokeWidth={2.5}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
function GearIcon() {
  return (
    <svg {...svg}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}
