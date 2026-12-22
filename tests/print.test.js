import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  ALL_PRINT_VARIANTS,
  MULTIPLAYER_PLAYER_COUNTS,
  MULTIPLAYER_PRINT_VARIANTS,
  PRINT_PAGE_HEIGHT_PX,
  PRINT_PAGE_WIDTH_PX,
  PRINT_SHEET_METRICS,
  PRINT_VARIANTS,
  createScoreSheetPdf,
  getMultiplayerPrintVariant,
  getPrintPreviewFrameHeight,
  getPrintPreviewScale,
  getPrintVariant,
  normalizeMultiplayerPlayerCount,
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

  it('offers multiplayer sheets for 2-6 players in color and black-and-white', () => {
    assert.deepEqual(MULTIPLAYER_PLAYER_COUNTS, [2, 3, 4, 5, 6]);
    assert.equal(MULTIPLAYER_PRINT_VARIANTS.length, 10);
    assert.equal(ALL_PRINT_VARIANTS.length, 14);
    for (const count of MULTIPLAYER_PLAYER_COUNTS) {
      for (const color of [true, false]) {
        const variant = getMultiplayerPrintVariant(count, color);
        assert.equal(variant.layout, 'multiplayer');
        assert.equal(variant.playerCount, count);
        assert.equal(variant.color, color);
        assert.deepEqual(getPrintVariant(variant.id), variant);
        assert.match(
          variant.filename,
          new RegExp(`^five-dice-score-sheets-multiplayer-${count}-players-${color ? 'color' : 'black-white'}\\.pdf$`),
        );
      }
    }
  });

  it('normalizes invalid multiplayer player counts safely', () => {
    assert.equal(normalizeMultiplayerPlayerCount(2), 2);
    assert.equal(normalizeMultiplayerPlayerCount('4'), 4);
    assert.equal(normalizeMultiplayerPlayerCount(1), 2);
    assert.equal(normalizeMultiplayerPlayerCount(99), 6);
    assert.equal(normalizeMultiplayerPlayerCount('nope'), 6);
    assert.equal(normalizeMultiplayerPlayerCount(undefined), 6);
    assert.equal(getMultiplayerPrintVariant(0, true).playerCount, 2);
    assert.equal(getMultiplayerPrintVariant(100, false).playerCount, 6);
  });

  it('renders one multiplayer game per side with named player columns', () => {
    for (const count of MULTIPLAYER_PLAYER_COUNTS) {
      const html = renderPrintSheetPages(getMultiplayerPrintVariant(count, true).id);
      assert.equal((html.match(/<section class="print-sheet-page/g) || []).length, 2);
      assert.equal((html.match(/sheet-card-multiplayer/g) || []).length, 2);
      assert.equal((html.match(/sheet-player-head/g) || []).length, count * 2);
      assert.match(html, new RegExp(`data-player-count="${count}"`));
      assert.match(html, /Player 1/);
      assert.match(html, new RegExp(`Player ${count}`));
      assert.doesNotMatch(html, new RegExp(`Player ${count + 1}`));
      assert.match(html, /First player/);
      assert.match(html, /Winner/);
      assert.match(html, /Date/);
      assert.match(html, /Upper Bonus/);
      assert.match(html, /Five Dice Bonus/);
      assert.match(html, /GRAND TOTAL/);
      assert.match(html, /second game on the back/);
    }
  });

  it('wraps each side in a preview frame and scales Letter pages to fit', () => {
    for (const variant of ALL_PRINT_VARIANTS) {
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
    // Frame height rounds up: fractional scaled heights must not clip
    // the footer/instruction at desktop or phone widths.
    assert.equal(getPrintPreviewFrameHeight(1056), 816);
    assert.equal(getPrintPreviewFrameHeight(528), 408);
    assert.equal(getPrintPreviewFrameHeight(390), 302);
    assert.equal(getPrintPreviewFrameHeight(342), 265);
    for (const width of [320, 342, 390, 640, 900, 1056]) {
      assert.ok(getPrintPreviewFrameHeight(width) >= PRINT_PAGE_HEIGHT_PX * getPrintPreviewScale(width));
    }
  });

  it('preview CSS fits the container while print CSS restores exact Letter size', () => {
    const css = readFileSync(new URL('../src/styles/app.css', import.meta.url), 'utf8');
    assert.doesNotMatch(css, /min-width:\s*760px/);
    assert.match(css, /\.print-preview-scroll \{[^}]*overflow:\s*hidden/);
    assert.match(css, /\.print-sheet-preview-frame \{[^}]*aspect-ratio:\s*11 \/ 8\.5/);
    assert.match(css, /\.sheet-table \{[^}]*flex:\s*1 1 0/);
    assert.match(css, /\.sheet-table \{[^}]*height:\s*0/);
    assert.match(css, /\.sheet-row \{[^}]*height:\s*calc\(100% \/ 21\)/);
    assert.match(css, /@media print[\s\S]*\.print-sheet-page \{[^}]*transform:\s*none !important/);
    assert.match(css, /@page \{[^}]*size:\s*letter landscape/);
    // Row labels/hints need comfortable breathing room, and the card
    // inset aligns table/footer with the header content.
    assert.match(css, /\.sheet-table th,\s*\.sheet-table td \{[^}]*padding:\s*1\.7pt 7pt/);
    assert.match(css, /\.sheet-card \{[^}]*padding:\s*0 0\.19in 0\.04in/);
    assert.match(css, /\.sheet-row-hint \{[^}]*margin-top:\s*1\.2pt/);
    assert.match(css, /\.sheet-card-header \{[^}]*min-height:\s*0\.54in/);
    assert.match(css, /\.print-sheet-page \{[^}]*padding:\s*0\.25in 0\.25in 0\.33in/);
  });

  it('browser sheet rows fit the fixed Letter card without clipping totals', () => {
    const css = readFileSync(new URL('../src/styles/app.css', import.meta.url), 'utf8');
    const number = (pattern) => {
      const match = css.match(pattern);
      assert.ok(match, `missing CSS pattern ${pattern}`);
      return Number(match[1]);
    };
    const pt = 96 / 72;
    const cellPaddingY = number(/\.sheet-table th,\s*\.sheet-table td \{[^}]*padding:\s*([0-9.]+)pt/) * pt;
    const hintMargin = number(/\.sheet-row-hint \{[^}]*margin-top:\s*([0-9.]+)pt/) * pt;
    const pageContentHeight = (8.5 - 0.25 - 0.33) * 96;
    const footerHeight = 0.025 * 96 + 7 * pt * 1.15;
    const cardChrome = 2.4 + footerHeight + 0.04 * 96;
    const layouts = [
      { name: 'standard', header: 0.52 * 96, tableHead: 0.24 * 96, label: 8.8 * pt, hint: 6.1 * pt },
      { name: 'large', header: 0.54 * 96, tableHead: 0.24 * 96, label: 9.6 * pt, hint: 6.8 * pt },
      { name: 'multiplayer', header: 0.54 * 96, tableHead: 0.36 * 96, label: 9.6 * pt, hint: 6.8 * pt },
    ];
    for (const layout of layouts) {
      const availableRow = (pageContentHeight - cardChrome - layout.header - layout.tableHead) / 21;
      const minRow = cellPaddingY * 2 + layout.label + hintMargin + layout.hint;
      assert.ok(
        availableRow - minRow >= 2.5,
        `${layout.name} preview row slack ${(availableRow - minRow).toFixed(2)}px`,
      );
    }
    assert.match(css, /\.sheet-row-label,\s*\.sheet-row-hint \{[^}]*white-space:\s*nowrap/);
  });

  it('print intro copy does not repeat the two-sides wording', () => {
    const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
    assert.doesNotMatch(app, /US Letter landscape, two sides/);
    assert.doesNotMatch(app, /Two sides/);
    assert.match(app, /US Letter landscape\. \$\{escapeHtml\(selectedDescription\)\}/);
    assert.match(app, /Two cards per side, twelve games per sheet\./);
    assert.match(app, /One card per side, six games per card\./);
    assert.match(app, /second game on the back\./);
  });

  it('category rows keep at least 3pt breathing room around label and hint', () => {
    const m = PRINT_SHEET_METRICS;
    const cardHeight = 612 - m.cardBottom - m.pageMargin;
    // Helvetica cap height ~0.72em, descender ~0.21em.
    for (const layout of ['standard', 'large', 'multiplayer']) {
      const rowHeight = (cardHeight - m.headerHeight[layout] - m.footerHeight - m.headerRowHeight[layout]) / 21;
      const topGap = m.labelBaselineFromTop[layout] - m.labelSize[layout] * 0.72;
      const bottomGap = m.hintBaselineFromBottom[layout] - m.hintSize[layout] * 0.21;
      const labelHintGap = rowHeight
        - m.labelBaselineFromTop[layout]
        - m.hintBaselineFromBottom[layout]
        - m.labelSize[layout] * 0.21
        - m.hintSize[layout] * 0.72;
      assert.ok(rowHeight >= 23.2, `${layout} row height ${rowHeight}`);
      assert.ok(topGap >= 3, `${layout} top gap ${topGap}`);
      assert.ok(bottomGap >= 3, `${layout} bottom gap ${bottomGap}`);
      assert.ok(labelHintGap >= 1.4, `${layout} label/hint gap ${labelHintGap}`);
    }
  });

  it('generates two-page Letter landscape PDFs for every variant', () => {
    for (const variant of ALL_PRINT_VARIANTS) {
      const bytes = createScoreSheetPdf(variant.id);
      const text = new TextDecoder().decode(bytes);
      assert.ok(bytes.every((byte) => byte < 128), `${variant.id} should be ASCII-safe`);
      assert.match(text, /^%PDF-1\.4/);
      assert.equal((text.match(/\/Type \/Page /g) || []).length, 2);
      assert.match(text, /\/MediaBox \[0 0 792 612\]/);
      assert.match(text, /Five Dice/);
      assert.match(text, /GRAND TOTAL/);
      assert.match(text, /718labs\.github\.io\/five-dice/);
      assert.match(text, new RegExp(`/Title \\(Five Dice Score Sheets - ${variant.shortTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)`));
      if (variant.layout === 'multiplayer') {
        assert.match(text, /MULTIPLAYER SCORECARD/);
        assert.match(text, /First player/);
        assert.match(text, /Winner/);
        assert.match(text, new RegExp(`Player ${variant.playerCount}`));
        assert.doesNotMatch(text, new RegExp(`Player ${variant.playerCount + 1}`));
      }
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
    assert.match(labelColorBeforeGrandTotal('multiplayer-2-color'), /0\.059 0\.090 0\.165 rg/);
    assert.match(labelColorBeforeGrandTotal('multiplayer-6-bw'), /1\.000 1\.000 1\.000 rg/);
  });
});


describe('Static printable PDF files', () => {
  it('ships a generated PDF file for every print variant', () => {
    for (const variant of ALL_PRINT_VARIANTS) {
      const fileBytes = readFileSync(new URL(`../public/print/${variant.filename}`, import.meta.url));
      assert.deepEqual(fileBytes, Buffer.from(createScoreSheetPdf(variant.id)), variant.filename);
    }
  });
});
