import React from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "./Button";

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Error handled cleanly via fallback UI without exposing internal traces.
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-navy-bg px-4">
          <div className="surface-card max-w-md p-8 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-400" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-bold text-content-primary">Something went wrong</h1>
            <p className="mt-2 text-sm text-content-muted">
              An unexpected interface error occurred. Reload the page to continue.
            </p>
            <Button className="mt-5" onClick={() => window.location.reload()}>
              Reload Page
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
