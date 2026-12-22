import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  PRINT_PAGE_HEIGHT_PX,
  PRINT_PAGE_WIDTH_PX,
  PRINT_VARIANTS,
  createScoreSheetPdf,
  getPrintPreviewScale,
  renderPrintSheetPages,
} from '../src/print/sheets.js';

describe('Printable Five Dice Score Sheets', () => {
  it('offers standard and large-print layouts in color and black-and-white', () => {
    assert.deepEqual(
      PRINT_VARIANTS.map((variant) => variant.id),
      ['standard-color', 'standard-bw', 'large-color', 'large-bw'],
    );
  });

  it('renders two sides with the correct cards and game columns', () => {
    const standard = renderPrintSheetPages('standard-color');
    assert.equal((standard.match(/<section class="print-sheet-page/g) || []).length, 2);
    assert.equal((standard.match(/sheet-card-standard/g) || []).length, 4);
    assert.match(standard, /Cut here/);
    assert.match(standard, /Game 3/);
    assert.doesNotMatch(standard, /Game 4/);

    const large = renderPrintSheetPages('large-bw');
    assert.equal((large.match(/sheet-card-large/g) || []).length, 2);
    assert.match(large, /Game 6/);
    assert.match(large, /flip on long edge/);
    assert.match(large, /718labs\.github\.io\/five-dice/);
    assert.match(large, /Lower Total/);
    assert.match(large, /GRAND TOTAL/);
  });

  it('wraps each side in a preview frame and scales Letter pages to fit', () => {
    for (const variant of PRINT_VARIANTS) {
      const html = renderPrintSheetPages(variant.id);
      assert.equal((html.match(/print-sheet-preview-frame/g) || []).length, 2);
    }
    assert.equal(PRINT_PAGE_WIDTH_PX, 1056);
    assert.equal(PRINT_PAGE_HEIGHT_PX, 816);
    assert.equal(getPrintPreviewScale(1056), 1);
    assert.equal(getPrintPreviewScale(1400), 1);
    assert.equal(getPrintPreviewScale(528), 0.5);
    assert.ok(Math.abs(getPrintPreviewScale(342) - 342 / 1056) < 1e-9);
    assert.equal(getPrintPreviewScale(0), 1);
    assert.equal(getPrintPreviewScale(Number.NaN), 1);
  });

  it('preview CSS fits the container while print CSS restores exact Letter size', () => {
    const css = readFileSync(new URL('../src/styles/app.css', import.meta.url), 'utf8');
    assert.doesNotMatch(css, /min-width:\s*760px/);
    assert.match(css, /\.print-preview-scroll \{[^}]*overflow:\s*hidden/);
    assert.match(css, /\.print-sheet-preview-frame \{[^}]*aspect-ratio:\s*11 \/ 8\.5/);
    assert.match(css, /\.sheet-table \{[^}]*flex:\s*1 1 auto/);
    assert.match(css, /@media print[\s\S]*\.print-sheet-page \{[^}]*transform:\s*none !important/);
    assert.match(css, /@page \{[^}]*size:\s*letter landscape/);
  });

  it('generates two-page Letter landscape PDFs for every variant', () => {
    for (const variant of PRINT_VARIANTS) {
      const bytes = createScoreSheetPdf(variant.id);
      const text = new TextDecoder().decode(bytes);
      assert.ok(bytes.every((byte) => byte < 128), `${variant.id} should be ASCII-safe`);
      assert.match(text, /^%PDF-1\.4/);
      assert.equal((text.match(/\/Type \/Page /g) || []).length, 2);
      assert.match(text, /\/MediaBox \[0 0 792 612\]/);
      assert.match(text, /Five Dice/);
      assert.match(text, /GRAND TOTAL/);
      assert.match(text, /718labs\.github\.io\/five-dice/);
    }
  });

  it('uses contrasting GRAND TOTAL label colors in color and B&W PDFs', () => {
    const labelColorBeforeGrandTotal = (variantId) => {
      const text = new TextDecoder().decode(createScoreSheetPdf(variantId));
      const index = text.indexOf('(GRAND TOTAL)');
      assert.ok(index > 0);
      return text.slice(Math.max(0, index - 400), index);
    };
    // Color: dark label on the amber band.
    assert.match(labelColorBeforeGrandTotal('standard-color'), /0\.059 0\.090 0\.165 rg/);
    assert.match(labelColorBeforeGrandTotal('large-color'), /0\.059 0\.090 0\.165 rg/);
    // B&W: white label on the dark grey band (regression: was black on grey).
    assert.match(labelColorBeforeGrandTotal('standard-bw'), /1\.000 1\.000 1\.000 rg/);
    assert.match(labelColorBeforeGrandTotal('large-bw'), /1\.000 1\.000 1\.000 rg/);
  });
});
