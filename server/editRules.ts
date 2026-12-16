import { normalize, type Design } from "../src/posterModel";
/**
 * Per-category edit rule.
 *
 * The user sets the editing rule once (inside a category) and every poster from
 * that category is then edited the same way. The rule is stored on the server so
 * it survives a browser change and is available to the pipeline step that edits
 * posters.
 */

import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.resolve(process.cwd(), "server", ".data");
const RULES_FILE = path.join(DATA_DIR, "edit-rules.json");

export type EditRule = {
  design?: Design;
  categoryId: string;
  /** Free-text instruction, e.g. "keep the headline, swap colours to our brand". */
  instruction: string;
  tone: string;
  palette: string;
  ratio: string;
  /** What to keep from the original post. */
  keepText: boolean;
  keepLayout: boolean;
  keepColours: boolean;
  /** Turned on only when the user explicitly saved the rule. */
  enabled: boolean;
  updatedAt: string;
};

type Rules = Record<string, EditRule>;

function readAll(): Rules {
  try {
    const parsed = JSON.parse(fs.readFileSync(RULES_FILE, "utf8")) as Rules;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(rules: Rules) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(RULES_FILE, JSON.stringify(rules, null, 2), "utf8");
}

export function getRule(categoryId: string): EditRule | null {
  if (!categoryId) return null;
  return readAll()[categoryId] || null;
}

export function getAllRules(): EditRule[] {
  return Object.values(readAll());
}

export function saveRule(input: Partial<EditRule> & { categoryId: string }): EditRule {
  if (input.design?.cuts?.length || input.design?.postId) throw Error("Selections belong to a single poster.");
  const all = readAll();
  const rule: EditRule = {
    categoryId: input.categoryId,
    design: input.design ? normalize(input.design) : undefined,
    instruction: String(input.instruction || "").slice(0, 2000),
    tone: String(input.tone || "Bold"),
    palette: String(input.palette || "mint"),
    ratio: String(input.ratio || "4:5"),
    keepText: input.keepText !== false,
    keepLayout: input.keepLayout === true,
    keepColours: input.keepColours === true,
    enabled: input.enabled !== false,
    updatedAt: new Date().toISOString()
  };
  all[rule.categoryId] = rule;
  writeAll(all);
  return rule;
}

export function removeRule(categoryId: string): EditRule | null {
  const all = readAll();
  const found = all[categoryId] || null;
  delete all[categoryId];
  writeAll(all);
  return found;
}
