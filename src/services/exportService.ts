import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { jsPDF } from 'jspdf';
import type { SRSDocument } from '../types/srs';
import { formatShortDate } from '../utils/formatDate';

function sanitizeFileName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'speccraft-srs'
  );
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportDocumentToPDF(docData: SRSDocument): void {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const marginX = 48;
  const contentW = pageW - marginX * 2;
  const topMargin = 60;
  const bottomLimit = pageH - 54;

  // --- Cover Page ---
  pdf.setFillColor(37, 99, 235);
  pdf.rect(0, 0, pageW, 10, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(12);
  pdf.setTextColor(37, 99, 235);
  pdf.text('SPECCRAFT  ·  SOFTWARE REQUIREMENT SPECIFICATION', marginX, 110);

  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(28);
  const titleLines = pdf.splitTextToSize(docData.projectName || 'Untitled Project', contentW);
  pdf.text(titleLines, marginX, 175);

  const afterTitleY = 175 + titleLines.length * 36;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(14);
  pdf.setTextColor(71, 85, 105);
  pdf.text('Software Requirement Specification (SRS) Document', marginX, afterTitleY + 10);

  pdf.setDrawColor(226, 232, 240);
  pdf.setLineWidth(1);
  pdf.line(marginX, afterTitleY + 46, pageW - marginX, afterTitleY + 46);

  const metaRows: Array<[string, string]> = [
    ['Document Title', docData.title],
    ['Version', docData.version],
    ['Author / Owner', docData.author],
    ['Status', docData.status],
    ['Created Date', formatShortDate(docData.createdAt)],
    ['Last Modified', formatShortDate(docData.updatedAt)],
    ['Completeness Score', `${docData.completenessScore}%`],
  ];

  let metaY = afterTitleY + 86;
  metaRows.forEach(([label, value]) => {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.setTextColor(100, 116, 139);
    pdf.text(label, marginX, metaY);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10.5);
    pdf.setTextColor(15, 23, 42);
    const wrappedVal = pdf.splitTextToSize(value, contentW - 140);
    pdf.text(wrappedVal, marginX + 140, metaY);
    metaY += Math.max(22, wrappedVal.length * 14 + 8);
  });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(148, 163, 184);
  pdf.text('Generated with SpecCraft · Structured IEEE-830 Aligned Format', marginX, pageH - 42);

  // --- Body Pages ---
  pdf.addPage();
  let y = topMargin;

  const ensureSpace = (needed: number) => {
    if (y + needed > bottomLimit) {
      pdf.addPage();
      y = topMargin;
    }
  };

  for (const section of docData.sections) {
    ensureSpace(46);

    const headingText = section.number === '0' ? section.title : `${section.number}. ${section.title}`;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(14);
    pdf.setTextColor(15, 23, 42);
    pdf.text(headingText, marginX, y);
    y += 6;

    pdf.setDrawColor(37, 99, 235);
    pdf.setLineWidth(1.2);
    pdf.line(marginX, y, marginX + 52, y);
    y += 18;

    const paragraphs = section.content.split(/\n{2,}/);
    for (const para of paragraphs) {
      const lines = para.split('\n');
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) {
          y += 6;
          continue;
        }
        const isBullet = line.startsWith('- ');
        const textToPrint = isBullet ? `•  ${line.slice(2)}` : line;
        const indent = isBullet ? 12 : 0;
        const wrapped = pdf.splitTextToSize(textToPrint, contentW - indent);
        pdf.setFont('helvetica', line.endsWith(':') && !isBullet ? 'bold' : 'normal');
        pdf.setFontSize(9.8);
        pdf.setTextColor(51, 65, 85);

        ensureSpace(wrapped.length * 14 + 4);
        pdf.text(wrapped, marginX + indent, y);
        y += wrapped.length * 13.5 + 3;
      }
      y += 6;
    }

    // Tables
    for (const table of section.tables) {
      ensureSpace(48);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(30, 64, 175);
      pdf.text(table.caption, marginX, y);
      y += 12;

      const colCount = Math.max(1, table.headers.length);
      const colW = contentW / colCount;
      const cellPad = 5;

      // Draw table header
      pdf.setFillColor(241, 245, 249);
      pdf.setDrawColor(203, 213, 225);
      const headerHeight = 22;
      ensureSpace(headerHeight + 24);
      pdf.rect(marginX, y, contentW, headerHeight, 'FD');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8.2);
      pdf.setTextColor(15, 23, 42);
      table.headers.forEach((h, i) => {
        const clipped = pdf.splitTextToSize(h, colW - cellPad * 2)[0] || '';
        pdf.text(clipped, marginX + i * colW + cellPad, y + 14);
      });
      y += headerHeight;

      // Rows
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(51, 65, 85);

      for (const row of table.rows) {
        const cellWrapped = row.map((cell) => pdf.splitTextToSize(cell || '-', colW - cellPad * 2));
        const maxLines = Math.max(...cellWrapped.map((c) => c.length), 1);
        const rowH = Math.max(20, maxLines * 10.5 + 8);

        if (y + rowH > bottomLimit) {
          pdf.addPage();
          y = topMargin;
        }

        pdf.setDrawColor(226, 232, 240);
        pdf.rect(marginX, y, contentW, rowH, 'S');
        cellWrapped.forEach((lines, colIdx) => {
          pdf.text(lines, marginX + colIdx * colW + cellPad, y + 11.5);
        });
        y += rowH;
      }

      y += 14;
    }

    y += 10;
  }

  // Add running headers & footers to body pages
  const totalPages = pdf.getNumberOfPages();
  for (let p = 2; p <= totalPages; p++) {
    pdf.setPage(p);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text(`${docData.projectName} · v${docData.version}`, marginX, 32);
    pdf.text(`SRS Document`, pageW - marginX, 32, { align: 'right' });

    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.5);
    pdf.line(marginX, 38, pageW - marginX, 38);

    pdf.text(`Generated by SpecCraft`, marginX, pageH - 26);
    pdf.text(`Page ${p} of ${totalPages}`, pageW - marginX, pageH - 26, { align: 'right' });
  }

  pdf.save(`${sanitizeFileName(docData.projectName)}-srs-v${docData.version}.pdf`);
}

