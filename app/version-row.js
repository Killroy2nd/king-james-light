// [PART: VERSION AND UPDATE]
// Settings, "Update": which version this is, and the way to a newer one.
// The app itself never goes online for this. The button opens the page with the files in
// the browser of the phone or computer, and the person takes the new file there.
// An app that came from Google Play opens its page in Google Play instead: Google allows no other way.

const VERSION = __VERSION__, VERSION_DATE = __DATE__, RELEASES = `Killroy2nd/king-james-${LITE ? "light" : "scholarly"}/releases/latest`;

/* [EDIT HERE: THE STEPS]  phone with the app from Google Play, phone, Linux, Windows */
const UPDATE_STEPS = {
  play: ["On the page that opens, tap Update.", "If there is no Update button, you already have the newest version."],
  phone: ["On the page that opens, tap the file that ends with .apk.", "When it is there, tap it to open it. Android may ask if your browser may install apps: allow it.", "Tap Update."],
  linux: ["On the page that opens, click the file that ends with linux.tar.gz.", "Close this app, then unpack the file.", "In the new folder, run install.sh."],
  windows: ["On the page that opens, click the file that ends with windows.zip.", "Close this app, then unpack the file.", "In the new folder, open \"Install King James Scholarly\"."]
};

/* Opens the page with the files. false when there is no browser */
async function openReleases() {
  if (device?.openDownloads) return (await askDevice(number => device.openDownloads(number)))[0] === "done";
  window.open("https://github.com/" + RELEASES, "_blank", "noopener");
  return true;
}

function wireVersionRow() {
  const fromPlay = !!device?.fromPlay?.(), kind = fromPlay ? "play" : LITE || device && !device.lookForUpdate ? "phone" : /Windows/.test(navigator.userAgent) ? "windows" : "linux";
  const [y, m, d] = VERSION_DATE.split("-").map(Number);
  $("versionNow").textContent = `Version ${VERSION}, ${new Date(y, m - 1, d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`;
  if (fromPlay) $("updateHint").textContent = "The button opens the page of this app in Google Play. Your notes and highlights stay.";
  $("updateSteps").replaceChildren(...UPDATE_STEPS[kind].map(words => el("li", "", words)));
  $("newVersion").onclick = async () => {
    const say = $("versionMsg");
    say.textContent = "";
    if (!await openReleases()) say.textContent = fromPlay ? "Google Play could not be opened. Open it yourself and look for this app there." : "No browser was found on this device, so the page cannot be opened. Its address is github.com/" + RELEASES;
  };
}
