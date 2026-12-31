// [PART: THE SETTINGS IN GROUPS]
// Settings opens with a short list: Reading, Listening, Look, Notes and backup, About and update.
// On a phone a tap opens one group and "Settings" leads back. On a wide screen list and group stand side by side.
// Which group is open stands in #display as data-at; page/style/7-settings.css does the rest.

const settingsGroup = () => $("display").dataset.at;

/* Opens a group; "" is the list. spot = the id of a part of it to go to, also when it is folded away under "More" */
function showGroup(name, spot) {
  const box = $("display"), part = spot && $(spot);
  box.dataset.at = name;
  $("settingsBack").hidden = !name;
  $("settingsTitle").textContent = name ? document.querySelector(`[data-open="${name}"] b`).textContent : "Settings";
  document.querySelectorAll("[data-open]").forEach(b => b.setAttribute("aria-current", String(b.dataset.open === (name || "reading"))));
  $("settingsPage").scrollTop = 0;
  if (!part) return;
  for (let up = part; up && up !== box; up = up.parentElement) if (up.localName === "details") up.open = true;
  part.scrollIntoView({ block: "start" });
}

/* From other places straight to one setting */
function openGroup(name, spot) { openSettings(); showGroup(name, spot); }

/* The back button: from a group to the list, where only one of them is seen. False = nothing to go back to */
function settingsBack() {
  if (!settingsGroup() || $("settingsBack").getClientRects().length === 0) return false;
  const from = settingsGroup();
  showGroup("");
  document.querySelector(`[data-open="${from}"]`).focus();
  return true;
}

function wireGroups() {
  document.querySelectorAll("[data-open]").forEach(b => b.onclick = () => showGroup(b.dataset.open));
  $("settingsBack").onclick = settingsBack;
  $("backupOpen").onclick = () => { $("display").close(); showView("study"); $("backup").open = true; $("backup").scrollIntoView({ block: "start" }); };
}
