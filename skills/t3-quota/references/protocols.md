# Supported Protocols & Official APIs (`v2.0.0`)

Single source of truth: `src/shared/protocol_specs.json` (validated by `schemas/protocol_specs.schema.json`).

| Protocol ID | Provider / Gateway | Endpoint(s) | Auth / Notes |
|---|---|---|---|
| `oneapi` / `newapi` / `onehub` / `donehub` / `workbuddy` | Token-level pool/quota | `/api/usage/token/` (+ billing fallback) | `Authorization: Bearer <key>` |
| `newapi-user` | Account-level New-API | `/api/user/self` | Requires `userId` + `New-Api-User` header, `quotaPerUnit` (default `500000`) |
| `litellm` | LiteLLM Proxy | `/key/info` | Reads `max_budget`, `spend`, `budget_reset_at` |
| `openai_org` | OpenAI Admin Costs | `/v1/organization/costs` | Admin key; sums monthly spend (optional `budgetTotal`) |
| `anthropic_org` | Anthropic Admin Cost | `/v1/organizations/cost_report` | `x-api-key` + `anthropic-version: 2023-06-01` (optional `budgetTotal`) |
| `openrouter` | OpenRouter | `/api/v1/credits`, `/api/v1/auth/key` | Falls back to key-level limit |
| `credits` / `veloera` / `sub2api` | Credits gateways | `/v1/credits`, `/api/v1/credits` | Supports USD/CNY |
| `deepseek` | DeepSeek Official | `/user/balance` | Prefers CNY, preserves granted/topped-up metadata |
| `siliconflow` | SiliconFlow | `/v1/user/info` | `totalBalance` / `balance` |
| `kimi` / `moonshot` | Kimi / Moonshot | `/v1/users/me/balance` | Coding Plan windows or balance |
| `glm` / `zhipu` | Zhipu GLM | `/api/monitor/usage/quota/limit`, `/api/paas/v4/account/balance` | Coding Plan windows or balance |
| `qwen` / `dashscope` | Alibaba Bailian / Qwen | `/v1/credits`, `/api/v1/credits` | Coding Plan windows or balance |
| `minimax` | MiniMax | `/v1/api/openplatform/coding_plan/remains` | Interval remains or balance |
| `openai_billing` | Legacy OpenAI Billing | `/dashboard/billing/credit_grants` | Compatibility fallback |
| `custom` | Any JSON endpoint | User relative path (`/…`) | Dot-path extraction (`balancePath`, `totalPath`, `usedPath`, `divisor`) |
| `budget` | Local Budget Ledger 2.0 | None (uses T3 `#/usage`) | `budgetCycle: "none" \| "monthly"`, `budgetResetDay: 1-28`, optional balance calibration |
