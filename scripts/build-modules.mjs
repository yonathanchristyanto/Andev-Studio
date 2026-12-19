#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

/**
 * Lexer-aware top-level function stripper.
 * Accurately handles line/block comments, single/double strings,
 * nested `${...}` template strings, and regex literals so brace
 * depth stays exact throughout 13k+ lines of source.
 */
function stripTopLevelFunctions(src, namesToStrip) {
  const targetSet = new Set(namesToStrip);
  const foundSet = new Set();
  const ranges = []; // { start, end, name }

  const n = src.length;
  let i = 0;
  let depth = 0;

  // Stack frames: { type: 'code', parenDepth: number } | { type: 'tpl' }
  const modeStack = [{ type: 'code', braceDepth: 0 }];
  // Track previous non-whitespace token to distinguish `/` regex vs division
  let prevTokenKind = 'start'; // 'start' | 'op' | 'kw_regex' | 'ident' | 'num' | 'close'

  const REGEX_PRE_KEYWORDS = new Set([
    'return', 'throw', 'case', 'in', 'of', 'instanceof',
    'typeof', 'void', 'delete', 'await', 'yield', 'else', 'do', 'new'
  ]);

  function isIdentStart(ch) {
    return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_' || ch === '$';
  }
  function isIdentPart(ch) {
    return isIdentStart(ch) || (ch >= '0' && ch <= '9');
  }
  function canStartRegex() {
    return prevTokenKind === 'start' || prevTokenKind === 'op' || prevTokenKind === 'kw_regex';
  }

  function skipString(quote) {
    i++; // skip opening quote
    while (i < n) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === quote) { i++; break; }
      i++;
    }
    prevTokenKind = 'close';
  }

  function skipRegex() {
    i++; // skip opening /
    let inClass = false;
    while (i < n) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '[') { inClass = true; i++; continue; }
      if (c === ']' && inClass) { inClass = false; i++; continue; }
      if (c === '/' && !inClass) { i++; break; }
      if (c === '\n' || c === '\r') break;
      i++;
    }
    while (i < n && /[a-zA-Z]/.test(src[i])) i++;
    prevTokenKind = 'close';
  }

  // When inside template literal text, consume until `${` or unescaped backtick
  function advanceTemplateText() {
    while (i < n) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') {
        i++;
        modeStack.pop();
        prevTokenKind = 'close';
        return;
      }
      if (c === '$' && src[i + 1] === '{') {
        i += 2;
        depth++;
        modeStack.push({ type: 'code', exprEntryDepth: depth });
        prevTokenKind = 'start';
        return;
      }
      i++;
    }
  }

  // Quick helper: if we are at `depth === 0` and see `function` or `async function`,
  // inspect if it's a top-level declaration of a target function.
  function tryMatchTopLevelDecl(startPos) {
    let p = startPos;
    const slice = src.slice(p, Math.min(n, p + 120));
    const m = slice.match(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/);
    if (!m) return null;
    const fnName = m[1];
    // Make sure preceded cleanly by line start / whitespace / semicolon / closing brace
    if (startPos > 0) {
      let b = startPos - 1;
      while (b >= 0 && (src[b] === ' ' || src[b] === '\t')) b--;
      if (b >= 0 && src[b] !== '\n' && src[b] !== '\r' && src[b] !== ';' && src[b] !== '}') {
        return null;
      }
    }
    return { fnName, headerEnd: startPos + m[0].length - 1 };
  }

  let activeStrip = null; // { start, name, openDepth }

  while (i < n) {
    const curMode = modeStack[modeStack.length - 1];
    if (curMode.type === 'tpl') {
      advanceTemplateText();
      continue;
    }

    const c = src[i];
    const c2 = src[i + 1];

    // Whitespace
    if (c === ' ' || c === '\t' || c === '\r' || c === '\n') {
      i++;
      continue;
    }

    // Line comment
    if (c === '/' && c2 === '/') {
      i += 2;
      while (i < n && src[i] !== '\n') i++;
      continue;
    }

    // Block comment
    if (c === '/' && c2 === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
      continue;
    }

    // String literals
    if (c === '\'' || c === '"') {
      skipString(c);
      continue;
    }

    // Template literal start
    if (c === '`') {
      i++;
      modeStack.push({ type: 'tpl' });
      continue;
    }

    // Regex literal vs division
    if (c === '/' && canStartRegex()) {
      skipRegex();
      continue;
    }

    // Top-level declaration check before consuming identifier
    if (depth === 0 && !activeStrip && (c === 'a' || c === 'f')) {
      const decl = tryMatchTopLevelDecl(i);
      if (decl && targetSet.has(decl.fnName)) {
        activeStrip = {
          start: i,
          name: decl.fnName,
          openParenPos: decl.headerEnd,
          paramParenDepth: 0,
          headerClosed: false,
          bodyEntered: false
        };
      }
    }

    // Track parameter list parens for activeStrip so default params `(partial = {})` don't count as function body
    if (activeStrip && !activeStrip.headerClosed) {
      if (c === '(' && i >= activeStrip.openParenPos) {
        activeStrip.paramParenDepth++;
        i++;
        prevTokenKind = 'op';
        continue;
      }
      if (c === ')') {
        activeStrip.paramParenDepth--;
        if (activeStrip.paramParenDepth === 0) activeStrip.headerClosed = true;
        i++;
        prevTokenKind = 'close';
        continue;
      }
    }

    // Identifiers & keywords
    if (isIdentStart(c)) {
      const j = i;
      i++;
      while (i < n && isIdentPart(src[i])) i++;
      const word = src.slice(j, i);
      if (word === '++' || word === '--') prevTokenKind = 'close';
      else if (REGEX_PRE_KEYWORDS.has(word)) prevTokenKind = 'kw_regex';
      else prevTokenKind = 'ident';
      continue;
    }

    // Numbers
    if ((c >= '0' && c <= '9') || (c === '.' && src[i + 1] >= '0' && src[i + 1] <= '9')) {
      i++;
      while (i < n && /[0-9a-fA-FxXoObBn._eE]/.test(src[i])) i++;
      prevTokenKind = 'num';
      continue;
    }

    // Braces
    if (c === '{') {
      depth++;
      if (activeStrip && activeStrip.headerClosed && !activeStrip.bodyEntered && depth === 1) {
        activeStrip.bodyEntered = true;
      }
      i++;
      prevTokenKind = 'op';
      continue;
    }

    if (c === '}') {
      // Check if closing a `${...}` interpolation frame
      if (curMode.exprEntryDepth && depth === curMode.exprEntryDepth) {
        depth--;
        i++;
        modeStack.pop(); // return to 'tpl'
        continue;
      }
      depth = Math.max(0, depth - 1);
      i++;
      prevTokenKind = 'op';
      if (activeStrip && activeStrip.bodyEntered && depth === 0) {
        let end = i;
        if (src[end] === ';') end++;
        while (end < n && (src[end] === ' ' || src[end] === '\t')) end++;
        if (src[end] === '\r') end++;
        if (src[end] === '\n') end++;
        ranges.push({ start: activeStrip.start, end, name: activeStrip.name });
        foundSet.add(activeStrip.name);
        activeStrip = null;
      }
      continue;
    }

    // Increment / decrement operators affect regex detection
    if ((c === '+' && c2 === '+') || (c === '-' && c2 === '-')) {
      i += 2;
      prevTokenKind = 'close';
      continue;
    }

    if (c === ')' || c === ']') {
      i++;
      prevTokenKind = 'close';
      continue;
    }

    // Other punctuation / operators
    i++;
    prevTokenKind = 'op';
  }

  const missing = namesToStrip.filter(fn => !foundSet.has(fn));
  if (missing.length) {
    throw new Error(`stripTopLevelFunctions: fungsi tidak ditemukan di assay.html: ${missing.join(', ')}`);
  }

  // Reconstruct source omitting ranges
  ranges.sort((a, b) => a.start - b.start);
  let out = '';
  let cursor = 0;
  for (const r of ranges) {
    if (r.start < cursor) {
      throw new Error(`Overlapping strip range detected around ${r.name}`);
    }
    out += src.slice(cursor, r.start);
    out += `/* [Overridden by module: ${r.name}] */\n`;
    cursor = r.end;
  }
  out += src.slice(cursor);
  return { code: out, stripped: [...foundSet] };
}

