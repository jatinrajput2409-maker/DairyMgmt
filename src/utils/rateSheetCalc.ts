import type { SavedRateSheet } from '../types/erp';

export const computeSnfFromFatLr = (fat: number, lr: number) =>
  Number((lr / 4 + 0.21 * fat + 0.36).toFixed(2));

export const fallbackRateFromFatLr = (fat: number, lr: number) => {
  const snf = computeSnfFromFatLr(fat, lr);
  return Number((16 + fat * 6.0 * 0.6 + snf * 2.0 * 0.4).toFixed(2));
};

export const findClosestSheetCell = (
  sheet: SavedRateSheet | undefined,
  fat: number,
  lr: number
) => {
  if (!sheet || sheet.fatRows.length === 0 || sheet.lrColumns.length === 0) {
    const snf = computeSnfFromFatLr(fat, lr);
    return {
      matchedFat: fat,
      matchedLr: lr,
      snf,
      ratePerL: fallbackRateFromFatLr(fat, lr),
    };
  }

  let matchedFat = sheet.fatRows[0];
  let minFatDiff = Math.abs(matchedFat - fat);
  sheet.fatRows.forEach((r) => {
    const d = Math.abs(r - fat);
    if (d < minFatDiff) {
      minFatDiff = d;
      matchedFat = r;
    }
  });

  let matchedLr = sheet.lrColumns[0];
  let minLrDiff = Math.abs(matchedLr - lr);
  sheet.lrColumns.forEach((c) => {
    const d = Math.abs(c - lr);
    if (d < minLrDiff) {
      minLrDiff = d;
      matchedLr = c;
    }
  });

  const key = `${matchedFat.toFixed(1)}-${matchedLr}`;
  const ratePerL = sheet.cellRates[key] ?? fallbackRateFromFatLr(matchedFat, matchedLr);
  const snf = sheet.cellSnf?.[key] ?? computeSnfFromFatLr(matchedFat, matchedLr);
  return { matchedFat, matchedLr, snf, ratePerL };
};

export const findSheetByPerLitrePrice = (
  sheet: SavedRateSheet | undefined,
  targetPrice: number
) => {
  if (!sheet || sheet.fatRows.length === 0 || sheet.lrColumns.length === 0) {
    return { fat: 4.5, lr: 28, snf: computeSnfFromFatLr(4.5, 28), ratePerL: targetPrice, diff: 0 };
  }
  let best = {
    fat: sheet.fatRows[0],
    lr: sheet.lrColumns[0],
    snf: computeSnfFromFatLr(sheet.fatRows[0], sheet.lrColumns[0]),
    ratePerL: targetPrice,
    diff: Infinity,
  };
  sheet.fatRows.forEach((fat) => {
    sheet.lrColumns.forEach((lr) => {
      const key = `${fat.toFixed(1)}-${lr}`;
      const cellRate = sheet.cellRates[key] ?? fallbackRateFromFatLr(fat, lr);
      const diff = Math.abs(cellRate - targetPrice);
      const isBetter =
        diff < best.diff - 0.001 ||
        (Math.abs(diff - best.diff) <= 0.001 && Math.abs(lr - 28) < Math.abs(best.lr - 28));
      if (isBetter) {
        best = {
          fat,
          lr,
          snf: sheet.cellSnf?.[key] ?? computeSnfFromFatLr(fat, lr),
          ratePerL: cellRate,
          diff,
        };
      }
    });
  });
  return best;
};
