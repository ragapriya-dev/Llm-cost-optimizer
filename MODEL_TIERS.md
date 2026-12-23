# Model Quality Tiers by Task Type — Meterline

Quality tiers are assigned **per task type**, not simply by model popularity or parameter count. Tiers map directly to `task_tiers` in [`backend/app/data/catalog.py`](backend/app/data/catalog.py).

- **Frontier (`frontier`)**: Suitable for `must_stay_frontier` workloads where accuracy and reasoning ceiling take priority.
- **Mid (`mid`)**: Balanced production tier suitable for `good_enough` workloads (and safe routine routing).
- **Budget (`budget`)**: Compact, low-cost tier suitable for `cheapest_that_works` workloads.

*Note: `deepseek-reasoner` is excluded from automated recommendations because its standalone rate is not verified in the current V4 pricing schedule.*

## Public Evidence Sources Used

- Artificial Analysis Intelligence & Cost Index: https://artificialanalysis.ai/
- LMArena / Chatbot Arena & Agent Index: https://arena.ai/
- SWE-bench Coding Leaderboard: https://www.swebench.com/
- Vals AI Benchmark Suite: https://www.vals.ai/
- Hugging Face Open/Agent Evaluation Indexes: https://huggingface.co/
- OpenAI API Documentation & Pricing: https://openai.com/api/pricing/
- Anthropic Claude Pricing & Tier Positioning: https://claude.com/pricing#api
- Google Gemini API Docs: https://ai.google.dev/gemini-api/docs/pricing
- Mistral Documentation: https://docs.mistral.ai/
- Groq Supported Models Docs: https://console.groq.com/docs/supported-models

---

## 1. Chat (`chat`)

| Tier | Models | Evidence Basis |
| --- | --- | --- |
| **Frontier** | `gpt-6.3-astra`, `gpt-6.2-sol`, `claude-opus-5-6`, `claude-sonnet-5-6`, `gemini-4-carbon`, `gemini-4-neon`, `deepseek-v4-pro` | Artificial Analysis & LMArena Knowledge/Conversation indexes; provider flagship/workhorse positioning. |
| **Mid** | `gpt-6.1-terra`, `gemini-4-hydrogen`, `mistral-large-latest`, `mistral-medium-3.5`, `mistral-small-latest`, `deepseek-flash`, `qwen/qwen3.8-27b`, `openai/gpt-oss-120b` | Competitive quality-to-cost placement on LMArena/Artificial Analysis and official provider production-tier guidance. |
| **Budget** | `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `ministral-3b-latest`, `openai/gpt-oss-20b` | Provider compact/high-throughput tiers positioned for simple chat and triage. |

## 2. Classification / Extraction (`classification_extraction`)

Structured labeling and extraction require lower open-ended creativity than coding or agentic planning, allowing strong mid/large models to hit frontier-equivalent reliability at far lower cost.

| Tier | Models | Evidence Basis |
| --- | --- | --- |
| **Frontier** | `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `claude-opus-5-6`, `claude-sonnet-5-6`, `gemini-4-carbon`, `gemini-4-neon`, `gemini-4-hydrogen`, `mistral-large-latest`, `deepseek-v4-pro`, `deepseek-flash` | Provider structured-output positioning and LMArena intelligence-to-cost frontier results. |
| **Mid** | `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `mistral-medium-3.5`, `mistral-small-latest`, `qwen/qwen3.8-27b`, `openai/gpt-oss-120b` | Official provider guidance for high-volume classification/extraction (OpenAI Luna, Anthropic Haiku 5.5, Gemini Flash-Lite). |
| **Budget** | `ministral-3b-latest`, `openai/gpt-oss-20b` | Ultra-compact edge/LPU models optimized for simple tagging and routing. |

## 3. Summarisation (`summarisation`)

| Tier | Models | Evidence Basis |
| --- | --- | --- |
| **Frontier** | `gpt-6.3-astra`, `gpt-6.2-sol`, `claude-opus-5-6`, `claude-sonnet-5-6`, `gemini-4-carbon`, `gemini-4-neon`, `gemini-4-hydrogen`, `mistral-large-latest`, `deepseek-v4-pro` | Long-context 256K–1M windows with top document-reasoning scores on Artificial Analysis / provider docs. |
| **Mid** | `gpt-6.1-terra`, `gemini-3.5-flash-lite`, `mistral-medium-3.5`, `mistral-small-latest`, `deepseek-flash`, `qwen/qwen3.8-27b`, `openai/gpt-oss-120b` | Strong cost-performance ratio for digest and meeting-note summarisation. |
| **Budget** | `gpt-6-luna`, `claude-haiku-5-5`, `ministral-3b-latest`, `openai/gpt-oss-20b` | Fast lightweight models suited for short-form summaries. |

## 4. Code Generation (`code_generation`)

Code generation carries high defect cost; therefore **routing is disabled** when `must_stay_frontier` is selected, and fewer models qualify as `frontier`.

| Tier | Models | Evidence Basis |
| --- | --- | --- |
| **Frontier** | `gpt-6.3-astra`, `claude-opus-5-6`, `gemini-4-carbon`, `gemini-4-neon`, `deepseek-v4-pro` | SWE-bench (swebench.com) and Vals AI coding evaluations highlighting top resolution rates and cost-per-resolved-issue. |
| **Mid** | `gpt-6.2-sol`, `gpt-6.1-terra`, `claude-sonnet-5-6`, `gemini-4-hydrogen`, `mistral-large-latest`, `mistral-medium-3.5`, `deepseek-flash`, `qwen/qwen3.8-27b`, `openai/gpt-oss-120b` | Production mid-tier coding models for boilerplate, tests, and moderate refactors. |
| **Budget** | `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `mistral-small-latest`, `ministral-3b-latest`, `openai/gpt-oss-20b` | Suitable only for trivial snippet transforms or syntax fixes. |

