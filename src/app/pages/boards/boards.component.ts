import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { form, FormField, required, validate, type FieldTree } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { metrics, startInactiveSpan, type Span } from '@sentry/angular';
import { BoardConversionsService } from '../../services/board-conversions/board-conversions.service';
import { ConversionService } from '../../services/conversion/conversion.service';
import { ShoeType } from '../../services/conversion/conversions/boot-size';

@Component({
  imports: [FormField, RouterLink],
  selector: 'app-boards',
  styleUrl: './boards.component.scss',
  templateUrl: './boards.component.html',
})
export class BoardsComponent {
  private boardConversionService = inject(BoardConversionsService);
  private globalConversionService = inject(ConversionService);
  private initialBoarderModel = {
    heightRange: '',
    shoeSize: '',
    shoeType: ShoeType.Mens,
  };
  private boarderModel = signal(this.initialBoarderModel);
  public boarderForm = form(this.boarderModel, (schemaPath) => {
    required(schemaPath.heightRange, { message: 'Height range is required to calculate board length' });
    required(schemaPath.shoeSize, { message: 'Shoe size is required to calculate boot size' });
    required(schemaPath.shoeType, { message: 'Shoe type is required to calculate boot size' });
    validate(schemaPath.shoeSize, ({ value }) => {
      const shoeType = this.boarderForm.shoeType().value();
      if (!value || !shoeType) {
        return null; // Let the required validators handle this case
      }
      if (!this.shoeSizes().includes(value())) {
        return { kind: 'invalid', message: `Invalid ${shoeType} shoe size.` };
      }
      return null;

    });
  });

  public heightRanges: string[] = this.globalConversionService.getHeightRanges(); // Initialize as an empty array
  private heightOptions: string[] = this.boardConversionService.getHeights(); // Initialize as an empty array
  public weightRanges: string[] = this.globalConversionService.getWeightRanges(); // Initialize as an empty array

  public shoeSizes = computed(() => {
    const shoeType = this.boarderForm.shoeType().value();
    return untracked(() => this.globalConversionService.getShoeSizes(shoeType)); // Ensure this computed property updates when shoeType is touched
  }); // Computed property for shoe sizes

  private formComplete = computed(() => {
    const boarderFormValue = this.boarderForm;
    return Object.keys(this.initialBoarderModel).every(key => {
      const field = boarderFormValue[key as keyof typeof boarderFormValue] as FieldTree<string, string>;
      return !!field().value();
    });
  });
  constructor() {
    effect(() => {
      const shoeTypeTouched = this.boarderForm.shoeType().touched();
      if (!shoeTypeTouched) {
        const shoeSize = Number(this.boarderForm.shoeSize().value());
        if (shoeSize > 16) {
          this.boarderForm.shoeType().value.set(ShoeType.Mondo);
        } else if (this.boarderForm.shoeType().value() === ShoeType.Mondo) {
          this.boarderForm.shoeType().value.set(ShoeType.Mens);
        }
      }
    });

    let inputDurationSpan: Span | undefined;
    let startTime: number | undefined;
    effect(() => {
      const touched = this.boarderForm().touched();
      const formCompleted = this.formComplete();
      if (touched && !inputDurationSpan) {
        inputDurationSpan = startInactiveSpan({ op: 'boards', name: 'inputDuration' });
        startTime = Date.now();
        metrics.count('boards_form_started', 1);
        return;
      }
      if (formCompleted && inputDurationSpan) {
        inputDurationSpan.end();
        if (startTime !== undefined) {
          const duration = Date.now() - startTime;
          metrics.distribution('boards_form_input_duration', duration / 1000, { unit: 'seconds' });
        }
        inputDurationSpan = undefined;
        metrics.count('boards_form_completed', 1);
      }
    });
  }

  resetForm() {
    this.boarderModel.set(this.initialBoarderModel);
    this.boarderForm().reset();
    metrics.count('boards_form_reset', 1);
  }

