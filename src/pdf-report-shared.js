// Shared Vector PDF A4 Report Template (matching Assay Studio exact 182mm layout)
const PDF_REPORT_SPEC = {
  page: { orientation: 'portrait', unit: 'mm', format: 'a4', margin: 14, width: 210, height: 297, contentWidth: 182 },
  font: 'helvetica',
  colors: {
    textDark: [15, 23, 42],
    textBody: [30, 41, 59],
    textMuted: [100, 116, 139],
    labelText: [51, 65, 85],
    accentBlue: [29, 78, 216],
    bannerBg: [246, 249, 255],
    divBlue: [191, 219, 254],
    border: [203, 213, 225],
    headBg: [241, 245, 249],
    subtleBg: [248, 250, 252],
    avgBg: [239, 246, 255],
    okText: [21, 128, 61],
    okBg: [240, 253, 244],
    errText: [185, 28, 28],
    errBg: [254, 242, 242],
    warnText: [180, 83, 9],
    warnBg: [255, 251, 235]
  },
  tableStyles: {
    font: 'helvetica',
    fontSize: 7.2,
    textColor: [30, 41, 59],
    cellPadding: { top: 1.6, right: 1.8, bottom: 1.6, left: 1.8 },
    lineColor: [203, 213, 225],
    lineWidth: 0.2,
    valign: 'middle'
  },
  headStyles: {
    fillColor: [241, 245, 249],
    textColor: [15, 23, 42],
    fontStyle: 'bold',
    halign: 'center',
    valign: 'middle',
    cellPadding: { top: 1.9, right: 1.8, bottom: 1.9, left: 1.8 }
  }
};

function renderPdfDocHeader(doc, { title, subtitle = 'Analytical Development - Pharos Indonesia', metaLine = '' }) {
  const c = PDF_REPORT_SPEC.colors;
  doc.setFillColor(...c.bannerBg);
  doc.setDrawColor(...c.border);
  if (typeof doc.roundedRect === 'function') {
    doc.roundedRect(14, 10, 182, 18, 1.5, 1.5, 'FD');
  } else {
    doc.rect(14, 10, 182, 18, 'FD');
  }
  doc.setFillColor(...c.accentBlue);
  doc.rect(14, 10, 182, 1.4, 'F');

  doc.setFont(PDF_REPORT_SPEC.font, 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...c.textDark);
  doc.text(String(title || 'LAPORAN ANALISA'), 105, 16.5, { align: 'center' });

  doc.setFontSize(8.5);
  doc.setTextColor(...c.accentBlue);
  doc.text(String(subtitle), 105, 21.0, { align: 'center' });

  doc.setFont(PDF_REPORT_SPEC.font, 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...c.textMuted);
  doc.text(String(metaLine || ''), 105, 25.3, { align: 'center' });
  return 31;
}

function ensurePdfSpace(doc, curY, neededMm = 26) {
  if (curY + neededMm > 276) {
    doc.addPage();
    return 16;
  }
  return curY;
}

function renderPdfSectionTitle(doc, curY, label, neededBelowMm = 22) {
  const c = PDF_REPORT_SPEC.colors;
  let y = curY;
  if (y > 246 || y + neededBelowMm > 276) {
    doc.addPage();
    y = 16;
  }
  doc.setFont(PDF_REPORT_SPEC.font, 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...c.accentBlue);
  doc.text(String(label || ''), 14, y);
  doc.setDrawColor(...c.divBlue);
  doc.setLineWidth(0.3);
  doc.line(14, y + 1.3, 196, y + 1.3);
  return y + 2.6;
}

function renderPdfInfoTable(doc, startY, leftRows, rightRows, leftTitle = 'Informasi Standar', rightTitle = 'Informasi Sampel') {
  const c = PDF_REPORT_SPEC.colors;
  const maxLen = Math.max(leftRows.length, rightRows.length);
  const body = [];
  for (let i = 0; i < maxLen; i++) {
    const lr = leftRows[i] || ['', ''];
    const rr = rightRows[i] || ['', ''];
    body.push([
      lr[0],
      typeof lr[1] === 'object' && lr[1] !== null ? lr[1] : { content: String(lr[1] ?? '-'), styles: i === 0 ? { fontStyle: 'bold', textColor: c.textDark } : { textColor: c.textDark } },
      rr[0],
      typeof rr[1] === 'object' && rr[1] !== null ? rr[1] : { content: String(rr[1] ?? '-'), styles: i <= 1 ? { fontStyle: 'bold', textColor: c.textDark } : { textColor: c.textDark } }
    ]);
  }
  doc.autoTable({
    startY,
    head: [[
      { content: leftTitle, colSpan: 2, styles: { halign: 'left' } },
      { content: rightTitle, colSpan: 2, styles: { halign: 'left' } }
    ]],
    body,
    theme: 'grid',
    styles: { ...PDF_REPORT_SPEC.tableStyles },
    headStyles: { ...PDF_REPORT_SPEC.headStyles },
    columnStyles: {
      0: { cellWidth: 30, fontStyle: 'bold', fillColor: c.subtleBg, textColor: c.labelText, halign: 'left' },
      1: { cellWidth: 61, halign: 'left', textColor: c.textDark },
      2: { cellWidth: 33, fontStyle: 'bold', fillColor: c.subtleBg, textColor: c.labelText, halign: 'left' },
      3: { cellWidth: 58, halign: 'left', textColor: c.textDark }
    },
    margin: { left: 14, right: 14 }
  });
  return doc.lastAutoTable.finalY + 5;
}

