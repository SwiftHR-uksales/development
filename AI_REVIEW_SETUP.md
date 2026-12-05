# Local checks and forecasting

The current release uses only SwiftHR’s existing invoice parser and a local least-squares monthly trend. It makes no external model requests, adds no AI credentials or metered AI provider, and never modifies payroll, source invoice fields or approvals. This is not a local LLM.

Forecasts require at least three consecutive complete calendar months, use at most six, exclude the current month, and do not fill missing months with invented zero values. They display historical fitting error, not a confidence interval. Payroll currencies remain separate. No estimate is generated from more than 1,000 source rows because partial inputs could mislead.

A future local LLM can be evaluated separately for supplier-layout extraction, with model size, browser/device resources and accuracy benchmarks reviewed first. Payroll arithmetic should remain deterministic regardless of model choice.
