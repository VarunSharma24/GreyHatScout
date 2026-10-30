export function focusAndScrollToError(
  target,
  { reducedMotion = false, block = "center" } = {},
) {
  if (!target || typeof target.focus !== "function") return false;

  target.scrollIntoView?.({
    behavior: reducedMotion ? "auto" : "smooth",
    block,
  });
  target.focus({ preventScroll: true });
  return true;
}

export function focusFirstInvalidField(form, options) {
  const field = form?.querySelector?.(":invalid");
  return field ? focusAndScrollToError(field, options) : false;
}
