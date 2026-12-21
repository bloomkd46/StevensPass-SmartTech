// Independent transcription of the HEAD/TYROLIA release/retention chart from the
// rental photos. Columns follow the printed boot sole length bands, left to right.
// https://www.ajmotionsports.com/wp-content/uploads/2022/01/Release_Chart_EN.pdf
export const releaseIndicatorRows = [
  ['A', [0.75, 0.75, 0.75, null, null, null, null, null]],
  ['B', [1, 0.75, 0.75, 0.75, null, null, null, null]],
  ['C', [1.5, 1.25, 1.25, 1, null, null, null, null]],
  ['D', [2, 1.75, 1.5, 1.5, 1.25, null, null, null]],
  ['E', [2.5, 2.25, 2, 1.75, 1.5, 1.5, null, null]],
  ['F', [3, 2.75, 2.5, 2.25, 2, 1.75, 1.75, null]],
  ['G', [null, 3.5, 3, 2.75, 2.5, 2.25, 2, null]],
  ['H', [null, null, 3.5, 3, 3, 2.75, 2.5, null]],
  ['I', [null, null, 4.5, 4, 3.5, 3.5, 3, null]],
  ['J', [null, null, 5.5, 5, 4.5, 4, 3.5, 3]],
  ['K', [null, null, 6.5, 6, 5.5, 5, 4.5, 4]],
  ['L', [null, null, 7.5, 7, 6.5, 6, 5.5, 5]],
  ['M', [null, null, null, 8.5, 8, 7, 6.5, 6]],
  ['N', [null, null, null, 10, 9.5, 8.5, 8, 7.5]],
  ['O', [null, null, null, 11.5, 11, 10, 9.5, 9]],
  ['P', [null, null, null, null, null, 12, 11, 10.5]],
] as const;

// Epic Mountain Rentals Boot Sizing Chart photo, printed values only.
// Columns: Mondopoint, youth US, men US, women US. The youth and men
// sizes share a column on paper, with adult sizes starting again at 1.
export const shoeSizeRows = [
  [15, 8, null, null],
  [16, 9, null, null],
  [17, 10, null, null],
  [17.5, 11, null, null],
  [18.5, 12, null, null],
  [19.5, 13, null, null],
  [20, 13.5, null, null],
  [20.5, null, 1, null],
  [21, null, 2, null],
  [21.5, null, 3, null],
  [22, null, 4, 5],
  [22.5, null, 4.5, 5.5],
  [23, null, 5, 6],
  [23.5, null, 5.5, 6.5],
  [24, null, 6, 7],
  [24.5, null, 6.5, 7.5],
  [25, null, 7, 8],
  [25.5, null, 7.5, 8.5],
  [26, null, 8, 9],
  [26.5, null, 8.5, 9.5],
  [27, null, 9, 10],
  [27.5, null, 9.5, 10.5],
  [28, null, 10, 11],
  [28.5, null, 10.5, 11.5],
  [29, null, 11, 12],
  [29.5, null, 11.5, null],
  [30, null, 12, null],
  [30.5, null, 12.5, null],
  [31, null, 13, null],
  [31.5, null, 13.5, null],
  [32, null, 14, null],
  [32.5, null, 14.5, null],
  [33, null, 15, null],
  [33.5, null, 15.5, null],
  [34, null, 16, null],
] as const;

// Photo 1 Type 1 lengths at the heights SmartTech uses as stock anchors.
export const typeOneSkiLengths = [
  ['3\'0"', 68],
  ['3\'3"', 77],
  ['3\'7"', 87],
  ['3\'11"', 97],
  ['4\'3"', 107],
  ['4\'7"', 117],
  ['4\'11"', 127],
  ['5\'3"', 137],
  ['5\'7"', 148],
  ['5\'11"', 158],
] as const;
