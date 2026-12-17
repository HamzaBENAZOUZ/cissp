/* Export PDF d'un domaine de la Révision CISSP : page de garde, sommaire avec numéros de page,
   sections numérotées (fiche Last Mile du domaine puis chaque chapitre : fiche + texte du livre),
   en-tête et pied de page (« Page x / y »). Mise en page faite par pdfmake (MIT), chargé seulement au premier export
   depuis js/vendor/ (embarqué dans l'APK, en cache pour le hors ligne).
   Entrée : un objet simple préparé par app.js (aucune dépendance à l'état de l'appli ici). */

const VENDOR = ["js/vendor/pdfmake.min.js", "js/vendor/vfs_fonts.js"];
let loading = null;
function loadScript(src) {
  return new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = () => ko(new Error("load " + src));
    document.head.appendChild(s);
  });
}
function loadPdfMake() {
  if (window.pdfMake && window.pdfMake.vfs) return Promise.resolve(window.pdfMake);
  if (!loading) loading = VENDOR.reduce((p, src) => p.then(() => loadScript(src)), Promise.resolve())
    .then(() => window.pdfMake)
    .catch(e => { loading = null; throw e; });
  return loading;
}

// Couleurs : sobres et lisibles à l'impression (pas le thème sombre du site).
const C = { ink: "#1c2430", muted: "#5b6676", accent: "#0b6e6e", accent2: "#0f3b57", rule: "#c9d3dc", soft: "#eef4f6" };
// Roboto (police de pdfmake) n'a pas d'émojis : on les retire des titres et du texte.
const clean = s => String(s == null ? "" : s).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/\s{2,}/g, " ").trim();

/** Lignes d'un volet → blocs pdfmake : « ## » = sous-titre, « - » = puce (groupées en liste), sinon paragraphe.
 *  bullets = true : chaque ligne est une puce (volets « Préparer l'examen », « À mémoriser »). */
function linesToBlocks(lines, bullets, num) {
  const out = []; let list = [], k = 0;
  const flush = () => { if (list.length) { out.push({ ul: list, style: "list" }); list = []; } };
  for (const raw of lines || []) {
    const l = String(raw);
    if (bullets || l.startsWith("- ")) { const x = clean(l.startsWith("- ") ? l.slice(2) : l); if (x) list.push({ text: x, margin: [0, 0, 0, 3] }); continue; }
    flush();
    // sous-titres numérotés à la suite de la section (« 2.1.3 ») ; une numérotation d'origine (« 1.4 Juridique… ») est remplacée
    if (l.startsWith("## ")) out.push({ text: `${num}.${++k}  ${clean(l.slice(3)).replace(/^\d+(\.\d+)*\.?\s+/, "")}`, style: "h3", headlineLevel: 1 });
    else if (clean(l)) out.push({ text: clean(l), style: "p" });
  }
  flush();
  return out;
}

/**
 * data = {
 *   lang: "fr" | "en", cert: "CISSP", domain: 1, domainName: "…", version: "12.6", file: "nom.pdf",
 *   sections: [{ tag: "Last Mile" | "CH1", title: "…", parts: [{ title: "Résumé", lines: [...], bullets: bool }] }]
 * }
 */
