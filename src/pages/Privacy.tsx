import { Mail, MessageCircle } from 'lucide-react'
import PageHero from '../components/PageHero'
import Reveal from '../components/Reveal'
import { contact, images } from '../data/site'

/** Se quiser mostrar o CNPJ na política, escreva aqui, por exemplo: '00.000.000/0001-00'. Vazio = não aparece. */
const cnpj: string = ''

const updatedAt = '29 de novembro de 2026'

interface PolicySection {
  title: string
  paragraphs?: string[]
  bullets?: string[]
}

const sections: PolicySection[] = [
  {
    title: '1. Quem somos',
    paragraphs: [
      'Este site é da Royal Marine - Garagem Náutica, localizada na Rua Marginal, 181, Saco da Ribeira, Ubatuba - SP, CEP 11685-702. Somos responsáveis pelo cuidado com os dados pessoais que você nos enviar, de acordo com a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018).',
    ],
  },
  {
    title: '2. Quais dados coletamos',
    paragraphs: [
      'No site, coletamos apenas o que você mesmo digita no formulário da página Contato (ou nos envia por WhatsApp e e-mail). Os dados do Mural do app estão explicados no item 8.',
    ],
    bullets: [
      'nome, e-mail e telefone;',
      'nome e tamanho da sua embarcação;',
      'o que você procura (garagem náutica ou embarcação);',
      'como conheceu a Royal Marine e, se foi por indicação, o nome de quem indicou (opcional);',
      'a mensagem que você escrever.',
    ],
  },
  {
    title: '3. Como o formulário funciona',
    paragraphs: [
      'Este site não tem banco de dados e não guarda o que você preenche. As informações ficam só no seu aparelho até você clicar para enviar. Nesse momento, o site monta uma mensagem e abre o seu WhatsApp, já com o texto pronto para a Royal Marine.',
      'Depois que você envia, a conversa passa a existir no WhatsApp, que tem a sua própria política de privacidade, e fica com a nossa equipe de atendimento.',
    ],
  },
  {
    title: '4. Para que usamos os seus dados',
    paragraphs: ['Usamos os dados apenas para:'],
    bullets: [
      'responder à sua mensagem e tirar suas dúvidas;',
      'informar sobre vagas, condições e valores;',
      'agendar a sua visita e dar andamento ao atendimento.',
    ],
  },
  {
    title: '5. Por que podemos tratar esses dados',
    paragraphs: [
      'Tratamos os seus dados porque você os envia espontaneamente para pedir informações ou contratar o nosso serviço (LGPD, art. 7º, incisos I e V: consentimento e procedimentos preliminares a um contrato, a pedido de quem escreve).',
    ],
  },
  {
    title: '6. Cookies',
    paragraphs: [
      'Este site não usa cookies de publicidade nem ferramentas que acompanham a sua navegação. Se isso mudar, esta política será atualizada e o site avisará você.',
    ],
  },
  {
    title: '7. App instalável e alertas de maré e tempo',
    paragraphs: [
      'Você pode instalar o site no celular como um app (PWA). Para abrir mais rápido e funcionar sem internet, o app guarda no seu aparelho uma cópia dos arquivos do próprio site, como textos, imagens e ícones. Essa cópia não contém dados pessoais e é apagada quando você desinstala o app ou limpa os dados do navegador.',
      'No site, os alertas de maré, chuva e vento são salvos por você na sua própria agenda (Google Agenda ou calendário do celular). O nome, a observação e o horário vão direto para a sua agenda: a Royal Marine não recebe essas informações.',
      'No app, você também pode criar alertas com notificação. Para isso, o app pede a sua permissão para enviar notificações; você pode negar ou desligar a qualquer momento nas configurações do celular. Os alertas do app (nome, observação e horário) ficam guardados somente no seu aparelho e não são enviados à Royal Marine nem a terceiros. O app não pede a sua localização.',
    ],
  },
  {
    title: '8. Mural de fotos do app',
    paragraphs: [
      'No Mural do app, os clientes podem publicar fotos do mar e da marina. Para ver as fotos, não é preciso entrar. Para publicar, curtir ou denunciar, é preciso entrar com a conta Google.',
      'Ao entrar com o Google, recebemos o seu nome, o seu e-mail e a sua foto da conta Google, e guardamos a data do último acesso. O seu nome e a sua foto de perfil aparecem ao lado das suas publicações. Se preferir, você pode trocar a foto do Google por uma da galeria do celular; nesse caso, guardamos só a última foto escolhida.',
      'Para publicar, pedimos também um telefone de contato e, se você quiser informar, se tem embarcação, o tipo e o nome dela. Esses dados ficam no seu perfil e não aparecem para os outros usuários: só você e a equipe da Royal Marine podem vê-los. Eles servem para a equipe falar com você sobre uma publicação, se for preciso.',
      'O número de curtidas de cada foto aparece para todos. Não mostramos a lista de quem curtiu.',
      'Antes de enviar uma foto, o próprio app diminui o tamanho dela e apaga os dados escondidos no arquivo, como a localização do GPS do celular. O app não pede a sua localização.',
      'Para manter o Mural seguro, uma foto denunciada por 3 pessoas fica escondida até a equipe revisar. Nesse momento, a equipe da Royal Marine recebe um e-mail com as informações da publicação denunciada (local, legenda e horário) e os dados de quem publicou (nome, e-mail, telefone e embarcação), para poder revisar e, se for o caso, entrar em contato. Esse e-mail é enviado pelo serviço Resend.',
      'Todas as publicações, fotos, curtidas e denúncias são apagadas automaticamente todos os dias às 23:59 (horário de Brasília). O seu perfil (telefone, embarcação e foto de perfil) fica guardado enquanto você usar o Mural. Contas que ficam 30 dias sem entrar são apagadas com todos os dados. Você também pode apagar as suas fotos a qualquer momento e, no próprio app, apagar a sua conta e todos os seus dados com um toque.',
      'Os dados do Mural ficam guardados no Supabase, empresa de banco de dados com conexão segura e regras de acesso que impedem que uma pessoa veja os dados de contato de outra ou altere o que é de outra. O login é feito pelo Google, que segue a política de privacidade dele.',
      'Tratamos esses dados com base no seu consentimento, ao entrar e publicar no Mural (LGPD, art. 7º, inciso I). Você pode retirar o consentimento a qualquer momento apagando a sua conta.',
    ],
  },
  {
    title: '9. Serviços de terceiros que aparecem no site',
    paragraphs: [
      'Para funcionar, o site usa serviços de outras empresas. Ao abrir uma página que usa um deles, o seu aparelho se conecta ao serviço, que pode receber o seu endereço de IP e informações técnicas do navegador:',
    ],
    bullets: [
      'Google Fonts: carrega as letras (fontes) do site.',
      'Google Maps: mostra o mapa na página Contato.',
      'YouTube: nas notícias com vídeo, a imagem de capa é carregada do YouTube. O vídeo só começa quando você clica, e usa o modo de privacidade ampliada (youtube-nocookie).',
      'Open-Meteo: fornece a previsão do tempo, do mar e da maré das páginas Previsão do Tempo e Tábua de Maré. O pedido passa antes pelo nosso servidor na Cloudflare, então o Open-Meteo não recebe o seu endereço de internet (IP).',
      'Google Agenda: recebe o alerta quando você escolhe salvar nele (segue a política de privacidade do Google).',
      'WhatsApp (Meta): recebe a mensagem que você decidir enviar.',
      'Cloudflare: empresa que hospeda o site e guarda registros técnicos de acesso, como data, hora e IP, para manter a segurança.',
      'Supabase: guarda as publicações do Mural (até a limpeza diária das 23:59) e o perfil de quem usa o Mural.',
      'Resend: envia à equipe da Royal Marine o e-mail de aviso quando uma foto do Mural recebe 3 denúncias.',
      'Google (login): confirma quem você é quando você entra no Mural do app.',
    ],
  },
  {
    title: '10. Compartilhamento',
    paragraphs: [
      'Não vendemos nem alugamos os seus dados. Só os compartilhamos com os serviços acima, quando necessário para o site funcionar, ou se uma lei ou ordem judicial exigir.',
    ],
  },
  {
    title: '11. Por quanto tempo guardamos',
    paragraphs: [
      'Mantemos as conversas de atendimento pelo tempo necessário para atender você e cumprir obrigações legais. Se você pedir para apagar, apagamos, salvo quando a lei nos obrigar a manter alguma informação.',
    ],
  },
  {
    title: '12. Seus direitos',
    paragraphs: ['Pela LGPD, você pode pedir a qualquer momento:'],
    bullets: [
      'confirmar se tratamos dados seus e ter acesso a eles;',
      'corrigir dados incompletos ou errados;',
      'pedir a exclusão ou o bloqueio de dados desnecessários;',
      'saber com quem os dados foram compartilhados;',
      'retirar o seu consentimento.',
    ],
  },
  {
    title: '13. Segurança',
    paragraphs: [
      'O site usa conexão segura (HTTPS) e proteções contra ataques comuns. Mesmo assim, nenhum sistema é totalmente livre de riscos. Por isso, nunca envie senhas, números de cartão ou documentos pelo formulário.',
    ],
  },
  {
    title: '14. Mudanças nesta política',
    paragraphs: [
      `Podemos atualizar esta política quando for preciso. A data da última atualização aparece no topo desta página. Última atualização: ${updatedAt}.`,
    ],
  },
]

