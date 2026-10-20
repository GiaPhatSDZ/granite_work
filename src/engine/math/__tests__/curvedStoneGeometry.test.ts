import { describe, expect, it } from 'vitest';
import { calcArcFromChordAndCamber, calcCircularColumnStaves } from '../curvedStoneGeometry';

describe('F03: Bộ tính toán hình học thực chiến cho Phần Tròn & Cong', () => {
  describe('Đo Cung Tròn (calcArcFromChordAndCamber)', () => {
    it('tính chính xác bán kính R, chiều dài cung và khổ phôi bao từ Dây cung C và Độ vồng h', () => {
      // Dây cung C = 200cm, Độ vồng h = 20cm, Bản rộng bậc W = 30cm
      // R = 200^2 / (8 * 20) + 20 / 2 = 40000 / 160 + 10 = 250 + 10 = 260cm
      const res = calcArcFromChordAndCamber({
        chordLengthCm: 200,
        camberCm: 20,
        stoneWidthCm: 30,
        stoneThickMm: 18,
        cutMarginCm: 2.0,
        hasRiser: true,
        riserHeightCm: 15,
      });

      expect(res.radiusCm).toBe(260);
      expect(res.outerRadiusCm).toBe(260);
      expect(res.innerRadiusCm).toBe(230); // 260 - 30 = 230cm
      expect(res.centralAngleDeg).toBeCloseTo(45.2, 1);
      expect(res.arcLengthCm).toBeCloseTo(205.3, 1);

      // Khổ phôi bao chữ nhật: Rộng = W + h + margin = 30 + 20 + 2 = 52cm; Dài = C + 2*margin = 200 + 4 = 204cm
      expect(res.blank.widthCm).toBe(52);
      expect(res.blank.lengthCm).toBe(204);

      // Phôi cắt: gồm 1 phôi bao đá cong và 1 chỉ đứng cổ bậc uốn cong
      expect(res.cutPieces).toHaveLength(2);
      expect(res.cutPieces[0].id).toBe('curved_stone_blank');
      expect(res.cutPieces[1].id).toBe('curved_riser_strip');
    });

    it('tự động sinh bảng tọa độ lấy dấu dưỡng cong 1:1 theo mốc 10cm dọc dây cung', () => {
      const res = calcArcFromChordAndCamber({
        chordLengthCm: 200,
        camberCm: 20,
        stoneWidthCm: 30,
      });

      const pts = res.templatePoints;
      expect(pts.length).toBeGreaterThanOrEqual(21); // Từ 0 đến 200cm mỗi 10cm + các mốc
      // Mút 0: y = 0
      expect(pts[0].xCm).toBe(0);
      expect(pts[0].yCm).toBe(0);

      // Trung điểm x = 100: y = h = 20cm
      const midPoint = pts.find((p) => p.xCm === 100);
      expect(midPoint).toBeDefined();
      expect(midPoint?.yCm).toBe(20);

      // Mút cuối x = 200: y = 0
      expect(pts[pts.length - 1].xCm).toBe(200);
      expect(pts[pts.length - 1].yCm).toBe(0);

      // Tính đối xứng qua trung điểm: y(90) == y(110)
      const p90 = pts.find((p) => p.xCm === 90);
      const p110 = pts.find((p) => p.xCm === 110);
      expect(p90?.yCm).toBe(p110?.yCm);
      expect(p90?.yCm).toBeLessThan(20);
      expect(p90?.yCm).toBeGreaterThan(19);
    });

    it('nhận biết bán kính lớn không thể quay compa và đưa ra chỉ dẫn chấm điểm tọa độ', () => {
      // Dây cung 300cm, vồng chỉ 5cm -> Bán kính R = 300^2 / 40 + 2.5 = 2252.5cm (~22.5m)
      const res = calcArcFromChordAndCamber({
        chordLengthCm: 300,
        camberCm: 5,
        stoneWidthCm: 30,
      });

      expect(res.radiusCm).toBe(2252.5);
      expect(res.craftsmanGuide.canUseCompass).toBe(false);
      expect(res.craftsmanGuide.compassAdvice).toContain('quá lớn');
      expect(res.craftsmanGuide.compassAdvice).toContain('Không đủ sân quay compa');
    });

    it('hướng dẫn dựng dưỡng cung lớn toàn diện (h > C/2) gồm cả compa tâm thực và uốn nẹp chu vi', () => {
      // Dây 100cm, Bụng vồng 80cm (cung lớn)
      const res = calcArcFromChordAndCamber({
        chordLengthCm: 100,
        camberCm: 80,
        stoneWidthCm: 25,
      });

      expect(res.centralAngleDeg).toBeGreaterThan(180);
      expect(res.craftsmanGuide.templateAdvice).toContain('Cung lớn');
      expect(res.craftsmanGuide.templateAdvice).toContain('Quay compa tâm thực');
      expect(res.craftsmanGuide.templateAdvice).toContain('Uốn nẹp theo thứ tự chu vi');
      expect(res.craftsmanGuide.templateAdvice).toContain('cực biên trái');
      expect(res.craftsmanGuide.templateAdvice).toContain('cực biên phải');
      expect(res.craftsmanGuide.templateAdvice).toContain('đường cắt mép trong');
    });

    it('tùy biến bù mòi và kích thước chỉ đứng cổ bậc cong', () => {
      const res = calcArcFromChordAndCamber({
        chordLengthCm: 200,
        camberCm: 20,
        stoneWidthCm: 30,
        hasRiser: true,
        riserHeightCm: 16.5,
        riserMarginCm: 6.0,
      });

      const riserPiece = res.cutPieces.find((p) => p.id === 'curved_riser_strip');
      expect(riserPiece).toBeDefined();
      expect(riserPiece?.blankWidthCm).toBe(16.5);
      expect(riserPiece?.blankLengthCm).toBe(Math.round((res.arcLengthCm + 6.0) * 10) / 10);
      expect(riserPiece?.markingInstructions[0]).toContain('+ 6cm bù mòi');
    });
  });

  describe('Chia múi ốp Cột Tròn (calcCircularColumnStaves)', () => {
    it('tính góc vát lưỡi cưa và bề rộng phôi nan đá cho cột tròn 12 múi', () => {
      // Cột bê tông thô phi 36cm, hở keo 2cm, đá dày 20mm (2cm), cao 300cm, 12 múi
      // D_hoàn thiện = 36 + 2 * (2 + 2) = 44cm (R = 22cm)
      // Góc vát lưỡi cưa = 180 / 12 = 15°
      // Bề rộng nan đá ngoại tiếp W_out = 2 * 22 * tan(15°) = 44 * 0.26795 = 11.8cm
      const res = calcCircularColumnStaves({
        rawDiameterCm: 36,
        clearanceCm: 2.0,
        stoneThickMm: 20,
        heightCm: 300,
        facetCount: 12,
      });

      expect(res.finishDiameterCm).toBe(44);
      expect(res.finishRadiusCm).toBe(22);
      expect(res.bladeTiltAngleDeg).toBe(15);
      expect(res.staveOuterWidthCm).toBe(11.8);
      expect(res.staveInnerWidthCm).toBeLessThan(res.staveOuterWidthCm);
      expect(res.blankWidthCm).toBe(12.3); // 11.8 + 0.5cm

      // Danh mục phôi gồm 1 mục với 12 thanh phôi
      expect(res.cutPieces).toHaveLength(1);
      expect(res.cutPieces[0].quantity).toBe(12);
      expect(res.cutPieces[0].blankWidthCm).toBe(12.3);
      expect(res.cutPieces[0].blankLengthCm).toBe(300);
      expect(res.cutPieces[0].markingInstructions[1]).toContain('Nghiêng lưỡi cưa máy đúng 15°');

      // 5 bước quy trình thợ đá
      expect(res.craftsmanSteps).toHaveLength(5);
      expect(res.craftsmanSteps[0]).toContain('Bước 1');
      expect(res.craftsmanSteps[4]).toContain('Mài tròn và đánh bóng');
    });

    it('tính chuẩn cho cột tròn 8 múi và 16 múi', () => {
      // 8 múi: góc vát = 180 / 8 = 22.5°
      const res8 = calcCircularColumnStaves({
        rawDiameterCm: 30,
        clearanceCm: 2.0,
        stoneThickMm: 18,
        heightCm: 250,
        facetCount: 8,
      });
      expect(res8.bladeTiltAngleDeg).toBe(22.5);
      expect(res8.cutPieces[0].quantity).toBe(8);

      // 16 múi: góc vát = 180 / 16 = 11.25°
      const res16 = calcCircularColumnStaves({
        rawDiameterCm: 50,
        clearanceCm: 2.0,
        stoneThickMm: 18,
        heightCm: 350,
        facetCount: 16,
      });
      expect(res16.bladeTiltAngleDeg).toBe(11.25);
      expect(res16.cutPieces[0].quantity).toBe(16);
    });
  });
});
