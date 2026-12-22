/**
 * Five Dice printable score sheets.
 * The same variant definitions drive the browser print view and the
 * dependency-free PDF generator used for downloads.
 */

export const PRINT_VARIANTS = Object.freeze([
  {
    id: 'standard-color',
    layout: 'standard',
    color: true,
    title: 'Standard — Color',
    shortTitle: 'Standard Color',
    description: 'Two cards per side, three games per card. Cut on the center line.',
    filename: 'five-dice-score-sheets-standard-color.pdf',
  },
  {
    id: 'standard-bw',
    layout: 'standard',
    color: false,
    title: 'Standard — Black & White',
    shortTitle: 'Standard B&W',
    description: 'Printer-friendly two-card sheet with three games per card.',
    filename: 'five-dice-score-sheets-standard-black-white.pdf',
  },
  {
    id: 'large-color',
    layout: 'large',
    color: true,
    title: 'Large Print — Color',
    shortTitle: 'Large Print Color',
    description: 'One roomy card per side with six game columns.',
    filename: 'five-dice-score-sheets-large-print-color.pdf',
  },
  {
    id: 'large-bw',
    layout: 'large',
    color: false,
    title: 'Large Print — Black & White',
    shortTitle: 'Large Print B&W',
    description: 'Printer-friendly large boxes and six game columns.',
    filename: 'five-dice-score-sheets-large-print-black-white.pdf',
  },
]);

export const MULTIPLAYER_PLAYER_COUNTS = Object.freeze([2, 3, 4, 5, 6]);

export function normalizeMultiplayerPlayerCount(value) {
  const count = Number.parseInt(value, 10);
  if (!Number.isFinite(count)) return 6;
  return Math.min(6, Math.max(2, count));
}

export function getMultiplayerPrintVariant(playerCount, color = true) {
  const count = normalizeMultiplayerPlayerCount(playerCount);
  const isColor = Boolean(color);
  return {
    id: `multiplayer-${count}-${isColor ? 'color' : 'bw'}`,
    layout: 'multiplayer',
    color: isColor,
    playerCount: count,
    title: `Multiplayer ${count} Players — ${isColor ? 'Color' : 'Black & White'}`,
    shortTitle: `Multiplayer ${count} Players ${isColor ? 'Color' : 'B&W'}`,
    description: `One ${count}-player game per side, with a named column for each player.`,
    filename: `five-dice-score-sheets-multiplayer-${count}-players-${isColor ? 'color' : 'black-white'}.pdf`,
  };
}

export const MULTIPLAYER_PRINT_VARIANTS = Object.freeze(
  MULTIPLAYER_PLAYER_COUNTS.flatMap((count) => [
    getMultiplayerPrintVariant(count, true),
    getMultiplayerPrintVariant(count, false),
  ]),
);

export const ALL_PRINT_VARIANTS = Object.freeze([
  ...PRINT_VARIANTS,
  ...MULTIPLAYER_PRINT_VARIANTS,
]);

export function getPrintVariant(id) {
  return ALL_PRINT_VARIANTS.find((variant) => variant.id === id) || PRINT_VARIANTS[0];
}

// US Letter landscape at CSS pixels (11in x 8.5in at 96dpi). The screen
// preview scales this exact page down to its container; print/PDF output
// stays at full Letter size.
export const PRINT_PAGE_WIDTH_PX = 1056;
export const PRINT_PAGE_HEIGHT_PX = 816;

export function getPrintPreviewScale(containerWidth) {
  const width = Number(containerWidth);
  if (!Number.isFinite(width) || width <= 0) return 1;
  return Math.min(1, width / PRINT_PAGE_WIDTH_PX);
}

// Round up so sub-pixel scaling can never shave the sheet footer or
// instruction line off the bottom of the overflow-hidden preview frame.
export function getPrintPreviewFrameHeight(containerWidth) {
  return Math.ceil(PRINT_PAGE_HEIGHT_PX * getPrintPreviewScale(containerWidth));
}

