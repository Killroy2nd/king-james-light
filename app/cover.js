// [PART: THE CLOSED BIBLE]
// A box built from flat pieces placed in 3D by the style sheet.

const START_ANGLE = { x: -8, y: -28 };
let angle = { ...START_ANGLE }, opening = false, coverTimers = [];

const turnBook = () => $("book").style.transform = `rotateX(${angle.x}deg) rotateY(${angle.y}deg)`;

/* Draw a surface texture for each material: light and dark specks */
const grains = {};
function grain(material) {
  if (grains[material]) return grains[material];
  const size = 240, canvas = el("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d");
  const dab = (x, y, w, h, light, strength) => {
    g.fillStyle = `rgba(${light ? "255,240,220" : "0,0,0"},${strength})`;
    g.fillRect(x, y, w, h);
  };
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (material === "leather") {
    for (let i = 0; i < 5200; i++) {
      g.beginPath();
      g.arc(random() * size, random() * size, .6 + random() * 2.2, 0, 7);
      g.fillStyle = random() < .4 ? "rgba(255,230,200,.07)" : "rgba(0,0,0,.14)";
      g.fill();
    }
  } else if (material === "wood") {
    for (let x = 0; x < size; x += 2) {
      const dark = random() < .55, strength = .05 + random() * .25, phase = random() * 6;
      for (let y = 0; y < size; y += 4) dab(x + Math.sin(y / 38 + x / 50 + phase * .1) * 6, y, 1 + random() * 2, 4, !dark, dark ? strength : strength / 2);
    }
  } else if (material === "cloth") {
    for (let i = 0; i < size; i += 3) { dab(i, 0, 1, size, false, .18); dab(0, i, size, 1, true, .09); }
    for (let i = 0; i < 2500; i++) dab(random() * size, random() * size, 2, 2, random() < .5, .12);
  } else {
    for (let i = 0; i < 2600; i++) dab(random() * size - 40, random() * size, 20 + random() * 120, 1, random() < .55, .05 + random() * .14);
  }
  const shine = material === "metal" ? "linear-gradient(115deg,#0005,#fff5 32%,#0003 50%,#fff3 68%,#0006)," :
                material === "cloth" ? "" : "linear-gradient(125deg,#fff2,#0000 40%,#0004),";
  return grains[material] = `${shine}url(${canvas.toDataURL()})`;
}

function dressCover() {
  const c = settings.cover, root = $("cover").style;
  root.setProperty("--coverColor", c.color);
  root.setProperty("--letters", c.letters);
  root.setProperty("--grain", grain(c.material));
  $("coverName").textContent = c.name;
  $("material").value = c.material;
  $("coverColor").value = c.color;
  $("letters").value = c.letters;
  if ($("ownerName").value !== c.name) $("ownerName").value = c.name;
}

function behindCover(on) { document.querySelectorAll("header,main,nav,.float").forEach(e => e.inert = on); }

function showCover() {
  coverTimers.forEach(clearTimeout);
  stopReading(); closeAudio(); deselect();
  opening = false;
  angle = { ...START_ANGLE };
  $("scene").style.transform = "";
  $("frontCover").classList.remove("open");
  $("book").classList.remove("settle");
  $("cover").classList.remove("fade", "editing", "opening");
  $("coverPanel").hidden = true;
  $("titleFoot").textContent = "KING JAMES VERSION";
  stopThumping();  //@ thump
  dressCover();
  turnBook();
  $("cover").hidden = false;
  behindCover(true);
  colorBars();
}

/* Swiping past the first or last page shuts the book again. From the end,
   it also turns over to show the back cover. */
function closeBook(atEnd) {
  if (!$("cover").hidden) return;
  showCover();
  const rest = atEnd ? { x: -8, y: 152 } : { ...START_ANGLE };
  if (calm()) { angle = rest; turnBook(); thump(settings.cover.material); return; }
  opening = true;                                  // no tapping while it closes
  $("cover").classList.add("opening");
  if (atEnd) $("titleFoot").textContent = "AMEN.";
  const front = $("frontCover"), scene = $("scene");
  const later = (ms, job) => coverTimers.push(setTimeout(job, ms));
  angle = { x: 0, y: 0 };
  turnBook();
  front.style.transition = scene.style.transition = "none";      // start already open
  front.classList.add("open");
  scene.style.transform = `translateX(${Math.min(scene.offsetWidth * .42, innerWidth * .2)}px)`;
  front.offsetWidth;                                             // apply before animating
  front.style.transition = scene.style.transition = "";
  pageSound();
  later(350, () => { front.classList.remove("open"); scene.style.transform = ""; });
  later(1350, () => thump(settings.cover.material));
  later(1650, () => {
    angle = rest;
    $("book").classList.add("settle");
    turnBook();
  });
  later(2300, () => { opening = false; $("cover").classList.remove("opening"); });
}
