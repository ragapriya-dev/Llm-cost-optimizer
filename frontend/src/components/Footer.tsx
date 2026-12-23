import React from "react";
import { Link } from "react-router-dom";
import meterlineMark from "../assets/meterline-mark.svg";
import { Container } from "./Container";

export const Footer: React.FC = () => (
  <footer className="border-t border-slate-200 bg-white">
    <Container className="py-12">
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <Link to="/" className="inline-flex items-center gap-2.5 text-ink-900">
            <img src={meterlineMark} alt="" className="h-7 w-7" width={28} height={28} />
            <span className="text-base font-bold tracking-tight">Meterline</span>
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
            Deterministic LLM cost optimization powered by official provider pricing and exact Decimal arithmetic. Built for engineering and finance teams.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-900">Product</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><a href="/#features" className="hover:text-ink-900">Features</a></li>
            <li><a href="/#how-it-works" className="hover:text-ink-900">How it works</a></li>
            <li><a href="/#pricing" className="hover:text-ink-900">Pricing</a></li>
            <li><Link to="/analyze" className="hover:text-ink-900">Analyze workloads</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-900">Tools</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link to="/calculator" className="hover:text-ink-900">Manual calculator</Link></li>
            <li><Link to="/intake" className="hover:text-ink-900">Plain-English intake</Link></li>
            <li><Link to="/alerts" className="hover:text-ink-900">Price-drop alerts</Link></li>
          </ul>
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 Meterline Technologies (fictional company created for take-home assignment).</p>
        <p>Official provider list rates verified 2026-12-23 • Zero LLM arithmetic.</p>
      </div>
    </Container>
  </footer>
);