  public bootSize = computed<{ value: number | null, errMsg?: string, adjustments?: string; }>(() => {
    const shoeSize = this.boarderForm.shoeSize().value();
    const shoeType = this.boarderForm.shoeType().value();
    if (shoeSize && shoeType) {
      const bootSize = this.globalConversionService.bootSize.fromShoeSize(shoeSize, shoeType);
      if (bootSize === null) {
        return { value: null, errMsg: `Couldn't find a boot to fit size ${shoeSize} ${shoeType}` };
      }
      const nearestBootSize = this.boardConversionService.bootBinding.findNearestBootSize(bootSize);
      if (nearestBootSize === null) {
        return { value: null, errMsg: `Couldn't find a boot compatible with size ${bootSize}` };
      }
      if (nearestBootSize !== bootSize) {
        return { value: nearestBootSize, adjustments: `Boot size rounded ${nearestBootSize > bootSize ? 'up' : 'down'} from ${bootSize} to the nearest available size` };
      }
      return { value: nearestBootSize };
    }
    return { value: null, errMsg: 'Shoe size required' };
  }); // Computed property for boot size

  public bootBinding = computed(() => {
    const bootSizeValue = this.bootSize().value;
    if (bootSizeValue !== null) {
      const bootBinding = this.boardConversionService.bootBinding.fromBootSize(bootSizeValue.toString());
      if (bootBinding) {
        return bootBinding.charAt(0).toUpperCase() + bootBinding.slice(1);
      }
      return null;
    }
    return null;
  });

  public boardLengths = computed<{ value: string | null, recommended?: string, warning?: string; }[] | null>(() => {
    const heightRange = this.boarderForm.heightRange().value();

    if (heightRange) {
      let lengths: { value: string | null, recommended?: string, warning?: string; }[] = [];

      const lengthOptions = this.boardConversionService.boardLength.fromHeightRange(heightRange);
      if (lengthOptions?.length) {
        lengths = lengthOptions.map<{ value: string | null, recommended?: string; }>(length => ({ value: length.toString() }));
        if (lengthOptions.length === 1) {
          lengths[0].recommended = 'Only compatible board length for this height range'; // Recommend the only compatible board length
        } else {
          const fullOverlapLengths = this.boardConversionService.boardLength.fromHeightRange(heightRange, 'full');
          if (fullOverlapLengths?.length === 1) {
            lengths = lengths.map(length => {
              if (fullOverlapLengths.includes(Number(length.value))) {
                return { ...length, recommended: 'This length\'s height range fully overlaps with the boarder\'s height range' };
              }
              return length;
            });
          } else if (!fullOverlapLengths?.length) {
            const partialOverlapLengths = this.boardConversionService.boardLength.fromHeightRange(heightRange, 'partial');
            if (partialOverlapLengths?.length === 1) {
              lengths = lengths.map(length => {
                if (partialOverlapLengths.includes(Number(length.value))) {
                  return { ...length, recommended: 'This length\'s height range has the most overlap with the boarder\'s height range' };
                }
                return length;
              });
            }
          }

        }
      } else {
        const lowerHeightRange = this.globalConversionService.getHeightRanges()[this.globalConversionService.getHeightRanges().indexOf(heightRange) - 1];
        if (lowerHeightRange) {
          const lowerLengthOptions = this.boardConversionService.boardLength.fromHeightRange(lowerHeightRange);
          if (lowerLengthOptions?.length) {
            lengths.push({ value: lowerLengthOptions[lowerLengthOptions.length - 1].toString(), warning: `No compatible board lengths for this height range. This is the closest size down` });
          }
        }

        const higherHeightRange = this.globalConversionService.getHeightRanges()[this.globalConversionService.getHeightRanges().indexOf(heightRange) + 1];
        if (higherHeightRange) {
          const higherLengthOptions = this.boardConversionService.boardLength.fromHeightRange(higherHeightRange);
          if (higherLengthOptions?.length) {
            lengths.push({ value: higherLengthOptions[0].toString(), warning: `No compatible board lengths for this height range. This is the closest size up` });
          }
        }
      }
      if (lengths.length > 1) {
        lengths = lengths.map(length => ({ ...length, value: `${length.value} (${this.boardConversionService.boardLength.toHeight(Number(length.value))})` }));
      }
      return lengths.length > 0 ? lengths : null;
    }
    return null;
  });

  public releaseAccepted = signal(false);


  editBootSize() {
    this.boarderForm.shoeSize().value.set(this.bootSize().value?.toString() || '');
    this.boarderForm.shoeType().value.set(ShoeType.Mondo);
  }
}
