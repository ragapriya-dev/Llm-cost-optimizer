"""Concurrency-safe hard daily spending cap for the server-side AI intake LLM key.

How concurrent bypass is prevented:
1. Before ANY outbound LLM call, `reserve()` atomically checks:
       current_day_spent_usd + reserved_usd + estimated_max_request_cost_usd <= cap_usd
   and increments `reserved_usd` inside a critical section (threading.Lock locally,
   and an atomic Postgres RPC row lock when Supabase is configured).
2. If the call succeeds and reports actual token usage, `reconcile()` atomically
   releases the reservation and adds the exact (or conservatively rounded-up) cost.
3. If the call fails/times out before receiving a response, `release()` frees the
   reservation (or keeps a conservative charge if upstream billed).
4. Even under 50 simultaneous requests against a $5.00 cap, at most
   floor(cap / estimated_max_request_cost) reservations can succeed concurrently.
"""

import threading
from datetime import datetime, timezone
from decimal import Decimal

import httpx


class SpendCapExceededError(Exception):
    """Raised when allowing another LLM call could exceed the configured daily cap."""


def _today_utc() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


class DailySpendGuard:
    """Thread-safe daily LLM spend cap with optional Supabase atomic persistence."""

    def __init__(
        self,
        daily_cap_usd: Decimal = Decimal("5.00"),
        estimated_max_request_cost_usd: Decimal = Decimal("0.10"),
        supabase_url: str = "",
        supabase_service_role_key: str = "",
    ) -> None:
        self.daily_cap_usd = daily_cap_usd
        self.estimated_max_request_cost_usd = estimated_max_request_cost_usd
        self.supabase_url = supabase_url.rstrip("/")
        self.supabase_service_role_key = supabase_service_role_key

        self._lock = threading.Lock()
        self._day = _today_utc()
        self._spent = Decimal("0")
        self._reserved = Decimal("0")

    @property
    def _use_supabase(self) -> bool:
        return bool(self.supabase_url and self.supabase_service_role_key)

    def _rollover_if_needed_locked(self) -> None:
        today = _today_utc()
        if today != self._day:
            self._day = today
            self._spent = Decimal("0")
            self._reserved = Decimal("0")

    def _supabase_headers(self) -> dict[str, str]:
        return {
            "apikey": self.supabase_service_role_key,
            "Authorization": f"Bearer {self.supabase_service_role_key}",
            "Content-Type": "application/json",
        }

    def reserve(self, amount_usd: Decimal | None = None) -> tuple[str, Decimal]:
        """Atomically reserve budget before calling the LLM.

        Returns (day_key, reserved_amount). Raises SpendCapExceededError if cap would be exceeded.
        """
        amount = amount_usd if amount_usd is not None else self.estimated_max_request_cost_usd
        if amount <= 0:
            raise ValueError("Reservation amount must be positive.")

        day = _today_utc()
        if self._use_supabase:
            try:
                with httpx.Client(timeout=5.0) as client:
                    resp = client.post(
                        f"{self.supabase_url}/rest/v1/rpc/reserve_llm_spend",
                        headers=self._supabase_headers(),
                        json={
                            "p_day": day,
                            "p_amount": float(amount),
                            "p_cap": float(self.daily_cap_usd),
                        },
                    )
                    resp.raise_for_status()
                    allowed = bool(resp.json())
                    if not allowed:
                        raise SpendCapExceededError(
                            f"Daily AI spending cap of ${self.daily_cap_usd:.2f} reached. "
                            "Please use the manual workload builder."
                        )
                    return day, amount
            except SpendCapExceededError:
                raise
            except Exception as exc:
                # Fail closed on budget-store errors so spend can never exceed cap!
                raise SpendCapExceededError(
                    "Unable to verify daily AI budget safely right now. Please use the manual workload builder."
                ) from exc

        with self._lock:
            self._rollover_if_needed_locked()
            if self._spent + self._reserved + amount > self.daily_cap_usd:
                raise SpendCapExceededError(
                    f"Daily AI spending cap of ${self.daily_cap_usd:.2f} reached. "
                    "Please use the manual workload builder."
                )
            self._reserved += amount
            return self._day, amount

    def reconcile(self, day: str, reserved_amount: Decimal, actual_cost_usd: Decimal) -> None:
        """Convert a reservation into actual recorded spend."""
        actual = max(Decimal("0"), actual_cost_usd)
        if self._use_supabase:
            try:
                with httpx.Client(timeout=5.0) as client:
                    client.post(
                        f"{self.supabase_url}/rest/v1/rpc/reconcile_llm_spend",
                        headers=self._supabase_headers(),
                        json={
                            "p_day": day,
                            "p_reserved": float(reserved_amount),
                            "p_actual": float(actual),
                        },
                    )
            except Exception:
                # Keep reservation conservatively accounted for in Postgres rather than under-counting.
                pass
            return

        with self._lock:
            self._rollover_if_needed_locked()
            if day == self._day:
                self._reserved = max(Decimal("0"), self._reserved - reserved_amount)
                self._spent += actual

    def release(self, day: str, reserved_amount: Decimal) -> None:
        """Release a reservation when no billable LLM call completed."""
        self.reconcile(day, reserved_amount, Decimal("0"))

    def snapshot(self) -> dict[str, str]:
        with self._lock:
            self._rollover_if_needed_locked()
            return {
                "day_utc": self._day,
                "spent_usd": f"{self._spent:.4f}",
                "reserved_usd": f"{self._reserved:.4f}",
                "cap_usd": f"{self.daily_cap_usd:.2f}",
                "backing_store": "supabase_rpc" if self._use_supabase else "in_memory_process_lock",
            }
