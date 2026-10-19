/**
 * HARNESS² PROBE: INVARIANT & DOMAIN VERIFICATION
 * Dual Recursion Probe for Thợ Đá CAD Pro
 * Tests Invariant-seeking (INV) and Domain Constraints (DOM)
 */
import { calcRawBrickStepDivision, calcBrickOffsetComparison, calcFixedTreadStepDivision } from '../src/engine/math/stepDivision';
import { calcSquareColumnAndBase, calcFacadeLayout } from '../src/engine/math/columnAndFacade';
import { calcArcFromChordAndCamber, calcCircularColumnStaves } from '../src/engine/math/curvedStoneGeometry';
import { generateHV02ConfirmationSignature, verifyHV02Confirmation } from '../src/features/contextLibrary/contextStorage';

let passed = 0;
let failed = 0;

function assert(condition: boolean, desc: string) {
  if (condition) {
    passed++;
    console.log(`  [PASS] ${desc}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${desc}`);
  }
}

console.log('=== HARNESS² PROBE: INVARIANT VERIFICATION (INV) ===');

// INV-01: Không làm tròn sớm các mốc đo (mốc cuối khép 100%)
{
  const r = calcRawBrickStepDivision({
    rawBrickLengthCm: 142.7,
    stepCount: 5,
    firstRiserOffsetCm: 2.5,
    lastRiserOffsetCm: 3.0,
  });
  const lastMark = r.tapeMarksFromRiser1Cm[r.tapeMarksFromRiser1Cm.length - 1];
  assert(
    Math.abs(lastMark - r.totalFinishLengthCm) < 0.001,
    `INV-01: Mốc cuối kéo thước (${lastMark}cm) khép đúng 100% chiều dài hoàn thiện (${r.totalFinishLengthCm}cm)`
  );
}

// INV-02: Phôi đá không vượt khổ slab
{
  const r = calcFacadeLayout({
    clearSpanWidthCm: 800,
    leftColumnWidthCm: 40,
    rightColumnWidthCm: 40,
    columnHeightCm: 320,
    lintelHeightCm: 60,
    soffitDepthCm: 25,
    columnReturnDepthCm: 20,
    maxSlabLengthCm: 220,
  });
  const lintelPieces = r.cutPieces.filter(
    (p) => p.id.startsWith('facade_lintel') || p.id.startsWith('facade_soffit')
  );
  const maxPieceLen = Math.max(...lintelPieces.map((p) => p.blankLengthCm));
  assert(
    maxPieceLen <= 220,
    `INV-02: Mọi phôi đà và đáy đà mặt tiền 880cm (max=${maxPieceLen}cm) đều <= maxSlabLength 220cm`
  );
}

// INV-03: Nắp đậy chân cột chữ nhật đủ 2 phương W và D
{
  const r = calcSquareColumnAndBase({
    rawWidthCm: 30,
    rawDepthCm: 80,
    clearanceCm: 2.0,
    stoneThickMm: 18,
    heightCm: 300,
    hasBase: true,
    baseTierCount: 1,
    baseTier1FlareCm: 5.0,
    hasBaseCap: true,
  });
  const frontBack = r.cutPieces.find((p) => p.id === 'base_cap_front_back');
  const sides = r.cutPieces.find((p) => p.id === 'base_cap_sides');
  assert(
    Boolean(frontBack && sides && frontBack.blankLengthCm < sides.blankLengthCm && sides.blankLengthCm >= 97.6),
    `INV-03: Nắp đậy chân cột chữ nhật 47.6x97.6cm có phôi cạnh dài ${sides?.blankLengthCm}cm >= 97.6cm`
  );
}

