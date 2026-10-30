import {
  PDF_COLORS,
  PDF_FONT,
  PDF_PAGE,
  PDF_TYPE,
  severityColor,
} from "./pdfStyles.mjs";

const CP1252 = new Map([
  [0x20ac, 0x80],
  [0x201a, 0x82],
  [0x0192, 0x83],
  [0x201e, 0x84],
  [0x2026, 0x85],
  [0x2020, 0x86],
  [0x2021, 0x87],
  [0x02c6, 0x88],
  [0x2030, 0x89],
  [0x0160, 0x8a],
  [0x2039, 0x8b],
  [0x0152, 0x8c],
  [0x017d, 0x8e],
  [0x2018, 0x91],
  [0x2019, 0x92],
  [0x201c, 0x93],
  [0x201d, 0x94],
  [0x2022, 0x95],
  [0x2013, 0x96],
  [0x2014, 0x97],
  [0x02dc, 0x98],
  [0x2122, 0x99],
  [0x0161, 0x9a],
  [0x203a, 0x9b],
  [0x0153, 0x9c],
  [0x017e, 0x9e],
  [0x0178, 0x9f],
]);

function number(value) {
  return Number(value.toFixed(2)).toString();
}

function rgb(hex) {
  const value = hex.replace("#", "");
  const channels = [0, 2, 4].map(
    (index) => parseInt(value.slice(index, index + 2), 16) / 255,
  );
  return channels.map(number).join(" ");
}

function toWinAnsi(value) {
  const bytes = [];
  for (const character of String(value ?? "")) {
    const codepoint = character.codePointAt(0);
    if (codepoint === 9) {
      bytes.push(0x20);
    } else if (codepoint >= 0x20 && codepoint <= 0x7e) {
      bytes.push(codepoint);
    } else if (codepoint >= 0xa0 && codepoint <= 0xff) {
      bytes.push(codepoint);
    } else if (CP1252.has(codepoint)) {
      bytes.push(CP1252.get(codepoint));
    } else {
      for (const character of `[U+${codepoint.toString(16).toUpperCase()}]`) {
        bytes.push(character.codePointAt(0));
      }
    }
  }
  return bytes;
}

function hexText(value) {
  return toWinAnsi(value)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function characterWidth(character, font, size) {
  if (font === PDF_FONT.code) return size * 0.6;
  if (character === " ") return size * 0.28;
  if ("ilI.,:;!|'`".includes(character)) return size * 0.25;
  if ("mwMW@%&".includes(character)) return size * 0.82;
  if (/[A-Z0-9]/.test(character)) return size * 0.62;
  return size * 0.49;
}

function printableText(value) {
  let result = "";
  for (const character of String(value ?? "")) {
    const codepoint = character.codePointAt(0);
    if (
      codepoint === 9 ||
      (codepoint >= 0x20 && codepoint <= 0x7e) ||
      (codepoint >= 0xa0 && codepoint <= 0xff) ||
      CP1252.has(codepoint)
    ) {
      result += codepoint === 9 ? " " : character;
    } else {
      result += `[U+${codepoint.toString(16).toUpperCase()}]`;
    }
  }
  return result;
}

function measure(value, font, size) {
  return [...printableText(value)].reduce(
    (total, character) => total + characterWidth(character, font, size),
    0,
  );
}

function splitLongWord(word, maxWidth, font, size) {
  const parts = [];
  let part = "";
  for (const character of [...word]) {
    if (part && measure(part + character, font, size) > maxWidth) {
      parts.push(part);
      part = character;
    } else {
      part += character;
    }
  }
  if (part) parts.push(part);
  return parts;
}

function wrapLine(value, maxWidth, font, size) {
  const words = printableText(value).split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  const lines = [];
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (measure(candidate, font, size) <= maxWidth) {
      line = candidate;
      continue;
    }

    if (line) lines.push(line);
    if (measure(word, font, size) <= maxWidth) {
      line = word;
    } else {
      const parts = splitLongWord(word, maxWidth, font, size);
      lines.push(...parts.slice(0, -1));
      line = parts.at(-1) || "";
    }
  }

  if (line) lines.push(line);
  return lines;
}