// Shared PDF/browser sheet geometry, in points. The second padding pass
// trims the dark header, player header, footer, and page margins so each
// category row gains real breathing room around the label/hint pair
// instead of merely clearing the row rules.
export const PRINT_SHEET_METRICS = Object.freeze({
  pageMargin: 18,
  cardBottom: 24,
  cardInset: 14,
  footerHeight: 14,
  headerHeight: Object.freeze({ standard: 38, large: 40, multiplayer: 40 }),
  headerRowHeight: Object.freeze({ standard: 17, large: 18, multiplayer: 27 }),
  labelSize: Object.freeze({ standard: 8.8, large: 9.6, multiplayer: 9.6 }),
  hintSize: Object.freeze({ standard: 6.1, large: 6.8, multiplayer: 6.8 }),
  labelBaselineFromTop: Object.freeze({ standard: 9.5, large: 10.3, multiplayer: 10.1 }),
  hintBaselineFromBottom: Object.freeze({ standard: 4.5, large: 4.8, multiplayer: 4.6 }),
});

const ROWS = [
  { type: 'section', label: 'UPPER SECTION', hint: 'Add matching dice' },
  { label: 'Ones', hint: 'Count x 1' },
  { label: 'Twos', hint: 'Count x 2' },
  { label: 'Threes', hint: 'Count x 3' },
  { label: 'Fours', hint: 'Count x 4' },
  { label: 'Fives', hint: 'Count x 5' },
  { label: 'Sixes', hint: 'Count x 6' },
  { type: 'total', label: 'Upper Subtotal', hint: 'Ones through Sixes' },
  { type: 'bonus', label: 'Upper Bonus', hint: '35 if subtotal is 63+' },
  { type: 'total', label: 'Upper Total', hint: 'Subtotal + bonus' },
  { type: 'section', label: 'LOWER SECTION', hint: 'Combinations' },
  { label: 'Three of a Kind', hint: '3 match: sum all dice' },
  { label: 'Four of a Kind', hint: '4 match: sum all dice' },
  { label: 'Full House', hint: '3 + 2 match: 25' },
  { label: 'Small Straight', hint: 'Run of 4: 30' },
  { label: 'Large Straight', hint: 'Run of 5: 40' },
  { label: 'Five Dice', hint: 'All 5 match: 50' },
  { label: 'Chance', hint: 'Any dice: sum all dice' },
  { type: 'tally', label: 'Five Dice Bonus', hint: 'Tally each extra: +100' },
  { type: 'total', label: 'Lower Total', hint: 'Lower + bonus' },
  { type: 'grand', label: 'GRAND TOTAL', hint: 'Upper + Lower' },
];

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderSheetCard(layout, sideLabel, playerCount = 6) {
  const isMultiplayer = layout === 'multiplayer';
  const columns = isMultiplayer
    ? normalizeMultiplayerPlayerCount(playerCount)
    : layout === 'large' ? 6 : 3;
  const columnHeaders = Array.from(
    { length: columns },
    (_, index) => isMultiplayer
      ? `<th class="sheet-player-head"><span><i aria-hidden="true"></i>Player ${index + 1}</span><b aria-hidden="true"></b></th>`
      : `<th class="sheet-game-head">Game ${index + 1}</th>`,
  ).join('');
  const rows = ROWS.map((row) => {
    const cells = Array.from({ length: columns }, () => {
      if (row.type === 'section') return '<td class="sheet-section-cell"></td>';
      if (row.type === 'tally') {
        return '<td class="sheet-write-cell sheet-tally-cell"><span></span><span></span><span></span><span></span></td>';
      }
      return '<td class="sheet-write-cell"></td>';
    }).join('');
    return `
      <tr class="sheet-row sheet-row-${row.type || 'category'}">
        <th scope="row">
          <span class="sheet-row-label">${escapeHtml(row.label)}</span>
          <span class="sheet-row-hint">${escapeHtml(row.hint)}</span>
        </th>
        ${cells}
      </tr>`;
  }).join('');
  const categoryWidth = isMultiplayer
    ? columns <= 3 ? 28 : columns === 4 ? 25 : 22
    : null;
  const headerFields = isMultiplayer
    ? `<span>Date <b></b></span><span>First player <b></b></span><span>Winner <b></b></span>`
    : `<span>Name <b></b></span><span>Date <b></b></span>`;

  return `
    <article class="sheet-card sheet-card-${layout}" ${isMultiplayer ? `data-player-count="${columns}"` : ''} aria-label="Five Dice ${isMultiplayer ? `${columns}-player multiplayer ` : ''}scorecard ${sideLabel}">
      <header class="sheet-card-header">
        <div class="sheet-brand">
          <span class="sheet-dice-mark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
          <span>
            <strong>Five Dice</strong>
            <small>${isMultiplayer ? 'Multiplayer Scorecard' : 'Scorecard'}</small>
          </span>
        </div>
        <div class="sheet-player-fields ${isMultiplayer ? 'sheet-multiplayer-fields' : ''}">
          ${headerFields}
        </div>
      </header>
      <table class="sheet-table">
        <thead>
          <tr>
            <th class="sheet-category-head" ${categoryWidth ? `style="width:${categoryWidth}%"` : ''}>Category</th>
            ${columnHeaders}
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <footer class="sheet-card-footer">
        <span>Upper bonus: 35 at 63+. Extra Five Dice: +100 each.${isMultiplayer ? ' Circle the first player in the column header.' : ''}</span>
        <span>718labs.github.io/five-dice</span>
      </footer>
    </article>`;
}

