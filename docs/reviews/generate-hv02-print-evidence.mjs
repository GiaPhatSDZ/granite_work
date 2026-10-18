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
const model = calcHV02Star8({ outerRadiusCm: 60, innerRadiusCm: 50 });
const output = generateHV02PrintPages(model);
const html = output.fullHtml.replace(/<script>[\s\S]*?<\/script>/g, '');
await fs.writeFile(new URL('./evidence-hv02/round2-print-r60-r50.html', import.meta.url), html);
console.log(JSON.stringify({ valid: model.isValid, HE_mm: model.metrics.HE * 10, pages: output.totalPages }));
