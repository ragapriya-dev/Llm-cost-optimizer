import React, { Suspense, lazy } from "react";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import { Layout } from "./components/Layout";
import { LandingPage } from "./pages/LandingPage";
import { CalculatorPage } from "./pages/CalculatorPage";
import { IntakePage } from "./pages/IntakePage";
import { ReviewPage } from "./pages/ReviewPage";
import { SaveReportPage } from "./pages/SaveReportPage";
import { AlertsPage } from "./pages/AlertsPage";

// Lazy-load chart-heavy routes to keep initial bundle lean for Lighthouse mobile performance.
const ResultsPage = lazy(() => import("./pages/ResultsPage").then((m) => ({ default: m.ResultsPage })));
const PublicReportPage = lazy(() =>
  import("./pages/PublicReportPage").then((m) => ({ default: m.PublicReportPage }))
);

const RouteFallback: React.FC = () => (
  <div className="surface-card p-10 text-center text-sm text-slate-500">Loading view...</div>
);

const NotFoundPage: React.FC = () => (
  <div className="surface-card mx-auto max-w-lg p-8 text-center">
    <h1 className="text-2xl font-bold text-ink-900">Page not found</h1>
    <p className="mt-2 text-sm text-slate-600">The page you requested does not exist.</p>
    <Link to="/" className="btn-primary mt-5">
      Back to Meterline Home
    </Link>
  </div>
);

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Layout>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/calculator" element={<CalculatorPage />} />
              <Route path="/intake" element={<IntakePage />} />
              <Route path="/review" element={<ReviewPage />} />
              <Route path="/results" element={<ResultsPage />} />
              <Route path="/report/:reportId" element={<PublicReportPage />} />
              <Route path="/save" element={<SaveReportPage />} />
              <Route path="/alerts" element={<AlertsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </Layout>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
