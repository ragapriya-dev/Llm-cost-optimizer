# Customer Conversations — LLM Cost Optimizer

> **Human interview count:** **3 of 3 genuine human interviews documented.** Any AI-generated feedback is excluded from this count.  
> **Missing details:** Participant names/initials and consent status were not recorded and remain marked accordingly; Interview 1 date and duration remain unverified. No details have been invented.

---

## Interview 1 — Second-year B.Tech AI & ML student

**Participant name/initials:** Not recorded  
**Role/stage:** Second-year B.Tech Artificial Intelligence and Machine Learning student  
**Interview date:** Unverified  
**Duration:** Unverified  
**Consent status:** Unverified  
**API experience:** Primarily free-tier usage; introductory exposure to AI APIs. Has explored OpenAI, Google Gemini and other AI tools. No extensive paid API usage reported.

### Interview summary

The participant has a basic understanding of input tokens, output tokens and request-based pricing. However, estimating costs before implementing an AI feature remains difficult, especially when translating token usage into expected expenses at scale. They currently rely on provider dashboards and pricing information to understand usage.

The participant has not experienced a significant unexpected API bill, mainly because their usage is limited and mostly free-tier. They prefer setting usage limits and initially entering estimated usage manually rather than sharing sensitive API credentials.

They consider cost, output quality, speed, accuracy and project requirements when selecting a model. They also see value in routing simple tasks to cheaper models while reserving more capable models for complex tasks. Caching and batch processing were identified as useful ways to reduce unnecessary API requests.

### Verbatim quotes

- "Understanding how token usage translates into actual costs and predicting expenses at scale."
- "I would prefer entering estimated usage initially because it is simple and avoids sharing sensitive API credentials."
- "An accurate real-time cost estimation and optimization feature that recommends the most cost-effective AI model while maintaining good output quality."

### Key product takeaways and surprise

The participant's strongest interest was in accurate cost estimation and model recommendations. A useful report should show expected monthly cost, token consumption, model pricing, trends and potential savings. Trust depends on transparent calculations, accuracy and privacy.

**Product impact:** Prioritize manual workload input, transparent cost calculations, model comparisons and understandable optimization recommendations.

---

## Interview 2 — Final-year CS/IT student and indie developer

**Participant name/initials:** Not recorded  
**Role/stage:** Final-year CS/IT student; indie developer building AI-powered side projects  
**Institution:** Sathyabama University  
**Interview date:** December 26, 2026  
**Duration:** 10 minutes  
**Consent status:** Unverified  
**API experience:** Primarily free tiers and trial credits, with some small paid usage in production-like flows. Has integrated OpenAI and Gemini APIs, and occasionally explored Anthropic and open-weight APIs.

### Interview summary

The participant understands input and output token pricing and noted that output tokens are generally more expensive. They highlighted that long prompts, retries and unexpected loops can increase API expenses. They use provider dashboards, usage alerts and backend request logs to monitor consumption. Test loops and unthrottled retries have previously consumed credits.

They identified cached versus uncached tokens, reasoning tokens, multimodal usage and tool calls as sources of pricing complexity. They also explained that choosing a model based only on its listed token price can be misleading: quality, latency, reliability and retries affect the actual cost.

Their current approach is to use powerful models for complex reasoning and smaller models for simpler tasks such as formatting or classification. They want model recommendations to include quality comparisons and allow manual overrides.

### Verbatim quotes

- "Cheap models save money until a subtle hallucination forces a retry or manual fix."
- "I’d start with manual estimates first, then connect read-only keys or logs once I see it’s accurate."
- "A what-if simulator on real request logs that shows exact cost savings alongside output quality diffs before switching models."

### Key product takeaways and surprise

The strongest insight was that a cheaper model does not necessarily produce lower overall costs if poor output quality causes retries or manual corrections.

**Product impact:** Add transparent pricing sources and dates, endpoint-level cost breakdowns, a what-if simulator, quality-aware model recommendations and a manual-first, read-only integration approach.

