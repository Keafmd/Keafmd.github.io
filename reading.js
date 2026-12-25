(() => {
  const area = document.querySelector('.reading .prose')
  const meter = document.querySelector('.read-meter')
  const links = [...document.querySelectorAll('.reading aside .toc a')]
  const headings = links.map(a => {
    const id = a.hash.slice(1)
    try { return document.getElementById(decodeURIComponent(id)) }
    catch { return document.getElementById(id) }
  })
  let current = -1
  function update() {
    const end = area.getBoundingClientRect().bottom + scrollY - innerHeight
    meter.style.transform = 'scaleX(' + (end <= 0 ? 1 : Math.min(1,Math.max(0,scrollY/end))) + ')'
    const index = headings.findLastIndex(h => h && h.getBoundingClientRect().top <= 95)
    if (current === index) return
    links[current]?.removeAttribute('aria-current')
    current = index
    const active = links[current]
    if (!active) return
    active.setAttribute('aria-current','location')
    const side = active.closest('aside')
    const offset = active.getBoundingClientRect().top - side.getBoundingClientRect().top
    if (offset < 0 || offset > side.clientHeight-32) side.scrollTop += offset-side.clientHeight/2
  }
  addEventListener('scroll',update,{passive:true})
  addEventListener('resize',update)
  new ResizeObserver(update).observe(area)
  update()

  function copy(button, value, target) {
    const original = button.textContent
    let timer
    button.setAttribute('aria-live','polite')
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(value())
        button.textContent = '已复制 ✓'
      } catch {
        const range = document.createRange()
        range.selectNodeContents(target)
        getSelection().removeAllRanges()
        getSelection().addRange(range)
        button.textContent = '请手动复制'
      }
      clearTimeout(timer)
      timer = setTimeout(()=>button.textContent=original,2000)
    }
  }
  area.querySelectorAll('pre').forEach(pre=>{
    if (pre.closest('.gutter')) return
    const item = pre.closest('.highlight') || pre
    const bar = document.createElement('div')
    bar.className = 'code-bar'
    const lang = [...item.classList].find(c=>c!=='highlight') || 'plain'
    bar.textContent = lang==='plain' ? '代码' : lang.toUpperCase()
    const button = document.createElement('button')
    button.textContent = '复制代码'
    bar.append(button)
    item.before(bar)
    copy(button,()=>{
      const clone = pre.cloneNode(true)
      clone.querySelectorAll('br').forEach(br=>br.replaceWith('\n'))
      return clone.textContent.replace(/\n$/,'')
    },pre)
  })
  const credit = document.querySelector('.credit')
  copy(credit.querySelector('button'),()=>credit.querySelector('.writer').textContent+'《'+
    document.querySelector('.reading h1').textContent+'》 '+credit.querySelector('a').href,credit)

  const viewer = document.querySelector('.zoom')
  const large = viewer.querySelector('img')
  viewer.onclick = () => viewer.close()
  viewer.onclose = () => large.removeAttribute('src')
  area.querySelectorAll('img').forEach(img=>{
    const link = img.closest('a')
    if (link && link.href !== img.src) return
    if (!link) {
      img.tabIndex = 0
      img.setAttribute('role','button')
      img.setAttribute('aria-label','放大图片 '+img.alt)
    }
    img.classList.add('zoomable')
    const open = event=>{
      event.preventDefault()
      large.src = img.currentSrc || img.src
      large.alt = img.alt
      viewer.showModal()
    }
    ;(link||img).onclick = open
    if (!link) img.onkeydown = e=>{ if (e.key==='Enter'||e.key===' ') open(e) }
  })
})()