export async function exportDocumentToDOCX(docData: SRSDocument): Promise<void> {
  const children: Array<Paragraph | Table> = [
    new Paragraph({
      spacing: { before: 1200, after: 200 },
      children: [
        new TextRun({
          text: 'SPECCRAFT · SOFTWARE REQUIREMENT SPECIFICATION',
          bold: true,
          color: '2563EB',
          size: 20,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: docData.projectName || 'Untitled Project',
          bold: true,
          color: '0F172A',
          size: 56,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 600 },
      children: [
        new TextRun({
          text: 'Software Requirement Specification (SRS) Document',
          color: '475569',
          size: 26,
          font: 'Calibri',
        }),
      ],
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        ['Document Title', docData.title],
        ['Version', docData.version],
        ['Author / Owner', docData.author],
        ['Status', docData.status],
        ['Created', formatShortDate(docData.createdAt)],
        ['Last Modified', formatShortDate(docData.updatedAt)],
        ['Completeness', `${docData.completenessScore}%`],
      ].map(
        ([label, val]) =>
          new TableRow({
            children: [
              new TableCell({
                width: { size: 32, type: WidthType.PERCENTAGE },
                shading: { type: ShadingType.CLEAR, fill: 'F1F5F9' },
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                  bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                  left: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                  right: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                },
                children: [
                  new Paragraph({
                    spacing: { before: 80, after: 80 },
                    children: [new TextRun({ text: label, bold: true, size: 20, color: '334155' })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 68, type: WidthType.PERCENTAGE },
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                  bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                  left: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                  right: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                },
                children: [
                  new Paragraph({
                    spacing: { before: 80, after: 80 },
                    children: [new TextRun({ text: val || '-', size: 20, color: '0F172A' })],
                  }),
                ],
              }),
            ],
          })
      ),
    }),
    new Paragraph({ children: [new PageBreak()] }),
  ];

  for (const section of docData.sections) {
    const titleText = section.number === '0' ? section.title : `${section.number}. ${section.title}`;
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 320, after: 140 },
        children: [
          new TextRun({
            text: titleText,
            bold: true,
            size: 28,
            color: '0F172A',
            font: 'Calibri',
          }),
        ],
      })
    );

    const blocks = section.content.split(/\n{2,}/);
    for (const block of blocks) {
      for (const rawLine of block.split('\n')) {
        const line = rawLine.trim();
        if (!line) continue;
        const isBullet = line.startsWith('- ');
        children.push(
          new Paragraph({
            spacing: { after: 80 },
            indent: isBullet ? { left: 360 } : undefined,
            children: [
              new TextRun({
                text: isBullet ? `• ${line.slice(2)}` : line,
                bold: !isBullet && line.endsWith(':'),
                size: 21,
                color: '334155',
                font: 'Calibri',
              }),
            ],
          })
        );
      }
    }

    for (const table of section.tables) {
      children.push(
        new Paragraph({
          spacing: { before: 160, after: 80 },
          children: [new TextRun({ text: table.caption, bold: true, size: 20, color: '1E40AF' })],
        })
      );

      const headerRow = new TableRow({
        tableHeader: true,
        children: table.headers.map(
          (header) =>
            new TableCell({
              shading: { type: ShadingType.CLEAR, fill: 'EFF6FF' },
              borders: {
                top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                bottom: { style: BorderStyle.SINGLE, size: 6, color: '2563EB' },
                left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
              },
              children: [
                new Paragraph({
                  spacing: { before: 80, after: 80 },
                  children: [new TextRun({ text: header, bold: true, size: 19, color: '0F172A' })],
                }),
              ],
            })
        ),
      });

      const bodyRows = table.rows.map(
        (row) =>
          new TableRow({
            children: row.map(
              (cell) =>
                new TableCell({
                  borders: {
                    top: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                    bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                    left: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                    right: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                  },
                  children: [
                    new Paragraph({
                      spacing: { before: 60, after: 60 },
                      children: [new TextRun({ text: cell || '-', size: 18, color: '334155' })],
                    }),
                  ],
                })
            ),
          })
      );

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [headerRow, ...bodyRows],
        })
      );
    }
  }

  const docxFile = new Document({
    sections: [
      {
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `${docData.projectName} · Version ${docData.version}`,
                    size: 16,
                    color: '94A3B8',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: 'Generated by SpecCraft  ·  Page ', size: 16, color: '94A3B8' }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '94A3B8' }),
                  new TextRun({ text: ' of ', size: 16, color: '94A3B8' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: '94A3B8' }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(docxFile);
  triggerDownload(blob, `${sanitizeFileName(docData.projectName)}-srs-v${docData.version}.docx`);
}
