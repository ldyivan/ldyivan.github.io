export const wardrobe = {
  hat:[['base','风铃尖帽',0],['sprout','新芽贝雷帽',1],['crown','蔷薇王冠',3],['skipper','白帆船长帽',2],['bunny','长耳软帽',3],['straw','向日葵草帽',2],['chef','云朵厨师帽',1],['silk','夜幕礼帽',4],['toadstool','蘑菇伞帽',2],['frost','绒球雪帽',3]],
  wings:[['base','白羽',0],['dawn','朝霞羽翼',2],['lagoon','琉璃蝶翼',5],['fern','薄荷叶翼',1],['bat','夜行蝠翼',3],['kite','纸鸢风翼',2],['crystal','霜晶羽翼',4],['koi','锦鲤流鳍',3],['brass','发条飞翼',4],['sakura','樱瓣蝶翼',3]],
  coat:[['base','邮差制服',0],['berry','莓果短裙',2],['moon','月光礼服',4],['mariner','海盐水手服',2],['apron','花房围裙',1],['mantle','枫林斗篷',3],['fleece','初雪绒袄',3],['parade','鼓手礼服',4],['rain','柠檬雨衣',2],['petal','铃兰花裙',4]]
}

// The title and fitting room read the same inventory. The title never loads WebGL.
export const outfitKey=()=>`sprout:${document.body.dataset.root}:town-outfit`
export const owns=id=>id==='base'||window.sproutWallet?.owns(id)
export function savedOutfit() {
  const outfit={hat:'base',wings:'base',coat:'base'}
  try {
    const saved=JSON.parse(localStorage.getItem(outfitKey()))
    for(const [slot,items] of Object.entries(wardrobe)) {
      const id=saved?.[slot]
      if(items.some(([item])=>item===id)&&owns(id))outfit[slot]=id
    }
  } catch (_) { /* A missing or blocked save starts with the original clothes. */ }
  return outfit
}

export const outfit={hat:'base',wings:'base',coat:'base'}
