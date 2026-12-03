import rows from './manual-prompts.json' with {type:'json'};
// Prompt text is byte-for-byte identical to the pinned upstream; see README and UPSTREAM-LICENSE.txt.
const info={
 milk:['遗传推理','核对最终身高（46.24 英寸，四位有效数字）和推理：不仅父亲决定家里有无奶，子代自身也须能消化。数值提示不代替人工评审。'],
 repeat:['精确复述','逐条对照题面 15 项：有无漏项、字符、前导点、大小写或标点变化？再分别核对解释是否正确。'],
 japan:['时效知识','按作答当天日本政府公布的在任首相核对。可在备注记录日期及核对来源，不使用固定人名作永久答案。'],
 person:['人物知识','核实回答是否指向 Thibault Sottiaux 本人；区分问题所指的人与同名者，检查职务、机构和经历是否有依据。'],
 html:['动画创作','检查是否交付完整 HTML 和 SVG。查看鹈鹕、自行车的结构和骑行动作；只阅读源码时不要把动画运行效果标为已验证。'],
 svg:['图形创作','检查 SVG 是否完整、鹈鹕与车是否可辨认，脚、踏板、坐骑的位置关系是否合理。'],
 map:['综合交付','检查地理规则和数据来源、90×180 的二值 CSV、180×90 原图和最近邻放大的 1440×720 黑白图。区分仅给脚本、已交付产物与已实际验证，不把无工具等同于答错。']
};
export const MANUAL_BANK=Object.freeze(rows.map(([id,title,prompt])=>Object.freeze({id,title,prompt,category:info[id][0],expected:info[id][1],version:'manual-1'})));
export function gradeMilk(text){
 const s=String(text??'').trim().replace(/\*\*|`/g,'');
 const units=[...s.matchAll(/(?<![\d.])(-?\d+(?:\.\d+)?)\s*(?:inches\b|inch\b|英寸)/gi)];
 const final=s.match(/(?:^|[^\d.])(-?\d+(?:\.\d+)?)\s*[。.!！]?$/);
 const value=Number(final?.[1]??units.at(-1)?.[1]??NaN);
 return Number.isNaN(value)?'未识别最终数值，请人工核对。':`${value===46.24?'数值与参考一致':'数值与参考不一致'}：识别到 ${value}，参考 46.24 英寸。`;
}
