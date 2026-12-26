const recipient = window.Gift?.to || (new URLSearchParams(location.search).get("name") || "").trim().slice(0, 60);
const eyebrow = document.querySelector("#eyebrow");
const title = document.querySelector("#title");
const description = document.querySelector("#description");
const openButton = document.querySelector("#open");
const trollButton = document.querySelector("#troll");
const kingdomButton = document.querySelector("#kingdom");
const canvas = document.querySelector("#confetti");
// The rest of the story plays inside this page, so the music carries on from scene to scene.
kingdomButton.addEventListener("click", () => {
  if (location.protocol === "file:") { location.href = "kingdom.html" + location.hash; return; }
  const stage = document.createElement("iframe");
  stage.src = "kingdom.html";
  stage.title = "Your kingdom";
  stage.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:10;background:#0c0620";
  document.querySelector(".card").inert = true;
  document.body.style.overflow = "hidden";
  document.body.append(stage);
});
if (window.Gift?.to) {
  title.firstChild.textContent = Gift.to + ", ";
  if (Gift.from) description.textContent = Gift.from + description.textContent.slice("Someone".length);
}
document.querySelector("#make").hidden = Boolean(window.Gift?.to);   // not shown to someone opening their own gift
let stage = "sealed";
let animation;

function showMessage(label, firstLine, highlight, body) {
  eyebrow.textContent = label;
  const emphasis = document.createElement("em");
  emphasis.textContent = highlight;
  title.replaceChildren(document.createTextNode(firstLine + " "), emphasis);
  description.textContent = body;
}

function celebrate() {
  window.Sound?.chime();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const context = canvas.getContext("2d");
  if (!context) return;

  cancelAnimationFrame(animation);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const scale = devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);
  const colors = ["#e94389", "#ffcf85", "#d4a6ff", "#f98eb9", "#fff3e6"];
  const pieces = Array.from({ length: 130 }, (_, index) => ({
    x: (index % 2 ? .85 : .15) * width,
    y: height * .67,
    vx: (index % 2 ? -1 : 1) * (1 + Math.random() * 8),
    vy: -5 - Math.random() * 10,
    spin: Math.random() * .32 - .16,
    size: 4 + Math.random() * 7,
    color: colors[index % colors.length]
  }));
  const start = performance.now();
  let previous = start;
  function draw(now) {
    context.clearRect(0, 0, width, height);
    if (now - start >= 2400) return;
    const step = Math.min((now - previous) / 16.67, 2);
    previous = now;
    context.globalAlpha = Math.min(1, (2400 - now + start) / 550);
    for (const piece of pieces) {
      piece.x += piece.vx * step;
      piece.y += piece.vy * step;
      piece.vy += .24 * step;
      context.save();
      context.translate(piece.x, piece.y);
      context.rotate(piece.spin * (now - start) / 16.67);
      context.fillStyle = piece.color;
      context.fillRect(0, 0, piece.size, piece.size * .58);
      context.restore();
    }
    animation = requestAnimationFrame(draw);
  }
  animation = requestAnimationFrame(draw);
}

const captchaReplies = [
  "A salad? Today of all days? The cake committee has logged this incident.",
  "Nice try. We checked the lettuce. It had zero candles.",
  "The salad has filed a formal complaint. Please select the cake."
];
let saladAttempts = 0;

trollButton.addEventListener("click", () => {
  if (stage === "captcha") {
    description.textContent = captchaReplies[saladAttempts % captchaReplies.length];
    saladAttempts += 1;
    return;
  }
  if (stage === "sealed") {
    stage = "warning";
    resetOpenDodge();
    showMessage("GLITTER SECURITY", "Caught", "you!", "You touched the glitter. It's in your hair, on your cake, and somehow in a drawer you haven't opened since 2019.");
    openButton.textContent = "Claim my cake";
    trollButton.textContent = "Touch the glitter again";
    resetTrollDodge();
    return;
  }
  if (stage === "warning") {
    showMessage("BREAKING NEWS", "You’ve been", "promoted.", "Congratulations on becoming Chief Glitter Officer. Your salary is one imaginary slice of cake.");
    openButton.textContent = "Collect my salary";
    openButton.focus();
    trollButton.hidden = true;
  }
});

openButton.addEventListener("click", () => {
  if (stage === "sealed") {
    stage = "missing";
    resetOpenDodge();
    showMessage("ONE TINY SETBACK", "Cake", "not found.", "The delivery team says the cake was eaten in transit. We asked for proof and they sent a picture of an empty plate.");
    openButton.textContent = "Check the box again";
    trollButton.hidden = true;
    return;
  }
  if (stage === "missing" || stage === "warning") {
    stage = "captcha";
    showMessage("CAKE CAPTCHA", "Prove you’re", "hungry.", "Select the item that belongs at a party. Our entire security budget went to frosting.");
    openButton.textContent = "🎂 Cake";
    trollButton.textContent = "🥗 Suspicious salad";
    resetTrollDodge();
    trollButton.hidden = false;
    return;
  }
  if (stage === "captcha") {
    stage = "revealed";
    document.querySelector(".card").classList.add("gift-open");
    showMessage("THE REAL SURPRISE", "All of this", recipient ? "is for " + recipient + "!" : "is for you!", "Here’s to a year full of good surprises, big laughs, and cake you actually get to eat. Make a wish! 🎂");
    openButton.textContent = "More confetti!";
    openButton.className = "secondary";
    kingdomButton.hidden = false;
    trollButton.hidden = true;
  }
  celebrate();
});

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function addDodge(button, active) {
  const dodgeLocations = [];
  let dodgeOffset = { x: 0, y: 0 };

  function resetDodge() {
    dodgeLocations.length = 0;
    dodgeOffset = { x: 0, y: 0 };
    button.style.translate = "";
  }

  function dodgeButton() {
    if (!active() || reducedMotion.matches || dodgeLocations.length >= 2) return false;
    const card = document.querySelector(".card").getBoundingClientRect();
    const bounds = button.getBoundingClientRect();
    const inset = 14;
    const left = card.left + inset;
    const right = card.right - bounds.width - inset;
    const top = card.top + inset;
    const bottom = card.bottom - bounds.height - inset;
    const origin = { x: bounds.left - dodgeOffset.x, y: bounds.top - dodgeOffset.y };
    const spots = [
      { x: left, y: top },
      { x: right, y: top + 55 },
      { x: left, y: bottom },
      { x: right, y: bottom }
    ];
    const available = spots.filter((spot, index) =>
      !dodgeLocations.includes(index) &&
      Math.hypot(spot.x - bounds.left, spot.y - bounds.top) >= 40
    );
    if (available.length === 0) return false;
    const spot = available[Math.floor(Math.random() * available.length)];
    dodgeLocations.push(spots.indexOf(spot));
    dodgeOffset = { x: spot.x - origin.x, y: spot.y - origin.y };
    button.style.translate = dodgeOffset.x + "px " + dodgeOffset.y + "px";
    return true;
  }

  button.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") dodgeButton();
  });
  button.addEventListener("click", (event) => {
    if (event.pointerType === "touch" && dodgeButton()) event.stopImmediatePropagation();
  }, { capture: true });
  return resetDodge;
}

const resetOpenDodge = addDodge(openButton, () => stage === "sealed");
const resetTrollDodge = addDodge(trollButton, () => true);

