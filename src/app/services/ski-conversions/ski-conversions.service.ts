import { Service } from '@angular/core';
import { BootLength } from './conversions/boot-length';
import { DimSubCode } from './conversions/dim-subcode';
import { DimValue } from './conversions/dim-value';
import { SkiLength } from './conversions/ski-length';

@Service()
export class SkiConversionsService {
  public bootLength = new BootLength();
  public skiLength = new SkiLength();
  public dimSubCode = new DimSubCode();
  public dimValue = new DimValue();

  public getHeights = () => this.skiLength.getHeights();
}
