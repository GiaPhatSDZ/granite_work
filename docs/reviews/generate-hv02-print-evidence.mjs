// Export current print output for read-only Control inspection.
import fs from 'node:fs/promises';
import ts from 'typescript';

async function loadPureTs(relativePath) {
  const source = await fs.readFile(new URL(relativePath, import.meta.url), 'utf8');
  const code = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
}

const { calcHV02Star8 } = await loadPureTs('../../src/engine/math/hv02Star8.ts');
const { generateHV02PrintPages } = await loadPureTs('../../src/engine/math/hv02PrintTiling.ts');

// 1. Ca chuẩn thực địa R = 30 cm, r = 12 cm (Bông sao đường kính 60 cm thông dụng)
const model30_12 = calcHV02Star8({ outerRadiusCm: 30, innerRadiusCm: 12 });
const output30_12 = generateHV02PrintPages(model30_12);
await fs.writeFile(
  new URL('./evidence-hv02/workshop-jig-30-12.html', import.meta.url),
  output30_12.fullHtml.replace(/<script>[\s\S]*?<\/script>/g, '')
);

// 2. Ca eo rộng R = 60 cm, r = 50 cm (Bông sao đường kính 120 cm eo lớn)
const model60_50 = calcHV02Star8({ outerRadiusCm: 60, innerRadiusCm: 50 });
const output60_50 = generateHV02PrintPages(model60_50);
await fs.writeFile(
  new URL('./evidence-hv02/workshop-jig-60-50.html', import.meta.url),
  output60_50.fullHtml.replace(/<script>[\s\S]*?<\/script>/g, '')
);
await fs.writeFile(
  new URL('./evidence-hv02/round2-print-r60-r50.html', import.meta.url),
  output60_50.fullHtml.replace(/<script>[\s\S]*?<\/script>/g, '')
);

console.log(JSON.stringify({
  case_30_12: { valid: model30_12.isValid, HE_mm: model30_12.metrics.HE * 10, pages: output30_12.totalPages },
  case_60_50: { valid: model60_50.isValid, HE_mm: model60_50.metrics.HE * 10, pages: output60_50.totalPages }
}));
