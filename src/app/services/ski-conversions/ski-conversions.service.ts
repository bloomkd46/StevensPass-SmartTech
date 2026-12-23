import { Service } from '@angular/core';
import { BootSize, type ShoeType } from '../conversion/conversions/boot-size';
import { BootLength } from './conversions/boot-length';
import { DimCode } from '../conversion/conversions/dim-code';
import { DimSubCode } from './conversions/dim-subcode';
import { DimValue } from './conversions/dim-value';
import { SkiLength } from './conversions/ski-length';

@Service()
export class SkiConversionsService {
  public bootLength = new BootLength();
  public skiLength = new SkiLength();
  public dimCode = new DimCode();
  public dimSubCode = new DimSubCode();
  public dimValue = new DimValue();

  public getHeights = () => this.skiLength.getHeights();
}
