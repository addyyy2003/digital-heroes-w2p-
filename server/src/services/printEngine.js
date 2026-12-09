import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import sharp from 'sharp';
import { parse } from 'csv-parse/sync';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const _archiverRaw = require("archiver");
const archiver = typeof _archiverRaw === "function" ? _archiverRaw : (_archiverRaw.default || _archiverRaw.create || _archiverRaw);
import { PassThrough } from 'stream';
import { supabaseAdmin } from '../config/supabase.js';

const MM_TO_PT = 2.83465;

function fitTextSize(text, maxWidthPt, minPt = 8, maxPt = 48) {
  const safeText = String(text || '');
  if (!safeText.length) return maxPt;
  const estimatedAtMax = safeText.length * maxPt * 0.55;
  if (estimatedAtMax <= maxWidthPt) return maxPt;
  const scaled = Math.floor(maxWidthPt / (safeText.length * 0.55));
  return Math.max(minPt, Math.min(maxPt, scaled));
}

async function renderSinglePrintPdf({ order, product, rowData = null, rowIndex = 0 }) {
  const cfg = order.config_json || {};
  const widthMm = Number(cfg.widthMm || product.default_width_mm || 100);
  const heightMm = Number(cfg.heightMm || product.default_height_mm || 80);
  const bleedMm = Number(product.bleed_mm || 3);

  const totalWidthPt = (widthMm + bleedMm * 2) * MM_TO_PT;
  const totalHeightPt = (heightMm + bleedMm * 2) * MM_TO_PT;
  const bleedPt = bleedMm * MM_TO_PT;

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([totalWidthPt, totalHeightPt]);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const bgHex = order.canvas_json?.bgColor || '#FAF9F6';
  const r = parseInt(bgHex.slice(1, 3) || 'FA', 16) / 255;
  const g = parseInt(bgHex.slice(3, 5) || 'F9', 16) / 255;
  const b = parseInt(bgHex.slice(5, 7) || 'F6', 16) / 255;

  page.drawRectangle({
    x: 0,
    y: 0,
    width: totalWidthPt,
    height: totalHeightPt,
    color: rgb(r, g, b)
  });

  page.drawRectangle({
    x: bleedPt,
    y: bleedPt,
    width: widthMm * MM_TO_PT,
    height: heightMm * MM_TO_PT,
    borderColor: rgb(0.85, 0.2, 0.2),
    borderWidth: 0.5
  });

  const safeWidthPt = Math.max(40, (widthMm - 12) * MM_TO_PT);
  const rules = product.print_area_rules || {};
  const minFont = Number(rules.minFontSize || 8);
  const maxFont = Number(rules.maxFontSize || 48);

  if (rowData) {
    const primaryText = rowData.bib_number || rowData.award_title || rowData.id || `#${rowIndex + 1}`;
    const secondaryText = rowData.participant_name || rowData.recipient_name || rowData.name || '';
    const tertiaryText = rowData.category || rowData.division || '';

    const primarySize = fitTextSize(primaryText, safeWidthPt, minFont, maxFont);
    page.drawText(String(primaryText), {
      x: bleedPt + 12,
      y: totalHeightPt * 0.52,
      size: primarySize,
      font: fontBold,
      color: rgb(0.08, 0.09, 0.11)
    });

    if (secondaryText) {
      const secSize = fitTextSize(secondaryText, safeWidthPt, minFont, Math.min(24, maxFont));
      page.drawText(String(secondaryText), {
        x: bleedPt + 12,
        y: totalHeightPt * 0.30,
        size: secSize,
        font: fontBold,
        color: rgb(0.82, 0.31, 0.12)
      });
    }

    if (tertiaryText) {
      page.drawText(String(tertiaryText).toUpperCase(), {
        x: bleedPt + 12,
        y: bleedPt + 10,
        size: 9,
        font: fontRegular,
        color: rgb(0.35, 0.38, 0.42)
      });
    }
  } else {
    const elements = Array.isArray(order.canvas_json?.elements) ? order.canvas_json.elements : [];
    const textElements = elements.filter((el) => el.type === 'text');

    if (textElements.length > 0) {
      textElements.forEach((el, idx) => {
        const fitted = fitTextSize(el.text, safeWidthPt, minFont, Math.min(el.fontSize || 24, maxFont));
        page.drawText(String(el.text || ''), {
          x: bleedPt + 12,
          y: totalHeightPt - bleedPt - 34 - idx * (fitted + 10),
          size: fitted,
          font: fontBold,
          color: rgb(0.08, 0.09, 0.11)
        });
      });
    } else {
      const fallbackTitle = `${product.name} •${order.order_number}`;
      const size = fitTextSize(fallbackTitle, safeWidthPt, 10, 24);
      page.drawText(fallbackTitle, {
        x: bleedPt + 12,
        y: totalHeightPt * 0.5,
        size,
        font: fontBold,
        color: rgb(0.08, 0.09, 0.11)
      });
    }
  }

  page.drawText(
    `DIGITAL HEROES W2P | ${order.order_number} | ${widthMm}x${heightMm}mm (+${bleedMm}mm bleed) |${cfg.materialName || ''}`,
    {
      x: 4,
      y: 2,
      size: 5,
      font: fontRegular,
      color: rgb(0.4, 0.4, 0.4)
    }
  );

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

async function renderProductionPng(order, product) {
  const cfg = order.config_json || {};
  const widthPx = Math.min(2400, Math.round((Number(cfg.widthMm || 100) / 25.4) * 300));
  const heightPx = Math.min(2400, Math.round((Number(cfg.heightMm || 80) / 25.4) * 300));
  const bgHex = order.canvas_json?.bgColor || '#FAF9F6';

  const elements = Array.isArray(order.canvas_json?.elements) ? order.canvas_json.elements : [];
  const textSvg = elements
    .filter((e) => e.type === 'text')
    .map(
      (e, i) =>
        `<text x="60" y="${120 + i * 70}" font-family="Helvetica, Arial, sans-serif" font-weight="bold" font-size="44" fill="${e.fill || '#14171A'}">${String(e.text || '').replace(/[<>&]/g, '')}</text>`
    )
    .join('');

  const svg = `<svg width="${widthPx}" height="${heightPx}" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="${bgHex}"/>
    <rect x="24" y="24" width="${widthPx - 48}" height="${heightPx - 48}" fill="none" stroke="#D97706" stroke-width="3" stroke-dasharray="10,6"/>
    ${textSvg || `<text x="60" y="${Math.round(heightPx / 2)}" font-family="Helvetica, Arial, sans-serif" font-weight="bold" font-size="42" fill="#14171A">${order.order_number} - ${product.name}</text>`}
  </svg>`;

  return sharp(Buffer.from(svg)).png().toBuffer();
}

export async function generateProductionPackage(order, product, csvText = null) {
  const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const cleanType = product.division.replace(/[^a-zA-Z0-9]/g, '');
  const folderName = `${order.order_number}_${cleanType}_${dateTag}_Output`;

  const archive = typeof archiver === 'function' ? archiver('zip', { zlib: { level: 9 } }) : new archiver.Archiver('zip', { zlib: { level: 9 } });
  const passThrough = new PassThrough();
  const chunks = [];
  passThrough.on('data', (c) => chunks.push(c));

  const zipDone = new Promise((resolve, reject) => {
    passThrough.on('end', () => resolve(Buffer.concat(chunks)));
    archive.on('error', reject);
  });

  archive.pipe(passThrough);

  const masterPdf = await renderSinglePrintPdf({ order, product });
  const masterPng = await renderProductionPng(order, product);

  archive.append(masterPdf, { name: `${folderName}/${order.order_number}_MASTER_PRINT.pdf` });
  archive.append(masterPng, { name: `${folderName}/${order.order_number}_MASTER_300DPI.png` });

  let csvRowCount = 0;
  if (csvText && csvText.trim().length > 0) {
    const records = parse(csvText, { columns: true, skip_empty_lines: true, trim: true });
    csvRowCount = records.length;
    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      const rowPdf = await renderSinglePrintPdf({ order, product, rowData: row, rowIndex: i });
      const rowSlug = String(row.bib_number || row.participant_name || `row_${i + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_'); archive.append(rowPdf, { name: `${folderName}/variable_batch/${String(i + 1).padStart(3, '0')}_${rowSlug}.pdf` });
    }
  }

  const manifest = {
    folder: folderName,
    orderNumber: order.order_number,
    division: product.division_label,
    product: product.name,
    dimensionsMm: `${order.config_json?.widthMm}x${order.config_json?.heightMm}`,
    bleedMm: product.bleed_mm,
    material: order.config_json?.materialName,
    quantity: order.quantity,
    csvMergedFiles: csvRowCount,
    generatedAt: new Date().toISOString()
  };
  archive.append(JSON.stringify(manifest, null, 2), { name: `${folderName}/JOB_TICKET_MANIFEST.json` });  await archive.finalize(); const zipBuffer = await zipDone;  const storagePath = `${folderName}.zip`;
  const { error: uploadError } = await supabaseAdmin.storage
    .from('production-files')
    .upload(storagePath, zipBuffer, { contentType: 'application/zip', upsert: true });

  if (uploadError) {
    throw new Error(`Storage upload failed: ${uploadError.message}`);
  }

  const { data: publicUrlData } = supabaseAdmin.storage
    .from('production-files')
    .getPublicUrl(storagePath);

  return {
    folderName,
    zipUrl: publicUrlData.publicUrl,
    csvRowCount
  };
}
