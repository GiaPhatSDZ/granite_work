// Independent Control checks. Intentionally retains the failing legacy-restore
// acceptance case until production restores a supported snapshot or blocks cuts.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { CurvedStoneWorkbench } from '../../src/components/cad/CurvedStoneWorkbench';
import { resolveStoredModuleType } from '../../src/features/cotMatTien/session';
import {
  generateHV02ConfirmationSignature,
  verifyHV02Confirmation,
  type HV02WorkItemData,
} from '../../src/features/contextLibrary/contextStorage';

const snapshot = {
  outerR: 30, innerR: 12, rotationDeg: 0, jointGapMm: 0,
  stoneThicknessMm: 18, lightMaterial: 'Trắng Ý', darkMaterial: 'Đen Tây Ninh',
};
const sha256 = (raw: string) => createHash('sha256').update(raw, 'utf8').digest('hex');
const canonical = `HV02-CONFIRMED-R30-r12-ROT0-GAP0-THK18-MAT:${JSON.stringify([snapshot.lightMaterial, snapshot.darkMaterial])}`;
const legacy = `HV02-CONFIRMED-R30-r12-ROT0-GAP0-THK18-MAT:${snapshot.lightMaterial}::${snapshot.darkMaterial}`;
function signed(confirmationSignature: string): HV02WorkItemData {
  return {
    schemaVersion: 1, type: 'hv02_star_8', ...snapshot,
    method: 'ruler_square', currentStepIdx: 0, activeTab: 'cut',
    isConfirmed: true, confirmationSignature, updatedAt: 1,
  };
}

describe('Control 41b0714: canonical digest and obsolete confirmations', () => {
  it('matches an independently computed UTF-8 SHA-256 and accepts it', () => {
    const expected = `HV02-CONFIRMED-R30-r12-SHA256:${sha256(canonical)}`;
    expect(generateHV02ConfirmationSignature(snapshot)).toBe(expected);
    expect(verifyHV02Confirmation(signed(expected))).toBe(true);
  });

  it.each([legacy, `HV02-CONFIRMED-R30-r12-SHA256:${sha256(legacy)}`])(
    'rejects obsolete raw/hash confirmation %s', (signature) => {
      expect(verifyHV02Confirmation(signed(signature))).toBe(false);
    },
  );
});

function renderedRestore(stored: Record<string, unknown>) {
  // The real production helper and component, not a copied local dispatcher.
  // Browser evidence additionally exercises App -> IndexedDB import -> Open.
  const moduleType = resolveStoredModuleType(stored, 'cot_mat_tien');
  const markup = renderToStaticMarkup(
    <CurvedStoneWorkbench initialValues={{ ...stored, moduleType }} />,
  );
  const values = [...markup.matchAll(/<input\b[^>]*>/g)]
    .map(([tag]) => /\bvalue="([^"]*)"/.exec(tag)?.[1]);
  const exportButton = [...markup.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
    .find(([, , content]) => content.includes('Thêm vào Danh Sách Cắt Phôi'));
  const canExport = Boolean(exportButton && !/\bdisabled(?:\s|=|$)/.test(exportButton[1]));
  return { moduleType, values, canExport };
}

describe('Control 41b0714: actual restored workbench values', () => {
  it('renders a supported F03 snapshot as 210/30 with its real inputs', () => {
    const result = renderedRestore({ subTab: 'arc', chordC: 210, camberH: 30 });
    expect(result.moduleType).toBe('curved_stone_arc');
    expect(result.values.slice(0, 2)).toEqual(['210', '30']);
    expect(result.canExport).toBe(true);
  });

  it('does not silently offer default 200/20 cuts for the claimed tc-only 210/30 fixture', () => {
    const result = renderedRestore({ tcSubMode: 'circular', tcRoundRun: 210, tcArchBellyH: 30 });
    // No blanket tcRoundRun -> chord conversion is prescribed: tcRoundRun
    // means tread/run width in the genuine tam-cap schema. An unsupported or
    // ambiguous imported snapshot may instead be explicitly blocked for cuts.
    const displaysClaimedDimensions = result.values[0] === '210' && result.values[1] === '30';
    expect({ displayed: result.values.slice(0, 2), canExport: result.canExport,
      preservedOrBlocked: displaysClaimedDimensions || !result.canExport })
      .toMatchObject({ preservedOrBlocked: true });
  });
});
