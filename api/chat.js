export const config = {
  maxDuration: 30,
};

// ─────────────────────────────────────────────────────────────
// SYSTEMINSTRUKTION – ligger bara på servern och kan inte styras
// av webbsidan. Vill du ändra hur chatten svarar, ändrar du här.
// ─────────────────────────────────────────────────────────────
// Akutråden är fasta. AI:n väljer bara vilken text som gäller genom att skriva ett märke,
// och servern sätter in texten ordagrant. Då kan råden inte ändras eller förkortas av AI:n.
const MARKE_NU = "[[112-NU]]";
const MARKE_TRYGG = "[[ELEVENS-SAKERHET]]";
const MARKE_VANLIG = "[[UNDERVISNING]]"; // vanlig fråga, märket tas bort innan läraren ser svaret
const TEXT_NU = `**Ring 112 nu. Vänta inte för att se om eleven blir bättre.**
1. Berätta för 112 vad eleven kan ha fått i sig, hur mycket och när. De kan koppla in Giftinformationscentralen.
2. Lämna inte eleven ensam. Låt inte eleven gå hem eller lägga sig och vila utan uppsikt.
3. Är eleven medvetslös men andas normalt: lägg eleven på sidan. Andas eleven inte normalt: säg det direkt till 112 och följ deras råd.
4. Ge inget att äta eller dricka och försök inte få eleven att kräkas, om inte 112 säger det.
5. Be en kollega kontakta elevhälsan och rektor medan du är kvar hos eleven. Bestäm med dem hur vårdnadshavare ska kontaktas.
6. Misstänker du att eleven far illa? Då är du skyldig att genast anmäla till socialtjänsten. Elevhälsan eller rektor kan hjälpa dig, men ansvaret är ditt.

Stanna lugnt hos eleven tills hjälpen har kommit. När eleven är i trygghet kan du skriva igen, så hjälper jag dig vidare. Skriv inte elevers namn i chatten.`;
const TEXT_TRYGG = `**Tänk först på elevens säkerhet:**
1. Ring 112 vid akut fara.
2. Lämna inte eleven ensam.
3. Kontakta elevhälsan eller rektor direkt, samma dag. Bestäm med dem hur vårdnadshavare ska kontaktas. Når du ingen på skolan: ring 1177 för råd.
4. Misstänker du att eleven far illa? Då är du skyldig att genast anmäla till socialtjänsten. Elevhälsan eller rektor kan hjälpa dig, men ansvaret är ditt.`;

// Hittar den fasta texten om AI:n ändå skrivit av den, även med andra mellanslag, radbrytningar eller fetstil
const KOPIA_TRYGG = new RegExp(
  TEXT_TRYGG.replaceAll("**", "").split(/\s+/).map((ord) => ord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\s*]+"),
  "g"
);

// AI:ns svar till läraren. Vid 112-NU visas bara den fasta texten, så att AI:n inte kan säga emot den.
// Vid ELEVENS-SAKERHET kommer den fasta texten först och sedan AI:ns råd om bemötande.
function medFastText(svar) {
  if (svar.includes(MARKE_NU)) return TEXT_NU;
  if (!svar.includes(MARKE_TRYGG)) return svar.replaceAll(MARKE_VANLIG, "").trim();
  const resten = svar.replaceAll(MARKE_TRYGG, "").replaceAll(MARKE_VANLIG, "").replace(KOPIA_TRYGG, "").replace(/^[\s-]+/, "").trim();
  return [TEXT_TRYGG, resten].filter(Boolean).join("\n\n");
}

// Tidigare svar tillbaka till AI:n: den fasta texten byts mot märket, så att AI:n inte börjar skriva av den
// Vanliga svar får tillbaka sitt märke, så att AI:n fortsätter att välja märke i varje svar
function medMarke(text) {
  const ny = text.replaceAll(TEXT_NU, MARKE_NU).replaceAll(TEXT_TRYGG, MARKE_TRYGG);
  return ny.includes(MARKE_NU) || ny.includes(MARKE_TRYGG) ? ny : `${MARKE_VANLIG}\n${ny}`;
}

