import { GoogleSignInButton } from './googleSignIn'
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Check, ExternalLink, LogOut, Mail, Phone, RefreshCw, Ship, User } from 'lucide-react'
import { BottomSheet } from './AppExtras'
import type { Lang } from './i18n'
import { useApp } from './i18n'
import {
  getMyAvatar,
  getMyProfile,
  onSessionChange,
  preparePhoto,
  readSession,
  saveMyProfile,
  signInWithGoogle,
  signOut,
  uploadAvatar,
  useGoogleAvatar,
} from './supabase'
import type { Session } from './supabase'

/** Endereço do site oficial (troque aqui quando o domínio próprio estiver ativo) */
export const SITE_URL = 'https://royalmarineubatuba.com.br'

type Texts = {
  title: string
  signInIntro: string
  signIn: string
  loadError: string
  noName: string
  readonlyNote: string
  phone: string
  required: string
  optional: string
  boatType: string
  boatTypePh: string
  boatName: string
  privacy: string
  saved: string
  saveError: string
  saving: string
  save: string
  signOut: string
  visitSite: string
  nameNote: string
  profileWarn: string
  noPhone: string
  noBoat: string
  hasBoat: string
  yes: string
  no: string
  kindPh: string
  kinds: string[]
  chooseFromGallery: string
  useGooglePhoto: string
  sending: string
  photoError: string
  likeLabel: string
  unlikeLabel: string
}

