import ExcelJS from 'exceljs';
import { formatTanggalIndo, HSEReport, KategoriOption } from '../types/hse';
import { compressDataUrl, sortReportsByUploadDate } from './storage';

const EMU_PER_PX = 9525;
const PHOTO_COL_WIDTH = 24; // Excel character units (~173px wide)
const PHOTO_ROW_HEIGHT_PT = 99; // Points (~132px tall)
const PHOTO_CELL_WIDTH_PX = Math.round(PHOTO_COL_WIDTH * 7 + 5);
const PHOTO_CELL_HEIGHT_PX = Math.round(PHOTO_ROW_HEIGHT_PT * (96 / 72));
const MAX_PHOTO_WIDTH_PX = 152;
const MAX_PHOTO_HEIGHT_PX = 114;

const SUMMARY_CATEGORIES: Array<{
  label: string;
  kategori: KategoriOption;
  fill: string;
}> = [
  { label: 'UC (IPA)', kategori: 'Unsafe Condition (IPA)', fill: 'FF0070C0' },
  { label: 'UA (IPA)', kategori: 'Unsafe Action (IPA)', fill: 'FF9900FF' },
  { label: 'HK', kategori: 'Housekeeping (HK)', fill: 'FFFF8000' },
  { label: 'OTH', kategori: 'Others (OTH)', fill: 'FF804000' },
  { label: 'UC (Proyek)', kategori: 'Unsafe Condition (Proyek)', fill: 'FFC00000' },
  { label: 'UA (Proyek)', kategori: 'Unsafe Action (Proyek)', fill: 'FF2E9E4F' },
];

async function loadImageForExcel(
  src: string
): Promise<{ base64: string; extension: 'jpeg'; width: number; height: number } | null> {
  try {
    return await compressDataUrl(src, 480, 0.8);
  } catch {
    return null;
  }
}

function getCenteredImagePlacement(
  colIndex: number,
  rowIndex: number,
  naturalWidth: number,
  naturalHeight: number
) {
  const safeW = Math.max(1, naturalWidth);
  const safeH = Math.max(1, naturalHeight);
  const scale = Math.min(MAX_PHOTO_WIDTH_PX / safeW, MAX_PHOTO_HEIGHT_PX / safeH);
  const drawW = Math.round(safeW * scale);
  const drawH = Math.round(safeH * scale);
  const offsetXPx = Math.max(0, Math.round((PHOTO_CELL_WIDTH_PX - drawW) / 2));
  const offsetYPx = Math.max(0, Math.round((PHOTO_CELL_HEIGHT_PX - drawH) / 2));

  return {
    tl: {
      nativeCol: colIndex,
      nativeColOff: offsetXPx * EMU_PER_PX,
      nativeRow: rowIndex,
      nativeRowOff: offsetYPx * EMU_PER_PX,
    },
    ext: { width: drawW, height: drawH },
    editAs: 'oneCell' as const,
  };
}

