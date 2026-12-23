import heightSkiLength from '../../../conversions/height-skiLength.json';

export class SkiLength {
  private heightSkiLengthFactors: HeightSkiLengthType = heightSkiLength;
  fromHeight(height: string): number | null {
    const foundHeight = Object.keys(this.heightSkiLengthFactors).find(key => key.includes(height));
    return foundHeight ? this.heightSkiLengthFactors[foundHeight] : null;
  }
  fromHeightRange(heightRange: string, requiredOverlap?: 'full' | 'partial'): number[] | null {
    const skiLengths: number[] = [];
    const minHeightParsed = this.parseHeight(heightRange.split('-')[0].trim());
    const maxHeightParsed = this.parseHeight(heightRange.split('-')[1].trim());

    if (!minHeightParsed || !maxHeightParsed) {
      return null;
    }
    const minHeightInches = this.toInches(minHeightParsed!)!;
    const maxHeightInches = this.toInches(maxHeightParsed!)!;
    for (const heightRange in this.heightSkiLengthFactors) {
      const minSkiHeight = heightRange.split('-')[0].trim();
      const maxSkiHeight = heightRange.split('-')[1].trim();
      const minSkiHeightParsed = this.parseHeight(minSkiHeight);
      const maxSkiHeightParsed = this.parseHeight(maxSkiHeight);

      if (maxSkiHeightParsed && minSkiHeightParsed) {
        const maxSkiHeightInches = this.toInches(maxSkiHeightParsed)!;
        const minSkiHeightInches = this.toInches(minSkiHeightParsed)!;

        if (minSkiHeightInches >= minHeightInches && maxSkiHeightInches <= maxHeightInches) {
          skiLengths.push(this.heightSkiLengthFactors[heightRange]);
        } else if (minHeightInches >= minSkiHeightInches && minHeightInches <= maxSkiHeightInches && !requiredOverlap) {
          skiLengths.push(this.heightSkiLengthFactors[heightRange]);
        } else if (maxHeightInches >= minSkiHeightInches && maxHeightInches <= maxSkiHeightInches && !requiredOverlap) {
          skiLengths.push(this.heightSkiLengthFactors[heightRange]);
        } else if (minHeightInches > minSkiHeightInches && minHeightInches < maxSkiHeightInches && requiredOverlap === 'partial') {
          skiLengths.push(this.heightSkiLengthFactors[heightRange]);
        } else if (maxHeightInches > minSkiHeightInches && maxHeightInches < maxSkiHeightInches && requiredOverlap === 'partial') {
          skiLengths.push(this.heightSkiLengthFactors[heightRange]);
        }
      }
    }
    return skiLengths.length > 0 ? skiLengths : null;
  }
  toHeight(skiLength: number): string | null {
    for (const height in this.heightSkiLengthFactors) {
      if (this.heightSkiLengthFactors[height] === skiLength) {
        return height;
      }
    }
    return null;
  }

  /**
   * Get all of the supported height options
   * @returns An array of height options sorted in ascending order
   */
  public getHeights(): string[] {
    return Object.keys(this.heightSkiLengthFactors).sort((a, b) => {
      const heightA = this.parseHeight(a);
      const heightB = this.parseHeight(b);

      if (!heightA || !heightB) {
        return a.localeCompare(b);
      }

      if (heightA.feet !== heightB.feet) {
        return heightA.feet - heightB.feet;
      }

      return heightA.inches - heightB.inches;
    });
  }
  private parseHeight(height: string): Height | null {
    const regex = /(\d+)'\s*(\d+)"/;
    const match = height.match(regex);
    if (match) {
      const feet = parseInt(match[1], 10);
      const inches = parseInt(match[2], 10);
      return { feet, inches };
    }
    return null;
  }
  toInches(height: Height | string) {
    let parsedHeight: Height | null;
    if (typeof height === 'string') {
      parsedHeight = this.parseHeight(height);
    } else {
      parsedHeight = height;
    }
    if (!parsedHeight) {
      return null;
    }
    return parsedHeight.feet * 12 + parsedHeight.inches;
  }
}

type HeightSkiLengthType = {
  /** The key is a height converted to a string and the value is the corresponding ski length in cm */
  [height: string]: number;
};
type Height = {
  feet: number;
  inches: number;
};
