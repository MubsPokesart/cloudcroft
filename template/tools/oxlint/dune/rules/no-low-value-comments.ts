import { defineRule } from "@oxlint/plugins";

import { isInside } from "../shared/paths.ts";

import type { Comment, SourceCode } from "@oxlint/plugins";

const MAX_LINES = 3;
const PUBLIC_API_DIRECTORIES = ["packages"];
const DIRECTIVE =
  /^[\s*]*(?:(?:oxlint|eslint)-(?:disable|enable)|@ts-|global\s|@vitest-environment|<reference\b|#(?:end)?region\b)/u;
const TODO_MARKER = /\b(?:TODO|FIXME|XXX|HACK)\b/u;
const TRACKED_TODO = /\bTODO\(#\d+\)/u;
const FILLER =
  /^(?:this|the following|here we|now we|below)\b.*\b(?:function|method|code|line|block|component|variable|hook)\b/iu;
const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "as",
  "be",
  "by",
  "for",
  "from",
  "in",
  "is",
  "it",
  "of",
  "on",
  "or",
  "our",
  "the",
  "then",
  "this",
  "to",
  "we",
  "with",
]);

function looksLikeCode(line: string): boolean {
  return (
    /[;{}]$/u.test(line) ||
    /^(?:import|export)\s.+\sfrom\s/u.test(line) ||
    /^(?:const|let|var)\s+[\w$[{]/u.test(line) ||
    /^(?:await\s+)?[\w$][\w$.]*\(.*\);?$/u.test(line) ||
    /^<\/?[A-Za-z][\w.]*(?:\s|>|\/>)/u.test(line) ||
    /^return\s.*;$/u.test(line)
  );
}

function contentLines(comment: Comment): string[] {
  return comment.value
    .split(/\r?\n/u)
    .map((line) => line.replace(/^\s*\*?\s?/u, "").trim())
    .filter((line) => line !== "" && line !== "*");
}

function splitWords(text: string): string[] {
  return text
    .replaceAll(/([a-z0-9])([A-Z])/gu, "$1 $2")
    .toLowerCase()
    .split(/[^a-z]+/u)
    .filter((word) => word.length > 0)
    .map((word) => (word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word));
}

function nextSourceLine(sourceCode: SourceCode, comment: Comment): string {
  const after = sourceCode.text.slice(comment.range[1]);
  const lineBreak = after.indexOf("\n");
  if (lineBreak === -1 || after.slice(0, lineBreak).trim() !== "") return "";
  return after.slice(lineBreak + 1).split(/\r?\n/u, 1)[0] ?? "";
}

function restatesNextLine(sourceCode: SourceCode, comment: Comment, text: string): boolean {
  if (FILLER.test(text)) return true;
  const commentWords = splitWords(text).filter((word) => !STOP_WORDS.has(word));
  if (commentWords.length === 0) return false;
  const codeWords = new Set(splitWords(nextSourceLine(sourceCode, comment)));
  return commentWords.every((word) => codeWords.has(word));
}

function isExportedPackageDoc(filename: string, sourceCode: SourceCode, comment: Comment): boolean {
  if (comment.type !== "Block" || !comment.value.startsWith("*")) return false;
  if (!isInside(filename, PUBLIC_API_DIRECTORIES)) return false;
  return sourceCode.text.slice(comment.range[1]).trimStart().startsWith("export ");
}

function isAdjacent(sourceCode: SourceCode, previous: Comment, next: Comment): boolean {
  const gap = sourceCode.text.slice(previous.range[1], next.range[0]);
  return previous.type === "Line" && next.type === "Line" && /^[ \t]*\r?\n[ \t]*$/u.test(gap);
}

function isIsolated(
  sourceCode: SourceCode,
  comments: readonly Comment[],
  index: number,
  runLength: number,
): boolean {
  const current = comments[index];
  const next = comments[index + 1];
  if (current === undefined || runLength !== 1) return false;
  return next === undefined || !isAdjacent(sourceCode, current, next);
}

/** t3code-style comment hygiene: comments must explain *why*, briefly, without dead code. */
export const noLowValueCommentsRule = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow commented-out code, comments that restate the next line, comment blocks over 3 lines, and untracked TODOs.",
    },
    messages: {
      commentedOutCode:
        "Delete commented-out code; git keeps history (AGENTS.md: dune/no-low-value-comments).",
      restating:
        "This comment restates the code below it. Delete it, or explain *why* instead of *what* (AGENTS.md: dune/no-low-value-comments).",
      tooLong:
        "Comment blocks are capped at 3 lines. Move long explanations into docs/ or a well-named function (AGENTS.md: dune/no-low-value-comments). JSDoc is allowed on exported packages/* APIs.",
      untrackedTodo:
        "Link TODOs to an issue as `TODO(#123): …`; FIXME/XXX/HACK are not allowed (AGENTS.md: dune/no-low-value-comments).",
    },
  },
  create(context) {
    const { sourceCode, filename } = context;
    return {
      Program() {
        const comments = sourceCode
          .getAllComments()
          .filter((comment) => !DIRECTIVE.test(comment.value) && !comment.value.startsWith("!"));
        let runStart = 0;
        for (const [index, comment] of comments.entries()) {
          const previous = comments[index - 1];
          if (previous === undefined || !isAdjacent(sourceCode, previous, comment))
            runStart = index;
          const runLength = index - runStart + 1;
          const lines = contentLines(comment);
          const text = lines.join(" ");
          const isDoc = comment.type === "Block" && comment.value.startsWith("*");

          if (TODO_MARKER.test(text) && !TRACKED_TODO.test(text)) {
            context.report({ node: comment, messageId: "untrackedTodo" });
          } else if (!isDoc && lines.some((line) => looksLikeCode(line))) {
            context.report({ node: comment, messageId: "commentedOutCode" });
          } else if (lines.length > MAX_LINES || runLength === MAX_LINES + 1) {
            if (!isExportedPackageDoc(filename, sourceCode, comment)) {
              context.report({ node: comment, messageId: "tooLong" });
            }
          } else if (
            !isDoc &&
            isIsolated(sourceCode, comments, index, runLength) &&
            restatesNextLine(sourceCode, comment, text)
          ) {
            context.report({ node: comment, messageId: "restating" });
          }
        }
      },
    };
  },
});
