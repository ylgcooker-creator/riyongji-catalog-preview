;(() => {
  'use strict'
  const { shop, categories, products } = window.CATALOG
  const main = document.querySelector('#content')
  const overlay = document.querySelector('#overlay')
  const status = document.querySelector('#status')
  const byId = new Map(products.map((product) => [product.id, product]))
  const categoryName = (id) =>
    (categories.find((category) => category.id === id) || {}).name || ''
  const byCategory = [
    { id: 'all', name: '全部商品', short: '全部', icon: 'all' },
    ...categories,
  ]
  const storageKey = 'catalog:picks:' + location.pathname
  const resumeKey = 'catalog:recent-position:' + location.pathname
  const isWeb = /^https?:$/.test(location.protocol)
  const isLocal =
    !isWeb || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
  const iosWeChat =
    /MicroMessenger/i.test(navigator.userAgent) &&
    (/iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
  const esc = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (ch) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[ch],
    )
  const asset = (src) =>
    (window.CATALOG_ASSETS && window.CATALOG_ASSETS[src]) || src
  const icon = (name) =>
    '<img class="icon" alt="" src="' +
    esc(asset('assets/icons/' + name + '.png')) +
    '">'
  let filter = 'all'
  let phrase = ''
  let noticeTimer
  let returnFocus
  let overlayLink = ''
  let dialogPage = ''
  let dismissPending = false
  let fallbackPicks = []

  function loadPicks() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '[]')
      if (Array.isArray(stored))
        fallbackPicks = [...new Set(stored.filter((id) => byId.has(id)))]
    } catch (_) {
      /* Private browsing can disable storage. */
    }
    return fallbackPicks
  }
  let picks = loadPicks()

  function notify(message) {
    status.textContent = message
    clearTimeout(noticeTimer)
    noticeTimer = setTimeout(() => {
      status.textContent = ''
    }, 2400)
  }
  function route() {
    const params = new URLSearchParams(
      isWeb ? location.search : location.hash.slice(1),
    )
    if (params.has('product'))
      return { name: 'detail', id: params.get('product') }
    if (params.has('list')) {
      const requested = [
        ...new Set(params.get('list').split('.').filter(Boolean)),
      ]
      return {
        name: 'shared',
        ids: requested.filter((id) => byId.has(id)),
        missing: requested.filter((id) => !byId.has(id)).length,
      }
    }
    if (params.get('view') === 'picks') return { name: 'picks' }
    const category = params.get('category')
    return { name: 'home', category: categoryName(category) ? category : 'all' }
  }
  function address(values = {}) {
    const url = new URL(location.href)
    url.search = ''
    url.hash = ''
    const params = new URLSearchParams(values).toString()
    if (isWeb) url.search = params
    else url.hash = params
    return url.href
  }
  function snapshot() {
    return { ...history.state, filter, phrase, scroll: window.scrollY }
  }
  function catalogAddress(category) {
    return address(category === 'all' ? {} : { category })
  }
  function setCatalog(category, text, editing = false) {
    if (category === filter && text === phrase) return
    try {
      const next = {
        fromCatalog: true,
        editing,
        filter: category,
        phrase: text,
        scroll: window.scrollY,
      }
      if (editing && history.state?.editing) {
        history.replaceState(next, '', catalogAddress(category))
      } else {
        history.replaceState(snapshot(), '', location.href)
        history.pushState(next, '', catalogAddress(category))
      }
    } catch (_) {
      // Filtering also works in viewers with restricted session history.
    }
    filter = category
    phrase = text
    const input = document.querySelector('#query')
    if (input.value !== text) input.value = text
    renderGrid()
    syncSwipeProtection()
    if (!editing) rememberBrowsePosition()
  }
  function navigate(values, preserveFilter = true, replace = false) {
    const here = location.href
    const toCatalog = !values.product && !values.view && !values.list
    if (toCatalog && route().name === 'home' && !preserveFilter) {
      setCatalog('all', '')
      window.scrollTo(0, 0)
      return
    }
    const nextFilter = preserveFilter ? filter : 'all'
    const nextPhrase = preserveFilter ? phrase : ''
    const next = toCatalog ? catalogAddress(nextFilter) : address(values)
    if (here !== next) {
      if (!toCatalog) rememberBrowsePosition()
      try {
        const entry = { filter: nextFilter, phrase: nextPhrase }
        if (replace) history.replaceState(entry, '', next)
        else {
          history.replaceState(snapshot(), '', here)
          history.pushState({ ...entry, fromCatalog: true }, '', next)
        }
      } catch (_) {
        if (replace) location.replace(next)
        else location.assign(next)
        return
      }
    }
    filter = nextFilter
    phrase = nextPhrase
    closeModal(false)
    render()
    window.scrollTo(0, 0)
  }
  function refreshNav() {
    const r = route()
    const active =
      r.name === 'home' || r.name === 'detail'
        ? 'home'
        : r.name === 'picks'
          ? 'picks'
          : ''
    document.querySelectorAll('[data-route]').forEach((link) => {
      const key = link.dataset.route
      link.href = address(key === 'picks' ? { view: 'picks' } : {})
      if (key === active) link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    })
    document.querySelectorAll('.counter').forEach((badge) => {
      badge.textContent = picks.length
      badge.hidden = !picks.length
    })
    document.querySelector('#brand').href = address()
  }
  function productLink(p) {
    return esc(address({ product: p.id }))
  }
  function empty(title, note) {
    return (
      '<div class="empty">' +
      icon('bag') +
      '<h2>' +
      esc(title) +
      '</h2><p>' +
      esc(note) +
      '</p><button class="secondary" data-action="reset">查看全部商品</button></div>'
    )
  }
  function card(p) {
    const chosen = picks.includes(p.id)
    return (
      '<article class="card"><a class="card-link" data-open="' +
      esc(p.id) +
      '" href="' +
      productLink(p) +
      '">' +
      '<div class="card-photo"><img src="' +
      esc(asset(p.image)) +
      '" loading="lazy" decoding="async" alt="' +
      esc(p.name) +
      '"></div>' +
      '<div class="card-copy"><h3>' +
      esc(p.name) +
      '</h3><p>' +
      esc(p.brief) +
      '</p></div></a>' +
      '<button class="save" data-pick="' +
      esc(p.id) +
      '" aria-pressed="' +
      chosen +
      '" aria-label="' +
      (chosen ? '移除' : '收藏') +
      esc(p.name) +
      '">' +
      icon(chosen ? 'saved' : 'bookmark') +
      '</button></article>'
    )
  }
  function renderGrid() {
    const terms = phrase.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const results = products.filter((p) => {
      if (filter !== 'all' && p.category !== filter) return false
      const searchText = [
        p.name,
        p.code,
        categoryName(p.category),
        p.brief,
        p.keywords,
        ...p.specs.map((row) => row.join(' ')),
      ]
        .join(' ')
        .toLowerCase()
      return terms.every((term) => searchText.includes(term))
    })
    document.querySelector('#results-title').textContent = terms.length
      ? '搜索结果'
      : categoryName(filter) || '全部商品'
    document.querySelector('#result-count').textContent = results.length + ' 款'
    document.querySelector('#clear').hidden = !phrase
    document
      .querySelectorAll('.chip')
      .forEach((item) =>
        item.setAttribute('aria-pressed', item.dataset.category === filter),
      )
    document.querySelector('#results').innerHTML = results.length
      ? '<div class="grid">' + results.map(card).join('') + '</div>'
      : empty('没有找到相关商品', '试试其他商品名称、材质或货号。')
  }
  function home() {
    const feature = shop.feature
    const chips = byCategory
      .map(
        (c) =>
          '<button class="chip" data-category="' +
          esc(c.id) +
          '" aria-label="' +
          esc(c.name) +
          '">' +
          icon(c.icon) +
          esc(c.short) +
          '</button>',
      )
      .join('')
    main.innerHTML =
      '<section class="hero"><img class="hero-photo" src="' +
      esc(asset(shop.cover)) +
      '" alt="餐桌上的玻璃水壶和储物罐" fetchpriority="high"><div class="hero-copy"><p class="eyebrow">本期选品</p>' +
      '<h1>' +
      esc(feature.title) +
      '</h1><p class="hero-desc">' +
      esc(feature.description) +
      '</p><button class="pill-action" data-action="feature">' +
      esc(feature.action) +
      '</button></div></section>' +
      '<section class="catalog" id="catalog"><div class="section-row"><h2 id="results-title"></h2><span class="count-text" id="result-count" aria-live="polite"></span>' +
      '<div class="search" role="search">' +
      icon('search') +
      '<input id="query" type="text" inputmode="search" maxlength="80" autocomplete="off" placeholder="搜商品、材质或货号" aria-label="搜索商品">' +
      '<button class="clear" type="button" id="clear" data-action="clear" aria-label="清除搜索">' +
      icon('close') +
      '</button></div></div>' +
      '<div class="filters" aria-label="商品分类">' +
      chips +
      '</div><div id="results"></div></section>' +
      (shop.demoNote
        ? '<p class="demo-note">' + esc(shop.demoNote) + '</p>'
        : '')
    document.querySelector('#query').value = phrase
    renderGrid()
  }
  function detail(id) {
    const p = byId.get(id)
    if (!p) {
      main.innerHTML = empty(
        '这款商品暂时无法查看',
        '到商品目录查看当前展示的款式。',
      )
      return
    }
    const rows = p.specs
      .map(
        ([key, val]) =>
          '<div><dt>' + esc(key) + '</dt><dd>' + esc(val) + '</dd></div>',
      )
      .join('')
    const isPicked = picks.includes(id)
    main.innerHTML =
      '<button class="back" data-action="back">' +
      icon('back') +
      '返回浏览</button><article class="detail-grid"><button class="detail-visual" data-action="zoom" aria-label="查看商品大图">' +
      '<img src="' +
      esc(asset(p.image)) +
      '" alt="' +
      esc(p.name) +
      '"><span class="zoom-tag">' +
      icon('zoom') +
      '查看大图</span></button><div class="detail-info">' +
      '<div class="kicker"><span class="tag">' +
      esc(categoryName(p.category)) +
      '</span><span>货号 ' +
      esc(p.code) +
      '</span></div><h1>' +
      esc(p.name) +
      '</h1><p class="detail-brief">' +
      esc(p.brief) +
      '</p>' +
      '<div class="actions"><button class="primary" data-pick="' +
      esc(id) +
      '" aria-pressed="' +
      isPicked +
      '">' +
      (isPicked ? '从选品单移除' : '加入选品单') +
      '</button><button class="secondary" data-action="share-product">分享商品</button></div><section class="detail-section"><h2>商品介绍</h2><p>' +
      esc(p.description) +
      '</p></section>' +
      '<section class="detail-section"><h2>规格参数</h2><dl class="specs">' +
      rows +
      '</dl></section>' +
      contact() +
      '</div></article>'
  }
  function contact() {
    return shop.wechatId
      ? '<button class="contact" data-action="contact">复制商家微信</button>'
      : ''
  }
  function pickPage(r) {
    const shared = r.name === 'shared'
    const ids = shared ? r.ids : picks
    if (!ids.length) {
      main.innerHTML = empty(
        shared ? '选品单里的商品已下架或不存在' : '选品单还是空的',
        shared
          ? '去商城看看当前展示的日用品。'
          : '点商品图片右上角的收藏图标，就能把感兴趣的款式集中放在这里。',
      )
      return
    }
    const rows = ids
      .map((id) => {
        const p = byId.get(id)
        return (
          '<article class="pick-row"><a class="pick-main" href="' +
          productLink(p) +
          '" data-open="' +
          esc(id) +
          '"><img src="' +
          esc(asset(p.image)) +
          '" alt="' +
          esc(p.name) +
          '"><div><strong>' +
          esc(p.name) +
          '</strong><small>' +
          esc(p.brief) +
          '</small><small>货号 ' +
          esc(p.code) +
          '</small></div></a>' +
          (shared
            ? ''
            : '<button class="remove" aria-label="移除' +
              esc(p.name) +
              '" data-pick="' +
              esc(id) +
              '">' +
              icon('close') +
              '</button>') +
          '</article>'
        )
      })
      .join('')
    main.innerHTML =
      '<div class="picks-head"><h1>' +
      (shared ? '分享的选品单' : '我的选品单') +
      ' · ' +
      ids.length +
      ' 款</h1><p>' +
      (shared
        ? '点开一款商品，查看大图和规格。'
        : '把选好的款式和货号一起发给商家。') +
      '</p>' +
      (r.missing ? '<p>另有 ' + r.missing + ' 款商品已下架。</p>' : '') +
      '</div><div class="pick-list">' +
      rows +
      '</div><div class="actions"><button class="primary" data-action="share-list">分享选品单</button><button class="secondary" data-action="copy-list">复制商品清单</button></div>' +
      contact()
  }
  function render() {
    const r = route()
    if (r.name === 'home') home()
    else if (r.name === 'detail') detail(r.id)
    else pickPage(r)
    const title =
      r.name === 'detail'
        ? byId.get(r.id)?.name || '商品详情'
        : { home: shop.subtitle, picks: '我的选品单', shared: '分享的选品单' }[
            r.name
          ]
    document.title = title + ' · ' + shop.name
    refreshNav()
    syncSwipeProtection()
  }
  function toggle(id) {
    if (!byId.has(id)) return
    const remove = picks.includes(id)
    const next = remove ? picks.filter((x) => x !== id) : [...picks, id]
    if (next.join('.').length > 900) {
      notify('清单已满，请先分享这张选品单')
      return
    }
    fallbackPicks = next
    picks = next
    let saved = true
    try {
      localStorage.setItem(storageKey, JSON.stringify(picks))
    } catch (_) {
      saved = false
    }
    if (route().name === 'home') {
      renderGrid()
      refreshNav()
    } else render()
    notify(
      (remove ? '已从选品单移除' : '已加入选品单') +
        (saved ? '' : '，仅本次浏览有效'),
    )
  }
  function showModal(title, html, photo = false) {
    if (overlay.hidden) returnFocus = document.activeElement
    dialogPage = location.href
    overlay.innerHTML =
      '<section class="modal' +
      (photo ? ' photo-modal' : '') +
      '" role="dialog" aria-modal="true" aria-label="' +
      esc(title) +
      '">' +
      html +
      '</section>'
    overlay.hidden = false
    document.body.classList.add('locked')
    overlay.querySelector('button, input, a')?.focus()
    syncSwipeProtection()
  }
  function closeModal(restore = true) {
    if (overlay.hidden) return
    overlay.hidden = true
    overlay.innerHTML = ''
    overlayLink = ''
    dialogPage = ''
    dismissPending = false
    document.body.classList.remove('locked')
    if (restore && returnFocus?.isConnected) returnFocus.focus()
    syncSwipeProtection()
  }
  function openDialog(kind, text) {
    const dialog = { kind, text }
    try {
      const state = snapshot()
      if (history.state?.catalogDialog) {
        history.replaceState(
          { ...state, catalogDialog: dialog },
          '',
          location.href,
        )
      } else {
        history.replaceState(state, '', location.href)
        history.pushState(
          { ...state, catalogDialog: dialog },
          '',
          location.href,
        )
      }
    } catch (_) {
      // The visible close button remains available without History API support.
    }
    dialogs[kind](text)
  }
  function dismissDialog() {
    if (overlay.hidden || dismissPending) return
    if (history.state?.catalogDialog) {
      dismissPending = true
      history.back()
    } else closeModal()
  }
  const closeButton = () =>
    '<button class="modal-x" data-action="dismiss" aria-label="关闭">' +
    icon('close') +
    '</button>'
  function qrPng(url) {
    const qr = qrcode(0, 'M')
    qr.addData(url, 'Byte')
    qr.make()
    const size = qr.getModuleCount(),
      cell = 9,
      margin = 4
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = (size + 2 * margin) * cell
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#182c20'
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        if (qr.isDark(row, col))
          ctx.fillRect((col + margin) * cell, (row + margin) * cell, cell, cell)
      }
    }
    return canvas.toDataURL('image/png')
  }
  function sharing(title, values, text = '') {
    if (isLocal) {
      showModal(
        title,
        closeButton() +
          '<h2>' +
          esc(title) +
          '</h2><p>当前是本机预览。用正式网址打开店铺后，这里会显示可用微信扫描的二维码。</p>' +
          (text
            ? '<div class="actions"><button class="secondary" data-action="copy-description">复制' +
              (values.product ? '商品资料' : '商品清单') +
              '</button></div>'
            : ''),
      )
      overlay.dataset.copy = text
      return
    }
    const url = address(values)
    let src
    try {
      src = qrPng(url)
    } catch (_) {
      src = ''
    }
    showModal(
      title,
      closeButton() +
        '<h2>' +
        esc(title) +
        '</h2>' +
        (src
          ? '<img class="qr-img" src="' +
            src +
            '" alt="' +
            esc(title) +
            '二维码"><p>用微信扫一扫，或长按二维码保存。</p>'
          : '<p>复制下方链接即可分享。</p>') +
        '<input class="url-field" readonly value="' +
        esc(url) +
        '" aria-label="分享链接"><div class="actions"><button class="primary" data-action="copy-link">复制链接</button>' +
        (src
          ? '<a class="secondary" href="' +
            src +
            '" download="' +
            esc(shop.name + '-' + title) +
            '.png">保存二维码</a>'
          : '') +
        '</div>',
    )
    overlayLink = url
  }
  async function copy(text) {
    if (!text) return
    try {
      if (!navigator.clipboard) throw new Error()
      await navigator.clipboard.writeText(text)
      notify('已复制')
      return
    } catch (_) {
      const area = document.createElement('textarea')
      area.value = text
      area.style.position = 'fixed'
      area.style.left = '-9999px'
      document.body.append(area)
      area.focus()
      area.select()
      let ok = false
      try {
        ok = document.execCommand('copy')
      } catch (e) {
        /* Show selectable text below. */
      }
      area.remove()
      if (ok) {
        notify('已复制')
        return
      }
      openDialog('copy', text)
    }
  }
  function listItems() {
    const r = route()
    return r.name === 'shared' ? r.ids : picks
  }
  function listText(ids) {
    return (
      shop.name +
      ' · 选品单\n' +
      ids
        .map((id, index) => {
          const p = byId.get(id)
          return index + 1 + '. ' + p.name + '（' + p.code + '）'
        })
        .join('\n')
    )
  }
  const dialogs = {
    shop: () => sharing('店铺码', {}),
    product: () => {
      const p = byId.get(route().id)
      if (p)
        sharing(
          '分享商品',
          { product: p.id },
          p.name + '（' + p.code + '） ' + p.brief,
        )
    },
    list: () => {
      const ids = listItems()
      if (ids.length)
        sharing('分享选品单', { list: ids.join('.') }, listText(ids))
    },
    copy: (text) => {
      showModal(
        '复制内容',
        closeButton() +
          '<h2>长按复制</h2><textarea class="url-field" rows="5" readonly>' +
          esc(text) +
          '</textarea>',
      )
      overlay.querySelector('textarea').select()
    },
    photo: () => {
      const p = byId.get(route().id)
      if (p)
        showModal(
          p.name,
          '<img src="' +
            esc(asset(p.image)) +
            '" alt="' +
            esc(p.name) +
            '"><button class="secondary" data-action="dismiss">关闭大图</button>',
          true,
        )
    },
  }
  const actions = {
    'shop-code': () => openDialog('shop'),
    'share-product': () => openDialog('product'),
    'share-list': () => openDialog('list'),
    zoom: () => openDialog('photo'),
    'copy-list': () => copy(listText(listItems())),
    'copy-description': () => copy(overlay.dataset.copy),
    'copy-link': () => copy(overlayLink),
    contact: () => copy(shop.wechatId),
    dismiss: dismissDialog,
    back: () => {
      if (history.state?.fromCatalog) history.back()
      else navigate({}, false, true)
    },
    reset: () => navigate({}, false),
    clear: () => {
      setCatalog(filter, '', true)
      document.querySelector('#query').focus()
    },
    feature: () => {
      setCatalog(shop.feature.category, '')
      document.querySelector('#catalog').scrollIntoView({ block: 'start' })
    },
  }
  document.addEventListener('click', (e) => {
    if (e.target === overlay) {
      dismissDialog()
      return
    }
    const el = e.target.closest('a,button')
    if (!el || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    if (el.dataset.open) {
      e.preventDefault()
      navigate({ product: el.dataset.open })
      return
    }
    if (el.dataset.pick) {
      toggle(el.dataset.pick)
      return
    }
    if (el.id === 'brand' || el.dataset.route) {
      e.preventDefault()
      navigate(el.dataset.route === 'picks' ? { view: 'picks' } : {})
      return
    }
    if (el.dataset.category) {
      setCatalog(el.dataset.category, phrase)
      return
    }
    if (Object.prototype.hasOwnProperty.call(actions, el.dataset.action))
      actions[el.dataset.action]()
  })
  document.addEventListener('input', (e) => {
    if (e.target.id === 'query') {
      setCatalog(filter, e.target.value, true)
    }
  })
  document.addEventListener('keydown', (e) => {
    if (overlay.hidden) return
    if (e.key === 'Escape') dismissDialog()
    if (e.key === 'Tab') {
      const nodes = [
        ...overlay.querySelectorAll('button,a[href],input,textarea'),
      ]
      if (e.shiftKey && document.activeElement === nodes[0]) {
        e.preventDefault()
        nodes[nodes.length - 1].focus()
      } else if (
        !e.shiftKey &&
        document.activeElement === nodes[nodes.length - 1]
      ) {
        e.preventDefault()
        nodes[0].focus()
      }
    }
  })
  function restoreLocation() {
    const previous = history.state || {}
    dismissPending = false
    const current = route()
    const restoredFilter =
      current.name === 'home' && current.category !== 'all'
        ? current.category
        : categoryName(previous.filter)
          ? previous.filter
          : 'all'
    const restoredPhrase = previous.phrase || ''
    if (
      !overlay.hidden &&
      !previous.catalogDialog &&
      dialogPage === location.href &&
      restoredFilter === filter &&
      restoredPhrase === phrase
    ) {
      closeModal()
      return
    }
    closeModal(false)
    filter = restoredFilter
    phrase = restoredPhrase
    render()
    const dialog = previous.catalogDialog
    if (dialog && Object.prototype.hasOwnProperty.call(dialogs, dialog.kind)) {
      dialogs[dialog.kind](dialog.text)
    }
    if (typeof previous.scroll === 'number') {
      requestAnimationFrame(() => window.scrollTo(0, previous.scroll))
    }
  }
  window.addEventListener('popstate', restoreLocation)
  function rememberBrowsePosition() {
    if (!iosWeChat || route().name !== 'home') return
    try {
      // Do not carry search text or shared selections into a new visit.
      if (phrase || (filter === 'all' && window.scrollY <= 0)) {
        localStorage.removeItem(resumeKey)
      } else {
        localStorage.setItem(
          resumeKey,
          JSON.stringify({
            filter,
            scroll: Math.max(0, window.scrollY),
            at: Date.now(),
          }),
        )
      }
    } catch (_) {
      /* Browsing still works when local storage is unavailable. */
    }
  }
  function resumeRecentCatalog() {
    const current = route()
    if (history.state || current.name !== 'home' || current.category !== 'all')
      return
    try {
      const saved = JSON.parse(localStorage.getItem(resumeKey) || 'null')
      localStorage.removeItem(resumeKey)
      if (
        !saved ||
        !Number.isFinite(saved.at) ||
        Date.now() - saved.at > 10 * 60 * 1000 ||
        !Number.isFinite(saved.scroll)
      )
        return
      const category = categoryName(saved.filter) ? saved.filter : 'all'
      history.replaceState(
        { filter: category, scroll: Math.max(0, saved.scroll) },
        '',
        catalogAddress(category),
      )
    } catch (_) {
      /* Start at the catalog if the saved position is unavailable. */
    }
  }
  function syncSwipeProtection() {
    // Within the shop, the system back gesture should follow the real view history.
    const atEntry =
      iosWeChat &&
      overlay.hidden &&
      !history.state?.fromCatalog &&
      !history.state?.catalogDialog &&
      (window.visualViewport?.scale || 1) <= 1.01
    document.documentElement.classList.toggle('wx-store-entry', atEntry)
  }
  function protectEntrySwipes() {
    let drag = null
    function finish() {
      drag = null
      document.removeEventListener('touchmove', move, true)
    }
    function move(event) {
      const touch = event.touches[0]
      if (
        !drag ||
        event.touches.length !== 1 ||
        touch.identifier !== drag.id ||
        !document.documentElement.classList.contains('wx-store-entry')
      ) {
        finish()
        return
      }
      const dx = Math.abs(touch.clientX - drag.x)
      const dy = Math.abs(touch.clientY - drag.y)
      if (!drag.axis) {
        if (Math.max(dx, dy) < 6) return
        drag.axis = dx > dy ? 'horizontal' : 'vertical'
      }
      if (drag.axis === 'vertical' && !drag.gutter) {
        finish()
        return
      }
      if (event.cancelable) event.preventDefault()
      // Only the narrow, empty edge cancels touchstart in WebKit. Forward its
      // vertical drags to the document; the rest of the page scrolls natively.
      if (drag.axis === 'vertical')
        window.scrollBy(0, drag.lastY - touch.clientY)
      drag.lastY = touch.clientY
    }
    document.addEventListener(
      'touchstart',
      (event) => {
        finish()
        if (
          !document.documentElement.classList.contains('wx-store-entry') ||
          event.touches.length !== 1 ||
          !event.cancelable ||
          !(event.target instanceof Element) ||
          event.target.closest(
            'input, textarea, select, [contenteditable="true"]',
          ) ||
          window.getSelection()?.isCollapsed === false
        )
          return
        const t = event.touches[0]
        const width = document.documentElement.clientWidth
        const atEdge = t.clientX < 18 || t.clientX > width - 18
        const gutter =
          atEdge && !event.target.closest('a, button, label, [role="button"]')
        if (gutter) event.preventDefault()
        drag = {
          id: t.identifier,
          x: t.clientX,
          y: t.clientY,
          lastY: t.clientY,
          gutter,
          axis: '',
        }
        document.addEventListener('touchmove', move, {
          capture: true,
          passive: false,
        })
      },
      { capture: true, passive: false },
    )
    document.addEventListener('touchend', finish, {
      capture: true,
      passive: true,
    })
    document.addEventListener('touchcancel', finish, {
      capture: true,
      passive: true,
    })
    window.visualViewport?.addEventListener('resize', syncSwipeProtection)
  }
  window.addEventListener('storage', (e) => {
    if (e.key === storageKey || !e.key) {
      picks = loadPicks()
      render()
    }
  })
  document.querySelector('#shop-name').textContent = shop.name
  document.querySelector('#shop-subtitle').textContent = shop.subtitle
  if (iosWeChat) {
    protectEntrySwipes()
    let positionTimer
    window.addEventListener(
      'scroll',
      () => {
        clearTimeout(positionTimer)
        positionTimer = setTimeout(rememberBrowsePosition, 200)
      },
      { passive: true },
    )
    window.addEventListener('pagehide', rememberBrowsePosition)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') rememberBrowsePosition()
    })
    resumeRecentCatalog()
  }
  restoreLocation()
})()
