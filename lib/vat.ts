import rulesFile from '../rules.json' with { type: 'json' };
import { getRule, type RulesFile } from './rules.ts';

const file = rulesFile as RulesFile;
const first = file.rules.filter((r) => r.key === 'vat_rate').map((r) => r.effective_from).sort()[0];
/** An old quote from before the first rate we know is shown with that one: one wrong date must not close the App. */
const rule = (day: string) => getRule(file, 'vat_rate', day < first ? first : day);

/** The VAT rate in percent on a given day, from rules.json. */
export const vatRate = (day: string) => Number(rule(day).value);
export const vatSource = (day: string) => rule(day).source_url;
