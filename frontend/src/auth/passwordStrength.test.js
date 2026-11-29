import { describe, expect, it } from 'vitest';
import { passwordStrength } from './passwordStrength';

describe('passwordStrength', () => {
  it('goes from nothing typed to strong', () => {
    expect(passwordStrength('')).toBe(0);
    expect(passwordStrength('abc1')).toBe(1); // too short
    expect(passwordStrength('Password1')).toBe(1); // common
    expect(passwordStrength('windyhill')).toBe(2);
    expect(passwordStrength('windyhill7')).toBe(3);
    expect(passwordStrength('windy-hill-77')).toBe(4);
  });
});