const TEXTS: Record<Lang, Texts> = {
  'pt-BR': {
    title: 'Meu perfil',
    signInIntro: 'Entre com sua conta Google para cadastrar seu perfil e publicar fotos no Mural.',
    signIn: 'Entrar com Google',
    loadError: 'Não consegui carregar seu perfil. Tente de novo.',
    noName: 'Sem nome',
    readonlyNote: 'Nome e e-mail vêm da sua conta Google e não podem ser alterados aqui.',
    phone: 'Telefone (WhatsApp)',
    required: 'obrigatório',
    optional: 'opcional',
    boatType: 'Tipo de embarcação',
    boatTypePh: 'Lancha, veleiro, jet ski...',
    boatName: 'Nome da embarcação',
    privacy: 'Só você e a equipe da Royal Marine veem essas informações. No feed aparecem apenas o seu nome e o local da foto.',
    saved: 'Perfil salvo.',
    saveError: 'Não consegui salvar. Confira os dados e tente de novo.',
    saving: 'Salvando...',
    save: 'Salvar perfil',
    signOut: 'Sair da conta',
    visitSite: 'Visitar o site oficial',
    nameNote: 'Nome da sua conta Google. Não pode ser alterado.',
    profileWarn: 'Antes de publicar, complete seu telefone no seu perfil (ícone de pessoa, no topo).',
    hasBoat: 'Você tem embarcação?',
    yes: 'Sim',
    no: 'Não',
    kindPh: 'Escolha o tipo',
    kinds: ['Lancha', 'Veleiro', 'Jet ski', 'Caiaque ou remo', 'Outro'],
    chooseFromGallery: 'Escolher foto da galeria',
    useGooglePhoto: 'Usar foto do Google',
    sending: 'Enviando foto...',
    photoError: 'Não consegui trocar a foto. Tente de novo.',
    likeLabel: 'Curtir',
    unlikeLabel: 'Descurtir',
    noPhone: 'sem telefone',
    noBoat: 'sem embarcação',
  },
  en: {
    title: 'My profile',
    signInIntro: 'Sign in with your Google account to set up your profile and post photos to the Mural.',
    signIn: 'Sign in with Google',
    loadError: "I couldn't load your profile. Please try again.",
    noName: 'No name',
    readonlyNote: "Name and email come from your Google account and can't be changed here.",
    phone: 'Phone (WhatsApp)',
    required: 'required',
    optional: 'optional',
    boatType: 'Boat type',
    boatTypePh: 'Motorboat, sailboat, jet ski...',
    boatName: 'Boat name',
    privacy: "Only you and the Royal Marine team can see this information. The feed only shows your name and the photo's location.",
    saved: 'Profile saved.',
    saveError: "I couldn't save. Check the details and try again.",
    saving: 'Saving...',
    save: 'Save profile',
    signOut: 'Sign out',
    visitSite: 'Visit the official website',
    nameNote: "Name from your Google account. It can't be changed.",
    profileWarn: 'Before posting, add your phone number in your profile (person icon at the top).',
    hasBoat: 'Do you have a boat?',
    yes: 'Yes',
    no: 'No',
    kindPh: 'Choose the type',
    kinds: ['Motorboat', 'Sailboat', 'Jet ski', 'Kayak or rowboat', 'Other'],
    chooseFromGallery: 'Choose photo from gallery',
    useGooglePhoto: 'Use Google photo',
    sending: 'Sending photo...',
    photoError: 'I couldn’t change the photo. Please try again.',
    likeLabel: 'Like',
    unlikeLabel: 'Unlike',
    noPhone: 'no phone',
    noBoat: 'no boat',
  },
  es: {
    title: 'Mi perfil',
    signInIntro: 'Inicia sesión con tu cuenta de Google para crear tu perfil y publicar fotos en el Mural.',
    signIn: 'Iniciar sesión con Google',
    loadError: 'No pude cargar tu perfil. Inténtalo de nuevo.',
    noName: 'Sin nombre',
    readonlyNote: 'El nombre y el correo vienen de tu cuenta de Google y no se pueden cambiar aquí.',
    phone: 'Teléfono (WhatsApp)',
    required: 'obligatorio',
    optional: 'opcional',
    boatType: 'Tipo de embarcación',
    boatTypePh: 'Lancha, velero, moto acuática...',
    boatName: 'Nombre de la embarcación',
    privacy: 'Solo tú y el equipo de Royal Marine ven esta información. En el feed solo aparecen tu nombre y el lugar de la foto.',
    saved: 'Perfil guardado.',
    saveError: 'No pude guardar. Revisa los datos e inténtalo de nuevo.',
    saving: 'Guardando...',
    save: 'Guardar perfil',
    signOut: 'Cerrar sesión',
    visitSite: 'Visitar el sitio oficial',
    nameNote: 'Nombre de tu cuenta de Google. No se puede cambiar.',
    profileWarn: 'Antes de publicar, completa tu teléfono en tu perfil (icono de persona, arriba).',
    hasBoat: '¿Tienes embarcación?',
    yes: 'Sí',
    no: 'No',
    kindPh: 'Elige el tipo',
    kinds: ['Lancha', 'Velero', 'Moto acuática', 'Kayak o remo', 'Otro'],
    chooseFromGallery: 'Elegir foto de la galería',
    useGooglePhoto: 'Usar foto de Google',
    sending: 'Enviando foto...',
    photoError: 'No pude cambiar la foto. Inténtalo de nuevo.',
    likeLabel: 'Me gusta',
    unlikeLabel: 'Quitar me gusta',
    noPhone: 'sin teléfono',
    noBoat: 'sin embarcación',
  },
  fr: {
    title: 'Mon profil',
    signInIntro: 'Connectez-vous avec votre compte Google pour créer votre profil et publier des photos sur le Mural.',
    signIn: 'Se connecter avec Google',
    loadError: "Je n'ai pas pu charger votre profil. Réessayez.",
    noName: 'Sans nom',
    readonlyNote: "Le nom et l'e-mail viennent de votre compte Google et ne peuvent pas être modifiés ici.",
    phone: 'Téléphone (WhatsApp)',
    required: 'obligatoire',
    optional: 'facultatif',
    boatType: 'Type de bateau',
    boatTypePh: 'Vedette, voilier, jet ski...',
    boatName: 'Nom du bateau',
    privacy: "Seuls vous et l'équipe Royal Marine voyez ces informations. Le fil n'affiche que votre nom et le lieu de la photo.",
    saved: 'Profil enregistré.',
    saveError: "Échec de l'enregistrement. Vérifiez les informations et réessayez.",
    saving: 'Enregistrement...',
    save: 'Enregistrer le profil',
    signOut: 'Se déconnecter',
    visitSite: 'Visiter le site officiel',
    nameNote: 'Nom de votre compte Google. Il ne peut pas être modifié.',
    profileWarn: 'Avant de publier, renseignez votre téléphone dans votre profil (icône personne, en haut).',
    hasBoat: 'Avez-vous un bateau ?',
    yes: 'Oui',
    no: 'Non',
    kindPh: 'Choisissez le type',
    kinds: ['Vedette', 'Voilier', 'Jet ski', 'Kayak ou aviron', 'Autre'],
    chooseFromGallery: 'Choisir une photo dans la galerie',
    useGooglePhoto: 'Utiliser la photo Google',
    sending: 'Envoi de la photo...',
    photoError: 'Je n’ai pas pu changer la photo. Réessayez.',
    likeLabel: 'J’aime',
    unlikeLabel: 'Je n’aime plus',
    noPhone: 'sans téléphone',
    noBoat: 'sans bateau',
  },
  'pt-PT': {
    title: 'O meu perfil',
    signInIntro: 'Inicie sessão com a sua conta Google para criar o seu perfil e publicar fotos no Mural.',
    signIn: 'Iniciar sessão com Google',
    loadError: 'Não consegui carregar o seu perfil. Tente novamente.',
    noName: 'Sem nome',
    readonlyNote: 'O nome e o e-mail vêm da sua conta Google e não podem ser alterados aqui.',
    phone: 'Telefone (WhatsApp)',
    required: 'obrigatório',
    optional: 'opcional',
    boatType: 'Tipo de embarcação',
    boatTypePh: 'Lancha, veleiro, jet ski...',
    boatName: 'Nome da embarcação',
    privacy: 'Só você e a equipa Royal Marine veem estas informações. No feed aparecem apenas o seu nome e o local da foto.',
    saved: 'Perfil guardado.',
    saveError: 'Não consegui guardar. Verifique os dados e tente novamente.',
    saving: 'A guardar...',
    save: 'Guardar perfil',
    signOut: 'Terminar sessão',
    visitSite: 'Visitar o site oficial',
    nameNote: 'Nome da sua conta Google. Não pode ser alterado.',
    profileWarn: 'Antes de publicar, indique o seu telefone no seu perfil (ícone de pessoa, no topo).',
    hasBoat: 'Tem embarcação?',
    yes: 'Sim',
    no: 'Não',
    kindPh: 'Escolha o tipo',
    kinds: ['Lancha', 'Veleiro', 'Jet ski', 'Caiaque ou remo', 'Outro'],
    chooseFromGallery: 'Escolher foto da galeria',
    useGooglePhoto: 'Usar foto do Google',
    sending: 'A enviar foto...',
    photoError: 'Não consegui trocar a foto. Tente novamente.',
    likeLabel: 'Gostar',
    unlikeLabel: 'Deixar de gostar',
    noPhone: 'sem telefone',
    noBoat: 'sem embarcação',
  },
}

