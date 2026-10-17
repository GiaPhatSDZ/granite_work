import type { ContextNumberField } from './types';
type Spec = [string, string, number, ('zero' | 'count')?];
const base: Spec[] = [['width','Rộng hoàn thiện',90],['height','Cao hoàn thiện',100]];
const flight: Spec[] = [['rise','Tổng cao hoàn thiện vế 1',165],['run','Tổng chạy hoàn thiện vế 1',270],['riserCount','Số cổ vế 1',10,'count'],['treadCount','Số mặt vế 1',10,'count'],['width','Rộng vế 1',90]];
const trim: Spec[] = [['length','Chiều dài thanh',100],['height','Cao tiết diện',8],['depth','Sâu tiết diện',5]];
const kitchen: Spec[] = [['length','Dài ngoài toàn cánh chính',240],['depth','Sâu cánh chính',60]];
const entrance: Spec[] = [['count','Số mặt bậc (không gồm sân trên)',3,'count'],['width','Rộng sân trên / giữa hai hồi',200],['depth','Sâu mỗi mặt bậc',30],['rise','Tổng cao hoàn thiện',45]];
const definitions: Record<string, Spec[]> = {
  TH01: flight,
  TH03: [...flight,['rise2','Tổng cao vế 2',160],['run2','Tổng chạy vế 2',250],['riserCount2','Số cổ vế 2',8,'count'],['treadCount2','Số mặt vế 2',9,'count'],['width2','Rộng vế 2',100],['landingLength','Ô nghỉ theo trục X (đón rộng vế 2)',100],['landingWidth','Ô nghỉ theo trục Y (đón rộng vế 1)',90]],
  TC01: entrance,
  TC04: [...entrance,['leftReturn','Dài hồi trái từ mép sân trên',100],['rightReturn','Dài hồi phải từ mép sân trên',140],['platformDepth','Sâu sân trên',60]],
  CN02: [['length','Dài phủ bì',120],['width','Rộng phủ bì',90],['frontBorder','Viền trước',17.25,'zero'],['backBorder','Viền sau',17.25,'zero'],['leftBorder','Viền trái',17.25,'zero'],['rightBorder','Viền phải',17.25,'zero'],['gap','Ron giữa các tấm',0,'zero']],
  CO02: [['width','Rộng mặt ngoài trước/sau',40],['depth','Sâu mặt ngoài hai hồi',50],['height','Cao mặt ngoài',280]],
  CO03: [['width','Rộng mặt ngoài trước',40],['depth','Sâu mặt ngoài hai hồi',50],['height','Cao mặt ngoài',280]],
  CC02: [['shaftWidth','Rộng thân hoàn thiện',40],['shaftDepth','Sâu thân hoàn thiện',50]],
  CC03: [['shaftWidth','Rộng thân hoàn thiện',40],['shaftDepth','Sâu thân hoàn thiện',50]],
  CH01: trim,
  CH05: [...trim,['chamfer','Cạnh vát vuông 45° tại góc trên/trước',2,'zero']],
  BE01: kitchen,
  BE02: [...kitchen,['returnLength','Dài ngoài hồi từ gốc ngoài cánh chính',180],['returnDepth','Sâu cánh hồi',60]],
  MT02: [...base,['columns','Số cột',2,'count'],['rows','Số hàng',2,'count'],['gap','Ron',1,'zero']],
  MT05: [['width','Rộng lòng cửa',90],['height','Cao lòng cửa',210],['leftJamb','Bản khuôn trái',10,'zero'],['rightJamb','Bản khuôn phải',15,'zero'],['head','Bản khuôn đầu',12,'zero'],['threshold','Cao ngưỡng dưới lòng cửa (nếu bật)',0,'zero']],
};
export function getContextFields(templateId: string): ContextNumberField[] {
  return (definitions[templateId] ?? []).map(([key,label,sample,kind]) => ({key,label,sample,unit:kind==='count'?'count':'cm',allowZero:kind==='zero',integer:kind==='count',datum:'Kích thước mặt hoàn thiện; không suy cốt thô hoặc cấu tạo khuất.'}));
}
export const supportedTemplateIds = Object.keys(definitions);
