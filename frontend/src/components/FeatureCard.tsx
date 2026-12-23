import React from "react";
import type { LucideIcon } from "lucide-react";

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  meta?: string;
}

export const FeatureCard: React.FC<FeatureCardProps> = ({ icon: Icon, title, description, meta }) => (
  <article className="surface-card flex h-full flex-col justify-between p-6 transition-colors duration-150 hover:border-slate-300">
    <div>
      <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-ink-900">
        <Icon className="h-5 w-5 text-savings" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-ink-900">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
    </div>
    {meta && <p className="mt-4 font-mono text-[11px] font-medium text-slate-500">{meta}</p>}
  </article>
);
