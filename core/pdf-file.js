// [PART: PDF: WRITE THE FILE]
// A PDF is a text file of numbered "objects". This puts finished pages into one file.

/* pages = drawing orders of each page, W and H = paper size in points */
export function pdfFile(pages, W, H) {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "",                                                   // page list, filled below
    ...["Times-Roman", "Times-Bold", "Times-Italic"].map(f => `<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`)
  ];
  const kids = [];
  for (const content of pages) {
    const n = objects.length + 1;
    kids.push(`${n} 0 R`);
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /R 3 0 R /B 4 0 R /I 5 0 R >> >> /Contents ${n + 1} 0 R >>`);
    objects.push(`<< /Length ${content.length} >>\nstream\n${content}endstream`);
  }
  objects[1] = `<< /Type /Pages /Count ${kids.length} /Kids [${kids.join(" ")}] >>`;

  const parts = ["%PDF-1.4\n"], offsets = [];
  let length = parts[0].length;
  objects.forEach((body, i) => {
    offsets.push(length);
    const part = `${i + 1} 0 obj\n${body}\nendobj\n`;
    parts.push(part);
    length += part.length;
  });
  parts.push(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` +
    offsets.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("") +
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${length}\n%%EOF`);

  // Every character is below 256, so each one becomes exactly one byte
  const whole = parts.join(""), bytes = new Uint8Array(whole.length);
  for (let i = 0; i < whole.length; i++) bytes[i] = whole.charCodeAt(i);
  return new Blob([bytes], { type: "application/pdf" });
}
