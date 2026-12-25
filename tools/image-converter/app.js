let result
function reset(){
  URL.revokeObjectURL($('preview').src)
  $('preview').hidden=$('save').hidden=true
  result=null
  $('quality').disabled=$('format').value==='PNG'
  $('level').textContent=$('quality').disabled?'无损':$('quality').value+'%'
  statusText('')
}
for(const id of ['file','format','size','quality']) $(id).oninput=reset
action('convert',async()=>{
  reset()
  const file=selected(), format=$('format').value.toLowerCase()
  if (!$('size').validity.valid) throw Error('最长边应为 1 到 16384 之间的整数')
  const image=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  const ratio=Math.min(1,(Number($('size').value)||Infinity)/Math.max(image.width,image.height))
  canvas.width=Math.max(1,Math.round(image.width*ratio))
  canvas.height=Math.max(1,Math.round(image.height*ratio))
  try {
    const ctx=canvas.getContext('2d')
    if (format==='jpeg') { ctx.fillStyle='white'; ctx.fillRect(0,0,canvas.width,canvas.height) }
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
  } finally { image.close() }
  const mime='image/'+format
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,+$('quality').value/100))
  if (!blob || blob.type!==mime) throw Error('浏览器无法导出该格式或尺寸，请更换格式或缩小尺寸')
  result=blob
  $('preview').src=URL.createObjectURL(blob)
  $('preview').hidden=$('save').hidden=false
  statusText(canvas.width+' × '+canvas.height+' 像素 · '+file.size.toLocaleString()+' → '+blob.size.toLocaleString()+' 字节')
})
action('save',()=>save(result,selected().name.replace(/\.[^.]+$/,'')+'-converted.'+result.type.split('/')[1]))
