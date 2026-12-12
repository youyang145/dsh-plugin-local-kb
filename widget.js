/**
 * 本地知识库挂件（宿主半端注入到 DSH Web 页面）。
 *
 * 行为：右下角一枚可拖动的小按钮；点开是一个小弹窗，里面加载 7788 面板。
 * 不抢焦点、不遮输入框；位置记在 localStorage；面板没启动时给提示。
 */
(function () {
  if (window.__dshKbWidgetLoaded) return
  window.__dshKbWidgetLoaded = true

  const BASE = 'http://127.0.0.1:7788'
  const POS_KEY = 'dsh-kb-widget-pos-v1'
  const SIZE = 44
  const raf = window.requestAnimationFrame
    ? window.requestAnimationFrame.bind(window)
    : (callback) => window.setTimeout(callback, 16)

  const style = document.createElement('style')
  style.textContent = `
    .dsh-kb-btn {
      position: fixed; z-index: 2147483000; width: ${SIZE}px; height: ${SIZE}px;
      border-radius: 50%; display: grid; place-items: center;
      background: linear-gradient(160deg, #2b3448, #171c28);
      border: 1px solid #3a4560; color: #cfe0ff;
      box-shadow: 0 8px 24px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.08);
      cursor: grab; user-select: none; font: 600 17px/1 system-ui, sans-serif;
      touch-action: none;
      transition: transform .12s, box-shadow .12s;
    }
    .dsh-kb-btn:focus-visible { outline: 2px solid #6ea8fe; outline-offset: 3px; }
    .dsh-kb-btn:hover { transform: translateY(-1px); box-shadow: 0 10px 28px rgba(0,0,0,.55), 0 0 0 3px rgba(110,168,254,.18); }
    .dsh-kb-btn.dragging { cursor: grabbing; transition: none; }
    .dsh-kb-btn .dot { position:absolute; right:5px; top:5px; width:7px; height:7px; border-radius:50%; background:#7ee0c2; box-shadow:0 0 8px rgba(126,224,194,.8); }
    .dsh-kb-panel {
      position: fixed; z-index: 2147483000; width: 920px; height: 620px;
      min-width: 320px; min-height: 220px;
      max-width: calc(100vw - 24px); max-height: calc(100vh - 24px);
      background: #0f1219; border: 1px solid #2a3145; border-radius: 14px;
      box-shadow: 0 24px 60px rgba(0,0,0,.6); overflow: hidden;
      display: none; flex-direction: column;
    }
    .dsh-kb-panel.open { display: flex; }
    .dsh-kb-panel.collapsed { height: 38px !important; width: 280px !important; min-height: 38px; }
    .dsh-kb-panel.collapsed .dsh-kb-body { display: none; }
    .dsh-kb-panel.collapsed .dsh-kb-resize { display: none; }
    .dsh-kb-panel.dragging { transition: none; }
    .dsh-kb-panel.dragging { will-change: left, top, width, height; }
    .dsh-kb-panel.dragging .dsh-kb-frame { pointer-events: none; }
    .dsh-kb-resize {
      position: absolute; right: 0; bottom: 0; width: 22px; height: 22px;
      cursor: nwse-resize; z-index: 5;
      touch-action: none;
      background: linear-gradient(135deg, transparent 48%, #3a4560 48%, #3a4560 56%, transparent 56%);
    }
    .dsh-kb-resize[data-dir="n"] {
      left: 0; right: 0; top: 0; bottom: auto; width: auto; height: 6px;
      cursor: ns-resize; background: transparent;
    }
    .dsh-kb-resize[data-dir="w"] {
      left: 0; right: auto; top: 0; bottom: 0; width: 6px; height: auto;
      cursor: ew-resize; background: transparent;
    }
    .dsh-kb-head {
      display: flex; align-items: center; gap: 8px; padding: 8px 10px;
      border-bottom: 1px solid #2a3145; color: #cfe0ff; font: 600 12px/1 system-ui, sans-serif;
      letter-spacing: .04em; background: #141822;
      cursor: grab; touch-action: none; user-select: none;
    }
    .dsh-kb-panel.dragging .dsh-kb-head { cursor: grabbing; }
    .dsh-kb-head .grow { flex: 1; }
    .dsh-kb-head button {
      background: none; border: 0; color: #8b93a7; cursor: pointer;
      font-size: 15px; line-height: 1; padding: 4px 6px; border-radius: 6px;
    }
    .dsh-kb-head button:hover { color: #e7eaf2; background: rgba(255,255,255,.06); }
    .dsh-kb-body { flex: 1; min-height: 0; display: flex; }
    .dsh-kb-frame { flex: 1; width: 100%; height: 100%; border: 0; background: #0b0d12; }
    .dsh-kb-empty { flex: 1; display: grid; place-items: center; color: #8b93a7; font: 12px/1.7 system-ui, sans-serif; text-align: center; padding: 20px; }
    .dsh-kb-empty code { color: #cfe0ff; background: #1a2030; padding: 2px 6px; border-radius: 5px; }
  `
  document.head.appendChild(style)

  const btn = document.createElement('div')
  btn.className = 'dsh-kb-btn'
  btn.title = '本地知识库'
  btn.innerHTML = 'K<span class="dot"></span>'
  document.body.appendChild(btn)

  const panel = document.createElement('div')
  panel.className = 'dsh-kb-panel'
  panel.innerHTML = `
    <div class="dsh-kb-head">
      <span>本地知识库</span><span class="grow"></span>
      <button data-act="collapse" title="收起/展开">—</button>
      <button data-act="close" title="收起">✕</button>
    </div>
    <div class="dsh-kb-body"></div>
    <div class="dsh-kb-resize" data-dir="se" title="拖动调整大小"></div>
    <div class="dsh-kb-resize" data-dir="n" title="拖动调整高度"></div>
    <div class="dsh-kb-resize" data-dir="w" title="拖动调整宽度"></div>`
  document.body.appendChild(panel)
  const body = panel.querySelector('.dsh-kb-body')

  function loadPos() {
    try {
      const saved = JSON.parse(localStorage.getItem(POS_KEY) || 'null')
      if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) return saved
    } catch { /* ignore */ }
    return { x: window.innerWidth - SIZE - 20, y: window.innerHeight - SIZE - 150 }
  }

  function clamp(x, y) {
    return {
      x: Math.max(8, Math.min(x, window.innerWidth - SIZE - 8)),
      y: Math.max(8, Math.min(y, window.innerHeight - SIZE - 8)),
    }
  }

  function place(pos) {
    btn.style.left = pos.x + 'px'
    btn.style.top = pos.y + 'px'
  }

  let pos = clamp(loadPos().x, loadPos().y)
  place(pos)

  const PANEL_POS_KEY = 'dsh-kb-panel-pos-v1'
  const PANEL_SIZE_KEY = 'dsh-kb-panel-size-v1'
  let panelPos = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PANEL_POS_KEY) || 'null')
      if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) return saved
    } catch { /* ignore */ }
    return null
  })()

  function savePos() {
    try { localStorage.setItem(POS_KEY, JSON.stringify(pos)) } catch { /* ignore */ }
  }

  function clampPanel(x, y) {
    const rect = panel.getBoundingClientRect()
    return {
      x: Math.max(8, Math.min(x, window.innerWidth - rect.width - 8)),
      y: Math.max(8, Math.min(y, window.innerHeight - rect.height - 8)),
    }
  }

  function savePanelPos() {
    if (!panelPos) return
    try { localStorage.setItem(PANEL_POS_KEY, JSON.stringify(panelPos)) } catch { /* ignore */ }
  }

  function loadPanelSize() {
    try {
      const saved = JSON.parse(localStorage.getItem(PANEL_SIZE_KEY) || 'null')
      if (saved && Number.isFinite(saved.w) && Number.isFinite(saved.h)) {
        return {
          w: Math.max(320, Math.min(saved.w, window.innerWidth - 16)),
          h: Math.max(220, Math.min(saved.h, window.innerHeight - 16)),
        }
      }
    } catch { /* ignore */ }
    return null
  }

  function applyPanelSize() {
    const size = loadPanelSize()
    if (!size) return
    panel.style.width = size.w + 'px'
    panel.style.height = size.h + 'px'
  }

  function placePanel(useSaved = true) {
    const rect = panel.getBoundingClientRect()
    let x
    let y
    if (useSaved && panelPos) {
      ;({ x, y } = clampPanel(panelPos.x, panelPos.y))
    } else {
      x = pos.x - rect.width + SIZE
      y = pos.y - rect.height - 10
      if (y < 8) y = pos.y + SIZE + 10
      x = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8))
      y = Math.max(8, Math.min(y, window.innerHeight - rect.height - 8))
    }
    panel.style.left = x + 'px'
    panel.style.top = y + 'px'
  }

  function errorHtml(error) {
    return `<div class="dsh-kb-empty">
      面板没启动。<br>在 PowerShell 里跑：<br>
      <code>npm run serve</code><br>
      或双击「启动面板.cmd」。<br>
      <span style="opacity:.6">（${String(error && error.message || error)}）</span>
    </div>`
  }

  async function ensurePanel() {
    try {
      const res = await fetch('/dsh-kb/start', { cache: 'no-store' })
      const data = await res.json()
      if (data?.url) return String(data.url).replace(/\/+$/, '')
    } catch { /* 独立页面测试时没有这条路由，回退到固定地址 */ }
    return BASE
  }

  async function open(blockId) {
    panel.classList.remove('collapsed', 'expanded')
    panel.classList.add('open')
    applyPanelSize()
    placePanel()
    const base = await ensurePanel()
    const target = base + '/?embed=1' + (blockId ? '&block=' + encodeURIComponent(blockId) : '')
    const frame = body.querySelector('iframe')
    if (frame) {
      frame.src = target
    } else {
      // 先把 iframe 放进去，别等健康检查——否则服务慢时会一直卡在“连接中”
      body.innerHTML = `<iframe class="dsh-kb-frame" src="${target}" title="本地知识库面板"></iframe>`
    }
  }

  function close() { panel.classList.remove('open', 'expanded') }

  // 引用链接：拦截新标签行为，直接在当前页的小弹窗里定位到对应块。
  document.addEventListener('click', (event) => {
    const link = event.target?.closest?.('a[href]')
    if (!link) return
    let url
    try { url = new URL(link.getAttribute('href'), location.href) } catch { return }
    const isBlockRoute = url.pathname === '/dsh-kb/block'
    const isPanelLink = url.port === '7788' && url.pathname === '/'
    if (!isBlockRoute && !isPanelLink) return
    const id = url.searchParams.get('id') || url.searchParams.get('block')
    if (!id) return
    event.preventDefault()
    event.stopPropagation()
    open(id)
  }, true)

  window.__dshKbOpenBlock = open

  panel.querySelector('[data-act="close"]').onclick = close
  panel.querySelector('[data-act="collapse"]').onclick = () => {
    panel.classList.toggle('collapsed')
    placePanel()
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close() })

  // 所有拖动共享一个 rAF 调度：pointermove 只记目标值，样式最多每帧写一次。
  let frame = 0
  const schedule = (fn) => {
    if (frame) return
    frame = raf(() => { frame = 0; fn() })
  }

  // 标题栏拖动：按住标题空白处移动，按钮不触发。
  const head = panel.querySelector('.dsh-kb-head')
  let panelDrag = null
  head.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.target.closest('button')) return
    const rect = panel.getBoundingClientRect()
    panelDrag = { x0: event.clientX, y0: event.clientY, left: rect.left, top: rect.top, w: rect.width, h: rect.height }
    try { head.setPointerCapture(event.pointerId) } catch { /* 老浏览器没有 capture */ }
    panel.classList.add('dragging')
    event.preventDefault()
  })

  // 显式缩放手柄：iframe 会挡住原生 resize 角，所以用覆盖层。
  const resizeHandles = panel.querySelectorAll('.dsh-kb-resize[data-dir]')
  let panelResize = null
  resizeHandles.forEach((handle) => {
    handle.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return
      const rect = panel.getBoundingClientRect()
      panelResize = {
        dir: handle.dataset.dir || 'se',
        x0: event.clientX,
        y0: event.clientY,
        w0: rect.width,
        h0: rect.height,
        w: rect.width,
        h: rect.height,
        left0: rect.left,
        top0: rect.top,
        left: rect.left,
        top: rect.top,
      }
      try { handle.setPointerCapture(event.pointerId) } catch { /* 老浏览器没有 capture */ }
      panel.classList.add('dragging')
      event.preventDefault()
      event.stopPropagation()
    })
  })

  let drag = null
  let suppressClick = false
  btn.tabIndex = 0
  btn.setAttribute('role', 'button')
  btn.setAttribute('aria-label', '打开本地知识库')
  btn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    drag = { x0: e.clientX, y0: e.clientY, left: pos.x, top: pos.y, moved: false }
    try { btn.setPointerCapture(e.pointerId) } catch { /* 老浏览器没有 capture */ }
    suppressClick = false
    btn.classList.add('dragging')
  })

  window.addEventListener('pointermove', (event) => {
    if (panelDrag) {
      const x = Math.max(8, Math.min(panelDrag.left + event.clientX - panelDrag.x0, window.innerWidth - panelDrag.w - 8))
      const y = Math.max(8, Math.min(panelDrag.top + event.clientY - panelDrag.y0, window.innerHeight - panelDrag.h - 8))
      panelPos = { x, y }
      schedule(() => {
        panel.style.left = x + 'px'
        panel.style.top = y + 'px'
      })
      return
    }
    if (panelResize) {
      // 必须从按下时的初始宽高算；不能用上一帧的 w/h 累加，否则会越拖越快。
      const dx = event.clientX - panelResize.x0
      const dy = event.clientY - panelResize.y0
      const dir = panelResize.dir
      let left = panelResize.left
      let top = panelResize.top
      let w = panelResize.w0
      let h = panelResize.h0
      if (dir.includes('e')) w = Math.max(320, Math.min(panelResize.w0 + dx, window.innerWidth - panelResize.left0 - 8))
      if (dir.includes('s')) h = Math.max(220, Math.min(panelResize.h0 + dy, window.innerHeight - panelResize.top0 - 8))
      if (dir.includes('w')) {
        const right = panelResize.left0 + panelResize.w0
        w = Math.min(Math.max(320, panelResize.w0 - dx), right - 8)
        left = right - w
      }
      if (dir.includes('n')) {
        const bottom = panelResize.top0 + panelResize.h0
        h = Math.min(Math.max(220, panelResize.h0 - dy), bottom - 8)
        top = bottom - h
      }
      panelResize.w = w
      panelResize.h = h
      panelResize.left = left
      panelResize.top = top
      if (dir.includes('w') || dir.includes('n')) panelPos = { x: left, y: top }
      schedule(() => {
        panel.style.left = left + 'px'
        panel.style.top = top + 'px'
        panel.style.width = w + 'px'
        panel.style.height = h + 'px'
      })
      return
    }
    if (drag) {
      const dx = event.clientX - drag.x0
      const dy = event.clientY - drag.y0
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true
      pos = clamp(drag.left + dx, drag.top + dy)
      schedule(() => place(pos))
    }
  })

  window.addEventListener('pointerup', () => {
    if (panelDrag) {
      panelDrag = null
      panel.classList.remove('dragging')
      savePanelPos()
    }
    if (panelResize) {
      const size = { w: panelResize.w, h: panelResize.h }
      panelResize = null
      panel.classList.remove('dragging')
      try {
        localStorage.setItem(PANEL_SIZE_KEY, JSON.stringify(size))
      } catch { /* ignore */ }
      savePanelPos()
    }
    if (drag) {
      const moved = drag.moved
      drag = null
      btn.classList.remove('dragging')
      if (moved) {
        suppressClick = true
        savePos()
      }
    }
  })
  window.addEventListener('pointercancel', () => {
    panelDrag = null
    panelResize = null
    drag = null
    panel.classList.remove('dragging')
    btn.classList.remove('dragging')
  })

  btn.addEventListener('click', (e) => {
    e.preventDefault()
    if (suppressClick) { suppressClick = false; return }
    if (panel.classList.contains('open')) close()
    else open()
  })
  btn.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    if (panel.classList.contains('open')) close()
    else open()
  })

  window.addEventListener('resize', () => {
    pos = clamp(pos.x, pos.y)
    place(pos)
    if (panel.classList.contains('open')) {
      const rect = panel.getBoundingClientRect()
      if (rect.width > window.innerWidth - 16) panel.style.width = Math.max(320, window.innerWidth - 16) + 'px'
      if (rect.height > window.innerHeight - 16) panel.style.height = Math.max(220, window.innerHeight - 16) + 'px'
      placePanel()
    }
  })
})()
