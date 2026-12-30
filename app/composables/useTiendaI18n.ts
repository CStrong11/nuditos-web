// i18n de la tienda de patrones (ES/EN/PT/FR). Siempre abre en español, salvo
// que haya un idioma guardado en la cookie, que también lee el servidor (sin
// parpadeo). No se adivina por el navegador: para eso está AvisoIdioma.
export type Idioma = 'es' | 'en' | 'pt' | 'fr'
export const IDIOMAS: Idioma[] = ['es', 'en', 'pt', 'fr']

const T = {
  es: {
    heroBadge: 'Tienda',
    heroTitulo: 'Tienda de Patrones de NuditosCol',
    heroSub: 'Patrones de amigurumi y crochet en PDF, listos para descargar. Págalo una vez, téjelo mil veces. 🧶',
    buscar: 'Buscar por nombre…',
    ordRecientes: 'Más recientes', ordAsc: 'Precio: menor a mayor', ordDesc: 'Precio: mayor a menor',
    chipPreventa: 'Preventa', chipOfertas: 'Ofertas', limpiar: 'Limpiar',
    vacioSin: 'Pronto tendremos patrones nuevos por aquí. ¡Vuelve prontito! 🧶',
    vacioFiltro: 'No encontramos patrones con esos filtros.',
    ver: 'Ver patrón →', gratis: 'Gratis',
    bPreventa: 'Preventa', bGratis: 'Gratis', bOferta: 'Oferta',
    volver: 'Tienda', nivel: 'Nivel:',
    preventaPre: '🗓️ Preventa — recibirás tu PDF por correo el ', preventaPost: '.',
    btnReservar: 'Reservar en preventa', btnComprar: 'Comprar patrón', btnGratis: 'Descargar gratis',
    nota: '📩 El PDF llega a tu correo. No necesitas crear cuenta. Pago seguro con tarjeta.',
    noEncontrado: 'No encontramos este patrón.',
    modalTit: '¿A qué correo enviamos tu patrón?', modalSub: 'Ahí recibirás el enlace de descarga del PDF.',
    cancelar: 'Cancelar', irPagar: 'Ir a pagar', enviarmelo: 'Enviármelo', momento: 'Un momento…',
    errCompra: 'No se pudo completar. Intenta de nuevo.',
    graciasTit: '¡Gracias por tu compra!',
    graciasTxt: 'Te enviamos un correo con tu patrón. Revisa tu bandeja de entrada (y la carpeta de spam, por si acaso). Si es una preventa, te llegará el día del lanzamiento. 💛',
    graciasBtn: 'Seguir viendo patrones',
    // Opiniones (op: en el patrón · o: página para opinar)
    opTit: 'Opiniones de quienes lo descargaron',
    opUna: 'opinión',
    opVarias: 'opiniones',
    opNota: 'Solo puede opinar quien compró o descargó este patrón aquí.',
    opTodas: 'Ver todas las opiniones',
    oTit: '¿Qué te pareció tu patrón?',
    oEstrellas: '¿Cuántas estrellas le das?',
    oNombre: 'Tu nombre',
    oNombreEj: 'Como quieras que aparezca',
    oComentario: '¿Qué le contarías a otra tejedora? (opcional)',
    oComentarioEj: 'Si se entiende bien, qué tan difícil fue, cómo te quedó…',
    oPublicar: 'Publicar mi opinión',
    oCambiar: 'Guardar cambios',
    oAviso: 'Tu nombre y tu opinión se verán en la página del patrón. Tu correo no se muestra.',
    oPrivacidad: 'Política de Privacidad',
    oErrEstrellas: 'Elige cuántas estrellas le das.',
    oErrNombre: 'Escribe tu nombre (de 2 a 40 letras, sin correo).',
    oErrEnlace: 'Quita los enlaces de tu opinión para poder publicarla.',
    oGraciasTit: '¡Gracias por tu opinión!',
    oGraciasTxt: 'Ya está publicada en la página del patrón. Si quieres cambiarla, vuelve a abrir el enlace del correo. 💛',
    oVer: 'Ver mi opinión',
    oInvalidoTit: 'No podemos abrir este enlace',
    oInvalidoTxt: 'Puede que esté incompleto o que esa compra ya no esté activa. Prueba abriéndolo otra vez desde el correo.',
    oReintentar: 'Intentar de nuevo',
    oBajaTit: '¿No quieres más correos para opinar?',
    oBajaTxt: 'Dejaremos de preguntarte qué te parecieron tus patrones. Los patrones que compres o descargues te seguirán llegando igual.',
    oBajaBtn: 'No escribirme más para esto',
    oBajaLista: 'Listo, no te preguntaremos más',
  },
  en: {
    heroBadge: 'Shop',
    heroTitulo: 'NuditosCol Pattern Shop',
    heroSub: 'Ready-to-download PDF patterns. Pay once, make it a thousand times. 🧶',
    buscar: 'Search by name…',
    ordRecientes: 'Newest', ordAsc: 'Price: low to high', ordDesc: 'Price: high to low',
    chipPreventa: 'Pre-order', chipOfertas: 'On sale', limpiar: 'Clear',
    vacioSin: 'New patterns are coming soon. Check back shortly! 🧶',
    vacioFiltro: 'No patterns match those filters.',
    ver: 'View pattern →', gratis: 'Free',
    bPreventa: 'Pre-order', bGratis: 'Free', bOferta: 'Sale',
    volver: 'Shop', nivel: 'Level:',
    preventaPre: '🗓️ Pre-order — you’ll get your PDF by email on ', preventaPost: '.',
    btnReservar: 'Pre-order now', btnComprar: 'Buy pattern', btnGratis: 'Download for free',
    nota: '📩 The PDF arrives in your inbox. No account needed. Secure card payment.',
    noEncontrado: 'We couldn’t find this pattern.',
    modalTit: 'Which email should we send your pattern to?', modalSub: 'You’ll get the PDF download link there.',
    cancelar: 'Cancel', irPagar: 'Go to payment', enviarmelo: 'Send it to me', momento: 'One moment…',
    errCompra: 'Something went wrong. Please try again.',
    graciasTit: 'Thank you for your purchase!',
    graciasTxt: 'We’ve emailed you your pattern. Check your inbox (and the spam folder, just in case). If it’s a pre-order, it’ll arrive on launch day. 💛',
    graciasBtn: 'Keep browsing patterns',
    // Opiniones (op: en el patrón · o: página para opinar)
    opTit: 'Reviews from people who downloaded it',
    opUna: 'review',
    opVarias: 'reviews',
    opNota: 'Only people who bought or downloaded this pattern here can review it.',
    opTodas: 'See all reviews',
    oTit: 'What did you think of your pattern?',
    oEstrellas: 'How many stars would you give it?',
    oNombre: 'Your name',
    oNombreEj: 'However you’d like it to appear',
    oComentario: 'What would you tell another crocheter? (optional)',
    oComentarioEj: 'Was it clear, how hard was it, how did it turn out…',
    oPublicar: 'Post my review',
    oCambiar: 'Save changes',
    oAviso: 'Your name and review will be shown on the pattern page. Your email is never shown.',
    oPrivacidad: 'Privacy Policy',
    oErrEstrellas: 'Choose how many stars you’d give it.',
    oErrNombre: 'Enter your name (2 to 40 characters, no email).',
    oErrEnlace: 'Please remove any links from your review so we can post it.',
    oGraciasTit: 'Thank you for your review!',
    oGraciasTxt: 'It’s now live on the pattern page. To change it, open the link in the email again. 💛',
    oVer: 'See my review',
    oInvalidoTit: 'We can’t open this link',
    oInvalidoTxt: 'It may be incomplete, or that purchase may no longer be active. Try opening it again from the email.',
    oReintentar: 'Try again',
    oBajaTit: 'No more review emails?',
    oBajaTxt: 'We’ll stop asking what you thought of your patterns. The patterns you buy or download will still arrive as usual.',
    oBajaBtn: 'Stop these emails',
    oBajaLista: 'Done, we won’t ask again',
  },
  pt: {
    heroBadge: 'Loja',
    heroTitulo: 'Loja de Padrões da NuditosCol',
    heroSub: 'Padrões em PDF prontos para baixar. Pague uma vez, teça mil vezes. 🧶',
    buscar: 'Buscar por nome…',
    ordRecientes: 'Mais recentes', ordAsc: 'Preço: menor para maior', ordDesc: 'Preço: maior para menor',
    chipPreventa: 'Pré-venda', chipOfertas: 'Ofertas', limpiar: 'Limpar',
    vacioSin: 'Em breve teremos novos padrões por aqui. Volte logo! 🧶',
    vacioFiltro: 'Nenhum padrão encontrado com esses filtros.',
    ver: 'Ver padrão →', gratis: 'Grátis',
    bPreventa: 'Pré-venda', bGratis: 'Grátis', bOferta: 'Oferta',
    volver: 'Loja', nivel: 'Nível:',
    preventaPre: '🗓️ Pré-venda — você receberá seu PDF por e-mail em ', preventaPost: '.',
    btnReservar: 'Reservar na pré-venda', btnComprar: 'Comprar padrão', btnGratis: 'Baixar grátis',
    nota: '📩 O PDF chega no seu e-mail. Não precisa criar conta. Pagamento seguro com cartão.',
    noEncontrado: 'Não encontramos este padrão.',
    modalTit: 'Para qual e-mail enviamos seu padrão?', modalSub: 'Você receberá o link de download do PDF ali.',
    cancelar: 'Cancelar', irPagar: 'Ir para o pagamento', enviarmelo: 'Enviar para mim', momento: 'Um momento…',
    errCompra: 'Não foi possível concluir. Tente de novo.',
    graciasTit: 'Obrigado pela sua compra!',
    graciasTxt: 'Enviamos seu padrão por e-mail. Verifique sua caixa de entrada (e o spam, por via das dúvidas). Se for pré-venda, chegará no dia do lançamento. 💛',
    graciasBtn: 'Continuar vendo padrões',
    // Opiniones (op: en el patrón · o: página para opinar)
    opTit: 'Avaliações de quem baixou',
    opUna: 'avaliação',
    opVarias: 'avaliações',
    opNota: 'Só pode avaliar quem comprou ou baixou este padrão aqui.',
    opTodas: 'Ver todas as avaliações',
    oTit: 'O que você achou do seu padrão?',
    oEstrellas: 'Quantas estrelas você dá?',
    oNombre: 'Seu nome',
    oNombreEj: 'Como você quer que apareça',
    oComentario: 'O que você contaria para outra artesã? (opcional)',
    oComentarioEj: 'Se é fácil de entender, se foi difícil, como ficou…',
    oPublicar: 'Publicar minha avaliação',
    oCambiar: 'Salvar alterações',
    oAviso: 'Seu nome e sua avaliação aparecerão na página do padrão. Seu e-mail não é mostrado.',
    oPrivacidad: 'Política de Privacidade',
    oErrEstrellas: 'Escolha quantas estrelas você dá.',
    oErrNombre: 'Escreva seu nome (de 2 a 40 letras, sem e-mail).',
    oErrEnlace: 'Retire os links da sua avaliação para poder publicá-la.',
    oGraciasTit: 'Obrigado pela sua avaliação!',
    oGraciasTxt: 'Ela já está na página do padrão. Se quiser mudá-la, abra de novo o link do e-mail. 💛',
    oVer: 'Ver minha avaliação',
    oInvalidoTit: 'Não conseguimos abrir este link',
    oInvalidoTxt: 'Ele pode estar incompleto ou essa compra pode não estar mais ativa. Tente abri-lo de novo pelo e-mail.',
    oReintentar: 'Tentar de novo',
    oBajaTit: 'Não quer mais e-mails para avaliar?',
    oBajaTxt: 'Vamos parar de perguntar o que você achou dos seus padrões. Os padrões que você comprar ou baixar continuarão chegando normalmente.',
    oBajaBtn: 'Não me escrever mais para isso',
    oBajaLista: 'Pronto, não vamos mais perguntar',
  },
  fr: {
    heroBadge: 'Boutique',
    heroTitulo: 'Boutique de Patrons de NuditosCol',
    heroSub: 'Patrons PDF prêts à télécharger. Payez une fois, tricotez mille fois. 🧶',
    buscar: 'Rechercher par nom…',
    ordRecientes: 'Plus récents', ordAsc: 'Prix : croissant', ordDesc: 'Prix : décroissant',
    chipPreventa: 'Précommande', chipOfertas: 'Promos', limpiar: 'Effacer',
    vacioSin: 'De nouveaux patrons arrivent bientôt. Revenez vite ! 🧶',
    vacioFiltro: 'Aucun patron ne correspond à ces filtres.',
    ver: 'Voir le patron →', gratis: 'Gratuit',
    bPreventa: 'Précommande', bGratis: 'Gratuit', bOferta: 'Promo',
    volver: 'Boutique', nivel: 'Niveau :',
    preventaPre: '🗓️ Précommande — vous recevrez votre PDF par e-mail le ', preventaPost: '.',
    btnReservar: 'Précommander', btnComprar: 'Acheter le patron', btnGratis: 'Télécharger gratuitement',
    nota: '📩 Le PDF arrive dans votre boîte mail. Pas de compte requis. Paiement sécurisé par carte.',
    noEncontrado: 'Patron introuvable.',
    modalTit: 'À quelle adresse envoyons-nous votre patron ?', modalSub: 'Vous y recevrez le lien de téléchargement du PDF.',
    cancelar: 'Annuler', irPagar: 'Aller au paiement', enviarmelo: 'Me l’envoyer', momento: 'Un instant…',
    errCompra: 'Échec de l’opération. Réessayez.',
    graciasTit: 'Merci pour votre achat !',
    graciasTxt: 'Nous vous avons envoyé votre patron par e-mail. Vérifiez votre boîte de réception (et les spams, au cas où). Pour une précommande, il arrivera le jour du lancement. 💛',
    graciasBtn: 'Continuer à parcourir',
    // Opiniones (op: en el patrón · o: página para opinar)
    opTit: 'Avis de ceux qui l’ont téléchargé',
    opUna: 'avis',
    opVarias: 'avis',
    opNota: 'Seules les personnes ayant acheté ou téléchargé ce patron ici peuvent donner leur avis.',
    opTodas: 'Voir tous les avis',
    oTit: 'Qu’avez-vous pensé de votre patron ?',
    oEstrellas: 'Combien d’étoiles lui donnez-vous ?',
    oNombre: 'Votre nom',
    oNombreEj: 'Tel que vous voulez qu’il apparaisse',
    oComentario: 'Que diriez-vous à une autre crocheteuse ? (facultatif)',
    oComentarioEj: 'S’il est clair, s’il était difficile, le résultat obtenu…',
    oPublicar: 'Publier mon avis',
    oCambiar: 'Enregistrer',
    oAviso: 'Votre nom et votre avis seront visibles sur la page du patron. Votre e-mail n’est jamais affiché.',
    oPrivacidad: 'Politique de confidentialité',
    oErrEstrellas: 'Choisissez un nombre d’étoiles.',
    oErrNombre: 'Écrivez votre nom (2 à 40 lettres, sans e-mail).',
    oErrEnlace: 'Retirez les liens de votre avis pour pouvoir le publier.',
    oGraciasTit: 'Merci pour votre avis !',
    oGraciasTxt: 'Il est déjà visible sur la page du patron. Pour le modifier, rouvrez le lien reçu par e-mail. 💛',
    oVer: 'Voir mon avis',
    oInvalidoTit: 'Impossible d’ouvrir ce lien',
    oInvalidoTxt: 'Il est peut-être incomplet, ou cet achat n’est plus actif. Essayez de l’ouvrir à nouveau depuis l’e-mail.',
    oReintentar: 'Réessayer',
    oBajaTit: 'Ne plus recevoir ces e-mails ?',
    oBajaTxt: 'Nous ne vous demanderons plus votre avis sur vos patrons. Ceux que vous achetez ou téléchargez continueront d’arriver normalement.',
    oBajaBtn: 'Ne plus m’écrire pour cela',
    oBajaLista: 'C’est noté, nous ne vous le demanderons plus',
  },
} as const

