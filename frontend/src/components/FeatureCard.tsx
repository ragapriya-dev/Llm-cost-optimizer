import React from "react";
import type { LucideIcon } from "lucide-react";

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  meta?: string;
}

export const FeatureCard: React.FC<FeatureCardProps> = ({ icon: Icon, title, description, meta }) => (
  <article className="surface-card group flex h-full flex-col justify-between p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-violet/50">
    <div>
      <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-navy-border bg-navy-surface text-brand-cyan transition-colors duration-200 group-hover:border-brand-violet/50 group-hover:bg-brand-violet/10">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-content-primary">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-content-muted">{description}</p>
    </div>
    {meta && (
      <p className="mt-4 border-t border-navy-border/60 pt-3 font-mono text-[11px] font-medium text-content-muted">
        {meta}
      </p>
    )}
  </article>
);
