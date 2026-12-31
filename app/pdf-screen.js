// [PART: PRINT AND SEND AS PDF]
// The buttons for PDFs. The file itself is made in core/pdf-*.js.

/* What core/pdf-bible.js needs to know */
const pdfSource = () => ({ text: TEXT, books: BOOKS, heads: HEADS, subs: SUBS, pos,
  red: settings.red, //@ red
  source: "King James Version, " + EDITIONS[settings.edition].name, //@ editions
  source: "King James Version, Cambridge", //@ !editions
  noteOn: (b, c, v) => marks[noteId(b, c, v)]?.text, colorOn: (b, c, v) => marks[hlId(b, c, v)]?.color,
  pinsOn: (b, c, v) => pinsAt(b, c, v).map(([, m]) => m.text) });

/* ---------- Send a verse as a PDF ----------
   Only the verses you picked and your few words; never your private notes. */
function sendFile() {
//@begin editions
  if (EDITIONS[shownEdition].noPdf) {
    $("sendMsg").textContent = "PDF cannot draw these letters yet. Send it as text, or switch to an English edition.";
    return null;
  }
//@end
  const b = +$("sendBook").value, c = +$("sendChapter").value;
  const from = +$("sendFrom").value, to = Math.max(from, +$("sendTo").value);
  const where = reference(b, c, from) + (to > from ? `-${to + 1}` : "");
  const source = sendMessage().body.split("\n").pop();         // "John 3:16 (KJV)"
  const data = buildPdf(pdfSource(), "pick", 14, false, { b, c, from, to, title: where.toUpperCase(), source, own: $("sendNote").value.trim() });
  return { where, data, filename: `KJV ${where.replace(/:/g, ".")}.pdf` };
}
const canShareFiles = () => !!device?.fileShare || !!navigator.canShare?.({ files: [new File(["x"], "x.pdf", { type: "application/pdf" })] });

function sharePdf() {                       // no waiting before share(): phones require that
  const made = sendFile();
  if (!made) return;
  if (device?.fileShare) return void giveFile(made.filename, made.data).then(() => device.fileShare(made.where));
  const file = new File([made.data], made.filename, { type: "application/pdf" });
  navigator.share({ files: [file], title: made.where }).catch(e => {
    if (e.name !== "AbortError") $("sendMsg").textContent = "Sharing is not available here. Tap Save PDF, then attach it to your message.";
  });
}
async function keepPdf() {
  const made = sendFile();
  if (!made) return;
  try {
    $("sendMsg").textContent = await saveFile(made.filename, made.data) ? "Saved. Attach it to your text or email." : "Saving files is not available in this view.";
  } catch (e) { $("sendMsg").textContent = "The PDF was not saved. Try again."; }
}

function showSendAs() {
  const pdf = settings.sendAs === "pdf";
  document.querySelectorAll("[data-as]").forEach(btn => { btn.classList.toggle("on", btn.dataset.as === settings.sendAs); btn.setAttribute("aria-pressed", btn.dataset.as === settings.sendAs); });
  ["sendEmail", "sendText", "sendCopy"].forEach(id => $(id).hidden = pdf);
  $("sendShare").hidden = pdf || !canShareText();
  $("sendPdfShare").hidden = !pdf || !canShareFiles();
  $("sendPdfSave").hidden = !pdf;
  $("sendMsg").textContent = !pdf ? "If Email or Message does nothing here, use Copy and paste it into your message."
    : canShareFiles() ? "Send PDF opens your share menu: pick Messages or email." : "Save the PDF, then attach it to your text or email.";
}

async function savePdf() {
  const message = $("pdfMsg"), scope = $("pdfScope").value;
//@begin editions
  if (EDITIONS[settings.edition].noPdf) {
    message.textContent = "PDF printing cannot draw these letters yet. Switch to an English edition, Spanish, Portuguese, French, German or Dutch.";
    return;
  }
//@end
  message.textContent = "Building your PDF...";
  await textDone;                                          // every book must be here
  await new Promise(r => setTimeout(r, 50));               // let the message show
  try {
    const data = buildPdf(pdfSource(), scope, Number($("pdfSize").value), $("pdfMarks").checked);
    const filename = "KJV " + (scope === "bible" ? "Bible" : scope === "book" ? BOOKS[pos.b] : reference(pos.b, pos.c)) + ".pdf";
    if (!await saveFile(filename, data)) { message.textContent = "Saving files is not available in this view."; return; }
    message.textContent = "Done. Open the PDF and print it from there.";
  } catch (e) {
    message.textContent = "The PDF was not saved. Try again.";
  }
}
