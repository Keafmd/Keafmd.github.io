function render(indent) {
  $('out').value=''
  const src=$('text').value
  JSON.parse(src)
  // Use the original tokens so numbers, escaped strings and duplicate keys survive.
  const tokens=src.match(/"(?:\\.|[^"\\])*"|[{}\[\],:]|[^\s{}\[\],:"]+/g)
  if (!indent) return tokens.join('')
  let depth=0
  const line=()=>'\n'+indent.repeat(depth)
  const parts=[]
  let size=0
  for (let i=0;i<tokens.length;i++){
    const t=tokens[i]
    let chunk=t
    if (t==='{' || t==='[') {
      depth++
      if (!['}',']'].includes(tokens[i+1])) chunk+=line()
    } else if (t==='}' || t===']') {
      depth--
      if (!['{','['].includes(tokens[i-1])) chunk=line()+t
    } else if (t===',') chunk+=line()
    else if (t===':') chunk+=' '
    size+=chunk.length
    if (size>30000000) throw Error('展开内容过大，请减少缩进或拆分数据')
    parts.push(chunk)
  }
  return parts.join('')
}
action('format',()=>$('out').value=render($('indent').value==='tab'?'\t':' '.repeat(+$('indent').value)))
action('min',()=>$('out').value=render(''))
action('clear',()=>$('out').value=$('text').value='')
