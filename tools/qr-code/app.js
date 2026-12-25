qrcode.stringToBytes=s=>Array.from(new TextEncoder().encode(s))
const canvas=$('qr')
function reset(){ canvas.hidden=$('save').hidden=true }
$('text').oninput=$('ecc').onchange=reset
action('make',()=>{
  reset()
  const value=$('text').value
  if (!value.trim()) throw Error('请输入网址或文字')
  const code=qrcode(0,$('ecc').value)
  try {
    if (value.length>3000) throw Error()
    code.addData(value,'Byte')
    code.make()
  } catch { throw Error('内容过长，请缩短内容或降低容错等级') }
  const count=code.getModuleCount(), scale=Math.ceil(768/(count+8))
  canvas.width=canvas.height=(count+8)*scale
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.fillStyle='black'
  for(let r=0;r<count;r++) for(let c=0;c<count;c++)
    if(code.isDark(r,c)) ctx.fillRect((c+4)*scale,(r+4)*scale,scale,scale)
  canvas.hidden=$('save').hidden=false
})
action('save',()=>canvas.toBlob(b=>save(b,'qrcode.png')))
