import { Anchor, CloudSun, Info, LifeBuoy, MessageCircle, Mountain, Newspaper, Waves } from 'lucide-react'
import type { ContactInfo, MenuItem, Stat } from '../types'

export const menuItems: MenuItem[] = [
  { label: 'Página Inicial', path: '/', icon: Anchor },
  { label: 'Previsão do Tempo', path: '/newpage', icon: CloudSun },
  { label: 'Tábua de Maré', path: '/tabua-de-mare', icon: Waves },
  { label: 'Cuidados a Bordo', path: '/cuidados-a-bordo', icon: LifeBuoy },
  { label: 'Sobre nós', path: '/about-us', icon: Info },
  { label: 'Nosso Blog', path: '/news', icon: Newspaper },
  { label: 'Contato', path: '/contact', icon: MessageCircle },
  { label: 'Sobre Ubatuba', path: '/newpage1', icon: Mountain },
]

export const contact: ContactInfo = {
  name: 'ROYAL MARINE - GARAGEM NÁUTICA',
  tagline: 'O lugar mais seguro para a sua embarcação em Ubatuba!',
  addresses: [
    {
      label: 'Recepção',
      street: 'Rua Marginal, 181',
      district: 'Saco da Ribeira',
      city: 'Ubatuba - SP',
      cep: '11685-702',
    },
    {
      label: 'Garagem',
      street: 'Rua Codó, 96',
      district: 'Saco da Ribeira',
      city: 'Ubatuba - SP',
      cep: '11680-000',
    },
  ],
  // Os dois números aparecem só na bolha do WhatsApp (canto da tela)
  phones: [
    { display: '(12) 99248-6817', whatsappNumber: '5512992486817' },
    { display: '(12) 99775-7520', whatsappNumber: '5512997757520' },
  ],
  // Número de orçamento e visita: é o único que aparece no resto do site
  quotePhone: { display: '(12) 99775-7520', whatsappNumber: '5512997757520' },
  email: 'contatoroyalmarine@gmail.com',
  instagram: 'https://www.instagram.com/royalmarineubatuba',
}

export const stats: Stat[] = [
  { value: 10000, suffix: 'm²', label: 'Espaço amplo e coberto' },
  { value: 150, label: 'Vagas Náuticas' },
  { value: 12, label: 'Consultores para te atender' },
  { value: 20, label: 'Anos de experiência' },
]

export const aboutFooter =
  'O lugar mais seguro para a sua embarcação em Ubatuba, com 10.000m² de vagas cobertas para até 150 embarcações, vestiários, sistema de alarme e monitoramento 24h da sua embarcação.'

export const images = {
  galpaoInterior: '/images/galpao-interior.webp',
  galpaoFachada: '/images/galpao-fachada.webp',
  /** Versões menores das fotos da garagem, para celular */
  galpaoInteriorSmall: '/images/galpao-interior-640.webp',
  galpaoFachadaSmall: '/images/galpao-fachada-400.webp',
  ubatubaOndas: '/images/ubatuba-ondas.webp',
  /** Versão menor da foto de abertura, para celular */
  ubatubaOndasMobile: '/images/ubatuba-ondas-900.webp',
  ubatubaPraia: '/images/ubatuba-praia.webp',
  ubatubaEnseada: '/images/ubatuba-enseada.webp',
  ubatubaBaia: '/images/ubatuba-baia.webp',
  ubatubaSurf: '/images/ubatuba-surf.webp',
  ubatubaCantinho: '/images/ubatuba-cantinho.webp',
  ubatubaCaverna: '/images/ubatuba-caverna.webp',
  ubatubaGaivotas: '/images/ubatuba-gaivotas.webp',
  ubatubaPlaca: '/images/ubatuba-placa.webp',
  /** Foto de @amirimagens: coloque o arquivo em public/images/ubatuba-baleia-jubarte.webp */
  ubatubaBaleia: '/images/ubatuba-baleia-jubarte.webp',
}
