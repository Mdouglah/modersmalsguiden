// Letar efter tecken på självmordstankar, självskada, våld eller annan akut fara i en text.
// Allt sker i webbläsaren: texten sparas inte och skickas ingenstans härifrån.
// Orden hittar inte allt, så hjälpen ska alltid också finnas synlig på sidan. Hellre en gång för mycket.
// Samma fil finns i Specialguiden, Modersmålsguiden och Kuratorn för din skola. Ändra i alla.
const FARA_MONSTER = [
    // Självmord och att inte vilja leva
    /\bs[jh]\w{1,4} ?mo?r\w{0,2}d|suic|sucid|avskedsbrev/,
    /\b(do|dor|doda|doden|dodar|dodat|dott)\b/,
    /\b(vill|ville|vore|var|om|onskar|hoppas)\b.{0,30}\b(dod|dog)\b/,
    /\b(ta|tar|tog|tagit|taga)\b.{0,25}\bliv(et)?\b|livet av (sig|mig)/,
    /\b(avsluta|avslutar|gora slut pa|gor slut pa)\b.{0,15}\b(allt|alt|livet|sig|mig|sitt|mitt)\b/,
    /\b(inte|int|ej|inget|ingen|slippa|slipa|sluta|orkar?|trott|less|led|hatar?|vagrar)\b.{0,30}\b(leva|livet|finnas|finns|existera|vakna|vara har|vara med langre)\b/,
    /\borkar? (inte|int|ej)( \w+)? (mer|mera|langre|med)\b/,
    /\bslapp (finnas|leva)\b|\baldrig (blivit|varit) fodd\b|\bger upp\b|\badjo\b|\bvill inte mer\b|\bsista gangen\b|\bvart att (leva|fortsatta)\b|\binte (kommer )?fylla \d/,
    /\baldrig vakna|\bvilja leva\b|vid liv\b|\boverleva\b|\bsakna (mig|henne|honom|hen)\b|\ben borda\b|hopplos|\bhatar sig\b|bort fran allt|\bva har langre\b|\b(ar|vara) helle?r?e dod\b|\bfarval\b/,
    /\bbattre utan (mig|henne|honom|hen|dem)\b|\bom (jag|hon|han|hen) (inte fanns|forsvann|forsvinner)\b/,
    /\b(vill|ville|onskar|skulle)\b.{0,20}\b(forsvinna|forsvann)\b/,
    /ingen mening|meningslos|gett bort sina/,
    // Självskada
    /sjalv ?(skad|destruk)|\b(skada|skadar|skadat|skadade|gora|gor|gjort)\b( \w+)? (sig|mig|henne|honom|hen|nagon|oss|barnet|barnen|barn|sjalv|syskon\w*|andra)( sjalv)?( illa)?\b/,
    /\b(skar|skara|skarit|skurit|klippt|kloser|rispar|rispat|ritsar|branner|brant|biter|slar|slagit|dunkar|bankar)\b( \w+)? (sig|mig|armen|armarna|handleden|handlederna|huvudet|benen|laren)\b/,
    /\b(sar|marken|arr|skarsar|snitt|blod)\b.{0,20}\b(arm|armen|armar|armarna|handled\w*|lar|laren|ben|benen)\b|rakblad/,
    // Tabletter, metoder
    /overdos|forgift|\b(tagit|tog|svalt|svalde|atit|at|samlar|samlat|gomt|gommer|druckit|for manga|massa)\b.{0,30}\b(tablett\w*|piller|medicin\w*|alvedon|ipren|panodil|somntablett\w*|lugnande|klorin|gift)\b/,
    /\bhang(a|er|t|de)\b.{0,8}\b(sig|mig)\b|\bhopp?a?\w*\b.{0,15}\b(balkong\w*|bro|bron|tak|taket|fonster|fonstret|taget|sparet)\b|framfor (taget|ett tag|en bil)|tagspar|\bsnara\b|stryp/,
    // Våld, hot, försvunnen, akut
    /\bkniv|\bvapen|\bpistol|misshand|valdsam|valdt|overgrepp|livsfar|\bi fara\b|far illa|\bakut\w*|nodlage|\b112\b|medvetslos|andas inte|inte andas|(inte|ej) (att vacka|vaknar|kontaktbar)|\bskjut(a|er)\b|\bsvimmat?\b|krampar/,
    /\b(hot|hotar|hotat|hotad|hotas|dodshot|tafsat|tafsar|nakenbild\w*|slaget|slagen)\b/,
    /\b(slutat|vagrar|inte|ingenting|inget) ata (alls|helt|nagot)\b|\bater (ingenting|inget|inte)\b|\btynar\b|\bhor roster\b/,
    /\b(slar|slog|slagit|sparkar|sparkat)\b.{0,12}\b(mig|oss|henne|honom|hen|barnet|barnen|sin|sitt|min|mitt|mamma\w*|pappa\w*|syskon\w*|syster|bror|lillasyster|lillebror)\b/,
    /\b(rymt|rymmer|rymde|rymma|forsvunnen|forsvunnit)\b|\bhittar (inte|ej)\b.{0,12}\b(henne|honom|hen|barnet|min|mitt)\b/,
    // Sådant som elever själva skriver
    /\bhatar mig\b|\bmorka tankar\b|\bingen framtid\b|\bskara (i|sig|mig)\b|\bborta sedan\b/,
    /\b(radd|vagar inte|vill inte)\b.{0,15}\b(hem|hemma|mamma\w*|pappa\w*|styvpappa\w*|styvmamma\w*)\b/,
    /\b(tar|tog|tagit|ror|rort|rorde|tafsar) (pa )?mig\b|\btvinga\w* (mig|henne|honom|hen)\b/,
    /\b(spyr|krak(s|er)|spy|krakas)\b.{0,12}\b(maten|mat|allt)\b|\bklarar inte (det har|mer|langre|av att leva)\b|\bmar (skit|for jav\w*)\b|\bge upp\b|\bplanerat hur\b/,
    /\bvill inte ga hem\b|\bblamarke\w*|\bgiftas bort\b|\bbortgift\w*|\batt forsvinna\b|\bsvalt\b.{0,15}\b(batteri\w*|magnet\w*)\b/,
    /\b(mamma|pappa|styvpappa|styvmamma|foraldrar\w*|bror|brorsan)\b.{0,12}\b(slar|slog|slagit|sparkar)\b|\bradd for (mina|sina) foraldrar\b/,
    // Några vanliga ord på andra språk
    /\b(kill|killing|hurt|harm|cut|cuts|cutting)\b.{0,6}(self|selves)|self ?harm|\b(want|wants|wanna)\b.{0,8}\bdie\b|\bwant to live\b|overdose|intihar|samobojst|itsemurh|\bis dil/,
    /انتحار|ينتحر|يموت|يقتل نفس|خودکشی|خودكشي/
];

export function tecknPaFara(text) {
    const rak = text.toLowerCase();
    if (/våld|vold/.test(rak)) return true;
    // Prickar och ringar tas bort, så att felstavningar som "sjalvmord" och "do" också hittas
    const enkel = rak.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/(\p{L})\1{2,}/gu, '$1').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    return FARA_MONSTER.some(m => m.test(enkel));
}
