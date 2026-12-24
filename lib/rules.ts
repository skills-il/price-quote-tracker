/**
 * Rules: figures the App relies on that change over time (a rate, a ceiling, a fee), each with its
 * source and the dates it holds. They live in rules.json, never inline in code, so they can be
 * updated when the rule changes. See rules.example.json for the shape, and AGENTS.md for how to
 * start using one (`rules: file` in APP.md).
 */
export type Rule = {
  key: string;
  label_he: string;
  label_en: string;
  value: number | string | Record<string, unknown>;
  source_url: string;
  effective_from: string;
  effective_until?: string | null;
};

export type RulesFile = { rules: Rule[] };

/** The value of a rule on a given day (default: today). Throws when no version covers that day. */
export function getRule(file: RulesFile, key: string, on: string = new Date().toISOString().slice(0, 10)): Rule {
  const match = file.rules.find(
    (r) => r.key === key && r.effective_from <= on && (r.effective_until == null || on <= r.effective_until),
  );
  if (!match) throw new Error(`No rule "${key}" in force on ${on}`);
  return match;
}
