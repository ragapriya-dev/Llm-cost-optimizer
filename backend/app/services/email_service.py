"""Transactional email service using Resend API.

Never pretends an email was sent when RESEND_API_KEY is missing.
"""

import html
from typing import Literal

import httpx

from app.config import Settings


async def send_report_email(
    *,
    settings: Settings,
    to_email: str,
    share_url: str,
    monthly_savings_usd: float,
    annual_savings_usd: float,
    savings_pct: float,
    http_client: httpx.AsyncClient | None = None,
) -> Literal["sent", "not_configured", "failed"]:
    """Send transactional email containing the saved public report link."""
    if not settings.email_configured:
        return "not_configured"

    safe_share_url = html.escape(share_url, quote=True)
    subject = f"Your Meterline LLM Cost Report (${monthly_savings_usd:,.2f}/mo savings)"
    text_body = (
        "Your Meterline LLM cost optimization report is ready.\n\n"
        f"Estimated monthly savings: ${monthly_savings_usd:,.2f}/mo ({savings_pct:.1f}%)\n"
        f"Estimated annual savings: ${annual_savings_usd:,.2f}/yr\n\n"
        f"View or share your report (no email or company details are shown publicly):\n{share_url}\n\n"
        "— Meterline"
    )
    html_body = f"""
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0F172A;">
      <p style="font-size:13px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:#059669;margin:0 0 8px;">Meterline</p>
      <h1 style="font-size:22px;margin:0 0 12px;">Your LLM Cost Optimization Report</h1>
      <p style="font-size:15px;line-height:1.6;color:#334155;margin:0 0 20px;">
        Based on your verified workloads and official provider list pricing, here is your summary:
      </p>
      <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:18px;margin-bottom:22px;">
        <div style="font-size:30px;font-weight:700;color:#059669;">${monthly_savings_usd:,.2f}/mo</div>
        <div style="font-size:14px;color:#475569;margin-top:4px;">
          ${annual_savings_usd:,.2f}/yr estimated savings ({savings_pct:.1f}% reduction)
        </div>
      </div>
      <a href="{safe_share_url}" style="display:inline-block;background:#0F172A;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:8px;">
        Open Shareable Report
      </a>
      <p style="font-size:12px;color:#64748B;margin-top:24px;line-height:1.5;">
        Privacy note: Public shareable report links display workload models, volumes, and savings only. Your email address and company details are never exposed publicly.
      </p>
    </div>
    """

    own_client = http_client is None
    client = http_client or httpx.AsyncClient(timeout=10.0)
    try:
        resp = await client.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {settings.resend_api_key}",
                "Content-Type": "application/json",
            },
            json={
                "from": settings.resend_from_email,
                "to": [to_email],
                "subject": subject,
                "text": text_body,
                "html": html_body,
            },
        )
        resp.raise_for_status()
        return "sent"
    except httpx.HTTPError:
        return "failed"
    finally:
        if own_client:
            await client.aclose()