const SHARED_OVERRIDES = [
  'classifyAssayRow',
  'createDefaultAnalyteProfile',
  'createBlankParams',
  'buildAssayModel',
  'computeSingleAnalyteResult',
  'computeVierordtResults',
  'computeAssayResults',
  'renderScenarioBarStep1',
  'renderCheck',
  'openEmptyStructureModal',
  'parseMethodDbValues',
  'buildMethodDbRowFromState',
  'ensureMethodDbTab',
  'createMethodDbSheet',
  'loadMethodDb',
  'searchMethodDb',
  'applyMethodDbItem',
  'saveCurrentMethodToDb',
  'buildMethodDbCard',
  'resetAllParams',
  'renderParams',
  'openPasteWeightsModal',
  'buildAssaySvgChart',
  'drawAssayCanvasChart',
  'renderResults',
  'buildDelimitedExport',
  'printReportWindow',
  'exportPDF',
  'renderSend',
  'populateMasterKadarTab',
  'executeSheetsExport',
  'saveSessionJson',
  'loadSessionJson'
];

const MODULES = {
  dissolution: {
    outFile: 'dissolution.html',
    cssFile: 'src/dissolution-overlay.css',
    jsFile: 'src/dissolution-module.js',
    title: 'Disolusi Studio — Profil Disolusi & Uji Q | Analytical Development - Pharos Indonesia',
    description: 'Aplikasi perhitungan Profil Disolusi (IR / DR Enteric / ER USP <711> & FI VI) untuk Analytical Development.',
    themeColor: '#0f766e',
    appName: 'Disolusi Studio',
    appSub: 'Profil Disolusi USP <711> · Analytical Development · Pharos Indonesia',
    appVersion: 'AndevStudio Dissolution v1.5.0',
    portalNotice: 'Pada mode pratinjau file tunggal ini, Anda sedang berada langsung di modul Disolusi Studio.',
    p1Title: 'Unggah Data Disolusi',
    p1Desc: 'Unggah dokumen hasil HPLC / UHPLC / UV-Vis (PDF, CSV, TSV, TXT) untuk Larutan Standar dan Vessel Disolusi (V1–V6 / Stage S1–S3, Acid & Buffer).',
    dropHint: 'Dapat berupa 1 file sekuens gabungan atau beberapa file per titik waktu (T15, T30, Acid, Buffer) serta Bracketing',
    p3Desc: 'Isi parameter media, standar, dan kriteria USP &lt;711&gt; untuk menghitung <code>%Disolusi</code>.',
    p4Title: 'Review Hasil &amp; Evaluasi Profil Disolusi',
    p4Desc: 'Ringkasan kesesuaian sistem (SST), kurva profil % terlarut, matriks vessel per titik waktu, serta evaluasi stage S1–S3 / A1–B3 / L1–L3.',
    p5Title: 'Ekspor ke Google Sheets (Master Template — Tab Disolusi)',
    p5Desc: 'Buat spreadsheet baru khusus tab <b>Disolusi</b> atau perbarui tab <b>Disolusi</b> pada file Laporan Pemeriksaan Produk di Google Drive.',
    p5NewTitle: 'Buat Spreadsheet Baru (Khusus Tab Disolusi)',
    p5NewDesc: 'Membuat Google Spreadsheet baru di folder Drive tujuan yang berisi khusus tab <b>Disolusi</b> lengkap dengan data standar, vessel, rumus <code>% Disolusi</code>, dan Kriteria Penerimaan.',
    p5NewBtn: 'Buat Google Sheet Baru (Tab Disolusi)',
    p5ExTitle: 'Isi Tab Disolusi pada Spreadsheet yang Ada',
    p5ExDesc: 'Tempel tautan atau ID Google Spreadsheet laporan produk yang sudah ada untuk memperbarui tab <b>Disolusi</b> (dan otomatis menyinkronkan ringkasan pada tab <b>Cover</b> bila tersedia).',
    p5ExBtn: 'Perbarui Tab Disolusi pada File Ini',
    p1SopHtml: `<details class="card">
      <summary>Panduan Format Penamaan Sekuens Disolusi (SOP)</summary>
      <div class="sop-box" style="line-height:1.55">
        <p style="margin:0 0 8px">Parser otomatis mengenali output <b>Agilent OpenLab CDS</b>, <b>Waters Empower</b>, <b>Shimadzu LabSolutions</b>, dan <b>Agilent Cary 60 UV-Vis</b> (termasuk ekstraksi <code>Area</code>, <code>RT</code>, <code>Tailing Factor</code>, <code>Resolution</code>, <code>p/v</code>, dan <code>Theoretical Plates</code>, serta dukungan <b>Gemini AI</b>).</p>
        <div style="overflow-x:auto">
          <table class="sop-tbl">
            <thead>
              <tr><th>Kategori Baris</th><th>Contoh Nama di Instrumen</th><th>Pemetaan Otomatis</th></tr>
            </thead>
            <tbody>
              <tr><td><b>Blanko / Media Kosong</b></td><td><code>Blank</code>, <code>Blangko</code>, <code>Pelarut</code>, <code>Media Kosong</code></td><td>Otomatis diabaikan dari perhitungan</td></tr>
              <tr><td><b>UKS &amp; Standar (SST)</b></td><td><code>UKS 1</code>, <code>SST</code> · <code>Standar 1..5</code>, <code>Std Acid</code>, <code>Std Buffer</code></td><td>Kartu terpisah <code>*UKS (SST)</code> &amp; <code>*STANDAR</code> (Mean, SD, %RSD, TF, Plates)</td></tr>
              <tr><td><b>Bracketing Standard</b></td><td><code>BS Tengah</code>, <code>BS Mid</code>, <code>BS Akhir</code>, <code>BS End</code></td><td>Evaluasi <code>% Recovery</code> terhadap rata-rata standar</td></tr>
              <tr><td><b>Vessel &amp; Titik Waktu</b></td><td><code>V1 15 mnt</code>, <code>Vessel 1 T30</code>, <code>Acid V1</code>, <code>Buffer V1</code></td><td>Dikelompokkan per batch/zona dan titik waktu untuk evaluasi USP &lt;711&gt; (S1–S3 / A1–B3 / L1–L3)</td></tr>
              <tr><td><b>Zona Sampling</b></td><td><code>Awal 1..6</code>, <code>Tengah 1..6</code>, <code>Akhir 1..6</code>, <code>Atas</code>, <code>Bawah</code></td><td>Otomatis dipisah menjadi kelompok tersendiri sesuai urutan zona</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </details>`,
    aliasKey: 'andev_diss_aliases',
    sheetsKey: 'andev_diss_sheets',
    overrideFns: SHARED_OVERRIDES
  },
  cubu: {
    outFile: 'bu-cu.html',
    cssFile: 'src/cubu-overlay.css',
    jsFile: 'src/cubu-module.js',
    title: 'BU dan CU Studio — Blend & Content Uniformity | Analytical Development - Pharos Indonesia',
    description: 'Aplikasi perhitungan Blend Uniformity (Mixing Awal/Akhir + Heatmap Bin Blender) dan Content Uniformity / Weight Variation (USP <905> AV) untuk Analytical Development.',
    themeColor: '#1d4ed8',
    appName: 'BU dan CU Studio',
    appSub: 'Blend &amp; Content Uniformity USP &lt;905&gt; · Analytical Development · Pharos Indonesia',
    appVersion: 'AndevStudio BU-CU v1.5.0',
    portalNotice: 'Pada mode pratinjau file tunggal ini, Anda sedang berada langsung di modul BU dan CU Studio.',
    p1Title: 'Unggah Data Uniformity (BU dan CU)',
    p1Desc: 'Pilih mode Blend Uniformity (BU) atau Content Uniformity (CU / Weight Variation), lalu unggah sekuens hasil instrumen (atau buat kerangka kosong / isi bobot WV langsung).',
    dropHint: 'Dapat berupa 1 file sekuens gabungan atau beberapa file per tahap (Mixing Awal, Mixing Akhir, Core, Coat) — atau gunakan Mode Weight Variation (WV)',
    pastePlaceholder: 'Label sumber (mis. Sekuens BU / CU)',
    p2Desc: 'Periksa hasil pembacaan injeksi Standar (SST), Bracketing, serta pemetaan Posisi Mixer BU (10 posisi Bin Blender) atau Unit CU (10/30 unit).',
    p3Desc: 'Isi kolom bertanda merah (*) untuk menghitung <code>%Kadar</code> BU atau Nilai <code>AV</code> USP &lt;905&gt; (CU / WV).',
    p4Title: 'Review Hasil &amp; Evaluasi Uniformity (BU dan CU)',
    p4Desc: 'Ringkasan kesesuaian sistem (SST), Heatmap posisi mixer Bin Blender (BU) atau rincian Acceptance Value USP &lt;905&gt; (CU / WV), tabel detail, dan evaluasi kriteria penerimaan.',
    p5Title: 'Ekspor ke Google Sheets (Master Template — BU dan CU / AV)',
    p5Desc: 'Buat spreadsheet baru khusus tab <b>Mixing Awal/Akhir</b> (BU) atau <b>Content Uniformity + AV</b> (CU), atau perbarui file Laporan Pemeriksaan Produk di Google Drive.',
    p5NewTitle: 'Buat Spreadsheet Baru (Tab BU / CU &amp; AV)',
    p5NewDesc: 'Membuat Google Spreadsheet baru di folder Drive tujuan yang berisi tab target <b>Mixing Awal/Akhir</b> atau <b>Content Uniformity &amp; AV</b> beserta rumus aktif dan Kriteria Penerimaan.',
    p5NewBtn: 'Buat Google Sheet Baru (BU dan CU)',
    p5ExTitle: 'Isi Tab BU / CU &amp; AV pada Spreadsheet yang Ada',
    p5ExDesc: 'Tempel tautan atau ID Google Spreadsheet laporan produk yang sudah ada untuk memperbarui tab <b>Mixing Awal/Akhir</b> atau <b>Content Uniformity + AV</b> (dan otomatis menyinkronkan tab <b>Cover</b> bila tersedia).',
    p5ExBtn: 'Perbarui Tab BU / CU pada File Ini',
    p1SopHtml: `<details class="card">
      <summary>Panduan Format Penamaan Sekuens BU dan CU (SOP)</summary>
      <div class="sop-box" style="line-height:1.55">
        <p style="margin:0 0 8px">Parser otomatis mengenali output <b>Agilent OpenLab CDS</b>, <b>Waters Empower</b>, <b>Shimadzu LabSolutions</b>, dan <b>Agilent Cary 60 UV-Vis</b> (termasuk ekstraksi <code>Area</code>, <code>RT</code>, <code>Tailing Factor</code>, <code>Resolution</code>, <code>p/v</code>, dan <code>Theoretical Plates</code>, serta dukungan <b>Gemini AI</b>).</p>
        <div style="overflow-x:auto">
          <table class="sop-tbl">
            <thead>
              <tr><th>Kategori Baris</th><th>Contoh Nama di Instrumen</th><th>Pemetaan Otomatis</th></tr>
            </thead>
            <tbody>
              <tr><td><b>Blanko / Pelarut</b></td><td><code>Blank</code>, <code>Blangko</code>, <code>Pelarut</code>, <code>Diluent</code>, <code>Placebo</code></td><td>Otomatis diabaikan dari perhitungan</td></tr>
              <tr><td><b>UKS &amp; Standar (SST)</b></td><td><code>UKS 1</code>, <code>SST</code> · <code>Standar 1..5</code>, <code>Std BU 1..5</code>, <code>Std CU 1..5</code></td><td>Kartu terpisah <code>*UKS (SST)</code> &amp; <code>*STANDAR</code> (Mean, SD, %RSD, TF, Plates)</td></tr>
              <tr><td><b>Bracketing Standard</b></td><td><code>BS Mid 1..2</code>, <code>BS End 1..2</code>, <code>Check Std 1..2</code></td><td>Evaluasi <code>% Recovery</code> terhadap rata-rata standar</td></tr>
              <tr><td><b>Blend Uniformity (BU)</b></td><td><code>AK Awal</code>, <code>AT Awal</code>, <code>AKn Awal</code>, <code>TK Awal</code>, <code>TT1 Awal</code>, <code>TT2 Awal</code>, <code>TKn Awal</code>, <code>BK Awal</code>, <code>BT Awal</code>, <code>BKn Awal</code> (atau <code>Akhir</code>)</td><td>Peta 10 posisi Bin Blender untuk kelompok <code>Mixing Awal</code> dan <code>Mixing Akhir</code></td></tr>
              <tr><td><b>Content Uniformity (CU)</b></td><td><code>Core U1..U10</code>, <code>Coat U1..U30</code>, <code>Unit 1..10</code>, <code>CU 1..10</code></td><td>Dikelompokkan ke <code>*SAMPEL CORE</code> / <code>*SAMPEL COAT</code> untuk evaluasi AV USP &lt;905&gt; (L1/L2)</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </details>`,
    aliasKey: 'andev_bucu_aliases',
    sheetsKey: 'andev_bucu_sheets',
    overrideFns: [...SHARED_OVERRIDES, 'addManualSampleGroup', 'refreshBackendStatus', 'copySheetFromTemplate', 'ensureTabFromMasterTemplate']
  }
};

