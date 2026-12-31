const $ = selector => document.querySelector(selector)
const main = $('main'), dialog = $('dialog'), form = $('form')
const tabs = ['日程','待办','专注','洞察','设置','搜索','习惯']
const tabIcons = ['CalendarDays','ListChecks','Timer','ChartSpline','SlidersHorizontal','Search','Habit']
icons.Habit='<rect x="2" y="2" width="20" height="20" rx="7"/><path d="M17 11a5 5 0 1 0-1 4M17 7v4h-4"/>'
icons.HabitReport='<rect x="2" y="2" width="20" height="20" rx="6"/><path d="M6 17v-4h4V9h4V6h4v11H6zm4-4v4m4-8v8"/>'
icons.HabitMore='<circle cx="12" cy="12" r="10"/><path d="M7 12h.1m4.9 0h.1m4.9 0h.1" stroke-width="3"/>'
icons.Search='<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>'
icons.ScheduleMenu='<path d="M3 7h18M3 16h12" stroke-width="2.1"/>'
icons.Minus='<path d="M5 12h14"/>'
icons.Tag='<path d="m3 12 9-9h8a1 1 0 0 1 1 1v8l-9 9a2 2 0 0 1-3 0l-6-6a2 2 0 0 1 0-3Z"/><circle cx="16.5" cy="7.5" r="1"/>'
icons.CalendarDays='<rect x="5" y="3" width="16" height="8" rx="2.5"/><path d="M5 14h16v4a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2 5v.1M2 9v.1M2 15v.1M2 19v.1"/>'
icons.ListChecks='<circle cx="5" cy="6" r="3.4" fill="currentColor"/><path d="m3.5 6 1.2 1.2 2-2.4" stroke="white" stroke-width="1.2"/><circle cx="5" cy="18" r="3.4"/><path d="M12 6h10M12 18h10"/>'
icons.Timer='<path d="M12 2a10 10 0 1 1-7.2 3M8 2l6 8a1.9 1.9 0 1 1-3 2L8 2Z"/>'
icons.ChartSpline='<path d="M2 3v18h20M3 16l6-6 5 3 7-7"/><circle cx="9" cy="10" r="1.2" fill="currentColor"/><circle cx="14" cy="13" r="1.2" fill="currentColor"/><circle cx="21" cy="6" r="1.2" fill="currentColor"/>'
const categories = [
  ['睡眠','Moon','#8774df'],['生活','House','#34c759'],['饮食 · 早餐','Coffee','#cf8350'],
  ['学习','BookOpen','#ff9500'],['出行 · 通勤','Footprints','#5b9dca'],['工作','Briefcase','#007aff'],
  ['饮食 · 正餐','Utensils','#ec9253'],['休息','Headphones','#ae75cf'],['运动','Run','#ff3b30'],
  ['工作 · 沟通','ListChecks','#6374dd'],['其他','More','#8e8e93']
]
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon = (key,size=20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[key]}</svg>`
const pad = n => String(n).padStart(2,'0')
const clock = n => [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(pad).join(':')
const hm = n => clock(n).slice(0,5)
const duration = n => [n>=3600?Math.floor(n/3600)+'小时':'',n%3600>=60?Math.floor(n/60)%60+'分':'',n%60?n%60+'秒':''].join('') || '0分'
const today = new Date()
today.setHours(12,0,0,0)
function date(offset){
  const d = new Date(today)
  d.setDate(d.getDate()+offset)
  return d
}
const iso = d => [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const monday = n => n-(date(n).getDay()+6)%7
const cloud=window.shixuCloud
const key=cloud?.key||window.localAccounts?.key||'shixu-pages-v1'
// Keep the storage key independent of application and cache releases.
let state,toastTimer,lastSaved=null
if(cloud)state=cloud.initial
else{
  try{
    lastSaved=localStorage.getItem(key)
    if(lastSaved!==null){
      state=unpackRecords(lastSaved)
      if(!state)throw Error()
    }
  }catch{
    main.innerHTML='<p>无法读取本机记录，已停止写入。请检查浏览器存储权限或更新应用，不要清除网站数据。</p>'
    if(lastSaved!==null){
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([lastSaved],{type:'application/json'}))
      link.download='时序原始记录.json'
      link.textContent='导出原始记录'
      main.append(link)
    }
    throw Error('Storage unavailable or incompatible')
  }
}
state ||= {hidden:[],logs:{},plans:{},tasks:[],seeded:true,schema:1}
function save(){
  if(cloud)return cloud.save(state)
  try{
    let raw=JSON.stringify(state)
    if(raw===lastSaved&&state.schema)return
    if(localStorage.getItem(key)!==lastSaved)return notice('其他窗口已修改记录，请先导出本页备份再刷新')
    if(lastSaved!==null&&!state.schema){
      if(!localStorage.getItem(key+'-before-transfer'))localStorage.setItem(key+'-before-transfer',lastSaved)
      state.schema=1
      raw=JSON.stringify(state)
    }
    localStorage.setItem(key,raw)
    lastSaved=raw
  }catch{notice('本机保存失败，请导出备份')}
}
const now = () => {
  const d=new Date()
  return d.getHours()*3600+d.getMinutes()*60+d.getSeconds()
}
state.goals??=[]
state.prefs??={days:3,anchor:0,theme:0,countdown:true,notify:true}
const prefs=state.prefs
const dayOptions=[1,2,3,5]
if(!dayOptions.includes(prefs.days))prefs.days=3
prefs.language??=0
prefs.tracking??=true
prefs.eventCountdown??=1
prefs.taskMinutes??=0
prefs.silent??=0
if(window.Notification?.permission!=='granted')prefs.webAlerts=false
prefs.alerts??={0:true,5:false}
prefs.calendarAlerts??=true
prefs.reminderAlerts??=true
const defaultNav=[0,1,6,2,3,4]
if(!state.habits){
  state.habits={items:[],groups:[]}
  if(state.navOrder&&!state.navOrder.includes(6))state.navOrder.splice(state.navOrder.indexOf(4),0,6)
}
const visibleTabs=()=>state.navOrder??defaultNav.filter(i=>!state.hidden.includes(i))
// 分类编号保存在待办、日程和专注记录中，排序只移动编号。
const groups=state.groupOrder??=[5,3,1,8,10]
if(state.categoryNames&&!state.categories)categories.forEach((c,i)=>c[0]=state.categoryNames[i]||c[0])
if(state.categories)Object.assign(categories,state.categories)
state.categories=categories
const taskGroup=c=>groups.includes(c)?c:c===9?5:10
if(!state.unified){
  // Carry edits made before the unified calendar into the same dated plan.
  for(const [key,log] of Object.entries(state.logs)){
    const base=state.plans[key]??[]
    const remaining=key===iso(today)?base.filter(r=>r.start>now()):[]
    if(log.length)state.plans[key]=[...log,...remaining]
  }
  state.unified=true
}
function rows(n){
  return state.plans[iso(date(n))]??[]
}
if(state.day!==iso(today)||state.epoch){
  state.day=iso(today)
  state.resume=null
  delete state.epoch
}
for(const t of state.tasks){
  if(t.length===3)t.push(iso(today),3)
  if(t[2]&&!t[6])t[6]=t[3]||t[5]||state.day
}
state.seeded=true
state.plans[state.day]??=[]
state.logs[state.day]??=[]
save()
function current(){
  const timer=state.logs[state.day].at(-1)
  return timer&&(timer.target!=null||state.resume)?timer:rows(0).findLast(r=>r.start<=now())??{name:'暂无安排',cat:10,start:now()}
}
const nextIndex=()=>rows(0).findIndex(r=>r.start>now())
const next=()=>rows(0)[nextIndex()]

const linkedPage=cloud?.page??window.localAccounts?.page??{'#insights':3,'#habits':6}[location.hash]
let page=visibleTabs().includes(linkedPage)?linkedPage:visibleTabs()[0]
let day=0, filter=0, period=0, metric=5
function notice(text){
  clearTimeout(toastTimer)
  $('#toast').textContent=text
  toastTimer=setTimeout(()=>$('#toast').textContent='',2300)
}
const button=(action,content,cls='',label='')=>`<button type="button" data-do="${action}" class="${cls}" ${label?'aria-label="'+label+'"':''}>${content}</button>`
const circle=(action,key,label,cls='')=>button(action,icon(key,key==='Plus'?24:19),'circle '+cls,label)
let view=1, taskView=0, taskWeek=monday(0), minutes=prefs.quickMinutes||25, focusCategory=5
function segment(action,items,index,labels=items){
  return `<div class="segment glass">${items.map((s,i)=>button(action+':'+i,s,index===i?'chosen':'',labels[i])).join('')}</div>`
}
const glyph=c=>`<span class="glyph" style="--c:${categories[c][2]}">${icon(categories[c][1],20)}</span>`
function entry(action,symbol,title,sub='',end=icon('ChevronRight',17)){
  return button(action,`${symbol}<span class="grow"><b>${esc(title)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span>${end}`,'entry')
}
function header(extra='',actions=''){
  return `<header><div class="heading"><h1>${tabs[page]}</h1>${extra}</div><div class="action">${actions}</div></header>`
}
const weekName=n=>'周'+'日一二三四五六'[date(n).getDay()]
const shortDate=n=>(date(n).getMonth()+1)+'/'+date(n).getDate()
const relativeDay=n=>['昨天','今天','明天'][n+1]||shortDate(n)
const lunar=new Intl.DateTimeFormat('zh-CN-u-ca-chinese',{month:'short',day:'numeric'})
function lunarDay(d){
  const parts=lunar.formatToParts(d)
  const n=Number(parts.find(p=>p.type==='day')?.value)
  if(n===1)return parts.find(p=>p.type==='month')?.value||''
  if(!n)return ''
  if(n%10===0)return ['','初十','二十','三十'][n/10]
  return ['初','十','廿'][Math.floor(n/10)]+'日一二三四五六七八九'[n%10]
}
function dateCell(n,month=false){
  const d=date(n)
  return button('openDay:'+n,`<strong>${d.getDate()}</strong>${month?'<small>'+lunarDay(d)+'</small>':''}`,(day===n?'chosen ':'')+(n===0?'current':''),iso(d))
}
const weekday=()=>'<div class="weekdays">'+[...'一二三四五六日'].map(s=>'<span>周'+s+'</span>').join('')+'</div>'
function monthGrid(){
  const first=day-date(day).getDate()+1,last=new Date(date(day).getFullYear(),date(day).getMonth()+1,0).getDate()
  const blanks=first-monday(first)
  return `<div class="month swipe" style="--weeks:${Math.ceil((last+blanks)/7)}">${weekday()}<div class="days">`+
    '<i></i>'.repeat(blanks)+Array.from({length:last},(_,i)=>dateCell(first+i,true)).join('')+'</div></div>'
}
function agenda(n,at=now()){
  const list=rows(n)
  return list.map((r,i)=>{
    const end=list[i+1]?.start??86400
    return {...r,end,live:n===0&&r.start<=at&&at<end,action:`edit:${i}:${n}`}
  })
}
function timelineItem({name,start,end,cat,action,live}){
  const label=hm(start)+'–'+hm(end)
  const size=end-start<1000?'tiny':end-start<2020?'short':''
  return `<button class="block ${size} ${live?'live':''}" data-do="${action}"
    style="--c:${categories[cat][2]};top:${start/864}%;height:calc(${(end-start)/864}% - 2px)" aria-label="${esc(name)} ${label}">
    <b>${esc(name)}</b><small>${label}</small></button>`
}
function visibleDates(){
  const count=view===1?prefs.days:1
  const first=day-(prefs.anchor===1?0:prefs.anchor===2&&count===3?2:Math.floor(count/2))
  return Array.from({length:count},(_,i)=>first+i)
}
function timeGrid(){
  const offsets=visibleDates()
  const at=now()
  const heading=view===1?`<div class="threeHead swipe" style="--days:${offsets.length}">${button('days',prefs.days+'天','glass','时间轴天数')}${offsets.map(n=>button('timelineDay:'+n,`<b>${relativeDay(n)}</b><small>${weekName(n)}</small>`,n===0?'red':'')).join('')}</div>`:
    `<div class="week swipe">${weekday()}<div class="days">${Array.from({length:7},(_,i)=>dateCell(monday(day)+i)).join('')}</div></div>`
  return heading+`<div class="hours swipe" tabindex="0" aria-label="按小时查看日程" data-minute="${Math.floor(at/60)}">
    <div class="grid24">
      ${Array.from({length:24},(_,h)=>`<div class="hour" style="top:${h/24*100}%">${offsets.includes(0)&&Math.abs(at-h*3600)<800?'':'<time>'+pad(h)+':00</time>'}</div>`).join('')}
      ${offsets.map(n=>`<div class="column" data-day="${n}">${agenda(n,at).filter(r=>!prefs.sleep||r.cat!==0).map(timelineItem).join('')}</div>`).join('')}
      ${offsets.includes(0)?`<div class="nowLine" style="top:${at/864}%"><time>${hm(at)}</time></div>`:''}
    </div></div>`
}
function scheduleBody(){
  if(view===2)return monthGrid()
  if(view<2)return timeGrid()
  const first=day-date(day).getDate()+1
  const count=new Date(date(day).getFullYear(),date(day).getMonth()+1,0).getDate()
  let content=''
  for(let n=first;n<first+count;n++){
    const list=agenda(n)
    if(!list.length)continue
    content+=`<section id="list${n}">${button('openDay:'+n,date(n).getDate()+'日 '+weekName(n),n===0?'red dayTitle':'dayTitle')}
      ${list.map(r=>button(r.action,`<time>${hm(r.start)}</time><span style="--c:${categories[r.cat][2]}">${esc(r.name)}</span><small>${r.live?'进行中':duration(r.end-r.start)}</small>`,'event')).join('')}</section>`
  }
  return '<div class="monthList swipe">'+(content||'<p class="empty">本月暂无记录</p>')+'</div>'
}

function controls(){
  return '<div class="row">'+button('pause',icon(state.resume?'Play':'Pause',18)+(state.resume?'继续':'暂停'),'secondary')+
    button('next','下一项'+icon('SkipForward',17),'primary')+'</div>'
}
function chainRows(){
  const {matches}=demoRecords()
  return rows(0).map((r,i)=>({r,i})).filter(({r})=>!matches.has(r))
}
const chainWeek=[...'一二三四五六日']
function dueChains(){
  const d=date(day)
  return (state.chains??[]).filter(c=>c.date===iso(d)||c.weekdays.includes((d.getDay()+6)%7))
}
function chainTitle(){
  return (day===0?'今日':iso(date(day)).slice(5))+'行为链'
}
function chainList(){
  const key=iso(date(day))
  return dueChains().map(c=>{
    const done=c.steps.filter((s,j)=>c.log[key]?.[j]===s).length
    return entry('chainView:'+state.chains.indexOf(c),icon('Link2'),c.name,done+'/'+c.steps.length+' 步')
  }).join('')
}
function showChains(){
  const list=day===0?chainRows():[]
  modal(chainTitle(),'<div class="row">'+button('chainManage','管理全部','secondary')+button('chainEdit:-1','＋ 新增行为链','primary')+'</div>'+
    '<div>'+(chainList()||'<p class="help">当天没有安排行为链</p>')+'</div>'+
    (day===0&&(list.some(({r})=>r===current())||current().target!=null)?controls():'')+
    (list.length?'<div><h3>今日日程</h3>'+list.map(({r,i})=>entry('pick:'+i,glyph(r.cat),r.name,hm(r.start),icon('Play',16))).join('')+'</div>':''))
}
function manageChains(){
  modal('管理行为链',button('chainEdit:-1','＋ 新增行为链','primary')+'<div>'+
    (state.chains??[]).map((c,i)=>entry('chainEdit:'+i,icon('Link2'),c.name,c.date||'每周'+c.weekdays.map(n=>chainWeek[n]).join('、'))).join('')+'</div>')
}
function editChain(i){
  const c=state.chains?.[i]
  modal(c?'编辑行为链':'新增行为链',`
    <label>名称<input name="name" required maxlength="40" value="${esc(c?.name??'')}" placeholder="例如 晨间准备"></label>
    <label>步骤 · 每行一步<textarea name="steps" rows="4" required placeholder="喝水&#10;拉伸&#10;阅读">${esc(c?.steps.join('\n')??'')}</textarea></label>
    <label>安排<select name="repeat"><option value="once">指定日期</option><option value="weekly" ${c?.weekdays.length?'selected':''}>每周重复</option></select></label>
    <label id="chainDate">日期<input type="date" name="onDate" required value="${esc(c?.date||iso(date(day)))}"></label>
    <div id="chainWeek"><p class="help">选择周几（可多选）</p><div class="chainDays">${chainWeek.map((w,n)=>`<label><input type="checkbox" name="weekday" value="${n}" ${c?.weekdays.includes(n)?'checked':''}><span>${w}</span></label>`).join('')}</div></div>
    ${c?button('chainDelete:'+i,'删除行为链','text'):''}`,f=>{
    const steps=f.steps.split('\n').map(s=>s.trim()).filter(Boolean)
    if(!f.name.trim()||!steps.length)return '请输入名称和步骤'
    const weekly=f.repeat==='weekly'
    const weekdays=weekly?new FormData(form).getAll('weekday').map(Number):[]
    if(weekly&&!weekdays.length)return '请至少选择一天'
    const chains=state.chains??=[]
    chains[c?i:chains.length]={name:f.name.trim(),steps,weekdays,date:weekly?'':f.onDate,log:c?.log??{}}
  },'保存',manageChains)
  form.onchange=()=>{
    const weekly=form.elements.repeat.value==='weekly'
    $('#chainDate').style.display=weekly?'none':''
    form.elements.onDate.disabled=weekly
    $('#chainWeek').style.display=weekly?'':'none'
  }
  form.onchange()
}
function viewChain(i){
  const c=state.chains[i],log=c.log[iso(date(day))]
  modal(esc(c.name),'<div>'+c.steps.map((s,j)=>entry('chainStep:'+i+':'+j,log?.[j]===s?'✓':'○',s,'','')).join('')+'</div>'+
    '<div class="row">'+button('chain','返回','secondary')+button('chainEdit:'+i,'编辑行为链','primary')+'</div>')
}
function chain(){
  const list=day===0?chainRows().filter(({r})=>r.start>now()):[]
  return `<section class="chain"><div class="cardtop"><h2>${chainTitle()}</h2>${button('chain','全部'+icon('ChevronRight',14),'text')}</div>
    ${chainList()}${list.slice(0,5).map(({r,i})=>entry('pick:'+i,glyph(r.cat),r.name,'',`<time>${hm(r.start)}</time>${icon('ChevronRight',15)}`)).join('')||(dueChains().length?'':button('chainEdit:-1','＋ 新增行为链','text'))}</section>`
}
function schedule(){
  const month=view===1?'':button('date',date(day).getMonth()+1+'月','monthTitle','选择日期')
  return `<div class="workspace"><section class="calendar">
    <header><div class="calHeading">${circle('scheduleMenu','ScheduleMenu','日程菜单','glass')}${month}${circle('chain','Link2',chainTitle(),'glass')}</div>${segment('view',['天','时间轴','月','列表'],view)}</header>
    ${window.localAccounts?.appleRow(2)||''}${scheduleBody()}
    </section><aside><section class="running"><div class="cardtop"><h2>当前活动</h2>${button('insert',icon('Plus',16)+'临时插入','text')}</div>
      <div class="clock" data-clock></div><div class="activity">${glyph(current().cat)}${esc(current().name)}</div>${controls()}</section>${chain()}</aside></div>${circle('add','Plus','新增日程','fab glass')}`
}
const inboxes=state.inboxes??=[...new Set(['收集箱',...state.tasks.map(t=>t[8]).filter(Boolean)])]
let selectedList=-1,selectedGroup=-1
function listOptions(name=inboxes[selectedList]||inboxes[0]){
  return inboxes.map(s=>`<option ${s===name?'selected':''}>${esc(s)}</option>`).join('')
}
const listName=()=>selectedGroup>=0?categories[selectedGroup][0]:inboxes[selectedList]||'全部待办'
const quadrants=['重要紧急','重要不紧急','不重要但紧急','不重要不紧急']
const colors=['#ff3b30','#ee9210','#007aff','#89898e']
icons.Sidebar='<rect x="2" y="3" width="20" height="18" rx="4"/><path d="M9 4v16M5 7h1m-1 3h1m-1 3h1"/>'
icons.Matrix='<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 3v18M3 12h18"/>'
const searchBox=()=>`<label class="findBox">${icon('Search',19)}<input type="search" aria-label="搜索日程和待办" placeholder="搜索日程和待办" autocomplete="off"></label>`
function searchResults(query,group=-1){
  const term=query.trim().toLowerCase()
  const matches=(name,cat)=>(group<0||taskGroup(cat)===group)&&(name+' '+categories[cat][0]).toLowerCase().includes(term)
  const events=Object.keys(state.plans).sort().map(key=>{
    const d=dateOffset(new Date(key+'T12:00:00'))
    return rows(d).map((r,i)=>matches(r.name,r.cat)?entry('edit:'+i+':'+d,glyph(r.cat),r.name,key+' · '+hm(r.start)):'').join('')
  }).join('')
  const tasks=state.tasks.map(([name,cat,done,due],i)=>matches(name,cat)?entry('task:'+i,glyph(taskGroup(cat)),name,(done?'已完成':'待办')+(due?' · '+due:'')):'').join('')
  return (events?'<h3>日程</h3>'+events:'')+(tasks?'<h3>待办</h3>'+tasks:'')||'<p class="empty">没有找到相关事项</p>'
}
function searchPage(){
  return '<section class="narrow finder"><h1>搜索</h1>'+searchBox()+'<div class="matches"></div></section>'
}
function scheduleMenu(group=-1){
  const list=(action,symbol,name,count)=>button(action,symbol+'<span class="grow">'+esc(name)+'</span><small>'+(count||'')+'</small>','menuItem')
  const home=button('day:0',icon('Star',17)+'<span class="grow">今天</span><small>'+shortDate(0)+' '+weekName(0)+'</small>','menuItem today')+
    '<h3>分类</h3>'+groups.map(j=>list('browse:'+j,`<i style="--c:${categories[j][2]}"></i>`,categories[j][0],
      state.tasks.filter(t=>!t[2]&&taskGroup(t[1])===j).length)).join('')+
    '<h3>清单</h3>'+inboxes.map((s,j)=>list('openList:'+j,icon(j?'Folder':'Inbox',19),s,state.tasks.filter(t=>!t[2]&&(t[8]||inboxes[0])===s).length)).join('')
  modal('',`<div class="matches"></div><footer>${group<0?button('newList',icon('Plus',19)+'新列表','text'):''}${searchBox()}</footer>`)
  dialog.className='scheduleDrawer'
  $('.scheduleDrawer .between').innerHTML=circle(group<0?'close':'scheduleMenu',group<0?'X':'ChevronLeft',group<0?'关闭日程菜单':'返回菜单','glass')+'<h2>'+esc(group<0?'时序':categories[group][0])+'</h2>'
  const results=$('.scheduleDrawer .matches')
  const update=()=>{
    const query=form.querySelector('input').value
    results.innerHTML=group<0&&!query.trim()?home:searchResults(query,group)
    results.scrollTop=0
  }
  form.oninput=update
  form.onsubmit=e=>e.preventDefault()
  update()
}
function taskDrawer(){
  const lists=['全部待办',...inboxes].map((s,j)=>{
    const count=state.tasks.filter(t=>!t[2]&&(!j||(t[8]||inboxes[0])===s)).length
    const selected=selectedGroup<0&&selectedList===j-1
    const symbol=j>=2?'Folder':selected?'InboxSelected':'Inbox'
    return button('list:'+(j-1),icon(symbol,22)+'<span class="grow">'+esc(s)+'</span><small>'+count+'</small>',selected?'chosen':'')
  }).join('')
  modal('',`<div class="drawerLists"><h3>列表</h3>${lists}</div><footer>${button('manage',icon('SlidersHorizontal',15)+'管理')}${button('listAdd',icon('Plus',17)+'添加')}</footer>`)
  dialog.className='drawer'
}
function manageTasks(){
  modal('管理待办',`<div>${entry('filters',icon('ListFilter'),'筛选待办',['全部','未完成','已完成'][filter])}
    ${entry('categories',icon('Folder'),'分类管理')+entry('groupFilter',icon('Tag'),'按分类查看')}</div>
    <div><h2>清单</h2>${inboxes.map((s,j)=>j===0?entry('list:0',icon('Inbox'),s,'','查看'):entry('editList:'+j,icon('Folder'),s)).join('')}
    ${entry('editList:-1',icon('Plus'),'新建清单')}</div>`)
}
function editList(i,after=taskDrawer){
  const old=inboxes[i]
  modal(old?'编辑清单':'新建清单',`<label>名称<input name="name" maxlength="20" required placeholder="清单名称" value="${esc(old||'')}"></label>
    ${old?button('removeList:'+i,'删除清单','text danger'):''}`,f=>{
    const name=f.name.trim()
    if(!name||name==='全部待办'||inboxes.some((s,j)=>s===name&&i!==j))return '请填写不重复的清单名称'
    if(old){
      for(const t of state.tasks)if(t[8]===old)t[8]=name
      inboxes[i]=name
    }else inboxes.push(name)
  },'保存',after)
}
const groupColors=['#007aff','#ff9500','#34c759','#ff3b30','#af52de','#ff2d55','#5856d6','#00c7be','#8e8e93','#ff6482','#30b0c7','#a2845e','#ffcc00','#64d2ff','#bf5af2','#b85a18','#728812','#276e50','#08788c','#9baef8','#87135f','#e1b4df','#fab19b','#703828','#705c26']
const groupIcons=['Briefcase','BookOpen','House','Run','Coffee','Game','Music','Paintbrush','Tools','Cart','Heart','Star','Leaf','Globe','More','Folder']
function manageGroups(sorting=false){
  const items=groups.map(i=>{
    const [name,symbol,color]=categories[i]
    const count=state.tasks.filter(t=>taskGroup(t[1])===i).length
    const grip=sorting?`<button class="grip" type="button" aria-label="拖动排序，或使用上下方向键">${icon('Grip',26)}</button>`:''
    return `<div class="groupRow" style="--c:${color}" data-group="${i}"><button type="button" ${sorting?'disabled':'data-do="editGroup:'+i+'"'}><i></i>${icon(symbol,22)}<span class="grow">${esc(name)}</span><small>${count} 个任务</small></button>${grip}</div>`
  }).join('')
  modal('分类管理','<div class="group groupList">'+items+'</div>')
  dialog.className='goalSheet groupSheet'
  $('.groupSheet .between').innerHTML=sorting?`<h2>分类管理</h2>${button('categories','完成','glass')}`:
    `${button('close','完成','glass')}<h2>分类管理</h2><div class="glass">${button('sortGroups','排序')}${button('editGroup:-1',icon('Plus',25),'','新建分类')}</div>`
  if(sorting)enableSorting($('.groupList'),order=>{
    groups.splice(0,groups.length,...order)
    save()
  })
}
function enableSorting(list,onSort){
    const commit=()=>onSort(Array.from(list.children,r=>+r.dataset.group))
    Sortable.create(list,{
      handle:'.grip',draggable:'.groupRow',ghostClass:'moving',forceFallback:true,
      animation:matchMedia('(prefers-reduced-motion: reduce)').matches?0:160,
      onUpdate:commit
    })
    list.onkeydown=e=>{
      const row=e.target.closest('.groupRow')
      if(!row||!['ArrowUp','ArrowDown'].includes(e.key))return
      e.preventDefault()
      if(e.key==='ArrowUp')row.previousElementSibling?.before(row)
      else row.nextElementSibling?.after(row)
      row.querySelector('.grip').focus()
      commit()
    }
}
function editGroup(i){
  const taken=c=>groups.some(j=>j!==i&&categories[j][2]===c)
  const [name,symbol,color]=categories[i]||['','Folder',groupColors.find(c=>!taken(c))]
  const picks=(key,values,chosen)=>values.map(v=>{
    const paint=key==='color',disabled=paint&&taken(v)
    return `<label><input type="radio" name="${key}" aria-label="${v}" value="${v}" ${disabled?'disabled':''} ${chosen===v?'checked':''}><span style="${paint?'--paint:'+v:''}">${paint?(disabled?icon('X',16):''):icon(v,24)}</span></label>`
  }).join('')
  modal('',`<h3>名称</h3><div class="group nameGroup"><input type="text" required name="name" placeholder="分类名称" maxlength="20" value="${esc(name)}"></div>
    <h3>颜色</h3><div class="group choices groupColors">${picks('color',groupColors,color)}</div>
    <h3>图标</h3><div class="group choices groupIcons">${picks('symbol',groupIcons,symbol)}</div>`,f=>{
    const name=f.name.trim()
    if(!name||groups.some(j=>j!==i&&categories[j][0]===name))return '请填写不重复的分类名称'
    if(!f.color)return '请选择可用的颜色'
    const id=i<0?categories.length:i
    categories[id]=[name,f.symbol,f.color]
    if(i<0)groups.push(id)
  },'保存',manageGroups)
  dialog.className='goalSheet groupSheet groupEdit'
  form.querySelector('.primary').remove()
  form.querySelector('.between').innerHTML=button('categories','取消','glass')+'<h2>'+(i<0?'新建分类':'编辑分类')+'</h2><button type="submit" class="glass">保存</button>'
  form.oninput=()=>{
    form.style.setProperty('--accent',form.elements.color.value)
    form.querySelector('[type=submit]').disabled=!form.elements.name.value.trim()||!form.elements.color.value
  }
  form.oninput()
}
function taskItem([name,cat,done,due,q,week,,time='',inbox=''],i){
  cat=taskGroup(cat)
  if(selectedList>=0&&(inbox||inboxes[0])!==inboxes[selectedList])return ''
  if(selectedGroup>=0&&cat!==selectedGroup)return ''
  if(filter&&filter!==1+Number(done))return ''
  const when=due?(due===iso(today)?'今天':due.slice(5).replace('-','/')):week?'周待办':'无日期'
  return `<div class="task ${done?'done':''}" style="--c:${categories[cat][2]}">${button('check:'+i,done?icon('Check',14):'','check '+(done?'checked':''),done?'取消完成':'标记完成')}
    ${button('task:'+i,`<span class="grow"><b>${esc(name)}</b>${taskView?'':`<small>${when} ${time}　${esc(categories[cat][0])}${inbox?' · '+esc(inbox):''}</small>`}</span>`,'grow')}
    ${prefs.tracking&&!taskView&&!done?circle('play:'+i,'Play','开始专注'):''}</div>`
}
function taskBoard(){
  const weekly=taskView===1
  const range=weekly?`<div class="between weekRange">${circle('taskTurn:-7','ChevronLeft','上周')}${button('thisWeek',shortDate(taskWeek)+' – '+shortDate(taskWeek+6)+(taskWeek===monday(0)?'<em>本周</em>':''),'','回到本周')}${circle('taskTurn:7','ChevronRight','下周')}</div>`:''
  return range+`<div class="board ${weekly?'weekly swipe':'matrix'}">`+Array.from({length:weekly?8:4},(_,j)=>{
    const n=taskWeek+j, bucket=j===7
    const label=weekly?(bucket?(taskWeek===monday(0)?'本周待办':'整周待办'):date(n).getDate()+` <small>${weekName(n)}</small>`):quadrants[j]
    const items=state.tasks.map((t,i)=>{
      const belongs=weekly?(bucket?t[5]===iso(date(taskWeek)):t[3]===iso(date(n))):t[4]===j
      return belongs?taskItem(t,i):''
    }).join('')
    return `<section><div class="between" style="color:${weekly?(n===0?'#ff3b30':'inherit'):colors[j]}"><b>${label}</b>${button('newTask:'+j,icon('Plus',16),'','添加待办')}</div>${items||'<div class="none">暂无待办</div>'}</section>`
  }).join('')+'</div>'
}
function tasks(){
  const list=taskView?taskBoard():state.tasks.map(taskItem).join('')||'<div class="empty">暂无待办</div>'
  return `<section class="narrow reminders"><header>${button('drawer',icon('Sidebar',26)+'<span>'+esc(listName())+'</span>','monthTitle',esc(listName()))}
    ${segment('taskView',['List','LayoutGrid','Matrix'].map(k=>icon(k,19)),taskView,['列表','周视图','四象限'])}</header>
    ${window.localAccounts?.appleRow(1)||''}${filter?button('filter:0',['','未完成','已完成'][filter]+icon('X',14),'chip'):''}<div class="tasks">${list}</div></section>${circle('task:-1','Plus','新增待办','fab glass')}`
}
function taskEditor(i){
  const [name,cat,done,due,q,week,stamp,time='',inbox='收集箱']=state.tasks[i]
  modal('编辑待办',fields({name,cat:taskGroup(cat)},groups)+`<div class="row"><label>日期<input type="date" name="due" value="${due}"></label>
    <label>时间<input type="time" name="time" value="${time}"></label></div>
    <label>清单<select name="inbox">${listOptions(inbox)}</select></label>
    <label>优先级<select name="priority">${quadrants.map((s,j)=>`<option value="${j}" ${q===j?'selected':''}>${s}</option>`).join('')}</select></label>
    <p class="help">留空日期可将任务放入整周待办。</p>
    ${button('deleteTask:'+i,'删除待办','text danger')}`,f=>{
      state.tasks[i]=[f.name.trim(),+f.cat,done,f.due,+f.priority,f.due?'':week||iso(date(taskWeek)),stamp,f.time,f.inbox]
    })
}

const ambiences=[['关闭','Muted'],['雨声','Rain','rain'],['海浪','Waves','waves'],['篝火','Fire','fire'],['森林','Leaf','forest'],
  ['白噪音','Sound','white'],['粉红噪音','Sound','pink'],['棕噪音','Sound','brown']]
const noise=new Audio()
noise.loop=true
let screenLock,lockPending=false,awakeVideo
function keepAwake(){
  return prefs.awake&&!document.hidden&&!state.resume&&current().target!=null
}
async function syncScreen(){
  if(!keepAwake()){
    awakeVideo?.pause()
    screenLock?.release()
    screenLock=null
    return
  }
  if(screenLock||lockPending)return
  lockPending=true
  try{
    if(navigator.wakeLock){
      const lock=await navigator.wakeLock.request('screen')
      if(!keepAwake())return lock.release()
      screenLock=lock
      lock.onrelease=()=>{if(screenLock===lock)screenLock=null}
    }else{
      // 局域网 HTTP 预览无法使用屏幕唤醒锁，尝试静音行内播放。
      if(!awakeVideo){
        awakeVideo=document.createElement('video')
        awakeVideo.muted=awakeVideo.loop=awakeVideo.playsInline=true
        awakeVideo.src='sounds/awake.mp4'
        awakeVideo.className='awakeVideo'
        document.body.append(awakeVideo)
      }
      await awakeVideo.play()
    }
  }catch{
    if(keepAwake())notice('未能保持屏幕常亮，请检查浏览器或低电量模式')
  }finally{lockPending=false}
}
document.addEventListener('visibilitychange',syncScreen)
let lastActivity
function syncFocus(){
  const bridge=window.webkit?.messageHandlers?.focus
  if(bridge){
    const active=state.resume||current()
    const paused=!!state.resume
    const key=JSON.stringify([active.target,active.start,active.prior,paused,prefs.language])
    if(key!==lastActivity){
      lastActivity=key
      const elapsed=(active.prior||0)+(paused?0:now()-active.start)
      bridge.postMessage({target:active.target??-1,elapsed,paused,lang:appLanguage(prefs.language)})
    }
  }
  syncScreen()
  const sound=!state.resume&&current().target!=null&&prefs.noise
  if(!sound){noise.pause();return}
  const src='sounds/'+ambiences[sound][2]+'.mp3'
  if(noise.getAttribute('src')!==src)noise.src=src
  if(noise.paused)noise.play().catch(e=>{
    if(e.name!=='AbortError')notice('环境音播放失败，请重新选择白噪音')
  })
}
function focusSettings(key){
  const awake=key==='awake',title=awake?'屏幕常亮':'白噪音'
  const help='常亮会增加耗电，暂停或结束后恢复自动锁定。'
  const options=awake?[['关闭','Sun'],['专注时屏幕常亮','Sun',help+(!navigator.wakeLock?'当前预览中系统仍可能锁屏。':'')]]:ambiences
  modal(title,`<div class="focusOptions">${options.map(([label,symbol,hint],i)=>`<label>
    <input type="radio" name="option" value="${i}" ${i===(prefs[key]||0)?'checked':''}>
    ${icon(symbol,18)}<span>${label}${awake&&hint?'<small>'+hint+'</small>':''}</span>${icon('Check',18)}</label>`).join('')}</div>`,f=>{prefs[key]=+f.option})
  dialog.className='focusSheet '+key
  form.querySelector('.primary').remove()
  form.querySelector('.between').innerHTML=button('close','关闭')+'<h2>'+title+'</h2><button type="submit">确定</button>'
}
function focusView(){
  const active=state.resume||current()
  const controlsTop=circle('awake','Sun','屏幕常亮','glass'+(prefs.awake?' enabled':''))+circle('noise',prefs.noise?'Sound':'Muted','白噪音','glass'+(prefs.noise?' enabled':''))
  const setup=`<div class="setup">
    <output id="minutes">${minutes}</output><p>分钟</p>
    <div class="scale"><div class="ticks">${Array.from({length:121},(_,i)=>`<i>${i%10===0?'<span>'+i+'</span>':''}</i>`).join('')}</div>
      <input type="range" aria-label="专注分钟数" min="1" max="120" value="${minutes}"></div>
    ${button('category',icon('Tag',18)+esc(categories[focusCategory][0])+icon('ChevronDown',15),'category')}
    ${button('start','开始专注','primary start')}</div>`
  const live=`<div class="setup on">
    <button type="button" data-do="target" class="dial" aria-label="调整预计时长">
      <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47.7"/><circle class="elapsed" cx="50" cy="50" r="47.7" pathLength="1" transform="rotate(-90 50 50)"/></svg>
      <span data-clock></span>
    </button>
    ${button('changeFocus',icon('Tag',16)+'<span>'+esc(active.name)+'</span>','focusName','修改专注任务')}
    <div class="row focusActions">${button('pause',(state.resume?'继续':'暂停')+' · 长按结束','holdFocus')}
      </div>
    </div>`
  return '<section class="narrow focus">'+header('',controlsTop)+(active.target!=null?live:setup)+'</section>'
}
function bindHold(){
  const control=$('.holdFocus')
  if(!control)return
  let timer
  const label=control.textContent
  control.oncontextmenu=e=>e.preventDefault()
  control.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    control.setPointerCapture(e.pointerId)
    timer=setTimeout(()=>{
      // 等松手再换页，避免触屏把抬手事件交给原位置的「开始专注」。
      control.textContent='松开结束'
      control.dataset.do='endFocus'
    },700)
  }
  control.onpointerup=()=>clearTimeout(timer)
  control.onpointercancel=()=>{
    clearTimeout(timer)
    control.textContent=label
    control.dataset.do='pause'
  }
}
function changeFocus(){
  const active=state.resume||current()
  const list=state.tasks.map(([name,,done],i)=>done?'':`<option value="${i}">${esc(name)}</option>`).join('')
  modal('修改专注任务',fields({...active,cat:taskGroup(active.cat)},groups)+`<label>从待办选择<select name="pick"><option value="">自定义任务</option>${list}</select></label><p class="help">保留本次计时和暂停状态。</p>`,f=>{
    const patch={name:f.name.trim(),cat:+f.cat}
    Object.assign(active,patch)
    const record=state.logs[state.day].findLast(r=>r.start===active.start)
    const block=rows(0).find(r=>r.start===active.start)
    if(record)Object.assign(record,patch)
    if(block)Object.assign(block,patch)
  })
  form.elements.pick.onchange=e=>{
    if(!e.target.value)return
    const [name,cat]=state.tasks[e.target.value]
    form.elements.name.value=name
    form.elements.cat.value=taskGroup(cat)
  }
}
async function requestAlerts(){
  if(!window.Notification?.requestPermission||!window.isSecureContext)return notice('此环境仅支持页面内提醒')
  try{prefs.webAlerts=await Notification.requestPermission()==='granted'}
  catch{prefs.webAlerts=false}
  if(!prefs.webAlerts)return notice('未获得通知权限，将使用页面内提醒')
  save()
  render()
}
function sendAlert(message){
  notice(message)
  if(!prefs.webAlerts||window.Notification?.permission!=='granted')return
  try{new Notification('时序',{body:message,silent:!!prefs.silent})}
  catch{prefs.webAlerts=false;save();notice(message+' · 仅支持页面内提醒')}
}
let checkedAt=now()-1
function checkAlerts(at){
  if(at<=checkedAt)return
  const messages=[]
  for(const h of state.habits.items){
    if(!h.alert||h.archived||h.start>state.day||h.end&&h.end<state.day)continue
    const due=seconds(h.alert)
    if(checkedAt<due&&due<=at)messages.push(h.name+' · 习惯提醒')
  }
  for(const d of [0,1])for(const r of rows(d)){
    for(const n of r.alerts||[]){
      const due=d*86400+r.start-n*60
      if(checkedAt<due&&due<=at)messages.push(r.name+(n?' · '+duration(n*60)+'后开始':' · 现在开始'))
    }
  }
  const active=current()
  const end=active.start+active.target-(active.prior||0)
  if(!state.resume&&active.target&&checkedAt<end&&end<=at)messages.push(active.name+' · 倒计时结束')
  checkedAt=at
  if(messages.length)sendAlert(messages.join('，'))
}
function tick(){
  if(iso(new Date())!==state.day&&!dialog.open){location.reload();return}
  checkAlerts(now())
  if(page===3&&!dialog.open&&main.dataset.minute!==String(Math.floor(now()/60))){
    render()
    return
  }
  const hours=$('.hours')
  if(hours&&$('.nowLine')&&+hours.dataset.minute!==Math.floor(now()/60)){
    const top=hours.scrollTop
    render()
    $('.hours').scrollTop=top
    return
  }
  const readout=$('[data-clock]')
  if(!readout)return
  const elapsed=state.resume&&page===2?state.resume.prior:now()-current().start+(current().prior||0)
  if(!$('.dial')){readout.textContent=clock(Math.max(elapsed,0));return}
  const target=(state.resume||current()).target
  const left=target?target-elapsed:elapsed
  const seconds=Math.abs(left)
  readout.textContent=(left<0?'+':'')+(seconds>=3600?clock(seconds):clock(seconds).slice(3))
  readout.classList.toggle('long',seconds>=3600)
  $('.elapsed').setAttribute('stroke-dasharray',(target?Math.max(0,Math.min(1,elapsed/target)):0)+' 1')
}
setInterval(tick,1000)

let reportTab=0,shift=0
const periodNames=['周','月','年']
const dateOffset=d=>Math.round((d-today)/86400000)
const spanTime=s=>s<60?(s?s+'秒':'0m'):(s>=3600?Math.floor(s/3600)+'h ':'')+(Math.floor(s/60)%60?Math.floor(s/60)%60+'m':'')
function reportRange(unit,move=0){
  const year=today.getFullYear(),month=today.getMonth()
  if(unit===0){
    const first=monday(0)+move*7
    return {first,count:7,title:shortDate(first)+' – '+shortDate(first+6)}
  }
  const start=unit===1?new Date(year,month+move,1,12):new Date(year+move,0,1,12)
  const end=new Date(start)
  end.setMonth(start.getMonth()+(unit===1?1:12))
  return {first:dateOffset(start),count:dateOffset(end)-dateOffset(start),title:start.getFullYear()+'年'+(unit===1?' '+(start.getMonth()+1)+'月':'')}
}
function focusSeconds(n){
  if(n>0)return 0
  const log=state.logs[iso(date(n))]||[]
  return log.reduce((total,r,i)=>{
    if(!(r.focus??r.target))return total
    const end=log[i+1]?.start??(n===0?now():86400)
    return total+Math.max(0,end-r.start)
  },0)
}
function reportData({first,count},unit){
  const focus=Array(unit===2?12:count).fill(0),completed=focus.slice(),byDay=[]
  let events=0
  for(let j=0;j<count;j++){
    const n=first+j,sec=focusSeconds(n)
    byDay.push(sec)
    focus[unit===2?date(n).getMonth():j]+=sec
    events+=rows(n).filter(r=>r.cat!==10).length
  }
  const from=iso(date(first)),to=iso(date(first+count))
  let tasks=0,done=0
  for(const t of state.tasks){
    const key=t[2]?t[6]:t[3]||t[5]
    if(!key||key<from||key>=to)continue
    tasks++
    if(t[2]){
      done++
      const d=new Date(key+'T12:00:00')
      completed[unit===2?d.getMonth():dateOffset(d)-first]++
    }
  }
  return {events,focus,completed,tasks,done,byDay,total:focus.reduce((a,b)=>a+b,0)}
}
function trend(values,isFocus,line=!isFocus){
  const max=Math.max(...values)
  if(!max)return `<div class="noTrend">暂无${isFocus?'专注':'待办'}数据</div>`
  const labels=values.map((v,i)=>values.length===24?i+'时':period===0?'周'+'一二三四五六日'[i]:i+1+(period===2?'月':'日'))
  const x=i=>18+324*i/(values.length-1)
  const y=v=>117-v/max*92
  const path=values.map((v,i)=>x(i)+','+y(v)).join(' ')
  return `<svg class="trend" viewBox="0 0 360 148" role="img" aria-label="${isFocus?'专注时长':'待办完成趋势'}">
   ${[25,71,117].map(h=>`<path d="M6 ${h}H354" stroke="#ececf0"/>`).join('')}
   ${line?`<polyline points="${path}" stroke="#237df8" stroke-width="2.5" stroke-linejoin="round" fill="none"/>`:''}
   ${values.map((v,i)=>`<g fill="#237df8"><title>${labels[i]} ${isFocus?duration(v):v+'项'}</title>
   ${!line?`<rect x="${x(i)-Math.min(10,108/values.length)}" width="${Math.min(20,216/values.length)}" y="${y(v)}" height="${117-y(v)}" rx="3"/>`:`<circle cx="${x(i)}" cy="${y(v)}" r="3.7"/>`}
   ${v&&values.length<15?`<text x="${x(i)}" y="${y(v)-9}">${isFocus?spanTime(v):v}</text>`:''}
   ${i%(values.length>12?5:values.length>7?2:1)===0?`<text x="${x(i)}" y="140">${labels[i]}</text>`:''}</g>`).join('')}</svg>`
}
function focusCalendar(range,data){
  const peak=Math.max(1,...data.byDay)
  return `<div class="calendarFocus">${[...'一二三四五六日'].map(s=>'<span>'+s+'</span>').join('')}
   ${'<i></i>'.repeat(range.first-monday(range.first))}
   ${data.byDay.map((sec,i)=>{
     const n=range.first+i
     return `<button type="button" data-do="focusDay:${n}" class="${n===0?'todayMark':n>0?'later':''}" style="--tone:${sec ? .1+.35*sec/peak : 0}" aria-label="${iso(date(n))} 专注${duration(sec)}">${i+1}${sec?'<small>'+spanTime(sec)+'</small>':''}</button>`
   }).join('')}</div>`
}
icons.GoalBook='<path fill="currentColor" stroke="none" d="M1 4q5-3 10 0v17q-5-3-10 0zm12 0q5-3 10 0v17q-5-3-10 0z"/>'
const goalIcons=['Target','GoalBook','GraduationCap','CircleSlash','PersonStanding','Dumbbell','Heart','Leaf','Brain','Laptop','Banknote','Plane','Music','Paintbrush','Flag','Trophy']
const goalLabels=['目标','阅读','学业','专注','跑步','训练','健康','自然','思考','工作','财务','旅行','音乐','创作','旗帜','奖杯']
const palette=['#007aff','#52c7f4','#34c759','#ff9500','#ff3b30','#ff2d55','#af52de','#8e8e93']
const goalTypes=['任务型','数值型','习惯型']
const inUse=g=>!g.status
const cnDate=s=>s.replace(/^(\d+)-0?(\d+)-0?(\d+)$/,'$1年$2月$3日')
function goalDates(unit,move=0){
  if(unit===3)return [iso(today),iso(date(30))]
  const {first,count}=reportRange(unit,move)
  return [iso(date(first)),iso(date(first+count-1))]
}
function renewGoals(){
  const currentDate=iso(today)
  const previousCount=state.goals.length
  for(const g of state.goals.filter(inUse)){
    if(!g.renew||g.unit===3||g.due>=currentDate)continue
    const [from,due]=goalDates(g.unit)
    state.goals.push({...g,from,due,move:0,value:0,days:[],tasks:[]})
    g.status='archived'
    g.renew=false
  }
  if(state.goals.length!==previousCount)save()
}
function goalProgress(g){
  if(g.kind===0){
    const linked=g.tasks.map(i=>state.tasks[i]).filter(Boolean)
    return [linked.filter(t=>t[2]).length,linked.length]
  }
  if(g.kind===2)return [g.days.filter(d=>d>=g.from&&d<=g.due).length,g.amount]
  if(g.kind===1)return [g.value,g.amount]
  if(g.unit===3)return [+!!g.done,1]
  return [Math.floor(reportData(reportRange(g.unit),g.unit).total/60),g.minutes]
}
function goalsView(){
  if(!state.goals.some(inUse))return `<div class="noGoals">
    ${icon('Target',46)}<h2>还没有目标</h2><p>设定周、月、年目标，或者为重要事项设一个截止日</p>
    ${button('goal:-1',icon('Plus',18)+'新建目标','secondary')}</div>`
  return state.goals.map((g,i)=>{
    if(!inUse(g))return ''
    const [value,total]=goalProgress(g),percent=total?Math.min(100,Math.floor(100*value/total)):0
    const due=g.kind==null&&g.unit!==3?goalDates(g.unit)[1]:g.due
    const remaining=dateOffset(new Date(due+'T12:00:00'))+1
    const detail=!total?'还没有关联待办':g.kind===2?'已打卡 '+value+' 天':g.kind===1?value+' '+esc(g.measure):g.kind===0?'已完成 '+value+' 项':'已完成 '+percent+'%'
    const time=remaining>0?'剩余 '+remaining+' 天':'已到期'
    const action=g.kind===2?'habit':g.kind===1?'numeric':g.kind==null&&g.unit===3?'goalDone':'goal'
    return `<div class="goal" style="--accent:${palette[g.color??1]};--pct:${percent}%">
      ${button('goal:'+i,`<span class="progressCircle"><b>${percent}%</b></span><span class="goalTitle"><b>${icon(goalIcons[g.symbol??0],17)}${esc(g.name)}</b><small>截止 ${cnDate(due)}</small><small>${detail}${prefs.countdown?' · '+time:''}</small></span>`,'goalMain')}
      ${button(action+':'+i,value+'/'+total,'goalScore',g.kind===2?'今日打卡或撤销':g.kind===1?'更新数值':'查看目标')}
    </div>`
  }).join('')
}
function radios(key,labels,selected){
  return `<div class="radios">${labels.map((label,i)=>`<label><input type="radio" name="${key}" value="${i}" ${selected===i?'checked':''}><span>${label}</span></label>`).join('')}</div>`
}
function goalEditor(i){
  const old=state.goals[i]
  const g=old||{name:'',unit:0,kind:0}
  const legacy=old&&g.kind==null
  const move=g.unit!==3&&g.from===goalDates(g.unit,1)[0]?1:0
  const custom=g.unit===3?[g.from||iso(today),g.due]:goalDates(3)
  const dateRow=(title,key,value)=>`<label>${title}<span class="datePill"><span>${cnDate(value)}</span>
    <input type="date" name="${key}" aria-label="${title}" required value="${value}"></span></label>`
  const linkTasks=state.tasks.map((t,j)=>`<label class="linked"><input type="checkbox" name="linked" value="${j}" ${g.tasks?.includes(j)?'checked':''}>${esc(t[0])}</label>`).join('')
  const methods=legacy?`<div class="group"><label class="goalInput">专注分钟<input type="number" min="1" required name="minutes" value="${g.minutes||60}"></label></div>`:
    `<div class="group progressMethod">${radios('kind',goalTypes,g.kind)}
    <div data-kind="1">
      <label class="goalInput">目标值<input name="amount" type="number" inputmode="decimal" min="0.01" step="any" required placeholder="0" value="${g.kind===1?g.amount:''}"></label>
      <label class="goalInput">单位<input name="measure" maxlength="8" placeholder="如：词、本、页" value="${esc(g.measure||'')}"></label>
    </div>
    <div data-kind="2" class="habitRow"><span id="habitTitle"></span>
      <span class="habitCount"><output aria-live="polite"></output> 天</span>
      <div class="stepper"><button type="button" aria-label="减少一天">−</button><button type="button" aria-label="增加一天">+</button></div>
    </div></div>
    <p id="methodHelp"></p>
    <div class="group taskLinks">${linkTasks||'还没有待办，可稍后关联'}</div>
    <div class="renewal"><label class="group">周期结束后自动开启下一期<input name="renew" role="switch" type="checkbox" ${g.renew?'checked':''}></label>
    <p>开启后，本期结束时会自动创建下一期，目标值保持不变，进度清零。默认关闭。</p></div>`
  modal(old?'编辑目标':'新建目标',`<div class="group nameGroup">
    <input required maxlength="40" name="name" placeholder="目标名称" value="${esc(g.name)}">
    <input name="note" maxlength="160" placeholder="备注 (可选)" value="${esc(g.note||'')}"></div>
    <h3>外观</h3><div class="group appearance">
    <div class="choices">${goalIcons.map((k,j)=>`<label><input type="radio" aria-label="${goalLabels[j]}" name="symbol" value="${j}" ${(g.symbol??0)===j?'checked':''}><span>${icon(k,22)}</span></label>`).join('')}</div>
    <div class="choices swatches">${palette.map((c,j)=>`<label><input type="radio" name="color" aria-label="颜色 ${j+1}" value="${j}" ${(g.color??0)===j?'checked':''}><span style="background:${c}"></span></label>`).join('')}</div></div>
    <h3>周期</h3><div class="group timing">${radios('unit',['周','月','年','自定义'],g.unit)}
      ${radios('move',['本周','下周'],move)}
      <div class="dateRange">时间范围<span id="rangeLabel"></span></div>
      <div class="customDates">${dateRow('开始日期','from',custom[0])}${dateRow('截止日期','due',custom[1])}</div>
    </div>
    <p id="customHelp">适合考级、考证等有截止日的目标，到期后不会自动续期。</p>
    <h3>进度方式</h3>${methods}
    ${old?'<div class="row">'+button('archive:'+i,'归档目标','secondary')+button('deleteGoal:'+i,'删除目标','secondary danger')+'</div>':''}`,f=>{
      const unit=+f.unit,kind=+f.kind
      const [from,due]=range()
      if(!f.name.trim())return '请填写目标名称'
      if(!from||!due||from>due)return '截止日期不能早于开始日期'
      const goal={...g,name:f.name.trim(),note:f.note,symbol:+f.symbol,color:+f.color,unit,move:+f.move||0,from,due}
      if(legacy)goal.minutes=+f.minutes||g.minutes||60
      else Object.assign(goal,{kind,tasks:kind===0?new FormData(form).getAll('linked').map(Number):[],
        amount:kind===2?times:+f.amount||0,measure:f.measure?.trim()||'',value:g.value||0,
        days:g.days||[],renew:!!f.renew})
      state.goals[old?i:state.goals.length]=goal
    })
  dialog.className='goalSheet'
  form.querySelector('.between').innerHTML=button('close','取消','glass')+'<h2>'+(old?'编辑目标':'新建目标')+'</h2><button class="glass" type="submit">保存</button>'
  form.querySelector('.primary').remove()
  const el=form.elements
  const range=()=>{
    const unit=+el.unit.value
    if(unit===3)return [el.from.value,el.due.value]
    if(!changedPeriod&&g.unit!==3&&g.from&&!legacy)return [g.from,g.due]
    return goalDates(unit,+el.move.value)
  }
  let changedPeriod=false,times=g.kind===2?g.amount:3
  const stepper=form.querySelectorAll('.stepper button')
  stepper.forEach((btn,j)=>btn.onclick=()=>{times+=j?1:-1;sync()})
  const sync=e=>{
    const unit=+el.unit.value,isCustom=unit===3
    if(['unit','move'].includes(e?.target.name))changedPeriod=true
    const [from,due]=range()
    const validDates=!!(from&&due&&from<=due)
    $('.appearance').style.setProperty('--accent',palette[el.color.value])
    const selector=$('.timing .radios:nth-child(2)')
    selector.hidden=$('.dateRange').hidden=isCustom
    $('.customDates').hidden=$('#customHelp').hidden=!isCustom
    for(const field of [el.from,el.due]){
      field.disabled=!isCustom
      field.previousElementSibling.textContent=field.value?cnDate(field.value):'选择日期'
    }
    if(!isCustom){
      const labels=selector.querySelectorAll('span')
      labels[0].textContent='本'+periodNames[unit]
      labels[1].textContent='下'+periodNames[unit]
      const showYear=from.slice(0,4)!==due.slice(0,4)||unit===2
      $('#rangeLabel').textContent=[from,due].map(s=>showYear?cnDate(s):cnDate(s).split('年')[1]).join(showYear?' -\n':' - ')
    }
    const saveButton=form.querySelector('[type=submit]')
    saveButton.disabled=!el.name.value.trim()||!validDates
    $('.error').textContent=validDates?'':'请选择有效的起止日期，截止日期不能早于开始日期'
    if(legacy){
      el.minutes.disabled=isCustom
      el.minutes.closest('.group').hidden=isCustom
      form.querySelector('h3:last-of-type').hidden=isCustom
      return
    }
    const kind=+el.kind.value
    for(const row of form.querySelectorAll('[data-kind]'))row.hidden=+row.dataset.kind!==kind
    el.amount.disabled=el.measure.disabled=kind!==1
    if(kind===1&&(!el.amount.value||!el.amount.validity.valid))saveButton.disabled=true
    $('.taskLinks').hidden=kind!==0
    $('.renewal').hidden=el.renew.disabled=isCustom||kind===0
    $('#methodHelp').textContent=['关联待办，按待办完成情况计算进度','手动记录数值，按累计值计算进度','每天打卡一次，按打卡的天数计算进度'][kind]
    if(kind===2){
      const count=validDates?dateOffset(new Date(due+'T12:00:00'))-dateOffset(new Date(from+'T12:00:00'))+1:1
      if(validDates)times=Math.max(1,Math.min(times,count))
      $('#habitTitle').textContent=isCustom?'期间共打卡':'每'+periodNames[unit]+'打卡'
      $('.habitCount output').textContent=times
      stepper[0].disabled=!validDates||times<=1
      stepper[1].disabled=!validDates||times>=count
    }
  }
  form.oninput=sync
  sync()
}

function insights(){
  const top=`<header class="reportsTop">${segment('reportTab',['洞察','目标'],reportTab)}${reportTab?circle('goal:-1','Plus','添加目标','glass'):''}</header>`
  if(reportTab)return '<section class="reports">'+top+goalsView()+'</section>'
  const range=reportRange(period,shift),data=reportData(range,period)
  const label=(shift? '所选':'本')+periodNames[period]
  return `<section class="reports">${top}${window.localAccounts?.appleRow(3)||''}
    <div class="period">${segment('period',periodNames,period)}</div>
    <div class="between range">${circle('move:-1','ChevronLeft','上一周期')}
    ${button('present',range.title+'<em>'+(shift?'回到本':'本')+periodNames[period]+'</em>','','回到当前周期')}
    ${circle('move:1','ChevronRight','下一周期')}</div>
    <div class="reportBody">
    <h3>${label}概览</h3>
    <div class="summary"><div><b>${data.done}/${data.tasks}</b><small>待办</small></div><div><b>${data.events}</b><small>日程</small></div><div><b>${spanTime(data.total)}</b><small>专注</small></div></div>
    <progress aria-label="待办完成比例" value="${data.done}" max="${data.tasks||1}"></progress>
    <section class="stat"><div class="between"><h2>专注时长</h2><span>${spanTime(data.total)}</span></div>${trend(data.focus,true)}</section>
    <section class="stat">${period===1?`<div class="between"><h2>专注日历</h2><span>${range.title}</span></div>${focusCalendar(range,data)}`:`<h2>待办完成趋势</h2>${trend(data.completed,false)}`}</section>
    <details class="distribution"><summary>时间分布与分类趋势</summary>${distribution(range)}</details>
    </div></section>`
}
function distribution({first,count}){
  const totals=categories.map(()=>0),values=Array(count===1?24:period===2?12:count).fill(0)
  for(let j=0;j<count&&first+j<=0;j++){
    const n=first+j
    for(const r of agenda(n)){
      const elapsed=Math.max(0,Math.min(r.end,n?86400:now())-r.start)
      totals[r.cat]+=elapsed
      if(r.cat!==metric)continue
      if(count===1){
        for(let h=0;h<24;h++)values[h]+=Math.max(0,Math.min(r.start+elapsed,(h+1)*3600)-Math.max(r.start,h*3600))
      }else values[period===2?date(n).getMonth():j]+=elapsed
    }
  }
  const total=totals.reduce((a,b)=>a+b,0)
  if(!total)return '<p class="empty">暂无记录</p>'
  let pos=0,slices=[],keys=''
  totals.forEach((v,c)=>{
    if(!v)return
    const pct=v/total*100,fill=categories[c][2]
    slices.push(fill+' '+pos+'% '+(pos+pct)+'%')
    pos+=pct
    keys+=button('metric:'+c,`<i class="dot" style="--c:${fill}"></i><span class="grow">${esc(categories[c][0])}</span><span>${duration(v)}</span><b>${pct.toFixed(1)}%</b>`,'legend'+(metric===c?' chosen':''))
  })
  return `<div class="donut" style="background:conic-gradient(${slices})"><div><b>${spanTime(total)}</b><small>已记录</small></div></div>${keys}<h3>${esc(categories[metric][0])}趋势</h3>${trend(values,true,true)}`
}

const themes=['跟随系统','浅色','深色']
const languages=['跟随系统','简体中文','繁體中文','English']
icons.Appearance='<circle cx="12" cy="12" r="9.6"/><path d="M12 2.4a9.6 9.6 0 0 0 0 19.2Z" fill="currentColor"/>'
icons.Language='<circle cx="12" cy="12" r="10"/><path stroke-width="1.3" d="M12 2v20M2 12h20M4 6q8 5 16 0M4 18q8-5 16 0M12 2c-7 4-7 16 0 20 7-4 7-16 0-20"/>'
icons.Timeline='<path d="M2 5h.1M2 9h.1M2 15h.1M2 19h.1M5 10V6q0-2 2-2h13q2 0 2 2v4M5 14v4q0 2 2 2h13q2 0 2-2v-4M3 12h20" stroke-width="1.6"/>'
icons.DayPicker='<path d="m6 9 6-6 6 6m-12 6 6 6 6-6"/>'
icons.Selected='<path d="m5 13 5 6L19 5" stroke-width="2.3"/>'
const anchors=['昨天 / 今天 / 明天','今天 / 明天 / 后天','前天 / 昨天 / 今天']
function preferenceChoice(key,value,label){
  const selected=prefs[key]===value
  return `<button type="button" data-do="choose:${key}:${value}" aria-pressed="${selected}">${label}${selected?icon('Selected',19):''}</button>`
}
function positionDayMenu(){
  if(!dialog.matches('.dayMenu[open]'))return
  const rect=main.querySelector(`[data-do="${dialog.dataset.anchor}"]`).getBoundingClientRect()
  const left=page===4?rect.right-dialog.offsetWidth:rect.left
  const top=page===4?rect.bottom-dialog.offsetHeight-8:rect.bottom+6
  dialog.style.setProperty('--menu-x',Math.max(8,Math.min(left,innerWidth-dialog.offsetWidth-8))+'px')
  dialog.style.setProperty('--menu-y',Math.max(8,Math.min(top,innerHeight-dialog.offsetHeight-8))+'px')
}
window.addEventListener('resize',positionDayMenu)
function dayMenu(key='days'){
  const title={days:'时间轴视图',theme:'外观模式',language:'语言'}[key]
  const options={days:dayOptions,theme:themes,language:languages}[key]
  const choices=options.map((v,i)=>key==='days'?preferenceChoice(key,v,v+'天'):preferenceChoice(key,i,v)).join('')
  modal(title,`<div role="group" aria-label="${title}">${choices}</div>`)
  dialog.dataset.anchor=key==='days'?key:'detail:'+key
  dialog.className='dayMenu'
  positionDayMenu()
  form.querySelector('[aria-pressed=true]').focus({preventScroll:true})
}
let settingsDetail='',settingsScroll=0
const alertLabel=n=>n?duration(n*60)+'前':'日程开始时'
const previousOrigin=document.body.dataset.previousOrigin
const backupKey=key+'-before-transfer'
function readTransferBackup(){
  try{return localStorage.getItem(backupKey)}catch{return null}
}
function copyPreviousRecords(){
  const popup=window.open(previousOrigin+new URL('.',location.href).pathname+'transfer','_blank')
  if(!popup)return notice('请允许此网站打开弹窗，再试一次')
  const receive=e=>{
    if(e.origin!==previousOrigin||e.source!==popup)return
    clearTimeout(timer)
    window.removeEventListener('message',receive)
    if(e.data.records===undefined)return notice('请允许浏览器读取网站数据')
    if(!e.data.records)return modal('未找到旧记录',`<p>此浏览器在 ${previousOrigin} 下没有保存记录。请使用原先的设备和浏览器。其他 IP 地址下的数据无法从这里读取。</p>`)
    confirmRecords(e.data.records)
  }
  const timer=setTimeout(()=>{
    window.removeEventListener('message',receive)
    notice('未能连接旧地址，请刷新后重试')
  },15000)
  window.addEventListener('message',receive)
}
function downloadRecords(text,type,ext){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([text],{type}))
  link.download='时序备份-'+new Date().toISOString().replace(/[:.]/g,'-')+'.'+ext
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
// Detect accidental changes, including on HTTP previews without Web Crypto.
function checksum(raw){
  let hash=2166136261
  for(let i=0;i<raw.length;i++)hash=Math.imul(hash^raw.charCodeAt(i),16777619)
  return (hash>>>0).toString(16)
}
function packRecords(data){
  return JSON.stringify({format:'shixu',version:1,created:new Date().toISOString(),checksum:checksum(JSON.stringify(data)),data})
}
function exportRecords(){
  downloadRecords(packRecords(state),'application/json','json')
}
function exportTable(){
  const lines=[['类型','日期','名称','开始时间','状态或数量']]
  for(const [type,days] of [['日程',state.plans],['专注',state.logs]])
    for(const [day,list] of Object.entries(days))for(const r of list)lines.push([type,day,r.name,clock(r.start),''])
  for(const [name,,done,due] of state.tasks)lines.push(['待办',due,name,'',done?'完成':'待办'])
  for(const h of state.habits.items)for(const [day,r] of Object.entries(h.log))lines.push(['习惯',day,h.name,'',r.value])
  const quote=v=>'"'+String(v??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"'
  downloadRecords('\uFEFF'+lines.map(line=>line.map(quote).join(',')).join('\r\n'),'text/csv','csv')
}
function snapshots(){
  const request=indexedDB.open(key+'-history',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('days')
  return new Promise((resolve,reject)=>{
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error)
  })
}
async function snapshotHistory(show=false){
  try{
    const db=await snapshots()
    const tx=db.transaction('days','readwrite'),store=tx.objectStore('days')
    tx.oncomplete=()=>db.close()
    tx.onabort=()=>{db.close();notice('本机快照保存失败，请导出文件')}
    store.getAllKeys().onsuccess=e=>{
      const days=e.target.result,day=iso(new Date())
      if(!show){
        if(!days.includes(day)){
          store.put(packRecords(state),day)
          if(days.length>=7)store.delete(days[0])
        }
        return
      }
      modal('本机历史备份','<p>保留最近 7 个使用日首次打开时的记录。清除网站数据会删除这些快照，请另存 JSON 文件。</p>'+
        days.reverse().map(day=>button('historyDay',day,'secondary')).join(''))
      form.querySelectorAll('[data-do="historyDay"]').forEach((el,i)=>el.onclick=async e=>{
        e.stopPropagation()
        const db=await snapshots()
        db.transaction('days').objectStore('days').get(days[i]).onsuccess=e=>confirmRecords(e.target.result,false,true)
        db.close()
      })
    }
  }catch{notice('本机历史备份不可用，请导出文件')}
}
snapshotHistory()
function importRecords(){
  const input=document.createElement('input')
  input.type='file'
  input.accept='.json,application/json'
  input.onchange=async()=>{
    if(!input.files.length)return
    try{confirmRecords(await input.files[0].text(),false,true)}
    catch{notice('文件读取失败，请重新选择备份')}
  }
  input.click()
}
function unpackRecords(raw){
  let data
  try{data=JSON.parse(raw)}catch{}
  if(data?.format){
    if(data.format!=='shixu'||data.version!==1||!data.data||checksum(JSON.stringify(data.data))!==data.checksum)return
    data=data.data
  }
  const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)
  const days=records=>obj(records)&&Object.values(records).every(list=>Array.isArray(list)&&list.every(r=>typeof r?.name==='string'&&Number.isFinite(r.start)))
  if(data?.schema>1||!Array.isArray(data?.tasks)||!data.tasks.every(t=>Array.isArray(t)&&typeof t[0]==='string'&&Number.isInteger(t[1])&&typeof t[2]==='boolean')||
    !Array.isArray(data.hidden)||!days(data.plans)||!days(data.logs)||!Array.isArray(data.goals??[])||!(data.goals??[]).every(obj)||
    (data.prefs!=null&&!obj(data.prefs))||(data.navOrder!=null&&!Array.isArray(data.navOrder))||
    (data.categories!=null&&(!Array.isArray(data.categories)||!data.categories.every(c=>Array.isArray(c)&&typeof c[0]==='string')))||
    (data.chains!=null&&(!Array.isArray(data.chains)||!data.chains.every(c=>typeof c?.name==='string'&&typeof c.date==='string'&&
      Array.isArray(c.steps)&&c.steps.every(s=>typeof s==='string')&&Array.isArray(c.weekdays)&&c.weekdays.every(n=>Number.isInteger(n)&&n>=0&&n<7)&&
      obj(c.log)&&Object.values(c.log).every(obj))))||
    (data.habits!=null&&(!Array.isArray(data.habits.groups)||!Array.isArray(data.habits.items)||!data.habits.items.every(h=>obj(h?.log)))))return
  return data
}
// Legacy signatures are used only for opt-in cleanup, never to seed a new account.
function demoRecords(){
  const sample = [
  ['夜间睡眠',0,0],['起床洗漱',1,420],['早餐',2,440],['晨间阅读',3,470],['地铁通勤',4,510],
  ['团队晨会',9,540],['产品方案设计',5,600],['午餐',6,720],['午间休息',7,765],
  ['项目沟通',9,810],['设计评审',5,900],['户外跑步',8,1050],['晚餐',6,1110],
  ['自由时间',7,1170],['夜间睡眠',0,1380]
].map(([name,cat,start])=>({name,cat,start:start*60}))
  const matches=new Set(),days=[]
  for(const [day,list] of Object.entries(state.plans)){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(day))continue
    const logged=new Set((state.logs[day]??[]).map(r=>r.start))
    const before=matches.size
    const originals=new Set()
    for(const [i,r] of list.entries()){
      if(logged.has(r.start))continue
      const slot=sample.findLast(t=>t.start<=r.start)
      if(!slot||slot.name!==r.name||slot.cat!==r.cat)continue
      if(slot.start===r.start&&Object.keys(r).length===3){
        originals.add(slot)
        matches.add(r)
      }else if(originals.has(slot)&&Array.isArray(list[i-1]?.alerts)&&
        Array.isArray(r.alerts)&&!r.alerts.length&&Object.keys(r).length===4){
        // Quick-add resumes a split plan with an empty reminder list.
        matches.add(r)
      }
    }
    if(matches.size>before)days.push(day)
  }
  const names=['整理用户访谈笔记','阅读《设计心理学》','户外跑步 30 分钟','准备晨会资料']
  const linked=new Set(state.goals.flatMap(g=>g.tasks??[]))
  const tasks=state.tasks.filter((t,index)=>{
    if(linked.has(index))return false
    const i=names.indexOf(t[0])
    if(i<0||!/^\d{4}-\d{2}-\d{2}$/.test(t[3]))return false
    const expected=[names[i],[5,3,8,9][i],i===3,t[3],i]
    if(i===3)expected.push(null,t[3])
    return JSON.stringify(t)===JSON.stringify(expected)
  })
  return {days,tasks,matches,count:matches.size+tasks.length}
}
function confirmRecords(raw,undo=false,file=false,cleanup=''){
  const data=unpackRecords(raw)
  if(!data)return notice('备份损坏、版本不支持或记录无效，当前数据未修改')
  const title=cleanup?'清理旧版示例':undo?'恢复替换前的记录':file?'导入备份':'从旧地址复制记录'
  modal(title,`${cleanup?`<p>${esc(cleanup)}</p>`:''}<p>这份记录有 ${data.tasks.length} 条待办、${data.goals?.length||0} 个目标、${data.habits?.items?.length||0} 个习惯。</p>
    <p class="help">${file?'请只导入自己的时序备份。':''}将替换${cloud?'云端和关联设备':'此地址'}的全部记录，不会合并。替换前会在此浏览器保留一份备份。</p>
    ${button('applyTransfer',cleanup?'确认清理':undo?'确认恢复':file?'确认导入':'复制并使用','primary')}`)
  form.querySelector('[data-do="applyTransfer"]').onclick=e=>{
    e.stopPropagation()
    try{
      if(!cloud&&localStorage.getItem(key)!==lastSaved)return notice('其他窗口已更改记录，请刷新后重试')
      if(cloud?.blocked())return notice('请先完成同步或处理冲突，再恢复记录')
      localStorage.setItem(backupKey,JSON.stringify(state))
      if(cloud)return cloud.replace(data)
      localStorage.setItem(key,JSON.stringify(data))
    }catch{
      $('.error').textContent='浏览器存储不可用或空间不足，无法替换记录'
      return
    }
    location.reload()
  }
}
function settings(){
  const row=(action,symbol,title,detail='')=>entry(action,icon(symbol,22),title,'',`<span class="muted">${detail}</span>${icon('ChevronRight',16)}`)
  const toggle=(key,symbol,title,checked=prefs[key],action='pref:'+key)=>`<button type="button" class="entry" data-do="${action}" role="switch" aria-checked="${!!checked}">${icon(symbol,21)}<span class="grow">${title}</span><i class="switch"></i></button>`
  const group=(title,body)=>`<section><h3>${title}</h3><div class="pad">${body}</div></section>`
  const detail=(title,body)=>`<div class="narrow detail"><header>${circle('backSettings','ChevronLeft','返回设置','glass')}<h2>${title}</h2></header>${body}</div>`
  if(window.localAccounts&&settingsDetail==='sync')return detail('同步与备份',localAccounts.panel())
  if(cloud&&settingsDetail==='sync')return detail('同步与备份',syncPanel())
  if(settingsDetail==='anchor')return detail('3 天视图',`<section class="anchorPage">
    <div class="pad">${anchors.map((s,j)=>entry('choose:anchor:'+j,'',s,'',prefs.anchor===j?icon('Check'):'')).join('')}</div>
    <small>设置日程 3 天视图显示哪三天</small></section>`)
  if(settingsDetail==='nav')return detail('底部导航栏',navPrefs())
  if(settingsDetail==='notifications'){
    const alerts=Object.keys(prefs.alerts).map(n=>`<div class="row">${toggle('','Bell',alertLabel(+n),prefs.alerts[n],'alert:'+n)}${+n>0&&+n!==5?circle('removeAlert:'+n,'X','移除'+alertLabel(+n),'danger'):''}</div>`).join('')
    return detail('通知',group('提醒方式',row('soundPref',prefs.silent?'Muted':'Sound','通知铃声',prefs.silent?'静音':'系统默认')+
      toggle('webAlerts','Bell','浏览器通知'))+
      '<p class="help">页面打开时会显示提醒。系统铃声和浏览器通知需要设备支持并授权。</p>'+
      group('导入事项通知',toggle('calendarAlerts','Calendar','苹果日历日程')+toggle('reminderAlerts','ListChecks','苹果提醒事项'))+
      '<p class="help">苹果服务尚未连接，这两项设置目前只保存在本机。</p>'+
      group('预设日程通知',alerts)+button('addAlert',icon('Plus',17)+'添加通知','text addAlert')+
      '<p class="help">仅应用于之后新建的定时日程。可同时设置多个提醒。</p>')
  }
  if(settingsDetail==='tracking'){
    return detail('时间追踪',group('计时入口',toggle('tracking','Timer','时间追踪'))+
      '<p class="help">打开后，可从日程或待办开始计时，记录会写入今天的时间轴。关闭后保留专注页和已有记录。</p>'+
      group('倒计时',row('eventMode','Calendar','日程',prefs.eventCountdown?'倒计时':'不倒计时')+
        row('taskMode','ListChecks','提醒事项',prefs.taskMinutes?duration(prefs.taskMinutes*60):'不倒计时'))+
      '<p class="help">日程按计划时长倒计时，全天日程使用正计时。倒计时结束后继续记录，直到手动切换。</p>'+
      group('快捷计时',row('quickDuration','Clock','专注默认时长',(prefs.quickMinutes||25)+' 分钟')+
        row('integration:0','LayoutGrid','快捷计时小组件','未连接')+row('integration:1','Clock3','Apple Watch 快捷计时','未连接')+
        row('integration:2','ListChecks','提醒事项记录日历','本地时间轴'))+
      group('进阶功能',['App 应用计时','睡眠数据','健身数据','正念数据'].map((s,i)=>row('integration:'+(i+3),['Layers','Moon','Dumbbell','Leaf'][i],s,'未连接')).join('')))
  }
  return `<div class="narrow">
    ${window.localAccounts?localAccounts.card():cloud?accountCard():button('about',icon('Crown',36)+'<span class="grow"><b>时序 · 个人版</b><small id="storageStatus">本机版 · 数据保存在此设备</small></span>'+icon('ChevronRight'),'profile')}
    ${group('数据同步',(window.localAccounts?row('detail:sync','RotateCcw','同步与备份','WebDAV') :cloud?row('detail:sync','RotateCcw','同步与备份','私人云端'):'')+['iCloud 同步','提醒事项同步','系统日历同步','健康与睡眠'].map((s,i)=>row('system:'+i,['Cloud','ListChecks','Calendar','HeartPulse'][i],s,window.localAccounts?.systemStatus(i)||'未连接')).join(''))}
    ${group('日程与计时',row('detail:nav','SlidersHorizontal','底部导航栏')+row('detail:notifications','Bell','通知')+row('detail:tracking','Timer','时间追踪',prefs.tracking?'开启':'关闭'))}
    ${group('个性化',row('categories','Folder','任务分类')+row('detail:theme','Appearance','外观模式',themes[prefs.theme])+
      row('detail:language','Language','语言',languages[prefs.language])+
      entry('days',icon('Timeline',23),'时间轴视图','',`<span class="dayValue">${prefs.days}天${icon('DayPicker',16)}</span>`)+
      (prefs.days===1?'':row(prefs.days===3?'detail:anchor':'anchor','Columns3',prefs.days+'天视图',prefs.days===3?anchors[prefs.anchor]:prefs.anchor===1?'从当天开始':'居中显示'))+
      toggle('sleep','MoonStar','隐藏睡眠时段')+toggle('countdown','Hourglass','默认开启倒数日')+toggle('notify','Target','目标结算通知'))}
    ${group('数据',row('stored:archived','Archive','已归档的目标')+row('stored:trash','Trash2','回收站')+
      (previousOrigin?row('copyRecords','ArrowRight','从旧地址复制记录',new URL(previousOrigin).hostname):'')+
      row('exportRecords','Archive','导出备份','完整 JSON')+row('exportTable','ListChecks','导出表格','CSV')+row('history','Calendar','本机历史备份','7 个使用日')+row('importRecords','Folder','导入备份')+
      (readTransferBackup()?row('undoTransfer','Undo2','恢复替换前的记录'):'')+
      (demoRecords().count?row('cleanDemo','Trash2','清理旧版示例'):''))}
    </div>`
}
function navPreview(){
  return visibleTabs().map(i=>`<span>${icon(tabIcons[i],22)}${tabs[i]}</span>`).join('')
}
function navPrefs(){
  const visible=visibleTabs(),hidden=tabs.map((_,i)=>i).filter(i=>!visible.includes(i))
  const item=(i,shown)=>`<div class="groupRow" data-group="${i}">
    ${i===4?'<span class="locked">'+icon('LockKeyhole',16)+'</span>':circle('switch:'+i,shown?'Minus':'Plus',(shown?'移除':'添加')+tabs[i],shown?'removeTab':'addTab')}
    ${icon(tabIcons[i],21)}<span class="grow">${tabs[i]}</span>
    ${shown?`<button type="button" class="grip" aria-label="拖动或用上下方向键调整${tabs[i]}">${icon('Grip',22)}</button>`:''}</div>`
  return `<p class="help">拖动右侧把手调整顺序，设置始终保留。</p>
    <div class="navPreview glass">${navPreview()}</div>
    <div class="pad navOrder">${visible.map(i=>item(i,true)).join('')}</div>
    ${hidden.length?'<h3>可添加</h3><div class="pad navMore">'+hidden.map(i=>item(i,false)).join('')+'</div>':''}
    ${button('restore','恢复默认','text restore')}`
}
function choosePref(key,title,labels,values=labels.map((_,i)=>i)){
  modal(title,'<div>'+labels.map((s,i)=>entry('choose:'+key+':'+values[i],'',s,'',values[i]===prefs[key]?icon('Check'):'')).join('')+'</div>')
}
function storedGoals(status){
  const items=state.goals.map((g,i)=>g.status===status?entry('unstore:'+i,icon('Undo2'),g.name,'','恢复'):'').join('')
  modal(status==='trash'?'回收站':'已归档的目标',items||'<p class="empty">暂无目标</p>')
}
function applyTheme(){
  document.documentElement.classList.toggle('dark',prefs.theme===2||(!prefs.theme&&matchMedia('(prefers-color-scheme: dark)').matches))
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme)

function renderNav(){
  $('nav').className='glass'
  $('nav').innerHTML=visibleTabs().map(i=>button('tab:'+i,icon(tabIcons[i],26),i===page?'chosen':'',tabs[i])).join('')
  $('nav .chosen')?.setAttribute('aria-current','page')
}
function render(){
  applyTheme()
  main.dataset.minute=Math.floor(now()/60)
  const old=$('nav .chosen')?.getBoundingClientRect()
  const expanded=$('.distribution')?.open
  const scroll=$('.hours')?.scrollTop
  const query=page===5&&$('.finder input')?.value
  main.className=page===4?'settings':page===6?'habits':''
  main.innerHTML=[schedule,tasks,focusView,insights,settings,searchPage,habits.view][page]()
  window.localAccounts?.refreshApple()
  if(query){
    $('.finder input').value=query
    if(query.trim())$('.finder .matches').innerHTML=searchResults(query)
  }
  if(expanded&&$('.distribution'))$('.distribution').open=true
  if($('.navOrder'))enableSorting($('.navOrder'),order=>{
    state.navOrder=order
    $('.navPreview').innerHTML=navPreview()
    renderNav()
    save()
  })
  renderNav()
  const active=$('nav .chosen')
  if(old?.width&&active?.offsetWidth)slide(active,old.left-active.getBoundingClientRect().left)
  document.title='时序 · '+tabs[page]
  if($('#minutes'))setMinutes(minutes)
  bindHold()
  syncFocus()
  const hours=$('.hours')
  if(hours)hours.scrollTop=scroll??(now()/86400*$('.grid24').offsetHeight-hours.clientHeight*.4)
  focusListDay()
  tick()
}
function slide(target,dx){
  if(!dx||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  target.animate([{transform:'translateX('+dx+'px)'},{transform:'translateX(0)'}],
    {pseudoElement:'::before',duration:340,easing:'cubic-bezier(.2,.85,.3,1.12)'})
}
function focusListDay(){
  if(view===3 && page===0){
    const list=$('.monthList')
    const selected=$('#list'+day)
    if(selected&&list)list.scrollTop=selected.offsetTop
  }
}
function setMinutes(value){
  minutes=Math.max(1,Math.min(120,Math.round(value)))
  $('#minutes').textContent=minutes
  $('.ticks').style.setProperty('--minutes',minutes)
  $('.scale input').value=minutes
}
main.addEventListener('input',e=>{
  if(e.target.type==='search')$('.finder .matches').innerHTML=e.target.value.trim()?searchResults(e.target.value):''
  if(e.target.type==='range')setMinutes(+e.target.value)
})
// Keep the sheet header and the active field above the iPhone keyboard.
function fitSheet(){
  const viewport=window.visualViewport
  if(!viewport||!dialog.matches('[open]:is(.scheduleDrawer,.goalSheet,.hEditor,.hGroups)'))return
  const keyboard=viewport.scale===1&&innerHeight-viewport.height>100
  dialog.style.setProperty('--sheetTop',keyboard?viewport.offsetTop+'px':'0px')
  dialog.style.setProperty('--sheetHeight',keyboard?viewport.height+'px':'100dvh')
  if(keyboard)dialog.querySelector('input:focus')?.scrollIntoView({block:'nearest'})
}
window.visualViewport?.addEventListener('resize',fitSheet)
window.visualViewport?.addEventListener('scroll',fitSheet)
function dismissDialog(){
  if(!dialog.matches('.scheduleDrawer,.goalSheet')||matchMedia('(prefers-reduced-motion: reduce)').matches){
    dialog.close()
    return
  }
  if(dialog.classList.contains('leaving'))return
  dialog.classList.add('leaving')
  dialog.querySelector(':focus')?.blur()
  const start=getComputedStyle(dialog).transform
  dialog.style.removeProperty('transform')
  dialog.animate([{transform:start},{transform:'translateY(110vh)'}],
    {duration:260,easing:'cubic-bezier(.4,0,.9,.65)'}).onfinish=()=>{
      if(dialog.classList.contains('leaving'))dialog.close()
    }
}
dialog.addEventListener('cancel',e=>{
  if(dialog.matches('.scheduleDrawer,.goalSheet')){e.preventDefault();dismissDialog()}
})
function modal(title,body,submit,label='保存',after){
  dialog.className=''
  dialog.style.removeProperty('--sheetTop')
  dialog.style.removeProperty('--sheetHeight')
  form.onchange=form.oninput=null
  form.innerHTML=`<div class="between"><h2>${title}</h2>${circle('close','X','关闭')}</div>${body}<div class="error" role="alert"></div>${submit?`<button class="primary">${label}</button>`:''}`
  form.onsubmit=e=>{
    e.preventDefault()
    if(dialog.classList.contains('leaving'))return
    const error=submit?.(Object.fromEntries(new FormData(form)))
    if(error){$('.error').textContent=error;$('.error').scrollIntoView({block:'nearest'});return}
    dismissDialog()
    save()
    render()
    after?.()
  }
  dialog.showModal()
  dialog.scrollTop=0
}
function fields(r={},ids=categories.keys()){
  return `<label>名称<input name="name" required maxlength="40" pattern=".*\\S.*" value="${esc(r.name||'')}" placeholder="输入活动名称"></label>
   <label>分类<select name="cat">${Array.from(ids,i=>`<option value="${i}" ${i===r.cat?'selected':''}>${esc(categories[i][0])}</option>`).join('')}</select></label>`
}
const seconds = t => t.split(':').reduce((a,v)=>a*60+Number(v),0)*(t.length===5?60:1)
const timeInput=(label,key,n,locked=false)=>`<label>${label}${n===86400?'<input disabled value="次日 00:00">':`<input type="time" required step="1" name="${key}" value="${clock(n)}" ${locked?'disabled':''}>`}</label>`
function editor(i,day){
  const list=rows(day),r=list[i],after=list[i+1],end=after?.start??86400
  modal('编辑日程',fields(r)+`<div class="row">${timeInput('开始','start',r.start,!i)}${timeInput('结束','end',end,!after)}</div>
   <p class="help">相邻时段会一起调整。全天从零点开始，最后一段结束于次日零点。</p>
   ${prefs.tracking?button('track:'+i+':'+day,icon('Timer',17)+'开始计时','secondary'):''}
   <div class="row">${end-r.start>1?button('split:'+i+':'+day,icon('Scissors',16)+'拆分','secondary'):''}${list.length>1?button('remove:'+i+':'+day,icon('Trash2',16)+'删除','secondary danger'):''}</div>`,f=>{
    const a=f.start?seconds(f.start):r.start,b=f.end?seconds(f.end):end
    if(a>=b||a<=(list[i-1]?.start??-1)||(after&&b>=(list[i+2]?.start??86400)))return '请保留相邻活动，并确保结束晚于开始。'
    const copy=structuredClone(list)
    Object.assign(copy[i],{start:a,name:f.name.trim(),cat:+f.cat})
    if(after)copy[i+1].start=b
    updateRows(copy,day)
  })
}
function updateRows(copy,day){
  const timer=state.logs[state.day].at(-1)
  if(!day&&timer){
    const r=copy.find(r=>r.start===timer.start)
    if(r)Object.assign(timer,{name:r.name,cat:r.cat})
  }
  state.plans[iso(date(day))]=copy
}
function insertAt(i,day){
  const list=rows(day),r=list[i]
  const start=r.start,end=list[i+1]?.start??86400
  modal('拆分记录',timeInput('拆分时间','at',Math.floor((start+end)/2))+fields(r),f=>{
    const at=seconds(f.at)
    if(at<=start||at>=end)return '拆分时间必须在这段记录内。'
    const copy=structuredClone(list)
    copy.splice(i+1,0,{start:at,name:f.name.trim(),cat:+f.cat})

    updateRows(copy,day)
  })
}
function quickAdd(mode,cell){
  const byWeek=mode===1&&taskView===1
  const n=byWeek?(cell==null&&taskWeek===monday(0)?0:taskWeek+(cell??0)):mode===0?day:0
  const when=n===0?Math.min(23,Math.floor(now()/3600)+1):11
  const choices=[...groups,0,2,4,6,7,9]
  const chip=(action,symbol,text)=>button(action,icon(symbol,15)+'<span>'+text+'</span>','chip')
  const links=state.goals.map((g,i)=>inUse(g)&&g.kind===0?`<option value="${i}">${esc(g.name)}</option>`:'').join('')
  const q=mode===1&&taskView===2?cell:null
  modal('',`<div class="quickName"><input autocomplete="off" required name="name" maxlength="50" placeholder="日程名称">${circle('dictate','Mic','语音输入')}</div>
    <div class="chips">${chip('panel:date','Calendar','今天')}
    <div data-mode="0">${chip('panel:time','Clock','')}${chip('panel:length','Timer','1h')}</div>
    <div data-mode="1">${chip('panel:remind','Clock','')}${chip('panel:inbox','Inbox','收集箱')}${chip('panel:priority','Flag','优先级')}${chip('panel:link','Target','关联目标')}</div></div>
    <div class="options">
      <label id="datePane">日期<input type="date" name="date" value="${cell===7?'':iso(date(n))}"></label>
      <div id="timePane" class="row"><label>开始<input type="time" name="start" value="${pad(when)}:00"></label>
        <label>结束<input type="time" name="end" value="${pad((when+1)%24)}:00"></label></div>
      <label id="lengthPane">时长（分钟）<input type="number" name="lengthMins" min="1" max="1440" value="60"></label>
      <label id="remindPane">待办时间<input name="time" type="time"></label>
      <label id="inboxPane">清单<select name="inbox">${listOptions()}</select></label>
      <label id="priorityPane">优先级<select name="priority"><option value="">未设置</option>${quadrants.map((s,j)=>`<option value="${j}" ${q===j?'selected':''}>${s}</option>`).join('')}</select></label>
      <label id="linkPane">关联目标<select name="link"><option value="">不关联</option>${links}</select>${links?'':'<small>请先在「洞察 → 目标」新建任务型目标。</small>'}</label>
      <p id="voicePane">请点击名称输入框，使用系统键盘上的麦克风听写。</p>
    </div>
    <div class="chips cats">${choices.map(c=>`<label style="--cat:${categories[c][2]}"><input type="radio" name="cat" value="${c}" ${c===(mode===1&&selectedGroup>=0?selectedGroup:groups[0])?'checked':''}><span><i></i>${esc(categories[c][0])}</span></label>`).join('')}</div>
    <label id="replaceCheck" hidden><input type="checkbox" name="replace">允许调整重叠的日程</label>`,f=>{
      if(!f.name.trim())return '请填写名称'
      const name=f.name.trim(),cat=+f.cat
      if(+f.mode===1){
        const task=state.tasks.push([name,taskGroup(cat),false,f.date,f.priority===''?3:+f.priority,f.date?'':iso(date(taskWeek)),null,f.time,f.inbox])-1
        if(f.link!=='')state.goals[+f.link].tasks.push(task)
        filter=0
        if(selectedList>=0&&inboxes[selectedList]!==f.inbox)selectedList=-1
        if(selectedGroup!==taskGroup(cat))selectedGroup=-1
        if(taskView===1&&f.date)taskWeek=monday(dateOffset(new Date(f.date+'T12:00:00')))
        if(page!==1&&visibleTabs().includes(1))go(1)
        requestAnimationFrame(()=>main.querySelector('[data-do="task:'+task+'"]')?.scrollIntoView({block:'center'}))
        notice('已添加待办 · '+name)
        return
      }
      if(!f.date||!f.start||!f.end)return '请填写日期和时间，结束时间最晚为当天 24:00'
      const start=seconds(f.start),end=seconds(f.end)||86400
      if(start>=end)return '结束时间须晚于开始时间'
      const offset=dateOffset(new Date(f.date+'T12:00:00'))
      const list=rows(offset),fallback={name:'待归类',cat:10}
      const conflicts=agenda(offset).filter(r=>r.start<end&&r.end>start&&!(r.cat===10&&r.name==='待归类'))
      if(conflicts.length&&!f.replace){
        $('#replaceCheck').hidden=false
        return '与「'+conflicts.map(r=>r.name).join('、')+'」重叠，请调整时间或勾选确认。'
      }
      const copy=list.filter(r=>r.start<start||r.start>=end)
      if(!list.length&&start)copy.push({...fallback,start:0})
      const alerts=Object.keys(prefs.alerts).filter(n=>prefs.alerts[n]).map(Number)
      copy.push({name,cat,start,alerts:start===0&&end===86400?[]:alerts})
      if(end<86400&&!list.some(r=>r.start===end))copy.push({...list.findLast(r=>r.start<end)??fallback,start:end,alerts:[]})
      updateRows(copy.sort((a,b)=>a.start-b.start),offset)
      day=offset
      if(page!==0&&visibleTabs().includes(0))go(0)
      if(view===2)view=0
      requestAnimationFrame(()=>{if($('.hours'))$('.hours').scrollTop=start/86400*$('.grid24').offsetHeight-52})
      notice('已添加日程 · '+name)
    })
  dialog.className='quickSheet'
  form.querySelector('.between').innerHTML=circle('close','X','取消添加')+radios('mode',['日程','待办'],mode)+'<button type="submit" class="addQuick">添加</button>'
  form.querySelector('.primary').remove()
  const el=form.elements
  const setLabel=(key,s)=>form.querySelector('[data-do="panel:'+key+'"] span').textContent=s
  const sync=e=>{
    const field=e?.target.name
    const task=el.mode.value==='1'
    for(const group of form.querySelectorAll('[data-mode]'))group.hidden=group.dataset.mode!==el.mode.value
    if(!field||field==='mode'){
      for(const key of ['start','end','lengthMins'])el[key].disabled=task
      for(const pane of form.querySelectorAll('.options>*'))pane.hidden=true
      el.name.placeholder=task?'待办事项':'日程名称'
      if(!task&&!el.date.value)el.date.value=iso(today)
    }
    if(field==='mode'){
      form.querySelector('.chips').scrollLeft=0
      if(task)el.cat.value=taskGroup(+el.cat.value)
    }
    for(const tag of form.querySelectorAll('.cats input'))tag.parentElement.hidden=task&&!groups.includes(+tag.value)
    if(field!=='replace'){
      $('#replaceCheck').hidden=true
      el.replace.checked=false
      $('.error').textContent=''
    }
    $('.addQuick').disabled=!el.name.value.trim()
    setLabel('date',el.date.value===iso(today)?'今天':el.date.value.slice(5).replace('-','/')||'整周')
    if(field==='lengthMins'){
      const end=seconds(el.start.value)+Number(el.lengthMins.value)*60
      el.end.value=el.lengthMins.value&&end<=86400?hm(end%86400):''
    }
    const diff=(seconds(el.end.value)||86400)-seconds(el.start.value)
    if(field==='start'||field==='end')el.lengthMins.value=diff>0?diff/60:''
    setLabel('time',el.start.value+'–'+(el.end.value||'选择结束'))
    setLabel('length',diff>0&&el.end.value?spanTime(diff):'时长')
    setLabel('remind',el.time.value)
    setLabel('priority',quadrants[el.priority.value]||'优先级')
    setLabel('inbox',el.inbox.value)
    setLabel('link',el.link.value?el.link.selectedOptions[0].text:'关联目标')
  }
  form.oninput=sync
  sync()
  el.name.focus()
}
function begin(record,at=now()){
  const log=state.logs[state.day]
  if(log.at(-1)?.start===at)log.pop()
  const list=rows(0)
  const index=list.indexOf(record)
  if(index>=0&&record.start>at)list.splice(index,1)
  const item={name:record.name,cat:record.cat,start:at}
  const existing=list.findIndex(r=>r.start===at)
  if(existing>=0)list[existing]=item
  else { list.push(item);list.sort((a,b)=>a.start-b.start) }
  log.push({...record,start:at})
}
function endFocus(){
  state.resume=null
  begin({name:'待归类',cat:10})
}
function interrupt(record){
  const at=now(),r=current()
  state.resume={...r,focus:r.focus??!!r.target,prior:(r.prior||0)+at-r.start,target:r.target??Math.max(60,(next()?.start??86400)-r.start)}
  begin(record,at)
}
function pick(i){
  const r=rows(0)[i]
  modal('切换活动',`<p>结束当前计时并开始「${esc(r.name)}」？</p>`,()=>{
    state.resume=null

    begin(r)
  },'完成并开始下一项')
}
function go(i){
  $('#toast').textContent=''
  settingsDetail=''
  page=i
  if(linkedPage!==undefined&&i!==linkedPage)history.replaceState(null,'',location.href.split('#')[0])
  window.scrollTo(0,0)
}
function turn(direction){
  if(view>=2){
    const d=date(day)
    day+=1-d.getDate()
    day+=direction===1?new Date(d.getFullYear(),d.getMonth()+1,0).getDate():-new Date(d.getFullYear(),d.getMonth(),0).getDate()
  }else day+=direction*(view===1?prefs.days:1)
}
let gesture
document.addEventListener('pointerdown',e=>{
  const area=e.target.closest('.swipe,.scale,nav,.segment,dialog .between') || (e.target===dialog?dialog:null)
  if(!area)return
  const selected=area.querySelector('.chosen')
  gesture={area,x:e.clientX,y:e.clientY,value:minutes,selected}
  gesture.sheet=area.matches('dialog:is(.scheduleDrawer,.goalSheet) .between')&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  if(area.matches('.scale')){
    gesture.step=parseFloat(getComputedStyle(area).getPropertyValue('--step'))
    area.setPointerCapture(e.pointerId)
  }
})
document.addEventListener('pointermove',e=>{
  if(gesture?.sheet&&(dialog.style.transform||e.clientY>gesture.y+4)){
    dialog.style.transform='translateY('+Math.max(0,e.clientY-gesture.y)+'px)'
    return
  }
  if(gesture?.area.matches('.scale'))setMinutes(gesture.value+(gesture.x-e.clientX)/gesture.step)
  if(!gesture?.area.matches('nav,.segment')||!gesture.selected)return
  const {area,selected,x}=gesture
  const bounds=area.getBoundingClientRect(),rect=selected.getBoundingClientRect()
  if(Math.abs(e.clientX-x)<5)return
  const offset=Math.max(bounds.left-rect.left+4,Math.min(bounds.right-rect.right-4,e.clientX-rect.left-rect.width/2))
  area.style.setProperty('--offset',offset+'px')
  area.classList.add('dragging')
})
function releaseGesture(){
  if(gesture?.sheet&&dialog.style.transform){
    const start=dialog.style.transform
    dialog.style.removeProperty('transform')
    dialog.animate([{transform:start},{transform:'none'}],{duration:210,easing:'ease-out'})
  }
  if(gesture)gesture.area.classList.remove('dragging')
  gesture=null
}
document.addEventListener('pointercancel',releaseGesture)
document.addEventListener('pointerup',e=>{
  if(!gesture)return
  const {area,x,y,value,step}=gesture
  const dragging=area.classList.contains('dragging')
  const dx=e.clientX-x,dy=e.clientY-y
  if(area.matches('dialog,dialog .between')&&dy>65){
    dismissDialog()
    releaseGesture()
    return
  }
  releaseGesture()
  if(area.matches('.scale')&&Math.abs(dx)<step/2){
    const rect=area.getBoundingClientRect()
    setMinutes(value+(e.clientX-rect.left-rect.width/2)/step)
  }
  if(dragging){
    const tab=document.elementFromPoint(e.clientX,e.clientY)?.closest('button')
    if(tab&&area.contains(tab))tab.click()
    return
  }
  if(Math.abs(dx)<32||Math.abs(dx)<Math.abs(dy))return
  if(area.matches('.swipe')){
    const direction=dx<0?1:-1
    if(area.matches('.weekly'))taskWeek+=direction*7
    else if(area.matches('.week'))day+=direction*7
    else turn(direction)
    render()
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('.swipe')?.animate([{transform:'translateX('+24*direction+'px)',opacity:.5},{transform:'none',opacity:1}],{duration:210})
  }
})
document.addEventListener('click',e=>{
  const item=e.target.closest('[data-do]')
  if(!item||dialog.matches('[open].leaving'))return
  const [action,id,offset]=item.dataset.do.split(':'),i=Number(id)
  if(window.localAccounts&&action==='account')return localAccounts.act(id,offset)
  if(cloud&&action==='account')return accountAction(id,offset)
  const oldSegment=item.closest('.segment')?.querySelector('.chosen')?.getBoundingClientRect()
  switch(action){
    case 'tab':go(i);break
    case 'habits':return habits.act(id,offset)
    case 'scheduleMenu':return scheduleMenu()
    case 'browse':return scheduleMenu(i)
    case 'newList':return editList(-1,scheduleMenu)
    case 'openList':
      selectedList=i;selectedGroup=-1;filter=0;taskView=0
      go(1)
      break
    case 'detail':
      if(id==='theme'||id==='language')return dayMenu(id)
      settingsScroll=window.scrollY
      settingsDetail=id
      window.scrollTo(0,0)
      break
    case 'backSettings':
      settingsDetail=''
      render()
      return window.scrollTo(0,settingsScroll)
    case 'switch':{
      const order=visibleTabs()
      state.navOrder=order.includes(i)?order.filter(v=>v!==i):[...order,i]
      break
    }
    case 'restore':state.navOrder=defaultNav;break
    case 'date':return modal('选择日期',`<input type="date" required name="date" value="${iso(date(day))}">${button("day:0","回到今天","text")}`,f=>{
      day=Math.round((new Date(f.date+'T12:00:00')-today)/86400000)
    },'查看日程')
    case 'day':
      day=i
      if($('.hours'))$('.hours').scrollTop=now()/86400*$('.grid24').offsetHeight-$('.hours').clientHeight*.4
      break
    case 'turn':turn(i);break
    case 'view':view=i;window.scrollTo(0,0);break
    case 'timelineDay':day=i;break
    case 'openDay':day=i;view=0;window.scrollTo(0,0);break
    case 'taskView':taskView=i;break
    case 'taskTurn':taskWeek+=i;break
    case 'thisWeek':taskWeek=monday(0);break
    case 'drawer':return taskDrawer()
    case 'manage':return manageTasks()
    case 'listAdd':return modal('添加','<div>'+entry('editList:-1',icon('Folder'),'新建清单')+entry('editGroup:-1',icon('Tag'),'新建分类')+entry('task:-1',icon('Plus'),'新增待办')+'</div>')
    case 'editList':return editList(i)
    case 'removeList':return modal('删除清单？','<p>清单里的待办将移入收集箱。</p>',()=>{
      for(const t of state.tasks)if(t[8]===inboxes[i])t[8]=inboxes[0]
      inboxes.splice(i,1)
      selectedList=-1
    },'删除',taskDrawer)
    case 'list':selectedList=i;selectedGroup=-1;filter=0;break
    case 'groupFilter':return modal('按分类查看','<div>'+groups.map(j=>entry('showGroup:'+j,glyph(j),categories[j][0])).join('')+'</div>')
    case 'showGroup':selectedGroup=i;selectedList=-1;filter=0;break
    case 'filters':return modal('筛选待办','<div>'+['全部待办','未完成','已完成'].map((s,j)=>entry('filter:'+j,'',s,'',filter===j?icon('Check'):'')).join('')+'</div>')
    case 'awake':
    case 'noise':return focusSettings(action)
    case 'category':return modal('选择分类','<div>'+groups.map(j=>entry('cat:'+j,glyph(j),categories[j][0],'',focusCategory===j?icon('Check'):'')).join('')+entry('categories',icon('Folder'),'分类管理')+'</div>')
    case 'cat':focusCategory=i;dialog.close();break
    case 'start':
      begin({name:categories[focusCategory][0],cat:focusCategory,target:minutes*60})
      break
    case 'edit':return editor(i,+offset)
    case 'split':return insertAt(i,+offset)
    case 'remove':return modal('删除这一段？',`<p>这段时间将并入${i?'上一':'下一'}项，时间轴保持连续。</p>`,()=>{
      const copy=structuredClone(rows(+offset))
      copy.splice(i,1)
      copy[0].start=0

      updateRows(copy,+offset)
    },'确认删除')
    case 'add':return quickAdd(0)
    case 'panel':
    case 'dictate':{
      const pane=document.getElementById((action==='dictate'?'voice':id)+'Pane')
      const show=pane.hidden
      for(const section of form.querySelectorAll('.options>*'))section.hidden=true
      pane.hidden=!show
      if(action==='dictate')form.elements.name.focus()
      return
    }
    case 'endFocus':endFocus();break
    case 'pause':
      if(state.resume){begin(state.resume);state.resume=null}
      else interrupt({name:'休息',cat:7})
      break
    case 'next':
      state.resume=null
      if(next())begin(next())
      else begin({name:'待归类',cat:10})
      notice('已开始 · '+current().name)
      break
    case 'pick':return pick(i)
    case 'chain':return showChains()
    case 'chainManage':return manageChains()
    case 'chainEdit':return editChain(i)
    case 'chainView':return viewChain(i)
    case 'chainStep':{
      const c=state.chains[i],log=c.log[iso(date(day))]??={}
      if(log[offset]===c.steps[offset])delete log[offset]
      else log[offset]=c.steps[offset]
      save()
      render()
      return viewChain(i)
    }
    case 'chainDelete':return modal('删除行为链','<p>删除「'+esc(state.chains[i].name)+'」及其完成记录？</p>',()=>{
      state.chains.splice(i,1)
    },'确认删除',manageChains)
    case 'insert':
      if(state.resume)return notice('请先恢复当前任务')
      return modal('临时活动',fields({cat:9}),f=>interrupt({name:f.name.trim(),cat:+f.cat}),'开始，暂停当前任务')
    case 'changeFocus':return changeFocus()
    case 'target':{
      const active=state.resume||current()
      return modal('预计时长',`<label>分钟<input name="mins" type="number" required min="0" max="1440" value="${Math.round(active.target/60)}"></label><p class="help">填 0 改用正计时。倒计时到点后继续记录。</p>`,f=>{active.focus??=true;active.target=+f.mins*60})
    }
    case 'filter':filter=i;dialog.close();break
    case 'task':return i<0?quickAdd(1):taskEditor(i)
    case 'deleteTask':return modal('删除待办？',`<p>「${esc(state.tasks[i][0])}」将从待办和关联目标中移除，无法撤销。</p>`,()=>{
      state.tasks.splice(i,1)
      for(const goal of state.goals){
        if(goal.tasks)goal.tasks=goal.tasks.filter(j=>j!==i).map(j=>j>i?j-1:j)
      }
      notice('已删除待办')
    },'确认删除')
    case 'newTask':return quickAdd(1,i)
    case 'check':
      state.tasks[i][2]=!state.tasks[i][2]
      state.tasks[i][6]=state.tasks[i][2]?iso(today):null
      break
    case 'track':
    case 'play':{
      const event=action==='track'?agenda(+offset)[i]:null
      const [name,cat]=event?[event.name,event.cat]:state.tasks[i]
      const length=event?event.end-event.start:0
      const target=event?(prefs.eventCountdown&&length<86400?length:0):prefs.taskMinutes*60
      return modal(event?'开始计时':'开始专注',`<p>结束当前活动并开始「${esc(name)}」？</p><p class="help">${target?'倒计时 · '+duration(target):'正计时'}，记录到今天的时间轴。</p>`,()=>{
        state.resume=null
        begin({name,cat,target,focus:true})
        go(2)
      },event?'开始计时':'开始专注')
    }
    case 'metric':
      metric=i
      if(dialog.open){
        const section=$('.dayDistribution')
        section.innerHTML=distribution({first:+section.dataset.day,count:1})
        return
      }
      break
    case 'period':period=i;shift=0;break
    case 'reportTab':reportTab=i;window.scrollTo(0,0);break
    case 'move':shift+=i;break
    case 'present':shift=0;break
    case 'focusDay':return modal(iso(date(i)),`<p>专注时长　${duration(focusSeconds(i))}</p><div class="dayDistribution" data-day="${i}">${distribution({first:i,count:1})}</div>`)
    case 'goal':return goalEditor(i)
    case 'goalDone':state.goals[i].done=!state.goals[i].done;break
    case 'archive':state.goals[i].status='archived';break
    case 'unstore':delete state.goals[i].status;break
    case 'deleteGoal':return modal('移入回收站？','<p>'+esc(state.goals[i].name)+'</p>',()=>{state.goals[i].status='trash'},'移入回收站')
    case 'numeric':{
      const g=state.goals[i]
      return modal('更新进度',`<label>已完成${g.measure?'（'+esc(g.measure)+'）':''}<input type="number" name="value" required min="0" step="any" value="${g.value}"></label>`,f=>{g.value=+f.value})
    }
    case 'habit':{
      const g=state.goals[i],d=iso(today)
      if(d<g.from||d>g.due)return notice('今天不在目标周期内')
      g.days=g.days.includes(d)?g.days.filter(s=>s!==d):[...g.days,d]
      break
    }
    case 'close':return dismissDialog()
    case 'system':return window.localAccounts?.system(i)
    case 'about':return cloud?cloud.details():modal('时序 · 个人版','<p>本机版的数据仅保存在当前浏览器中。不同设备之间暂未同步。</p>')
    case 'history':return snapshotHistory(true)
    case 'exportTable':return exportTable()
    case 'exportRecords':return exportRecords()
    case 'importRecords':return importRecords()
    case 'copyRecords':return copyPreviousRecords()
    case 'undoTransfer':return confirmRecords(readTransferBackup(),true)
    case 'days':return dayMenu()
    case 'anchor':return choosePref('anchor',prefs.days+' 天视图',['居中显示','从当天开始'])
    case 'soundPref':return choosePref('silent','通知铃声',['系统默认','静音'])
    case 'alert':prefs.alerts[i]=!prefs.alerts[i];break
    case 'removeAlert':delete prefs.alerts[i];break
    case 'addAlert':return modal('添加通知','<label>提前多少分钟<input type="number" name="lead" min="1" max="1440" required value="15"></label>',f=>{
      if(prefs.alerts[+f.lead])return '这个提醒已经开启'
      prefs.alerts[+f.lead]=true
    },'添加')
    case 'eventMode':return choosePref('eventCountdown','日程',['不倒计时','按日程时长倒计时'],[0,1])
    case 'taskMode':return modal('提醒事项计时',`<label>倒计时（分钟）<input type="number" min="0" max="1440" required name="mins" value="${prefs.taskMinutes}"></label><p class="help">填 0 不倒计时，从零开始累计。</p>`,f=>{prefs.taskMinutes=+f.mins})
    case 'quickDuration':return modal('专注默认时长',`<label>分钟<input type="number" min="1" max="120" required name="mins" value="${prefs.quickMinutes||25}"></label>`,f=>{minutes=prefs.quickMinutes=+f.mins})
    case 'integration':
      if((i===4||i===5)&&window.localAccounts)return localAccounts.system(3)
      return modal(['快捷计时小组件','Apple Watch 快捷计时','提醒事项记录日历','App 应用计时','睡眠数据','健身数据','正念数据'][i],
      '<p class="help">'+(['主屏幕小组件需要原生应用支持。当前可从专注页开始计时。','当前网页无法连接手表，可在手机的专注页开始计时。','待办计时保存在本机的日程时间轴。尚未连接系统日历，暂时无法选择其他日历。','需要使用系统快捷指令获取应用打开与关闭时间，当前网页未连接快捷指令。'][i]||'当前网页未接入苹果健康，无法读取或同步健康记录。')+'</p>')
    case 'choose':
      prefs[id]=+offset
      if(id==='days'&&prefs.days!==3&&prefs.anchor===2)prefs.anchor=0
      break
    case 'categories':return manageGroups()
    case 'sortGroups':return manageGroups(true)
    case 'editGroup':return editGroup(i)
    case 'pref':
      if(id==='webAlerts'&&!prefs.webAlerts)return requestAlerts()
      prefs[id]=!prefs[id]
      if(id==='notify')notice('已保存偏好，预览版暂不发送目标结算通知')
      break
    case 'stored':return storedGoals(id)
    case 'cleanDemo':{
      const {days,tasks,matches}=demoRecords()
      const data={...state,plans:{...state.plans},tasks:state.tasks.filter(t=>!tasks.includes(t))}
      const indices=new Map(data.tasks.map((task,i)=>[task,i]))
      data.goals=state.goals.map(g=>g.tasks?{...g,tasks:g.tasks.map(i=>indices.get(state.tasks[i]))}:g)
      const preview=[]
      for(const day of days){
        const kept=[],removed=[]
        for(const r of state.plans[day]){
          if(!matches.has(r)){kept.push(r);continue}
          removed.push(r.name)
          // The next start time defines the preceding record's end.
          const prev=kept.at(-1)
          if(prev&&!(prev.cat===10&&prev.name==='待归类'))kept.push({name:'待归类',cat:10,start:r.start})
        }
        preview.push(day+'（'+removed.join('、')+'）')
        if(kept.length)data.plans[day]=kept
        else delete data.plans[day]
      }
      return confirmRecords(JSON.stringify(data),false,false,'将清理以下旧版示例：'+[...preview,...tasks.map(t=>t[0])].join('、'))
    }
  }
  if(dialog.open)dismissDialog()
  save()
  render()
  if(oldSegment){
    const selected=main.querySelector('[data-do="'+item.dataset.do+'"]')
    if(selected)slide(selected,oldSegment.left-selected.getBoundingClientRect().left)
  }
})
dialog.addEventListener('click',e=>{
  const box=dialog.getBoundingClientRect()
  if(e.target===dialog && (e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))dismissDialog()
})

function createHabits(){
  const data=state.habits
  const periods=['每日','每周','每月','每年']
  const currentNames=['今天','本周','本月','今年']
  const intent=['每天','每周','每月','每年']
  const paints=['#e47188','#ff8d32','#e9b72f','#80b16c','#35c6c8','#5799ef','#9b83d5','#ec86ae']
  const stamps=['🥗','💧','📖','🚶','🛏️','💪','🌈','🌱','🧘','🏃','🎯','💡','✏️','🏊','🎨','🍎','🦷','💰','💻','🌷','☕','🏠','⭐','📅']
  const templates=[
    [['更健康的自己','💧喝水|8','🚶步行运动|5000|步','🛏️早睡','🥗吃蔬菜','🧘冥想|10|分钟'],['每天进步一点','📖阅读|15|分钟','✏️写日记','💻练习编程|30|分钟','🌱背单词|20|个']],
    [['动起来','💪力量训练|3','🏃跑步|10|公里','🏊游泳|2','🧘瑜伽|60|分钟'],['有计划地生活','📖学习|10|小时','🏠整理房间','📅每周复盘','🌷陪伴家人|2|小时']],
    [['月度计划','📖读完一本书|1|本','💰存钱|500|元','🎨参观展览','🏠彻底大扫除','🎯回顾月度目标','🌱学习新技能']],
    [['更健康的自己','🏥做年度体检','🦷去检查一下牙齿','👁️安排视力检查','📴调整数字使用边界','📄检查并更新自己的健康保险','🎯为自己设定健康目标'],['拓宽视野','📖读书|12|本','🌈去旅行|2','✏️年度总结']]
  ]
  const allTemplates=templates.flatMap((sections,p)=>sections.flatMap(([title,...rows])=>rows.map((s,i)=>{
    const [label,target=1,unit='次']=s.split('|'),stamp=Array.from(label)[0]+(label.includes('️')?'️':'')
    return {period:p,title,stamp,name:label.slice(stamp.length),target:+target,unit,color:paints[i%paints.length]}
  })))
  let tab=0,cursor=0
  const dayKey=n=>iso(date(n))
  const offset=s=>dateOffset(new Date(s+'T12:00:00'))
  function range(p,n){
    const d=date(n),y=d.getFullYear(),m=d.getMonth()
    if(p===0)return [n,n]
    if(p===1)return [n-d.getDay(),n-d.getDay()+6]
    return p===2?[n-d.getDate()+1,dateOffset(new Date(y,m+1,0,12))]:
      [dateOffset(new Date(y,0,1,12)),dateOffset(new Date(y,11,31,12))]
  }
  function move(p,n,step){
    const [a,b]=range(p,n)
    return step<0?a-1:b+1
  }
  function label(p,n){
    const [a,b]=range(p,n)
    const md=i=>(date(i).getMonth()+1)+'月'+date(i).getDate()+'日'
    return [md(n),md(a)+' - '+md(b),date(n).getFullYear()+'年'+(date(n).getMonth()+1)+'月',date(n).getFullYear()+'年'][p]
  }
  const num=v=>Math.round(v*100)/100
  const eligible=(h,a,b)=>h.start<=dayKey(b)&&(!h.end||h.end>=dayKey(a))
  const active=()=>data.items.filter(h=>!h.archived)
  const nextGroupId=()=>Math.max(0,...data.groups.map(g=>g.id))+1
  function progress(h,n){
    const [a,b]=range(h.period,n)
    let value=0,count=0
    for(let i=a;i<=Math.min(0,b);i++){
      const record=h.log[dayKey(i)]
      if(record){value+=record.value;count+=record.count}
    }
    value=num(value)
    const done=h.bad?count>0&&value<=h.target:value>=h.target
    return {value,count,done,ratio:h.bad?Number(done):Math.min(1,value/h.target)}
  }
  function record(h,n,v,add){
    const k=dayKey(n),old=h.log[k]
    const value=num(v+(add?old?.value||0:0))
    if(!value&&!h.bad)delete h.log[k]
    else{
      if(k<h.start)h.start=k
      h.log[k]={value,count:add?(old?.count||0)+1:old?.count||1}
    }
    data.hinted=true
  }
  const hb=(cmd,text,cls='',aria='')=>button('habits:'+cmd,text,cls,aria)
  const round=(cmd,symbol,aria)=>hb(cmd,icon(symbol,22),'glass circle',aria)
  const tabsRow=(cmd,labels,selected)=>`<div class="hTabs">${labels.map((v,i)=>hb(cmd+':'+i,v,i===selected?'selected':'',i===4?'收藏':'')).join('')}</div>`
  const periodTabs=(cmd,p)=>tabsRow(cmd,[...periods,icon('Star',18)],p)
  const arrow=(cmd,dir)=>hb(cmd+':'+dir,icon(dir<0?'ChevronLeft':'ChevronRight',21),'hArrow',dir<0?'上一期':'下一期')
  const belongs=(h,p)=>p===4?h.star:h.period===p
  const titleOf=h=>esc(h.stamp)+' '+esc(h.name)
  const fraction=(h,v)=>`${v}/${h.target} ${esc(h.unit)}`
  function habitCard(h){
    const i=data.items.indexOf(h),{value,count,ratio}=progress(h,cursor)
    const [a,b]=range(tab===4?0:h.period,cursor)
    const ring=hb('check:'+i,`<span>${esc(h.stamp)}</span>`,'hRing',esc('打卡 '+h.name))
    const summary=`<b>${esc(h.name)} ${h.period?icon('Calendar',13):''}</b>
      <small>${tab===4?periods[h.period]+' · ':''}${h.bad?'上限 ':''}${fraction(h,value)}</small>
      <strong>${count}<em> 次</em></strong>`
    return `<div class="hItem" style="--c:${h.color};--fill:${ratio*100}%">
      ${hb('item:'+i,summary,'hSummary')}${a<=0&&eligible(h,a,b)?ring:`<span class="hRing inactive"><span>${esc(h.stamp)}</span></span>`}</div>`
  }
  function view(){
    const p=tab===4?0:tab
    const list=active().filter(h=>belongs(h,tab))
    const section=(title,items,g=-1)=>`<div class="hSection"><b>${title}</b>${hb('new:'+g,icon('Plus',22),'circle','新建习惯')}</div>
      <div class="hItems ${data.cards?'hCards':''}">${items.map(habitCard).join('')}</div>`
    const grouped=data.grouped&&list.length&&data.groups.length
    const content=grouped?[...data.groups,null].map(g=>{
      const items=list.filter(h=>h.group===(g?.id??-1))
      return items.length?section(g?titleOf(g):'无分组',items,g?.id):''
    }).join(''):section(icon(['Leaf','Heart','Trees','Trees','Star'][tab],21)+(tab===4?'我的收藏':intent[tab]+'我会…'),list)
    return `<header class="hTop"><h1>习惯</h1>${round('report','HabitReport','习惯统计')}${round('menu','HabitMore','更多操作')}</header>
      ${periodTabs('tab',tab)}${content}
      ${list.length&&!data.hinted?`<div class="hTip">${icon('Sun')}<div class="grow"><b>点圆环打卡</b><small>点卡片其他地方，可以编辑习惯、查看历史记录。</small></div>${hb('hint',icon('X'),'circle','知道了')}</div>`:''}
      <div class="hDate glass">${arrow('move',-1)}${hb('today',`<span><small>${range(p,cursor)[0]===range(p,0)[0]?currentNames[p]:'回到'+currentNames[p]}</small>${label(p,cursor)}</span>`)}${arrow('move',1)}</div>`
  }

  const local=(key,text,cls='',aria='')=>`<button type="button" data-local="${key}" class="${cls}" ${aria?`aria-label="${aria}"`:''}>${text}</button>`
  function bind(fn){
    for(const b of form.querySelectorAll('[data-local]'))b.onclick=()=>fn(b.dataset.local)
  }
  function sheet(title,body,cls='',submit,label){
    modal(title,body,submit,label)
    dialog.className='hSheet '+cls
    form.firstElementChild.innerHTML=button('close',icon('X',22),'circle glass','关闭')+`<h2>${title}</h2>`
  }
  function menu(){
    const line=(key,symbol,title)=>hb(key,icon(symbol)+`<span class="grow">${title}</span>`,'hOption')
    const choice=(key,title,values)=>`<details><summary>${icon(key==='cards'?'Columns3':'Layers')}<span class="grow">${title}<small>${values[+!!data[key]]}</small></span>${icon('ChevronRight',16)}</summary>
      ${values.map((v,i)=>hb(key+':'+i,(!!i===!!data[key]?icon('Check',17):'<span></span>')+v,'hOption')).join('')}</details>`
    sheet('更多操作',line('library','Sun','浏览模板库')+'<hr>'+line('groups','Folder','编辑习惯分组')+line('sort','ListFilter','习惯排序')+'<hr>'+
      choice('grouped','分组方式',['不分组','按分组展示'])+choice('cards','显示方式',['列表','卡片'])+'<hr>'+line('archived','Archive','归档的习惯'),'hMenu')
    for(const el of form.querySelectorAll('details'))el.ontoggle=()=>{
      if(el.open)for(const other of form.querySelectorAll('details'))if(el!==other)other.open=false
    }
  }
  function library(p=tab){
    const items=allTemplates.filter(t=>p===4?data.favorites?.includes(t.name):t.period===p)
    let last=''
    const rows=items.map(t=>{
      const i=allTemplates.indexOf(t),heading=t.title!==last?`<h3>${t.title}</h3>`:''
      last=t.title
      return heading+`<div class="hTemplate">${hb('template:'+i,`${icon('Plus',24)}<span><i>${t.stamp}</i><b class="grow">${t.name}</b><small>${t.target} ${t.unit}</small></span>`)}
        ${local(i,icon('Star',16),data.favorites?.includes(t.name)?'starred':'','收藏模板 '+t.name)}</div>`
    }).join('')
    sheet(icon('Sun',16)+' 习惯灵感',periodTabs('library',p)+(rows||'<p class="empty">点模板旁的星星收藏它</p>'),'hFull hLibrary')
    bind(i=>{
      const name=allTemplates[i].name,list=data.favorites??=[],pos=list.indexOf(name)
      if(pos<0)list.push(name)
      else list.splice(pos,1)
      const top=dialog.scrollTop
      save()
      library(p)
      dialog.scrollTop=top
    })
  }
  function edit(i,template,group=-1){
    const old=data.items[i]
    const h=old||{period:tab===4?0:tab,target:1,unit:'次',stamp:'🥗',color:paints[data.items.length%paints.length],group,start:dayKey(0),log:{},...template}
    const select=(key,values,index)=>`<select name="${key}">${values.map((v,j)=>`<option value="${j}" ${index===j?'selected':''}>${v}</option>`).join('')}</select>`
    const chip=(key,symbol,text,cls='')=>local(key,icon(symbol,16)+text,'hChip '+cls)
    const extra=`${chip('method','Target','默认打卡方式 <span></span>')}${chip('start','CircleCheck','开始日 <span></span>')}`
    const more=`${chip('group','Layers','<span></span>','thin')}${chip('end','CircleSlash','<span></span>','thin')}`
    sheet(old?'编辑习惯':'新建习惯',`
      <div class="hIdentity">${radios('bad',['好习惯','坏习惯'],Number(!!h.bad))}
      <label class="hStar"><input name="star" type="checkbox" ${h.star||(!old&&tab===4)?'checked':''} aria-label="收藏习惯">${icon('Star',22)}</label>${circle('close','X','关闭')}</div>
      ${local('stamp',esc(h.stamp),'hStamp','更换图标')}
      <input name="name" class="hName" aria-label="习惯名称" value="${esc(h.name||'')}" maxlength="40" required>
      <div class="hChips">${chip('goal','Flag','<b></b><span></span>'+icon('ChevronDown',16))}
        ${old?extra:''}${chip('alert','Bell','<span></span>','thin')}
        ${old?more:local('more',icon('Ellipsis'),'hChip thin','更多设置')}
        <div class="hChips" id="hMore" hidden>${old?'':extra+more}</div>
      </div>
      <div class="hPanes">
        <div data-pane="stamp"><label>习惯图标<input name="stamp" maxlength="12" value="${esc(h.stamp)}"></label><div class="hStamps">${stamps.map((s,j)=>local('s'+j,s)).join('')}</div></div>
        <div data-pane="goal"><div class="row"><label>周期${select('period',periods,h.period)}</label>
          <label>目标值<input type="number" inputmode="decimal" step=".01" required max="99999999" name="target" value="${h.target}"></label>
          <label>单位<input name="unit" maxlength="6" value="${esc(h.unit)}" list="hUnits"></label></div>
          <datalist id="hUnits">${['次','分钟','小时','步','杯','公里','页','个','本','元'].map(v=>`<option>${v}</option>`).join('')}</datalist></div>
        <label data-pane="method">默认打卡方式${select('method',['完成习惯目标','每次增加 1','手动输入'],h.method??(h.bad?2:0))}</label>
        <label data-pane="start">开始日<input name="start" type="date" value="${h.start}"></label>
        <label data-pane="end">结束日（可选）<input name="end" type="date" value="${h.end||''}"></label>
        <label data-pane="alert">每天提醒时间（清空即关闭）<input name="alert" type="time" value="${h.alert||''}"><small>页面打开时提醒，可在设置里开启浏览器通知。</small></label>
        <label data-pane="group">习惯分组<select name="group"><option value="-1">无分组</option>${data.groups.map(g=>`<option value="${g.id}" ${g.id===h.group?'selected':''}>${titleOf(g)}</option>`).join('')}</select>
          <input name="newGroup" placeholder="或输入新分组名称" maxlength="24"></label>
        <div data-pane="color" class="hColors">${paints.map(c=>`<label style="--c:${c}"><input type="radio" name="color" value="${c}" aria-label="颜色 ${c}" ${c===h.color?'checked':''}><i></i></label>`).join('')}</div>
      </div>
      <div class="hFoot">${local('color','<i></i>','hChip','选择颜色')}${old?hb('archive:'+i,icon('Archive',17)+' 归档习惯'):hb('library',icon('Sun',17)+' 习惯灵感')}</div>`,
      'hEditor '+(old?'hEdit':'hCreate'),f=>{
        if(!f.name.trim()||!f.stamp.trim()||!f.unit.trim()||!f.start)return '请填写名称、图标、单位和开始日'
        if(f.end&&f.end<f.start)return '结束日不能早于开始日'
        if(Object.keys(h.log).some(k=>k<f.start||f.end&&k>f.end))return '起止日期需包含已有打卡记录'
        const name=f.newGroup.trim()
        let group=+f.group
        if(name){
          group=data.groups.find(g=>g.name===name)?.id??nextGroupId()
          if(!data.groups.some(g=>g.id===group))data.groups.push({id:group,stamp:'📁',name})
        }
        Object.assign(h,{name:f.name.trim(),stamp:f.stamp.trim(),color:f.color,period:+f.period,unit:f.unit.trim(),target:+f.target,
          method:+f.method,group,start:f.start,end:f.end,alert:f.alert,bad:!!+f.bad,star:!!f.star})
        if(!old)data.items.push(h)
        tab=tab===4&&h.star?4:h.period
        cursor=0
      },old?'保存':icon('ArrowRight',21))
    const el=form.elements
    const chipText=(key,text)=>form.querySelector(`[data-local="${key}"] span`).textContent=text
    function refresh(){
      const p=+el.period.value,bad=+el.bad.value
      el.target.min=bad?'0':'0.01'
      el.name.placeholder=intent[p]+(bad?'我不再…':'我会…')
      form.querySelector('[data-local="goal"] b').textContent=periods[p]+(bad?'上限':'目标')
      chipText('goal',el.target.value+el.unit.value)
      chipText('method',el.method.selectedOptions[0].text)
      chipText('start',cnDate(el.start.value))
      chipText('end',cnDate(el.end.value)||'结束日')
      chipText('alert',el.alert.value||'通知')
      chipText('group',el.newGroup.value||(el.group.value==='-1'?'习惯分组':el.group.selectedOptions[0].text))
      form.querySelector('.hStamp').textContent=el.stamp.value
      form.style.setProperty('--hColor',el.color.value)
    }
    const show=k=>{
      for(const pane of form.querySelectorAll('[data-pane]'))pane.hidden=pane.dataset.pane!==k||!pane.hidden
    }
    show('')
    refresh()
    form.oninput=e=>{
      if(e.target.name==='bad')el.method.value=+el.bad.value?2:0
      refresh()
    }
    bind(k=>{
      if(k==='more'){ $('#hMore').hidden=false;form.querySelector('[data-local="more"]').hidden=true;return }
      if(/^s\d+$/.test(k)){el.stamp.value=stamps[+k.slice(1)];refresh();k=''}
      show(k)
      form.querySelector('[data-pane]:not([hidden])')?.scrollIntoView({block:'nearest'})
    })
    for(const input of form.querySelectorAll('[data-pane] input'))input.oninvalid=()=>{input.closest('[data-pane]').hidden=false}
    if(!old)form.querySelector('button.primary').setAttribute('aria-label','创建习惯')
  }

  function item(i){
    const h=data.items[i],v=h.log[dayKey(0)]?.value??0
    sheet(titleOf(h),`<p>今天进度 · ${v} ${esc(h.unit)}</p>
      ${hb('edit:'+i,'编辑习惯')}${hb('history:'+i,'历史记录')}${hb('backfill:'+i,'补打卡')}
      ${eligible(h,0,0)?hb('amount:'+i,'查看今天进度'):''}${h.log[dayKey(0)]?hb('reset:'+i,'重置今天进度','danger'):''}`,'hActions')
  }
  function historyView(i){
    const h=data.items[i]
    const rows=Object.keys(h.log).sort().reverse().map(k=>hb('past:'+i+','+offset(k),
      `<span class="grow">${cnDate(k)}<small>${h.log[k].count} 次打卡</small></span>${h.log[k].value} ${esc(h.unit)}${icon('ChevronRight',16)}`,'entry')).join('')
    sheet('历史记录',`<h3>${titleOf(h)}</h3><div>${rows||'<p class="empty">暂无打卡记录</p>'}</div>
      ${hb('backfill:'+i,'补打卡','primary')}`,'hFull hHistory')
  }
  function amount(i,n=0,choose=false){
    const h=data.items[i]
    const max=h.end&&h.end<dayKey(0)?h.end:dayKey(0)
    if(choose)n=Math.min(n,offset(max))
    sheet(titleOf(h),`<div class="hWhen">${choose?`<label>补打卡日期<input name="when" type="date" required value="${dayKey(n)}" max="${max}"></label>`:n?cnDate(dayKey(n)):'今天进度'}<small></small></div>
      ${radios('mode',['增加','设为'],0)}
      <div class="hValue"><strong></strong> ${esc(h.unit)}${local('del',icon('Undo2',24),'circle','退格')}</div>
      <div class="hKeys" style="--c:${h.color}">${[7,8,9,4,5,6,1,2,3,'.',0].map(k=>local(k,k)).join('')}<button type="submit" aria-label="确认打卡">${icon('Check',24)}</button></div>`,
      'hAmount',()=>{
        const add=+form.elements.mode.value===0
        if(choose&&(!form.elements.when.value||form.elements.when.value>max))return '请选择有效日期'
        if(add&&!+value)return '请输入增加量'
        record(h,n,+value,add)
      })
    form.querySelector(':scope > .primary').remove()
    const submit=form.querySelector('.hKeys [type=submit]')
    let value='',fresh=true
    function paint(){
      form.querySelector('strong').textContent=value||'0'
      submit.disabled=!+value&&+form.elements.mode.value===0
    }
    function reset(){
      if(choose&&form.elements.when.value)n=offset(form.elements.when.value)
      const v=h.log[dayKey(n)]?.value??0
      form.querySelector('.hWhen small').textContent=`已记录 ${v} ${h.unit}`+(dayKey(n)<h.start?' · 保存后开始日将提前至这一天':'')+(h.bad?' · 未超上限即达标，可设为 0':'')
      value=+form.elements.mode.value?String(v):''
      fresh=true
      paint()
    }
    form.onchange=reset
    bind(k=>{
      if(k==='del')value=value.slice(0,-1)
      else{
        const next=(fresh?'':value)+k
        if(!/^\d{0,8}(\.\d{0,2})?$/.test(next))return
        value=next.replace(/^\./,'0.').replace(/^0(?=\d)/,'')
      }
      fresh=false
      paint()
    })
    reset()
  }
  function check(i){
    const h=data.items[i]
    if(cursor<0&&(tab===4||range(h.period,cursor)[1]<0))return amount(i,cursor,true)
    if(!eligible(h,0,0))return amount(i,0,true)
    const left=num(h.target-progress(h,0).value)
    if(h.method===2||(!h.method&&left<=0))return amount(i)
    record(h,0,h.method===1?1:h.bad?0:left,true)
    save()
    render()
  }
  const grip='<button type="button" class="grip" aria-label="拖动或用上下键排序">'+icon('Grip',22)+'</button>'
  function groupEditor(){
    let nextId=nextGroupId()
    const row=g=>`<div class="groupRow" data-group="${g.id}">${local('remove',icon('Minus',16),'hRemove','移除分组')}
      <input value="${esc(g.stamp)}" aria-label="分组图标" maxlength="12" required>
      <input value="${esc(g.name)}" placeholder="分组名称" aria-label="分组名称" maxlength="24" required>${grip}</div>`
    sheet('编辑习惯分组',`<div class="hGroupList">${data.groups.map(row).join('')}</div>`,'hFull hGroups',()=>{
      const groups=Array.from($('.hGroupList').children,row=>({id:+row.dataset.group,stamp:row.children[1].value.trim()||'📁',name:row.children[2].value.trim()}))
      if(groups.some(g=>!g.name)||new Set(groups.map(g=>g.name)).size!==groups.length)return '分组名称不能为空或重复'
      data.groups=groups
      for(const h of data.items)if(!groups.some(g=>g.id===h.group))h.group=-1
    })
    const list=$('.hGroupList')
    form.firstElementChild.insertAdjacentHTML('beforeend',local('add',icon('Plus',23),'glass circle','新建分组'))
    function add(){
      list.insertAdjacentHTML('beforeend',row({id:nextId++,stamp:'📁',name:''}))
      list.lastElementChild.children[2].focus()
    }
    form.querySelector('[data-local="add"]').onclick=add
    list.onclick=e=>e.target.closest('[data-local="remove"]')?.parentElement.remove()
    enableSorting(list,()=>{})
    if(!data.groups.length)add()
  }
  function sorting(p=tab,order=data.items.slice()){
    const subset=order.filter(h=>!h.archived&&belongs(h,p))
    const section=(name,items)=>`<details open><summary>${icon('ChevronDown',18)} ${name}</summary><div class="hSortList">${items.map(h=>
      `<div class="groupRow" data-group="${data.items.indexOf(h)}"><span class="grow">${titleOf(h)}</span>${grip}</div>`).join('')||'<p>这里还没有习惯</p>'}</div></details>`
    const body=data.grouped?[...data.groups,null].map(g=>section(g?titleOf(g):'无分组',subset.filter(h=>h.group===(g?.id??-1)))).join(''):section('全部习惯',subset)
    sheet('习惯排序',periodTabs('sortTab',p)+'<div>'+body+'</div>','hFull hSort',()=>{data.items=order})
    for(const b of form.querySelectorAll('.hTabs button'))b.onclick=e=>{
      e.stopPropagation()
      sorting(+b.dataset.do.split(':').pop(),order)
    }
    for(const list of form.querySelectorAll('.hSortList'))enableSorting(list,ids=>{
      const items=ids.map(i=>data.items[i])
      let j=0
      order=order.map(h=>items.includes(h)?items[j++]:h)
    })
  }

  const percent=ratio=>Math.round(ratio*100)+'%'
  function stats(h){
    let done=0,total=0
    const end=Math.min(0,offset(h.end||dayKey(0)))
    for(let n=offset(h.start);n<=end;n=move(h.period,n,1)){
      total++
      if(progress(h,n).done)done++
    }
    return {done,total,ratio:total?done/total:0}
  }
  function insights(){
    let index=0,group=null,year=false
    const positions=[0,0,0,0]
    let heatDate=0
    const picker=(p,n,key)=>`<div class="hPicker">${local(key+'-',icon('ChevronLeft',18),'hArrow','上一期')}${label(p,n)}${local(key+'+',icon('ChevronRight',18),'hArrow','下一期')}</div>`
    function matrix(items,p){
      const n=positions[p],unit=Math.min(p+1,3)
      const [a,b]=range(unit,n)
      const dates=[]
      if(p===3)for(let i=-4;i<=0;i++)dates.push(dateOffset(new Date(date(n).getFullYear()+i,0,1,12)))
      else for(let i=range(p,a)[0];i<=b;i=move(p,i,1))dates.push(i)
      let done=0,total=0
      const rows=items.map(h=>{
        const cells=dates.map(i=>{
          const [first,last]=range(p,i)
          if(!eligible(h,first,last)||first>0)return '<i class="hSkip"></i>'
          const progressAt=progress(h,i)
          done+=+progressAt.done
          total++
          return `<i style="--c:${h.color};--alpha:${progressAt.ratio}" title="${label(p,i)} ${fraction(h,progressAt.value)}"></i>`
        }).join('')
        return `<span>${titleOf(h)}</span>${cells}`
      }).join('')
      const labels=dates.map(i=>{
        const d=date(i),start=dateOffset(new Date(d.getFullYear(),0,1,12))
        const text=[d.getDate(),'W'+(1+Math.floor((i-start)/7)),d.getMonth()+1+'月',d.getFullYear()][p]
        return `<small class="${range(p,i)[0]===range(p,0)[0]?'hNow':''}">${text}</small>`
      }).join('')
      return `<div class="hLine"><b>${periods[p]}目标</b><strong class="hScore">🔥 ${percent(total?done/total:0)}</strong></div>
        ${picker(unit,n,'r'+p)}<div class="hMatrixScroll"><div class="hMatrix" style="--cols:${dates.length}">${rows}<span></span>${labels}</div></div>`
    }
    function bars(items,p){
      const rank=index===3,n=positions[p]
      const rows=items.map(h=>({h,...(rank?stats(h):progress(h,n))}))
      if(rank)rows.sort((a,b)=>b.ratio-a.ratio||b.done-a.done)
      return `<div class="hLine"><b>${periods[p]}目标</b>${rank?'':picker(p,n,'r'+p)}</div>`+rows.map(({h,value,done,total,ratio})=>{
        const text=rank?`${done}/${total}${['天','周','月','年'][p]}`:fraction(h,value)
        return `<div class="hBar" style="--c:${h.color};--fill:${percent(ratio)}">
          ${rank?'':`<i>${esc(h.stamp)}</i>`}<div class="grow">
          <div class="hLine">${rank?`<b>${percent(ratio)}</b>`:''}<b>${rank?titleOf(h):esc(h.name)}</b><small>${text}</small></div><div></div></div>
          ${rank?'':`<em>${percent(ratio)}</em>`}</div>`
      }).join('')
    }
    function heatmap(h){
      const [a,b]=range(year?3:2,heatDate)
      let count=0,total=0,best=0,streak=0,cells='<i></i>'.repeat(year?0:date(a).getDay())
      for(let n=a;n<=b;n++){
        const d=date(n),v=h.log[dayKey(n)],valid=n<=0&&eligible(h,n,n)
        const ok=valid&&v&&(h.period!==0||progress(h,n).done)
        if(valid)total++
        if(ok){count++;best=Math.max(best,++streak)}
        else streak=0
        cells+=`<i class="${ok?'hit':valid?'miss':'future'}" title="${label(0,n)} · ${v?.value??0} ${esc(h.unit)}"></i>`
        if(year&&date(n+1).getDate()===1)cells+='<i></i>'.repeat(31-d.getDate())+`<small>${d.getMonth()+1}月</small>`
      }
      const rate=percent(total?count/total:0)
      return `<section class="hPanel" style="--c:${h.color}"><b>${titleOf(h)}</b>
        ${year?'':`<small>${count} 天 / ${rate}</small>`}<div class="hHeat">${cells}</div>
        ${year?`<div class="hLine">${[count,rate,best].map((v,i)=>`<b>${v}<small>${['出席','出席率','最佳连续'][i]}</small></b>`).join('')}</div>`:
        `<div class="hLine">${[...'日一二三四五六'].map(s=>`<small>${s}</small>`).join('')}</div>`}</section>`
    }
    function draw(){
      const top=dialog.open?dialog.scrollTop:0
      const items=active().filter(h=>group===null||h.group===group)
      const filters=data.groups.length?`<div class="hFilters">${[...data.groups,{id:-1,name:'无分组',stamp:'📦'}].map(g=>local('g'+g.id,esc(g.stamp),g.id===group?'selected':'',esc(g.name))).join('')}</div>`:''
      let body=''
      if(index===2)body=picker(year?3:2,heatDate,'heat')+`<div class="hHeats ${year?'yearly':''}">${items.map(heatmap).join('')}</div>`
      else periods.forEach((_,p)=>{
        const list=items.filter(h=>h.period===p)
        if(list.length)body+=`<section class="hPanel">${index===0?matrix(list,p):bars(list,p)}</section>`
      })
      sheet('习惯统计',`<div class="hTabs">${['报告','进度','动态','排行榜'].map((s,i)=>local('t'+i,s,index===i?'selected':'')).join('')}</div>
        ${filters}${items.length?body:'<p class="empty">暂无习惯</p>'}`,'hInsights')
      if(index===2)form.firstElementChild.insertAdjacentHTML('beforeend',local('span',(year?'年':'月')+icon('ChevronDown',14),'glass','切换月或年'))
      bind(k=>{
        if(k==='span')year=!year
        else if(k.startsWith('heat'))heatDate=move(year?3:2,heatDate,k.endsWith('-')?-1:1)
        else if(k[0]==='r'){
          const p=+k[1]
          positions[p]=move(index===0?Math.min(3,p+1):p,positions[p],k.endsWith('-')?-1:1)
        }else if(k[0]==='g')group=group===+k.slice(1)?null:+k.slice(1)
        else {index=+k[1];positions.fill(0)}
        draw()
      })
      dialog.scrollTop=top
    }
    draw()
  }
  function act(cmd,param){
    const i=Number(param),p=tab===4?0:tab,h=data.items[i]
    switch(cmd){
      case 'menu':return menu()
      case 'report':return insights()
      case 'tab':tab=i;cursor=0;break
      case 'move':cursor=move(p,cursor,i);break
      case 'today':cursor=0;break
      case 'cards':case 'grouped':data[cmd]=!!i;break
      case 'hint':data.hinted=true;break
      case 'new':return edit(-1,null,param===undefined?-1:i)
      case 'library':return library(param===undefined?tab:i)
      case 'template':return edit(-1,allTemplates[i])
      case 'item':return item(i)
      case 'edit':return edit(i)
      case 'history':return historyView(i)
      case 'amount':return amount(i)
      case 'check':return check(i)
      case 'backfill':return amount(i,Math.min(cursor,-1),true)
      case 'past':return amount(...param.split(',').map(Number))
      case 'reset':return sheet('重置今天进度？',`<p>${titleOf(h)} · 只清除今天的打卡记录。</p>`,'',()=>{delete h.log[dayKey(0)]},'重置')
      case 'groups':return groupEditor()
      case 'sort':return sorting()
      case 'archive':return sheet('归档习惯？',`<p>${titleOf(h)} · 历史记录将保留，可随时恢复。</p>`,'',()=>{h.archived=true},'归档')
      case 'archived':return sheet('归档的习惯','<div>'+ (data.items.map((v,j)=>v.archived?hb('restore:'+j,`<span class="grow">${titleOf(v)}</span>恢复`,'entry'):'').join('')||'<p class="empty">暂无归档习惯</p>')+'</div>','hFull')
      case 'restore':h.archived=false;tab=h.period;cursor=0;break
    }
    if(dialog.open)dialog.close()
    save()
    render()
  }
  return {view,act}
}
const habits=createHabits()
renewGoals()
installLocale(()=>prefs.language,()=>new Set([
  ...state.tasks.map(t=>t[0]),...state.habits.items.map(h=>h.name),
  ...inboxes.slice(1),...rows(0).filter(r=>r.name!==categories[r.cat]?.[0]&&r.name!=="休息"&&r.name!=="待归类").map(r=>r.name)
]))
render()
