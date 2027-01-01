import { useCallback, useEffect, useRef, useState } from 'react'

const baseUrl = 'https://vdk-viber-runtime-prod.bot.botpress.host'
const botId = '71f2f28f-c330-49d8-ab51-cae127675212'
let assets

function loadAsset(tag, properties) {
  return new Promise((resolve, reject) => {
    const element = Object.assign(document.createElement(tag), properties)
    const timer = window.setTimeout(() => finish(false), 12000)
    function finish(success) {
      window.clearTimeout(timer)
      element.onload = null
      element.onerror = null
      if (success) resolve(element)
      else {
        element.remove()
        reject(new Error('Botpress asset could not be loaded'))
      }
    }
    element.onload = () => finish(true)
    element.onerror = () => finish(false)
    document.head.append(element)
  })
}

function loadAssets() {
  if (!assets) {
    assets = Promise.allSettled([
      loadAsset('link', { rel: 'stylesheet', href: `${baseUrl}/edge/webchat.css` }),
      window.VdkEdgeWebchat ? Promise.resolve() : loadAsset('script', { src: `${baseUrl}/edge/webchat.js`, async: true }),
    ]).then((results) => {
      if (results.some((result) => result.status === 'rejected') || !window.VdkEdgeWebchat?.mount) {
        results.forEach((result) => {
          if (result.status === 'fulfilled') result.value?.remove()
        })
        assets = undefined
        throw new Error('Botpress Webchat is unavailable')
      }
    })
  }
  return assets
}

async function getWebchatConfig(signal) {
  const request = new AbortController()
  const abort = () => request.abort()
  const timer = window.setTimeout(abort, 12000)
  signal.addEventListener('abort', abort, { once: true })
  try {
    const response = await fetch(`${baseUrl}/edge/bots/${botId}/config`, {
      credentials: 'omit',
      signal: request.signal,
    })
    if (!response.ok) throw new Error('Could not fetch Botpress configuration')
    const config = await response.json()
    if (!config.webchat || typeof config.webchat !== 'object') throw new Error('Invalid Botpress configuration')
    return config.webchat
  } finally {
    window.clearTimeout(timer)
    signal.removeEventListener('abort', abort)
  }
}

function addCopyAction(_entry, actions, messages) {
  const text = messages.map(({ type, payload }) => {
    if (type !== 'text' && type !== 'markdown') return ''
    return [payload?.text, payload?.markdown, payload?.value].find((value) => typeof value === 'string') || ''
  }).filter(Boolean).join('\n\n')
  if (!text) return

  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'vyron-copy'
  button.textContent = 'Copy'
  button.setAttribute('aria-label', 'Copy AI response')
  const status = document.createElement('span')
  status.className = 'sr-only'
  status.setAttribute('role', 'status')
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text)
      button.textContent = 'Copied'
      status.textContent = 'Response copied'
    } catch {
      button.textContent = 'Copy failed'
      status.textContent = 'Could not copy the response'
    }
  })
  actions.append(button, status)
}

