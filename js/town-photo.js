// Pose stand-ins only. Neither the traveller's save nor a friend's route is changed.
export function photoMode({element,button,canvas,player,people,partner,controls,paint,wake}) {
  const camera={...player,y:0,dash:0,gait:0,action:'wave',pitch:.14,zoom:1,photo:true}
  const dock=element('div',null,'photo-dock'),settings=element('div',null,'photo-settings')
  const print=element('div',null,'photo-print'),image=element('img'),save=element('a','保存 PNG')
  image.alt='星芽小镇合影预览';print.hidden=true
  save.download='星芽小镇合影.png'
  function picker(label,options,change) {
    const select=element('select');select.setAttribute('aria-label',label)
    for(const [id,title] of options)select.add(new Option(title,id))
    select.onchange=()=>{change(select.value);wake()}
    settings.append(select);return select
  }
  const companion=picker('合影伙伴',[['','独照'],...people.map(p=>[p.species,p.name])],id=>{partner=people.find(p=>p.species===id)})
  companion.value=partner?.species||''
  picker('合影姿势',[['wave','挥手'],['happy','开心'],['shy','害羞'],['sit','坐下'],['stand','站立']],pose=>{camera.action=pose})
  const zoom=element('input');zoom.type='range';zoom.min='.75';zoom.max='1.45';zoom.step='.05';zoom.value='1'
  zoom.setAttribute('aria-label','镜头远近')
  zoom.oninput=()=>{camera.zoom=Number(zoom.value);wake()}
  const snap=button('拍照',()=>{
    // The default WebGL buffer is transient. Read it in this draw, not the next frame.
    paint()
    save.href=image.src=canvas.toDataURL('image/png')
    print.hidden=false;dock.hidden=true;save.focus()
  },'photo-shutter')
  const retake=button('重拍',()=>{print.hidden=true;dock.hidden=false;snap.focus();wake()})
  const actions=element('div');actions.append(retake,save)
  print.append(image,element('small','也可以长按照片保存'),actions)
  settings.append(zoom);dock.append(settings,snap);controls.append(dock,print)
  return {camera,frame() {
    const facing=-camera.yaw,offset=partner ? .65 : 0
    const dx=Math.cos(camera.yaw)*offset,dz=Math.sin(camera.yaw)*offset
    const subject={...camera,x:camera.x-dx,z:camera.z-dz,facing,center:camera}
    const guests=partner?[{species:partner.species,room:camera.room,x:camera.x+dx,z:camera.z+dz,
      facing,gait:0,stride:0,action:camera.action,index:partner.index}]:[]
    return [subject,guests]
  }}
}
