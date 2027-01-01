import { useEffect, useState } from 'react'

function isInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
}

export function useInstall() {
  const [prompt, setPrompt] = useState(null)
  const [installed, setInstalled] = useState(isInstalled)
  const [showGuide, setShowGuide] = useState(false)

  useEffect(() => {
    const onPrompt = (event) => {
      event.preventDefault()
      setPrompt(event)
    }
    const onInstalled = () => {
      setInstalled(true)
      setPrompt(null)
      setShowGuide(false)
    }
    const display = window.matchMedia('(display-mode: standalone)')
    const updateDisplay = () => setInstalled(isInstalled())
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    display.addEventListener('change', updateDisplay)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
      display.removeEventListener('change', updateDisplay)
    }
  }, [])

  async function install() {
    if (installed || !prompt) {
      setShowGuide(true)
      return
    }
    setPrompt(null)
    try {
      await prompt.prompt()
    } catch {
      setShowGuide(true)
    }
  }

  return { install, installed, showGuide, closeGuide: () => setShowGuide(false) }
}
