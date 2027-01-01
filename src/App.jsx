import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowDownToLine, ArrowRight, ArrowUp, BookOpen, ChevronLeft, CodeXml, Download,
  History, Lightbulb, ListTodo, Loader2, Lock, LogOut, Mail, Menu, MessageSquare,
  MessageSquarePlus, Monitor, Moon, PenLine, Plus, Search, Settings, Sun, Wifi, WifiOff, X,
} from 'lucide-react'
import { useAuth } from './auth.js'
import { useBotpress } from './botpress.js'
import { useTasks } from './tasks.js'
import TasksPage from './TasksPage.jsx'
import { useInstall } from './useInstall.js'

const suggestions = [
  { icon: Lightbulb, title: 'Brainstorm ideas', description: 'Find a fresh angle', prompt: 'Help me brainstorm five creative ideas for a project. Ask me what I want to work on first.' },
  { icon: PenLine, title: 'Write something', description: 'Get a first draft going', prompt: 'Help me write a clear first draft. Ask me what I’m writing and who it’s for.' },
  { icon: CodeXml, title: 'Help me code', description: 'Work through a coding problem', prompt: 'Help me work through a coding problem step by step. Ask me to describe the problem.' },
  { icon: BookOpen, title: 'Learn something', description: 'Break down a complex topic', prompt: 'Teach me about a topic in simple terms with an example. Ask me what I want to learn.' },
]

const themeOptions = [
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'system', label: 'System', icon: Monitor },
]

const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const wave = '/img/wave.webp'
const waveCdn = '/.netlify/images?url=/img/wave.webp&w=1440&fm=webp'

