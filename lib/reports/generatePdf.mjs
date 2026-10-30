import { deflateSync } from "node:zlib";

import { layoutReport } from "./pdfLayout.mjs";
import { preparePdfContent } from "./pdfContent.mjs";
import { PDF_FONT, PDF_PAGE } from "./pdfStyles.mjs";

const FONT_OBJECTS = [
  [PDF_FONT.regular, "Helvetica"],
  [PDF_FONT.bold, "Helvetica-Bold"],
  [PDF_FONT.oblique, "Helvetica-Oblique"],
  [PDF_FONT.code, "Courier"],
];

function pdfString(value) {
  return String(value ?? "")
    .replace(/[^\x20-\x7e]/g, "?")
    .replace(/[\\()]/g, "\\$&");
}

export function generatePdf(report) {
  const content = preparePdfContent(report);
  const pages = layoutReport(content);
  const objects = [];
  const reserve = () => {
    objects.push("");
    return objects.length;
  };
  const setObject = (id, value) => {
    objects[id - 1] = value;
  };

  const catalogId = reserve();
  const pagesId = reserve();
  const fontIds = Object.fromEntries(
    FONT_OBJECTS.map(([key]) => [key, reserve()]),
  );
  const pageEntries = [];
  const pageIds = [];

  for (const page of pages) {
    const pageId = reserve();
    const streamId = reserve();
    const compressed = deflateSync(Buffer.from(page.commands, "binary"));
    const stream = Buffer.concat([
      Buffer.from(
        `<< /Length ${compressed.length} /Filter /FlateDecode >>\nstream\n`,
        "ascii",
      ),
      compressed,
      Buffer.from("\nendstream", "ascii"),
    ]);
    setObject(streamId, stream);
    pageEntries.push(`${pageId} 0 R`);
    pageIds.push(pageId);
    setObject(
      pageId,
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PDF_PAGE.width} ${PDF_PAGE.height}] /Resources << /Font << ${FONT_OBJECTS.map(([key]) => `/${key} ${fontIds[key]} 0 R`).join(" ")} >> >> /Contents ${streamId} 0 R >>`,
    );
  }

  setObject(catalogId, `<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  setObject(
    pagesId,
    `<< /Type /Pages /Kids [${pageEntries.join(" ")}] /Count ${pageIds.length} >>`,
  );
  for (const [key, baseFont] of FONT_OBJECTS) {
    setObject(
      fontIds[key],
      `<< /Type /Font /Subtype /Type1 /BaseFont /${baseFont} /Encoding /WinAnsiEncoding >>`,
    );
  }
  const infoId = reserve();
  setObject(
    infoId,
    `<< /Title (${pdfString(content.title)}) /Author (Grey Hat Scout) /Creator (Grey Hat Scout) /Producer (Grey Hat Scout PDF generator) >>`,
  );

  const chunks = [Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "binary")];
  const offsets = [0];
  let offset = chunks[0].length;
  objects.forEach((object, index) => {
    offsets.push(offset);
    const prefix = Buffer.from(`${index + 1} 0 obj\n`, "ascii");
    const body = Buffer.isBuffer(object)
      ? object
      : Buffer.from(object, "binary");
    const suffix = Buffer.from("\nendobj\n", "ascii");
    chunks.push(prefix, body, suffix);
    offset += prefix.length + body.length + suffix.length;
  });

  const xrefOffset = offset;
  const xref = [`xref\n0 ${objects.length + 1}\n`, "0000000000 65535 f \n"];
  for (let id = 1; id <= objects.length; id += 1) {
    xref.push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  }
  xref.push(
    `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R /Info ${infoId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
  );
  chunks.push(Buffer.from(xref.join(""), "ascii"));

  return Buffer.concat(chunks);
}
