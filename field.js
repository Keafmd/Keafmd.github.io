const dialog = document.querySelector('dialog')
const input = dialog.querySelector('input')
const results = dialog.querySelector('section')
let posts
document.querySelector('#mode').onclick = () => {
  const root = document.documentElement
  root.dataset.mode = root.dataset.mode === 'dark' ? 'light' : 'dark'
  localStorage.mode = root.dataset.mode
}
function search() {
  if (!posts) return
  const query = input.value.trim().toLowerCase()
  results.replaceChildren()
  for (const post of posts) {
    if (![post.title, post.tags, post.content].join(' ').toLowerCase().includes(query)) continue
    const link = document.createElement('a')
    link.className = 'row'
    link.textContent = post.title
    link.href = post.url
    if (link.origin === location.origin) results.append(link)
  }
  if (!results.childElementCount) results.textContent = '没有找到相关文章'
}
input.oninput = search
document.querySelector('#find').onclick = async () => {
  dialog.showModal()
  input.focus()
  results.textContent = '正在加载文章…'
  try {
    posts = posts || await (await fetch(dialog.dataset.url)).json()
    search()
  } catch { results.textContent = '搜索索引加载失败，请稍后重试。' }
}
const first = document.querySelector('.prose > h1:first-child')
if (first && first.textContent.trim() === document.querySelector('article h1').textContent.trim()) first.hidden = true