function currentPage() {
  if (window.location.hash === '#settings') return 'settings'
  if (window.location.hash === '#history') return 'history'
  if (window.location.hash === '#tasks') return 'tasks'
  return 'chat'
}

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setMatches(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

function AuthScreen({ auth, mode, setMode }) {
  const emailInput = useRef(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [localError, setLocalError] = useState('')
  const signingIn = mode === 'signin'

  useEffect(() => { emailInput.current?.focus() }, [])

  function submit(event) {
    event.preventDefault()
    if (auth.busy) return
    const nextError = !email.includes('@') ? 'Enter a valid email address.'
      : password.length < 6 ? 'Your password must be at least 6 characters.' : ''
    setLocalError(nextError)
    if (nextError) return
    void (signingIn ? auth.signIn(email, password) : auth.signUp(email, password))
      .then((result) => {
        if (!result.ok) setLocalError(result.error)
      })
  }

  const error = localError || auth.authError
  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={submit} aria-labelledby="auth-title">
        <Mark className="auth-mark" />
        <h1 id="auth-title">{signingIn ? 'Sign in to VYRON AI' : 'Create your VYRON AI account'}</h1>
        <p>{signingIn ? 'Welcome back. Sign in to continue to VYRON AI.' : 'Create an account to get started with VYRON AI.'}</p>
        {auth.notice && <p className="auth-notice" role="status">{auth.notice}</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <label className="auth-field">
          <span>Email</span>
          <span className="auth-input-wrap"><Mail size={16} aria-hidden="true" />
            <input ref={emailInput} type="email" autoComplete="email" required value={email}
              placeholder="you@example.com" disabled={auth.busy}
              onChange={(event) => setEmail(event.target.value)} />
          </span>
        </label>
        <label className="auth-field">
          <span>Password</span>
          <span className="auth-input-wrap"><Lock size={16} aria-hidden="true" />
            <input type="password" autoComplete={signingIn ? 'current-password' : 'new-password'} required
              minLength={6} value={password} placeholder="At least 6 characters"
              disabled={auth.busy} onChange={(event) => setPassword(event.target.value)} />
          </span>
        </label>
        <button className="auth-submit" type="submit" disabled={auth.busy}>
          {auth.busy && <Loader2 className="auth-spinner" size={17} aria-hidden="true" />}
          {signingIn ? 'Sign in' : 'Create account'}
        </button>
        <button className="auth-switch" type="button" disabled={auth.busy}
          onClick={() => { setMode(signingIn ? 'signup' : 'signin'); setLocalError(''); auth.setNotice('') }}>
          {signingIn ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </button>
        <p className="auth-legal">Your account protects access to this workspace. Chat history is managed by Botpress in this browser and is not yet isolated between accounts.</p>
      </form>
    </div>
  )
}

function Mark({ className = '' }) {
  return <img className={`brand-mark ${className}`} src="/img/mark.png" alt="" width="256" height="256" draggable="false" />
}

function Welcome({ onPrompt, disabled }) {
  const [art, setArt] = useState(() => window.location.hostname.endsWith('.netlify.app') ? waveCdn : wave)
  return (
    <section className="welcome" aria-labelledby="welcome-title">
      <div className="welcome-art" aria-hidden="true">
        <img src={art} alt="" width="1440" height="810" onError={() => setArt(wave)} />
      </div>
      <div className="welcome-content">
        <div className="mark-orbit"><Mark className="welcome-mark" /></div>
        <h1 id="welcome-title">Welcome to <span>VYRON AI</span></h1>
        <p>Ask anything, explore ideas, or get things done.</p>
      </div>
      <div className="suggestions">
        <h2>Try a prompt</h2>
        <div className="prompt-grid grid grid-cols-2 gap-3">
          {suggestions.map(({ icon: Icon, title, description, prompt }) => (
            <button className="prompt-card" type="button" key={title} disabled={disabled} onClick={() => onPrompt(prompt)}>
              <span className="prompt-icon"><Icon size={18} strokeWidth={1.8} aria-hidden="true" /></span>
              <span className="prompt-copy"><strong>{title}</strong><small>{description}</small></span>
              <ArrowRight className="prompt-arrow" size={15} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

function conversationName(item) {
  return item.title || item.lastMessage?.preview || 'Conversation'
}

function ConversationList({ items, activeId, onSelect, disabled, full = false }) {
  return (
    <ul className={full ? 'full-history' : 'recent-list'}>
      {items.map((item) => {
        const updated = item.updatedAt && new Date(item.updatedAt)
        return (
          <li key={item.id}>
            <button type="button" title={conversationName(item)} className="conversation-link" disabled={disabled}
              aria-current={item.id === activeId ? 'true' : undefined} onClick={() => onSelect(item.id)}>
              <MessageSquare size={16} aria-hidden="true" />
              <span>{conversationName(item)}</span>
              {full && updated && !Number.isNaN(updated.valueOf()) && <time dateTime={updated.toISOString()}>{dateFormat.format(updated)}</time>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function HistoryPage({ chat, chatEnabled, online, onSelect }) {
  const [query, setQuery] = useState('')
  const items = chat.history.items.filter((item) => conversationName(item).toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <div className="subpage">
      <a className="back-link" href="#chat"><ChevronLeft size={17} aria-hidden="true" /> Back to chat</a>
      <h1>Chat history</h1>
      <p>Find and resume your conversations with VYRON AI.</p>
      <label className="history-search">
        <Search size={18} aria-hidden="true" />
        <span className="sr-only">Search conversations</span>
        <input type="search" value={query} placeholder="Search conversations" onChange={(event) => setQuery(event.target.value)} />
      </label>
      {chat.history.error && <p className="page-message" role="status">Could not load chat history. {online && <button className="text-action" type="button" onClick={chat.status === 'ready' ? chat.refreshHistory : chat.retry}>Try again</button>}</p>}
      {items.length > 0 ? (
        <ConversationList full items={items} activeId={chat.activeId} onSelect={onSelect} disabled={!chatEnabled} />
      ) : (
        <div className="history-placeholder" role="status">
          <History size={24} aria-hidden="true" />
          <p>{!online ? 'Connect to the internet to load history.' : chat.history.loading ? 'Loading conversations…' : chat.history.error ? 'Chat history is unavailable.' : query.trim() ? 'No matches found.' : 'No conversations yet.'}</p>
        </div>
      )}
    </div>
  )
}

function SettingsPage({ theme, changeTheme, install, installed, online, auth, userEmail }) {
  return (
    <div className="subpage">
      <a className="back-link" href="#chat"><ChevronLeft size={17} aria-hidden="true" /> Back to chat</a>
      <h1>Settings</h1>
      <section className="settings-block" aria-labelledby="appearance-heading">
        <h2 id="appearance-heading">Appearance</h2>
        <p>Choose a theme for this session.</p>
        <div className="theme-options" role="group" aria-label="App theme">
          {themeOptions.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" aria-pressed={theme === id} onClick={() => changeTheme(id)}>
              <Icon size={19} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      </section>
      <section className="settings-block settings-row" aria-labelledby="install-heading">
        <div><h2 id="install-heading">Install VYRON AI</h2><p>Open VYRON AI from your home screen or desktop.</p></div>
        <button className="control-button" type="button" onClick={install}><Download size={17} aria-hidden="true" /> {installed ? 'Install info' : 'Install app'}</button>
      </section>
      <section className="settings-block settings-row" aria-labelledby="connection-heading">
        <div><h2 id="connection-heading">Connection</h2><p>Botpress needs an internet connection to respond.</p></div>
        <ConnectionBadge online={online} />
      </section>
      <section className="settings-block settings-row" aria-labelledby="account-heading">
        <div><h2 id="account-heading">Account</h2><p>Signed in as {userEmail || 'unknown user'}.</p></div>
        <button className="control-button" type="button" disabled={auth.busy} onClick={auth.signOut}>
          <LogOut size={17} aria-hidden="true" /> Sign out
        </button>
      </section>
    </div>
  )
}

function ConnectionBadge({ online }) {
  const Icon = online ? Wifi : WifiOff
  return <span className={`connection-badge${online ? '' : ' offline'}`} role="status"><Icon size={15} aria-hidden="true" />{online ? 'Online' : 'Offline'}</span>
}

function InstallDialog({ installed, closeGuide }) {
  const dialog = useRef(null)
  useEffect(() => { dialog.current.showModal() }, [])
  return (
    <dialog ref={dialog} className="install-dialog" onClose={closeGuide} aria-labelledby="install-guide-title"
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current.close() }}>
      <div className="install-dialog-body">
        <button className="icon-button dialog-close" type="button" aria-label="Close install guide" onClick={() => dialog.current.close()}><X size={20} /></button>
        <Mark />
        <h2 id="install-guide-title">{installed ? 'VYRON AI is installed' : 'Install VYRON AI'}</h2>
        {installed ? <p>Look for VYRON AI on your home screen or in your apps.</p> : (
          <ol>
            <li><strong>iPhone or iPad</strong><span>Open this page in Safari. Tap Share, then Add to Home Screen.</span></li>
            <li><strong>Android</strong><span>Open the Chrome menu and look for Install app or Add to Home screen.</span></li>
            <li><strong>Desktop</strong><span>In Chrome or Edge, look for the install icon in the address bar or the install option in the browser menu.</span></li>
          </ol>
        )}
      </div>
    </dialog>
  )
}

function ConfigErrorScreen({ message }) {
  return (
    <div className="auth-screen">
      <div className="auth-card" role="alert">
        <Mark className="auth-mark" />
        <h1>VYRON AI needs setup</h1>
        <p className="auth-error">{message}</p>
        <p className="auth-legal">Configure the required public Supabase environment variables and restart the app.</p>
      </div>
    </div>
  )
}

function AuthenticatedWorkspace({ auth, theme, setTheme, resolvedTheme }) {
  const [page, setPage] = useState(currentPage)
  const [online, setOnline] = useState(() => navigator.onLine)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef(null)
  const closeButton = useRef(null)
  const desktop = useMediaQuery('(min-width: 761px)')
  const chat = useBotpress(resolvedTheme)
  const tasks = useTasks(auth.session.user?.id)
  const { install, installed, showGuide, closeGuide } = useInstall()
  const chatEnabled = online && chat.status === 'ready' && !chat.busy
  const activeTaskCount = tasks.counts.open + tasks.counts.in_progress

  useEffect(() => {
    const updateNetwork = () => setOnline(navigator.onLine)
    const updatePage = () => setPage(currentPage())
    window.addEventListener('online', updateNetwork)
    window.addEventListener('offline', updateNetwork)
    window.addEventListener('hashchange', updatePage)
    return () => {
      window.removeEventListener('online', updateNetwork)
      window.removeEventListener('offline', updateNetwork)
      window.removeEventListener('hashchange', updatePage)
    }
  }, [])

  useEffect(() => {
    if (page === 'history' && online) chat.refreshHistory()
  }, [page, online, chat.refreshHistory])

  useEffect(() => {
    if (page === 'tasks' && online) void tasks.refreshTasks()
  }, [page, online, tasks.refreshTasks])

  function closeMenu() {
    setMenuOpen(false)
    if (!desktop) menuButton.current?.focus()
  }

  useEffect(() => {
    if (desktop || !menuOpen) return
    closeButton.current?.focus()
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuButton.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [desktop, menuOpen])

  useEffect(() => {
    if (desktop) setMenuOpen(false)
  }, [desktop])

  function openConversation(id) {
    window.location.hash = 'chat'
    setPage('chat')
    closeMenu()
    window.requestAnimationFrame(() => { void chat.selectChat(id) })
  }

  const welcome = <Welcome onPrompt={chat.fillPrompt} disabled={!chatEnabled} />
  const startupError = chat.status === 'failed' || chat.status === 'unavailable'
  const connectionMessage = !online
    ? 'You’re offline. Reconnect to continue chatting.'
    : startupError ? 'VYRON AI couldn’t connect to Botpress.' : ''

  return (
    <div className="app-shell">
      <button type="button" className="mobile-scrim" tabIndex={-1} aria-label="Close navigation" hidden={desktop || !menuOpen} onClick={closeMenu} />
      <aside className="sidebar flex flex-col" id="app-navigation" aria-label="Workspace navigation" data-open={menuOpen}>
        <div className="sidebar-brand">
          <a href="#chat" className="brand-link" onClick={closeMenu}><Mark /><span>VYRON <b>AI</b></span></a>
          <button ref={closeButton} type="button" className="icon-button mobile-close" aria-label="Close navigation" onClick={closeMenu}><X size={20} /></button>
        </div>
        <button className="new-chat" type="button" disabled={!chatEnabled} onClick={() => openConversation()}>
          <Plus size={19} strokeWidth={2} aria-hidden="true" /><span>New chat</span>
        </button>
        <a className="sidebar-link sidebar-tasks-link" aria-current={page === 'tasks' ? 'page' : undefined} href="#tasks" onClick={closeMenu}>
          <ListTodo size={18} aria-hidden="true" />
          <span>Tasks</span>
          {activeTaskCount > 0 && <span className="sidebar-count">{activeTaskCount}</span>}
        </a>
        <nav className="sidebar-history" aria-label="Chat history">
          <a className="sidebar-history-title" aria-current={page === 'history' ? 'page' : undefined} href="#history" onClick={closeMenu}>
            <span><History size={16} aria-hidden="true" /> Chat history</span><ArrowRight size={14} aria-hidden="true" />
          </a>
          {chat.history.items.length > 0 ? (
            <ConversationList items={chat.history.items.slice(0, 6)} activeId={chat.activeId} onSelect={openConversation} disabled={!chatEnabled} />
          ) : (
            <div className="history-empty">
              <MessageSquare size={17} aria-hidden="true" />
              <span>{!online ? 'History is offline' : chat.history.loading ? 'Loading chats…' : chat.history.error ? 'History unavailable' : 'No conversations yet'}</span>
            </div>
          )}
        </nav>
        <div className="sidebar-bottom">
          <a className="sidebar-link" aria-current={page === 'settings' ? 'page' : undefined} href="#settings" onClick={closeMenu}><Settings size={19} aria-hidden="true" /> Settings</a>
          <button className="install-card" type="button" onClick={() => { closeMenu(); void install() }}>
            <span className="install-icon"><ArrowDownToLine size={19} aria-hidden="true" /></span>
            <span className="install-copy"><strong>{installed ? 'App installed' : 'Install app'}</strong><small>{installed ? 'Open from your device' : 'Add to your device'}</small></span>
            <ArrowRight size={14} className="install-arrow" aria-hidden="true" />
          </button>
        </div>
      </aside>

      <main className="workspace" inert={!desktop && menuOpen ? true : undefined}>
        <header className="topbar">
          <div className="topbar-leading">
            <button ref={menuButton} type="button" className="icon-button mobile-toggle" aria-label="Open navigation" aria-controls="app-navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu size={21} /></button>
            {page === 'chat' ? <MessageSquarePlus size={19} className="page-icon" aria-hidden="true" /> : page === 'tasks' ? <ListTodo size={19} className="page-icon" aria-hidden="true" /> : page === 'history' ? <History size={19} className="page-icon" aria-hidden="true" /> : <Settings size={19} className="page-icon" aria-hidden="true" />}
            <span>{page === 'chat' ? 'Chat' : page === 'tasks' ? 'Tasks' : page === 'history' ? 'Chat history' : 'Settings'}</span>
          </div>
          <ConnectionBadge online={online} />
        </header>

        <section className="chat-stage" aria-label="Chat workspace" hidden={page !== 'chat'}>
          {connectionMessage && (
            <div className="connection-banner" role="status"><span>{connectionMessage}</span>{startupError && online && <button className="text-action" type="button" onClick={chat.retry}>Retry</button>}</div>
          )}
          {chat.chatError && <div className="connection-banner" role="alert">{chat.chatError}</div>}
          {!chat.welcomeHost && (
            <div className="initial-chat">
              <div className="initial-viewport">{welcome}</div>
              <div className="initial-dock">
                <div className="initial-composer" role="status">
                  <span>{!online ? 'Message VYRON AI when you’re back online' : startupError ? 'Chat is temporarily unavailable' : 'Connecting to VYRON AI…'}</span>
                  <span className="initial-send"><ArrowUp size={20} aria-hidden="true" /></span>
                </div>
              </div>
            </div>
          )}
          <div className="botpress-target" ref={chat.target} hidden={!chat.welcomeHost} />
          {chat.welcomeHost && createPortal(welcome, chat.welcomeHost)}
          <p className="chat-note">VYRON AI can make mistakes. Double-check important information.</p>
        </section>

        {page === 'tasks' && <TasksPage tasks={tasks} online={online} />}
        {page === 'history' && <HistoryPage chat={chat} chatEnabled={chatEnabled} online={online} onSelect={openConversation} />}
        {page === 'settings' && <SettingsPage theme={theme} changeTheme={setTheme} install={install} installed={installed} online={online} auth={auth} userEmail={auth.session?.user?.email} />}
      </main>
      {showGuide && <InstallDialog installed={installed} closeGuide={closeGuide} />}
    </div>
  )
}

export default function App() {
  const auth = useAuth()
  const [authMode, setAuthMode] = useState('signin')
  const [theme, setTheme] = useState('dark')
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.content = resolvedTheme === 'dark' ? '#080d16' : '#eff5fb'
  }, [resolvedTheme])

  if (!auth.configured) {
    return <ConfigErrorScreen message={auth.authError} />
  }
  if (auth.loading) {
    return (
      <div className="auth-screen" role="status" aria-label="Loading VYRON AI">
        <Loader2 className="auth-spinner" size={28} aria-hidden="true" />
      </div>
    )
  }
  if (!auth.session) {
    return <AuthScreen auth={auth} mode={authMode} setMode={setAuthMode} />
  }

  return (
    <AuthenticatedWorkspace
      key={auth.session.user?.id || 'authenticated'}
      auth={auth}
      theme={theme}
      setTheme={setTheme}
      resolvedTheme={resolvedTheme}
    />
  )
}
