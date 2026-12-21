import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { SkisComponent } from './skis.component';

describe('Skis calculator form', () => {
  let fixture: ComponentFixture<SkisComponent>;
  let page: HTMLElement;
  const shoeSizeSelect = 'select:has(+ input#shoe-size)';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SkisComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(SkisComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  function field<T extends HTMLInputElement | HTMLSelectElement>(selector: string): T {
    const element = page.querySelector<T>(selector);
    if (!element) {
      throw new Error(`Missing form field ${selector}`);
    }
    return element;
  }

  function select(selector: string, value: string): void {
    const input = field<HTMLSelectElement>(selector);
    input.focus();
    input.value = value;
    expect(input.value).toBe(value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  }

  function enterAge(age: string): void {
    const input = field<HTMLInputElement>('#age');
    input.focus();
    input.value = age;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  }

  function showResults(): void {
    const consent = field<HTMLInputElement>('input[type="checkbox"]');
    consent.click();
    fixture.detectChanges();
  }

  function output(label: string): HTMLInputElement {
    const labels = page.querySelectorAll('.form-floating label');
    const match = [...labels].find(element => element.textContent?.trim() === label);
    const input = match?.parentElement?.querySelector('input');
    if (!input) {
      throw new Error(`Missing result field ${label}`);
    }
    return input;
  }

  function enterSkier({
    age = '10',
    height = '4\'6"-4\'10"',
    weight = '92-107',
    shoe = '7',
    type = '1',
  } = {}): void {
    enterAge(age);
    select('#height', height);
    select('#weight', weight);
    select(shoeSizeSelect, shoe);
    select('#skier-code', type);
  }

  it('reveals and clears the calculated values through the form', () => {
    enterSkier();
    expect(page.querySelector('.form-floating input')).toBeNull();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('Please agree');

    showResults();

    expect(output('Boot Size').value).toBe('25');
    expect(output('Boot Length').value).toBe('289mm');
    expect(output('Code').value).toBe('H4');
    expect(output('Value').value).toBe('3');

    const reset = [...page.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Reset');
    expect(reset).toBeDefined();
    reset?.click();
    fixture.detectChanges();

    for (const label of ['Boot Size', 'Boot Length', 'Code', 'Value']) {
      expect(output(label).value, label).toBe('');
    }
    expect(field<HTMLSelectElement>('#skier-code').value).toBe('1');
  });

  it.each([
    ['9', '1', 'G4', '2.75'],
    ['10', '1', 'H4', '3'],
    ['14', '2', 'I4', '4'],
    ['14', '3', 'J4', '5'],
    ['9', '3', 'I4', '4'],
  ])('uses the age and skier type rules for age %s and type %s', (age, type, code, value) => {
    showResults();
    enterSkier({ age, type });

    expect(output('Code').value).toBe(code);
    expect(output('Value').value).toBe(value);
  });

  it.each([
    ['4\'6"-4\'10"', '108-125', 'H4', '3'],
    ['4\'11"-5\'1"', '79-91', 'G4', '2.75'],
    ['3\'6"-3\'11"', '79-91', 'G4', '2.75'],
  ])('uses the applicable upper chart row for height %s and weight %s', (height, weight, code, value) => {
    showResults();
    enterSkier({ height, weight });

    expect(output('Code').value).toBe(code);
    expect(output('Value').value).toBe(value);
  });

  it('uses the youth shoe table and an available shell for a small skier', () => {
    showResults();
    enterSkier({ age: '3', height: '3\'0"-3\'5"', weight: '22-29', shoe: '8' });

    const shoeType = field<HTMLSelectElement>('select:has(option[value="mondo"])');
    expect(shoeType.value).toBe('youth');
    expect(output('Boot Size').value).toBe('15.5');
    expect(output('Boot Length').value).toBe('205mm');
    expect(output('Code').value).toBe('A1');
    expect(output('Value').value).toBe('0.75');
  });

  it('supports a women’s shoe size and editing the resulting Mondopoint', () => {
    showResults();
    enterSkier();
    select('select:has(option[value="mondo"])', 'womens');
    select(shoeSizeSelect, '10');

    expect(output('Boot Size').value).toBe('27.5');
    expect(output('Boot Length').value).toBe('329mm');
    expect(output('Value').value).toBe('2.75');
    expect(page.textContent).toContain('Boot size rounded up from 27');

    output('Boot Size').click();
    fixture.detectChanges();

    expect(field<HTMLSelectElement>('select:has(option[value="mondo"])').value).toBe('mondo');
    expect(field<HTMLInputElement>('#shoe-size').value).toBe('27.5');
    expect(output('Boot Length').value).toBe('329mm');
  });

  it('displays both stocked skis at a short height and recommends the longer one for Type 2', () => {
    showResults();
    enterSkier({ height: '3\'0"-3\'5"' });

    const skiOptions = [...page.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    expect(skiOptions.map(option => option.nextElementSibling?.textContent?.trim()))
      .toEqual(['67 (3\'0")', '77 (3\'3")']);
    expect(skiOptions.every(option => !option.checked)).toBe(true);

    select('#skier-code', '2');

    expect(skiOptions.map(option => option.checked)).toEqual([false, true]);
    expect(page.textContent).toContain('Recommended based off of skier type');
  });

  it('shows the shorter stock option with a warning above the stocked height ranges', () => {
    showResults();
    enterSkier({ height: '6\'5"-7\'0"' });

    expect(page.querySelector('input[type="radio"] + label')?.textContent?.trim()).toBe('157');
    expect(page.textContent).toContain('This is the closest size down');
  });

  it('explains a missing chart cell without showing a release setting', () => {
    showResults();
    enterSkier({ shoe: '1' }); // 20.5 Mondopoint, 245 mm, blank cell H2.

    expect(output('Boot Length').value).toBe('245mm');
    expect(output('Code').value).toBe('H2');
    expect(output('Value').value).toBe('');
    expect(page.textContent).toContain('No dim value found');
  });

  it.each([
    ['2', 'Minimum ski school age is 3'],
    ['15', 'Maximum ski school age is 14'],
  ])('flags age %s outside the ski school range', (age, message) => {
    enterAge(age);

    expect(field<HTMLInputElement>('#age').classList.contains('is-invalid')).toBe(true);
    expect(page.querySelector('#ageFeedback')?.textContent).toContain(message);
  });

  it('leaves an out-of-table skier code without an indicator setting', () => {
    showResults();
    enterSkier({ age: '14', height: '6\'5"-7\'0"', weight: '210-500', shoe: '11', type: '2' });

    expect(output('Code').value).toBe('N6');
    expect(output('Value').value).toBe('');
    expect(page.textContent).toContain('No dim value found');
  });

  it('does not show a release setting until the required inputs are present', () => {
    showResults();

    expect(output('Code').value).toBe('');
    expect(output('Value').value).toBe('');
    expect(page.textContent).toContain('Weight, boot length, and height required');
  });
});
