function show(d) {
  $('out').value=''
  if (!Number.isFinite(d.getTime()) || d.getFullYear()<1 || d.getFullYear()>9999) throw Error('日期超出范围')
  const local=new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,-1)
  $('date').value=local
  $('stamp').value=+d/+$('unit').value
  $('out').value=['秒  '+(+d/1000),'毫秒  '+(+d),'本地  '+local.replace('T',' ')+'  '+Intl.DateTimeFormat().resolvedOptions().timeZone,'UTC  '+d.toISOString().replace('T',' ')].join('\n')
}
action('from',()=>{
  const s=$('stamp').value.trim()
  if (!(/^[-+]?\d+(\.\d{1,3})?$/.test(s)) || ($('unit').value==='1' && s.includes('.'))) throw Error('请输入有效时间戳，毫秒请用整数')
  show(new Date(Math.round(Number(s)*Number($('unit').value))))
})
action('now',()=>show(new Date()))
action('to',()=>show(new Date($('date').value)))
let unit=+$('unit').value
$('unit').onchange=()=>{
  if ($('stamp').value.trim()) $('stamp').value=Number($('stamp').value)*unit/+$('unit').value
  unit=+$('unit').value
}
show(new Date())
