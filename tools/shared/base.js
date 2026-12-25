const $ = id => document.getElementById(id)
const statusText = text => $('status').textContent = text
function action(id, fn) {
  $(id).onclick = async () => {
    $('status').parentElement.inert=true
    statusText('')
    try {
      await fn()
      if (id!=='clear' && id!=='save' && $('out')?.value!=='') remind()
    }
    catch(err) { statusText('处理失败 · '+(err.message || String(err))) }
    finally { $('status').parentElement.inert=false }
  }
}
function save(blob,name) {
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
if ($('copy')) $('copy').onclick=async()=>{
  const out=$('out')
  if (!out.value) return statusText('请先生成结果')
  try { await navigator.clipboard.writeText(out.value); statusText('已复制') }
  catch { out.select(); statusText('请手动复制选中的结果') }
}
function selected() {
  const file=$('file').files[0]
  if (!file) throw Error('请先选择文件')
  return file
}

let prompted=false, pending=false
function remind(){
  if (prompted || !$('support')) return
  if ($('support').hidden) { pending=true; return }
  prompted=true
  $('tip').showModal()
}
if ($('support')) {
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
  $('code').src='../file-splitter/support.png'
}
