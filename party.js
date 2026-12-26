const recipient = () => window.Gift?.to || (new URLSearchParams(location.search).get("name") || "").trim().slice(0, 60);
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
const makeLink = document.querySelector("#make");
const actions = document.querySelector(".actions");
const plain = [eyebrow.textContent, "Surprise!", "this is for you.", description.textContent];

function personalise() {
  const [label, first, rest, body] = plain;
  showMessage(label, window.Gift?.to ? Gift.to + "," : first, rest, window.Gift?.from ? Gift.from + body.slice("Someone".length) : body);
  makeLink.hidden = Boolean(window.Gift?.to);   // not shown to someone opening their own gift
}

if (window.Gift?.locked) {
  const lock = document.querySelector("#lock");
  const answer = document.querySelector("#answer");
  const unlockButton = document.querySelector("#unlock");
  const wrong = document.querySelector("#wrong");
  showMessage("LOCKED WITH A SECRET", "Is it", "really you?", "Only the right person knows the answer.");
  document.querySelector("#question").textContent = Gift.question || "What's the secret word?";
  lock.hidden = false;
  actions.hidden = true;
  makeLink.hidden = true;
  lock.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (unlockButton.disabled) return;
    unlockButton.disabled = true;
    unlockButton.textContent = "Checking…";
    wrong.textContent = "";
    const right = await Gift.open(answer.value);
    unlockButton.disabled = false;
    unlockButton.textContent = "Unlock my gift";
    if (!right) {
      wrong.textContent = "That's not it. Try again.";
      answer.select();
      return;
    }
    if (location.protocol === "file:") history.replaceState(null, "", "#g=" + Gift.encode(Gift));
    lock.hidden = true;
    actions.hidden = false;
    personalise();
    openButton.focus();
  });
} else {
  personalise();
}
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
    showMessage("THE REAL SURPRISE", "All of this", recipient() ? "is for " + recipient() + "!" : "is for you!", "Here’s to a year full of good surprises, big laughs, and cake you actually get to eat. Make a wish! 🎂");
    openButton.textContent = "More confetti!";
    openButton.className = "secondary";
    kingdomButton.hidden = false;
    trollButton.hidden = true;
  }
  celebrate();
});

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

// Where the words, the cake and the other buttons are, so a runaway button never lands on them.
function occupied(button) {
  const boxes = [];
  for (const element of [eyebrow, title, description]) {
    const range = document.createRange();
    range.selectNodeContents(element);
    boxes.push(...range.getClientRects());
  }
  for (const element of document.querySelectorAll("button, .make, .cake, .candle, .present")) {
    if (element !== button) boxes.push(element.getBoundingClientRect());
  }
  return boxes.filter((box) => box.width && box.height);
}

function isClear(x, y, width, height, boxes, gap = 8) {
  return boxes.every((box) =>
    x + width + gap <= box.left || x - gap >= box.right ||
    y + height + gap <= box.top || y - gap >= box.bottom
  );
}

const settleButtons = [];

function addDodge(button, active) {
  let dodges = 0;
  let dodgeOffset = { x: 0, y: 0 };

  function moveTo(offset) {
    dodgeOffset = offset;
    button.style.translate = offset.x || offset.y ? offset.x + "px " + offset.y + "px" : "";
  }

  function resetDodge() {
    dodges = 0;
    moveTo({ x: 0, y: 0 });
  }

  function dodgeButton() {
    if (!active() || reducedMotion.matches || dodges >= 2) return false;
    const { left, top, width, height } = button.getBoundingClientRect();
    const boxes = occupied(button);
    const inset = 10;
    const maxX = document.documentElement.clientWidth - width - inset;
    const maxY = innerHeight - height - inset;
    const spots = [];
    for (let y = inset; y <= maxY; y += 12) {
      for (let x = inset; x <= maxX; x += 12) {
        if (Math.hypot(x - left, y - top) >= 60 && isClear(x, y, width, height, boxes)) spots.push({ x, y });
      }
    }
    if (spots.length === 0) return false;
    const spot = spots[Math.floor(Math.random() * spots.length)];
    dodges += 1;
    moveTo({ x: spot.x - left + dodgeOffset.x, y: spot.y - top + dodgeOffset.y });
    return true;
  }

  // The words or the screen changed: go home if this button is now in the way.
  settleButtons.push(() => {
    if (!dodgeOffset.x && !dodgeOffset.y) return;
    const { left, top, width, height } = button.getBoundingClientRect();
    const onScreen = left >= 0 && left + width <= document.documentElement.clientWidth;
    if (!onScreen || !isClear(left, top, width, height, occupied(button), 0)) moveTo({ x: 0, y: 0 });
  });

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

const settle = () => settleButtons.forEach((check) => check());
new MutationObserver(settle).observe(document.querySelector(".card"), { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });
addEventListener("resize", settle);
