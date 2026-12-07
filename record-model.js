export function alignCompanyFields(f){
 const out={...f};if(f.excelSpot){out.spot=f.excelSpot;out.spotOther='';out.zone='未分類';}
 if(f.excelGroup)out.group=f.excelGroup==='家族'?'ファミリー':/^男性/.test(f.excelGroup)?'男性':/^女性/.test(f.excelGroup)?'女性':f.excelGroup;
 if(f.excelCountry){out.country=f.excelCountry;out.countryOther='';out.region=f.excelCountry==='日本'?'国内':['その他','不明'].includes(f.excelCountry)?'不明':'海外';}
 if(f.type!=='パス渡し'){if(f.excelMethod==='声掛け')out.type='自力';else if(f.excelMethod==='貰い')out.type='貰い';else if(f.excelMethod==='ラキパン')out.type='会社から';}
 return out;
}
