export const PDF_PAGE = {
  width: 595.28,
  height: 841.89,
  margin: 48,
  headerTop: 22,
  contentTop: 66,
  footerTop: 808,
};

export const PDF_COLORS = {
  ink: "#171923",
  muted: "#596273",
  faint: "#8791A2",
  line: "#D8DDE6",
  soft: "#F4F6FA",
  purple: "#6D45C3",
  cyan: "#078AA3",
  white: "#FFFFFF",
  critical: "#B42318",
  high: "#C2410C",
  medium: "#9A6700",
  low: "#087E8B",
  info: "#586174",
};

export const PDF_TYPE = {
  title: 25,
  section: 14,
  findingTitle: 12,
  body: 9.5,
  small: 8,
  tiny: 7,
  code: 8,
  bodyLeading: 14,
  codeLeading: 11,
};

export const PDF_FONT = {
  regular: "F1",
  bold: "F2",
  oblique: "F3",
  code: "F4",
};

export function severityColor(severity) {
  switch (severity) {
    case "CRITICAL":
      return PDF_COLORS.critical;
    case "HIGH":
      return PDF_COLORS.high;
    case "MEDIUM":
      return PDF_COLORS.medium;
    case "LOW":
      return PDF_COLORS.low;
    default:
      return PDF_COLORS.info;
  }
}