/**
 * Renders the two printable sides for one variant. The surrounding app hides
 * everything except these pages when printing.
 */
export function renderPrintSheetPages(variantId) {
  const variant = getPrintVariant(variantId);
  const colorClass = variant.color ? 'sheet-color' : 'sheet-bw';
  const sides = ['Side A', 'Side B'].map((sideLabel) => {
    const cards = variant.layout === 'multiplayer'
      ? renderSheetCard('multiplayer', sideLabel, variant.playerCount)
      : variant.layout === 'large'
        ? renderSheetCard('large', sideLabel)
        : `${renderSheetCard('standard', `${sideLabel} left`)}
         <div class="sheet-cut-line" aria-hidden="true"><span>Cut here</span></div>
         ${renderSheetCard('standard', `${sideLabel} right`)}`;
    return `
      <div class="print-sheet-preview-frame">
        <section class="print-sheet-page ${colorClass} print-sheet-${variant.layout}" aria-label="${escapeHtml(variant.title)} ${sideLabel}">
          <div class="print-sheet-cards">${cards}</div>
          <p class="print-sheet-instruction">
            ${sideLabel} · Print double-sided, flip on long edge.
            ${variant.layout === 'standard'
              ? 'Cut on the dashed center line after printing.'
              : variant.layout === 'multiplayer'
                ? `One ${variant.playerCount}-player game per side; second game on the back.`
                : 'One card per side; six games per card.'}
          </p>
        </section>
      </div>`;
  }).join('');

  return `<div class="print-sheet-pages" data-print-variant="${variant.id}">${sides}</div>`;
}

/* ------------------------------------------------------------------ */
/* PDF generation                                                      */
/* ------------------------------------------------------------------ */

const PAGE_WIDTH = 792; // US Letter landscape, points
const PAGE_HEIGHT = 612;

function pdfEscape(value) {
  return String(value).replaceAll('\\', '\\\\').replaceAll('(', '\\(').replaceAll(')', '\\)');
}

function colorCommand(rgb, stroke = false) {
  return `${rgb.map((value) => (value / 255).toFixed(3)).join(' ')} ${stroke ? 'RG' : 'rg'}`;
}

function palette(color) {
  return color
    ? {
        navy: [15, 23, 42],
        emerald: [5, 150, 105],
        emeraldLight: [209, 250, 229],
        amber: [245, 158, 11],
        amberLight: [254, 243, 199],
        slate: [71, 85, 105],
        line: [148, 163, 184],
        pale: [248, 250, 252],
        white: [255, 255, 255],
        black: [15, 23, 42],
        grandText: [15, 23, 42],
        grandHint: [71, 85, 105],
      }
    : {
        navy: [0, 0, 0],
        emerald: [55, 55, 55],
        emeraldLight: [232, 232, 232],
        amber: [80, 80, 80],
        amberLight: [238, 238, 238],
        slate: [70, 70, 70],
        line: [120, 120, 120],
        pale: [247, 247, 247],
        white: [255, 255, 255],
        black: [0, 0, 0],
        // The B&W grand-total band is dark grey, so its label/hint are white.
        grandText: [255, 255, 255],
        grandHint: [235, 235, 235],
      };
}

