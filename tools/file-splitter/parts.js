const Parts = (() => {
  const HEADER = 4096
  const encoder = new TextEncoder()
  const magic = 'LocalParts/1'
  async function hash(blob) {
    if (!globalThis.crypto?.subtle) throw Error('校验需要 HTTPS、localhost 或本地文件环境')
    const bytes = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())
    return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('')
  }
  // Single stored entry, no extra fields, descriptors or archive comment.
  const member = encoder.encode('data.part')
  const prefix = 30 + member.length
  const suffix = 46 + member.length + 22
  const overhead = prefix + suffix
  const table = Uint32Array.from({length:256}, (_, c) => {
    for(let j=0;j<8;j++) c=(c>>>1)^((c&1)?0xedb88320:0)
    return c
  })
  async function archive(payload,name) {
    let crc = -1
    for(let offset=0;offset<payload.size;offset+=4194304){
      const chunk=new Uint8Array(await payload.slice(offset,offset+4194304).arrayBuffer())
      for(let i=0;i<chunk.length;i++) crc=table[(crc^chunk[i])&255]^(crc>>>8)
    }
    const local = new Uint8Array(prefix)
    const tail = new Uint8Array(suffix)
    const l = new DataView(local.buffer), t = new DataView(tail.buffer)
    l.setUint32(0,0x04034b50,true)
    l.setUint16(4,20,true)
    l.setUint16(12,33,true) // 1980-01-01
    l.setUint32(14,~crc,true)
    l.setUint32(18,payload.size,true)
    l.setUint32(22,payload.size,true)
    l.setUint16(26,member.length,true)
    local.set(member,30)
    t.setUint32(0,0x02014b50,true)
    t.setUint16(4,20,true)
    tail.set(local.subarray(4,30),6)
    tail.set(member,46)
    const end=suffix-22
    t.setUint32(end,0x06054b50,true)
    t.setUint16(end+8,1,true)
    t.setUint16(end+10,1,true)
    t.setUint32(end+12,end,true)
    t.setUint32(end+16,prefix+payload.size,true)
    return new File([local,payload,tail],name+'.zip',{type:'application/zip'})
  }
  async function unwrap(file) {
    const head=new Uint8Array(await file.slice(0,prefix).arrayBuffer())
    if(head[0]!==80) return file
    const l=new DataView(head.buffer)
    const tail=new DataView(await file.slice(-suffix).arrayBuffer())
    if(head.length!==prefix || tail.byteLength!==suffix ||
       l.getUint32(0,true)!==0x04034b50 || l.getUint32(6,true)!==0 ||
       l.getUint32(18,true)!==file.size-overhead || l.getUint32(22,true)!==file.size-overhead ||
       l.getUint32(26,true)!==member.length || !member.every((v,i)=>head[30+i]===v) ||
       tail.getUint32(0,true)!==0x02014b50 || tail.getUint32(suffix-22,true)!==0x06054b50)
      throw Error(file.name+' 不是完整的本工具 ZIP 分片')
    return file.slice(prefix,-suffix)
  }
  function plan(file, mb) {
    if (!Number.isInteger(mb) || mb < 1 || mb > 100) throw Error('请输入 1 到 100 的整数')
    const step = mb * 1000000 - HEADER - overhead
    const count = Math.max(1, Math.ceil(file.size / step))
    const meta = {magic,id:crypto.randomUUID(),name:file.name,size:file.size,step,count}
    return {count, async part(i) {
      const body = file.slice(i*step,(i+1)*step)
      const json = encoder.encode(JSON.stringify({...meta,i,sha:await hash(body)}))
      if (json.length > HEADER) throw Error('文件名过长，请先缩短')
      const head = new Uint8Array(HEADER)
      head.set(json)
      return archive(new Blob([head,body]), file.name.slice(0,40)+'.'+meta.id.slice(0,8)+'.'+String(i+1).padStart(5,'0'))
    }}
  }
  async function inspect(files) {
    const entries = new Map()
    let first
    for (const file of files) {
      const payload=await unwrap(file)
      let m
      try { m = JSON.parse((await payload.slice(0,HEADER).text()).replace(/\0+$/,'')) }
      catch { throw Error(file.name+' 无法识别，请选择本工具生成的分片') }
      if (m?.magic !== magic || typeof m.name !== 'string' || !m.name || /[\\/\x00-\x1f]/.test(m.name)
        || typeof m.id !== 'string' || !Number.isSafeInteger(m.size) || m.size<0
        || !Number.isInteger(m.step) || m.step<1000000-HEADER-overhead || m.step>100000000-HEADER
        || m.count!==Math.max(1,Math.ceil(m.size/m.step)) || !Number.isInteger(m.i) || m.i<0 || m.i>=m.count)
        throw Error(file.name+' 分片信息无效')
      first ??= m
      if (['id','name','size','step'].some(k=>m[k]!==first[k])) throw Error('混入了其他批次的分片')
      if (entries.has(m.i)) throw Error('重复分片 #'+(m.i+1))
      const body = payload.slice(HEADER)
      if (body.size !== Math.min(m.step,m.size-m.i*m.step)) throw Error('分片长度异常 #'+(m.i+1))
      entries.set(m.i,{body,sha:m.sha})
    }
    if (!first) throw Error('请选择分片')
    if (entries.size !== first.count) {
      const missing=[]
      for(let i=0;i<first.count && missing.length<10;i++) if(!entries.has(i)) missing.push(i+1)
      throw Error('缺少 '+(first.count-entries.size)+' 片，缺失编号（最多显示 10 个） '+missing.join('、'))
    }
    return {...first, async read(i) {
      const {body,sha}=entries.get(i)
      if(await hash(body)!==sha) throw Error('校验失败，请重新下载分片 #'+(i+1))
      return body
    }}
  }
  return {plan,inspect}
})()
if(typeof module!=='undefined') module.exports=Parts
