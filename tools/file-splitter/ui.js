const $=id=>document.getElementById(id)
const result=$('result'), actions=$('actions'), picker=$('picker'), drop=$('drop'), bar=document.querySelector('progress')
let joining=false, files=[], busy=false, urls=[]
function clear(){
  urls.forEach(url=>URL.revokeObjectURL(url))
  urls=[]
  result.textContent=''
  actions.replaceChildren()
}
function mode(join){
  joining=picker.multiple=join
  files=[]
  clear()
  $('settings').hidden=join
  $('split').setAttribute('aria-pressed',!join)
  $('join').setAttribute('aria-pressed',join)
  $('hint').textContent=join?'拖入全部分片，或点击多选':'拖入一个文件，或点击选择'
  $('note').textContent=join?'直接选择本工具的 ZIP，无需解压':'支持任意格式 · 保留原文件'
}
function download(file,name){
  const link=document.createElement('a')
  link.download=name
  link.textContent='下载 '+name
  link.href=URL.createObjectURL(file)
  urls.push(link.href)
  link.onclick=()=>link.className='done'
  actions.append(link)
  link.click()
}
async function run(fn){
  if(busy)return
  busy=true
  const controls=document.querySelectorAll('main button,main input')
  controls.forEach(el=>el.disabled=true)
  try{await fn()}catch(e){result.textContent=e.name==='AbortError'?'已取消保存':e.message}
  finally{busy=false;bar.hidden=true;controls.forEach(el=>el.disabled=false)}
}
function button(title,fn){
  const b=document.createElement('button')
  b.textContent=title
  b.onclick=()=>run(fn)
  actions.append(b,' ')
}
async function processAll(count,fn){
  bar.max=count
  bar.value=0
  bar.hidden=false
  for(let i=0;i<count;i++){
    result.textContent='正在处理 '+(i+1)+' / '+count
    await fn(i)
    bar.value=i+1
  }
}
async function write(handle,fn){
  const stream=await handle.createWritable()
  try{await fn(stream);await stream.close()}
  catch(e){await stream.abort().catch(()=>{});throw e}
}
function prepare(list){
  return run(async()=>{
    clear()
    files=Array.from(list)
    if(!files.length)return
    if(!joining){
      if(files.length!==1)throw Error('每次请选择一个原文件')
      const plan=Parts.plan(files[0],Number($('mb').value))
      result.textContent=files[0].name+' · '+files[0].size.toLocaleString()+' 字节 · 共 '+plan.count+' 片'
      if(self===top && window.showDirectoryPicker)button('保存到文件夹',async()=>{
        const dir=await showDirectoryPicker({mode:'readwrite'})
        await processAll(plan.count,async i=>{
          const part=await plan.part(i)
          const handle=await dir.getFileHandle(part.name,{create:true})
          await write(handle,s=>s.write(part))
        })
        result.textContent='已保存全部 '+plan.count+' 片'
      })
      let next=0
      button('逐片下载',async()=>{
        if(next===plan.count)return
        const part=await plan.part(next)
        download(part,part.name)
        result.textContent='已发起 '+(++next)+' / '+plan.count+' 个下载，可点击下方链接重试'
      })
    }else{
      const set=await Parts.inspect(files)
      result.textContent=set.name+' · '+set.count+' 片齐全 · '+set.size.toLocaleString()+' 字节'
      if(self===top && window.showSaveFilePicker)button('校验并另存为',async()=>{
        const handle=await showSaveFilePicker({suggestedName:set.name})
        await write(handle,s=>processAll(set.count,async i=>s.write(await set.read(i))))
        result.textContent='全部校验通过，已保存 '+set.name
      })
      button('校验并下载',async()=>{
        const bodies=[]
        await processAll(set.count,async i=>bodies.push(await set.read(i)))
        download(new Blob(bodies),set.name)
        result.textContent='全部校验通过，已发起下载'
      })
    }
    remind()
  })
}
let prompted=false, pending=false
function remind(){
  if (prompted) return
  if ($('support').hidden) { pending=true; return }
  prompted=true
  $('tip').showModal()
}
$('support').onclick=()=>{
  prompted=true
  $('tip').showModal()
}
$('code').onload=()=>{
  const img=$('code')
  img.parentElement.classList.toggle('wechat',img.naturalWidth===1449 && img.naturalHeight===1715)
  if(typeof $('tip').showModal==='function'){
    $('support').hidden=false
    if (pending) remind()
  }
}
$('code').src='support.png'
$('split').onclick=()=>mode(false)
$('join').onclick=()=>mode(true)
drop.onclick=()=>picker.click()
picker.onchange=()=>{prepare(picker.files);picker.value=''}
$('mb').onchange=()=>prepare(files)
window.ondragover=e=>e.preventDefault()
window.ondrop=e=>e.preventDefault()
drop.ondragover=()=>drop.classList.add('over')
drop.ondragleave=()=>drop.classList.remove('over')
drop.ondrop=e=>{drop.ondragleave();prepare(e.dataTransfer.files)}
