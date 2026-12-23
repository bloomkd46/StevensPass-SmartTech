import { describe, expect, it } from 'vitest';
import bootSizeBootLength from '../../conversions/bootSize-bootLength.json';
import releaseIndicators from '../../conversions/dim-value.json';
import { ShoeType } from '../ski-conversions/conversions/boot-size';
import { ConversionService } from './conversion.service';
import { releaseIndicatorRows, shoeSizeRows, typeOneSkiLengths } from './testing/rental-reference';
import { schoolBootShells, schoolSkiLengths } from './testing/school-inventory';

const conversions = new ConversionService();
const configuredIndicators: Partial<Record<string, Record<string, number>>> = releaseIndicators;

describe('Release/retention chart lookups', () => {
  // The first and last labels include the calculator's finite input limits.
  const weightRows = [
    ['22-29', 'A'], ['30-38', 'B'], ['39-47', 'C'], ['48-56', 'D'],
    ['57-66', 'E'], ['67-78', 'F'], ['79-91', 'G'], ['92-107', 'H'],
    ['108-125', 'I'], ['126-147', 'J'], ['148-174', 'K'], ['175-209', 'L'],
    ['210-500', 'M'],
  ] as const;

  // SmartTech splits the shorter heights into school sizing ranges.
  const heightRows = [
    ['3\'0"-3\'5"', null],
    ['3\'6"-3\'11"', null],
    ['4\'0"-4\'5"', null],
    ['4\'6"-4\'10"', 'H'],
    ['4\'11"-5\'1"', 'I'],
    ['5\'2"-5\'5"', 'J'],
    ['5\'6"-5\'10"', 'K'],
    ['5\'11"-6\'4"', 'L'],
    ['6\'5"-7\'0"', 'M'],
  ] as const;

  it('offers the expected weight and height choices in order', () => {
    expect(conversions.getWeightRanges()).toEqual(weightRows.map(([range]) => range));
    expect(conversions.getHeightRanges()).toEqual(heightRows.map(([range]) => range));
  });

  it.each(weightRows)('maps %s lb to skier code %s', (range, code) => {
    expect(conversions.dimCode.fromWeightRange(range)).toBe(code);
  });

  it.each(heightRows)('maps %s to skier code %s', (range, code) => {
    expect(conversions.dimCode.fromHeightRange(range)).toBe(code);
  });

  const soleLengthBands = [
    [0, 230, 1],
    [231, 250, 2],
    [251, 270, 3],
    [271, 290, 4],
    [291, 310, 5],
    [311, 330, 6],
    [331, 350, 7],
    [351, 1000, 8],
  ] as const;

  it.each(soleLengthBands)('maps every sole length from %i to %i mm to column %i', (first, last, column) => {
    for (let length = first; length <= last; length++) {
      expect(conversions.dimSubCode.fromBootLength(String(length)), `${length} mm`).toBe(column);
    }
  });

  it.each(['-1', '1001', ''])('rejects a sole length outside the configured ranges (%s)', length => {
    expect(conversions.dimSubCode.fromBootLength(length)).toBeNull();
  });

  const configuredRows = releaseIndicatorRows.filter(([code]) => code <= 'M');

  it('uses the complete set of currently configured rows', () => {
    expect(Object.keys(releaseIndicators)).toEqual(configuredRows.map(([code]) => code));
  });

  it.each(configuredRows)('matches every printed cell in row %s', (code, cells) => {
    const populatedColumns = cells.flatMap((value, index) => value === null ? [] : [String(index + 1)]);
    expect(Object.keys(configuredIndicators[code] ?? {})).toEqual(populatedColumns);
    cells.forEach((expected, index) => {
      const column = String(index + 1);
      expect(conversions.dimValue.fromCodes(code, column), `Chart cell ${code}${column}`).toBe(expected);
    });
  });

  it('returns no direct setting for the currently unconfigured rows N–P', () => {
    for (const [code, cells] of releaseIndicatorRows.filter(([code]) => code > 'M')) {
      cells.forEach((_, index) => {
        expect(conversions.dimValue.fromCodes(code, String(index + 1))).toBeNull();
      });
    }
  });
});

describe('Epic boot sizing chart lookups', () => {
  it.each([
    [ShoeType.Youth, 1],
    [ShoeType.Mens, 2],
    [ShoeType.Womens, 3],
  ] as const)('matches the printed %s column', (shoeType, column) => {
    const sizes = shoeSizeRows.flatMap(row => row[column] === null ? [] : [String(row[column])]);
    expect(conversions.getShoeSizes(shoeType)).toEqual(sizes);

    for (const row of shoeSizeRows) {
      const [mondopoint] = row;
      const size = row[column];
      if (size !== null) {
        expect(conversions.bootSize.fromShoeSize(String(size), shoeType), `${shoeType} US ${size}`).toBe(mondopoint);
      }
    }
  });

  it('offers each converted Mondopoint once and accepts it directly', () => {
    const sizes = shoeSizeRows.map(([mondopoint]) => String(mondopoint));
    expect(conversions.getShoeSizes(ShoeType.Mondo)).toEqual(sizes);
    for (const size of sizes) {
      expect(conversions.bootSize.fromShoeSize(size, ShoeType.Mondo)).toBe(Number(size));
    }
  });
});

describe('School boot inventory', () => {
  it('matches all configured shell lengths and can select every stocked size', () => {
    const expectedLengths = Object.fromEntries(schoolBootShells.flatMap(([length, sizes]) =>
      sizes.map(size => [String(size), length]),
    ));
    expect(bootSizeBootLength).toEqual(expectedLengths);
    for (const [size, length] of Object.entries(expectedLengths)) {
      expect(conversions.bootLength.fromBootSize(size), `Mondopoint ${size}`).toBe(length);
      expect(conversions.bootLength.findNearestBootSize(Number(size))).toBe(Number(size));
    }
  });

  it.each([
    [15, 15.5], [16, 16.5], [17, 17.5], [20, 20.5], [24, 24.5],
    [27, 27.5], [28.5, 29], [29.5, 29], [34, 29],
  ])('fits unstocked Mondopoint %s to available size %s', (requested, stocked) => {
    expect(conversions.bootLength.fromBootSize(String(requested))).toBeNull();
    expect(conversions.bootLength.findNearestBootSize(requested)).toBe(stocked);
  });
});

describe('School ski length lookups', () => {
  it('offers exactly the configured heights from shortest to tallest', () => {
    expect(conversions.getHeights()).toEqual(typeOneSkiLengths.map(([height]) => height));
  });

  it.each(typeOneSkiLengths)('uses the expected stocked length at %s', (height, chartLength) => {
    const stockLength = height in schoolSkiLengths
      ? schoolSkiLengths[height as keyof typeof schoolSkiLengths]
      : chartLength;
    expect(conversions.skiLength.fromHeight(height)).toBe(stockLength);
    expect(conversions.skiLength.toHeight(stockLength)).toBe(height);
  });

  it.each([
    ['3\'0"-3\'5"', [67, 77]],
    ['3\'6"-3\'11"', [87, 97]],
    ['4\'0"-4\'5"', [107]],
    ['4\'6"-4\'10"', [117]],
    ['4\'11"-5\'1"', [127]],
    ['5\'2"-5\'5"', [137]],
    ['5\'6"-5\'10"', [147]],
    ['5\'11"-6\'4"', [157]],
    ['6\'5"-7\'0"', null],
  ])('offers the expected stocked skis for %s', (heightRange, lengths) => {
    expect(conversions.skiLength.fromHeightRange(heightRange)).toEqual(lengths);
  });
});