function roundedRect(commands, x, y, width, height, radius, fill, stroke) {
  const r = Math.min(radius, width / 2, height / 2);
  const k = r * 0.5523;
  commands.push(
    `${x + r} ${y} m`,
    `${x + width - r} ${y} l`,
    `${x + width - r + k} ${y} ${x + width} ${y + r - k} ${x + width} ${y + r} c`,
    `${x + width} ${y + height - r} l`,
    `${x + width} ${y + height - r + k} ${x + width - r + k} ${y + height} ${x + width - r} ${y + height} c`,
    `${x + r} ${y + height} l`,
    `${x + r - k} ${y + height} ${x} ${y + height - r + k} ${x} ${y + height - r} c`,
    `${x} ${y + r} l`,
    `${x} ${y + r - k} ${x + r - k} ${y} ${x + r} ${y} c`,
    'h',
  );
  if (fill && stroke) commands.push('B');
  else if (fill) commands.push('f');
  else if (stroke) commands.push('S');
}

function rect(commands, x, y, width, height, fill = true, stroke = false) {
  commands.push(`${x} ${y} ${width} ${height} re`);
  if (fill && stroke) commands.push('B');
  else if (fill) commands.push('f');
  else if (stroke) commands.push('S');
}

function line(commands, x1, y1, x2, y2) {
  commands.push(`${x1} ${y1} m ${x2} ${y2} l S`);
}

function circle(commands, cx, cy, radius, fill = true) {
  const k = radius * 0.5523;
  commands.push(
    `${cx + radius} ${cy} m`,
    `${cx + radius} ${cy + k} ${cx + k} ${cy + radius} ${cx} ${cy + radius} c`,
    `${cx - k} ${cy + radius} ${cx - radius} ${cy + k} ${cx - radius} ${cy} c`,
    `${cx - radius} ${cy - k} ${cx - k} ${cy - radius} ${cx} ${cy - radius} c`,
    `${cx + k} ${cy - radius} ${cx + radius} ${cy - k} ${cx + radius} ${cy} c`,
    'h',
    fill ? 'f' : 'S',
  );
}

function text(commands, value, x, y, size, font = 'F1', align = 'left') {
  const estimatedWidth = String(value).length * size * (font === 'F2' ? 0.58 : 0.52);
  const startX = align === 'center' ? x - estimatedWidth / 2 : align === 'right' ? x - estimatedWidth : x;
  commands.push(
    'BT',
    `/${font} ${size} Tf`,
    `${startX.toFixed(2)} ${y.toFixed(2)} Td`,
    `(${pdfEscape(value)}) Tj`,
    'ET',
  );
}

function drawDieMark(commands, x, y, size, colors) {
  commands.push(colorCommand(colors.white), colorCommand(colors.line, true), '0.7 w');
  roundedRect(commands, x, y, size, size, 6, true, true);
  const points = [
    [0.28, 0.72, colors.emerald],
    [0.72, 0.72, colors.amber],
    [0.5, 0.5, colors.navy],
    [0.28, 0.28, colors.amber],
    [0.72, 0.28, colors.emerald],
  ];
  for (const [px, py, fill] of points) {
    commands.push(colorCommand(fill));
    circle(commands, x + size * px, y + size * py, Math.max(2.2, size * 0.075));
  }
}

