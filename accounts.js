;(()=>{
const root=document.currentScript.dataset.storage||'shixu-ui-v1'
const read=(k,d)=>JSON.parse(localStorage.getItem(k)||'null')??d
const accounts=read(root+':accounts',[])
const active=accounts.find(a=>a.id===sessionStorage.getItem(root+':active'))
const storage=active?root+':'+active.id:root
const options=read(storage+':config',{channels:[],merge:true,minutes:0,auto:false,backup:'off',time:'02:00'})
const persist=()=>localStorage.setItem(storage+':config',JSON.stringify(options))
const displayName=()=>state.profile?.name||active?.name||'本机账号'
let tab=0,connection,busy=false
const status=()=>busy?'同步中…':connection?.last?'上次同步 '+new Date(connection.last).toLocaleString('zh-CN'):connection?'已连接 · 等待同步':'数据保存在此设备'
function avatar(src=state.profile?.avatar){
  return /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(src)?
    '<img class="sxAvatar" alt="个人头像" src="'+src+'">':
    '<span class="sxAvatar">'+esc(Array.from(displayName())[0]||'时')+'</span>'
}
function accountCard(){
  return button('account:open',avatar()+'<span class="grow"><b>'+esc(displayName())+'</b><small id="storageStatus">'+status()+'</small></span>'+icon('ChevronRight'),'profile sxCard')
}
function editProfile(){
  let photo=state.profile?.avatar||''
  modal('编辑个人资料','<div class="sxPerson"><div id="sxPreview">'+avatar(photo)+'</div>'+
    '<input id="sxPhoto" hidden type="file" accept="image/*"><div class="sxActions">'+
    '<button type="button" id="sxChoose" class="sxLink">选择照片</button><button type="button" id="sxClear">移除头像</button></div></div>'+
    '<label>昵称<input name="displayName" required maxlength="24" value="'+esc(displayName().slice(0,24))+'"></label>'+
    '<small>头像和昵称会随时序记录同步，不影响 ChatGPT 资料。</small>',data=>{
      if(!data.displayName.trim())return '请输入昵称'
      state.profile={name:data.displayName.trim(),avatar:photo}
    })
  const input=$('#sxPhoto'),preview=$('#sxPreview'),submit=form.querySelector('.primary')
  $('#sxChoose').onclick=()=>input.click()
  $('#sxClear').onclick=()=>{photo='';preview.innerHTML=avatar('');input.value=''}
  input.onchange=async()=>{
    const file=input.files[0]
    if(!file)return
    const url=URL.createObjectURL(file)
    submit.disabled=true
    try{
      const image=new Image()
      image.src=url
      await image.decode()
      const size=Math.min(image.naturalWidth,image.naturalHeight)
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=192
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='#fff'
      ctx.fillRect(0,0,192,192)
      ctx.drawImage(image,(image.naturalWidth-size)/2,(image.naturalHeight-size)/2,size,size,0,0,192,192)
      photo=canvas.toDataURL('image/jpeg',.82)
      preview.innerHTML=avatar(photo)
    }catch{notice('无法读取这张图片，请换一张')}
    finally{URL.revokeObjectURL(url);submit.disabled=false}
  }
}
function accountDialog(){
  const list=[{name:'本机账号'},...accounts].map((a,i)=>{
    const chosen=a.id===active?.id
    if(a.hidden&&!chosen)return ''
    return '<div class="sxCurrent">'+button('account:switch:'+i,icon(chosen?'CircleCheck':'Circle')+'<span class="grow">'+esc(chosen?displayName():a.name)+'</span>','entry')+
      (i&&!chosen?circle('account:remove:'+i,'Trash2','移出账号列表','danger'):'')+'</div>'
  }).join('')
  modal('我的账号','<div class="sxPerson">'+button('account:edit',avatar()+icon('PenLine',16),'sxEdit','更换头像或昵称')+
    '<strong>'+esc(displayName())+'</strong><small>'+esc(active?.name||'本机账号')+'</small>'+
    button('account:panel',icon('Cloud')+esc(status())+icon('ChevronRight',16),'sxStatus')+
    list+button('account:add',icon('Plus',17)+'添加账号','sxLink')+(accounts.some(v=>v.hidden)?button('account:unhide','恢复隐藏账号','sxLink'):'')+
    '<p>本机账号分别保存记录，无密码保护。退出后回到默认账号。</p><div class="sxActions">'+button('close','取消','secondary')+
    (active?button('account:switch:0','退出登录','sxLogout'):button('account:edit','编辑资料','primary'))+'</div></div>')
}
function panel(){
  const row=(cmd,sym,title,sub,value)=>entry(cmd,icon(sym,22),title,sub,value?'<em>'+esc(value)+'</em>':icon('ChevronRight',16))
  const toggle=(id,title,sub)=>'<button type="button" class="entry" data-do="account:'+id+'" role="switch" aria-checked="'+!!options[id]+'">'+icon('RotateCcw',22)+'<span class="grow"><b>'+title+'</b><small>'+sub+'</small></span><i class="switch"></i></button>'
  const channels=options.channels.map((c,i)=>row('account:dav:'+i,'Cloud',c.name,c.url,connection===c?'已连接':'连接')).join('')
  const latest='<div class="sxInfo">'+icon('Cloud')+'<span class="grow">'+esc(connection?.name||'本机存储')+'<small>'+esc(status())+'</small></span></div>'
  const run=row('account:run','RotateCcw','立即同步','检查远端版本，合并两端独立的更改','同步')
  const interval=row('account:interval','Clock','固定间隔同步','页面打开期间运行',options.minutes?options.minutes+' 分钟':'关闭')
  const sections=[
    '<h3>同步模式</h3>'+row('account:merge','Layers',options.merge?'合并同步（推荐）':'手动选择','遇到同一条记录的冲突时保留两份供选择','切换')+
    '<h3>WebDAV 通道</h3>'+channels+row('account:dav','Plus','添加 WebDAV','支持允许浏览器跨域访问的 HTTPS 服务')+
    '<h3>本机存储</h3>'+row('history','Folder','本机历史备份','自动保留最近 7 个使用日的快照'),
    '<h3>本地备份导出</h3>'+row('exportRecords','Archive','导出备份到本地','完整 JSON 文件，可保存到 iCloud 云盘')+row('exportTable','ListChecks','导出表格','CSV 文件，仅供查看')+
    '<h3>通道备份</h3>'+row('account:upload','Cloud','立即备份','写入独立备份文件，保留上一份','备份')+
    row('account:schedule','Clock3','自动备份频率','仅在页面打开且通道已连接时运行',options.backup==='daily'?options.time:options.backup==='hourly'?'每小时':'关闭'),
    run+'<h3>通道同步状态</h3>'+latest+'<h3>自动数据同步</h3>'+toggle('auto','连接后自动同步','输入应用密码并连接后检查远端版本')+interval,
    row('account:run','Laptop','立即跨端同步','两台设备请连接同一 WebDAV 目录','同步')+'<h3>跨端自动同步</h3>'+toggle('pull','回到前台时同步','从其他设备拉取更改并合并')+interval+latest,
    '<h3>数据恢复</h3>'+row('importRecords','Folder','从文件导入备份','选择时序 JSON 文件，确认后替换')+row('account:latest','Cloud','从通道下载恢复','读取最近一次通道备份')+row('account:previous','Undo2','恢复上一份通道备份','读取轮换前的备份')+row('history','CalendarDays','本机历史备份','最近 7 个使用日')+(readTransferBackup()?row('undoTransfer','Undo2','恢复替换前的记录'):'')
  ]
  return '<div class="sxPanel">'+segment('account:tab',['基础','备份','同步','跨端','导入'],tab)+sections[tab]+'</div>'
}
let auth=''
function dav(i){
  const c=options.channels[i]
  modal(c?'连接 WebDAV':'添加 WebDAV','<label>名称<input required name="name" maxlength="30" value="'+esc(c?.name||'坚果云')+'"></label><label>已有的专用目录<input type="url" name="url" required value="'+esc(c?.url||'https://dav.jianguoyun.com/dav/shixu/')+'"></label><label>账号<input name="user" required value="'+esc(c?.user||'')+'"></label><label>应用密码<input type="password" name="password" autocomplete="off" required></label><small>请先在网盘建立专用目录。仅连接可信服务器，密码仅在本次页面中使用。备份为明文。浏览器可能限制跨域访问。</small>'+(c?button('account:forget:'+i,'移除通道','danger'):''),null)
  form.insertAdjacentHTML('beforeend','<button class="primary">连接并保存</button>')
  form.onsubmit=async e=>{
    e.preventDefault()
    const data=Object.fromEntries(new FormData(form)),err=form.querySelector('.error')
    try{
      const url=new URL(data.url)
      if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw Error()
      const item={name:data.name,user:data.user,url:url.href.replace(/\/?$/,'/')}
      const token='Basic '+btoa(unescape(encodeURIComponent(data.user+':'+data.password)))
      const r=await fetch(item.url,{method:'PROPFIND',headers:{Authorization:token,Depth:'0'},redirect:'error',signal:AbortSignal.timeout(15000)})
      if(!r.ok||r.status!==207||!err.isConnected||!dialog.open)throw Error()
      if(c)options.channels[i]=item
      else options.channels.push(item)
      connection=item;auth=token;persist()
      form.reset();dialog.close();render()
      if(options.auto)run('run')
      else notice('WebDAV 已连接')
    }catch{err.textContent='未连接，请检查目录、应用密码和服务器跨域许可。仍可使用文件备份。'}
  }
}
function combine(base,left,right){
  if(!base)return
  const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
  function pick(a,b,c){
    if(same(b,c)||same(a,c))return b
    if(same(a,b))return c
    throw Error()
  }
  try{
    for(const k of ['categories','day','groupOrder'])if(!same(base[k],left[k])||!same(base[k],right[k]))return
    const result={}
    for(const k of new Set([...Object.keys(left),...Object.keys(right)])){
      const a=base[k],b=left[k],c=right[k]
      if(k==='tasks'&&same(base.goals,left.goals)&&same(base.goals,right.goals)&&b.length>=a.length&&c.length>=a.length){
        const x=b.slice(a.length),y=c.slice(a.length)
        result[k]=a.map((v,i)=>pick(v,b[i],c[i])).concat(x,same(x,y)?[]:y)
      }else result[k]=pick(a,b,c)
    }
    for(const v of [base,left,right])if(!v.plans||!v.logs)return
    const chain=v=>[v.plans,v.logs,v.resume]
    pick(chain(base),chain(left),chain(right))
    return result
  }catch{return}
}
async function run(mode,automatic=false){
  if(busy)return notice('正在同步')
  if(!connection)return notice('请先在「基础」连接 WebDAV')
  const c=connection,token=auth,raw=JSON.stringify(state)
  const baseKey=storage+':base:'+c.url+':'+c.user
  const call=(file,method='GET',body,headers={})=>fetch(c.url+'shixu_'+file+'.json',{method,body,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000),headers:{Authorization:token,...headers}})
  const check=()=>{if(connection!==c||localStorage.getItem(storage)!==raw||JSON.stringify(state)!==raw)throw Error('数据已变化，请重新同步')}
  const put=async(file,data,old)=>{
    const tag=old?.headers.get('etag')
    if(old?.ok&&!tag)throw Error('服务器未开放 ETag，已停止覆盖')
    check()
    const r=await call(file,'PUT',packRecords(data),old?(old.ok?{'If-Match':tag}:{'If-None-Match':'*'}):{})
    if(!r.ok)throw Error('写入失败或远端已变化，请重试')
  }
  busy=true
  try{
    const file=mode==='run'?'sync':mode==='previous'?'backup.prev':'backup'
    const r=await call(file)
    if(!r.ok&&r.status!==404)throw Error('读取失败，请检查权限')
    const remote=r.ok?unpackRecords(await r.text()):null
    if(r.ok&&!remote)throw Error('远端文件无效，未覆盖')
    check()
    if(mode==='latest'||mode==='previous'){
      if(!remote)throw Error('未找到备份')
      return confirmRecords(JSON.stringify(remote),false,true)
    }
    if(mode==='upload'){
      if(remote)await put('backup.prev',remote)
      await put(file,state,r)
      c.backupAt=Date.now();persist();return notice('备份完成')
    }
    let data=state
    if(remote&&JSON.stringify(remote)!==raw){
      const base=read(baseKey,null)
      if(JSON.stringify(base)===raw)data=remote
      else if(JSON.stringify(base)!==JSON.stringify(remote)){
        data=options.merge&&combine(base,state,remote)
        if(!data){
          if(automatic)throw Error('两端记录不同，请手动同步')
          modal('选择保留的版本','<p>本机 '+state.tasks.length+' 条待办，远端 '+remote.tasks.length+' 条。建议先导出备份。</p>'+button('exportRecords','导出本机备份','secondary')+'<button type="button" id="chooseRemote" class="secondary">查看并恢复远端记录</button><button type="button" id="chooseLocal" class="primary">用本机替换远端</button>')
          $('#chooseRemote').onclick=()=>{check();localStorage.setItem(baseKey,JSON.stringify(remote));confirmRecords(JSON.stringify(remote),false,true)}
          $('#chooseLocal').onclick=async()=>{
            if(!confirm('将先备份远端记录，再用本机内容替换，继续吗？'))return
            try{await put('sync.prev',remote);await put(file,state,r);localStorage.setItem(baseKey,raw);dialog.close();notice('同步完成')}
            catch{notice('未能完成同步，请重试')}
          }
          return
        }
      }
    }
    if(JSON.stringify(data)!==JSON.stringify(remote))await put(file,data,r)
    check()
    c.last=Date.now();persist()
    if(JSON.stringify(data)!==raw){
      if(dialog.open)throw Error('请完成编辑后重新同步')
      localStorage.setItem(backupKey,raw)
      localStorage.setItem(storage,JSON.stringify(data))
      localStorage.setItem(baseKey,JSON.stringify(data))
      return location.reload()
    }
    localStorage.setItem(baseKey,raw)
    if(!automatic)notice('同步完成')
  }catch(err){notice(err instanceof TypeError?'连接失败，请检查网络及跨域许可':err.message)}
  finally{busy=false;if(page===4&&!dialog.open)render()}
}
function switchTo(id){
  sessionStorage.setItem(root+':active',id||'')
  sessionStorage.setItem(root+':settings','1')
  location.reload()
}
function act(action,id){
  const i=Number(id),a=accounts[i-1]
  switch(action){
    case 'open':return accountDialog()
    case 'edit':return editProfile()
    case 'panel':dialog.close();settingsDetail='sync';tab=0;break
    case 'tab':tab=i;window.scrollTo(0,0);break
    case 'switch':return switchTo(a?.id)
    case 'add':return modal('添加本机账号','<label>名称或邮箱<input name="user" required maxlength="64"></label><small>新账号从空记录开始。此名称只用于区分设备上的资料。</small>',f=>{
      const name=f.user.trim()
      if(!name||accounts.some(v=>v.name===name))return '请填写未使用的名称'
      const id=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
      accounts.push({name,id})
      localStorage.setItem(root+':accounts',JSON.stringify(accounts))
      switchTo(id)
    },'添加')
    case 'remove':
      if(!a||!confirm('从列表移除该账号？可通过本机账号列表恢复。'))return
      a.hidden=true;localStorage.setItem(root+':accounts',JSON.stringify(accounts));return accountDialog()
    case 'unhide':accounts.forEach(v=>delete v.hidden);localStorage.setItem(root+':accounts',JSON.stringify(accounts));return accountDialog()
    case 'dav':return dav(i)
    case 'forget':
      if(!confirm('移除本机连接配置？网盘文件将保留。'))return
      if(connection===options.channels[i]){connection=null;auth=''}
      options.channels.splice(i,1);dialog.close();break
    case 'merge':case 'pull':case 'auto':options[action]=!options[action];break
    case 'interval':return modal('固定间隔同步','<label>间隔<select name="minutes">'+[0,5,15,30,60].map(n=>'<option value="'+n+'" '+(n===options.minutes?'selected':'')+'>'+(n?n+' 分钟':'关闭')+'</option>').join('')+'</select></label>',f=>{options.minutes=+f.minutes;persist()})
    case 'schedule':return modal('自动备份','<label>频率<select name="backup">'+Object.entries({off:'关闭',hourly:'每小时',daily:'每天'}).map(([v,t])=>'<option value="'+v+'" '+(v===options.backup?'selected':'')+'>'+t+'</option>').join('')+'</select></label><label>每日备份时间<input type="time" required name="time" value="'+esc(options.time)+'"></label>',f=>{Object.assign(options,f);persist()})
    default:return run(action)
  }
  persist();render()
}
setInterval(()=>{
  if(!connection||busy||document.hidden||dialog.open)return
  const due=new Date(),[h,m]=options.time.split(':')
  due.setHours(+h,+m,0,0)
  if(due>Date.now())due.setDate(due.getDate()-1)
  if(options.backup!=='off'&&(connection.backupAt||0)<(options.backup==='daily'?due:Date.now()-3600000))run('upload',true)
  else if(options.minutes&&Date.now()-(connection.last||0)>=options.minutes*60000)run('run',true)
},60000)
document.addEventListener('visibilitychange',()=>{if(connection&&options.pull&&!document.hidden&&!dialog.open)run('run',true)})
window.localAccounts={key:storage,card:accountCard,panel,act,page:sessionStorage.getItem(root+':settings')?4:undefined}
sessionStorage.removeItem(root+':settings')
})()
