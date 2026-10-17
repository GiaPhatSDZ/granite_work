// src/engine/math/__tests__/goldenProportions.test.ts
import { describe, it, expect } from 'vitest';
import {
  calcLandingProportionOptions,
  analyzeFlightStepGeometry,
  calcAvailablePatternZone,
  PHI,
  GOLDEN_BORDER_RATIO,
} from '../goldenProportions';

describe('KIỂM THỬ TỶ LỆ VÀNG & HÌNH HỌC THỰC CHIẾN (goldenProportions.ts)', () => {
  describe('1. calcLandingProportionOptions', () => {
    it('Chặn dữ liệu kích thước nơi ráp vô lý (<= 0, NaN, Infinity)', () => {
      const resZero = calcLandingProportionOptions({ lengthCm: 0, widthCm: 90, currentBorderCm: 15 });
      expect(resZero.isValidSiteSize).toBe(false);
      expect(resZero.error).toContain('hữu hạn lớn hơn 0');

      const resNaN = calcLandingProportionOptions({ lengthCm: NaN, widthCm: 90, currentBorderCm: 15 });
      expect(resNaN.isValidSiteSize).toBe(false);

      const resInf = calcLandingProportionOptions({ lengthCm: 120, widthCm: Infinity, currentBorderCm: 15 });
      expect(resInf.isValidSiteSize).toBe(false);
    });

    it('Giữ nguyên số lẻ chính xác do thợ nhập (17.25cm), không làm tròn sớm', () => {
      const res = calcLandingProportionOptions({
        lengthCm: 120,
        widthCm: 90,
        currentBorderCm: 17.25,
      });

      expect(res.isValidSiteSize).toBe(true);
      expect(res.currentApplied.appliedBorderWidthCm).toBe(17.25);
      // 120 - 2 * 17.25 = 85.5
      expect(res.currentApplied.coreLengthCm).toBe(85.5);
      // 90 - 2 * 17.25 = 55.5
      expect(res.currentApplied.coreWidthCm).toBe(55.5);
      expect(res.currentApplied.isValid).toBe(true);
      expect(res.currentApplied.shortSideRatioPct).toBeCloseTo((17.25 / 90) * 100, 1);
    });

    it('Tạo đủ 3 phương án gợi ý theo cạnh ngắn', () => {
      const res = calcLandingProportionOptions({
        lengthCm: 100,
        widthCm: 100,
        currentBorderCm: 18,
      });

      expect(res.suggestions.length).toBe(3);
      const [slender, golden, wide] = res.suggestions;

      expect(slender.id).toBe('slender');
      expect(slender.appliedBorderWidthCm).toBe(16.0); // 100 * 0.16

      expect(golden.id).toBe('golden_short_side');
      expect(golden.appliedBorderWidthCm).toBeCloseTo(100 * GOLDEN_BORDER_RATIO, 1); // ~19.1cm

      expect(wide.id).toBe('wide_border');
      expect(wide.appliedBorderWidthCm).toBe(23.0); // 100 * 0.23
    });

    it('Báo lỗi khi viền vượt quá một nửa cạnh ngắn làm nhân <= 0', () => {
      const res = calcLandingProportionOptions({
        lengthCm: 90,
        widthCm: 90,
        currentBorderCm: 48, // 48 * 2 = 96 > 90
      });

      expect(res.currentApplied.isValid).toBe(false);
      expect(res.currentApplied.note).toContain('vượt quá một nửa cạnh ngắn');
    });
  });

  describe('2. analyzeFlightStepGeometry', () => {
    it('Chặn dữ liệu âm, bằng 0, không nguyên hoặc NaN', () => {
      const resInvalid = analyzeFlightStepGeometry({
        flightElevationHCm: -100,
        flightNetRunLCm: 240,
        riserCount: 10,
        treadCount: 9,
      });
      expect(resInvalid.isValid).toBe(false);

      const resFloatSteps = analyzeFlightStepGeometry({
        flightElevationHCm: 180,
        flightNetRunLCm: 240,
        riserCount: 9.5,
        treadCount: 9,
      });
      expect(resFloatSteps.isValid).toBe(false);
    });

    it('Tính chính xác chiều cao cổ bậc h, mặt bậc d và chỉ số Blondel 2h+d', () => {
      const res = analyzeFlightStepGeometry({
        flightElevationHCm: 165,
        flightNetRunLCm: 270,
        riserCount: 10,
        treadCount: 10,
      });

      expect(res.isValid).toBe(true);
      expect(res.riseHCm).toBe(16.5);
      expect(res.runDCm).toBe(27.0);
      // Blondel = 2 * 16.5 + 27 = 60.0
      expect(res.blondelCm).toBe(60.0);
      expect(res.isWithinBlondelReferenceRange).toBe(true);
      expect(res.goldenReferenceRatio).toBeCloseTo(PHI, 2);
    });

    it('Đánh giá đúng khi chỉ số Blondel nằm ngoài khoảng 60-66cm', () => {
      const res = analyzeFlightStepGeometry({
        flightElevationHCm: 200,
        flightNetRunLCm: 200,
        riserCount: 10,
        treadCount: 10,
      });

      expect(res.isValid).toBe(true);
      expect(res.riseHCm).toBe(20.0);
      expect(res.runDCm).toBe(20.0);
      // Blondel = 2 * 20 + 20 = 60cm
      // Hãy thử ca vượt ngoài:
      const resOut = analyzeFlightStepGeometry({
        flightElevationHCm: 210,
        flightNetRunLCm: 300,
        riserCount: 10,
        treadCount: 10,
      });
      // 2 * 21 + 30 = 72cm > 66cm
      expect(resOut.blondelCm).toBe(72.0);
      expect(resOut.isWithinBlondelReferenceRange).toBe(false);
      expect(resOut.blondelStatusLabel).toContain('Ngoài khoảng');
    });
  });

  describe('3. calcAvailablePatternZone', () => {
    it('Chặn dữ liệu khoảng lùi hoặc kích thước nhân không hợp lệ', () => {
      const resInvalid = calcAvailablePatternZone({
        coreLengthCm: -50,
        coreWidthCm: 50,
        patternMarginCm: 5,
      });
      expect(resInvalid.isValid).toBe(false);

      const resMarginTooLarge = calcAvailablePatternZone({
        coreLengthCm: 50,
        coreWidthCm: 50,
        patternMarginCm: 26, // 26 * 2 = 52 > 50
      });
      expect(resMarginTooLarge.isValid).toBe(false);
      expect(resMarginTooLarge.error).toContain('vùng đặt hoa văn <= 0');
    });

    it('Hỗ trợ đầy đủ các mẫu cánh sao 3, 4, 5, 6, 8 cánh với tỷ lệ eo tương ứng', () => {
      const points = [3, 4, 5, 6, 8] as const;
      for (const p of points) {
        const res = calcAvailablePatternZone({
          coreLengthCm: 80,
          coreWidthCm: 80,
          patternMarginCm: 5,
          starPoints: p,
        });

        expect(res.isValid).toBe(true);
        expect(res.starPoints).toBe(p);
        expect(res.availLengthCm).toBe(70);
        expect(res.availWidthCm).toBe(70);
        expect(res.maxPatternDiameterCm).toBe(70);
        expect(res.patternRadiusCm).toBe(35);
        expect(res.starWaistRadiusCm).toBeGreaterThan(0);
      }
    });

    it('Hỗ trợ tỷ lệ eo tùy chỉnh customWaistRatioPct', () => {
      const res = calcAvailablePatternZone({
        coreLengthCm: 100,
        coreWidthCm: 100,
        patternMarginCm: 10,
        starPoints: 8,
        customWaistRatioPct: 40.0,
      });

      expect(res.isValid).toBe(true);
      expect(res.appliedWaistPct).toBe(40.0);
      // Radius = (100 - 20) / 2 = 40. Waist = 40 * 0.4 = 16.0
      expect(res.patternRadiusCm).toBe(40);
      expect(res.starWaistRadiusCm).toBe(16.0);
    });

    it('Cảnh báo khi đường kính hoa văn < 12cm', () => {
      const res = calcAvailablePatternZone({
        coreLengthCm: 20,
        coreWidthCm: 20,
        patternMarginCm: 5, // Khổ còn 10cm < 12cm
        starPoints: 8,
      });

      expect(res.isValid).toBe(true);
      expect(res.maxPatternDiameterCm).toBe(10);
      expect(res.warnings.length).toBeGreaterThan(0);
      expect(res.warnings[0]).toContain('khá nhỏ');
    });
  });
});