/** Valores gravados no banco (sempre em português, para a equipe ler igual em qualquer idioma) */
export const PT_KINDS = ['Lancha', 'Veleiro', 'Jet ski', 'Caiaque ou remo', 'Outro']

/** Textos do perfil e do Mural no idioma escolhido no app */
export function profileText(lang: Lang): Texts {
  return TEXTS[lang] ?? TEXTS['pt-BR']
}

/** Foto de perfil da pessoa conectada: a escolhida, ou a da conta Google. Sem foto, devolve null. */
export function useMyAvatar(): string | null {
  const [userId, setUserId] = useState<string | undefined>(() => readSession()?.user.id)
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => onSessionChange(() => setUserId(readSession()?.user.id)), [])

  useEffect(() => {
    let vivo = true
    const carregar = () => {
      const googleFoto = readSession()?.user.avatar ?? null
      if (!userId) {
        setUrl(null)
        return
      }
      getMyAvatar()
        .then((a) => {
          if (vivo) setUrl(a?.url ?? googleFoto)
        })
        .catch(() => {
          if (vivo) setUrl(googleFoto)
        })
    }
    carregar()
    window.addEventListener('rm-avatar', carregar)
    return () => {
      vivo = false
      window.removeEventListener('rm-avatar', carregar)
    }
  }, [userId])

  return url
}

