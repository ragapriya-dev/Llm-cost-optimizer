import React from "react";
import { Link, type LinkProps } from "react-router-dom";

export type ButtonVariant = "primary" | "secondary" | "emerald" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-r from-brand-violet to-brand-cyan text-navy-bg font-semibold border border-transparent shadow-[0_6px_20px_rgba(139,92,246,0.28)] hover:brightness-110 hover:-translate-y-px active:translate-y-0",
  secondary:
    "bg-navy-surface text-content-primary border border-navy-border hover:border-brand-violet/60 hover:bg-navy-elevated",
  emerald:
    "bg-savings text-navy-bg font-semibold border border-transparent shadow-[0_4px_16px_rgba(52,211,153,0.22)] hover:bg-savings-dark hover:-translate-y-px active:translate-y-0",
  ghost:
    "bg-transparent text-content-secondary border border-transparent hover:bg-navy-elevated hover:text-content-primary",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3.5 py-2 text-xs rounded-lg gap-1.5",
  md: "px-4 py-2.5 text-sm rounded-lg gap-2",
  lg: "px-5 py-3 text-sm rounded-lg gap-2",
};

function buttonClassName(variant: ButtonVariant, size: ButtonSize, className = ""): string {
  return `inline-flex items-center justify-center font-semibold transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-cyan disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim();
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...rest
}) => <button type={type} className={buttonClassName(variant, size, className)} {...rest} />;

interface LinkButtonProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const LinkButton: React.FC<LinkButtonProps> = ({
  variant = "primary",
  size = "md",
  className = "",
  ...rest
}) => <Link className={buttonClassName(variant, size, className)} {...rest} />;

interface AnchorButtonProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const AnchorButton: React.FC<AnchorButtonProps> = ({
  variant = "secondary",
  size = "md",
  className = "",
  ...rest
}) => <a className={buttonClassName(variant, size, className)} {...rest} />;
