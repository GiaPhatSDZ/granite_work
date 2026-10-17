import type { ContextDraft, EvaluatedContextResult } from './types';
import { dimension, fail, piece, polygon, rect, view } from './modelHelpers';

export function landingModel(d:ContextDraft,r:EvaluatedContextResult,n:Record<string,number>) {
  const {length:L,width:W,frontBorder:F,backBorder:B,leftBorder:A,rightBorder:C,gap:g}=n;
  // A zero-width border is absent: it creates neither a strip nor a seam.
  const f=F>0?g:0,b=B>0?g:0,a=A>0?g:0,c=C>0?g:0;
  const cw=L-A-C-a-c, ch=W-F-B-f-b;
  if(cw<=0 || ch<=0){fail(r,'Viền và ron làm nhân không còn kích thước dương.');return;}
  r.metrics={coreLength:cw,coreWidth:ch,grossAreaCm2:L*W};
  const short=Math.min(L,W),phi=(1+Math.sqrt(5))/2;
  r.borderSuggestions=[{id:'slender',label:'Thanh: 16% cạnh ngắn',borderCm:short*0.16},{id:'golden_short_side',label:'Vàng theo cạnh ngắn',borderCm:short*((1-1/phi)/2)},{id:'wide_border',label:'Rộng: 23% cạnh ngắn',borderCm:short*0.23}];
  const specs:[string,string,number,number,number,number][]=[];
  if(F>0)specs.push(['front','Viền trước',0,0,L,F]);
  if(B>0)specs.push(['back','Viền sau',0,W-B,L,B]);
  if(A>0)specs.push(['left','Viền trái',0,F+f,A,ch]);
  if(C>0)specs.push(['right','Viền phải',L-C,F+f,C,ch]);
  specs.push(['core','Nhân',A+a,F+f,cw,ch]);
  const v=view('plan','Mặt bằng nhân và viền','plan',specs.map(([id,name,x,y,w,h])=>polygon(id,`${name}: ${w} × ${h} cm`,rect(x,y,w,h))),['Viền trước/sau chạy suốt; viền trái/phải nằm giữa. Ron chỉ ở cạnh có viền.']);
  dimension(v,0,0,L,0,`Dài ${L} cm`);dimension(v,0,0,0,W,`Rộng ${W} cm`);
  r.views=[v];r.preliminaryPieces=specs.map(([id,name,x,y,w,h])=>piece(d,id,name,w,h,[`Lắp tại (${x}, ${y}) cm trên mặt bằng; ron ${g} cm.`]));
  r.fabricationReady=true;r.scopeNote='Phân tấm phẳng nhân/viền và ron theo mặt hoàn thiện, không gồm cổ bậc, len hoặc cấu tạo nền.';
}

export function columnModel(d:ContextDraft,r:EvaluatedContextResult,n:Record<string,number>) {
  const {width:W,depth:D,height:H}=n;
  const faces=d.templateId==='CO02'?[['front','Trước',W],['back','Sau',W],['left','Hồi trái',D],['right','Hồi phải',D]] as const:[['front','Trước',W],['left','Hồi trái',D],['right','Hồi phải',D]] as const;
  const plan=view('plan','Mặt bằng mặt ngoài hoàn thiện','plan',[polygon('outside',`${W} × ${D} cm`,rect(0,0,W,D))],['Đo mặt ngoài hoàn thiện; không suy kích thước lõi cột.']);
  dimension(plan,0,0,W,0,`Rộng ${W} cm`);dimension(plan,0,0,0,D,`Sâu ${D} cm`);
  let x=0;
  const elevations=faces.map(([id,label,w])=>{const p=polygon(id,`${label}: ${w} × ${H} cm`,rect(x,0,w,H));x+=w+5;return p;});
  const elevation=view('elevation','Khai triển các mặt lộ','elevation',elevations);
  dimension(elevation,0,0,0,H,`Cao ${H} cm`);r.views=[plan,elevation];r.metrics={surfaceAreaCm2:faces.reduce((s,f)=>s+f[2]*H,0)};
  const hidden=faces.some(([id])=>d.edges[id]==='wall');
  if(hidden)r.validation.warnings.push('Mặt khai báo áp tường mâu thuẫn với các mặt lộ của mẫu; chưa thể chốt.');
  const mitered=d.choices.construction==='mitered-outer-faces';
  r.fabricationReady=mitered&&!hidden;
  r.scopeNote='Chỉ tấm ốp mặt ngoài chữ nhật, ghép mòi tại góc lộ; CO03 không có tấm sau. Không gồm nắp/đế/neo hoặc lõi cột. Chọn cấu tạo mòi để xem phôi.';
  if(r.fabricationReady)r.preliminaryPieces=faces.map(([id,label,w])=>piece(d,id,`Mặt ${label}`,w,H,['Kích thước đo trên mặt ngoài; giữ nguyên mặt ngoài khi soi mòi.'],d.templateId==='CO03'&&id!=='front'?'Mòi 45° tại cạnh nối mặt trước; cạnh sau dừng tại tường.':'Mòi 45° tại các cạnh đứng nối mặt lộ.'));
}

