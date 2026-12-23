import React from "react";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  className?: string;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  eyebrow,
  title,
  description,
  align = "left",
  className = "",
}) => {
  const alignment = align === "center" ? "mx-auto text-center max-w-2xl" : "max-w-2xl";
  return (
    <div className={`${alignment} ${className}`}>
      {eyebrow && (
        <p className="mb-2.5 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-brand-cyan">
          <span className="h-px w-4 bg-brand-cyan/70" aria-hidden="true" />
          {eyebrow}
        </p>
      )}
      <h2 className="text-2xl font-bold tracking-tight text-content-primary sm:text-3xl">{title}</h2>
      {description && (
        <p className="mt-3 text-base leading-relaxed text-content-muted">{description}</p>
      )}
    </div>
  );
};
