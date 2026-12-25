function encode(bytes) {
  const chunks=[]
  for (let i=0;i<bytes.length;i+=24576) chunks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))))
  return chunks.join('')
}
function decode() {
  const src=$('text').value.trim().replace(/^data:[^,]*;base64,/i,'').replace(/\s/g,'').replace(/-/g,'+').replace(/_/g,'/')
  if (!src) throw Error('请输入 Base64')
  let str
  try { str=atob(src) } catch { throw Error('Base64 格式错误，请检查内容') }
  const bytes=new Uint8Array(str.length)
  for (let i=0;i<str.length;i++) bytes[i]=str.charCodeAt(i)
  return bytes
}
action('encode',()=>$('out').value=encode(new TextEncoder().encode($('text').value)))
action('decode',()=>{
  const bytes=decode()
  try { $('out').value=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes) }
  catch { throw Error('内容不是有效的 UTF-8 文本，请选择解码为文件') }
})
action('binary',async()=>{
  const file=selected()
  if (file.size>20000000) throw Error('文件超过 20 MB')
  $('out').value=encode(new Uint8Array(await file.arrayBuffer()))
})
action('download',()=>save(new Blob([decode()]),'decoded.bin'))
for (const id of ['text','file']) $(id).oninput=()=>{ $('out').value=''; statusText('') }
