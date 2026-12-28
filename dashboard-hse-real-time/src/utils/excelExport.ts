import ExcelJS from 'exceljs';
import { formatTanggalIndo, HSEReport } from '../types/hse';
import { compressDataUrl, sortReportsByUploadDate } from './storage';

const EMU_PER_PX = 9525;
const PHOTO_COL_WIDTH = 24; // Excel character units (~173px wide)
const PHOTO_ROW_HEIGHT_PT = 99; // Points (~132px tall)
const PHOTO_CELL_WIDTH_PX = Math.round(PHOTO_COL_WIDTH * 7 + 5);
const PHOTO_CELL_HEIGHT_PX = Math.round(PHOTO_ROW_HEIGHT_PT * (96 / 72));
const MAX_PHOTO_WIDTH_PX = 152;
const MAX_PHOTO_HEIGHT_PX = 114;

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
    views: [{ state: 'frozen', ySplit: 5 }],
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

  // Title Row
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

  // Subtitle / export timestamp row
  const totalCount = ordered.length;
  const openCount = ordered.filter((r) => r.status === 'Open').length;
  const closeCount = ordered.filter((r) => r.status === 'Close').length;
  const pemenuhanRatio = totalCount > 0 ? closeCount / totalCount : 0;
  const pemenuhanText = `${(pemenuhanRatio * 100).toFixed(1)}%`;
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

  sheet.getRow(3).height = 8;

  // Grouped header rows (Row 4 & Row 5) so "Foto (Before dan After)" spans columns E & F cleanly
  sheet.mergeCells('A4:A5');
  sheet.mergeCells('B4:B5');
  sheet.mergeCells('C4:C5');
  sheet.mergeCells('D4:D5');
  sheet.mergeCells('E4:F4');
  sheet.mergeCells('G4:G5');
  sheet.mergeCells('H4:H5');
  sheet.mergeCells('I4:I5');
  sheet.mergeCells('J4:J5');
  sheet.mergeCells('K4:K5');
  sheet.mergeCells('L4:L5');
  sheet.mergeCells('M4:M5');

  sheet.getCell('A4').value = 'No';
  sheet.getCell('B4').value = 'Nama User';
  sheet.getCell('C4').value = 'Tanggal';
  sheet.getCell('D4').value = 'Deskripsi';
  sheet.getCell('E4').value = 'Foto (Before dan After)';
  sheet.getCell('E5').value = 'Before';
  sheet.getCell('F5').value = 'After';
  sheet.getCell('G4').value = 'Kategori';
  sheet.getCell('H4').value = 'Lokasi';
  sheet.getCell('I4').value = 'Status';
  sheet.getCell('J4').value = 'PIC';
  sheet.getCell('K4').value = 'Tanggal Rencana';
  sheet.getCell('L4').value = 'Due Date';
  sheet.getCell('M4').value = 'Keterangan';

  const headerBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FF0A4329' } },
    left: { style: 'thin', color: { argb: 'FF2A7A55' } },
    bottom: { style: 'thin', color: { argb: 'FF0A4329' } },
    right: { style: 'thin', color: { argb: 'FF2A7A55' } },
  };

  for (let r = 4; r <= 5; r++) {
    const row = sheet.getRow(r);
    row.height = r === 4 ? 22 : 20;
    for (let c = 1; c <= 13; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: r === 5 && (c === 5 || c === 6) ? 'FF146F47' : 'FF0E5A38' },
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
    const rowIdx = 6 + i;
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

    // Muted italic text when no photo
    if (!item.fotoBefore) {
      row.getCell(5).font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF7A8B83' } };
    }
    if (!item.fotoAfter) {
      row.getCell(6).font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF7A8B83' } };
    }

    // Semantic status styling
    const statusCell = row.getCell(9);
    if (item.status === 'Close') {
      statusCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF15803D' } };
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE7F4EE' } };
    } else {
      statusCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFB45309' } };
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    }

    // Embed actual Before photo centered inside column E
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

    // Embed actual After photo centered inside column F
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

  // Summary / % Pemenuhan section below the data table with live Excel formulas
  const dataStartRow = 6;
  const dataEndRow = 5 + ordered.length;
  const summaryStartRow = dataEndRow + 2;

  sheet.getRow(dataEndRow + 1).height = 12;

  sheet.mergeCells(`H${summaryStartRow}:J${summaryStartRow}`);
  const summaryTitle = sheet.getCell(`H${summaryStartRow}`);
  summaryTitle.value = 'RINGKASAN PEMENUHAN HSE';
  summaryTitle.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  summaryTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0E5A38' } };
  summaryTitle.alignment = { vertical: 'middle', horizontal: 'center' };
  summaryTitle.border = headerBorder;
  sheet.getRow(summaryStartRow).height = 22;

  const summaryRows: Array<{
    label: string;
    formula: string;
    result: number;
    numFmt: string;
    bgColor: string;
    textColor: string;
    bold?: boolean;
  }> = [
    {
      label: 'Total Temuan',
      formula: totalCount > 0 ? `COUNTA(A${dataStartRow}:A${dataEndRow})` : '0',
      result: totalCount,
      numFmt: '#,##0',
      bgColor: 'FFFFFFFF',
      textColor: 'FF14231D',
    },
    {
      label: 'Status Open',
      formula: totalCount > 0 ? `COUNTIF(I${dataStartRow}:I${dataEndRow},"Open")` : '0',
      result: openCount,
      numFmt: '#,##0',
      bgColor: 'FFFEF9C3',
      textColor: 'FF854D0E',
    },
    {
      label: 'Status Close',
      formula: totalCount > 0 ? `COUNTIF(I${dataStartRow}:I${dataEndRow},"Close")` : '0',
      result: closeCount,
      numFmt: '#,##0',
      bgColor: 'FFDCFCE7',
      textColor: 'FF166534',
    },
    {
      label: '% Pemenuhan',
      formula:
        totalCount > 0
          ? `IF(J${summaryStartRow + 1}=0,0,J${summaryStartRow + 3}/J${summaryStartRow + 1})`
          : '0',
      result: pemenuhanRatio,
      numFmt: '0.0%',
      bgColor: 'FFE7F4EE',
      textColor: 'FF0E5A38',
      bold: true,
    },
  ];

  summaryRows.forEach((entry, idx) => {
    const r = summaryStartRow + 1 + idx;
    sheet.mergeCells(`H${r}:I${r}`);
    const labelCell = sheet.getCell(`H${r}`);
    labelCell.value = entry.label;
    labelCell.font = {
      name: 'Calibri',
      size: 10,
      bold: entry.bold ?? false,
      color: { argb: entry.textColor },
    };
    labelCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: entry.bgColor } };
    labelCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    labelCell.border = dataBorder;
    sheet.getCell(`I${r}`).border = dataBorder;

    const valCell = sheet.getCell(`J${r}`);
    valCell.value = { formula: entry.formula, result: entry.result };
    valCell.numFmt = entry.numFmt;
    valCell.font = {
      name: 'Calibri',
      size: 10,
      bold: true,
      color: { argb: entry.textColor },
    };
    valCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: entry.bgColor } };
    valCell.alignment = { vertical: 'middle', horizontal: 'center' };
    valCell.border = dataBorder;
    sheet.getRow(r).height = 22;
  });

  // Enable Excel auto filter on header
  sheet.autoFilter = 'A5:M5';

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