function drawCard(commands, { x, y, width, height, layout, colors, playerCount = 6 }) {
  const isMultiplayer = layout === 'multiplayer';
  const columns = isMultiplayer
    ? normalizeMultiplayerPlayerCount(playerCount)
    : layout === 'large' ? 6 : 3;
  const labelWidth = isMultiplayer
    ? columns <= 3 ? 205 : columns === 4 ? 185 : 165
    : layout === 'large' ? 218 : 148;
  // One shared card inset aligns the table and footer with the header
  // content, so the white space around the table reads as padding.
  const cardInset = PRINT_SHEET_METRICS.cardInset;
  const tableX = x + cardInset;
  const tableWidth = width - cardInset * 2;
  const gameWidth = (tableWidth - labelWidth) / columns;
  const headerHeight = PRINT_SHEET_METRICS.headerHeight[layout];
  const footerHeight = PRINT_SHEET_METRICS.footerHeight;
  const tableTop = y + height - headerHeight;
  const tableBottom = y + footerHeight;
  const headerRowHeight = PRINT_SHEET_METRICS.headerRowHeight[layout];
  const rowHeight = (tableTop - headerRowHeight - tableBottom) / ROWS.length;

  commands.push(colorCommand(colors.white), colorCommand(colors.line, true), '1 w');
  roundedRect(commands, x, y, width, height, 14, true, true);

  // Header band, clipped visually by drawing it inside the rounded card.
  commands.push(colorCommand(colors.navy));
  roundedRect(commands, x + 1, y + height - headerHeight, width - 2, headerHeight - 1, 13, true, false);
  rect(commands, x + 1, y + height - headerHeight, width - 2, 12, true, false);
  drawDieMark(commands, x + cardInset, y + height - headerHeight + 6, headerHeight - 12, colors);
  commands.push(colorCommand(colors.white));
  const brandX = x + cardInset + headerHeight - 4;
  text(commands, 'Five Dice', brandX, y + height - (layout === 'large' || isMultiplayer ? 19 : 18), layout === 'large' || isMultiplayer ? 18 : 17, 'F2');
  text(commands, isMultiplayer ? 'MULTIPLAYER SCORECARD' : 'SCORECARD', brandX + 1, y + height - (layout === 'large' || isMultiplayer ? 31 : 29), isMultiplayer ? 6.5 : 7, 'F2');

  const fieldY = y + height - (layout === 'large' || isMultiplayer ? 23 : 22);
  commands.push(colorCommand(colors.white));
  if (isMultiplayer) {
    const fields = [
      { label: 'Date', x: x + width - 442, lineWidth: 72 },
      { label: 'First player', x: x + width - 304, lineWidth: 72 },
      { label: 'Winner', x: x + width - 157, lineWidth: 78 },
    ];
    for (const field of fields) {
      text(commands, field.label, field.x, fieldY, 8.5, 'F2');
      const labelWidthEstimate = field.label.length * 5;
      commands.push(colorCommand(colors.white, true), '0.8 w');
      line(
        commands,
        field.x + labelWidthEstimate + 5,
        fieldY - 2,
        field.x + labelWidthEstimate + 5 + field.lineWidth,
        fieldY - 2,
      );
      commands.push(colorCommand(colors.white));
    }
  } else {
    const nameX = x + width - (layout === 'large' ? 330 : 190);
    const dateX = x + width - (layout === 'large' ? 150 : 92);
    text(commands, 'Name', nameX, fieldY, 9, 'F2');
    text(commands, 'Date', dateX, fieldY, 9, 'F2');
    commands.push(colorCommand(colors.white, true), '0.8 w');
    line(commands, nameX + 34, fieldY - 2, dateX - 12, fieldY - 2);
    line(commands, dateX + 30, fieldY - 2, x + width - cardInset, fieldY - 2);
  }

  // Table header.
  commands.push(colorCommand(colors.emeraldLight));
  rect(commands, tableX, tableTop - headerRowHeight, tableWidth, headerRowHeight, true, false);
  commands.push(colorCommand(colors.black));
  text(
    commands,
    'Category',
    tableX + 9,
    tableTop - (isMultiplayer ? 17 : layout === 'large' ? 12.5 : 12),
    layout === 'large' || isMultiplayer ? 10 : 9,
    'F2',
  );
  for (let column = 0; column < columns; column += 1) {
    const cellX = tableX + labelWidth + gameWidth * column;
    const cx = cellX + gameWidth / 2;
    if (isMultiplayer) {
      // Small circle to mark the first player, then the name writing line.
      commands.push(colorCommand(colors.slate, true), '0.8 w');
      circle(commands, cellX + 13, tableTop - 9, 4.2, false);
      commands.push(colorCommand(colors.black));
      text(commands, `Player ${column + 1}`, cx + 5, tableTop - 12, 9.2, 'F2', 'center');
      commands.push(colorCommand(colors.slate, true), '0.7 w');
      line(commands, cellX + 10, tableTop - 21.5, cellX + gameWidth - 10, tableTop - 21.5);
      commands.push(colorCommand(colors.black));
    } else {
      text(commands, `Game ${column + 1}`, cx, tableTop - (layout === 'large' ? 12.5 : 12), layout === 'large' ? 9.6 : 8.8, 'F2', 'center');
    }
  }

  ROWS.forEach((row, rowIndex) => {
    const rowTop = tableTop - headerRowHeight - rowHeight * rowIndex;
    const rowY = rowTop - rowHeight;
    let fill = rowIndex % 2 ? colors.pale : colors.white;
    if (row.type === 'section') fill = colors.navy;
    if (row.type === 'bonus' || row.type === 'tally') fill = colors.amberLight;
    if (row.type === 'total') fill = colors.emeraldLight;
    if (row.type === 'grand') fill = colors.amber;
    commands.push(colorCommand(fill));
    rect(commands, tableX, rowY, tableWidth, rowHeight, true, false);

    const labelColor = row.type === 'section'
      ? colors.white
      : row.type === 'grand'
        ? colors.grandText
        : colors.black;
    const hintColor = row.type === 'section'
      ? colors.white
      : row.type === 'grand'
        ? colors.grandHint
        : colors.slate;
    commands.push(colorCommand(labelColor));
    // Breathing room by construction: ~3.2pt above the label cap height,
    // ~3.2pt below the hint descenders, and a visible gap between the
    // label descenders and the hint cap height.
    const labelSize = PRINT_SHEET_METRICS.labelSize[layout];
    const labelY = rowY + rowHeight - PRINT_SHEET_METRICS.labelBaselineFromTop[layout];
    text(commands, row.label, tableX + 9, labelY, row.type === 'grand' ? labelSize + 0.4 : labelSize, 'F2');
    commands.push(colorCommand(hintColor));
    const hintX = tableX + 9;
    const hintSize = PRINT_SHEET_METRICS.hintSize[layout];
    // Keep long hints inside the label column on the standard card.
    const hint = layout === 'standard' && row.hint.length > 18
      ? row.hint.replace('Ones through Sixes', 'Ones-Sixes').replace('Tally each extra: +100', 'Tally: +100 each')
      : row.hint;
    text(commands, hint, hintX, rowY + PRINT_SHEET_METRICS.hintBaselineFromBottom[layout], hintSize, 'F1');

    if (row.type === 'tally') {
      commands.push(colorCommand(colors.slate, true), '0.65 w');
      for (let column = 0; column < columns; column += 1) {
        const cellX = tableX + labelWidth + gameWidth * column;
        const boxSize = Math.min(isMultiplayer ? 11 : 10, rowHeight - 7);
        const tallyGap = isMultiplayer
          ? Math.max(4, Math.min(18, (gameWidth - boxSize * 4) / 5))
          : 4;
        const tallyStart = isMultiplayer
          ? cellX + (gameWidth - (boxSize * 4 + tallyGap * 3)) / 2
          : cellX + 7;
        for (let tally = 0; tally < 4; tally += 1) {
          const boxX = tallyStart + tally * (boxSize + tallyGap);
          if (boxX + boxSize < cellX + gameWidth - 3) {
            rect(commands, boxX, rowY + (rowHeight - boxSize) / 2, boxSize, boxSize, false, true);
          }
        }
      }
    }
  });

  // Grid lines.
  commands.push(colorCommand(colors.line, true), '0.55 w');
  rect(commands, tableX, tableBottom, tableWidth, tableTop - tableBottom, false, true);
  line(commands, tableX + labelWidth, tableBottom, tableX + labelWidth, tableTop);
  for (let column = 1; column < columns; column += 1) {
    const gx = tableX + labelWidth + gameWidth * column;
    line(commands, gx, tableBottom, gx, tableTop);
  }
  line(commands, tableX, tableTop - headerRowHeight, tableX + tableWidth, tableTop - headerRowHeight);
  for (let rowIndex = 1; rowIndex < ROWS.length; rowIndex += 1) {
    const gy = tableTop - headerRowHeight - rowHeight * rowIndex;
    line(commands, tableX, gy, tableX + tableWidth, gy);
  }

  commands.push(colorCommand(colors.slate));
  text(commands, isMultiplayer ? 'Upper bonus: 35 at 63+. Extra Five Dice: +100 each. Circle the first player.' : 'Upper bonus: 35 at 63+. Extra Five Dice: +100 each.', x + cardInset, y + 5, 7, 'F1');
  text(commands, '718labs.github.io/five-dice', x + width - cardInset, y + 5, 7, 'F2', 'right');
}

