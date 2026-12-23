import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { MainLayout } from "../layouts/MainLayout";
import { LandingPage } from "../pages/LandingPage";
import { AnalyzePage } from "../pages/AnalyzePage";

describe("Phase 1 Landing Page & Navigation", () => {
  it("renders hero headline, illustrative preview label, and core sections", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <MainLayout>
          <LandingPage />
        </MainLayout>
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { name: /Stop Overpaying for AI\. Start Optimizing\./i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Illustrative preview/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole("heading", { name: /Find cheaper models/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Discover prompt caching opportunities/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Optimize batch workloads/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Identify unnecessary API spending/i })).toBeInTheDocument();
  });

  it("navigates from landing page CTA to /analyze", async () => {
    vi.restoreAllMocks();
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={["/"]}>
        <MainLayout>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/analyze" element={<AnalyzePage />} />
          </Routes>
        </MainLayout>
      </MemoryRouter>
    );

    const ctas = screen.getAllByRole("link", { name: /Analyze My LLM Costs/i });
    await user.click(ctas[0]);

    expect(
      await screen.findByRole("heading", { name: /Choose how you want to enter your workloads/i })
    ).toBeInTheDocument();
  });
});