function sanitizePdfText(val) {
  return String(val ?? '')
    .replace(/[Xx]\u0304|\u0100/g, 'Mean')
    .replace(/X\u0304/g, 'Mean')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/[–—]/g, '-')
    .replace(/[µμ]/g, 'u')
    .replace(/₂/g, '2')
    .replace(/→/g, '->')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function renderPdfCriteriaTable(doc, curY, criteriaRows) {
  const c = PDF_REPORT_SPEC.colors;
  const critStartY = renderPdfSectionTitle(doc, curY > 235 ? (doc.addPage(), 16) : curY, 'KRITERIA PENERIMAAN', 24);
  const pdfCritBody = [];
  const list = criteriaRows || [];
  let ci = 0;
  while (ci < list.length) {
    const grpLbl = sanitizePdfText(list[ci].componentGroup || list[ci].component || '');
    let sp = 1;
    while (grpLbl && ci + sp < list.length && sanitizePdfText(list[ci + sp].componentGroup || '') === grpLbl && !list[ci + sp].component) sp++;
    for (let k = 0; k < sp; k++) {
      const cr = list[ci + k];
      const row = [];
      if (k === 0) {
        row.push({ content: grpLbl, rowSpan: sp, styles: { valign: 'middle', halign: 'left', fontStyle: 'bold', fillColor: c.subtleBg, textColor: c.textDark } });
      }
      const isOk = cr.pass === true, isErr = cr.pass === false;
      row.push(
        { content: sanitizePdfText(cr.parameter || '-'), styles: { halign: 'left' } },
        { content: sanitizePdfText(cr.resultText || '-'), styles: { halign: 'center', fontStyle: 'bold', textColor: isErr ? c.errText : c.textDark, ...(isErr ? { fillColor: c.errBg } : {}) } },
        { content: sanitizePdfText(cr.criteriaText || '-'), styles: { halign: 'center' } },
        {
          content: isOk ? 'Memenuhi Syarat' : (isErr ? 'Tidak Memenuhi Syarat' : 'Belum Lengkap'),
          styles: {
            halign: 'center', fontStyle: 'bold',
            textColor: isOk ? c.okText : (isErr ? c.errText : c.warnText),
            fillColor: isOk ? c.okBg : (isErr ? c.errBg : c.warnBg)
          }
        }
      );
      pdfCritBody.push(row);
    }
    ci += sp;
  }
  doc.autoTable({
    startY: critStartY,
    head: [[
      { content: 'Komponen', styles: { halign: 'left' } },
      { content: 'Parameter', styles: { halign: 'left' } },
      'Hasil',
      'Kriteria Penerimaan',
      'Kesimpulan'
    ]],
    body: pdfCritBody,
    theme: 'grid',
    styles: { ...PDF_REPORT_SPEC.tableStyles, overflow: 'linebreak' },
    headStyles: { ...PDF_REPORT_SPEC.headStyles },
    columnStyles: {
      0: { cellWidth: 34, halign: 'left' },
      1: { cellWidth: 36, halign: 'left' },
      2: { cellWidth: 42, halign: 'center' },
      3: { cellWidth: 38, halign: 'center' },
      4: { cellWidth: 32, halign: 'center' }
    },
    margin: { left: 14, right: 14 }
  });
  return doc.lastAutoTable.finalY + 7;
}

function renderPdfSignatureBlock(doc, curY, scientistName = '') {
  const c = PDF_REPORT_SPEC.colors;
  let y = curY;
  if (y > 250) { doc.addPage(); y = 18; }
  doc.autoTable({
    startY: y,
    head: [['Dilakukan oleh :', 'Diperiksa oleh :']],
    body: [[
      { content: scientistName || '', styles: { minCellHeight: 22, valign: 'bottom', halign: 'center', fontStyle: 'bold', textColor: c.textDark, cellPadding: { top: 2, right: 4, bottom: 2.5, left: 4 } } },
      { content: '', styles: { minCellHeight: 22, valign: 'bottom', halign: 'center', cellPadding: { top: 2, right: 4, bottom: 2.5, left: 4 } } }
    ]],
    theme: 'grid',
    styles: { ...PDF_REPORT_SPEC.tableStyles },
    headStyles: { fillColor: c.subtleBg, textColor: c.labelText, fontStyle: 'bold', halign: 'center', cellPadding: { top: 2, right: 4, bottom: 2, left: 4 } },
    columnStyles: {
      0: { cellWidth: 91 },
      1: { cellWidth: 91 }
    },
    margin: { left: 14, right: 14 }
  });
  return doc.lastAutoTable.finalY;
}

function applyPdfPageFooters(doc, { leftText = 'Andev Studio — Analytical Development' } = {}) {
  const total = typeof doc.getNumberOfPages === 'function'
    ? doc.getNumberOfPages()
    : (doc.internal && typeof doc.internal.getNumberOfPages === 'function' ? doc.internal.getNumberOfPages() : 1);
  const c = PDF_REPORT_SPEC.colors;
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setDrawColor(...c.border);
    doc.setLineWidth(0.2);
    doc.line(14, 285, 196, 285);
    doc.setFont(PDF_REPORT_SPEC.font, 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...c.textMuted);
    doc.text(String(leftText), 14, 289.5);
    doc.text(`Halaman ${i} dari ${total}`, 196, 289.5, { align: 'right' });
  }
}
