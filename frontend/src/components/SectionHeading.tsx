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
        <p className="mb-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-savings">
          {eyebrow}
        </p>
      )}
      <h2 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">{title}</h2>
      {description && (
        <p className="mt-3 text-base leading-relaxed text-slate-600">{description}</p>
      )}
    </div>
  );
};
