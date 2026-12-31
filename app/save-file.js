// [PART: GIVE A FINISHED FILE TO THE PERSON]
// One place for all saving: PDF, backup, sound. The phone app has its own way.

/* Hand a finished file to the person. False means this view cannot save. */
async function saveFile(filename, data) {
//@begin cloud
  if (window.claude?.use) {                             // inside Claude
    const downloads = await window.claude.use("downloads");
    if (!downloads) return false;
    await downloads.save({ filename, data });
    return true;
  }
//@end
  if (device?.fileStart) {                       // the phone asks where to put it
    await giveFile(filename, data);
    const [kind] = await askDevice(number => device.fileSave(number));
    if (kind === "failed") throw new Error("not saved");
    if (kind === "stopped") throw new Error("stopped by the person");
  } else {                                              // a normal browser
    const link = el("a");
    link.href = URL.createObjectURL(data);
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
  }
  return true;
}