export function useBotpress(theme) {
  const target = useRef(null)
  const widget = useRef(null)
  const controls = useRef(null)
  const themeRef = useRef(theme)
  const historyRequest = useRef(0)
  const [attempt, setAttempt] = useState(0)
  const [welcomeHost, setWelcomeHost] = useState(null)
  const [status, setStatus] = useState('connecting')
  const [activeId, setActiveId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [chatError, setChatError] = useState('')
  const [history, setHistory] = useState({ items: [], loading: true, error: false })

  useEffect(() => {
    themeRef.current = theme
    controls.current?.setTheme(theme)
  }, [theme])

  const refreshHistory = useCallback(async () => {
    const client = widget.current?.client
    if (!client) return
    const request = ++historyRequest.current
    setHistory((previous) => ({ ...previous, loading: true, error: false }))
    try {
      const conversations = await client.conversations()
      if (request !== historyRequest.current) return
      const items = conversations.filter(({ lastMessage }) => lastMessage)
      items.sort((first, second) => (second.updatedAt || '').localeCompare(first.updatedAt || ''))
      setHistory({ items, loading: false, error: false })
    } catch {
      if (request === historyRequest.current) {
        setHistory((previous) => ({ ...previous, loading: false, error: true }))
      }
    }
  }, [])

  useEffect(() => {
    const host = target.current
    if (!host) return undefined
    const controller = new AbortController()
    const mountTarget = document.createElement('div')
    mountTarget.className = 'botpress-mount'
    host.append(mountTarget)
    let mountedWidget
    let stopListening = []
    let historyTimer
    let connectionTimer

    setStatus('connecting')
    setChatError('')
    setActiveId(null)
    setWelcomeHost(null)
    setHistory((previous) => ({ ...previous, loading: true, error: false }))

    const scheduleHistory = () => {
      window.clearTimeout(historyTimer)
      historyTimer = window.setTimeout(refreshHistory, 600)
    }
    const trackConversation = (conversation) => {
      if (controller.signal.aborted) return
      stopListening.forEach((unsubscribe) => unsubscribe())
      setActiveId(conversation.id)
      const updateStatus = ({ status: nextStatus }) => {
        if (nextStatus === 'ready') {
          window.clearTimeout(connectionTimer)
          setStatus('ready')
          scheduleHistory()
        } else {
          setStatus((previous) => previous === 'unavailable' ? previous : 'connecting')
          window.clearTimeout(connectionTimer)
          connectionTimer = window.setTimeout(() => setStatus('unavailable'), 18000)
        }
      }
      updateStatus({ status: conversation.status() })
      stopListening = [conversation.on('status', updateStatus), conversation.on('message', scheduleHistory)]
      scheduleHistory()
    }

    async function connect() {
      try {
        const [webchat] = await Promise.all([getWebchatConfig(controller.signal), loadAssets()])
        if (controller.signal.aborted) return
        connectionTimer = window.setTimeout(() => setStatus('unavailable'), 18000)
        mountedWidget = await window.VdkEdgeWebchat.mount({
          ...webchat,
          baseUrl,
          botId,
          target: mountTarget,
          mode: 'embed',
          autoFocus: false,
          theme: themeRef.current,
          color: '#55c9ff',
          fontFamily: 'Geist, sans-serif',
          botName: 'VYRON AI',
          avatarUrl: `${window.location.origin}/img/mark.png`,
          welcomeMessage: 'Welcome to VYRON AI',
          placeholder: 'Message VYRON AI…',
          showFooter: false,
          showDisclaimer: false,
          starters: [],
          onConversationChange: trackConversation,
        }, (interfaceControls) => {
          if (controller.signal.aborted) return {}
          controls.current = interfaceControls
          const welcome = document.createElement('div')
          welcome.className = 'vyron-welcome-host'
          setWelcomeHost(welcome)
          return { welcomeHeader: welcome, actions: addCopyAction }
        })
        if (controller.signal.aborted) {
          mountedWidget.destroy()
          return
        }
        widget.current = mountedWidget
        if (mountedWidget.conversation()) refreshHistory()
        else {
          setStatus('unavailable')
          setHistory((previous) => ({ ...previous, loading: false, error: true }))
        }
      } catch {
        if (controller.signal.aborted) return
        window.clearTimeout(connectionTimer)
        setStatus('failed')
        setHistory((previous) => ({ ...previous, loading: false, error: true }))
      }
    }

    connect()
    return () => {
      controller.abort()
      historyRequest.current += 1
      window.clearTimeout(historyTimer)
      window.clearTimeout(connectionTimer)
      stopListening.forEach((unsubscribe) => unsubscribe())
      widget.current = null
      controls.current = null
      mountedWidget?.destroy()
      mountTarget.remove()
    }
  }, [attempt, refreshHistory])

  function fillPrompt(prompt) {
    if (!controls.current || status !== 'ready') return
    controls.current.setDraft(prompt)
    controls.current.focus()
  }

  async function selectChat(id) {
    if (!controls.current || busy) return
    setBusy(true)
    setChatError('')
    try {
      if (id && id === activeId) return
      const opened = id
        ? await controls.current.switchConversation(id)
        : await controls.current.newConversation()
      if (!opened) throw new Error('Could not open conversation')
    } catch {
      setChatError('Could not open that chat. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return {
    target, welcomeHost, status, activeId, busy, chatError, history,
    refreshHistory, fillPrompt, selectChat, retry: () => setAttempt((previous) => previous + 1),
  }
}