function validateBuiltHtml(html, modKey, mod) {
  const errors = [];

  // Extract main inline script (last <script>...</script> without src)
  const scriptMatches = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
  if (!scriptMatches.length) {
    errors.push('Tidak ditemukan blok <script> utama.');
  } else {
    const mainScript = scriptMatches[scriptMatches.length - 1][1];
    try {
      new vm.Script(mainScript, { filename: mod.outFile });
    } catch (err) {
      errors.push(`Syntax error JavaScript pada ${mod.outFile}: ${err.message}`);
    }

    // Check zero duplicate top-level functions
    const declRe = /^[ \t]*(?:async[ \t]+)?function[ \t]+([A-Za-z_$][\w$]*)[ \t]*\(/gm;
    const seen = new Map();
    const dups = [];
    let dm;
    while ((dm = declRe.exec(mainScript)) !== null) {
      const fn = dm[1];
      seen.set(fn, (seen.get(fn) || 0) + 1);
      if (seen.get(fn) === 2) dups.push(fn);
    }
    if (dups.length) {
      errors.push(`Deklarasi fungsi ganda ditemukan pada ${mod.outFile}: ${dups.join(', ')}`);
    }
  }

  const banned = [
    'applyCritPreset',
    'preset-pill',
    'Mr Zat Aktif',
    'Mr Baku Kerja',
    'Basis/Mr',
    'window.confirm(',
    'window.prompt('
  ];
  for (const b of banned) {
    if (html.includes(b)) {
      errors.push(`String terlarang ditemukan pada ${mod.outFile}: ${b}`);
    }
  }

  if (errors.length) {
    throw new Error(`Validasi gagal untuk ${mod.outFile}:\n - ${errors.join('\n - ')}`);
  }
}

function buildOne(modKey) {
  const mod = MODULES[modKey];
  if (!mod) throw new Error(`Modul tidak dikenal: ${modKey}`);

  const basePath = path.join(ROOT, 'assay.html');
  const cssPath = path.join(ROOT, mod.cssFile);
  const jsPath = path.join(ROOT, mod.jsFile);
  const outPath = path.join(ROOT, mod.outFile);

  if (!fs.existsSync(basePath)) throw new Error(`Base file tidak ditemukan: ${basePath}`);
  if (!fs.existsSync(cssPath)) throw new Error(`CSS overlay tidak ditemukan: ${cssPath}`);
  if (!fs.existsSync(jsPath)) throw new Error(`JS overlay tidak ditemukan: ${jsPath}`);

  let html = fs.readFileSync(basePath, 'utf8');
  const cssOverlay = fs.readFileSync(cssPath, 'utf8');
  const sharedPdfPath = path.join(ROOT, 'src/pdf-report-shared.js');
  const sharedPdfJs = fs.existsSync(sharedPdfPath) ? fs.readFileSync(sharedPdfPath, 'utf8') + '\n' : '';
  const jsOverlay = sharedPdfJs + fs.readFileSync(jsPath, 'utf8');

  // 1. Metadata & Brand HTML replacements
  html = html.replace(
    /<title>Assay Studio — Penetapan Kadar \| Analytical Development - Pharos Indonesia<\/title>/,
    `<title>${mod.title}</title>`
  );
  html = html.replace(
    /<meta name="description" content="[^"]*">/,
    `<meta name="description" content="${mod.description}">`
  );
  html = html.replace(
    /<meta name="theme-color" content="#1d4ed8">/,
    `<meta name="theme-color" content="${mod.themeColor}">`
  );
  html = html.replace(
    /Pada mode pratinjau file tunggal ini, Anda sedang berada langsung di modul Assay Studio\./g,
    mod.portalNotice
  );
  html = html.replace(
    /<h1>Assay Studio<\/h1>/,
    `<h1>${mod.appName}</h1>`
  );
  html = html.replace(
    /<span class="sub">Penetapan Kadar · Analytical Development · Pharos Indonesia<\/span>/,
    `<span class="sub">${mod.appSub}</span>`
  );
  html = html.replace(
    /<h2>Unggah Data Instrumen<\/h2>\s*<p>Unggah dokumen hasil HPLC \/ UHPLC \/ Spektrofotometer UV-Vis \(PDF, CSV, TSV, TXT\) untuk Larutan Standar dan Sampel Penetapan Kadar\.<\/p>/,
    `<h2>${mod.p1Title}</h2>\n      <p>${mod.p1Desc}</p>`
  );
  html = html.replace(
    /<div class="hint">Dapat berupa 1 file sekuens gabungan atau beberapa file terpisah \(Standar, Sampel Core, Sampel Coat, Bracketing\)<\/div>/,
    `<div class="hint">${mod.dropHint}</div>`
  );
  if (mod.pastePlaceholder) {
    html = html.replace(
      /placeholder="Label sumber \(mis\. Sekuens Kadar\)"/,
      `placeholder="${mod.pastePlaceholder}"`
    );
  }
  if (mod.p1SopHtml) {
    html = html.replace(
      /<details class="card">\s*<summary>Panduan Format Penamaan Sekuens Penetapan Kadar \(SOP\)<\/summary>[\s\S]*?<\/details>/,
      mod.p1SopHtml
    );
  }
  if (mod.p2Desc) {
    html = html.replace(
      /<p>Periksa hasil pembacaan injeksi Standar, Tailing Factor, Theoretical Plates, serta pengelompokan Titik Sampling &amp; Replikat Sampel\.<\/p>/,
      `<p>${mod.p2Desc}</p>`
    );
  }
  html = html.replace(
    /<p>Isi kolom bertanda merah \(\*\) untuk menghitung <code>%Kadar<\/code>\.<\/p>/,
    `<p>${mod.p3Desc}</p>`
  );
  html = html.replace(
    /<h2>Review Hasil &amp; Evaluasi Penetapan Kadar<\/h2>\s*<p>Ringkasan kesesuaian sistem \(SST\), tabel perhitungan %Kadar per titik sampling, dan evaluasi kriteria penerimaan\.<\/p>/,
    `<h2>${mod.p4Title}</h2>\n      <p>${mod.p4Desc}</p>`
  );
  html = html.replace(
    /<h2>Ekspor ke Google Sheets \(Master Template — Tab Kadar\)<\/h2>\s*<p>Buat spreadsheet baru khusus tab <b>Kadar<\/b> atau perbarui tab <b>Kadar<\/b> pada file Laporan Pemeriksaan Produk di Google Drive\.<\/p>/,
    `<h2>${mod.p5Title}</h2>\n      <p>${mod.p5Desc}</p>`
  );
  html = html.replace(
    /<h3>Buat Spreadsheet Baru \(Khusus Tab Kadar\)<\/h3>\s*<p>Membuat Google Spreadsheet baru di folder Drive tujuan yang berisi khusus tab <b>Kadar<\/b> lengkap dengan data injeksi, bobot, rumus <code>%Kadar<\/code>, serta tabel Kriteria Penerimaan\.<\/p>/,
    `<h3>${mod.p5NewTitle}</h3>\n            <p>${mod.p5NewDesc}</p>`
  );
  html = html.replace(
    />Buat Google Sheet Baru \(Tab Kadar\)</,
    `>${mod.p5NewBtn}<`
  );
  html = html.replace(
    /<h3>Isi Tab Kadar pada Spreadsheet yang Ada<\/h3>\s*<p>Tempel tautan atau ID Google Spreadsheet laporan produk yang sudah ada untuk memperbarui tab <b>Kadar<\/b> \(dan otomatis menyinkronkan ringkasan pada tab <b>Cover<\/b> bila tersedia\)\.<\/p>/,
    `<h3>${mod.p5ExTitle}</h3>\n            <p>${mod.p5ExDesc}</p>`
  );
  html = html.replace(
    />Perbarui Tab Kadar pada File Ini</,
    `>${mod.p5ExBtn}<`
  );
  if (modKey === 'cubu') {
    html = html.replace(/Penetapan Kadar \(Assay\)/g, 'Blend & Content Uniformity (BU dan CU)');
    html = html.replace(/'Sampel Penetapan Kadar'/g, "'Sampel BU / CU'");
  }

  // 2. Scope module-specific localStorage keys (keep Method DB ID, RS/WS DB, Bridge URL, Folder shared!)
  html = html.replace(/andev_assay_aliases/g, mod.aliasKey);
  html = html.replace(/andev_assay_sheets/g, mod.sheetsKey);

  // 3. Inject CSS overlay before first </style>
  const styleIdx = html.indexOf('</style>');
  if (styleIdx < 0) throw new Error('Tag </style> tidak ditemukan di assay.html');
  html = html.slice(0, styleIdx) + `\n/* === ${mod.appName} Overlay === */\n` + cssOverlay + '\n</style>' + html.slice(styleIdx + '</style>'.length);

  // 4. Process main inline <script>
  const scriptMatches = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
  if (!scriptMatches.length) throw new Error('Script utama tidak ditemukan di assay.html');
  const lastScriptMatch = scriptMatches[scriptMatches.length - 1];
  const fullMatch = lastScriptMatch[0];
  const innerOffset = lastScriptMatch.index + fullMatch.indexOf('>') + 1;
  const innerEnd = lastScriptMatch.index + fullMatch.lastIndexOf('</script>');
  let scriptBody = html.slice(innerOffset, innerEnd);

  // Update APP_VERSION inside main script
  scriptBody = scriptBody.replace(
    /const APP_VERSION = 'AndevStudio Assay v1\.5\.0';/,
    `const APP_VERSION = '${mod.appVersion}';`
  );

  // Strip overridden top-level functions cleanly
  const { code: strippedScript, stripped } = stripTopLevelFunctions(scriptBody, mod.overrideFns);

  // Insert module JS cleanly right before final init();
  const initToken = '\ninit();';
  const initPos = strippedScript.lastIndexOf(initToken);
  if (initPos < 0) throw new Error('Pemanggilan init(); tidak ditemukan pada akhir script assay.html');

  const finalScript = strippedScript.slice(0, initPos)
    + `\n\n// ==================== ${mod.appName.toUpperCase()} MODULE OVERRIDES ====================\n`
    + jsOverlay
    + strippedScript.slice(initPos);

  const builtHtml = html.slice(0, innerOffset) + finalScript + html.slice(innerEnd);
  validateBuiltHtml(builtHtml, modKey, mod);

  fs.writeFileSync(outPath, builtHtml, 'utf8');
  const kb = (Buffer.byteLength(builtHtml, 'utf8') / 1024).toFixed(1);
  console.log(`[build-modules] OK ${mod.outFile} (${kb} KB) — ${stripped.length} fungsi dioverride & divalidasi.`);
}

const args = process.argv.slice(2).map(a => ({ bucu: 'cubu', 'bu-cu': 'cubu', 'cu-bu': 'cubu' }[a] || a));
const targets = (!args.length || args.includes('all')) ? ['dissolution', 'cubu'] : [...new Set(args)];
for (const t of targets) {
  buildOne(t);
}