/** Perfil da pessoa: nome e e-mail vêm do Google (só leitura); telefone e embarcação ela preenche */
export function ProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lang } = useApp()
  const tx = profileText(lang)
  const [session, setSession] = useState<Session | null>(readSession)
  const [telefone, setTelefone] = useState('')
  const [temBarco, setTemBarco] = useState<boolean | null>(null)
  const [tipo, setTipo] = useState('')
  const [nomeBarco, setNomeBarco] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [salvo, setSalvo] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [fotoUrl, setFotoUrl] = useState<string | null>(null)
  const [enviandoFoto, setEnviandoFoto] = useState(false)
  const [avisoFoto, setAvisoFoto] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => onSessionChange(() => setSession(readSession())), [])

  const userId = session?.user.id

  useEffect(() => {
    if (!open || !userId) return
    getMyAvatar()
      .then((a) => setFotoUrl(a?.url ?? session?.user.avatar ?? null))
      .catch(() => setFotoUrl(session?.user.avatar ?? null))
    // só recarrega ao abrir ou trocar de conta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, userId])

  useEffect(() => {
    if (!open || !userId) return
    setCarregando(true)
    setAviso(null)
    setSalvo(false)
    getMyProfile()
      .then((p) => {
        setTelefone(p?.telefone ?? '')
        setTipo(p?.tipo_embarcacao ?? '')
        setNomeBarco(p?.nome_embarcacao ?? '')
        setTemBarco(p?.tipo_embarcacao || p?.nome_embarcacao ? true : p ? false : null)
      })
      .catch(() => setAviso(tx.loadError))
      .finally(() => setCarregando(false))
    // tx muda só com o idioma; não recarrega o perfil por isso
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, userId])

  const avisarFoto = () => window.dispatchEvent(new Event('rm-avatar'))

  const escolherFoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setEnviandoFoto(true)
    setAvisoFoto(null)
    try {
      const blob = await preparePhoto(file)
      const url = await uploadAvatar(blob)
      setFotoUrl(url)
      avisarFoto()
    } catch (err) {
      const detalhe = err instanceof Error && err.message ? ` (${err.message.slice(0, 160)})` : ''
      setAvisoFoto(tx.photoError + detalhe)
    } finally {
      setEnviandoFoto(false)
    }
  }

  const usarGoogle = async () => {
    setEnviandoFoto(true)
    setAvisoFoto(null)
    try {
      await useGoogleAvatar()
      setFotoUrl(session?.user.avatar ?? null)
      avisarFoto()
    } catch (err) {
      const detalhe = err instanceof Error && err.message ? ` (${err.message.slice(0, 160)})` : ''
      setAvisoFoto(tx.photoError + detalhe)
    } finally {
      setEnviandoFoto(false)
    }
  }

  const digitos = telefone.replace(/\D/g, '').length
  const barcoOk = temBarco !== true || nomeBarco.trim().length >= 2
  const podeSalvar = Boolean(session) && digitos >= 8 && temBarco !== null && barcoOk && !salvando && !carregando

  const salvar = async () => {
    if (!podeSalvar) return
    setSalvando(true)
    setAviso(null)
    try {
      await saveMyProfile({
        telefone: telefone.trim(),
        tipo_embarcacao: temBarco ? tipo.trim() : '',
        nome_embarcacao: temBarco ? nomeBarco.trim() : '',
      })
      setSalvo(true)
    } catch (e) {
      const detalhe = e instanceof Error && e.message ? ` (${e.message.slice(0, 160)})` : ''
      setAviso(tx.saveError + detalhe)
    } finally {
      setSalvando(false)
    }
  }

  const campo =
    'mt-1 w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm font-normal text-white outline-none placeholder:text-white/35 focus:border-teal'

  return (
    <BottomSheet open={open} onClose={onClose} title={tx.title} labelId="meu-perfil">
      {!session ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-white/80">{tx.signInIntro}</p>
          <GoogleSignInButton
            lang={lang}
            fallback={
              <button
                type="button"
                onClick={signInWithGoogle}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-semibold text-navy shadow"
              >
                {tx.signIn}
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="space-y-2 rounded-2xl bg-white/[0.06] p-3">
            <p className="flex items-center gap-2 text-sm text-white">
              <User size={15} className="shrink-0 text-teal" aria-hidden="true" />
              <span className="truncate">{session.user.name || tx.noName}</span>
            </p>
            <p className="flex items-center gap-2 text-sm text-white/80">
              <Mail size={15} className="shrink-0 text-teal" aria-hidden="true" />
              <span className="truncate">{session.user.email}</span>
            </p>
            <p className="text-[11px] leading-relaxed text-white/55">{tx.readonlyNote}</p>
          </div>

          <div className="flex items-center gap-4">
            <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/10">
              {fotoUrl ? (
                <img src={fotoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <User size={34} className="text-white/70" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <button
                type="button"
                disabled={enviandoFoto}
                onClick={() => fileRef.current?.click()}
                className="w-full rounded-full bg-white/10 py-2 text-xs font-semibold text-white hover:bg-white/15 disabled:opacity-50"
              >
                {enviandoFoto ? tx.sending : tx.chooseFromGallery}
              </button>
              {session.user.avatar ? (
                <button
                  type="button"
                  disabled={enviandoFoto}
                  onClick={usarGoogle}
                  className="w-full rounded-full border border-white/15 py-2 text-xs text-white/85 hover:bg-white/10 disabled:opacity-50"
                >
                  {tx.useGooglePhoto}
                </button>
              ) : null}
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={escolherFoto} />
          </div>
          {avisoFoto ? <p className="rounded-xl bg-amber-400/15 p-3 text-xs text-amber-100">{avisoFoto}</p> : null}

          <label className="block text-xs font-semibold text-white/80">
            {tx.phone} <span className="font-normal text-white/50">{tx.required}</span>
            <span className="relative block">
              <Phone size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40" aria-hidden="true" />
              <input
                type="tel"
                inputMode="tel"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value.slice(0, 20))}
                placeholder="(12) 99999-9999"
                disabled={carregando}
                className={`${campo} pl-9`}
              />
            </span>
          </label>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-white/80">{tx.hasBoat}</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { valor: true, texto: tx.yes },
                { valor: false, texto: tx.no },
              ].map((op) => (
                <button
                  key={String(op.valor)}
                  type="button"
                  disabled={carregando}
                  onClick={() => setTemBarco(op.valor)}
                  aria-pressed={temBarco === op.valor}
                  className={`rounded-full border py-2.5 text-sm font-medium transition ${
                    temBarco === op.valor
                      ? 'border-teal bg-teal text-navy-dark'
                      : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
                  }`}
                >
                  {op.texto}
                </button>
              ))}
            </div>
          </div>

          {temBarco === true ? (
            <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
              <label className="block text-xs font-semibold text-white/80">
                {tx.boatType} <span className="font-normal text-white/50">{tx.optional}</span>
                <span className="relative block">
                  <Ship size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40" aria-hidden="true" />
                  <select
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value)}
                    disabled={carregando}
                    className={`${campo} appearance-none pl-9`}
                  >
                    <option value="">{tx.kindPh}</option>
                    {PT_KINDS.map((valor, i) => (
                      <option key={valor} value={valor} className="bg-navy-dark">
                        {tx.kinds[i]}
                      </option>
                    ))}
                  </select>
                </span>
              </label>

              <label className="block text-xs font-semibold text-white/80">
                {tx.boatName} <span className="font-normal text-white/50">{tx.required}</span>
                <input
                  value={nomeBarco}
                  onChange={(e) => setNomeBarco(e.target.value.slice(0, 60))}
                  disabled={carregando}
                  className={campo}
                />
              </label>
            </div>
          ) : null}

          <p className="text-[11px] leading-relaxed text-white/55">{tx.privacy}</p>

          {aviso ? <p className="rounded-xl bg-amber-400/15 p-3 text-xs text-amber-100">{aviso}</p> : null}
          {salvo ? (
            <p className="flex items-center gap-1.5 rounded-xl bg-teal/15 p-3 text-xs text-teal">
              <Check size={14} aria-hidden="true" /> {tx.saved}
            </p>
          ) : null}

          <button
            type="button"
            onClick={salvar}
            disabled={!podeSalvar}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#e2bd45] py-3.5 text-sm font-semibold text-navy-dark transition disabled:opacity-40"
          >
            {salvando ? <RefreshCw size={16} className="animate-spin" aria-hidden="true" /> : null}
            {salvando ? tx.saving : tx.save}
          </button>

          <a
            href={`${SITE_URL}/?site=1`}
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-full border border-white/15 py-3 text-sm text-white/85 hover:bg-white/10"
          >
            <ExternalLink size={14} aria-hidden="true" /> {tx.visitSite}
          </a>

          <button
            type="button"
            onClick={() => {
              signOut()
              onClose()
            }}
            className="flex w-full items-center justify-center gap-2 py-2 text-xs text-white/60 hover:text-white"
          >
            <LogOut size={13} aria-hidden="true" /> {tx.signOut}
          </button>
        </div>
      )}
    </BottomSheet>
  )
}
