// Small UI primitives & helpers reused across pages.
import { motion } from 'framer-motion';

export function PageHeader({ title, subtitle, action, kicker }) {
  return (
    <div className="px-8 pt-7 pb-5 border-b border-zinc-200 bg-white">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          {kicker && <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-1 font-semibold">{kicker}</div>}
          <h1 className="font-[Outfit] text-3xl font-semibold tracking-tight text-zinc-950">{title}</h1>
          {subtitle && <p className="text-sm text-zinc-500 mt-1.5 max-w-2xl">{subtitle}</p>}
        </div>
        {action && <div>{action}</div>}
      </div>
    </div>
  );
}

export function PageBody({ children }) {
  return <div className="px-8 py-6">{children}</div>;
}

export function Card({ children, className = '' }) {
  return <div className={`bg-white border border-zinc-200 rounded-md ${className}`}>{children}</div>;
}

export function StatusBadge({ status }) {
  const map = {
    DRAFT: 'bg-zinc-100 text-zinc-700 border-zinc-200',
    REQUESTED: 'bg-blue-50 text-blue-700 border-blue-200',
    APPROVED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    IN_TRANSIT: 'bg-amber-50 text-amber-800 border-amber-200',
    RECEIVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    CANCELLED: 'bg-red-50 text-red-700 border-red-200',
    ORDERED: 'bg-blue-50 text-blue-700 border-blue-200',
    PARTIAL: 'bg-amber-50 text-amber-800 border-amber-200',
    LOW: 'bg-rose-50 text-rose-700 border-rose-200',
    ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    INACTIVE: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  };
  const cls = map[status] || 'bg-zinc-100 text-zinc-700 border-zinc-200';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium uppercase tracking-wider border ${cls}`}>
      {String(status || '').replace('_', ' ')}
    </span>
  );
}

export function RoleBadge({ role }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-zinc-100 text-zinc-700 border border-zinc-200">
      {role?.replace('_', ' ')}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, hint, action }) {
  return (
    <div className="border border-dashed border-zinc-200 rounded-md p-10 text-center bg-white">
      {Icon && <Icon size={28} className="mx-auto text-zinc-400 mb-3" strokeWidth={1.5} />}
      <div className="font-medium text-zinc-900">{title}</div>
      {hint && <div className="text-sm text-zinc-500 mt-1">{hint}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SkeletonRow({ cols = 4 }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3 border-b border-zinc-100">
          <div className="h-3 bg-zinc-100 rounded animate-pulse" />
        </td>
      ))}
    </tr>
  );
}

export function inr(n) {
  if (n == null) return '—';
  const v = Number(n);
  return '₹' + v.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

export function fadeIn(delay = 0) {
  return {
    initial: { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.25, ease: 'easeOut', delay },
  };
}

export function MotionDiv(props) {
  return <motion.div {...props} />;
}