// INV-04: Cung tròn, Bán kính R và Góc ở tâm chính xác
{
  // Cung lớn
  const major = calcArcFromChordAndCamber({ chordLengthCm: 100, camberCm: 80, stoneWidthCm: 20 });
  const expectedTheta = (4 * Math.atan((2 * 80) / 100) * 180) / Math.PI;
  assert(
    Math.abs(major.centralAngleDeg - expectedTheta) < 0.1 && major.centralAngleDeg > 180,
    `INV-04a: Cung lớn C=100/h=80 tính đúng góc θ=${major.centralAngleDeg.toFixed(2)}° > 180°`
  );

  // Nửa vòng tròn
  const semi = calcArcFromChordAndCamber({ chordLengthCm: 100.1, camberCm: 50.05, stoneWidthCm: 20 });
  assert(
    Math.abs(semi.centralAngleDeg - 180.0) < 0.01,
    `INV-04b: Nửa vòng tròn C=100.1/h=50.05 giữ góc chính xác 180.00°`
  );
}

// INV-05: Kiểm định xuyên thủng mối ghép khi mài tròn cột
{
  let caught = false;
  try {
    calcCircularColumnStaves({
      rawDiameterCm: 100,
      clearanceCm: 2,
      stoneThickMm: 18,
      heightCm: 300,
      facetCount: 8,
    });
  } catch (err: any) {
    caught = err.message.includes('không đủ thịt mài tròn');
  }
  assert(caught, `INV-05: Từ chối cưa xẻ cột tròn D=100cm/8 múi/đá 18mm vì hụt thịt mài tròn (-2.48cm)`);
}

// INV-06: Chữ ký số SHA-256 cho trạng thái nghiệm thu
{
  const sig = generateHV02ConfirmationSignature({
    outerR: 30,
    innerR: 12,
    rotationDeg: 0,
    jointGapMm: 0,
    stoneThicknessMm: 18,
    lightMaterial: 'Trắng Ý',
    darkMaterial: 'Đen Campuchia',
  });
  const isSha256Format = sig.includes('-SHA256:') && /[0-9a-f]{64}$/.test(sig);
  assert(isSha256Format, `INV-06: Chữ ký số xác nhận chứa mã băm mật mã chuẩn SHA-256 (64 hex characters)`);
}

console.log('\n=== HARNESS² PROBE: DOMAIN VERIFICATION (DOM) ===');

// DOM-01: Không âm thầm sửa số đo thợ nhập (từ chối C <= 0)
{
  let rejected = false;
  try {
    calcArcFromChordAndCamber({ chordLengthCm: 0, camberCm: 20, stoneWidthCm: 30 });
  } catch {
    rejected = true;
  }
  assert(rejected, `DOM-01: Từ chối C=0 thay vì tự ý fallback về C=100cm`);
}

// DOM-02: Bảng đẩy cổ bậc thứ nhất chính xác theo hợp đồng
{
  const cmp = calcBrickOffsetComparison({
    stepCount: 5,
    fixedTreadCm: 32,
    nosingCm: 2,
    overlapCm: 1,
    firstRiserOffsetCm: 2.5,
    rawBrickRunCm: 28.5,
  });
  const step1Offset = cmp.stepDetails[0].mortarOffsetFromBrickCm;
  assert(
    step1Offset === 10.0,
    `DOM-02: Cổ bậc 1 đẩy thêm 7.5cm + 2.5cm cốt đầu = 10.0cm (chính xác theo hợp đồng xưởng)`
  );
}

// DOM-03: Không tự ý thêm phôi cổ bậc khi thợ không chọn
{
  const r = calcArcFromChordAndCamber({ chordLengthCm: 200, camberCm: 20, stoneWidthCm: 30 });
  const hasRiser = r.cutPieces.some((p) => p.id === 'curved_riser_strip');
  assert(!hasRiser, `DOM-03: Không tự ý sinh phôi cổ bậc cong 15cm khi hasRiser !== true`);
}

console.log(`\n========================================`);
console.log(`Harness² Probe Kết thúc: ${passed} PASS, ${failed} FAIL`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log(`Toàn bộ Invariants và Guardrails ĐẠT 100%!`);
}
