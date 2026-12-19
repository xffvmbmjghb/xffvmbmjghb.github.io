// Graphics quality & lighting settings.
// This classic script installs window.bl12Quality before the deferred game module
// runs, so the renderer can read the saved preset during construction. The panel
// itself is lightweight: every change is applied live, without reloading the game.
;(() => {
  'use strict'

  const KEY = 'bl12.graphics.v1'
  const LEVELS = ['off', 'low', 'medium', 'high', 'ultra']
  const CN = {auto:'自動', low:'低', medium:'中', high:'高', ultra:'極致', custom:'自訂', off:'關'}
  // "高" is the default desktop tier and "極致" is the showcase tier: both keep
  // native resolution and full effects. 低/中 enable dynamic resolution because
  // they are the tiers chosen when a frame-rate compromise is wanted.
  const PRESETS = {
    low:    {renderScale:.55, msaa:0, reflections:'low',    gi:'low',    bloom:'low',    exposure:0, adaptive:true},
    medium: {renderScale:.85, msaa:2, reflections:'medium', gi:'medium', bloom:'medium', exposure:0, adaptive:true},
    high:   {renderScale:1,   msaa:4, reflections:'high',   gi:'high',   bloom:'high',   exposure:0, adaptive:false},
    ultra:  {renderScale:1,   msaa:4, reflections:'ultra',  gi:'ultra',  bloom:'ultra',  exposure:0, adaptive:false},
  }
  const FALLBACK = {...PRESETS.medium, adaptive:true}
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  const $ = id => document.getElementById(id)

  // Auto resolves by form factor, not by a GPU model: desktop -> high, touch ->
  // medium, software rasteriser -> low. 低/中 can drop internal resolution while
  // playing; 高/極致 stay at native resolution unless dynamic resolution is enabled.
  let gpu = '未知 GPU'
  let autoPreset = 'medium'
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') || c.getContext('webgl')
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER))
      // Keep only the useful part of "ANGLE (Intel, Intel(R) UHD Graphics..., D3D11)".
      gpu = name.replace(/^ANGLE\s*\(/, '').replace(/,\s*D3D11.*$/i, '').replace(/^(?:Intel|AMD|NVIDIA|Google|Apple),\s*/i, '').replace(/\s*\(0x[0-9a-f]+\)/i, '').replace(/\s*Direct3D.*$/i, '').replace(/\s+(?:vs|ps)_\d+.*$/i, '').trim() || name
      // Auto is intentionally form-factor based rather than tuned to a GPU model:
      // desktop starts at the native-resolution high tier, touch devices at medium,
      // and software rasterisers fall back to low. Users can always choose a preset.
      const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
      if (/swiftshader|llvmpipe|software|microsoft basic/i.test(name)) autoPreset = 'low'
      else if (touch) autoPreset = 'medium'
      else autoPreset = 'high'
    }
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {}

  function clean(input) {
    const out = {...FALLBACK}
    if (!input || typeof input !== 'object') return out
    if (Number.isFinite(input.renderScale)) out.renderScale = clamp(input.renderScale, .5, 1)
    if (Number.isFinite(input.msaa)) out.msaa = [0, 2, 4, 8].includes(input.msaa) ? input.msaa : 2
    for (const k of ['reflections', 'gi', 'bloom']) if (LEVELS.includes(input[k])) out[k] = input[k]
    if (Number.isFinite(input.exposure)) out.exposure = clamp(input.exposure, -1.5, 1.5)
    if (typeof input.adaptive === 'boolean') out.adaptive = input.adaptive
    return out
  }

  let state = {preset:'auto', values:{...PRESETS[autoPreset]}, showStats:false}
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (saved && typeof saved === 'object') {
      const preset = saved.preset === 'custom' ? 'custom'
        : ['auto', 'low', 'medium', 'high', 'ultra'].includes(saved.preset) ? saved.preset : 'auto'
      state.preset = preset
      state.values = clean(preset === 'custom' ? saved.values : (preset === 'auto' ? PRESETS[autoPreset] : PRESETS[preset]))
      state.showStats = !!saved.showStats
    }
  } catch {}

  function values() {
    if (state.preset === 'custom') return {...state.values}
    if (state.preset === 'auto') return {...PRESETS[autoPreset]}
    return {...PRESETS[state.preset]}
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({preset:state.preset, values:values(), showStats:state.showStats})) } catch {}
  }
  function label() {
    if (state.preset === 'auto') return '自動 · ' + CN[autoPreset]
    return CN[state.preset] || CN.auto
  }
  function emit() {
    try { window.dispatchEvent(new CustomEvent('bl12quality', {detail:api.settings})) } catch {}
    const r = window.bl12Renderer
    if (r?.applyQuality) {
      try { r.applyQuality() } catch (e) { console.warn('Quality apply failed', e) }
    }
    paint()
  }

  // Read-only snapshot consumed by the renderer. `preset` is always the resolved
  // tier so the renderer can size its pixel budget without knowing about "auto".
  const api = {
    key: KEY,
    get state() { return {preset:state.preset, auto:autoPreset, values:values(), showStats:state.showStats} },
    get settings() {
      const v = values()
      return {...v, preset:state.preset === 'auto' ? autoPreset : state.preset === 'custom' ? 'high' : state.preset, sourcePreset:state.preset}
    },
    get label() { return label() },
    get gpu() { return gpu },
    get autoPreset() { return autoPreset },
    get showStats() { return state.showStats },
    setPreset(preset) {
      if (preset === 'custom') return
      if (!['auto', 'low', 'medium', 'high', 'ultra'].includes(preset)) return
      state.preset = preset
      state.values = {...(preset === 'auto' ? PRESETS[autoPreset] : PRESETS[preset])}
      save(); emit()
    },
    set(key, value) {
      const v = values()
      if (!(key in v)) return
      v[key] = value
      state.values = clean(v)
      // Any manual edit becomes a custom preset so the user's choices survive.
      state.preset = 'custom'
      save(); emit()
    },
    setShowStats(on) { state.showStats = !!on; save(); paint(); },
    reset() {
      state.preset = 'auto'; state.values = {...PRESETS[autoPreset]}; state.showStats = false
      try { localStorage.removeItem(KEY) } catch {}
      emit()
    },
    open, close, toggle,
  }
  window.bl12Quality = api

  // ---------- panel ----------
  let overlay, panel, lastFocus = null, built = false, toastTimer = 0
  const FOCUSABLE = 'button:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])'
  const seg = (key, options) => options.map(([v, t]) =>
    '<button type="button" data-set="' + key + '" data-value="' + v + '" aria-pressed="false" title="' + t + '">' + t + '</button>').join('')
  const row = (title, hint, control, extra = '') => '<div class="q-row"><div class="q-rowhead"><div><h4>' + title + '</h4>' + (hint ? '<p>' + hint + '</p>' : '') + '</div>' + extra + '</div>' + control + '</div>'

  function build() {
    if (built) return
    built = true
    overlay = document.createElement('div')
    overlay.id = 'qualityOverlay'
    overlay.className = 'q-overlay'
    overlay.hidden = true
    overlay.innerHTML =
      '<div class="q-scrim" data-q="close"></div>' +
      '<aside class="q-panel" role="dialog" aria-modal="true" aria-labelledby="qTitle" tabindex="-1">' +
        '<header class="q-head">' +
          '<div class="q-title"><span class="q-eyebrow">GRAPHICS &amp; LIGHTING</span><h2 id="qTitle">畫質與光照</h2></div>' +
          '<button type="button" class="q-close" data-q="close" aria-label="關閉畫質設定" title="關閉 (Esc)"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg></button>' +
        '</header>' +
        '<div class="q-body">' +
          '<section class="q-presets">' +
            '<div class="q-section-head"><h3>畫質預設</h3><span class="q-hint">依裝置自動選擇</span></div>' +
            '<div class="q-chips" role="group" aria-label="畫質預設">' +
              '<button type="button" data-preset="auto">自動</button>' +
              '<button type="button" data-preset="low">低</button>' +
              '<button type="button" data-preset="medium">中</button>' +
              '<button type="button" data-preset="high">高</button>' +
              '<button type="button" data-preset="ultra">極致</button>' +
              '<button type="button" data-preset="custom" hidden>自訂</button>' +
            '</div>' +
            '<div class="q-live"><span class="q-dot" aria-hidden="true"></span><span id="qSummary">載入中…</span></div>' +
          '</section>' +
          '<section class="q-section">' +
            '<div class="q-section-head"><h3>解析度與效能</h3><span class="q-hint">即時生效</span></div>' +
            row('渲染解析度', '以原生解析度為 100%；降低可大幅提升幀率', '<div class="q-range"><input id="qScale" type="range" min="50" max="100" step="5" aria-label="渲染解析度"><output id="qScaleOut" for="qScale">100%</output></div>') +
            row('動態解析度', '幀率不足時自動降低內部解析度，閒置時恢復', '<button type="button" id="qAdaptive" class="q-switch" role="switch" aria-checked="false" aria-label="動態解析度"><span></span></button>') +
            row('抗鋸齒（MSAA）', '邊緣平滑；越高越耗效能的顯示記憶體', '<div class="q-seg" role="group" aria-label="抗鋸齒">' + seg('msaa', [[0,'關'],[2,'2×'],[4,'4×']]) + '</div>') +
          '</section>' +
          '<section class="q-section">' +
            '<div class="q-section-head"><h3>光照與全域照明</h3><span class="q-hint">GI · AO · Bloom</span></div>' +
            row('反射', '地面、金屬與玻璃的即時鏡面反射', '<div class="q-seg q-seg5" role="group" aria-label="反射品質">' + seg('reflections', LEVELS.map(v => [v, CN[v]])) + '</div>') +
            row('全域光照與環境光遮蔽', '螢幕空間接觸陰影、遮蔽與反彈光；提升空間立體感', '<div class="q-seg q-seg5" role="group" aria-label="全域光照與環境光遮蔽">' + seg('gi', LEVELS.map(v => [v, CN[v]])) + '</div>') +
            row('泛光與光暈', '燈具、看板與手機螢幕的柔和溢光', '<div class="q-seg q-seg5" role="group" aria-label="泛光與光暈">' + seg('bloom', LEVELS.map(v => [v, CN[v]])) + '</div>') +
            row('曝光補償', '整體亮度補償，不影響檯燈與手電筒的相對亮度', '<div class="q-range"><input id="qExposure" type="range" min="-1" max="1" step="0.05" aria-label="曝光補償"><output id="qExposureOut" for="qExposure">0.00 EV</output></div>') +
          '</section>' +
          '<section class="q-section q-tail">' +
            '<div class="q-section-head"><h3>顯示</h3><span class="q-hint">HUD</span></div>' +
            row('效能統計', '在左上角顯示 FPS、解析度與目前畫質', '<button type="button" id="qStatsToggle" class="q-switch" role="switch" aria-checked="false" aria-label="效能統計"><span></span></button>') +
          '</section>' +
        '</div>' +
        '<footer class="q-foot"><div class="q-footinfo"><span class="q-keys"><kbd>G</kbd> 開啟 · <kbd>Esc</kbd> 關閉</span><span class="q-gpu" id="qGpu"></span></div><button type="button" class="q-reset" data-q="reset">恢復預設</button></footer>' +
      '</aside>'
    document.body.appendChild(overlay)
    panel = overlay.querySelector('.q-panel')

    const stats = document.createElement('div')
    stats.id = 'qStats'
    stats.hidden = true
    stats.setAttribute('aria-live', 'off')
    stats.innerHTML = '<b>—</b> FPS<span>·</span><em>—</em>'
    document.body.appendChild(stats)

    overlay.addEventListener('click', e => {
      const el = e.target.closest('[data-q],[data-preset],[data-set]')
      if (!el) return
      if (el.dataset.q === 'close') return close()
      if (el.dataset.q === 'reset') return api.reset()
      if (el.dataset.preset) return api.setPreset(el.dataset.preset)
      if (el.dataset.set) {
        const key = el.dataset.set, raw = el.dataset.value
        api.set(key, key === 'msaa' ? Number(raw) : raw)
      }
    })
    overlay.addEventListener('input', e => {
      if (e.target.id === 'qScale') api.set('renderScale', Number(e.target.value) / 100)
      else if (e.target.id === 'qExposure') api.set('exposure', Number(e.target.value))
    })
    overlay.addEventListener('click', e => {
      if (e.target.closest('#qAdaptive')) api.set('adaptive', !values().adaptive)
      else if (e.target.closest('#qStatsToggle')) api.setShowStats(!state.showStats)
    })
    window.addEventListener('keydown', e => {
      if (e.code === 'KeyG' && !isTyping(e.target)) {
        e.preventDefault()
        toggle()
        return
      }
      if (!overlay || overlay.hidden) return
      if (e.code === 'Escape') { e.preventDefault(); close() }
      else if (e.code === 'Tab') {
        const list = [...panel.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null)
        if (!list.length) return
        const first = list[0], last = list[list.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
        else if (!panel.contains(document.activeElement)) { e.preventDefault(); first.focus() }
      }
    }, true)
    document.addEventListener('pointerdown', e => {
      if (!overlay || overlay.hidden) return
      if (e.target === overlay || e.target.classList.contains('q-scrim')) close()
    })
    // The game's pointer-lock click handler exits when the overlay steals focus,
    // but a delayed lock grant must not capture the cursor while settings are open.
    document.addEventListener('pointerlockchange', () => {
      if (!overlay.hidden && document.pointerLockElement) document.exitPointerLock?.()
    })
    window.addEventListener('resize', () => { if (!overlay.hidden) paint() })
    paint()
  }

  function isTyping(t) {
    return !!t?.closest?.('input:not([type=range]),textarea,select,[contenteditable="true"]')
  }
  const count = value => value
  function paint() {
    const v = values()
    if (!built) return
    overlay.querySelectorAll('[data-preset]').forEach(el => {
      const on = el.dataset.preset === state.preset
      el.classList.toggle('on', on)
      el.setAttribute('aria-pressed', String(on))
      if (el.dataset.preset === 'custom') el.hidden = state.preset !== 'custom'
    })
    overlay.querySelectorAll('[data-set]').forEach(el => {
      let on = false
      if (el.dataset.set === 'msaa') on = Number(el.dataset.value) === v.msaa
      else on = el.dataset.value === v[el.dataset.set]
      el.classList.toggle('on', on)
      el.setAttribute('aria-pressed', String(on))
    })
    const scale = overlay.querySelector('#qScale')
    if (scale) {
      const pct = Math.round(v.renderScale * 100)
      if (+scale.value !== pct) scale.value = pct
      scale.style.setProperty('--fill', pct + '%')
      overlay.querySelector('#qScaleOut').textContent = pct + '%'
    }
    const exp = overlay.querySelector('#qExposure')
    if (exp) {
      if (+exp.value !== v.exposure) exp.value = v.exposure
      exp.style.setProperty('--fill', ((v.exposure + 1) / 2 * 100) + '%')
      overlay.querySelector('#qExposureOut').textContent = (v.exposure >= 0 ? '+' : '') + v.exposure.toFixed(2) + ' EV'
    }
    const adaptive = overlay.querySelector('#qAdaptive')
    if (adaptive) {
      adaptive.setAttribute('aria-checked', String(!!v.adaptive))
      adaptive.classList.toggle('on', !!v.adaptive)
    }
    const statsToggle = overlay.querySelector('#qStatsToggle')
    if (statsToggle) {
      statsToggle.setAttribute('aria-checked', String(state.showStats))
      statsToggle.classList.toggle('on', state.showStats)
    }
    const stats = $('qStats')
    if (stats) stats.hidden = !state.showStats
    updateLive()
  }

  let perf = {fps:0, width:0, height:0, scale:1}
  function updateLive() {
    const r = window.bl12Renderer
    if (r?.stats) perf = r.stats
    const summary = $('qSummary'), stats = $('qStats')
    const res = perf.width ? perf.width + ' × ' + perf.height : '載入中…'
    const fps = perf.fps ? Math.round(perf.fps) + ' FPS' : ''
    const extra = perf.scale && perf.scale < .985 ? ' · 動態 ' + Math.round(perf.scale * 100) + '%' : ''
    const text = label() + '　' + res + (fps ? '　' + fps : '') + extra
    if (summary && summary.textContent !== text) summary.textContent = text
    if (stats && !stats.hidden) {
      const s = stats.querySelector('b'), em = stats.querySelector('em')
      const f = perf.fps ? Math.round(perf.fps) : '—'
      const e = res + ' · ' + label()
      if (s.textContent !== String(f)) s.textContent = f
      if (em.textContent !== e) em.textContent = e
      stats.classList.toggle('slow', !!perf.fps && perf.fps < 28)
    }
    const gpuLine = $('qGpu')
    if (gpuLine && gpuLine.textContent !== gpu) gpuLine.textContent = gpu
  }

  function applyStatsVisibility() {
    const stats = $('qStats')
    if (stats) stats.hidden = !state.showStats || !document.body.classList.contains('ready')
  }

  function open() {
    build()
    if (!overlay.hidden) return
    lastFocus = document.activeElement
    overlay.hidden = false
    requestAnimationFrame(() => overlay.classList.add('on'))
    document.body.classList.add('quality-open')
    $('quality')?.setAttribute('aria-expanded', 'true')
    if (document.pointerLockElement) document.exitPointerLock?.()
    paint()
    updateLive()
    requestAnimationFrame(() => {
      const target = panel.querySelector('.q-close') || panel
      target.focus({preventScroll: true})
    })
  }
  function close() {
    if (!overlay || overlay.hidden) return
    overlay.classList.remove('on')
    overlay.hidden = true
    document.body.classList.remove('quality-open')
    $('quality')?.setAttribute('aria-expanded', 'false')
    const back = lastFocus && document.contains(lastFocus) && lastFocus !== document.body ? lastFocus : $('quality')
    try { back?.focus?.({preventScroll: true}) } catch {}
    lastFocus = null
  }
  function toggle() { overlay?.hidden === false ? close() : open() }

  function initUI() {
    build()
    $('quality')?.addEventListener('click', e => { e.preventDefault(); toggle() })
    // The phone's Settings app calls this item through utilities.js.
    window.bl12Quality.open = open
    window.bl12Quality.close = close
    window.bl12Quality.toggle = toggle
    setInterval(() => {
      updateLive()
      applyStatsVisibility()
    }, 500)
    window.addEventListener('bl12quality', () => { updateLive() })
    paint()
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUI)
  else initUI()
})()
