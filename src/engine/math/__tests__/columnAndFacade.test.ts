import { describe, expect, it } from 'vitest';
import { calcSquareColumnAndBase, calcFacadeLayout } from '../columnAndFacade';

describe('F02: Bộ tính toán bóc tách phôi Cột vuông, Chân cột giật cấp và Mặt tiền đá', () => {
  describe('Cột vuông và Chân cột giật cấp (calcSquareColumnAndBase)', () => {
    it('tính chính xác kích thước hoàn thiện và phôi líp mòi 45 độ có trừ lùi mũi chống mẻ', () => {
      // Cốt thô: 30x30cm, hở keo 2cm, đá dày 18mm (1.8cm), cao 300cm
      // Phủ bì = 30 + 2 * (2.0 + 1.8) = 37.6cm
      // Líp 45 độ trừ lùi 1mm (0.1cm mỗi đầu = 0.2cm):
      // Chiều rộng phôi = 37.6 - 0.2 = 37.4cm
      const res = calcSquareColumnAndBase({
        rawWidthCm: 30,
        rawDepthCm: 30,
        clearanceCm: 2.0,
        stoneThickMm: 18,
        heightCm: 300,
        cornerJoint: 'miter_45',
        miterPullbackMm: 1.0,
        hasBase: false,
      });

      expect(res.finishWidthCm).toBe(37.6);
      expect(res.finishDepthCm).toBe(37.6);
      expect(res.frontBackPieceWidthCm).toBe(37.4);
      expect(res.sidePieceWidthCm).toBe(37.4);
      expect(res.cutPieces).toHaveLength(2); // 1 cặp trước/sau + 1 cặp hông
      expect(res.cutPieces[0].blankWidthCm).toBe(37.4);
      expect(res.cutPieces[0].blankLengthCm).toBe(300);
      expect(res.cutPieces[0].markingInstructions[1]).toContain('Cắt líp mòi 45°');
      expect(res.craftsmanGuidelines.length).toBeGreaterThanOrEqual(5);
    });

    it('tính chuẩn kích thước ghép chồng mí (bắt cạnh lộ mạch): mặt tiền phủ bì, mặt hông lọt lòng', () => {
      // Cốt thô 40x40cm, hở keo 2cm, đá dày 20mm (2cm)
      // Phủ bì = 40 + 2 * (2 + 2) = 48cm
      // Tấm mặt trước/sau: 48cm
      // Tấm hông: 48 - 2 * 2 = 44cm
      const res = calcSquareColumnAndBase({
        rawWidthCm: 40,
        rawDepthCm: 40,
        clearanceCm: 2.0,
        stoneThickMm: 20,
        heightCm: 280,
        cornerJoint: 'butt_overlap',
        hasBase: false,
      });

      expect(res.finishWidthCm).toBe(48);
      expect(res.finishDepthCm).toBe(48);
      expect(res.frontBackPieceWidthCm).toBe(48);
      expect(res.sidePieceWidthCm).toBe(44);
      expect(res.cutPieces[1].blankWidthCm).toBe(44);
      expect(res.cutPieces[1].markingInstructions[1]).toContain('Cắt thẳng lọt lòng');
    });

    it('bóc tách đầy đủ chân cột giật 2 cấp và nắp đậy mặt trên', () => {
      // Cột hoàn thiện 37.6 x 37.6cm
      // Cấp 1 (đế dưới): nhô 5cm -> rộng 37.6 + 10 = 47.6cm, cao 15cm
      // Cấp 2 (đế trên): nhô 2.5cm -> rộng 37.6 + 5 = 42.6cm, cao 10cm
      const res = calcSquareColumnAndBase({
        rawWidthCm: 30,
        rawDepthCm: 30,
        clearanceCm: 2.0,
        stoneThickMm: 18,
        heightCm: 300,
        hasBase: true,
        baseTierCount: 2,
        baseTier1FlareCm: 5.0,
        baseTier1HeightCm: 15,
        baseTier2FlareCm: 2.5,
        baseTier2HeightCm: 10,
        hasBaseCap: true,
      });

      expect(res.baseConfig).toBeDefined();
      expect(res.baseConfig?.tier1.widthCm).toBe(47.6);
      expect(res.baseConfig?.tier1.heightCm).toBe(15);
      expect(res.baseConfig?.tier2?.widthCm).toBe(42.6);
      expect(res.baseConfig?.tier2?.heightCm).toBe(10);
      expect(res.baseConfig?.capWidthCm).toBe(42.6);
      expect(res.baseConfig?.shoulder?.flareStepCm).toBe(2.5);

      // Phôi: 2 thân cột + 2 cấp 1 (mặt + hông) + 2 cấp 2 (mặt + hông) + 2 vai cấp 1 + 2 nắp đậy (trước/sau + hông) = 10 danh mục phôi
      expect(res.cutPieces.length).toBe(10);
      const capPieces = res.cutPieces.filter((p) => p.id.startsWith('base_cap'));
      const shoulderPieces = res.cutPieces.filter((p) => p.id.startsWith('base_tier1_shoulder'));
      expect(capPieces.length).toBe(2);
      expect(shoulderPieces.length).toBe(2);
      expect(shoulderPieces[0].blankLengthCm).toBe(49.6); // 47.6 + 2
      expect(shoulderPieces[0].blankWidthCm).toBe(4.5); // 2.5 + 2
      expect(capPieces[0].quantity).toBe(2);
      expect(capPieces[1].quantity).toBe(2);
    });
  });

  describe('Mặt tiền đá hoa cương (calcFacadeLayout)', () => {
    it('chia 1 tấm đà ngang nguyên khối khi tổng chiều ngang nằm gọn trong khổ slab', () => {
      // Cửa lọt lòng 120cm, cột trái 30cm, cột phải 30cm -> Tổng rộng 180cm <= maxSlab 220cm
      const res = calcFacadeLayout({
        clearSpanWidthCm: 120,
        leftColumnWidthCm: 30,
        rightColumnWidthCm: 30,
        columnHeightCm: 280,
        lintelHeightCm: 50,
        soffitDepthCm: 20,
        columnReturnDepthCm: 15,
        maxSlabLengthCm: 220,
      });

      expect(res.totalWidthCm).toBe(180);
      expect(res.totalHeightCm).toBe(330);
      expect(res.lintelJointLayout.pieceCount).toBe(1);
      expect(res.lintelJointLayout.layoutDescription).toContain('1 tấm đà nguyên dài 180cm');

      // Có cột trái, cột phải, ốp hồi hông, đáy đà, và đà nguyên
      expect(res.cutPieces.some((p) => p.id === 'facade_lintel_full')).toBe(true);
      expect(res.cutPieces.some((p) => p.id === 'facade_soffit')).toBe(true);
      expect(res.cutPieces.some((p) => p.id === 'facade_column_left')).toBe(true);
      expect(res.cutPieces.some((p) => p.id === 'facade_column_returns')).toBe(true);
      expect(res.installationSteps.length).toBeGreaterThanOrEqual(5);
    });

    it('chia 3 tấm đà ngang đối xứng qua tim cửa khi mặt tiền lớn (260cm cửa + 40cm + 40cm = 340cm)', () => {
      // Tổng rộng 340cm > 220cm.
      // Tấm giữa ôm tim cửa (khoảng 0.7 * 260 = 182cm), 2 tấm biên mỗi bên = (340 - 182)/2 = 79cm
      const res = calcFacadeLayout({
        clearSpanWidthCm: 260,
        leftColumnWidthCm: 40,
        rightColumnWidthCm: 40,
        columnHeightCm: 320,
        lintelHeightCm: 60,
        soffitDepthCm: 25,
        columnReturnDepthCm: 20,
        maxSlabLengthCm: 220,
      });

      expect(res.totalWidthCm).toBe(340);
      expect(res.lintelJointLayout.pieceCount).toBe(3);
      expect(res.lintelJointLayout.centerPieceWidthCm).toBe(182);
      expect(res.lintelJointLayout.sidePieceWidthCm).toBe(79);
      expect(res.lintelJointLayout.isSymmetrical).toBe(true);

      const centerPiece = res.cutPieces.find((p) => p.id === 'facade_lintel_center');
      const sidePiece = res.cutPieces.find((p) => p.id === 'facade_lintel_sides');
      expect(centerPiece?.blankLengthCm).toBe(182);
      expect(sidePiece?.blankLengthCm).toBe(79);
      expect(sidePiece?.quantity).toBe(2);

      // Bước 5 hướng dẫn chuẩn cho 3 tấm đối xứng qua tim
      expect(res.installationSteps[4]).toContain('3 tấm đối xứng');
      expect(res.installationSteps[4]).toContain('Canh tấm giữa 182cm đúng tim cửa');
      expect(res.installationSteps[5]).toContain('khe ron kỹ thuật 1.5 - 2.0mm');
    });

    it('thích ứng hướng dẫn lắp dựng đà ngang theo từng phương án chia (1 tấm, 2 tấm, K tấm)', () => {
      // 1 tấm
      const res1 = calcFacadeLayout({
        clearSpanWidthCm: 100,
        leftColumnWidthCm: 25,
        rightColumnWidthCm: 25,
        columnHeightCm: 260,
        lintelHeightCm: 40,
        soffitDepthCm: 20,
        columnReturnDepthCm: 15,
        maxSlabLengthCm: 220,
      });
      expect(res1.lintelJointLayout.pieceCount).toBe(1);
      expect(res1.installationSteps[4]).toContain('nguyên tấm');

      // 2 tấm
      const res2 = calcFacadeLayout({
        clearSpanWidthCm: 240,
        leftColumnWidthCm: 25,
        rightColumnWidthCm: 25,
        columnHeightCm: 260,
        lintelHeightCm: 40,
        soffitDepthCm: 20,
        columnReturnDepthCm: 15,
        maxSlabLengthCm: 200,
      });
      if (res2.lintelJointLayout.pieceCount === 2) {
        expect(res2.installationSteps[4]).toContain('2 tấm nối tim cửa');
      }

      // K tấm không đối xứng (cột lệch)
      const resK = calcFacadeLayout({
        clearSpanWidthCm: 350,
        leftColumnWidthCm: 30,
        rightColumnWidthCm: 50,
        columnHeightCm: 260,
        lintelHeightCm: 40,
        soffitDepthCm: 20,
        columnReturnDepthCm: 15,
        maxSlabLengthCm: 150,
      });
      expect(resK.lintelJointLayout.pieceCount).toBeGreaterThanOrEqual(3);
      expect(resK.installationSteps[4]).toContain('chia đều');
      expect(resK.installationSteps[5]).toContain('1.5 - 2.0mm');
    });
  });
});
