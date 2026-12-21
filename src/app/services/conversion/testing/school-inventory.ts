// Review baseline from SmartTech's equipment configuration. Confirm these
// entries against the physical fleet whenever school inventory changes.
// Columns: external boot sole length (mm), stocked Mondopoint sizes.
export const schoolBootShells = [
  [205, [15.5, 16.5]],
  [225, [17.5, 18.5]],
  [245, [19.5, 20.5]],
  [265, [21.5, 22.5]],
  [285, [23.5, 24.5]],
  [289, [25, 25.5, 26, 26.5]],
  [329, [27.5, 28, 29]],
] as const;

// Existing stock anchors whose lengths differ from the Epic Type 1 sheet.
export const schoolSkiLengths = {
  '3\'0"': 67,
  '5\'7"': 147,
  '5\'11"': 157,
} as const;