---

## Interview 3 — Second-year B.Tech AI & ML student

**Participant name/initials:** Not recorded  
**Role/stage:** Second-year B.Tech Artificial Intelligence and Machine Learning student  
**Interview date:** December 26, 2026  
**Duration:** Approximately 8–9 minutes  
**Consent status:** Unverified  
**API experience:** Primarily free-tier and trial usage, with introductory API experience. Has explored OpenAI and Google Gemini. No significant paid API usage reported.

### Interview summary

The participant has a foundational understanding of input tokens, output tokens, request pricing and model selection. They explained that predicting API expenses before implementation can be difficult because consumption depends on user activity, prompt length, response size, selected model and request frequency.

They currently use provider dashboards, usage statistics and pricing documentation to understand costs. They have not personally experienced an unexpectedly high API bill because their usage is mainly free-tier, but recognize that uncontrolled API calls can increase expenses.

The participant considers cost alongside model performance, output quality, latency and context requirements. They believe an estimator would be useful before development and would value recommendations that compare cheaper models without ignoring quality. They also identified automatic model routing, caching and batching as useful optimization techniques.

For privacy reasons, they prefer manually entering estimated usage before connecting an account or sharing credentials.

### Verbatim quotes

- "Estimating API expenses in advance can be challenging because actual consumption depends on user activity, prompt length, response size, model selection, and request frequency."
- "I would initially prefer manually entering estimated usage because it offers a convenient way to evaluate potential costs without sharing sensitive API credentials."
- "An intelligent AI cost optimization engine that estimates expenses before implementation and recommends the most cost-effective model based on task complexity, expected usage, and required output quality."

### Key product takeaways and surprise

The participant's feedback reinforced the importance of pre-implementation cost estimation and privacy-conscious onboarding. Their lack of a personal high-bill experience also highlights that not every potential user is already paying for substantial API usage.

**Product impact:** Keep manual estimation accessible, explain pricing clearly, and provide quality-aware model recommendations with optional optimization features.

---

## Cross-interview findings

1. **Cost predictability:** All three participants identified difficulty estimating API costs before implementation.
2. **Model selection:** Price alone is insufficient; quality, latency, accuracy and task complexity matter.
3. **Privacy:** Manual usage entry is a preferred starting point before account or credential connections.
4. **Optimization:** Model routing, caching and batching were repeatedly identified as useful cost-saving techniques.
5. **Transparency:** Users want understandable calculations, current pricing information and clear savings estimates.

## Product decisions informed by these conversations

- Support manual workload and usage inputs.
- Show transparent input/output token calculations and estimated costs.
- Compare models using both cost and task suitability.
- Explain optimization recommendations instead of presenting unexplained savings.
- Keep account connections optional and privacy-conscious.
- Provide a what-if comparison experience for evaluating potential savings.

## Research limitations

- This is a small qualitative sample of three student/developer participants.
- Two participants primarily use free tiers and trial credits; one reported some small paid API usage.
- The interviews do not represent a broad sample of production AI API customers.
- Participant names/initials and consent status were not recorded in the available notes.
- Interview date and duration are unverified for Participant 1.
- Findings are directional and should not be treated as statistically representative.

---

## Discovery Interview Script (Reference)

1. Walk me through how your team currently uses LLM APIs in production (models, approximate volumes, main tasks).
2. The last time your monthly LLM invoice surprised you, what caused it and how did you investigate?
3. Have you evaluated model downgrades, prompt caching, or 24-hour batch APIs? What stopped you from adopting them?
4. When you need finance or CTO approval to change models or commit spend, what evidence do they ask for?
5. If a tool offered a flat 20% discount via committed capacity vs. a flat monthly FinOps dashboard fee, which would you trust more—and why?
6. *(Live walkthrough)* Show `/calculator` or `/results` and note where the participant hesitates, questions an assumption, or asks for missing data.
