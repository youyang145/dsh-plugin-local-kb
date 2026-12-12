/**
 * DSH Client 半端：官方桌面端不会走 Host 的 tapIndex，所以把 K 挂件脚本
 * 作为 Client 模块注入当前页面。脚本仍复用 host 的 /dsh-kb/widget.js。
 */
window.__ModuleLoader__.load({
  id: 'dsh-plugin-local-kb',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports

    let script = null

    function apply() {
      if (typeof document === 'undefined' || script) return
      script = document.createElement('script')
      script.src = '/dsh-kb/widget.js'
      script.async = true
      script.dataset.localKb = '1'
      document.head.appendChild(script)
    }

    function dispose() {
      if (script) {
        script.remove()
        script = null
      }
    }

    module.exports = { apply, dispose, inject: [] }
    return module.exports
  },
})
