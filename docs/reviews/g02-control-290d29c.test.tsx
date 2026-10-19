// Independent review of the initial UI, beyond the existing cut-export guard.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CurvedStoneWorkbench } from '../../src/components/cad/CurvedStoneWorkbench';
import { resolveStoredModuleType } from '../../src/features/cotMatTien/session';

describe('Control G02: do not present invented measurements on an ambiguous restore', () => {
  it('does not fill C/h with the new-item defaults 200/20', () => {
    const stored = { tcSubMode: 'circular', tcRoundRun: 210, tcArchBellyH: 30 };
    const initialValues = {
      ...stored, moduleType: resolveStoredModuleType(stored, 'cot_mat_tien'),
    };
    const markup = renderToStaticMarkup(<CurvedStoneWorkbench initialValues={initialValues} />);
    // Optional static evidence generation. This is not a live-browser workflow.
    if (process.env.CONTROL_REVIEW_RENDER === '1') {
      const cssName = readdirSync('dist/assets').find(name => name.endsWith('.css'));
      const css = cssName ? readFileSync(`dist/assets/${cssName}`, 'utf8') : '';
      writeFileSync('docs/reviews/evidence-f01-f03/1019-r6-g02-static.html',
        `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Control G02 static render</title><style>${css}\nbody{background:#020617;color:#e2e8f0;padding:20px}main{max-width:900px;margin:auto}h1,p{margin-bottom:12px}</style><main><h1>CONTROL 290d29c — G02: BẢN RENDER TĨNH</h1><p>Hồ sơ nguồn: tcRoundRun=210, tcArchBellyH=30, thiếu C/h. Đây là hình component lúc mở, không phải biên bản chạy tương tác trình duyệt.</p>${markup}</main></html>`);
    }
    const inputs = [...markup.matchAll(/<input\b[^>]*>/g)];
    const displayed = inputs.slice(0, 2).map(([tag]) => /\bvalue="([^"]*)"/.exec(tag)?.[1]);
    expect(displayed).not.toEqual(['200', '20']);
  });

  it('blocks the manual coordinate-copy route as well as the database cut button', () => {
    const markup = renderToStaticMarkup(<CurvedStoneWorkbench initialValues={{
      moduleType: 'curved_stone_arc', tcSubMode: 'circular',
      tcRoundRun: 210, tcArchBellyH: 30,
    }} />);
    const copyButton = [...markup.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
      .find(([, , content]) => content.includes('Sao Chép Bảng'));
    const copyEnabled = Boolean(copyButton && !/\bdisabled(?:\s|=|$)/.test(copyButton[1]));
    expect(copyEnabled).toBe(false);
  });
});
