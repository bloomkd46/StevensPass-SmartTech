import heightBoardLength from '../../../conversions/height-boardLength.json';

export class BoardLength {
  private heightBoardLengthFactors: HeightBoardLengthType = heightBoardLength;
  fromHeight(height: string): number | null {
    const foundHeight = Object.keys(this.heightBoardLengthFactors).find(key => key.includes(height));
    return foundHeight ? this.heightBoardLengthFactors[foundHeight] : null;
  }
  fromHeightRange(heightRange: string, requiredOverlap?: 'full' | 'partial'): number[] | null {
    const boardLengths: number[] = [];
    const minHeightParsed = this.parseHeight(heightRange.split('-')[0].trim());
    const maxHeightParsed = this.parseHeight(heightRange.split('-')[1].trim());

    if (!minHeightParsed || !maxHeightParsed) {
      return null;
    }
    const minHeightInches = this.toInches(minHeightParsed!)!;
    const maxHeightInches = this.toInches(maxHeightParsed!)!;
    for (const heightRange in this.heightBoardLengthFactors) {
      const minBoardHeight = heightRange.split('-')[0].trim();
      const maxBoardHeight = heightRange.split('-')[1].trim();
      const minBoardHeightParsed = this.parseHeight(minBoardHeight);
      const maxBoardHeightParsed = this.parseHeight(maxBoardHeight);

      if (maxBoardHeightParsed && minBoardHeightParsed) {
        const maxBoardHeightInches = this.toInches(maxBoardHeightParsed)!;
        const minBoardHeightInches = this.toInches(minBoardHeightParsed)!;

        if (minBoardHeightInches >= minHeightInches && maxBoardHeightInches <= maxHeightInches) {
          boardLengths.push(this.heightBoardLengthFactors[heightRange]);
        } else if (minHeightInches >= minBoardHeightInches && minHeightInches <= maxBoardHeightInches && !requiredOverlap) {
          boardLengths.push(this.heightBoardLengthFactors[heightRange]);
        } else if (maxHeightInches >= minBoardHeightInches && maxHeightInches <= maxBoardHeightInches && !requiredOverlap) {
          boardLengths.push(this.heightBoardLengthFactors[heightRange]);
        } else if (minHeightInches > minBoardHeightInches && minHeightInches < maxBoardHeightInches && requiredOverlap === 'partial') {
          boardLengths.push(this.heightBoardLengthFactors[heightRange]);
        } else if (maxHeightInches > minBoardHeightInches && maxHeightInches < maxBoardHeightInches && requiredOverlap === 'partial') {
          boardLengths.push(this.heightBoardLengthFactors[heightRange]);
        }
      }
    }
    return boardLengths.length > 0 ? boardLengths : null;
  }
  toHeight(boardLength: number): string | null {
    for (const height in this.heightBoardLengthFactors) {
      if (this.heightBoardLengthFactors[height] === boardLength) {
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
    return Object.keys(this.heightBoardLengthFactors).sort((a, b) => {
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

type HeightBoardLengthType = {
  /** The key is a height converted to a string and the value is the corresponding snowboard length in cm */
  [height: string]: number;
};
type Height = {
  feet: number;
  inches: number;
};