## 5. RAG / Q&A (`rag_qa`)

| Tier | Models | Evidence Basis |
| --- | --- | --- |
| **Frontier** | `gpt-6.3-astra`, `gpt-6.2-sol`, `claude-opus-5-6`, `claude-sonnet-5-6`, `gemini-4-carbon`, `gemini-4-neon`, `gemini-4-hydrogen`, `mistral-large-latest`, `deepseek-v4-pro` | High-context faithfulness and grounded Q&A positioning across Artificial Analysis and official provider docs. |
| **Mid** | `gpt-6.1-terra`, `mistral-medium-3.5`, `mistral-small-latest`, `deepseek-flash`, `qwen/qwen3.8-27b`, `openai/gpt-oss-120b` | Reliable grounded extraction with lower token spend. |
| **Budget** | `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `ministral-3b-latest`, `openai/gpt-oss-20b` | Best for simple lookup questions over clean, short passages. |

## 6. Agentic / Multi-Step (`agentic_multistep`)

Multi-step tool-calling errors compound across turns, so only top reasoning flagships remain `frontier`.

| Tier | Models | Evidence Basis |
| --- | --- | --- |
| **Frontier** | `gpt-6.3-astra`, `claude-opus-5-6`, `gemini-4-carbon` | LMArena Agent Index, Artificial Analysis, and SWE-bench agentic harness leaders. |
| **Mid** | `gpt-6.2-sol`, `gpt-6.1-terra`, `claude-sonnet-5-6`, `gemini-4-neon`, `gemini-4-hydrogen`, `mistral-large-latest`, `mistral-medium-3.5`, `deepseek-v4-pro` | Capable tool-use workhorses for constrained multi-step workflows. |
| **Budget** | `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `mistral-small-latest`, `ministral-3b-latest`, `deepseek-flash`, `qwen/qwen3.8-27b`, `openai/gpt-oss-120b`, `openai/gpt-oss-20b` | Recommended only for shallow, tightly constrained tool routing. |
