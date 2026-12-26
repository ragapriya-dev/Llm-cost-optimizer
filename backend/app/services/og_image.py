"""Dynamic Open Graph PNG image generator (1200x630) for public shareable reports.

Contains ONLY savings metrics and workload counts — never exposes PII.
"""

from io import BytesIO

from PIL import Image, ImageDraw, ImageFont

from app.schemas.workload import PublicReportResponse


def _load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = (
        ["DejaVuSans-Bold.ttf", "arialbd.ttf", "LiberationSans-Bold.ttf"]
        if bold
        else ["DejaVuSans.ttf", "arial.ttf", "LiberationSans-Regular.ttf"]
    )
    for name in candidates:
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def render_report_og_png(report: PublicReportResponse) -> bytes:
    """Render a crisp 1200x630 editorial-fintech OG card showing verified savings."""
    width, height = 1200, 630
    img = Image.new("RGB", (width, height), color=(248, 250, 252))
    draw = ImageDraw.Draw(img)

    # Subtle outer frame and accent bar
    draw.rectangle([(0, 0), (width, 10)], fill=(5, 150, 105))
    draw.rounded_rectangle([(48, 48), (1152, 582)], radius=20, fill=(255, 255, 255), outline=(226, 232, 240), width=2)

    font_brand = _load_font(26, bold=True)
    font_label = _load_font(20, bold=False)
    font_hero = _load_font(78, bold=True)
    font_sub = _load_font(28, bold=False)
    font_metric_label = _load_font(18, bold=False)
    font_metric_val = _load_font(34, bold=True)
    font_footer = _load_font(19, bold=False)

    # Brand mark
    draw.rounded_rectangle([(96, 98), (128, 130)], radius=7, fill=(15, 23, 42))
    draw.rectangle([(104, 114), (120, 119)], fill=(16, 185, 129))
    draw.text((144, 98), "METERLINE", fill=(15, 23, 42), font=font_brand)
    draw.text((96, 168), "VERIFIED LLM COST OPTIMIZATION REPORT", fill=(100, 116, 139), font=font_label)

    # Main hero savings
    if report.monthly_savings_usd >= 50:
        hero_text = f"${report.monthly_savings_usd:,.0f}/mo saved"
        hero_color = (5, 150, 105)
        sub_text = f"${report.annual_savings_usd:,.0f}/year projected reduction  •  {report.savings_pct:.1f}% lower spend"
    else:
        hero_text = f"${report.monthly_savings_usd:,.2f}/mo delta"
        hero_color = (15, 23, 42)
        sub_text = f"Workload stack reviewed across {len(report.workloads)} line(s) — already near optimal list pricing"

    draw.text((96, 224), hero_text, fill=hero_color, font=font_hero)
    draw.text((96, 324), sub_text, fill=(71, 85, 105), font=font_sub)

    # Divider
    draw.line([(96, 392), (1104, 392)], fill=(226, 232, 240), width=2)

    # 3 metric columns
    metrics = [
        ("CURRENT MONTHLY", f"${report.current_monthly_spend_usd:,.2f}", (15, 23, 42)),
        ("OPTIMIZED MONTHLY", f"${report.optimized_monthly_spend_usd:,.2f}", (5, 150, 105)),
        ("WORKLOAD LINES", str(len(report.workloads)), (15, 23, 42)),
    ]
    xs = [96, 460, 820]
    for (lbl, val, color), x in zip(metrics, xs):
        draw.text((x, 420), lbl, fill=(100, 116, 139), font=font_metric_label)
        draw.text((x, 452), val, fill=color, font=font_metric_val)

    # Footer
    draw.text(
        (96, 526),
        f"Official provider pricing verified {report.catalog_verification_date}  •  Public PII-free snapshot",
        fill=(148, 163, 184),
        font=font_footer,
    )

    buffer = BytesIO()
    img.save(buffer, format="PNG", optimize=True)
    return buffer.getvalue()