// `fijo`: páginas que solo existen en un idioma (guías, calculadora). No tocan
// la preferencia guardada, así su HTML es igual para todos y se puede cachear.
// Idioma compartido por todo el sitio público. La tienda lo lee de la cookie;
// localStorage guarda solo lo que la persona eligió a propósito. Se llaman en
// setup: `elegir` es una elección; `seguir` solo hace que la tienda continúe en
// el idioma de la portada que se está viendo.
export function useElegirIdioma() {
  const cookie = useCookie<Idioma>('nd_idioma', { maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
  const estado = useState<Idioma>('nd_idioma')
  function seguir(nuevo: Idioma) {
    cookie.value = nuevo
    estado.value = nuevo
  }
  function elegir(nuevo: Idioma) {
    seguir(nuevo)
    localStorage.setItem('nuditos_idioma', nuevo)
  }
  function elegido(): Idioma | null {
    const l = localStorage.getItem('nuditos_idioma') as Idioma | null
    return l && IDIOMAS.includes(l) ? l : null
  }
  return { elegir, seguir, elegido }
}

export function useTiendaI18n(fijo?: Idioma) {
  if (fijo) return { idioma: ref<Idioma>(fijo), t: computed(() => T[fijo] as (typeof T)[Idioma]) }

  const cookie = useCookie<Idioma>('nd_idioma', { maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })

  const idioma = useState<Idioma>('nd_idioma', () =>
    cookie.value && IDIOMAS.includes(cookie.value) ? cookie.value : 'es')

  const t = computed(() => T[idioma.value])

  return { idioma, t }
}
