// src/features/contextLibrary/__tests__/hv02Signature.test.ts
// H01: confirmationSignature phai la SHA-256 tren snapshot da chuan hoa.
import { describe, expect, it } from 'vitest';
import {
  createHV02ConfirmationFingerprint,
  generateHV02ConfirmationSignature,
  verifyHV02Confirmation,
  type HV02WorkItemData,
} from '../contextStorage';

const snapshot = {
  outerR: 30,
  innerR: 12,
  rotationDeg: 0,
  jointGapMm: 0,
  stoneThicknessMm: 18,
  lightMaterial: 'Trắng Ý',
  darkMaterial: 'Đen Tây Ninh',
};

function makeData(overrides: Partial<HV02WorkItemData> = {}): HV02WorkItemData {
  return {
    schemaVersion: 1,
    type: 'hv02_star_8',
    ...snapshot,
    method: 'ruler_square',
    currentStepIdx: 0,
    activeTab: 'cut',
    isConfirmed: true,
    confirmationSignature: generateHV02ConfirmationSignature(snapshot),
    updatedAt: 1,
    ...overrides,
  };
}

describe('H01: chỉ chấp nhận chữ ký SHA-256', () => {
  it('chấp nhận bản số đo có chữ ký SHA-256 đúng', () => {
    expect(verifyHV02Confirmation(makeData())).toBe(true);
  });

  it('từ chối legacy fingerprint HV02-CONFIRMED-...-MAT kể cả khi số đo khớp', () => {
    const legacy = createHV02ConfirmationFingerprint(snapshot);
    expect(legacy).toContain('-MAT:');
    expect(
      verifyHV02Confirmation(makeData({ confirmationSignature: legacy }))
    ).toBe(false);
  });

  it('từ chối khi số đo bị đổi sau lúc ký', () => {
    const signed = makeData();
    expect(
      verifyHV02Confirmation({ ...signed, lightMaterial: 'Trắng Bến Tre' })
    ).toBe(false);
  });

  it('chữ ký SHA-256 thay đổi khi đổi vật liệu, góc xoay hoặc ron', () => {
    const base = generateHV02ConfirmationSignature(snapshot);
    expect(generateHV02ConfirmationSignature({ ...snapshot, lightMaterial: 'X' })).not.toBe(base);
    expect(generateHV02ConfirmationSignature({ ...snapshot, rotationDeg: 15 })).not.toBe(base);
    expect(generateHV02ConfirmationSignature({ ...snapshot, jointGapMm: 1 })).not.toBe(base);
  });
});