export async function exportDomainPdf(data, { save } = {}) {
  const pdfMake = await loadPdfMake();
  const fr = data.lang === "fr";
  const L = (a, b) => (fr ? a : b);
  const today = new Date().toLocaleDateString(fr ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
  const head = `${data.cert} · ${L("Domaine", "Domain")} ${data.domain} · ${clean(data.domainName)}`;
  const nbCh = data.sections.filter(s => !s.lms).length;

  const content = [];
  // ---- page de garde
  content.push(
    { canvas: [{ type: "rect", x: 0, y: 0, w: 483, h: 6, color: C.accent }], margin: [0, 90, 0, 26] },
    { text: data.cert, style: "coverKicker" },
    { text: `${L("Domaine", "Domain")} ${data.domain}`, style: "coverDomain" },
    { text: clean(data.domainName), style: "coverTitle" },
    { canvas: [{ type: "line", x1: 0, y1: 0, x2: 160, y2: 0, lineWidth: 1.5, lineColor: C.accent }], margin: [0, 18, 0, 18] },
    { text: L("Révision complète du domaine", "Complete domain review"), style: "coverSub" },
    { ul: data.sections.map(s => s.lms ? clean(s.title) : `${clean(s.tag)} · ${clean(s.title)}`), style: "coverList", margin: [0, 10, 0, 0] },
    { text: [
        L(`${nbCh} chapitre${nbCh > 1 ? "s" : ""} du Study Guide, fiche Last Mile, résumés et texte du livre (Summary, Study Essentials).`,
          `${nbCh} Study Guide chapter${nbCh > 1 ? "s" : ""}, Last Mile sheet, summaries and book text (Summary, Study Essentials).`),
      ], style: "coverNote", margin: [0, 16, 0, 0] },
    { text: `${L("Généré le", "Generated on")} ${today}${data.version ? ` · CISSP Training ${data.version}` : ""}`, style: "coverDate", absolutePosition: { x: 56, y: 760 } },
  );
  // ---- sommaire (les numéros de page sont calculés par pdfmake)
  content.push({
    toc: { title: { text: L("Sommaire", "Contents"), style: "tocTitle" }, numberStyle: { color: C.muted, fontSize: 10 } },
    pageBreak: "before",
  });
  // ---- sections numérotées
  data.sections.forEach((s, i) => {
    const n = i + 1;
    content.push({
      stack: [
        { text: clean(s.tag).toUpperCase(), style: "secKicker" },
        { text: `${n}.  ${clean(s.title)}`, style: "h1", tocItem: true, tocStyle: { bold: true, color: C.ink, fontSize: 11 }, tocMargin: [0, 9, 0, 2] },
        { canvas: [{ type: "line", x1: 0, y1: 0, x2: 483, y2: 0, lineWidth: 1, lineColor: C.accent }], margin: [0, 2, 0, 12] },
      ],
      pageBreak: "before",
    });
    s.parts.filter(p => p.lines && p.lines.length).forEach((p, j) => {
      content.push({
        text: `${n}.${j + 1}  ${clean(p.title)}`, style: p.book ? "h2book" : "h2", headlineLevel: 1,
        tocItem: true, tocStyle: { color: C.muted, fontSize: 9.5 }, tocMargin: [18, 1, 0, 1],
      });
      content.push(...linesToBlocks(p.lines, p.bullets, `${n}.${j + 1}`));
    });
  });

  const doc = {
    pageSize: "A4",
    pageMargins: [56, 64, 56, 58],
    info: { title: head, subject: L("Révision CISSP", "CISSP review"), creator: "CISSP Training" },
    header: (page) => page === 1 ? null : {
      margin: [56, 26, 56, 0],
      columns: [
        { text: head, fontSize: 8, color: C.muted },
        { text: L("Révision CISSP", "CISSP review"), fontSize: 8, color: C.muted, alignment: "right" },
      ],
    },
    footer: (page, pages) => page === 1 ? null : {
      margin: [56, 18, 56, 0],
      columns: [
        { text: today, fontSize: 8, color: C.muted },
        { text: `${L("Page", "Page")} ${page} / ${pages}`, fontSize: 8, color: C.muted, alignment: "right" },
      ],
    },
    // pas de sous-titre seul en bas de page : il passe à la page suivante avec son texte
    pageBreakBefore: (node, following) => node.headlineLevel === 1 && following.length === 0,
    content,
    defaultStyle: { font: "Roboto", fontSize: 10, lineHeight: 1.25, color: C.ink },
    styles: {
      coverKicker: { fontSize: 13, bold: true, color: C.accent, characterSpacing: 3 },
      coverDomain: { fontSize: 40, bold: true, color: C.accent2, margin: [0, 6, 0, 0] },
      coverTitle: { fontSize: 22, color: C.ink, margin: [0, 4, 0, 0], lineHeight: 1.1 },
      coverSub: { fontSize: 12, bold: true, color: C.ink },
      coverList: { fontSize: 10.5, color: C.ink, lineHeight: 1.35 },
      coverNote: { fontSize: 9.5, color: C.muted, italics: true },
      coverDate: { fontSize: 9, color: C.muted },
      tocTitle: { fontSize: 20, bold: true, color: C.accent2, margin: [0, 0, 0, 14] },
      secKicker: { fontSize: 9, bold: true, color: C.accent, characterSpacing: 2 },
      h1: { fontSize: 19, bold: true, color: C.accent2, margin: [0, 2, 0, 4], lineHeight: 1.1 },
      h2: { fontSize: 13.5, bold: true, color: C.accent, margin: [0, 14, 0, 6] },
      h2book: { fontSize: 13.5, bold: true, color: C.accent2, margin: [0, 14, 0, 6] },
      h3: { fontSize: 11, bold: true, color: C.ink, margin: [0, 9, 0, 3] },
      p: { margin: [0, 0, 0, 6], alignment: "justify" },
      list: { margin: [6, 0, 0, 8] },
    },
  };

  const pdf = pdfMake.createPdf(doc);
  if (save) {   // appli Android : le PDF est remis au téléphone (Téléchargements)
    const b64 = await new Promise(ok => pdf.getBase64(ok));
    return save(b64, data.file);
  }
  await new Promise(ok => pdf.download(data.file, ok));
  return null;
}