function fitLines(value, maxWidth, font, size, maxLines) {
  const lines = wrapLine(value, maxWidth, font, size);
  if (lines.length <= maxLines) return lines;

  const fitted = lines.slice(0, maxLines);
  let last = fitted[maxLines - 1] || "";
  while (last && measure(`${last}...`, font, size) > maxWidth) {
    last = [...last].slice(0, -1).join("");
  }
  fitted[maxLines - 1] = `${last.trimEnd()}...`;
  return fitted;
}

function textCommand(
  x,
  top,
  value,
  {
    size = PDF_TYPE.body,
    font = PDF_FONT.regular,
    color = PDF_COLORS.ink,
  } = {},
) {
  const baseline = PDF_PAGE.height - top - size;
  return `q ${rgb(color)} rg BT /${font} ${number(size)} Tf 1 0 0 1 ${number(x)} ${number(baseline)} Tm <${hexText(printableText(value))}> Tj ET Q\n`;
}

function rectCommand(
  x,
  top,
  width,
  height,
  fill,
  stroke = null,
  lineWidth = 0.7,
) {
  const y = PDF_PAGE.height - top - height;
  let command = "q\n";
  if (fill) command += `${rgb(fill)} rg\n`;
  if (stroke) command += `${rgb(stroke)} RG ${number(lineWidth)} w\n`;
  command += `${number(x)} ${number(y)} ${number(width)} ${number(height)} re ${fill && stroke ? "B" : fill ? "f" : "S"}\nQ\n`;
  return command;
}

function lineCommand(x1, top1, x2, top2, color, width = 0.7) {
  return `q ${rgb(color)} RG ${number(width)} w ${number(x1)} ${number(PDF_PAGE.height - top1)} m ${number(x2)} ${number(PDF_PAGE.height - top2)} l S Q\n`;
}

