  function renderRelayDraftForm(ctx) {
    const { h, t, styles, field, draft, patchDraft, relayBusy, runDetect, runTest, runSave, setDraft } = ctx;
    const { btnStyle, primaryBtnStyle, inputStyle } = styles;
    const isBudget = draft.protocol === "budget";
    const isNewapiUser = draft.protocol === "newapi-user";
    const isCustom = draft.protocol === "custom";
    const authPayload = () => ({
      ...draft,
      apiKeyEnv: draft.authMode === "env" ? draft.apiKeyEnv : "",
      secretRef: draft.authMode === "secret" ? draft.secretRef : "",
      secretValue: draft.authMode === "secret" ? draft.secretValue : "",
      headers: parseHeadersText(draft.headersText),
    });

    return h("div", {
      key: "relayDraftForm",
      style: {
        display: "flex", flexDirection: "column", gap: "8px", padding: "12px", marginTop: "6px",
        borderRadius: "10px", border: "1px solid var(--border, rgba(128,128,128,0.26))",
        background: "rgba(128,128,128,0.04)",
      },
    },
    h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" } },
      field(t("协议模板", "Protocol"), h("select", {
        style: inputStyle, value: draft.protocol,
        onChange: (ev) => {
          const pid = ev.target.value;
          const preset = RELAY_PRESETS.find((x) => x.id === pid);
          patchDraft({
            protocol: pid,
            ...(preset && preset.baseURL && !draft.baseURL ? { baseURL: preset.baseURL } : {}),
            ...(preset && preset.apiKeyEnv && !draft.apiKeyEnv ? { apiKeyEnv: preset.apiKeyEnv, authMode: "env" } : {}),
            ...(preset && preset.unit != null ? { unit: preset.unit } : {}),
            ...(preset && preset.endpoint ? { endpoint: preset.endpoint, balancePath: preset.balancePath } : {}),
            ...(preset && preset.budgetTotal ? { budgetTotal: preset.budgetTotal } : {}),
          });
        },
      }, ...RELAY_PRESETS.map((p) => h("option", { key: p.id, value: p.id }, t(p.label, p.en))))),
      field(t("归属分组", "Group"), h("select", { style: inputStyle, value: draft.carrier, onChange: (ev) => patchDraft({ carrier: ev.target.value }) },
        h("option", { value: "balances" }, t("余额独立分组", "Balances group")),
        h("option", { value: "dsh" }, t("DSH 子渠道", "Under DSH")),
        h("option", { value: "standalone" }, t("独立卡片", "Standalone card")),
        h("option", { value: "claude" }, t("Claude 子渠道", "Under Claude")),
        h("option", { value: "codex" }, t("Codex 子渠道", "Under Codex"))
      ))
    ),
    h("div", { style: { display: "grid", gridTemplateColumns: isBudget ? "1fr 1fr" : "1fr", gap: "8px" } },
      field(t("显示名称", "Label"), h("input", { style: inputStyle, placeholder: t("如 OpenAI 预算", "e.g. OpenRouter"), value: draft.label, onChange: (ev) => patchDraft({ label: ev.target.value }) })),
      isBudget ? field(t("月预算（0=纯花费）", "Budget (0=spend only)"), h("input", { style: inputStyle, placeholder: "50", value: draft.budgetTotal, onChange: (ev) => patchDraft({ budgetTotal: ev.target.value }) })) : null
    ),
    isBudget
      ? h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" } },
          field(t("统计来源（all/codex/claude）", "Provider filter"), h("input", { style: inputStyle, placeholder: "all", value: draft.budgetProvider, onChange: (ev) => patchDraft({ budgetProvider: ev.target.value }) })),
          field(t("账期模式", "Cycle"), h("select", { style: inputStyle, value: draft.budgetCycle, onChange: (ev) => patchDraft({ budgetCycle: ev.target.value }) },
            h("option", { value: "none" }, t("累计 / 自定义起始", "Cumulative / start date")),
            h("option", { value: "monthly" }, t("每月自动重置", "Monthly auto-reset"))
          )),
          draft.budgetCycle === "monthly"
            ? field(t("每月重置日（1-28）", "Reset day (1-28)"), h("input", { style: inputStyle, type: "number", min: 1, max: 28, value: draft.budgetResetDay, onChange: (ev) => patchDraft({ budgetResetDay: ev.target.value }) }))
            : field(t("起始日期（可选 YYYY-MM-DD）", "Start date (optional)"), h("input", { style: inputStyle, placeholder: "2026-12-01", value: draft.budgetStart, onChange: (ev) => patchDraft({ budgetStart: ev.target.value }) })),
          field(t("实余校准（可选）", "Calibrate balance (opt)"), h("input", { style: inputStyle, placeholder: t("如 38.5", "e.g. 38.5"), value: draft.budgetCalibratedBalance, onChange: (ev) => patchDraft({ budgetCalibratedBalance: ev.target.value, budgetCalibratedAt: "" }) }))
        )
      : field(t("接口地址", "Base URL"), h("input", { style: inputStyle, placeholder: "https://api.example.com/v1", value: draft.baseURL, onChange: (ev) => patchDraft({ baseURL: ev.target.value }) })),
    !isBudget
      ? h("details", { style: { fontSize: "11px" } },
          h("summary", { style: { cursor: "pointer", opacity: 0.78 } }, t("自定义请求头（可选，最多 4 行 Key: Value）", "Custom headers (optional, up to 4 Key: Value lines)")),
          h("textarea", { rows: 3, placeholder: "X-API-Key: your-token", style: { ...inputStyle, height: "auto", padding: "6px 8px", marginTop: "4px", fontFamily: "monospace", fontSize: "11px" }, value: draft.headersText, onChange: (ev) => patchDraft({ headersText: ev.target.value }) })
        )
      : null,
    !isBudget
      ? h("div", { style: { display: "grid", gridTemplateColumns: "136px 1fr", gap: "8px" } },
          field(t("认证方式", "Auth mode"), h("select", { style: inputStyle, value: draft.authMode, onChange: (ev) => patchDraft({ authMode: ev.target.value }) },
            h("option", { value: "env" }, t("环境变量名", "Env var")),
            h("option", { value: "secret" }, t("本机加密槽", "Local secret"))
          )),
          draft.authMode === "env"
            ? field(t("环境变量名", "Env var name"), h("input", { style: inputStyle, placeholder: "API_KEY_ENV", value: draft.apiKeyEnv, onChange: (ev) => patchDraft({ apiKeyEnv: ev.target.value }) }))
            : field(t("密钥（DPAPI/0600）", "API Key"), h("input", { style: inputStyle, type: "password", placeholder: draft.secretRef ? t("留空保留原密钥", "Leave blank to keep") : t("输入密钥", "Enter key"), value: draft.secretValue, onChange: (ev) => patchDraft({ secretValue: ev.target.value }) }))
        )
      : null,
    isNewapiUser
      ? h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" } },
          field("New-Api-User ID", h("input", { style: inputStyle, placeholder: "1", value: draft.userId, onChange: (ev) => patchDraft({ userId: ev.target.value }) })),
          field(t("换算倍率", "Quota per unit"), h("input", { style: inputStyle, placeholder: "500000", value: draft.quotaPerUnit, onChange: (ev) => patchDraft({ quotaPerUnit: ev.target.value }) }))
        )
      : null,
    isCustom
      ? h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" } },
          field(t("相对路径", "Endpoint"), h("input", { style: inputStyle, placeholder: "/api/balance", value: draft.endpoint, onChange: (ev) => patchDraft({ endpoint: ev.target.value }) })),
          field(t("余额 JSON 路径", "balancePath"), h("input", { style: inputStyle, placeholder: "data.balance", value: draft.balancePath, onChange: (ev) => patchDraft({ balancePath: ev.target.value }) })),
          field(t("总额路径（可选）", "totalPath (opt)"), h("input", { style: inputStyle, placeholder: "data.total", value: draft.totalPath, onChange: (ev) => patchDraft({ totalPath: ev.target.value }) })),
          field(t("换算除数", "Divisor"), h("input", { style: inputStyle, placeholder: "1", value: draft.divisor, onChange: (ev) => patchDraft({ divisor: ev.target.value }) }))
        )
      : null,
    h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr 72px", gap: "8px" } },
      field(t("预警线（可选）", "Warn below"), h("input", { style: inputStyle, placeholder: "5", value: draft.warnBelow, onChange: (ev) => patchDraft({ warnBelow: ev.target.value }) })),
      field(t("告急线（可选）", "Hot below"), h("input", { style: inputStyle, placeholder: "1", value: draft.hotBelow, onChange: (ev) => patchDraft({ hotBelow: ev.target.value }) })),
      field(t("币种", "Unit"), h("input", { style: inputStyle, placeholder: "$", value: draft.unit, onChange: (ev) => patchDraft({ unit: ev.target.value }) }))
    ),
    h("div", { style: { display: "flex", gap: "6px", justifyContent: "flex-end", marginTop: "4px" } },
      !isBudget ? h("button", { type: "button", style: btnStyle, disabled: relayBusy, onClick: () => runDetect(authPayload()) }, t("探测", "Detect")) : null,
      h("button", { type: "button", style: btnStyle, disabled: relayBusy, onClick: () => runTest(authPayload()) }, t("测试", "Test")),
      h("button", { type: "button", style: primaryBtnStyle, disabled: relayBusy, onClick: runSave }, t("保存", "Save")),
      h("button", { type: "button", style: btnStyle, onClick: () => setDraft(null) }, t("取消", "Cancel"))
    ));
  }
