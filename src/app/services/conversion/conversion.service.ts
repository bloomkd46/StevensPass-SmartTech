import { Injectable } from '@angular/core';
import { BootSize, type ShoeType } from './conversions/boot-size';
import { DimCode } from './conversions/dim-code';

@Injectable({
  providedIn: 'root',
})
export class ConversionService {
  public bootSize = new BootSize();
  public dimCode = new DimCode();

  public getWeightRanges = () => this.dimCode.getWeightRanges();
  public getHeightRanges = () => this.dimCode.getHeightRanges();
  public getShoeSizes = (sizeType: ShoeType) => this.bootSize.getShoeSizes(sizeType);

}
