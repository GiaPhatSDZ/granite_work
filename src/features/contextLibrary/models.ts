// src/features/contextLibrary/models.ts
import type { ContextDraft, EvaluatedContextResult } from './types';
import { emptyResult, fail } from './modelHelpers';
import { getContextFields, supportedTemplateIds } from './fields';
import { landingModel, columnModel, trimModel, facadeModel } from './flatModels';
import { stairFlightModel, stairLandingLModel, entranceStepsModel, entranceUStepsModel } from './stairModels';
import { columnBaseModel, kitchenModel } from './baseKitchenModels';

export function evaluateContextDraft(d: ContextDraft): EvaluatedContextResult {
  const isSupported = supportedTemplateIds.includes(d.templateId);
  const r = emptyResult(isSupported, isSupported ? 'Đã hỗ trợ mô hình tham số' : 'Mẫu trong thư viện chưa hỗ trợ xuất phôi');

  if (!isSupported) {
    r.supported = false;
    r.fabricationReady = false;
    r.pieces = [];
    r.preliminaryPieces = [];
    return r;
  }

  const fields = getContextFields(d.templateId);
  const n: Record<string, number> = {};

  for (const field of fields) {
    const val = d.numbers[field.key];
    if (val === null || val === undefined || !Number.isFinite(val)) {
      fail(r, `Số đo ${field.label} chưa được nhập hoặc không hợp lệ.`);
      continue;
    }
    if (field.integer) {
      if (!Number.isInteger(val) || val < 1 || val >= 10000) {
        fail(r, `Số lượng ${field.label} phải là số nguyên từ 1 đến 9999.`);
        continue;
      }
    } else if (field.allowZero) {
      if (val < 0) {
        fail(r, `Kích thước ${field.label} không được âm.`);
        continue;
      }
    } else {
      if (val <= 0) {
        fail(r, `Kích thước ${field.label} phải lớn hơn 0.`);
        continue;
      }
    }
    n[field.key] = val;
  }

  if (!r.validation.isValid) {
    r.views = [];
    r.preliminaryPieces = [];
    r.pieces = [];
    r.fabricationReady = false;
    return r;
  }

  switch (d.templateId) {
    case 'TH01':
      stairFlightModel(d, r, n);
      break;
    case 'TH03':
      stairLandingLModel(d, r, n);
      break;
    case 'TC01':
      entranceStepsModel(d, r, n);
      break;
    case 'TC04':
      entranceUStepsModel(d, r, n);
      break;
    case 'CN02':
      landingModel(d, r, n);
      break;
    case 'CO02':
    case 'CO03':
      columnModel(d, r, n);
      break;
    case 'CC02':
    case 'CC03':
      columnBaseModel(d, r, n);
      break;
    case 'CH01':
    case 'CH05':
      trimModel(d, r, n);
      break;
    case 'BE01':
    case 'BE02':
      kitchenModel(d, r, n);
      break;
    case 'MT02':
    case 'MT05':
      facadeModel(d, r, n);
      break;
    default:
      r.supported = false;
      r.fabricationReady = false;
      break;
  }

  if (!r.validation.isValid) {
    r.views = [];
    r.preliminaryPieces = [];
    r.pieces = [];
    r.fabricationReady = false;
    return r;
  }

  if (d.confirmed && r.fabricationReady) {
    r.pieces = [...r.preliminaryPieces];
  } else {
    r.pieces = [];
  }

  return r;
}