export function trimModel(d:ContextDraft,r:EvaluatedContextResult,n:Record<string,number>) {
  const {length:L,height:H,depth:D}=n,c=d.choices.profile==='chamfer'?n.chamfer??0:0;
  if(c>H||c>D){fail(r,'Vát vượt cao hoặc sâu tiết diện.');return;}
  const section=c>0?[{x:0,y:0},{x:D-c,y:0},{x:D,y:c},{x:D,y:H},{x:0,y:H}]:rect(0,0,D,H);
  const front=view('elevation','Mặt thanh / phôi chữ nhật','elevation',[polygon('stock',`Phôi ${L} × ${H} cm`,rect(0,0,L,H))]);
  dimension(front,0,0,L,0,`Dài ${L} cm`);dimension(front,0,0,0,H,`Cao ${H} cm`);
  const v=view('section','Tiết diện đầu thanh, góc trên/trước','section',[polygon('section',`Sâu ${D}, cao ${H}, vát ${c} cm`,section,'section')]);
  dimension(v,0,0,D,0,`Sâu ${D} cm`);dimension(v,0,0,0,H,`Cao ${H} cm`);
  r.views=[front,v];r.metrics={sectionAreaCm2:D*H-c*c/2,length:L};
  const stockFits=d.thicknessMm!==null && Math.abs(D*10-d.thicknessMm)<=1e-8*Math.max(1,D*10);
  r.fabricationReady=stockFits;
  if(!stockFits)r.validation.warnings.push('Sâu tiết diện phải bằng độ dày phôi thực (mm / 10). Chưa mô hình ghép thanh tạo dày.');
  r.scopeNote='Một thanh nguyên khối: phôi chữ nhật theo dài × cao; độ dày thật là sâu tiết diện. Vát chạy suốt góc trên/trước; không gồm hồi đầu/nối ghép.';
  if(stockFits)r.preliminaryPieces=[piece(d,'stock','Phôi thanh chỉ',L,H,[`Tiết diện đầu thanh ${D} × ${H} cm.`,...(c>0?[`Vạch trên tiết diện từ (${D-c},0) tới (${D},${c}); chạy vát đều suốt ${L} cm.`]:['Giữ tiết diện chữ nhật phẳng.'])],c>0?`Vát góc trên/trước 45°, hai cạnh vát ${c} cm; sâu phôi ${D} cm.`:'Tiết diện chữ nhật phẳng.')];
}

export function facadeModel(d:ContextDraft,r:EvaluatedContextResult,n:Record<string,number>) {
  const {width:W,height:H}=n;
  if(d.templateId==='MT02'){
    const {columns:C,rows:R,gap:g}=n,w=(W-(C-1)*g)/C,h=(H-(R-1)*g)/R;
    if(w<=0||h<=0){fail(r,'Ron chiếm hết mặt ốp.');return;}
    const polygons=[];for(let y=0;y<R;y++)for(let x=0;x<C;x++){
      const id=`r${y+1}c${x+1}`,label=`Hàng ${y+1}, cột ${x+1}`;
      polygons.push(polygon(id,`${label}: ${w} × ${h} cm`,rect(x*(w+g),y*(h+g),w,h)));
      r.preliminaryPieces.push(piece(d,id,label,w,h,[`Lắp hàng ${y+1}, cột ${x+1}; ron ${g} cm.`]));
    }
    const v=view('elevation','Mảng chia lưới','elevation',polygons);dimension(v,0,0,W,0,`Rộng ${W} cm`);dimension(v,0,0,0,H,`Cao ${H} cm`);
    r.views=[v];r.metrics={tileWidth:w,tileHeight:h,netAreaCm2:w*h*C*R};r.fabricationReady=true;r.scopeNote='Chỉ các tấm mặt phẳng bằng nhau, đã trừ ron; không gồm hồi, neo hoặc kết cấu.';
  }else{
    const {leftJamb:A,rightJamb:B,head:T}=n,Q=d.choices.threshold?n.threshold:0,outer=W+A+B;
    const specs:[string,string,number,number,number,number][]=[];
    if(T>0)specs.push(['head','Khuôn đầu',0,0,outer,T]);
    if(A>0)specs.push(['left','Khuôn trái',0,T,A,H]);
    if(B>0)specs.push(['right','Khuôn phải',A+W,T,B,H]);
    if(Q>0)specs.push(['threshold','Ngưỡng đo thực',0,T+H,outer,Q]);
    if(!specs.length){fail(r,'Khung không có bản khuôn hoặc ngưỡng.');return;}
    const v=view('elevation','Khung cửa phẳng đồng mặt','elevation',specs.map(([id,label,x,y,w,h])=>polygon(id,`${label}: ${w} × ${h} cm`,rect(x,y,w,h))),['Đầu phủ suốt ngang ngoài; khuôn hông dừng dưới đầu. Ngưỡng (nếu bật) nằm dưới lòng cửa, phủ suốt ngoài. Không mô hình hồi/neo.']);
    dimension(v,A,T,W,0,`Lòng rộng ${W} cm`);dimension(v,A,T,0,H,`Lòng cao ${H} cm`);
    r.views=[v];r.metrics={outerWidth:outer,outerHeight:H+T+Q};r.preliminaryPieces=specs.map(([id,label,x,y,w,h])=>piece(d,id,label,w,h,[`Lắp tại (${x}, ${y}) cm; khung phẳng đồng mặt, không gồm hồi.`]));r.fabricationReady=true;r.scopeNote='Khung mặt trước phẳng đồng mặt, đầu và ngưỡng phủ ngang ngoài; không gồm hồi, neo hoặc cấu tạo phía sau.';
  }
}
