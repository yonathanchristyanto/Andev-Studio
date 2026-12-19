// Shared PDF Report Specification & Helpers (Assay, Disolusi, BU & CU)
const PDF_REPORT_SPEC = {
  page: { orientation: 'portrait', unit: 'mm', format: 'a4', margin: 14, width: 210, height: 297, contentWidth: 182 },
  font: 'helvetica',
  colors: {
    textDark: [15, 23, 42],
    textBody: [30, 41, 59],
    textMuted: [100, 116, 139],
    border: [203, 213, 225],
    headBg: [241, 245, 249],
    subtleBg: [248, 250, 252],
    okText: [21, 128, 61],
    errText: [185, 28, 28]
  },
  tableDefaults: {
    theme: 'grid',
    margin: { left: 14, right: 14, bottom: 16 },
    rowPageBreak: 'avoid',
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      cellPadding: { top: 1.8, right: 2.2, bottom: 1.8, left: 2.2 },
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
      valign: 'middle'
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 7.5
    }
  }
};

function renderPdfDocHeader(doc, { title, subtitle, metaLine }) {
  const c = PDF_REPORT_SPEC.colors;
  doc.setFillColor(...c.textDark);
  doc.rect(14, 10, 182, 0.9, 'F');
  doc.setFont(PDF_REPORT_SPEC.font, 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...c.textDark);
  doc.text(String(title || 'LAPORAN ANALISA'), 105, 16.5, { align: 'center' });
  if (subtitle) {
    doc.setFont(PDF_REPORT_SPEC.font, 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...c.textBody);
    doc.text(String(subtitle), 105, 21, { align: 'center' });
  }
  doc.setFont(PDF_REPORT_SPEC.font, 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...c.textMuted);
  doc.text(String(metaLine || ''), 105, subtitle ? 25.2 : 21.5, { align: 'center' });
  doc.setDrawColor(...c.border);
  doc.setLineWidth(0.3);
  const lineY = subtitle ? 28 : 24.5;
  doc.line(14, lineY, 196, lineY);
  return lineY + 4;
}

function ensurePdfSpace(doc, curY, neededMm = 26) {
  const maxY = PDF_REPORT_SPEC.page.height - 18;
  if (curY + neededMm > maxY) {
    doc.addPage();
    return 16;
  }
  return curY;
}

function renderPdfSectionTitle(doc, curY, text, neededBelowMm = 20) {
  const y = ensurePdfSpace(doc, curY, neededBelowMm + 6);
  doc.setFont(PDF_REPORT_SPEC.font, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...PDF_REPORT_SPEC.colors.textDark);
  doc.text(String(text || ''), 14, y);
  return y + 3.5;
}

function applyPdfPageFooters(doc, { leftText = 'Andev Studio — Analytical Development' } = {}) {
  const total = typeof doc.getNumberOfPages === 'function' ? doc.getNumberOfPages() : 1;
  const c = PDF_REPORT_SPEC.colors;
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setDrawColor(...c.border);
    doc.setLineWidth(0.25);
    doc.line(14, 285, 196, 285);
    doc.setFont(PDF_REPORT_SPEC.font, 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...c.textMuted);
    doc.text(String(leftText), 14, 289.5);
    doc.text(`Halaman ${i} dari ${total}`, 196, 289.5, { align: 'right' });
  }
}
