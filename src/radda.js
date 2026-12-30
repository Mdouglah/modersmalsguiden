// Räddar en lektionsplan som blev avklippt innan AI:n hann skriva klart.
// Texten är JSON. Den läses tecken för tecken, och det som är öppet stängs på rätt sätt,
// så att allt som hann komma kan visas. Inget läggs till, förutom "…" där en text bryts mitt i.

function stang(text) {
  const oppna = [];      // öppna klamrar: "{" eller "["
  let iText = false;
  let vantarVarde = false; // sant efter kolon, falskt när värdet är klart
  let nyckel = false;    // texten som läses är ett fältnamn
  let sakert = 0;        // hit är allt helt
  let sakerStack = [];

  const klart = (i) => { sakert = i; sakerStack = [...oppna]; };

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (iText) {
      if (c === "\\") { i++; continue; }
      if (c === '"') {
        iText = false;
        if (!nyckel) { vantarVarde = false; klart(i + 1); }
      }
      continue;
    }
    if (c === '"') {
      iText = true;
      nyckel = oppna.at(-1) === "{" && !vantarVarde;
    } else if (c === ":") {
      vantarVarde = true;
    } else if (c === "{" || c === "[") {
      oppna.push(c); vantarVarde = false; klart(i + 1);
    } else if (c === "}" || c === "]") {
      oppna.pop(); vantarVarde = false; klart(i + 1);
    }
  }

  let ut;
  let stack;
  if (iText && !nyckel) {
    // Avklippt mitt i en text: behåll den och markera med "…"
    ut = text.replace(/\\(u[0-9a-fA-F]{0,3})?$/, "").trimEnd() + ' …"';
    stack = oppna;
  } else {
    ut = text.slice(0, sakert);
    stack = sakerStack;
  }
  return ut + [...stack].reverse().map((c) => (c === "{" ? "}" : "]")).join("");
}

const arText = (v) => typeof v === "string" && v.trim() !== "";

// Ger { plan, hel }. plan är null om inget användbart hann komma.
export function lasPlan(raText) {
  const text = raText.replace(/```json|```/g, "").trim();
  try {
    const plan = JSON.parse(text);
    if (plan && typeof plan === "object" && !Array.isArray(plan)) return { plan, hel: true };
  } catch { /* avklippt – försök rädda nedan */ }

  const start = text.indexOf("{");
  if (start < 0) return { plan: null, hel: false };
  try {
    const plan = JSON.parse(stang(text.slice(start)));
    plan.nivaer = Array.isArray(plan.nivaer)
      ? plan.nivaer.filter((n) => n && arText(n.niva) && (arText(n.aktivitetSvenska) || arText(n.aktivitetMalsprak)))
      : [];
    const nagot = arText(plan.malSvenska) || plan.nivaer.length > 0;
    return { plan: nagot ? plan : null, hel: false };
  } catch {
    return { plan: null, hel: false };
  }
}

// Vilka delar saknas? Används i förklaringen till läraren.
export function saknas(plan, valdaNivaer) {
  const finns = (plan.nivaer || []).map((n) => n.niva);
  const delar = valdaNivaer.filter((n) => !finns.includes(n)).map((n) => `nivån ${n}`);
  if (!arText(plan.avslutning)) delar.push("avslutning");
  if (!arText(plan.materialSvenska)) delar.push("material");
  if (!arText(plan.bedomning)) delar.push("bedömning");
  return delar;
}