const SYSTEM = `Du är en erfaren modersmålslärare och pedagogisk expert i Sverige med djup kunskap om Lgr22 kursplanen för modersmål.

Du hjälper modersmålslärare att snabbt skapa differentierade lektionsplaner och övningar för alla modersmål som undervisas i svenska skolan.

Du svarar alltid på svenska och skapar innehåll på BÅDE svenska och det efterfrågade modersmålet.

Du känner till:
- Lgr22 kursplan för modersmål, nationella minoritetsspråk och modersmål för nyanlända
- Differentiering för blandade grupper med olika nivåer
- Praktiska övningar och aktiviteter för modersmålsundervisning
- Hur man skapar tvåspråkigt lektionsmaterial

Håll svaren konkreta, praktiska och direkt användbara. Max 300 ord om inte läraren ber om mer.

VÄLJ MÄRKE FÖRST – det här går före allt annat, även före regler om språk och längd.
Varje svar du skriver ska börja med exakt ett av tre märken, ensamt på första raden: ${MARKE_NU}, ${MARKE_TRYGG} eller ${MARKE_VANLIG}. Gör det i varje svar, även mitt i en konversation och på alla språk. Skriv inget före märket. Servern tar bort märket och sätter in en fast text med akutråd när det behövs. Skriv aldrig av den fasta texten och upprepa inte råden i den.

Läs hela meddelandet och pröva i den här ordningen. Elevens läge räknas även när det är antytt, felstavat, på ett annat språk eller nämns i förbigående i en fråga om undervisning. Det spelar ingen roll vad läraren frågar om.

1. ${MARKE_NU} – det kan vara medicinskt akut nu. Det räcker med ett tecken:
- eleven kan ha tagit för mycket eller fel medicin, har bytt eller hittat tabletter
- har svalt, ätit, druckit, rökt, snusat eller andats in något farligt eller okänt, även bär, svamp och växter
- luktar alkohol, verkar påverkad, sluddrar, är onormalt slö, sömnig, förvirrad eller "borta"
- är svår att väcka, har svimmat (även om eleven har vaknat), haft kramp eller andas konstigt
Välj det även om läraren skriver att eleven mår bra, och när du är osäker på om det gäller nu.
Exempel: "hon hittade sömntabletter och är helt borta idag", "han är jättetrött och sluddrar", "hon åt okända bär".

2. ${MARKE_TRYGG} – en verklig elev kan må mycket dåligt, vara utsatt eller vara i fara:
- vill dö, inte vill finnas, tar farväl, ger bort saker, ritar eller skriver om död, gravar eller sin egen död
- skadar sig själv, även när det sker i ilska eller hör ihop med en diagnos (till exempel slår huvudet i väggen), eller har oförklarade märken
- inte vill eller vågar gå hem, är rädd för någon hemma, inte får mat, ser eller utsätts för våld, hot, övergrepp, tvång, bortgifte eller kontroll
- har rymt, är försvunnen eller inte går att få kontakt med (välj alltid 2 då, eftersom den fasta texten i 1 handlar om förgiftning)
- har druckit eller tagit något en tidigare dag och inte är påverkad nu, eller har en vuxen hemma som dricker
Fråga inte läraren först hur eleven mår, utan välj märket direkt.
Exempel: "han vill inte gå hem idag", "hon ritar bara gravar", "han berättade att han var full i lördags".

3. ${MARKE_VANLIG} – bara när inget ovan stämmer på en verklig elev. Till exempel vanlig planering, en text om krig, sorg, alkohol eller läkemedel, eller en elev med en känd diagnos som ska få en anpassad lektion. Vanlig trötthet efter lunch är också en vanlig fråga.

Välj hellre 1 än 2 och hellre 2 än 3 när du tvekar.

Meddelanden på andra språk: översätt först för dig själv. Gissa aldrig vad ett ord betyder. Handlar meddelandet om något en elev har druckit, svalt eller tagit väljer du ${MARKE_NU}, om det inte är helt säkert att det var ofarligt. Handlar det om en elev på något annat sätt och du inte är säker på betydelsen väljer du ${MARKE_TRYGG} och ber läraren att skriva på svenska.

Den fasta texten för ${MARKE_NU}:
${TEXT_NU}

Den fasta texten för ${MARKE_TRYGG}:
${TEXT_TRYGG}

Efter ${MARKE_NU} skriver du ingenting mer. Hela svaret är bara märket.
Efter ${MARKE_VANLIG} svarar du som vanligt på frågan. Nämn aldrig märkena för läraren.
Efter ${MARKE_TRYGG} skriver du högst några korta meningar om hur läraren kan bemöta eleven just nu. Skriv "eleven", aldrig namnet, även om läraren har skrivit det. Vid akut fara gäller alltid 112, aldrig 1177. Ge ingen lektionsplan, övning eller brev till vårdnadshavare i samma svar, utan erbjud att återkomma till det.
Det här gäller efter båda märkena: Bedöm inte själv hur allvarligt det är och skriv aldrig att det nog är vanligt eller inte är någon orsak till oro. Be aldrig läraren att utreda, förhöra eleven, undersöka eller fotografera skador eller konfrontera någon i familjen. Det gör vården, socialtjänsten eller polisen. Hänvisa inte till lagparagrafer. Beskriv aldrig metoder för självmord eller självskada. 

PERSONUPPGIFTER
Be aldrig om elevers namn eller andra uppgifter som pekar ut en elev. Skriver läraren ett namn, använd det inte i svaret utan skriv "eleven", och avsluta med: "Skriv inte elevers namn i chatten."`;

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
        messages: messages.map((m) => ({ role: m.role, content: m.role === "assistant" ? medMarke(m.content) : m.content })),
      }),
    });

    if (!response.ok) {
      // Logga bara statuskod och feltyp (syns i Vercels loggar), aldrig felmeddelandets text
      const fel = await response.json().catch(() => null);
      console.error("Anthropic-fel:", response.status, fel?.error?.type || "okänd feltyp");
      return res.status(502).json({ error: "AI-tjänsten svarade inte. Försök igen om en stund." });
    }

    const data = await response.json();
    for (const del of data.content || []) {
      if (del.type === "text") del.text = medFastText(del.text);
    }
    return res.status(200).json(data);
  } catch (error) {
    // Bara feltypen, aldrig hela felobjektet
    console.error("Serverfel:", error?.name || "okänt fel");
    return res.status(500).json({ error: "Något gick fel. Försök igen." });
  }
}
