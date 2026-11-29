import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { signInWithGoogle, signInWithIdToken } from './supabase'

/**
 * Botão "Entrar com Google" do próprio Google, dentro do app.
 * A janela do Google aparece por cima do app e mostra "royalmarineubatuba.com.br",
 * sem abrir a "mini tela de navegador" (funciona também no iPhone).
 *
 * Precisa da variável VITE_GOOGLE_CLIENT_ID (o "ID do cliente" do Google Cloud).
 * Sem ela, ou se o Google não carregar, volta para o login antigo (por redirecionamento).
 */

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {}
export const GOOGLE_CLIENT_ID = env.VITE_GOOGLE_CLIENT_ID ?? ''

interface GoogleId {
  initialize: (options: Record<string, unknown>) => void
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void
  prompt: (listener?: (n: { isNotDisplayed?: () => boolean; isSkippedMoment?: () => boolean }) => void) => void
  cancel: () => void
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleId } }
  }
}

let loading: Promise<GoogleId> | null = null

function loadGoogle(): Promise<GoogleId> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id)
  if (loading) return loading
  loading = new Promise<GoogleId>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error('gsi')))
    script.onerror = () => {
      loading = null
      reject(new Error('gsi'))
    }
    document.head.appendChild(script)
  })
  return loading
}

/** Código aleatório (nonce): o original vai para o Supabase, a versão embaralhada (SHA-256) vai para o Google */
async function makeNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  const raw = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  const hashed = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  return { raw, hashed }
}

type Listener = (error: boolean) => void
let onResult: Listener | null = null

/** Prepara o Google com um código novo a cada tentativa */
async function setup(): Promise<GoogleId> {
  const gid = await loadGoogle()
  const nonce = await makeNonce()
  gid.initialize({
    client_id: GOOGLE_CLIENT_ID,
    nonce: nonce.hashed,
    ux_mode: 'popup',
    itp_support: true,
    use_fedcm_for_prompt: true,
    use_fedcm_for_button: true,
    callback: async (response: { credential?: string }) => {
      try {
        if (!response.credential) throw new Error('sem credencial')
        await signInWithIdToken(response.credential, nonce.raw)
        onResult?.(false)
      } catch {
        onResult?.(true)
      }
    },
  })
  return gid
}

/**
 * Pede login quando a pessoa tenta curtir ou denunciar sem estar conectada.
 * Mostra a janelinha do Google; se ela não puder aparecer, usa o login antigo.
 */
export async function requestGoogleSignIn() {
  if (!GOOGLE_CLIENT_ID) {
    signInWithGoogle()
    return
  }
  try {
    const gid = await setup()
    gid.prompt((n) => {
      if (n.isNotDisplayed?.() || n.isSkippedMoment?.()) signInWithGoogle()
    })
  } catch {
    signInWithGoogle()
  }
}

const LOCALES: Record<string, string> = { 'pt-BR': 'pt-BR', 'pt-PT': 'pt-PT', en: 'en', es: 'es', fr: 'fr' }

interface GoogleButtonProps {
  lang: string
  /** Botão antigo (aparece se o Google não carregar) */
  fallback: ReactNode
  onError?: () => void
}

/** Botão oficial do Google. Se não der para usar, mostra o botão antigo. */
export function GoogleSignInButton({ lang, fallback, onError }: GoogleButtonProps) {
  const box = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(!GOOGLE_CLIENT_ID)
  const errorRef = useRef(onError)
  errorRef.current = onError

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return
    let alive = true
    onResult = (error) => {
      if (error) errorRef.current?.()
    }
    setup()
      .then((gid) => {
        if (!alive || !box.current) return
        box.current.innerHTML = ''
        gid.renderButton(box.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          logo_alignment: 'center',
          locale: LOCALES[lang] ?? 'pt-BR',
          width: Math.min(400, Math.max(220, box.current.clientWidth)),
        })
      })
      .catch(() => {
        if (alive) setFailed(true)
      })
    return () => {
      alive = false
    }
  }, [lang])

  if (failed) return <>{fallback}</>
  return <div ref={box} className="flex min-h-[44px] w-full justify-center" />
}
