# AI Ethics & Responsible AI
> Detecting and mitigating model bias, explaining black-box predictions with SHAP and LIME, protecting user privacy, and building practical safety guardrails.
---
## Detecting & Mitigating AI Bias
Machine Learning models do not invent prejudice out of thin air — they **amplify patterns already present in historical data**. If past hiring or loan decisions favored one group, a model trained on that history will reproduce and scale that unfairness.

Common sources of bias:
- **Sampling bias** — Training a face or voice recognizer mostly on one demographic or accent, causing high error rates on everyone else.
- **Proxy variables** — Even if you delete `gender` or `caste` from a table, columns like `pin_code` or `school_name` can act as indirect proxies.
- **Feedback loops** — Sending more inspections to one neighborhood generates more recorded violations there, which convinces the model to send even more inspections.

Always slice evaluation metrics **by subgroup** (e.g. Precision, Recall, and False Positive Rate across regions, age groups, or languages), not just one overall average.

Let's check **Demographic Parity** and **Equal Opportunity (True Positive Rate)** across two groups in runnable Python:

```run
# (group, actual_qualified, model_approved)
outcomes = [
    ("Group A", 1, 1), ("Group A", 1, 1), ("Group A", 1, 1), ("Group A", 0, 0),
    ("Group B", 1, 1), ("Group B", 1, 0), ("Group B", 1, 0), ("Group B", 0, 0),
]

for grp in ["Group A", "Group B"]:
    rows = [r for r in outcomes if r[0] == grp]
    pos = [r for r in rows if r[1] == 1]
    approval_rate = sum(r[2] for r in rows) / len(rows)
    tpr = sum(r[2] for r in pos) / len(pos)
    print(f"{grp}: approval_rate={approval_rate:.0%}, true_positive_rate={tpr:.0%}")
```

## Explainable AI (SHAP & LIME)
In healthcare, banking, and education, *"the model said No"* is not an acceptable answer. **Explainable AI (XAI)** opens the black box:

| Tool | Core idea | Scope | Strength |
|---|---|---|---|
| **SHAP** (SHapley Additive exPlanations) | Uses cooperative game theory to divide a prediction's credit fairly across every feature | Both **local** (one student/applicant) and **global** (whole dataset) | Mathematically consistent; very fast for tree models (`TreeExplainer`) |
| **LIME** | Perturbs one input slightly and fits a tiny linear model around that point | **Local** (single prediction) | Model-agnostic — works on tabular, text, and images |

```python
import shap

explainer = shap.TreeExplainer(xgb_model)
shap_values = explainer.shap_values(X_test)
# Shows exactly how much each feature pushed a single prediction up or down
shap.plots.waterfall(explainer(X_test)[0])
```

## Data Privacy & Synthetic Data Generation
Real user data often contains **Personally Identifiable Information (PII)**: names, phone numbers, Aadhaar/PAN numbers, medical records, and emails.
- **Data Minimization** — Never send raw PII to third-party LLM APIs if the task doesn't need it. Strip or hash identifiers before prompting or training.
- **Differential Privacy** — Adds carefully calibrated mathematical noise during training or analytics so no individual person's record can be reconstructed.
- **Synthetic Data** — Generates realistic artificial rows (preserving statistical distributions) for testing, balancing rare classes, and sharing datasets safely across teams.

Let's run a practical **PII redactor** that strips emails and 10-digit phone numbers before text is logged or sent to an external API:

```run
import re

def redact_pii(text):
    text = re.sub(r"[\w.+-]+@[\w-]+\.[\w.-]+", "[EMAIL]", text)
    text = re.sub(r"\b[6-9]\d{9}\b", "[PHONE]", text)
    return text

msg = "Hi, I am Rohan. Call me at 9876543210 or email rohan.k@example.com about my fee."
print(redact_pii(msg))
```

## Responsible AI Guardrails
Shipping Generative AI or ML in production requires defense in depth — never rely on a single prompt line saying *"please be safe"*:

@art flow
{"items":[["1. Input Guardrails","Block PII leaks, prompt injection, and abusive inputs"],["2. Grounded Execution","Use RAG citations, strict schemas, and least-privilege tools"],["3. Output Guardrails","Validate format, filter unsafe content, check faithfulness"],["4. Human-in-the-Loop","Require human approval for high-stakes decisions"]]}
Four layers of guardrails for responsible production AI systems.
@end

::: mistake
Assuming that removing a sensitive column (like `gender`) guarantees a fair model. Always audit actual model predictions across subgroups after training.
:::

::: ask What is the difference between Global and Local explainability?
**Global explainability** explains which features matter most to the model overall across the whole dataset. **Local explainability** explains why the model made *one specific prediction* for one individual user (e.g. why *this* loan application was declined).
:::

::: try Extend the `redact_pii` function to also mask 12-digit ID numbers formatted like `1234 5678 9012` with `[ID]`.
```run
import re

def redact_all(text):
    text = re.sub(r"[\w.+-]+@[\w-]+\.[\w.-]+", "[EMAIL]", text)
    text = re.sub(r"\b\d{4}\s?\d{4}\s?\d{4}\b", "[ID]", text)
    return text

print(redact_all("User ID 1234 5678 9012 registered with a@b.com"))
```
:::
