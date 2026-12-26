const $ = id => document.getElementById(id);
// Starting points. The sender can change every word.
const LETTERS = {
  girlfriend: "I could have just sent a message. But you deserve a castle, a cheering crowd and a sky full of lanterns, so here they are.\n\nEvery rose in that bouquet is made of tiny letters, because there is so much I want to say and I never find the right words.\n\nSo here are the simple ones. I love you. My favourite place is wherever you are.",
  boyfriend: "You probably didn't expect a castle today. Too late, the crowd is already cheering.\n\nI don't always find the right words, so I had thousands of tiny letters turned into roses instead.\n\nWhat they are trying to say is simple. I love you. You are my favourite person, my calm and my best adventure.",
  friend: "Anyone can send a message. You get a castle.\n\nThank you for every laugh, every late talk and every time you showed up without being asked. Life is a lot more fun with you in it.\n\nThe whole kingdom agrees: you are one of the good ones.",
  sister: "Don't get used to the royal treatment. The castle is only yours for today.\n\nI don't say it often, but I'm really glad I got you. You know me better than almost anyone, and you still put up with me.\n\nI'm always on your side. Even when you're wrong.",
  brother: "Yes, I sent you a castle and a bouquet. No, you can't make fun of me for it.\n\nYou have annoyed me for years, and I would still pick you every single time. Thank you for having my back, even when you pretended you didn't.\n\nNow stop smiling at your phone.",
  parent: "You have done so much for me that a message never felt like enough. So I sent a whole kingdom.\n\nThank you for your patience, your care and all the things you did quietly and never mentioned. I noticed more of them than you think.\n\nI love you, and I'm proud to be yours.",
  crush: "This might be a slightly dramatic way to say hello. There is a castle involved.\n\nBut you make ordinary days better, and I wanted to give you something that made you smile the way you make me smile.\n\nThat's all. No pressure. Just roses.",
  other: "I could have just sent a message. But you deserve a castle, a cheering crowd and a sky full of lanterns, so here they are.\n\nThank you for being you. The world is brighter with you in it.",
};
$("question").maxLength = Gift.HINT;
for (const key of ["to", "from", "letter"]) $(key).maxLength = Gift.LIMITS[key];
let suggested = "";
const count = () => { $("count").textContent = `${$("letter").value.length} of ${Gift.LIMITS.letter} characters. "Dear …" and your name are added for you.`; };
function suggest() {
  if ($("letter").value.trim() && $("letter").value !== suggested) return;      // never replace words they wrote
  $("letter").value = suggested = LETTERS[$("who").value]; count();
}
const SONG_NAMES = { love: "🎵 Slow and dreamy", fun: "🎵 Happy and bouncy", family: "🎵 Gentle piano" };
let playing = false;
const hush = () => { if (playing) Sound.stop(); playing = false; $("hear").textContent = "▶ Hear their song"; };
$("hear").onclick = () => { if (playing) return hush(); Sound.preview($("who").value); playing = true; $("hear").textContent = "■ Stop"; };
$("who").onchange = () => { hush(); suggest(); $("song").textContent = SONG_NAMES[Sound.songFor($("who").value)]; };
$("who").onchange();
$("form").oninput = () => { count(); $("answer").setCustomValidity(""); $("result").hidden = true; };             // the old link no longer matches
$("form").onsubmit = async event => {
  event.preventDefault();
  for (const key of ["to", "letter"]) if (!$(key).value.trim()) { $(key).value = ""; $(key).reportValidity(); return; }
  const question = $("question").value.trim(), answer = $("answer").value, locked = Boolean(question || answer.trim());
  if (locked && Gift.same(answer).length < 4) { $("answer").setCustomValidity("Please use an answer with at least 4 letters or numbers."); $("answer").reportValidity(); return; }
  const url = new URL("index.html", location.href);
  if (location.protocol !== "file:") url.pathname = url.pathname.replace(/index\.html$/, "");
  const gift = { to: $("to").value, from: $("from").value, who: $("who").value, letter: $("letter").value };
  const typed = () => ["to", "from", "who", "letter", "question", "answer"].map(id => $(id).value).join("\n"), before = typed();
  $("go").disabled = true;
  try { url.hash = locked ? "s=" + await Gift.lock(gift, question, answer) : "g=" + Gift.encode(gift); } finally { $("go").disabled = false; }
  if (typed() !== before) return;                                               // they kept typing: wait for the next press
  $("safety").textContent = locked ? "Locked. A copied link shows only your question. Don't send the answer with the link, and don't lose it: it can't be recovered." : "Not locked: anyone who has this link can read the names and the letter.";
  $("link").value = $("preview").href = url.href;
  $("whatsapp").href = "https://wa.me/?text=" + encodeURIComponent("I made something for you. Open it with the sound on: " + url.href);
  $("copy").textContent = "Copy link";
  hush();
  $("result").hidden = false;
  $("result").scrollIntoView({ block: "nearest" });
};
$("copy").onclick = async () => {
  try { await navigator.clipboard.writeText($("link").value); }
  catch { $("link").select(); document.execCommand("copy"); }
  $("copy").textContent = "Copied!";
};
