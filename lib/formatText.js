/*
 * =========================================================
 * SHARED TEXT FORMATTING UTILITY
 * =========================================================
 *
 * The analyzer sometimes returns prose (descriptions, impact,
 * recommendations) that contains literal line-break
 * representations instead of real newline characters:
 *
 *   - a literal backslash + n  ("\n" as two characters)
 *   - literal "<br>", "<br/>", or "<br />" tags
 *
 * When such text is rendered directly, the user sees the raw
 * escape sequence instead of a line break.
 *
 * This module converts those representations into real newline
 * characters. It is intentionally conservative:
 *
 *   - It NEVER returns HTML and NEVER uses innerHTML. The output
 *     is always plain text rendered through JSX text nodes, so any
 *     HTML-like or script-like content stays inert (visible as
 *     literal text, never executed).
 *   - It does not collapse or re-indent content, so source-code
 *     evidence keeps its indentation and meaningful escape
 *     sequences.
 *   - It is idempotent: running it on already-formatted text does
 *     not change it again.
 *
 * Two entry points, chosen by how the content is displayed:
 *
 *   formatProse(value)
 *     For ordinary prose (title, description, impact,
 *     recommendation). Converts BOTH a literal backslash-n and the
 *     "<br>" family into real newlines. Rendered with
 *     `whitespace-pre-line` so newlines show while text still wraps.
 *
 *   formatEvidence(value)
 *     For source-code evidence shown inside a <pre>. Converts only
 *     the "<br>" family (which is never meaningful source code and is
 *     almost always a line-break marker the model emitted) into real
 *     newlines, but PRESERVES a literal backslash-n and all
 *     indentation, because in code a backslash-n can be a meaningful
 *     escape sequence (for example inside a string literal). Real
 *     newlines are always preserved.
 */

const LITERAL_BACKSLASH_N = /\\r\\n|\\n|\\r/g;
const BR_TAG = /<br\s*\/?>/gi;
const ESCAPED_BR_TAG = /&lt;\s*br\s*\/?\s*&gt;/gi;
const MARKDOWN_CODE_BLOCK = /(```[\s\S]*?```|~~~[\s\S]*?~~~)/g;

function toText(value) {
  return typeof value === "string" ? value : "";
}

export function formatProse(value) {
  return toText(value)
    .replace(LITERAL_BACKSLASH_N, "\n")
    .replace(BR_TAG, "\n")
    .replace(ESCAPED_BR_TAG, "\n");
}

export function formatEvidence(value) {
  return toText(value).replace(BR_TAG, "\n").replace(ESCAPED_BR_TAG, "\n");
}

export function formatAskScoutMarkdown(value) {
  return toText(value)
    .split(MARKDOWN_CODE_BLOCK)
    .map((part, index) => {
      if (index % 2 === 1) {
        return part;
      }

      return part.replace(BR_TAG, "  \n").replace(ESCAPED_BR_TAG, "  \n");
    })
    .join("");
}
