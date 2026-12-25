const $ = id => document.getElementById(id)
const statusText = text => $('status').textContent = text
function action(id, fn) {
  $(id).onclick = async () => {
    $('status').parentElement.inert=true
    statusText('')
    try { await fn() }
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
