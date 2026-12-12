import { createHmac } from "node:crypto";

/** Domain separator for AI budget-key HMAC material. */
export const AI_BUDGET_HMAC_DOMAIN = "psychelab.ai.budget.v1" as const;

export type BudgetHmacOptions = Readonly<{
  secret: string;
  keyVersion: string;
}>;

/**
 * Domain-separated HMAC-SHA-256 of a budget key.
 * Persisted identifiers must store the hex digest and the key version used.
 */
export function hmacBudgetKey(
  budgetKey: string,
  options: BudgetHmacOptions,
): string {
  if (options.secret.length < 16) {
    throw new TypeError("AI budget HMAC secret is too short");
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/u.test(options.keyVersion)) {
    throw new TypeError("AI budget HMAC key version is invalid");
  }
  return createHmac("sha256", options.secret)
    .update(`${AI_BUDGET_HMAC_DOMAIN}\0${options.keyVersion}\0`, "utf8")
    .update(budgetKey, "utf8")
    .digest("hex");
}
