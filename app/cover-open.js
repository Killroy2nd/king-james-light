// [PART: OPENING THE CLOSED BIBLE]
// Dragging turns it. Tapping knocks on it, swings the front cover open, zooms into the
// title page, then fades to your place in the text.

function hideCover() {
  stopThumping();  //@ thump
  coverTimers.forEach(clearTimeout);
  $("cover").hidden = true;
  colorBars();
  behindCover(false);
  opening = false;
  relayout();
  maybeTour();
}

function openBible() {
  if (opening) return;
  opening = true;
  $("cover").classList.remove("editing");
  $("cover").classList.add("opening");
  $("coverPanel").hidden = true;
  thump(settings.cover.material);
  if (calm()) return hideCover();
  const later = (ms, job) => coverTimers.push(setTimeout(job, ms));
  angle = { x: 0, y: 0 };
  $("book").classList.add("settle");
  turnBook();
  // slide the book over so the open cover has room, like laying it on a desk
  const shift = Math.min($("scene").offsetWidth * .42, innerWidth * .2);
  $("scene").style.transform = `translateX(${shift}px)`;
  later(450, () => $("frontCover").classList.add("open"));
  later(800, pageSound);
  later(1800, () => {                        // zoom until the page fills the screen
    const page = $("titlePage").getBoundingClientRect(), scene = $("scene").getBoundingClientRect();
    const scale = Math.max(innerWidth / page.width, innerHeight / page.height) * 1.06;
    const px = page.left + page.width / 2, py = page.top + page.height / 2;
    const cx = scene.left + scene.width / 2, cy = scene.top + scene.height / 2;
    $("scene").style.transform = `translate(${innerWidth / 2 - (cx - shift) - (px - cx) * scale}px, ${innerHeight / 2 - cy - (py - cy) * scale}px) scale(${scale})`;
  });
  later(3000, () => $("cover").classList.add("fade"));
  later(3500, hideCover);
}

function wireCover() {
  const scene = $("scene");
  let grab = null;
  scene.onpointerdown = e => {
    if (game) { e.preventDefault(); return thumpIt(e.clientX, e.clientY); }  //@ thump
    if (opening) return;
    grab = { x: e.clientX, y: e.clientY, angle: { ...angle }, moved: false };
    scene.setPointerCapture(e.pointerId);
    $("book").classList.remove("settle");
  };
  scene.onpointermove = e => {
    if (!grab) return;
    const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
    if (Math.hypot(dx, dy) > 8) grab.moved = true;
    if (!grab.moved) return;
    angle = { y: grab.angle.y + dx * .6, x: Math.max(-70, Math.min(70, grab.angle.x - dy * .4)) };
    turnBook();
  };
  scene.onpointerup = () => { const tap = grab && !grab.moved; grab = null; if (tap) openBible(); };
  scene.onpointercancel = () => grab = null;
  scene.onkeydown = e => {
//@begin thump
    if (game) {
      if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); const r = scene.getBoundingClientRect(); thumpIt(r.left + r.width / 2, r.top + r.height / 3); }
      return;
    }
//@end
    if (e.key === "Enter" || e.key === " ") openBible();
    const turnBy = { ArrowLeft: -20, ArrowRight: 20 }[e.key];
    if (turnBy) { angle.y += turnBy; turnBook(); }
  };
  $("openBible").onclick = openBible;
  $("skipCover").onclick = hideCover;
  $("thumpMode").onclick = startThumping;  //@ thump
  $("again").onclick = startThumping;  //@ thump
  $("quitThump").onclick = $("doneThump").onclick = showCover;  //@ thump
  $("customize").onclick = () => { $("coverPanel").hidden = false; $("cover").classList.add("editing"); };
  $("doneCustomize").onclick = () => { $("coverPanel").hidden = true; $("cover").classList.remove("editing"); };
  const change = (key, value) => { settings.cover = { ...settings.cover, [key]: value }; dressCover(); applySettings(); };
  $("material").onchange = e => { change("material", e.target.value); thump(e.target.value); };   // hear it
  $("coverColor").oninput = e => change("color", e.target.value);
  $("letters").onchange = e => change("letters", e.target.value);
  $("ownerName").oninput = e => change("name", e.target.value);
  $("coverSounds").onchange = $("sounds").onchange = e => { settings.sounds = e.target.checked; applySettings(); };
  $("showCover").onchange = e => { settings.showCover = e.target.checked; applySettings(); };
  $("twoPages").onchange = e => { settings.twoPages = e.target.checked; applySettings(); relayout(); };
  $("closeBible").onclick = () => { $("display").close(); showView("read"); showCover(); };

  wide.addEventListener("change", relayout);
  let waiting = 0;
  addEventListener("resize", () => { clearTimeout(waiting); waiting = setTimeout(() => { removeLeaves(); relayout(); }, 150); });
  addEventListener("scroll", () => { if (!isSpread()) noteAnchor(); }, { passive: true });
}
