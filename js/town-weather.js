const names={auto:'自动',sunny:'晴天',rain:'雨天',snow:'落雪',sunset:'晚霞',fireflies:'萤火虫'}
const counts={sunny:14,rain:82,snow:52,sunset:20,fireflies:32}
const hour=3600000

// A fictional local forecast. Use UTC getters after shifting to Beijing time,
// so changing the visitor's time zone doesn't change the town's sky.
function forecast(now) {
  const date=new Date(now+8*hour),month=date.getUTCMonth()+1,h=date.getUTCHours()
  const winter=month===12 || month<=2, summer=month>=5 && month<=9
  const dusk=winter ? 16 : summer ? 18 : 17
  if(h>=dusk && h<dusk+2) return 'sunset'
  if(summer && (h>=dusk+2 || h<5)) return 'fireflies'
  if(winter && (h<10 || h>=18 || date.getUTCDate()%3===0)) return 'snow'
  if(!winter && (date.getUTCDate()+Math.floor(h/6))% (month<=6 ? 3 : 5)===0) return 'rain'
  return 'sunny'
}

export function createWeather({sky,sheet,body,show,element,button,wake}) {
  const key=`sprout:${document.body.dataset.root}:town-weather`
  let mode='auto',timer,manualPeriod,clockPeriod
  const sun=sky.querySelector('.town-time')
  if(sun)sun.onclick=()=>{
    manualPeriod=sky.dataset.period==='day' ? 'night' : 'day'
    sync()
  }
  try {
    const saved=localStorage.getItem(key)
    if(Object.hasOwn(names,saved)) mode=saved
  } catch (_) {}
  const air=element('div','','town-weather-air')
  air.setAttribute('aria-hidden','true')
  sky.querySelector('.view').after(air)
  const compact=matchMedia('(max-width: 760px), (pointer: coarse)')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')

  // Only transform/opacity animate. Negative offsets fill the whole viewport
  // from the first frame; stagger depth and speed without a second game loop.
  function populate(weather,count) {
    const dots=document.createDocumentFragment()
    for(let i=0;i<count;i++) {
      const dot=element('i'), depth=(i*37%19)/19
      const seconds=(weather==='rain' ? 1.1 : weather==='snow' ? 14 : 9)*(1-.5*depth)
      dot.style.left=`${(i+.5)*100/count}%`
      dot.style.top=`${weather==='rain'||weather==='snow' ? -5 : 11+(i*43%85)}%`
      dot.style.setProperty('--depth',.45+.55*depth)
      dot.style.animationDuration=`${seconds}s`
      dot.style.animationDelay=`${-seconds*((i*0.618034+.3)%1)}s`
      dots.append(dot)
    }
    air.replaceChildren(dots)
  }
  function sync() {
    clearTimeout(timer)
    const now=Date.now(),weather=mode==='auto' ? forecast(now) : mode
    const hourInTown=new Date(now+8*hour).getUTCHours()
    const clock=hourInTown>=7 && hourInTown<19 ? 'day' : 'night'
    if(clock!==clockPeriod) {clockPeriod=clock;manualPeriod=null}
    const period=manualPeriod || (weather==='fireflies' ? 'night' : clock)
    const changed=sky.dataset.weather!==weather || period!==sky.dataset.period
    sky.dataset.period=period
    sky.dataset.routine=period==='night' ? 'night' : weather==='rain' ? 'rain' : 'day'
    if(sun) {
      sun.setAttribute('aria-label',period==='night' ? '切换到白天' : '切换到夜晚')
      sun.title=period==='night' ? '夜晚 · 居民回家' : weather==='rain' ? '雨天 · 居民避雨' : '白天 · 居民出门'
    }
    sky.dataset.weatherMode=mode
    sky.dataset.weather=weather
    const label=sky.querySelector('.town-weather small')
    if(label) label.textContent=names[weather]
    const visible=sky.open && sky.classList.contains('live') && !document.hidden
    const still=reduced.matches || document.body.classList.contains('still') || document.documentElement.dataset.mood==='memorial'
    const count=still || !visible ? 0 : Math.ceil(counts[weather]*(compact.matches ? .55 : 1))
    air.classList.toggle('paused',sheet.open)
    if(changed || count!==air.childElementCount) populate(weather,count)
    if(visible && changed) wake()
    if(visible)timer=setTimeout(sync,hour-now%hour+50)
  }
  const observer=new MutationObserver(sync)
  observer.observe(sky,{attributeFilter:['open','class']})
  observer.observe(sheet,{attributeFilter:['open']})
  observer.observe(document.body,{attributeFilter:['class']})
  observer.observe(document.documentElement,{attributeFilter:['data-mood']})
  for(const media of [compact,reduced]) media.addEventListener('change',sync)
  document.addEventListener('visibilitychange',sync)
  window.addEventListener('pageshow',sync)
  sync()

  function open() {
    show('小镇天气','weather')
    const grid=element('div','','weather-options')
    for(const [id,name] of Object.entries(names)) {
      const choice=button(name,()=>{
        if(id==='fireflies')manualPeriod='night'
        if(id==='auto')manualPeriod=null
        mode=id
        try { localStorage.setItem(key,id) } catch (_) {}
        sync();sheet.close()
      })
      choice.dataset.weatherChoice=id
      choice.setAttribute('aria-pressed',String(mode===id))
      grid.append(choice)
    }
    body.append(element('small',`此刻 · ${names[sky.dataset.weather]} · ${sky.dataset.period==='night' ? '夜晚' : '白天'}`),grid,
      element('p','北京时间 7:00 出门，19:00 回家。白天下雨时，大家会进屋避雨。选「自动」恢复小镇时钟。'))
  }
  return {open}
}
