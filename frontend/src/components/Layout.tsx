import React, { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Bell, Menu, X } from "lucide-react";

const NAV_LINKS = [
  { to: "/calculator", label: "Calculator" },
  { to: "/intake", label: "AI Intake" },
  { to: "/review", label: "Review" },
  { to: "/results", label: "Results" },
  { to: "/alerts", label: "Price Alerts" },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isLanding = location.pathname === "/";

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink-900 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 text-ink-900" aria-label="Meterline Home">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-900">
              <span className="block h-1.5 w-4 rounded-sm bg-emerald-400" />
            </span>
            <span className="text-base font-bold tracking-tight">Meterline</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-slate-100 text-ink-900"
                      : "text-slate-600 hover:bg-slate-50 hover:text-ink-900"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <Link to="/alerts" className="btn-secondary !px-3 !py-2 !text-xs" aria-label="Price drop alerts">
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              Alerts
            </Link>
            <Link to="/calculator" className="btn-primary !px-3.5 !py-2 !text-xs">
              Start Analysis
            </Link>
          </div>

          <button
            type="button"
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <nav className="border-t border-slate-200 bg-white px-4 py-3 md:hidden" aria-label="Mobile navigation">
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2.5 text-sm font-medium ${
                      isActive ? "bg-slate-100 text-ink-900" : "text-slate-600"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" className={isLanding ? "flex-1" : "flex-1 mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8"}>
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="font-semibold text-ink-900">Meterline LLM Cost Optimizer</p>
            <p className="mt-1">
              Deterministic calculations using official provider pricing verified December 23, 2026. No LLM is used for arithmetic.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link to="/calculator" className="hover:text-ink-900">Calculator</Link>
            <Link to="/intake" className="hover:text-ink-900">AI Intake</Link>
            <Link to="/save" className="hover:text-ink-900">Save Report</Link>
            <Link to="/alerts" className="hover:text-ink-900">Price Alerts</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
