import { Service } from '@angular/core';
import { BoardLength } from './conversions/board-length';
import { BootBinding } from './conversions/boot-binding';

@Service()
export class BoardConversionsService {
  public bootBinding = new BootBinding();
  public boardLength = new BoardLength();

  public getHeights = () => this.boardLength.getHeights();
}
