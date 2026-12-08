const menuButton = document.getElementById("menu-button");
const navLinks = document.getElementById("nav-links");

menuButton.addEventListener("click", function () {
  navLinks.classList.toggle("open");
  const isOpen = navLinks.classList.contains("open");
  menuButton.setAttribute("aria-expanded", isOpen);
});

navLinks.querySelectorAll("a").forEach(function (link) {
  link.addEventListener("click", function () {
    navLinks.classList.remove("open");
    menuButton.setAttribute("aria-expanded", false);
  });
});

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function pad(n, size) {
  return String(n).padStart(size || 2, "0");
}

function formatDuration(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return pad(h) + ":" + pad(m) + ":" + pad(s);
}

function makeEye(el) {
  el.classList.add("tracker");
  el.innerHTML = '<span class="iris-track"><span class="iris"><span class="pupil"></span></span></span>';
}

const bubbleArea = document.getElementById("bubbles");
const numberOfBubbles = 16;

for (let i = 0; i < numberOfBubbles; i++) {
  const bubble = document.createElement("span");
  bubble.classList.add("bubble");

  const size = Math.random() * 34 + 10;
  bubble.style.width = size + "px";
  bubble.style.height = size + "px";
  bubble.style.left = Math.random() * 100 + "%";
  bubble.style.animationDuration = Math.random() * 12 + 12 + "s";
  bubble.style.animationDelay = Math.random() * -24 + "s";

  if (size > 22 && i % 3 === 0) {
    makeEye(bubble);
  }

  bubbleArea.appendChild(bubble);
}

let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 3;
let hasMouse = false;

function updateEyes() {
  document.querySelectorAll(".tracker").forEach(function (eye) {
    const track = eye.querySelector(".iris-track");
    if (!track) return;

    const box = eye.getBoundingClientRect();
    if (box.bottom < 0 || box.top > window.innerHeight) return;

    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const dx = mouseX - cx;
    const dy = mouseY - cy;
    const distance = Math.hypot(dx, dy) || 1;

    const maxTravel = box.width * 0.22;
    const travel = Math.min(distance / 6, maxTravel);

    track.style.setProperty("--x", (dx / distance) * travel + "px");
    track.style.setProperty("--y", (dy / distance) * travel + "px");
  });
}

function wander() {
  if (!hasMouse) {
    mouseX = Math.random() * window.innerWidth;
    mouseY = Math.random() * window.innerHeight;
    updateEyes();
  }
  setTimeout(wander, 1600 + Math.random() * 2200);
}

function blink() {
  const irises = document.querySelectorAll(".iris");
  if (irises.length) {
    const iris = irises[Math.floor(Math.random() * irises.length)];
    iris.classList.add("blink");
    setTimeout(function () {
      iris.classList.remove("blink");
    }, 140);
  }
  setTimeout(blink, 1200 + Math.random() * 2600);
}

const reticle = document.getElementById("reticle");
const reticleLabel = document.getElementById("reticle-label");
const hudX = document.getElementById("hud-x");
const hudY = document.getElementById("hud-y");
let reticleX = mouseX;
let reticleY = mouseY;
let distanceTravelled = 0;
let lastX = null;
let lastY = null;

let wanderResumeTimer = null;

// One function for every kind of pointer: mouse, pen or finger.
function trackPointer(x, y) {
  clearTimeout(wanderResumeTimer);
  hasMouse = true;
  mouseX = x;
  mouseY = y;

  if (lastX !== null) {
    distanceTravelled += Math.hypot(mouseX - lastX, mouseY - lastY);
  }
  lastX = mouseX;
  lastY = mouseY;

  reticle.classList.add("visible");
  updateEyes();
}

// A finger lifted: hide the reticle, and let the eyes wander again
// after a short pause (a mouse stays "present" until it leaves).
function releaseTouch() {
  lastX = null;
  lastY = null;
  reticle.classList.remove("visible");
  clearTimeout(wanderResumeTimer);
  wanderResumeTimer = setTimeout(function () {
    hasMouse = false;
  }, 2500);
}

// pointerdown: a tap makes the eyes look at the finger straight away.
window.addEventListener("pointerdown", function (event) {
  if (event.pointerType === "touch") {
    lastX = null; // don't count the jump from the last touch as distance
  }
  trackPointer(event.clientX, event.clientY);
});

// pointermove: mouse movement, pen movement and finger drags.
window.addEventListener("pointermove", function (event) {
  trackPointer(event.clientX, event.clientY);
});

window.addEventListener("pointerup", function (event) {
  if (event.pointerType === "touch") releaseTouch();
});

