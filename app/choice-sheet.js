// [PART: CHOOSE ONE OF A LIST]
// Every <select> of the page opens this sheet instead of the gray list of the system. The <select>
// itself stays and keeps the value, so nothing else has to know about it. It must stand in a <label>.

function openChoice(list) {
  const box = $("choiceList"), options = [...list.options], numbers = options.length > 8 && options.every(o => /^\d+$/.test(o.textContent));
  const row = list.closest("label"), name = row?.querySelector("span")?.firstChild?.textContent || list.getAttribute("aria-label") || "Choose";
  $("choiceTitle").textContent = name.trim();
  box.textContent = "";
  box.className = numbers ? "grid numbers" : "options";
  for (const o of options) {
    const button = el("button", o.selected ? "on" : "", o.textContent), chosen = o.selected;
    button.setAttribute("aria-pressed", String(chosen));
    if (list.id === "font") button.style.fontFamily = FONTS[o.value];
    if (!numbers && chosen) button.append(icon("check"));
    button.onclick = () => {
      $("choice").close();
      list.focus();
      if (o.value === list.value) return;
      list.value = o.value;
      list.dispatchEvent(new Event("change", { bubbles: true }));
    };
    box.append(button);
  }
  $("choice").showModal();
  (box.querySelector(".on") || box.firstChild)?.scrollIntoView({ block: "center" });
  box.querySelector(".on")?.focus();
}

/* Colors the part of every slider up to its knob */
function fillSliders() {
  document.querySelectorAll("input[type=range]").forEach(s => s.style.setProperty("--fill", (s.value - s.min) / (s.max - s.min) * 100 + "%"));
}

function wireChoices() {
  document.addEventListener("input", e => { if (e.target.type === "range") fillSliders(); });
  // The style sheet lets fingers pass through the list to its label, so the system's list never opens
  document.addEventListener("click", e => {
    const list = e.target.closest?.("label")?.querySelector("select");
    if (!list || list.disabled) return;
    e.preventDefault();
    openChoice(list);
  });
  document.addEventListener("keydown", e => {
    if (e.target.localName !== "select" || !["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    openChoice(e.target);
  });
  // A tap beside a box closes it
  document.addEventListener("pointerdown", e => {
    const box = e.target;
    if (box.localName !== "dialog" || box.id === "tour" || box.id === "spanNote") return;
    const r = box.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) box.close();
  });
}
