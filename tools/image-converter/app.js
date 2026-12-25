let result
function reset(){
  URL.revokeObjectURL($('preview').src)
  $('preview').hidden=$('save').hidden=true
  result=null
  $('quality').disabled=$('format').value==='PNG'
  $('level').textContent=$('quality').disabled?'无损':$('quality').value+'%'
  statusText('')
}
function settings(){
  reset()
  const mode=$('preset').value
  $('limit').hidden=mode!=='limit'
  $('dimensions').hidden=['limit','original'].includes(mode)
  const single=!$('width').value || !$('height').value
  $('fit').disabled=single
  $('hint').textContent=mode==='original'?'保持原图宽高，只调整格式和质量。':
    mode==='limit'?'等比缩小，原图较小时不放大。':
    single?'只填宽或高时，另一边按原图比例计算。':
    {cover:'保持比例，居中裁掉超出部分。',contain:'保留完整画面，空白区域填充白色。',stretch:'强制匹配宽高，画面可能变形。'}[$('fit').value]
}
$('preset').onchange=()=>{
  const mode=$('preset').value
  if (mode.includes('x')) {
    const [w,h]=mode.split('x')
    $('width').value=w
    $('height').value=h
  }
  settings()
}
$('width').oninput=$('height').oninput=()=>{
  $('preset').value='custom'
  settings()
}
$('swap').onclick=()=>{
  const w=$('width').value
  $('width').value=$('height').value
  $('height').value=w
  $('width').oninput()
}
for(const id of ['format','size','quality','fit']) $(id).oninput=settings
$('file').onchange=async()=>{
  reset()
  $('original').hidden=true
  const file=$('file').files[0]
  if (!file) return
  try {
    const img=await createImageBitmap(file)
    if ($('file').files[0]===file) {
      $('original').textContent='原图 '+img.width+' × '+img.height+' px'
      $('original').hidden=false
    }
    img.close()
  } catch { statusText('无法读取图片，请检查文件格式') }
}
settings()

function dimensions(w,h){
  const mode=$('preset').value
  if (mode==='original') return [w,h]
  const round=x=>Math.max(1,Math.round(x))
  if (mode==='limit') {
    if (!$('size').validity.valid) throw Error('请输入 1 到 16384 的整数')
    const ratio=Math.min(1,Number($('size').value)/Math.max(w,h))
    return [round(w*ratio),round(h*ratio)]
  }
  const a=Number($('width').value), b=Number($('height').value)
  if ((!a && !b) || !$('width').validity.valid || !$('height').validity.valid)
    throw Error('请至少填写一边，尺寸为 1 到 16384 的整数')
  return [a||round(b*w/h),b||round(a*h/w)]
}
action('convert',async()=>{
  reset()
  const file=selected(), format=$('format').value.toLowerCase()
  const image=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  try {
    const [w,h]=dimensions(image.width,image.height)
    if (Math.max(w,h)>16384 || w*h>64000000) throw Error('输出尺寸过大，请缩小到 6400 万像素以内，单边不超过 16384 px')
    canvas.width=w
    canvas.height=h
    const ctx=canvas.getContext('2d')
    const fit=$('dimensions').hidden || $('fit').disabled ? 'stretch' : $('fit').value
    if (format==='jpeg' || fit==='contain') { ctx.fillStyle='white'; ctx.fillRect(0,0,canvas.width,canvas.height) }
    ctx.imageSmoothingQuality='high'
    if (fit==='stretch') ctx.drawImage(image,0,0,w,h)
    else {
      const scale=(fit==='cover'?Math.max:Math.min)(w/image.width,h/image.height)
      const dw=image.width*scale, dh=image.height*scale
      ctx.drawImage(image,(w-dw)/2,(h-dh)/2,dw,dh)
    }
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