// When a swipe turns into a page scroll, the browser sends pointercancel
// and stops sending pointermove. Touch events keep coming during the
// scroll, so a passive touchmove keeps the eyes on the finger without
// blocking scrolling.
let touchScrolling = false;

window.addEventListener("pointercancel", function (event) {
  if (event.pointerType === "touch") touchScrolling = true;
});

window.addEventListener("touchmove", function (event) {
  if (!touchScrolling) return;
  const touch = event.touches[0];
  if (touch) trackPointer(touch.clientX, touch.clientY);
}, { passive: true });

window.addEventListener("touchend", function (event) {
  if (touchScrolling && event.touches.length === 0) {
    touchScrolling = false;
    releaseTouch();
  }
}, { passive: true });

// Mouse left the window: relatedTarget is null when the pointer exits the page.
document.addEventListener("pointerout", function (event) {
  if (event.pointerType === "mouse" && !event.relatedTarget) {
    reticle.classList.remove("visible");
  }
});

window.addEventListener("scroll", updateEyes, { passive: true });

function followCursor() {
  const ease = reduceMotion ? 1 : 0.12;
  reticleX += (mouseX - reticleX) * ease;
  reticleY += (mouseY - reticleY) * ease;
  reticle.style.transform = "translate(" + reticleX + "px, " + reticleY + "px)";

  const x = pad(Math.round(reticleX), 4);
  const y = pad(Math.round(reticleY), 4);
  reticleLabel.textContent = "TRK " + x + "," + y;
  if (hudX) hudX.textContent = x;
  if (hudY) hudY.textContent = y;

  requestAnimationFrame(followCursor);
}

document.querySelectorAll("a, button, .card, .frame").forEach(function (el) {
  el.addEventListener("mouseenter", function () {
    reticle.classList.add("locked");
    document.body.classList.add("interested");
  });
  el.addEventListener("mouseleave", function () {
    reticle.classList.remove("locked");
    document.body.classList.remove("interested");
  });
});

let totalLooks = 0;
const looksOutput = document.getElementById("obs-looks");

document.querySelectorAll(".card").forEach(function (card) {
  const seen = card.querySelector(".seen");
  let count = 0;

  card.addEventListener("mouseenter", function () {
    count++;
    totalLooks++;
    seen.textContent = "seen " + count + "×";
    seen.classList.add("bumped");
    looksOutput.textContent = totalLooks;
  });

  card.addEventListener("mouseleave", function () {
    seen.classList.remove("bumped");
  });
});

function showNoSignalOn(holder) {
  if (holder.classList.contains("no-signal")) return;
  holder.classList.add("no-signal");
  const text = document.createElement("span");
  text.className = "no-signal-text";
  text.setAttribute("aria-hidden", "true");
  text.textContent = "NO SIGNAL";
  holder.appendChild(text);
}

document.querySelectorAll(".frame .feed img, .card-image img").forEach(function (img) {
  function showNoSignal() {
    showNoSignalOn(img.parentElement);
  }

  img.addEventListener("error", showNoSignal);
  if (img.complete && img.naturalWidth === 0) {
    showNoSignal();
  }
});

const startTime = Date.now();
const timecode = document.getElementById("timecode");
const obsTime = document.getElementById("obs-time");
const obsDistance = document.getElementById("obs-distance");
const clocks = document.querySelectorAll("[data-clock]");

function tick() {
  const elapsed = Math.floor((Date.now() - startTime) / 1000);
  const duration = formatDuration(elapsed);
  timecode.textContent = duration;
  obsTime.textContent = duration;
  obsDistance.textContent = Math.round(distanceTravelled).toLocaleString() + " px";

  const now = new Date();
  const stamp =
    now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()) + " " +
    pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds());
  clocks.forEach(function (clock) {
    clock.textContent = stamp;
  });
}

const sections = document.querySelectorAll("main section");
const viewedSections = new Set();
const obsSections = document.getElementById("obs-sections");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        viewedSections.add(entry.target.id);
        obsSections.textContent = viewedSections.size + " / " + sections.length;
      }
    });
  }, { threshold: 0.35 });

  sections.forEach(function (section) {
    observer.observe(section);
  });
}

const maxDepth = 200;
const depthFill = document.getElementById("depth-fill");
const depthMarker = document.getElementById("depth-marker");
const depthReadout = document.getElementById("depth-readout");
const obsDepth = document.getElementById("obs-depth");
const depthTrack = document.querySelector(".depth-track");
let deepest = 0;

