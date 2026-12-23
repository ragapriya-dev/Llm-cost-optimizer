import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import meterlineMark from "../assets/meterline-mark.svg";
import { Container } from "./Container";
import { LinkButton } from "./Button";

const SECTION_LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
];

export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-navy-border/80 bg-navy-bg/85 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-content-primary transition-opacity hover:opacity-90"
          aria-label="Meterline Home"
        >
          <img src={meterlineMark} alt="" className="h-8 w-8" width={32} height={32} />
          <span className="text-base font-bold tracking-tight">Meterline</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
          {SECTION_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-content-muted transition-colors duration-150 hover:bg-navy-surface hover:text-content-primary"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <LinkButton to="/calculator" variant="ghost" size="sm">
            Calculator
          </LinkButton>
          <LinkButton to="/analyze" variant="primary" size="sm">
            Analyze my LLM costs
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </LinkButton>
        </div>

        <button
          type="button"
          className="inline-flex md:hidden items-center justify-center rounded-lg border border-navy-border bg-navy-surface p-2 text-content-primary transition-colors hover:bg-navy-elevated"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </Container>

      {mobileOpen && (
        <nav className="border-t border-navy-border bg-navy-surface px-4 py-4 md:hidden" aria-label="Mobile navigation">
          <div className="flex flex-col gap-1">
            {SECTION_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-content-secondary hover:bg-navy-elevated hover:text-content-primary"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-3 pt-3 border-t border-navy-border">
              <LinkButton
                to="/analyze"
                variant="primary"
                size="md"
                className="w-full"
                onClick={() => setMobileOpen(false)}
              >
                Analyze my LLM costs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
};
