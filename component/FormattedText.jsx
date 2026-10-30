"use client";

import { formatEvidence, formatProse } from "@/lib/formatText";

/*
 * =========================================================
 * FORMATTED TEXT
 * =========================================================
 *
 * A single, shared component for rendering analyzer-produced
 * finding text so that line breaks display correctly and
 * consistently everywhere.
 *
 * - Prose (default): literal "\n" and "<br>" variants become real
 *   line breaks. Rendered with `whitespace-pre-line` so newlines
 *   are visible while ordinary text still wraps naturally.
 * - Evidence (`variant="evidence"`): only "<br>" variants become
 *   line breaks; a literal "\n" is preserved because it can be a
 *   meaningful escape sequence in source code. Rendered with
 *   `whitespace-pre-wrap` to keep indentation.
 *
 * Safety: the value is ALWAYS rendered as a plain JSX text node.
 * There is no dangerouslySetInnerHTML and no HTML parsing, so any
 * HTML-like or script-like content the model emitted is shown as
 * inert literal text and can never execute.
 *
 * The optional `className` is merged onto the element so callers
 * keep their existing typography and dark-theme styling.
 */

const BASE_PROSE = "whitespace-pre-line break-words";
const BASE_EVIDENCE = "whitespace-pre-wrap break-words";

export default function FormattedText({
  value,
  variant = "prose",
  className = "",
  fallback = "",
  as: Tag = "p",
}) {
  const isEvidence = variant === "evidence";

  const text = isEvidence ? formatEvidence(value) : formatProse(value);

  if (!text) {
    if (fallback) {
      const base = isEvidence ? BASE_EVIDENCE : BASE_PROSE;
      const combined = className ? `${base} ${className}` : base;
      return <Tag className={combined}>{fallback}</Tag>;
    }

    return null;
  }

  const base = isEvidence ? BASE_EVIDENCE : BASE_PROSE;
  const combined = className ? `${base} ${className}` : base;

  return <Tag className={combined}>{text}</Tag>;
}