function updateDepth() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? Math.min(Math.max(window.scrollY / scrollable, 0), 1) : 0;
  const depth = Math.round(progress * maxDepth);

  depthFill.style.height = progress * 100 + "%";
  depthMarker.style.top = progress * 100 + "%";
  depthReadout.textContent = "\u2212" + pad(depth, 3) + " m";
  depthMarker.classList.toggle("deep", progress > 0.75);

  if (depth > deepest) {
    deepest = depth;
    obsDepth.textContent = deepest + " m";
  }
}

function sizeGauge() {
  depthTrack.style.setProperty("--gauge-h", depthTrack.offsetHeight + "px");
  updateDepth();
}

window.addEventListener("scroll", updateDepth, { passive: true });
window.addEventListener("resize", sizeGauge);

const zoomView = document.getElementById("zoom-view");
const zoomFeed = document.getElementById("zoom-feed");
const zoomImg = document.getElementById("zoom-img");
const zoomCam = document.getElementById("zoom-cam");
const zoomLevel = document.getElementById("zoom-level");
const zoomTitle = document.getElementById("zoom-title");
const zoomCategory = document.getElementById("zoom-category");
const zoomNumber = document.getElementById("zoom-number");
const zoomClose = document.getElementById("zoom-close");
let zoomTimer = null;
let lastOpener = null;

function openZoom(details, opener) {
  lastOpener = opener;

  zoomFeed.classList.remove("no-signal");
  const oldText = zoomFeed.querySelector(".no-signal-text");
  if (oldText) oldText.remove();

  zoomImg.src = details.src;
  zoomImg.alt = details.alt;
  zoomCam.textContent = details.cam;
  zoomTitle.textContent = details.title;
  zoomCategory.textContent = details.category;
  zoomNumber.textContent = details.number;

  zoomImg.style.animation = "none";
  void zoomImg.offsetWidth;
  zoomImg.style.animation = "";

  if (details.broken) {
    showNoSignalOn(zoomFeed);
  }

  zoomView.showModal();
  document.body.classList.add("zoom-open");
  zoomClose.focus();

  let level = 1;
  clearInterval(zoomTimer);
  zoomLevel.textContent = "1.0";
  zoomTimer = setInterval(function () {
    level = Math.min(level + 0.1, 4);
    zoomLevel.textContent = level.toFixed(1);
    if (level >= 4) clearInterval(zoomTimer);
  }, reduceMotion ? 0 : 25);
}

function closeZoom() {
  if (zoomView.open) zoomView.close();
}

zoomView.addEventListener("close", function () {
  clearInterval(zoomTimer);
  document.body.classList.remove("zoom-open");
  if (lastOpener) lastOpener.focus();
});

zoomClose.addEventListener("click", closeZoom);

zoomView.addEventListener("click", function (event) {
  if (event.target === zoomView) closeZoom();
});

zoomImg.addEventListener("error", function () {
  if (zoomView.open && zoomImg.getAttribute("src")) showNoSignalOn(zoomFeed);
});

function makeZoomable(el, getDetails) {
  const details = getDetails();
  el.setAttribute("tabindex", "0");
  el.setAttribute("role", "button");
  el.setAttribute("aria-haspopup", "dialog");
  el.setAttribute("aria-label", "Enlarge " + details.title);

  function open() {
    openZoom(getDetails(), el);
  }

  el.addEventListener("click", open);
  el.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      open();
    }
  });
}

const featuredFrame = document.querySelector(".exhibition .frame");
const featuredPanel = document.querySelector(".exhibition .glass-panel");

makeZoomable(featuredFrame, function () {
  const img = featuredFrame.querySelector("img");
  return {
    src: img.getAttribute("src"),
    alt: img.alt,
    broken: featuredFrame.querySelector(".no-signal") !== null,
    cam: "CAM 03 \u2014 GALLERY B",
    title: featuredPanel.querySelector("h2").textContent,
    category: "Exhibition",
    number: featuredPanel.querySelector(".label").textContent
  };
});

document.querySelectorAll(".card").forEach(function (card) {
  makeZoomable(card, function () {
    const img = card.querySelector("img");
    return {
      src: img.getAttribute("src"),
      alt: img.alt,
      broken: card.querySelector(".no-signal") !== null,
      cam: card.querySelector(".card-cam").textContent,
      title: card.querySelector("h3").textContent,
      category: card.querySelector(".category").textContent,
      number: card.querySelector(".archive-number").textContent
    };
  });
});

document.getElementById("visitor-id").textContent = "VISITOR_" + pad(Math.floor(Math.random() * 10000), 4);
document.getElementById("year").textContent = new Date().getFullYear();

tick();
setInterval(tick, 1000);
sizeGauge();
updateEyes();
followCursor();
wander();
if (!reduceMotion) {
  blink();
}