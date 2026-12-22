import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  PRINT_VARIANTS,
  createScoreSheetPdf,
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
});
