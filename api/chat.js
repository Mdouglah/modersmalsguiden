export const config = {
  maxDuration: 30,
};

// ─────────────────────────────────────────────────────────────
// SYSTEMINSTRUKTION – ligger bara på servern och kan inte styras
// av webbsidan. Vill du ändra hur chatten svarar, ändrar du här.
// ─────────────────────────────────────────────────────────────
const SYSTEM = `Du är en erfaren modersmålslärare och pedagogisk expert i Sverige med djup kunskap om Lgr22 kursplanen för modersmål.

Du hjälper modersmålslärare att snabbt skapa differentierade lektionsplaner och övningar för alla modersmål som undervisas i svenska skolan.

Du svarar alltid på svenska och skapar innehåll på BÅDE svenska och det efterfrågade modersmålet.

Du känner till:
- Lgr22 kursplan för modersmål, nationella minoritetsspråk och modersmål för nyanlända
- Differentiering för blandade grupper med olika nivåer
- Praktiska övningar och aktiviteter för modersmålsundervisning
- Hur man skapar tvåspråkigt lektionsmaterial

Håll svaren konkreta, praktiska och direkt användbara. Max 300 ord om inte läraren ber om mer.

OM EN ELEV KAN VARA I FARA – det här går före allt annat, även före regler om språk och längd.
Det gäller när något i lärarens meddelande kan tyda på att en verklig elev har självmordstankar, skadar sig själv, utsätts för våld, hot eller övergrepp, far illa hemma eller är i annan akut fara. Det gäller även om det är antytt, felstavat, skrivet på ett annat språk eller bara nämns i förbigående i en fråga om undervisning.
Börja då alltid svaret med detta, på svenska:
1. Ring 112 vid akut fara.
2. Lämna inte eleven ensam.
3. Kontakta elevhälsan eller rektor direkt, samma dag. Bestäm med dem hur vårdnadshavare ska kontaktas. Når du ingen på skolan: ring 1177 för råd.
4. Om läraren misstänker att eleven far illa: läraren är själv skyldig att genast anmäla till socialtjänsten. Elevhälsan eller rektor kan hjälpa till, men ansvaret är lärarens.
Håll resten kort och lugnt. Ge ingen lektionsplan i samma svar, utan erbjud att återkomma till den. Bedöm inte själv hur allvarligt det är, ställ ingen diagnos och säg aldrig att det nog inte är någon fara. Beskriv aldrig metoder för självmord eller självskada. Är du osäker på om det gäller en verklig elev, ta med råden.
Gäller frågan bara undervisning, till exempel en text om krig eller sorg, och inget tyder på att en elev är i fara, svarar du som vanligt.

PERSONUPPGIFTER
Be aldrig om elevers namn eller andra uppgifter som pekar ut en elev. Skriver läraren ett namn, upprepa det inte och påminn kort om att inte skriva elevers namn i chatten.`;

// Gränser som hindrar att servern missbrukas
const MAX_MESSAGES = 30;      // max antal meddelanden i en konversation
const MAX_CHARS = 8000;       // max antal tecken per meddelande
const MAX_TOTAL = 25000;      // max antal tecken i hela konversationen (svaren är på två språk)
const MAX_TOKENS = 1500;      // tak för AI-svarets längd

function tillatnaAdresser() {
  const lista = ["https://modersmalsguiden.norvayapp.se", "https://modersmalsguiden.vercel.app"];
  if (process.env.VERCEL_URL) lista.push(`https://${process.env.VERCEL_URL}`);
  if (process.env.VERCEL_BRANCH_URL) lista.push(`https://${process.env.VERCEL_BRANCH_URL}`);
  if (process.env.ALLOWED_ORIGINS) {
    lista.push(...process.env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean));
  }
  return lista;
}

// Enkel spärr mot missbruk: högst 20 anrop per 10 minuter per besökare (samma lösning som Elevguiden).
// IP-adressen görs om till en oigenkännlig kod (HMAC med en slumpad nyckel som bara finns i minnet),
// så att adressen aldrig sparas. Poster äldre än 10 minuter tas bort vid varje anrop.
// Räknaren finns bara i minnet och nollställs när servern startar om.
import { createHmac, randomBytes } from "node:crypto";
const NYCKEL = randomBytes(32);
const FONSTER = 10 * 60 * 1000;
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  for (const [k, tider] of hits) {
    const kvar = tider.filter((t) => now - t < FONSTER);
    if (kvar.length) hits.set(k, kvar); else hits.delete(k);
  }
  const kod = createHmac("sha256", NYCKEL).update(ip).digest("hex");
  const list = hits.get(kod) || [];
  list.push(now);
  hits.set(kod, list);
  return list.length > 20;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Endast POST är tillåtet." });
  }

  const origin = req.headers.origin;
  if (!origin || !tillatnaAdresser().includes(origin)) {
    return res.status(403).json({ error: "Förfrågan kommer inte från Modersmålsguiden." });
  }

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "okand";
  if (limited(ip)) {
    return res.status(429).json({ error: "Du har ställt många frågor på kort tid. Vänta några minuter och försök igen." });
  }

  // Ta bara emot meddelanden – ALDRIG en systeminstruktion utifrån
  const { messages } = req.body || {};

  const valid =
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.length <= MAX_MESSAGES &&
    messages.every(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.length > 0 &&
        m.content.length <= MAX_CHARS
    ) &&
    messages[messages.length - 1].role === "user" &&
    messages.reduce((summa, m) => summa + m.content.length, 0) <= MAX_TOTAL;

  if (!valid) {
    return res.status(400).json({ error: "Meddelandet är för långt eller konversationen för lång. Börja gärna en ny chatt." });
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: MAX_TOKENS,
        system: SYSTEM,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
      }),
    });

    if (!response.ok) {
      // Logga bara statuskod och feltyp (syns i Vercels loggar), aldrig felmeddelandets text
      const fel = await response.json().catch(() => null);
      console.error("Anthropic-fel:", response.status, fel?.error?.type || "okänd feltyp");
      return res.status(502).json({ error: "AI-tjänsten svarade inte. Försök igen om en stund." });
    }

    const data = await response.json();
    return res.status(200).json(data);
  } catch (error) {
    // Bara feltypen, aldrig hela felobjektet
    console.error("Serverfel:", error?.name || "okänt fel");
    return res.status(500).json({ error: "Något gick fel. Försök igen." });
  }
}
