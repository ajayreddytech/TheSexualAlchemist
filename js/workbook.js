// Phone view of the course workbook: draws each PDF page to a canvas, so the pages fit the screen width.
// Laptops keep the embedded PDF viewer; this file only fills the #wbPages box on phones.
import * as pdfjsLib from "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";

const WORKBOOK_URL = "workbook.pdf";
const isPhone = () => window.matchMedia("(max-width: 600px)").matches;
let pdfPromise = null;   // the PDF is downloaded once and reused on every redraw

const getPdf = () => (pdfPromise ??= pdfjsLib.getDocument(WORKBOOK_URL).promise);

// Previous / Next buttons and a page counter, so the pages can be turned without swiping.
function addNav(box, count) {
  const old = box.parentElement.querySelector(".wb-nav");
  if (old) old.remove();
  const nav = document.createElement("div");
  nav.className = "wb-nav";
  nav.innerHTML = `
    <button type="button" class="btn ghost wb-btn" data-wb="prev" aria-label="Previous page">‹ Prev</button>
    <span class="wb-count" aria-live="polite"></span>
    <button type="button" class="btn ghost wb-btn" data-wb="next" aria-label="Next page">Next ›</button>`;
  box.after(nav);
  const count_el = nav.querySelector(".wb-count");
  const current = () => Math.round(box.scrollLeft / Math.max(box.clientWidth, 1));
  const show = () => { count_el.textContent = `Page ${current() + 1} of ${count}`; };
  const go = (i) => box.scrollTo({ left: Math.min(Math.max(i, 0), count - 1) * box.clientWidth, behavior: "smooth" });
  nav.addEventListener("click", (e) => {
    const dir = e.target.closest("[data-wb]")?.dataset.wb;
    if (dir === "prev") go(current() - 1);
    if (dir === "next") go(current() + 1);
  });
  box.addEventListener("scroll", show, { passive: true });
  show();
}

async function drawPages(box) {
  const pdf = await getPdf();
  const width = Math.max(box.clientWidth, 200);
  const dpr = window.devicePixelRatio || 1;
  box.innerHTML = "";
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: (width * dpr) / base.width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.className = "wb-page";
    canvas.setAttribute("aria-label", `Workbook page ${n} of ${pdf.numPages}`);
    box.appendChild(canvas);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  }
  addNav(box, pdf.numPages);
}

// Called after the course screen is drawn. Does nothing on laptops or when the box is absent.
export function mountWorkbook(root) {
  const box = root.querySelector("#wbPages");
  if (!box || !isPhone()) return;
  drawPages(box).catch(() => {
    box.innerHTML = `<p class="sub">The workbook could not be shown here. Use Open workbook below.</p>`;
  });
}
