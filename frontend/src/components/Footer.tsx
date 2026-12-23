import React from "react";
import { Link } from "react-router-dom";
import meterlineMark from "../assets/meterline-mark.svg";
import { Container } from "./Container";

export const Footer: React.FC = () => (
  <footer className="border-t border-navy-border bg-navy-surface">
    <Container className="py-12">
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <Link to="/" className="inline-flex items-center gap-2.5 text-content-primary">
            <img src={meterlineMark} alt="" className="h-7 w-7" width={28} height={28} />
            <span className="text-base font-bold tracking-tight">Meterline</span>
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-content-muted">
            Deterministic LLM cost optimization powered by official provider pricing and exact Decimal arithmetic. Built for engineering and finance teams.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-content-primary">Product</h3>
          <ul className="mt-3 space-y-2 text-sm text-content-muted">
            <li><a href="/#features" className="transition-colors hover:text-brand-cyan">Features</a></li>
            <li><a href="/#how-it-works" className="transition-colors hover:text-brand-cyan">How it works</a></li>
            <li><a href="/#pricing" className="transition-colors hover:text-brand-cyan">Pricing</a></li>
            <li><Link to="/analyze" className="transition-colors hover:text-brand-cyan">Analyze workloads</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-content-primary">Tools</h3>
          <ul className="mt-3 space-y-2 text-sm text-content-muted">
            <li><Link to="/calculator" className="transition-colors hover:text-brand-cyan">Manual calculator</Link></li>
            <li><Link to="/intake" className="transition-colors hover:text-brand-cyan">Plain-English intake</Link></li>
            <li><Link to="/alerts" className="transition-colors hover:text-brand-cyan">Price-drop alerts</Link></li>
          </ul>
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-3 border-t border-navy-border pt-6 text-xs text-content-muted sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 Meterline Technologies (fictional company created for take-home assignment).</p>
        <p className="font-mono text-[11px]">Official list rates verified 2026-12-23 • Zero LLM arithmetic</p>
      </div>
    </Container>
  </footer>
);
