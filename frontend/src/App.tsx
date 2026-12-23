import React, { Suspense, lazy } from "react";
import { BrowserRouter, Route, Routes, useParams } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import { MainLayout } from "./layouts/MainLayout";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LinkButton } from "./components/Button";
import { LandingPage } from "./pages/LandingPage";
import { AnalyzePage } from "./pages/AnalyzePage";
import { CalculatorPage } from "./pages/CalculatorPage";
import { IntakePage } from "./pages/IntakePage";
import { ReviewPage } from "./pages/ReviewPage";
import { SaveReportPage } from "./pages/SaveReportPage";
import { AlertsPage } from "./pages/AlertsPage";

// Lazy-load chart-heavy routes to keep initial bundle lean.
const ResultsPage = lazy(() => import("./pages/ResultsPage").then((m) => ({ default: m.ResultsPage })));
const PublicReportPage = lazy(() =>
  import("./pages/PublicReportPage").then((m) => ({ default: m.PublicReportPage }))
);

const RouteFallback: React.FC = () => (
  <div className="surface-card p-10 text-center text-sm text-content-muted">Loading view...</div>
);

/** Route wrapper so /results/:reportId loads the saved report when a reportId is provided. */
const ResultsRoute: React.FC = () => {
  const { reportId } = useParams<{ reportId?: string }>();
  if (reportId) {
    return <PublicReportPage />;
  }
  return <ResultsPage />;
};

const NotFoundPage: React.FC = () => (
  <div className="surface-card mx-auto max-w-lg p-8 text-center">
    <h1 className="text-2xl font-bold text-content-primary">Page not found</h1>
    <p className="mt-2 text-sm text-content-muted">The page you requested does not exist.</p>
    <LinkButton to="/" className="mt-5">
      Back to Meterline Home
    </LinkButton>
  </div>
);

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <MainLayout>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/analyze" element={<AnalyzePage />} />
                <Route path="/calculator" element={<CalculatorPage />} />
                <Route path="/intake" element={<IntakePage />} />
                <Route path="/review" element={<ReviewPage />} />
                <Route path="/results" element={<ResultsPage />} />
                <Route path="/results/:reportId" element={<ResultsRoute />} />
                <Route path="/report/:reportId" element={<PublicReportPage />} />
                <Route path="/save" element={<SaveReportPage />} />
                <Route path="/alerts" element={<AlertsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </MainLayout>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
};

export default App;