function drawPage(variant, sideLabel) {
  const colors = palette(variant.color);
  const commands = [];
  commands.push(colorCommand(colors.white));
  rect(commands, 0, 0, PAGE_WIDTH, PAGE_HEIGHT, true, false);

  // 18pt (0.25in) printer-safe page margin; the instruction line sits
  // in the 24pt strip below the card.
  const margin = PRINT_SHEET_METRICS.pageMargin;
  const cardY = PRINT_SHEET_METRICS.cardBottom;
  const cardHeight = PAGE_HEIGHT - cardY - margin;
  if (variant.layout === 'large' || variant.layout === 'multiplayer') {
    drawCard(commands, {
      x: margin,
      y: cardY,
      width: PAGE_WIDTH - margin * 2,
      height: cardHeight,
      layout: variant.layout,
      colors,
      playerCount: variant.playerCount,
    });
  } else {
    const gap = 24;
    const cardWidth = (PAGE_WIDTH - margin * 2 - gap) / 2;
    drawCard(commands, { x: margin, y: cardY, width: cardWidth, height: cardHeight, layout: 'standard', colors });
    drawCard(commands, {
      x: margin + cardWidth + gap,
      y: cardY,
      width: cardWidth,
      height: cardHeight,
      layout: 'standard',
      colors,
    });
    commands.push(colorCommand(colors.slate, true), '0.8 w', '[5 5] 0 d');
    line(commands, PAGE_WIDTH / 2, cardY - 4, PAGE_WIDTH / 2, cardY + cardHeight + 4);
    commands.push('[] 0 d', colorCommand(colors.slate));
    text(commands, 'cut', PAGE_WIDTH / 2, cardY + cardHeight + 6, 7, 'F1', 'center');
  }

  commands.push(colorCommand(colors.slate));
  const instruction = variant.layout === 'standard'
    ? `${sideLabel} - Print double-sided, flip on long edge. Cut on the dashed center line.`
    : variant.layout === 'multiplayer'
      ? `${sideLabel} - Print double-sided, flip on long edge. One ${variant.playerCount}-player game per side.`
      : `${sideLabel} - Print double-sided, flip on long edge. One card per side.`;
  text(commands, instruction, PAGE_WIDTH / 2, 10.5, 7.5, 'F1', 'center');
  return commands.join('\n');
}

