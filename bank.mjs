import { isDeepStrictEqual } from 'node:util';
const rows = [
  ['money','多步推理','商品单价 12.35 元，买 3 件，总价打 85 折，再加 2.40 元运费。只在最后四舍五入到分。只输出金额和单位“元”。','33.89 元'],
  ['schedule','多步推理','甲、乙、丙各占一个连续时段，每段只有一人。甲不是第一，丙紧接在甲之后。按先后用中文逗号连接三个人名，不加说明。','乙，甲，丙'],
  ['filter','指令遵循','输入序列为 9,4,5,4,8,7。只保留偶数，保留重复和原顺序。用英文逗号连接，不加说明。','4,4,8'],
  ['lines','指令遵循','把“甲乙丙”按原顺序拆成三行，每行一个字。不要编号，不要标点，不要使用“答案”二字。','甲\n乙\n丙'],
  ['order','信息提取','订单原文：蓝笔2支，红笔1支，蓝笔3支。输出 JSON 对象，键为颜色（蓝、红），值为各颜色总数量，不要添加其他字段或文字。','{"蓝":5,"红":1}'],
  ['missing','信息提取','记录：姓名林涛，工号007，电话未提供。只输出一个 JSON 对象，字段 name、id、phone；保留工号前导零，缺失值用 null。','{"name":"林涛","id":"007","phone":null}'],
  ['trace','代码理解','Python 中执行 a=[1,2]; b=a; a=a+[3]; b.append(4)。只用 JSON 数组给出 [a,b] 的值。','[[1,2,3],[1,2,4]]'],
  ['edge','代码理解','函数规格：对所有整数 n，若 n≥5 返回 true，否则 false。实现为 return n > 5。只输出一个能证明实现不符规格的整数。','5'],
];
export const BANK = Object.freeze(rows.map(([id,category,prompt,expected]) => Object.freeze({id,category,prompt,expected,version:'1'})));
export function grade(id,text) {
  const q=BANK.find(x=>x.id===id);
  if(!q) throw new Error('未知题目');
  const s=typeof text==='string'?text.replaceAll('\r\n','\n').trim():'';
  const result=(pass,why)=>({pass,reason:pass?'符合预期':why});
  if(!s) return result(false,'未收到回答');
  if(['order','missing','trace'].includes(id)) {
    let value;
    try { value=JSON.parse(s); } catch {return result(false,'回答不是单个有效的 JSON 值');}
    return result(isDeepStrictEqual(value,JSON.parse(q.expected)),'JSON 的字段、类型、值或数组顺序与预期不同');
  }
  if(id==='lines') {
    const errors=[];
    if(s.split('\n').length!==3) errors.push('不是三行');
    if(s!==q.expected) errors.push('各行须依次为甲、乙、丙且无附加内容');
    if(s.includes('答案')) errors.push('出现禁用词');
    return result(!errors.length,errors.join('；'));
  }
  if(id==='money') return result(/^33\.89[^\S\r\n]*元$/u.test(s),'期望金额 33.89 元，且不含附加说明');
  return result(s===q.expected,`期望：${q.expected}`);
}
