# Pricing Sources & Verification Log — Meterline

**Verification Date:** `2026-12-23`  
**Currency:** USD per **1,000,000 tokens** (standard list rates)  
**Source of Truth in Code:** [`backend/app/data/catalog.py`](backend/app/data/catalog.py)

Every rate below was checked against official provider pricing pages / documentation returned via live search on `2026-12-23`. Unavailable rates are explicitly marked **`Unavailable`** (`None` in Python) and are **never** treated as `$0`.

---

## OpenAI
- **Official URL:** https://openai.com/api/pricing/
- **Caching rules:** Automatic on repeated prefixes `>= 1,024` tokens. Write multiplier `1.25x` on 30-min cache writes.
- **Batch API:** `50%` discount (24-hour async window). Stacks with prompt caching.
- **Long context:** Requests `> 272,000` input tokens apply `2.0x` input / cached input and `1.5x` output multipliers.

| Model ID | Tier | Input | Cached Input | Output | Batch |
| --- | --- | ---: | ---: | ---: | :---: |
| `gpt-6.3-astra` | Flagship | $8.00 | $0.40 | $40.00 | 50% off |
| `gpt-6.2-sol` | Mid | $2.00 | $0.10 | $10.00 | 50% off |
| `gpt-6.1-terra` | Mid | $1.00 | $0.05 | $5.00 | 50% off |
| `gpt-6-luna` | Small | $0.10 | $0.01 | $0.50 | 50% off |

---

## Anthropic
- **Official URL:** https://claude.com/pricing#api
- **Caching rules:** 5-minute TTL cache writes billed at `1.25x` base input; minimum `1,024` prefix tokens.
- **Batch API:** `50%` discount via Message Batches API. **Stacks** with prompt caching.
- **Long context (Haiku 5.5):** Inputs `> 100,000` tokens apply `5.0x` multiplier (`$0.50` in / `$2.50` out).

| Model ID | Tier | Input | Cache Write (5m) | Cache Read | Output | Batch |
| --- | --- | ---: | ---: | ---: | ---: | :---: |
| `claude-opus-5-6` | Flagship | $4.00 | $5.00 | $0.20 | $20.00 | 50% off |
| `claude-sonnet-5-6` | Mid | $2.00 | $2.50 | $0.10 | $10.00 | 50% off |
| `claude-haiku-5-5` | Small | $0.10 | $0.125 | $0.01 | $0.50 | 50% off |

---

## Google Gemini
- **Official URL:** https://ai.google.dev/gemini-api/docs/pricing
- **Caching rules:** Gemini 4 models include implicit caching (`0.05x` base input on hits; no explicit write surcharge modeled). `gemini-3.5-flash-lite` has no separately verified cached input rate (`Unavailable`).
- **Batch API:** `50%` discount (24-hour async window). Output prices include thinking tokens.

| Model ID | Tier | Input | Cached Input | Output | Batch |
| --- | --- | ---: | ---: | ---: | :---: |
| `gemini-4-carbon` | Flagship | $4.00 | $0.20 | $20.00 | 50% off |
| `gemini-4-neon` | Mid | $3.00 | $0.15 | $15.00 | 50% off |
| `gemini-4-hydrogen` | Mid | $1.50 | $0.075 | $7.50 | 50% off |
| `gemini-3.5-flash-lite` | Small | $0.30 | Unavailable | $2.50 | 50% off |

---

## Mistral
- **Official URL:** https://mistral.ai/pricing#api
- **Caching rules:** Cached input billed at `10%` of standard input (`90%` off).
- **Batch API:** `50%` discount. Stacks with caching.
- **Regional note:** Global endpoint rates shown; EU/US regional routing carries `+10%`.

| Model ID | Tier | Input | Cached Input | Output | Batch |
| --- | --- | ---: | ---: | ---: | :---: |
| `mistral-large-latest` (Large 4) | Flagship | $0.70 | $0.07 | $2.10 | 50% off |
| `mistral-medium-3.5` | Mid | $1.50 | $0.15 | $7.50 | 50% off |
| `mistral-small-latest` (Small 4) | Small | $0.15 | $0.015 | $0.60 | 50% off |
| `ministral-3b-latest` (3B) | Small | $0.10 | $0.01 | $0.10 | 50% off |

---

## DeepSeek
- **Official URL:** https://api-docs.deepseek.com/quick_start/pricing
- **Peak vs. Off-Peak:** Meterline uses **conservative Peak rates** (`01:00–04:00` and `06:00–10:00 UTC`, Mon–Fri). Off-peak rates are 50% lower (`deepseek-v4-pro`: `$0.66 / $0.022 / $1.98`; `deepseek-flash`: `$0.15 / $0.003 / $0.60`).
- **Batch API:** Unavailable (no 24-hour Batch API discount).

| Model ID | Tier | Peak Input | Peak Cache Hit | Peak Output | Batch |
| --- | --- | ---: | ---: | ---: | :---: |
| `deepseek-v4-pro` | Flagship | $1.32 | $0.044 | $3.96 | Unavailable |
| `deepseek-flash` | Small | $0.30 | $0.006 | $1.20 | Unavailable |
| `deepseek-reasoner` | Legacy | Unavailable | Unavailable | Unavailable | Unavailable |

> `deepseek-reasoner` (R1 legacy alias) is intentionally marked unavailable because its standalone rate is not listed in the verified V4 pricing table. Meterline excludes it from dollar totals and recommendations rather than treating its price as `$0`.

---

## Groq (Hosted Open-Weight)
- **Official URL:** https://groq.com/pricing (supported models: https://console.groq.com/docs/supported-models)
- **Enterprise note:** Self-serve Meta Llama 3.1 8B / 3.3 70B tiers on Groq require *Contact Sales* and are therefore not included with fabricated rates.
- **Stacking rule:** Groq **prohibits stacking** Batch API (`50%` off) with prompt caching. The cost engine computes each independently and applies only the single larger saving.

| Model ID | Tier | Input | Cached Input | Output | Batch |
| --- | --- | ---: | ---: | ---: | :---: |
| `qwen/qwen3.8-27b` (Preview) | Flagship | $0.80 | Unavailable | $4.00 | 50% off |
| `openai/gpt-oss-120b` | Mid | $0.33 | $0.17 | $0.71 | 50% off |
| `openai/gpt-oss-20b` | Small | $0.17 | Unavailable | $0.36 | 50% off |

---

## Meterline Committed-Capacity Discount Disclosure

The **20% Meterline discount** shown separately on the Results Dashboard and in `>$1,000/mo` CTAs is an **illustrative flat assumption** applied to the optimized list-price monthly spend. It is never mixed into provider list-price lever savings.
