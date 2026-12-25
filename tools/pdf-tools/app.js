const docs=[]
function draw() {
  $('files').replaceChildren()
  docs.forEach((file,i)=>{
    const row=document.createElement('div'), label=document.createElement('span')
    row.className='row'
    label.textContent=(i+1)+'. '+file.name
    row.append(label)
    for(const [text,delta] of [['上移',-1],['下移',1],['移除',0]]){
      const j=i+delta
      if(j<0 || j>=docs.length) continue
      const button=document.createElement('button')
      button.textContent=text
      button.onclick=()=>{
        if(delta) [docs[i],docs[j]]=[docs[j],docs[i]]
        else docs.splice(i,1)
        draw()
      }
      row.append(button)
    }
    $('files').append(row)
  })
  statusText('')
}
$('file').onchange=()=>{
  docs.push(...$('file').files)
  $('file').value=''
  draw()
}
$('clear').onclick=()=>{ docs.length=0; draw() }
function indices(s,n){
  const pages=new Set()
  for(const item of s.replace(/，/g,',').split(',')){
    const match=item.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/)
    if(!match) throw Error('请按 1,3-5 的格式输入页码')
    const a=+match[1],b=+(match[2]||a)
    if(a<1 || b<a || b>n) throw Error('页码范围应在 1 到 '+n+' 之间')
    for(let i=a;i<=b;i++) pages.add(i-1)
  }
  return [...pages]
}
const PDF=PDFLib.PDFDocument
async function loadDoc(file) {
  try { return await PDF.load(new Uint8Array(await file.arrayBuffer())) }
  catch { throw Error(file.name+' 无法读取，请检查文件是否损坏或加密') }
}
async function append(out,doc,pages){
  for(const page of await out.copyPages(doc,pages)) out.addPage(page)
}
action('merge',async()=>{
  if(docs.length<2) throw Error('请至少添加两份 PDF')
  const out=await PDF.create()
  for(const file of docs){
    statusText('正在合并 '+file.name)
    const doc=await loadDoc(file)
    await append(out,doc,doc.getPageIndices())
  }
  save(new Blob([await out.save()],{type:'application/pdf'}),'merged.pdf')
  statusText('已合并 '+out.getPageCount()+' 页')
})
for(const mode of ['extract','split']) action(mode,async()=>{
  if(docs.length!==1) throw Error('请只保留一份 PDF 再拆分')
  const doc=await loadDoc(docs[0]), n=doc.getPageCount()
  if(mode==='extract'){
    const out=await PDF.create()
    await append(out,doc,indices($('range').value,n))
    save(new Blob([await out.save()],{type:'application/pdf'}),'extracted.pdf')
    statusText('已提取 '+out.getPageCount()+' 页')
  }else{
    const files={}
    for(let i=0;i<n;i++){
      statusText('正在拆分 '+(i+1)+' / '+n)
      const out=await PDF.create()
      await append(out,doc,[i])
      files['page-'+String(i+1).padStart(String(n).length,'0')+'.pdf']=await out.save()
      if(i%5===0) await new Promise(resolve=>setTimeout(resolve,0))
    }
    save(new Blob([fflate.zipSync(files,{level:0})],{type:'application/zip'}),'pages.zip')
    statusText('已打包 '+n+' 页')
  }
})