/**
 * Creates a two-page, US Letter landscape PDF as ASCII bytes. Keeping the
 * PDF ASCII-only lets it travel through the same text-file deployment path
 * as the rest of the static site.
 */
export function createScoreSheetPdf(variantId) {
  const variant = getPrintVariant(variantId);
  const pageContents = [drawPage(variant, 'Side A'), drawPage(variant, 'Side B')];
  const objects = [];

  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = '<< /Type /Pages /Kids [5 0 R 7 0 R] /Count 2 >>';
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
  objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';
  objects[5] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents 6 0 R >>`;
  objects[6] = `<< /Length ${pageContents[0].length} >>\nstream\n${pageContents[0]}\nendstream`;
  objects[7] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents 8 0 R >>`;
  objects[8] = `<< /Length ${pageContents[1].length} >>\nstream\n${pageContents[1]}\nendstream`;
  objects[9] = `<< /Title (Five Dice Score Sheets - ${pdfEscape(variant.shortTitle)}) /Author (718labs) /Subject (Double-sided Five Dice score sheets) >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let index = 1; index < objects.length; index += 1) {
    offsets[index] = pdf.length;
    pdf += `${index} 0 obj\n${objects[index]}\nendobj\n`;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let index = 1; index < objects.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R /Info 9 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return new TextEncoder().encode(pdf);
}
