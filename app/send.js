// [PART: SEND A VERSE]
// By email, text message or the share menu of the phone.

let sendAt = "";                    // the chapter the pickers were last set to

function fillNumbers(list, count, chosen) {
  list.textContent = "";
  for (let i = 0; i < count; i++) list.add(new Option(i + 1, i));
  list.value = Math.min(chosen, count - 1);
}

function showSend() {
  const books = $("sendBook");
  if (!books.length) BOOKS.forEach((name, b) => books.add(new Option(name, b)));
  const here = `${pos.b}-${pos.c}`;
  if (sendAt !== here) {             // follow the reader when they move
    sendAt = here;
    books.value = pos.b;
    fillSend(pos.c, Math.max(anchor, 0));
  } else previewSend();
  showSendAs();
}

function fillSend(c, v) {
  const b = +$("sendBook").value;
  fillNumbers($("sendChapter"), TEXT[b].length, c);
  const count = TEXT[b][+$("sendChapter").value].length;
  fillNumbers($("sendFrom"), count, v);
  fillNumbers($("sendTo"), count, v);
  previewSend();
}

function sendMessage() {
  const b = +$("sendBook").value, c = +$("sendChapter").value;
  const from = +$("sendFrom").value, to = Math.max(from, +$("sendTo").value);
  const where = reference(b, c, from) + (to > from ? `-${to + 1}` : "");
  const source = sourceName();
  return verseMessage({ verses: TEXT[b][c], from, to, where, source, own: $("sendNote").value.trim() });
}

function previewSend() {
  const { subject, body } = sendMessage();
  $("sendPreview").textContent = body;
  $("sendEmail").href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  $("sendText").href = `sms:?&body=${encodeURIComponent(body)}`;
}

async function copyVerse() {
  const { body } = sendMessage();
  try { if (device?.copyText) device.copyText(body); else await navigator.clipboard.writeText(body); }
  catch (e) {                        // some views block the clipboard: select and copy by hand
    const range = document.createRange();
    range.selectNodeContents($("sendPreview"));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    if (!document.execCommand("copy")) return $("sendMsg").textContent = "Press and hold the words above to copy them.";
  }
  $("sendMsg").textContent = "Copied. Paste it into your message.";
}

function wireSend() {
  $("sendBook").onchange = () => fillSend(0, 0);
  $("sendChapter").onchange = () => fillSend(+$("sendChapter").value, 0);
  $("sendFrom").onchange = () => { $("sendTo").value = $("sendFrom").value; previewSend(); };
  $("sendTo").onchange = () => { if (+$("sendTo").value < +$("sendFrom").value) $("sendFrom").value = $("sendTo").value; previewSend(); };
  $("sendNote").oninput = previewSend;
  $("sendCopy").onclick = copyVerse;
  document.querySelectorAll("[data-as]").forEach(btn => btn.onclick = () => { settings.sendAs = btn.dataset.as; remember("settings", settings); showSendAs(); });
  $("sendPdfShare").onclick = sharePdf;
  $("sendPdfSave").onclick = keepPdf;
  $("sendShare").onclick = () => {
    const { subject, body } = sendMessage();
    shareText(subject, body).catch(e => { if (e.name !== "AbortError") $("sendMsg").textContent = "Sharing is not available here. Use Copy."; });
  };
}
