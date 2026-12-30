// WCAG contrast (#371). The house's own colours are checked in tests/knights/ui.test.ts.
import { describe, expect, it } from 'vitest';
import { contrastRatio, parseColor } from '../../src/ui/contrast';
import { NIGHT } from '../../src/knights/ui/tokens';
import { COLOR_TOKENS } from '../../src/ui/tokens';

describe('contrast', () => {
  it('measures as WCAG does', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21);
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21);
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1);
    // #767676 on white is the classic just-passing grey.
    expect(contrastRatio('#767676', '#ffffff')).toBeGreaterThan(4.5);
    expect(contrastRatio('#777777', '#ffffff')).toBeLessThan(4.5);
  });

  it('reads hex and rgba, and judges a translucent background at its worst', () => {
    expect(parseColor('#0e1630')).toEqual([14, 22, 48, 1]);
    expect(parseColor('rgba(14, 22, 48, 0.97)')).toEqual([14, 22, 48, 0.97]);
    expect(contrastRatio('#ffffff', 'rgba(0, 0, 0, 0.5)')).toBeLessThan(contrastRatio('#ffffff', '#000000'));
  });

  it('the rotate card reads, and wears the house’s colours', () => {
    const { field, line, text, text2, accent } = COLOR_TOKENS;
    for (const colour of [text, text2, accent]) expect(contrastRatio(colour, field)).toBeGreaterThanOrEqual(4.5);
    expect([field, line, text, text2, accent]).toEqual([NIGHT.ink, NIGHT.line, NIGHT.text, NIGHT.soft, NIGHT.gold]);
  });
});