export default function Privacy() {
  const phone = contact.quotePhone
  return (
    <>
      <PageHero
        title="POLÍTICA DE PRIVACIDADE"
        subtitle="Como cuidamos dos seus dados, em linguagem simples"
        image={images.ubatubaOndas}
      />

      <section className="mx-auto max-w-3xl px-6 py-16">
        <Reveal>
          <p className="font-serif text-sm italic text-teal-dark">Atualizada em {updatedAt}</p>
          {cnpj ? <p className="mt-2 text-sm font-light">CNPJ: {cnpj}</p> : null}
        </Reveal>

        <div className="mt-6 space-y-10">
          {sections.map((section) => (
            <Reveal key={section.title}>
              <h2 className="font-display text-2xl font-light tracking-wide text-navy">{section.title}</h2>
              <div className="my-3 h-0.5 w-10 bg-teal" />
              {section.paragraphs?.map((p) => (
                <p key={p} className="mb-3 font-light leading-relaxed">
                  {p}
                </p>
              ))}
              {section.bullets ? (
                <ul className="list-disc space-y-2 pl-6 font-light leading-relaxed marker:text-teal-dark">
                  {section.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              ) : null}
            </Reveal>
          ))}

          <Reveal>
            <div className="rounded-3xl border border-teal/40 bg-teal/10 p-6">
              <h2 className="font-display text-2xl font-light tracking-wide text-navy">15. Fale com a gente</h2>
              <div className="my-3 h-0.5 w-10 bg-teal" />
              <p className="mb-4 font-light leading-relaxed">
                Para qualquer pedido ou dúvida sobre os seus dados, escreva para a Royal Marine:
              </p>
              <ul className="space-y-3 text-sm">
                <li>
                  <a
                    href={`mailto:${contact.email}`}
                    className="inline-flex items-center gap-2 break-all text-navy transition hover:text-teal-dark"
                  >
                    <Mail size={18} className="shrink-0 text-teal-dark" />
                    {contact.email}
                  </a>
                </li>
                <li>
                  <a
                    href={`https://wa.me/${phone.whatsappNumber}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-navy transition hover:text-teal-dark"
                  >
                    <MessageCircle size={18} className="shrink-0 text-teal-dark" />
                    WhatsApp {phone.display}
                  </a>
                </li>
              </ul>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}