export function layoutReport(content) {
  const pages = [];
  let page;
  let cursor = PDF_PAGE.contentTop;
  const contentWidth = PDF_PAGE.width - PDF_PAGE.margin * 2;
  const bottom = PDF_PAGE.footerTop - 18;

  function addPage() {
    page = { commands: "" };
    pages.push(page);
    cursor = PDF_PAGE.contentTop;
  }

  function ensureSpace(height) {
    if (!page) addPage();
    if (cursor + height > bottom) addPage();
  }

  function addText(value, options = {}) {
    const {
      x = PDF_PAGE.margin,
      width = contentWidth,
      size = PDF_TYPE.body,
      font = PDF_FONT.regular,
      color = PDF_COLORS.ink,
      leading = size * 1.45,
      after = 0,
    } = options;
    const paragraphs = String(value ?? "")
      .replace(/\r/g, "")
      .split("\n");
    for (const paragraph of paragraphs) {
      const lines = wrapLine(paragraph, width, font, size);
      for (const line of lines) {
        ensureSpace(leading);
        page.commands += textCommand(x, cursor, line, { size, font, color });
        cursor += leading;
      }
    }
    cursor += after;
  }

  function sectionTitle(title, followingHeight = 18) {
    ensureSpace(34 + followingHeight);
    addText(title.toUpperCase(), {
      size: PDF_TYPE.section,
      font: PDF_FONT.bold,
      color: PDF_COLORS.ink,
      leading: 19,
      after: 3,
    });
    page.commands += lineCommand(
      PDF_PAGE.margin,
      cursor,
      PDF_PAGE.width - PDF_PAGE.margin,
      cursor,
      PDF_COLORS.line,
    );
    cursor += 12;
  }

  function field(label, value, options = {}) {
    const valueLeading = options.leading || PDF_TYPE.body * 1.45;
    const valueWidth = options.width || contentWidth;
    const valueFont = options.font || PDF_FONT.regular;
    const valueSize = options.size || PDF_TYPE.body;
    const firstValueLine = value
      ? wrapLine(value, valueWidth, valueFont, valueSize)[0]
      : "";
    ensureSpace(10 + (firstValueLine ? valueLeading : 0));
    addText(label.toUpperCase(), {
      size: PDF_TYPE.tiny,
      font: PDF_FONT.bold,
      color: PDF_COLORS.faint,
      leading: 10,
    });
    if (value)
      addText(value, {
        size: PDF_TYPE.body,
        font: options.font || PDF_FONT.regular,
        color: PDF_COLORS.ink,
        leading: 13,
        after: options.after ?? 7,
      });
  }

  function paragraph(label, value) {
    field(label, value, { after: 8 });
  }

  function drawSeveritySummary() {
    sectionTitle("Severity Overview", 54);
    const gap = 6;
    const severities = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO", "UNKNOWN"];
    const cardWidth =
      (contentWidth - gap * (severities.length - 1)) / severities.length;
    const colors = {
      CRITICAL: PDF_COLORS.critical,
      HIGH: PDF_COLORS.high,
      MEDIUM: PDF_COLORS.medium,
      LOW: PDF_COLORS.low,
      INFO: PDF_COLORS.info,
      UNKNOWN: PDF_COLORS.info,
    };
    ensureSpace(54);
    severities.forEach((severity, index) => {
      const x = PDF_PAGE.margin + index * (cardWidth + gap);
      page.commands += rectCommand(
        x,
        cursor,
        cardWidth,
        48,
        PDF_COLORS.soft,
        PDF_COLORS.line,
      );
      page.commands += textCommand(x + 8, cursor + 7, severity, {
        size: PDF_TYPE.tiny,
        font: PDF_FONT.bold,
        color: colors[severity],
      });
      page.commands += textCommand(
        x + 8,
        cursor + 22,
        String(content.severityTotals[severity] || 0),
        {
          size: 17,
          font: PDF_FONT.bold,
          color: PDF_COLORS.ink,
        },
      );
    });
    cursor += 62;
  }

  function drawMetadata() {
    const gap = 22;
    const colWidth = (contentWidth - gap) / 2;
    const rows = [
      [
        ["Project", content.project, colWidth, 2],
        ["Scope", content.scope, colWidth, 1],
      ],
      ...(content.projectDescription
        ? [
            [
              [
                "Project description",
                content.projectDescription,
                contentWidth,
                2,
              ],
            ],
          ]
        : []),
      [["Source files", content.sourceSummary, contentWidth, 2]],
      [
        ["Generated", content.generatedAt, colWidth, 1],
        ["Unique findings", String(content.totalFindings), colWidth, 1],
      ],
      [["Finding status", content.statusSummary, contentWidth, 2]],
    ];
    const rowHeights = rows.map((row) =>
      Math.max(
        ...row.map(([, value, width, maxLines]) => {
          const actualWidth = row.length === 1 ? width - 26 : colWidth;
          return (
            21 +
            fitLines(
              value,
              actualWidth,
              PDF_FONT.regular,
              PDF_TYPE.small,
              maxLines,
            ).length *
              10
          );
        }),
      ),
    );
    const panelHeight =
      14 + rowHeights.reduce((total, height) => total + height + 8, 0);
    page.commands += rectCommand(
      PDF_PAGE.margin,
      cursor,
      contentWidth,
      panelHeight,
      PDF_COLORS.soft,
      PDF_COLORS.line,
    );
    page.commands += textCommand(
      PDF_PAGE.margin + 13,
      cursor + 9,
      "REPORT DETAILS",
      {
        size: PDF_TYPE.tiny,
        font: PDF_FONT.bold,
        color: PDF_COLORS.purple,
      },
    );
    let rowTop = cursor + 25;
    rows.forEach((row, rowIndex) => {
      let column = 0;
      for (const [label, value, width, maxLines] of row) {
        const x = PDF_PAGE.margin + 13 + (column ? colWidth + gap : 0);
        const actualWidth = row.length === 1 ? width - 26 : colWidth;
        const lines = fitLines(
          value,
          actualWidth,
          PDF_FONT.regular,
          PDF_TYPE.small,
          maxLines,
        );
        page.commands += textCommand(x, rowTop, label.toUpperCase(), {
          size: PDF_TYPE.tiny,
          font: PDF_FONT.bold,
          color: PDF_COLORS.faint,
        });
        lines.forEach((line, index) => {
          page.commands += textCommand(x, rowTop + 11 + index * 10, line, {
            size: PDF_TYPE.small,
            color: PDF_COLORS.ink,
          });
        });
        column += 1;
      }
      rowTop += rowHeights[rowIndex] + 8;
    });
    cursor += panelHeight + 18;
  }

  function drawCoverSummary() {
    const boxHeight = 80;
    page.commands += rectCommand(
      PDF_PAGE.margin,
      cursor,
      contentWidth,
      boxHeight,
      PDF_COLORS.white,
      PDF_COLORS.line,
    );
    page.commands += rectCommand(
      PDF_PAGE.margin,
      cursor,
      3,
      boxHeight,
      PDF_COLORS.cyan,
    );
    page.commands += textCommand(
      PDF_PAGE.margin + 13,
      cursor + 10,
      "EXECUTIVE SUMMARY",
      {
        size: PDF_TYPE.tiny,
        font: PDF_FONT.bold,
        color: PDF_COLORS.purple,
      },
    );
    const summaryLines = fitLines(
      content.executiveSummary,
      contentWidth - 27,
      PDF_FONT.regular,
      PDF_TYPE.body,
      3,
    );
    summaryLines.forEach((line, index) => {
      page.commands += textCommand(
        PDF_PAGE.margin + 13,
        cursor + 25 + index * 14,
        line,
        {
          size: PDF_TYPE.body,
          color: PDF_COLORS.ink,
        },
      );
    });
    cursor += boxHeight + 15;
  }

  function drawCoverRisk() {
    const boxHeight = 66;
    page.commands += rectCommand(
      PDF_PAGE.margin,
      cursor,
      contentWidth,
      boxHeight,
      "#F4F1FB",
      "#D8CFF0",
    );
    page.commands += rectCommand(
      PDF_PAGE.margin,
      cursor,
      4,
      boxHeight,
      PDF_COLORS.purple,
    );
    page.commands += textCommand(
      PDF_PAGE.margin + 14,
      cursor + 10,
      "OVERALL RISK",
      {
        size: PDF_TYPE.tiny,
        font: PDF_FONT.bold,
        color: PDF_COLORS.faint,
      },
    );
    page.commands += textCommand(
      PDF_PAGE.margin + 14,
      cursor + 25,
      content.risk.label.toUpperCase(),
      {
        size: 11,
        font: PDF_FONT.bold,
        color: PDF_COLORS.purple,
      },
    );
    if (content.risk.score !== null) {
      const scoreText = `Recorded score: ${content.risk.score}/100`;
      page.commands += textCommand(
        PDF_PAGE.width -
          PDF_PAGE.margin -
          measure(scoreText, PDF_FONT.regular, PDF_TYPE.small) -
          14,
        cursor + 25,
        scoreText,
        {
          size: PDF_TYPE.small,
          color: PDF_COLORS.muted,
        },
      );
    }
    const riskLines = fitLines(
      content.risk.description,
      contentWidth - 28,
      PDF_FONT.regular,
      PDF_TYPE.small,
      2,
    );
    riskLines.forEach((line, index) => {
      page.commands += textCommand(
        PDF_PAGE.margin + 14,
        cursor + 43 + index * 10,
        line,
        {
          size: PDF_TYPE.small,
          color: PDF_COLORS.muted,
        },
      );
    });
    cursor += boxHeight;
  }

  function drawCodeEvidence(evidence) {
    ensureSpace(35);
    if (!evidence) {
      field("Evidence", "Not recorded");
      return;
    }
    field("Evidence", "");
    const codeWidth = contentWidth - 18;
    const charsPerLine = Math.max(
      16,
      Math.floor(codeWidth / (PDF_TYPE.code * 0.6)),
    );
    const sourceLines = String(evidence)
      .replace(/\r/g, "")
      .split("\n")
      .map(printableText);
    const chunks = [];
    for (const sourceLine of sourceLines) {
      if (!sourceLine) {
        chunks.push("");
      } else {
        const characters = [...sourceLine];
        for (
          let offset = 0;
          offset < characters.length;
          offset += charsPerLine
        ) {
          chunks.push(characters.slice(offset, offset + charsPerLine).join(""));
        }
      }
    }

    for (const chunk of chunks) {
      const rowHeight = PDF_TYPE.codeLeading + 4;
      ensureSpace(rowHeight);
      page.commands += rectCommand(
        PDF_PAGE.margin + 2,
        cursor - 1,
        contentWidth - 4,
        rowHeight,
        PDF_COLORS.soft,
      );
      page.commands += textCommand(PDF_PAGE.margin + 10, cursor + 1, chunk, {
        size: PDF_TYPE.code,
        font: PDF_FONT.code,
        color: "#394150",
      });
      cursor += rowHeight;
    }
    cursor += 6;
  }

  function drawFinding(finding, index) {
    const titleLines = wrapLine(
      finding.title,
      contentWidth - 11,
      PDF_FONT.bold,
      PDF_TYPE.findingTitle,
    ).length;
    const detailText = `${finding.category}  ·  ${finding.status}${finding.location ? `  ·  ${finding.location}` : ""}${finding.project?.name ? `  ·  ${finding.project.name}` : ""}`;
    const detailLines = wrapLine(
      detailText,
      contentWidth - 11,
      PDF_FONT.regular,
      PDF_TYPE.tiny,
    ).length;
    ensureSpace(12 + titleLines * 16 + 2 + detailLines * 11 + 8 + 24);
    page.commands += rectCommand(
      PDF_PAGE.margin,
      cursor,
      3,
      22,
      severityColor(finding.severity),
    );
    addText(`FINDING ${index + 1}  ·  ${finding.severity}`, {
      x: PDF_PAGE.margin + 11,
      size: PDF_TYPE.small,
      font: PDF_FONT.bold,
      color: severityColor(finding.severity),
      leading: 12,
    });
    addText(finding.title, {
      x: PDF_PAGE.margin + 11,
      width: contentWidth - 11,
      size: PDF_TYPE.findingTitle,
      font: PDF_FONT.bold,
      color: PDF_COLORS.ink,
      leading: 16,
      after: 2,
    });
    addText(detailText, {
      x: PDF_PAGE.margin + 11,
      width: contentWidth - 11,
      size: PDF_TYPE.tiny,
      color: PDF_COLORS.muted,
      leading: 11,
      after: 8,
    });
    paragraph("Description", finding.description);
    drawCodeEvidence(finding.evidence);
    paragraph("Impact", finding.impact);
    paragraph("Remediation", finding.recommendation);

    const details = [
      finding.createdAt !== "Not recorded"
        ? `Recorded ${finding.createdAt}`
        : "",
      finding.confidence !== null
        ? `Persisted confidence ${finding.confidence}%`
        : "",
    ].filter(Boolean);
    if (details.length) {
      addText(details.join("  ·  "), {
        size: PDF_TYPE.tiny,
        color: PDF_COLORS.faint,
        leading: 10,
        after: 12,
      });
    }
    if (cursor + 15 <= bottom) {
      page.commands += lineCommand(
        PDF_PAGE.margin,
        cursor,
        PDF_PAGE.width - PDF_PAGE.margin,
        cursor,
        PDF_COLORS.line,
        0.5,
      );
      cursor += 15;
    }
  }

  function drawReport() {
    addPage();
    addText("GREY HAT SCOUT  /  SECURITY INTELLIGENCE", {
      size: PDF_TYPE.small,
      font: PDF_FONT.bold,
      color: PDF_COLORS.purple,
      leading: 12,
      after: 17,
    });
    addText("SECURITY INTELLIGENCE REPORT", {
      size: PDF_TYPE.tiny,
      font: PDF_FONT.bold,
      color: PDF_COLORS.cyan,
      leading: 10,
      after: 8,
    });
    addText(content.title, {
      size: 27,
      font: PDF_FONT.bold,
      color: PDF_COLORS.ink,
      leading: 32,
      after: 6,
    });
    const subtitleLines = fitLines(
      `A summary of persisted security findings for ${content.project}.`,
      contentWidth,
      PDF_FONT.regular,
      PDF_TYPE.body,
      2,
    );
    subtitleLines.forEach((line) => {
      page.commands += textCommand(PDF_PAGE.margin, cursor, line, {
        size: PDF_TYPE.body,
        color: PDF_COLORS.muted,
      });
      cursor += PDF_TYPE.body * 1.45;
    });
    cursor += 13;

    drawMetadata();
    drawCoverSummary();
    drawCoverRisk();

    // The cover is complete before any severity, recommendation, or finding content begins.
    addPage();
    drawSeveritySummary();

    const firstRecommendation = content.recommendations[0];
    const firstRecommendationHeading = firstRecommendation
      ? `1. [${firstRecommendation.severity}] ${firstRecommendation.titles.join(", ")}`
      : "";
    const recommendationStartHeight = firstRecommendation
      ? wrapLine(
          firstRecommendationHeading,
          contentWidth,
          PDF_FONT.bold,
          PDF_TYPE.small,
        ).length *
          12 +
        18
      : 18;
    sectionTitle("Prioritized recommendations", recommendationStartHeight);
    if (!content.recommendations.length) {
      addText(
        "No remediation recommendations are recorded in this report scope.",
        {
          size: PDF_TYPE.body,
          color: PDF_COLORS.muted,
          leading: PDF_TYPE.bodyLeading,
          after: 8,
        },
      );
    } else {
      content.recommendations.forEach((item, index) => {
        const recommendationHeading = `${index + 1}. [${item.severity}] ${item.titles.join(", ")}`;
        const headingLines = wrapLine(
          recommendationHeading,
          contentWidth,
          PDF_FONT.bold,
          PDF_TYPE.small,
        ).length;
        ensureSpace(headingLines * 12 + 18);
        addText(recommendationHeading, {
          size: PDF_TYPE.small,
          font: PDF_FONT.bold,
          color: severityColor(item.severity),
          leading: 12,
          after: 1,
        });
        addText(item.recommendation, {
          x: PDF_PAGE.margin + 14,
          width: contentWidth - 14,
          size: PDF_TYPE.small,
          color: PDF_COLORS.ink,
          leading: 12,
          after: 6,
        });
      });
    }

    const firstFinding = content.findings[0];
    const findingStartHeight = firstFinding
      ? 12 +
        wrapLine(
          firstFinding.title,
          contentWidth - 11,
          PDF_FONT.bold,
          PDF_TYPE.findingTitle,
        ).length *
          16 +
        2 +
        wrapLine(
          `${firstFinding.category}  ·  ${firstFinding.status}${firstFinding.location ? `  ·  ${firstFinding.location}` : ""}${firstFinding.project?.name ? `  ·  ${firstFinding.project.name}` : ""}`,
          contentWidth - 11,
          PDF_FONT.regular,
          PDF_TYPE.tiny,
        ).length *
          11 +
        32
      : 18;
    sectionTitle("Detailed findings", findingStartHeight);
    if (!content.findings.length) {
      addText("There are no findings to detail for this report scope.", {
        size: PDF_TYPE.body,
        color: PDF_COLORS.muted,
        leading: PDF_TYPE.bodyLeading,
      });
    } else {
      content.findings.forEach(drawFinding);
    }

    sectionTitle("Conclusion");
    addText(content.conclusion, {
      size: PDF_TYPE.body,
      leading: PDF_TYPE.bodyLeading,
      after: 8,
    });
    addText(
      "This report reflects persisted data available at generation time. It does not claim independent verification of the findings.",
      {
        size: PDF_TYPE.small,
        color: PDF_COLORS.muted,
        leading: 12,
      },
    );
  }

  drawReport();

  pages.forEach((item, index) => {
    const header = [
      textCommand(PDF_PAGE.margin, PDF_PAGE.headerTop, "GREY HAT SCOUT", {
        size: PDF_TYPE.tiny,
        font: PDF_FONT.bold,
        color: PDF_COLORS.purple,
      }),
      textCommand(
        PDF_PAGE.width -
          PDF_PAGE.margin -
          measure(content.scope, PDF_FONT.regular, PDF_TYPE.tiny),
        PDF_PAGE.headerTop,
        content.scope,
        {
          size: PDF_TYPE.tiny,
          color: PDF_COLORS.muted,
        },
      ),
      lineCommand(
        PDF_PAGE.margin,
        42,
        PDF_PAGE.width - PDF_PAGE.margin,
        42,
        PDF_COLORS.line,
        0.6,
      ),
    ].join("");
    const footerText = `SECURITY REPORT  ·  ${index + 1} / ${pages.length}`;
    const footer = [
      lineCommand(
        PDF_PAGE.margin,
        PDF_PAGE.footerTop - 8,
        PDF_PAGE.width - PDF_PAGE.margin,
        PDF_PAGE.footerTop - 8,
        PDF_COLORS.line,
        0.6,
      ),
      textCommand(
        PDF_PAGE.margin,
        PDF_PAGE.footerTop,
        "GREY HAT SCOUT  ·  INTERNAL SECURITY REPORT",
        {
          size: PDF_TYPE.tiny,
          color: PDF_COLORS.muted,
        },
      ),
      textCommand(
        PDF_PAGE.width -
          PDF_PAGE.margin -
          measure(footerText, PDF_FONT.regular, PDF_TYPE.tiny),
        PDF_PAGE.footerTop,
        footerText,
        {
          size: PDF_TYPE.tiny,
          color: PDF_COLORS.muted,
        },
      ),
    ].join("");
    item.commands = header + item.commands + footer;
  });

  return pages;
}
