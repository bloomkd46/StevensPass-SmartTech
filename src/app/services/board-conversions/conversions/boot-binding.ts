import bootSizeBinding from '../../../conversions/bootSize-binding.json';

export class BootBinding {
  private bindingBootSize = bootSizeBinding as BootSizeBindingType;
  fromBootSize(bootSize: string): BootSizeBindingType[string] {
    return this.bindingBootSize[bootSize] || null;
  }

  findNearestBootSize(preciseSize: number): number | null {
    const bootSizes = Object.keys(this.bindingBootSize).map(size => Number(size)).sort((a, b) => a - b);
    if (bootSizes.includes(preciseSize)) {
      return preciseSize;
    } else {
      let attemptedSize = preciseSize;
      while (attemptedSize < bootSizes[bootSizes.length - 1]) {
        attemptedSize += 0.5;
        if (bootSizes.includes(attemptedSize)) {
          return attemptedSize;
        }
      }
      while (attemptedSize > bootSizes[0]) {
        attemptedSize -= 0.5;
        if (bootSizes.includes(attemptedSize)) {
          return attemptedSize;
        }
      }
    }
    return null;
  }
}

type BootSizeBindingType = {
  /** The key is a boot size converted to a string and the value is the corresponding boot length in cm */
  [bootSize: string]: 'orange' | 'green' | 'blue' | 'red' | 'yellow';
};
