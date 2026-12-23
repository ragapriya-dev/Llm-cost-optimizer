import React from "react";
import { Link, type LinkProps } from "react-router-dom";

export type ButtonVariant = "primary" | "secondary" | "emerald" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-ink-900 text-white hover:bg-slate-800 border border-ink-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]",
  secondary:
    "bg-white text-ink-900 hover:bg-slate-50 border border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]",
  emerald:
    "bg-savings text-white hover:bg-savings-dark border border-savings shadow-[0_1px_2px_rgba(5,150,105,0.2)]",
  ghost:
    "bg-transparent text-slate-700 hover:bg-slate-100 hover:text-ink-900 border border-transparent",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3.5 py-2 text-xs rounded-lg gap-1.5",
  md: "px-4 py-2.5 text-sm rounded-lg gap-2",
  lg: "px-5 py-3 text-sm rounded-lg gap-2",
};

function buttonClassName(variant: ButtonVariant, size: ButtonSize, className = ""): string {
  return `inline-flex items-center justify-center font-semibold transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-savings disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim();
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
