import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { form, FormField, required, validate, type FieldTree } from '@angular/forms/signals';
import { RouterLink } from "@angular/router";
import { metrics, Span, startInactiveSpan } from '@sentry/angular';
import { ConversionService } from '../../services/conversion/conversion.service';
import { ShoeType } from '../../services/conversion/conversions/boot-size';
import { SkiConversionsService } from '../../services/ski-conversions/ski-conversions.service';

@Component({
  selector: 'app-skis',
  imports: [FormField, RouterLink],
  templateUrl: './skis.component.html',
  styleUrl: './skis.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SkisComponent {
  private skiConversionService = inject(SkiConversionsService);
  private globalConversionService = inject(ConversionService);
  private initialSkierModel = {
    age: '',
    heightRange: '',
    weightRange: '',
    shoeSize: '',
    shoeType: ShoeType.Mens,
    skierCode: '1',
  };
  private skierModel = signal(this.initialSkierModel);
  public skierForm = form(this.skierModel, (schemaPath) => {
    required(schemaPath.age, { message: 'Age is required to calculate dims' });
    validate(schemaPath.age, ({ value }) => {
      const ageValue = value();
      if (ageValue === null || ageValue === undefined || ageValue === '') {
        return null; // Let the required validator handle this case
      }
      const ageNumber = Number(ageValue);
      if (isNaN(ageNumber)) {
        return { kind: 'invalid', message: 'Age must be a number' };
      }
      if (ageNumber < 3) {
        return { kind: 'invalid', message: 'Minimum ski school age is 3' };
      }
      if (ageNumber > 14) {
        return { kind: 'invalid', message: 'Maximum ski school age is 14 (support for older skiers is experimental)' };
      }
      return null;
    });
    required(schemaPath.heightRange, { message: 'Height range is required to calculate dims and ski length options' });
    required(schemaPath.weightRange, { message: 'Weight range is required to calculate dims' });
    required(schemaPath.shoeSize, { message: 'Shoe size is required to calculate boot size and dims' });
    required(schemaPath.shoeType, { message: 'Shoe type is required to calculate boot size and dims' });
    validate(schemaPath.shoeSize, ({ value }) => {
      const shoeType = this.skierForm.shoeType().value();
      if (!value || !shoeType) {
        return null; // Let the required validators handle this case
      }
      if (!this.shoeSizes().includes(value())) {
        return { kind: 'invalid', message: `Invalid ${shoeType} shoe size.` };
      }
      return null;

    });
    required(schemaPath.skierCode, { message: 'Skier code is required to calculate dims' });
  });

  public ageOptions = Array.from({ length: 12 }, (_, i) => i + 3); // Generates ages from 3 to 14

  public heightRanges: string[] = this.globalConversionService.getHeightRanges(); // Initialize as an empty array
  private heightOptions: string[] = this.skiConversionService.getHeights(); // Initialize as an empty array
  public weightRanges: string[] = this.globalConversionService.getWeightRanges(); // Initialize as an empty array

  public shoeSizes = computed(() => {
    const shoeType = this.skierForm.shoeType().value();
    return untracked(() => this.globalConversionService.getShoeSizes(shoeType)); // Ensure this computed property updates when shoeType is touched
  }); // Computed property for shoe sizes

  private formComplete = computed(() => {
    const skierFormValue = this.skierForm;
    return Object.keys(this.initialSkierModel).every(key => {
      const field = skierFormValue[key as keyof typeof skierFormValue] as FieldTree<string, string>;
      return !!field().value();
    });
  });
  constructor() {
    effect(() => {
      const shoeTypeTouched = this.skierForm.shoeType().touched();
      if (!shoeTypeTouched) {
        const shoeSize = Number(this.skierForm.shoeSize().value());
        if (shoeSize) {
          if (shoeSize >= 8 && shoeSize <= 13.5) {
            const age = Number(this.skierForm.age().value());
            if (age <= 10) {
              this.skierForm.shoeType().value.set(ShoeType.Youth);
            }
          } else if (shoeSize > 16) {
            this.skierForm.shoeType().value.set(ShoeType.Mondo);
          } else if (this.skierForm.shoeType().value() === ShoeType.Mondo) {
            this.skierForm.shoeType().value.set(ShoeType.Mens);
          }
        }
      }
    });

    let inputDurationSpan: Span | undefined;
    let startTime: number | undefined;
    effect(() => {
      const touched = this.skierForm().touched();
      const formCompleted = this.formComplete();
      if (touched && !inputDurationSpan) {
        inputDurationSpan = startInactiveSpan({ op: 'skis', name: 'inputDuration' });
        startTime = Date.now();
        metrics.count('skis_form_started', 1);
        return;
      }
      if (formCompleted && inputDurationSpan) {
        inputDurationSpan.end();
        if (startTime !== undefined) {
          const duration = Date.now() - startTime;
          metrics.distribution('skis_form_input_duration', duration / 1000, { unit: 'seconds' });
        }
        inputDurationSpan = undefined;
        metrics.count('skis_form_completed', 1);
      }
    });
  }

  resetForm() {
    this.skierModel.set(this.initialSkierModel);
    this.skierForm().reset();
    metrics.count('skis_form_reset', 1);
  }

  public bootSize = computed<{ value: number | null, errMsg?: string, adjustments?: string; }>(() => {
    const shoeSize = this.skierForm.shoeSize().value();
    const shoeType = this.skierForm.shoeType().value();
    if (shoeSize && shoeType) {
      const bootSize = this.globalConversionService.bootSize.fromShoeSize(shoeSize, shoeType);
      if (bootSize === null) {
        return { value: null, errMsg: `Couldn't find a boot to fit size ${shoeSize} ${shoeType}` };
      }
      const nearestBootSize = this.skiConversionService.bootLength.findNearestBootSize(bootSize);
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

  public bootLength = computed(() => {
    const bootSizeValue = this.bootSize().value;
    if (bootSizeValue !== null) {
      const bootLength = this.skiConversionService.bootLength.fromBootSize(bootSizeValue.toString());
      return bootLength !== null ? bootLength : null;
    }
    return null;
  });

  public skiLengths = computed<{ value: string | null, recommended?: string, warning?: string; }[] | null>(() => {
    const heightRange = this.skierForm.heightRange().value();

    if (heightRange) {
      let lengths: { value: string | null, recommended?: string, warning?: string; }[] = [];

      const lengthOptions = this.skiConversionService.skiLength.fromHeightRange(heightRange);
      if (lengthOptions?.length) {
        lengths = lengthOptions.map<{ value: string | null, recommended?: string; }>(length => ({ value: length.toString() }));
        if (this.skierForm.skierCode().value() !== '1') {
          lengths[lengths.length - 1].recommended = 'Recommended based off of skier type'; // Recommend the longest ski for more advanced skiers
        } else if (lengthOptions.length === 1) {
          lengths[0].recommended = 'Only compatible ski length for this height range'; // Recommend the only compatible ski length for beginner skiers
        } else {
          const fullOverlapLengths = this.skiConversionService.skiLength.fromHeightRange(heightRange, 'full');
          if (fullOverlapLengths?.length === 1) {
            lengths = lengths.map(length => {
              if (fullOverlapLengths.includes(Number(length.value))) {
                return { ...length, recommended: 'This length\'s height range fully overlaps with the skier\'s height range' };
              }
              return length;
            });
          } else if (!fullOverlapLengths?.length) {
            const partialOverlapLengths = this.skiConversionService.skiLength.fromHeightRange(heightRange, 'partial');
            if (partialOverlapLengths?.length === 1) {
              lengths = lengths.map(length => {
                if (partialOverlapLengths.includes(Number(length.value))) {
                  return { ...length, recommended: 'This length\'s height range has the most overlap with the skier\'s height range' };
                }
                return length;
              });
            }
          }

        }
      } else {
        const lowerHeightRange = this.globalConversionService.getHeightRanges()[this.globalConversionService.getHeightRanges().indexOf(heightRange) - 1];
        if (lowerHeightRange) {
          const lowerLengthOptions = this.skiConversionService.skiLength.fromHeightRange(lowerHeightRange);
          if (lowerLengthOptions?.length) {
            lengths.push({ value: lowerLengthOptions[lowerLengthOptions.length - 1].toString(), warning: `No compatible ski lengths for this height range. This is the closest size down` });
          }
        }

        const higherHeightRange = this.globalConversionService.getHeightRanges()[this.globalConversionService.getHeightRanges().indexOf(heightRange) + 1];
        if (higherHeightRange) {
          const higherLengthOptions = this.skiConversionService.skiLength.fromHeightRange(higherHeightRange);
          if (higherLengthOptions?.length) {
            lengths.push({ value: higherLengthOptions[0].toString(), warning: `No compatible ski lengths for this height range. This is the closest size up` });
          }
        }
      }
      if (lengths.length > 1) {
        lengths = lengths.map(length => ({ ...length, value: `${length.value} (${this.skiConversionService.skiLength.toHeight(Number(length.value))})` }));
      }
      return lengths.length > 0 ? lengths : null;
    }
    return null;
  });

  public releaseAccepted = signal(false);

  public dims = computed<{ code: string | null, value: number | null, errMsg?: string, adjustments?: string[]; }>(() => {
    const weightRange = this.skierForm.weightRange().value();
    const heightRange = this.skierForm.heightRange().value();

    const bootLength = this.bootLength();
    const age = this.skierForm.age().value();
    const skierCode = this.skierForm.skierCode().value();
    if (!weightRange || !bootLength || !heightRange) {
      return { errMsg: 'Weight, boot length, and height required', value: null, code: null };
    }
    if (!age) {
      return { errMsg: 'Age required', value: null, code: null };
    }
    if (!skierCode) {
      return { errMsg: 'Skier code required', value: null, code: null };
    }
    let dimCode;
    const weightDimCode = this.globalConversionService.dimCode.fromWeightRange(weightRange);
    const heightDimCode = this.globalConversionService.dimCode.fromHeightRange(heightRange);
    const adjustments: string[] = [];
    if (weightDimCode === heightDimCode) {
      dimCode = weightDimCode;
    } else if (weightDimCode && heightDimCode) {
      if (weightDimCode < heightDimCode) {
        dimCode = weightDimCode;
        adjustments.push('Skiers weight and height are not on the same line. Weight is closer to to the top of the chart than height. Using weight dim code');
      } else {
        dimCode = heightDimCode;
        adjustments.push('Skiers weight and height are not on the same line. Height is closer to to the top of the chart than weight. Using height dim code');
      }
    } else {
      dimCode = weightDimCode || heightDimCode;
    }

    const dimSubCode = this.skiConversionService.dimSubCode.fromBootLength(bootLength.toString());
    if (!dimCode || !dimSubCode) {
      return { errMsg: `No dim code found for the given height/weight and boot length`, value: null, code: null };
    }
    if (parseInt(age) >= 50 || parseInt(age) < 10) {
      dimCode = this.globalConversionService.dimCode.adjustCode(dimCode, -1);
      adjustments.push('Dim code adjusted for age');
    }
    if (!dimCode) {
      return { errMsg: `No dim code found after adjusting for age`, value: null, code: null };
    }
    if (skierCode !== '1') {
      if (skierCode === '3' && dimCode < 'D') {
        dimCode = this.globalConversionService.dimCode.adjustCode(dimCode, 1);
        adjustments.push(`Dim code limited to one adjustment due to the skiers weight being under 48lbs`);
      } else {
        dimCode = this.globalConversionService.dimCode.adjustCode(dimCode, parseInt(skierCode) - 1);
        adjustments.push(`Dim code adjusted for skier code ${skierCode}`);
      }
    }
    if (!dimCode) {
      return { errMsg: `No dim code found after adjusting for skier code`, value: null, code: null, adjustments };
    }
    const dimValue = this.skiConversionService.dimValue.fromCodes(dimCode, dimSubCode.toString());
    if (!dimValue) {
      return { errMsg: `No dim value found for the dim code `, code: dimCode + dimSubCode, value: null, adjustments };
    }
    return { code: dimCode + dimSubCode, value: dimValue, adjustments };
  });

  editBootSize() {
    this.skierForm.shoeSize().value.set(this.bootSize().value?.toString() || '');
    this.skierForm.shoeType().value.set(ShoeType.Mondo);
  }
}