export async function downloadReportsExcel(reports: HSEReport[]): Promise<void> {
  const ordered = sortReportsByUploadDate(reports);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Dashboard HSE Real Time';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Laporan Temuan HSE', {
    views: [{ state: 'frozen', ySplit: 2 }],
  });

  // Columns: No | Nama User | Tanggal | Deskripsi | Foto Before | Foto After | Kategori | Lokasi | Status | PIC | Tanggal Rencana | Due Date | Keterangan
  sheet.columns = [
    { key: 'no', width: 6 },
    { key: 'namaUser', width: 20 },
    { key: 'tanggal', width: 15 },
    { key: 'deskripsi', width: 38 },
    { key: 'fotoBefore', width: PHOTO_COL_WIDTH },
    { key: 'fotoAfter', width: PHOTO_COL_WIDTH },
    { key: 'kategori', width: 26 },
    { key: 'lokasi', width: 22 },
    { key: 'status', width: 12 },
    { key: 'pic', width: 16 },
    { key: 'tanggalRencana', width: 16 },
    { key: 'dueDate', width: 15 },
    { key: 'keterangan', width: 32 },
  ];

  const blackThin: Partial<ExcelJS.Border> = { style: 'thin', color: { argb: 'FF000000' } };
  const summaryBorder: Partial<ExcelJS.Borders> = {
    top: blackThin,
    left: blackThin,
    bottom: blackThin,
    right: blackThin,
  };

  // Title Row (Row 1)
  sheet.mergeCells('A1:M1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = 'LAPORAN TEMUAN — DASHBOARD HSE REAL TIME (K3)';
  titleCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0E5A38' },
  };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(1).height = 34;

  // Subtitle / export timestamp row (Row 2)
  const totalCount = ordered.length;
  const openCount = ordered.filter((r) => r.status === 'Open').length;
  const closeCount = ordered.filter((r) => r.status === 'Close').length;
  const pemenuhanRatio = totalCount > 0 ? closeCount / totalCount : 0;
  const pemenuhanText = `${(pemenuhanRatio * 100).toFixed(0)}%`;
  const exportDate = new Date().toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  });
  sheet.mergeCells('A2:M2');
  const subCell = sheet.getCell('A2');
  subCell.value = `Diunduh pada: ${exportDate}   |   Total Temuan: ${totalCount}   |   Open: ${openCount}   |   Close: ${closeCount}   |   % Pemenuhan: ${pemenuhanText}   |   Urutan: Berdasarkan Tanggal Upload`;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF142720' } };
  subCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE7F4EE' },
  };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(2).height = 22;

  sheet.getRow(3).height = 10;

  // =========================================================================
  // Summary Weekly Report (Top of Excel, Rows 4-13, Columns A-F)
  // =========================================================================
  const dataStartRow = 17;
  const dataEndRow = 16 + totalCount;

  sheet.mergeCells('A4:E4');
  const sumBanner = sheet.getCell('A4');
  sumBanner.value = 'Summary Weekly Report';
  sumBanner.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  sumBanner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF70AD47' } };
  sumBanner.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(4).height = 25;

  sheet.mergeCells('F4:F6');
  const pctHeader = sheet.getCell('F4');
  pctHeader.value = '% Pemenuhan';
  pctHeader.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  pctHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF70AD47' } };
  pctHeader.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

  sheet.mergeCells('A5:B6');
  const katHeader = sheet.getCell('A5');
  katHeader.value = 'Kategori';
  katHeader.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF000000' } };
  katHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
  katHeader.alignment = { vertical: 'middle', horizontal: 'center' };

  sheet.mergeCells('C5:D5');
  const statusGroupHeader = sheet.getCell('C5');
  statusGroupHeader.value = 'Status';
  statusGroupHeader.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF000000' } };
  statusGroupHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
  statusGroupHeader.alignment = { vertical: 'middle', horizontal: 'center' };

  sheet.mergeCells('E5:E6');
  const totHeader = sheet.getCell('E5');
  totHeader.value = 'Total';
  totHeader.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF000000' } };
  totHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
  totHeader.alignment = { vertical: 'middle', horizontal: 'center' };

  const openSubHeader = sheet.getCell('C6');
  openSubHeader.value = 'Open';
  openSubHeader.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF000000' } };
  openSubHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF00' } };
  openSubHeader.alignment = { vertical: 'middle', horizontal: 'center' };

  const closeSubHeader = sheet.getCell('D6');
  closeSubHeader.value = 'Close';
  closeSubHeader.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF000000' } };
  closeSubHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF00FF00' } };
  closeSubHeader.alignment = { vertical: 'middle', horizontal: 'center' };

  sheet.getRow(5).height = 20;
  sheet.getRow(6).height = 20;

  for (let r = 4; r <= 6; r++) {
    for (let c = 1; c <= 6; c++) {
      sheet.getRow(r).getCell(c).border = summaryBorder;
    }
  }

  SUMMARY_CATEGORIES.forEach((cat, idx) => {
    const r = 7 + idx;
    const row = sheet.getRow(r);
    row.height = 21;

    const katOpen = ordered.filter((x) => x.kategori === cat.kategori && x.status === 'Open').length;
    const katClose = ordered.filter((x) => x.kategori === cat.kategori && x.status === 'Close').length;
    const katTotal = katOpen + katClose;
    const katPct = katTotal > 0 ? katClose / katTotal : 0;

    sheet.mergeCells(`A${r}:B${r}`);
    const labelCell = row.getCell(1);
    labelCell.value = cat.label;
    labelCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    labelCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cat.fill } };
    labelCell.alignment = { vertical: 'middle', horizontal: 'center' };

    const openCell = row.getCell(3);
    openCell.value =
      totalCount > 0
        ? {
            formula: `COUNTIFS($G$${dataStartRow}:$G$${dataEndRow},"${cat.kategori}",$I$${dataStartRow}:$I$${dataEndRow},"Open")`,
            result: katOpen,
          }
        : 0;
    openCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF000000' } };
    openCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
    openCell.alignment = { vertical: 'middle', horizontal: 'center' };
    openCell.numFmt = '#,##0';

    const closeCell = row.getCell(4);
    closeCell.value =
      totalCount > 0
        ? {
            formula: `COUNTIFS($G$${dataStartRow}:$G$${dataEndRow},"${cat.kategori}",$I$${dataStartRow}:$I$${dataEndRow},"Close")`,
            result: katClose,
          }
        : 0;
    closeCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF000000' } };
    closeCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
    closeCell.alignment = { vertical: 'middle', horizontal: 'center' };
    closeCell.numFmt = '#,##0';

    const totCell = row.getCell(5);
    totCell.value = { formula: `C${r}+D${r}`, result: katTotal };
    totCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF000000' } };
    totCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
    totCell.alignment = { vertical: 'middle', horizontal: 'center' };
    totCell.numFmt = '#,##0';

    const pctCell = row.getCell(6);
    pctCell.value = { formula: `IFERROR(D${r}/E${r},0)`, result: katPct };
    pctCell.font = { name: 'Calibri', size: 10, bold: false, color: { argb: 'FF000000' } };
    pctCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
    pctCell.alignment = { vertical: 'middle', horizontal: 'center' };
    pctCell.numFmt = '0%';

    for (let c = 1; c <= 6; c++) {
      row.getCell(c).border = summaryBorder;
    }
  });

  // Row 13: TOTAL row
  const totRow = sheet.getRow(13);
  totRow.height = 22;
  sheet.mergeCells('A13:B13');
  const totalLabel = totRow.getCell(1);
  totalLabel.value = 'TOTAL';
  totalLabel.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF000000' } };
  totalLabel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  totalLabel.alignment = { vertical: 'middle', horizontal: 'center' };

  const totalOpenCell = totRow.getCell(3);
  totalOpenCell.value = { formula: 'SUM(C7:C12)', result: openCount };
  totalOpenCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF000000' } };
  totalOpenCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  totalOpenCell.alignment = { vertical: 'middle', horizontal: 'center' };
  totalOpenCell.numFmt = '#,##0';

  const totalCloseCell = totRow.getCell(4);
  totalCloseCell.value = { formula: 'SUM(D7:D12)', result: closeCount };
  totalCloseCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF000000' } };
  totalCloseCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  totalCloseCell.alignment = { vertical: 'middle', horizontal: 'center' };
  totalCloseCell.numFmt = '#,##0';

  const totalAllCell = totRow.getCell(5);
  totalAllCell.value = { formula: 'SUM(E7:E12)', result: totalCount };
  totalAllCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF000000' } };
  totalAllCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  totalAllCell.alignment = { vertical: 'middle', horizontal: 'center' };
  totalAllCell.numFmt = '#,##0';

  const totalPctCell = totRow.getCell(6);
  totalPctCell.value = { formula: 'IFERROR(D13/E13,0)', result: pemenuhanRatio };
  totalPctCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF000000' } };
  totalPctCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  totalPctCell.alignment = { vertical: 'middle', horizontal: 'center' };
  totalPctCell.numFmt = '0%';

  for (let c = 1; c <= 6; c++) {
    totRow.getCell(c).border = summaryBorder;
  }

  sheet.getRow(14).height = 12;

  // =========================================================================
  // Main HSE Findings Table (Rows 15-16 header, Row 17+ data)
  // =========================================================================
  sheet.mergeCells('A15:A16');
  sheet.mergeCells('B15:B16');
  sheet.mergeCells('C15:C16');
  sheet.mergeCells('D15:D16');
  sheet.mergeCells('E15:F15');
  sheet.mergeCells('G15:G16');
  sheet.mergeCells('H15:H16');
  sheet.mergeCells('I15:I16');
  sheet.mergeCells('J15:J16');
  sheet.mergeCells('K15:K16');
  sheet.mergeCells('L15:L16');
  sheet.mergeCells('M15:M16');

  sheet.getCell('A15').value = 'No';
  sheet.getCell('B15').value = 'Nama User';
  sheet.getCell('C15').value = 'Tanggal';
  sheet.getCell('D15').value = 'Deskripsi';
  sheet.getCell('E15').value = 'Foto (Before dan After)';
  sheet.getCell('E16').value = 'Before';
  sheet.getCell('F16').value = 'After';
  sheet.getCell('G15').value = 'Kategori';
  sheet.getCell('H15').value = 'Lokasi';
  sheet.getCell('I15').value = 'Status';
  sheet.getCell('J15').value = 'PIC';
  sheet.getCell('K15').value = 'Tanggal Rencana';
  sheet.getCell('L15').value = 'Due Date';
  sheet.getCell('M15').value = 'Keterangan';

  const headerBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FF0A4329' } },
    left: { style: 'thin', color: { argb: 'FF2A7A55' } },
    bottom: { style: 'thin', color: { argb: 'FF0A4329' } },
    right: { style: 'thin', color: { argb: 'FF2A7A55' } },
  };

  for (let r = 15; r <= 16; r++) {
    const row = sheet.getRow(r);
    row.height = r === 15 ? 22 : 20;
    for (let c = 1; c <= 13; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: r === 16 && (c === 5 || c === 6) ? 'FF146F47' : 'FF0E5A38' },
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = headerBorder;
    }
  }

  const dataBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FFD5DDD9' } },
    left: { style: 'thin', color: { argb: 'FFD5DDD9' } },
    bottom: { style: 'thin', color: { argb: 'FFD5DDD9' } },
    right: { style: 'thin', color: { argb: 'FFD5DDD9' } },
  };

  for (let i = 0; i < ordered.length; i++) {
    const item = ordered[i];
    const rowIdx = dataStartRow + i;
    const row = sheet.getRow(rowIdx);
    const hasPhoto = Boolean(item.fotoBefore || item.fotoAfter);
    row.height = hasPhoto ? PHOTO_ROW_HEIGHT_PT : 34;

    const lokasiText = item.lokasiDeskripsi?.trim()
      ? `${item.lokasi}\n(${item.lokasiDeskripsi.trim()})`
      : item.lokasi;

    row.getCell(1).value = i + 1;
    row.getCell(2).value = item.namaUser;
    row.getCell(3).value = formatTanggalIndo(item.tanggal);
    row.getCell(4).value = item.deskripsi;
    row.getCell(5).value = item.fotoBefore ? '' : 'Tidak ada foto';
    row.getCell(6).value = item.fotoAfter ? '' : 'Tidak ada foto';
    row.getCell(7).value = item.kategori;
    row.getCell(8).value = lokasiText;
    row.getCell(9).value = item.status;
    row.getCell(10).value = item.pic;
    row.getCell(11).value = item.tanggalRencana ? formatTanggalIndo(item.tanggalRencana) : '-';
    row.getCell(12).value = item.dueDate ? formatTanggalIndo(item.dueDate) : '-';
    row.getCell(13).value = item.keterangan || '-';

    const stripeFill = i % 2 === 1 ? 'FFF7FAF8' : 'FFFFFFFF';

    for (let c = 1; c <= 13; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF14231D' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: stripeFill },
      };
      cell.border = dataBorder;
      cell.alignment = {
        vertical: 'middle',
        horizontal:
          c === 1 ||
          c === 3 ||
          c === 5 ||
          c === 6 ||
          c === 8 ||
          c === 9 ||
          c === 10 ||
          c === 11 ||
          c === 12
            ? 'center'
            : 'left',
        wrapText: true,
      };
    }

    if (!item.fotoBefore) {
      row.getCell(5).font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF7A8B83' } };
    }
    if (!item.fotoAfter) {
      row.getCell(6).font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF7A8B83' } };
    }

    const statusCell = row.getCell(9);
    if (item.status === 'Close') {
      statusCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF15803D' } };
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE7F4EE' } };
    } else {
      statusCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFB45309' } };
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    }

    if (item.fotoBefore) {
      const imgData = await loadImageForExcel(item.fotoBefore);
      if (imgData) {
        const imageId = workbook.addImage({
          base64: imgData.base64,
          extension: imgData.extension,
        });
        const placement = getCenteredImagePlacement(
          4,
          rowIdx - 1,
          imgData.width,
          imgData.height
        );
        sheet.addImage(
          imageId,
          placement as unknown as ExcelJS.ImagePosition
        );
      } else {
        row.getCell(5).value = 'Foto Before tersedia';
      }
    }

    if (item.fotoAfter) {
      const imgData = await loadImageForExcel(item.fotoAfter);
      if (imgData) {
        const imageId = workbook.addImage({
          base64: imgData.base64,
          extension: imgData.extension,
        });
        const placement = getCenteredImagePlacement(
          5,
          rowIdx - 1,
          imgData.width,
          imgData.height
        );
        sheet.addImage(
          imageId,
          placement as unknown as ExcelJS.ImagePosition
        );
      } else {
        row.getCell(6).value = 'Foto After tersedia';
      }
    }
  }

  // Enable Excel auto filter on main table header
  sheet.autoFilter = 'A16:M16';

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const todayStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `Laporan_HSE_RealTime_${todayStamp}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
