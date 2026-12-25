function compare(){
  const hex=$('out').value, expected=$('expected').value.trim().toLowerCase()
  statusText(hex && expected ? (hex===expected?'校验值一致':'校验值不一致') : '')
}
$('expected').oninput=compare
$('file').onchange=$('algo').onchange=()=>{ $('out').value=''; compare() }
action('hash',async()=>{
  const file=selected(), bar=$('bar')
  const hash=await hashwasm['createSHA'+$('algo').value]()
  hash.init()
  bar.value=0
  bar.hidden=false
  try {
    const step=4*1024*1024
    for(let i=0;i<file.size;i+=step){
      hash.update(new Uint8Array(await file.slice(i,i+step).arrayBuffer()))
      bar.value=Math.min(1,(i+step)/file.size)
    }
    $('out').value=hash.digest()
    compare()
  } finally { bar.hidden=true }
})
