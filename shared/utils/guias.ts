// Guías públicas (/guias/…). El sitemap y las páginas leen de aquí.
export interface Guia {
  slug: string
  titulo: string
  seo: string
  descripcion: string
  emoji: string
  minutos: number
  fecha: string
  html: string
}

const CALC = '<a href="/calculadora-precio-amigurumi">calculadora de precios</a>'

export const GUIAS: Guia[] = [
  {
    slug: 'cuanto-cobrar-por-un-amigurumi',
    titulo: '¿Cuánto cobrar por un amigurumi? La fórmula paso a paso',
    seo: '¿Cuánto cobrar por un amigurumi? Fórmula y ejemplo',
    descripcion: 'Aprende a ponerle precio a un amigurumi sin adivinar: materiales, horas, gastos y ganancia, con un ejemplo completo en números.',
    emoji: '🐰', minutos: 5, fecha: '2026-12-29',
    html: `
<p><strong>Respuesta corta:</strong> suma lo que gastaste en materiales, más tus horas por el valor de tu hora, más un porcentaje para gastos que no se ven, y encima tu ganancia. Eso es lo que deberías cobrar.</p>
<p class="formula">Precio = (materiales + horas × valor de tu hora + gastos) + ganancia</p>
<h2>1. Suma los materiales que de verdad usaste</h2>
<p>No cobres el ovillo entero si usaste la mitad, ni lo regales porque «ya lo tenías». Calcula la parte que se fue en la pieza:</p>
<p class="formula">Costo del hilo = precio del ovillo ÷ gramos del ovillo × gramos usados</p>
<p>¿No sabes cuántos gramos usaste? Pesa el ovillo antes y después de tejer. La diferencia es lo que gastaste.</p>
<p>Luego agrega lo demás: relleno, ojos de seguridad, fieltro, alambre, etiqueta y empaque. Son poquito cada uno, pero juntos se notan.</p>
<h2>2. Cobra tu tiempo</h2>
<p>Es la parte que más se olvida y casi siempre la más grande. Cuenta todo: tejer, rellenar, coser, bordar la carita y tomar las fotos. Multiplica esas horas por lo que vale tu hora. Si no tienes ese número, míralo en <a href="/guias/cuanto-vale-tu-hora-de-tejido">cuánto vale tu hora de tejido</a>.</p>
<h2>3. Agrega los gastos que no se ven</h2>
<p>Agujas, luz, internet, transporte para comprar hilo, muestras que no salieron. En vez de contarlos uno por uno, puedes sumar un porcentaje pequeño, por ejemplo 5 o 10 %.</p>
<h2>4. Suma tu ganancia</h2>
<p>El pago de tus horas es tu sueldo. La ganancia es lo que hace crecer el negocio: con ella compras más hilo, mejores herramientas o cubres un mes flojo.</p>
<h2>Ejemplo completo: un conejito</h2>
<table>
<tr><td>Hilo: ovillo de 100 g a $12.000, usaste 60 g</td><td>$7.200</td></tr>
<tr><td>Relleno: 50 g de una bolsa de 500 g a $20.000</td><td>$2.000</td></tr>
<tr><td>Ojitos y empaque</td><td>$2.000</td></tr>
<tr><td>Mano de obra: 5 horas a $8.000</td><td>$40.000</td></tr>
<tr><td>Gastos que no se ven (5 %)</td><td>$2.560</td></tr>
<tr><th>Costo real</th><th>$53.760</th></tr>
<tr><td>Ganancia (20 %)</td><td>$10.752</td></tr>
<tr><th>Precio</th><th>$64.512 → $65.000</th></tr>
</table>
<p>Los valores son de ejemplo: cambia los precios y la hora por los tuyos. Mira que los materiales son apenas $11.200. Quien cobra «el doble del material» vendería este conejito en $22.400 y estaría regalando casi todas sus horas.</p>
<h2>¿Y si vendes por una plataforma?</h2>
<p>Si te cobran comisión, no la sumes: <strong>divide</strong>. Para recibir $65.000 con una comisión del 10 %, el precio es $65.000 ÷ 0,90 = $72.222. Si solo sumas el 10 %, te quedas corta.</p>
<h2>Hazlo en un minuto</h2>
<p>Pon tus números en la ${CALC} y te da el costo y el precio sugerido, gratis y sin registrarte.</p>`,
  },
  {
    slug: 'cuanto-vale-tu-hora-de-tejido',
    titulo: '¿Cuánto vale tu hora de tejido? Cómo calcularla sin culpa',
    seo: '¿Cuánto vale tu hora de tejido? Cómo calcularla',
    descripcion: 'Un método sencillo para ponerle valor a tu hora de tejido según lo que quieres ganar y las horas que de verdad puedes tejer.',
    emoji: '⏰', minutos: 4, fecha: '2026-12-29',
    html: `
<p><strong>Respuesta corta:</strong> decide cuánto quieres ganar al mes tejiendo y divídelo entre las horas que de verdad puedes tejer. Ese es el valor de tu hora.</p>
<p class="formula">Valor de tu hora = lo que quieres ganar al mes ÷ horas reales de tejido al mes</p>
<h2>Cuenta horas reales, no horas ideales</h2>
<p>Si trabajas 6 horas al día en tu emprendimiento, no son 6 horas de tejido. También respondes mensajes, compras hilo, empacas y publicas. Anota una semana normal y mira cuántas horas tuviste la aguja en la mano.</p>
<h2>Ejemplo</h2>
<p>Quieres ganar $800.000 al mes con tus tejidos y puedes tejer 25 horas a la semana, unas 100 al mes:</p>
<p class="formula">$800.000 ÷ 100 = $8.000 por hora</p>
<p>Si solo puedes tejer 50 horas, para ganar lo mismo tu hora tendría que valer $16.000. O ajustas la meta. Es mejor verlo en números que descubrirlo a fin de mes.</p>
<h2>Compárala con un piso</h2>
<p>Busca cuánto se paga por hora con el salario mínimo de tu país. No es tu techo: es una referencia para notar si te estás cobrando menos que eso por un trabajo que requiere experiencia.</p>
<h2>¿Y si me demoro mucho porque estoy aprendiendo?</h2>
<p>Es normal. Tienes dos caminos honestos:</p>
<ul>
<li>Cobra las horas que <em>debería</em> tomar la pieza y cuenta la diferencia como tu aprendizaje.</li>
<li>Empieza con piezas más pequeñas, donde el tiempo está más controlado.</li>
</ul>
<p>Lo que no conviene es poner tu hora en cero. Si el precio nace sin tu trabajo, después cuesta mucho subirlo.</p>
<h2>¿Cuándo subirla?</h2>
<ul>
<li>Cuando tienes lista de espera o rechazas pedidos por falta de tiempo.</li>
<li>Cuando aprendes una técnica nueva o tus acabados mejoran.</li>
<li>Cuando suben tus gastos. Revísala al menos una vez al año.</li>
</ul>
<p>Con tu hora lista, llévala a la ${CALC} y mira cómo cambia el precio de tu próxima pieza.</p>`,
  },
  {
    slug: 'cuanto-hilo-lleva-un-amigurumi',
    titulo: '¿Cuánto hilo lleva un amigurumi? Cómo saberlo antes y después de tejer',
    seo: '¿Cuánto hilo lleva un amigurumi? Cómo calcularlo',
    descripcion: 'Cómo medir cuánto hilo gasta un amigurumi, estimarlo antes de empezar y no quedarte sin hilo a mitad de la pieza.',
    emoji: '🧶', minutos: 4, fecha: '2026-12-29',
    html: `
<p><strong>Respuesta corta:</strong> depende del tamaño, del grosor del hilo y de qué tan apretado tejes. La forma confiable de saberlo es pesar el ovillo antes y después. Una báscula de cocina sirve.</p>
<h2>Cómo medirlo con una báscula</h2>
<ol>
<li>Pesa el ovillo antes de empezar y anota los gramos.</li>
<li>Teje la pieza completa, sin olvidar brazos, orejas y detalles.</li>
<li>Pesa lo que quedó.</li>
<li>Resta. Eso es lo que usaste de ese color.</li>
</ol>
<p>Repite con cada color y suma. Si cambias de color muchas veces, pesa también los sobrantes que cortaste: es hilo que ya gastaste.</p>
<h2>De gramos a metros</h2>
<p>La etiqueta trae los dos datos. Si un ovillo de 100 g tiene 200 m, cada gramo son 2 metros. Si usaste 60 g, fueron 120 metros.</p>
<p class="formula">Metros usados = gramos usados × (metros del ovillo ÷ gramos del ovillo)</p>
<p>Usa metros cuando vayas a comparar hilos distintos: dos ovillos de 100 g pueden traer largos muy diferentes.</p>
<h2>Cómo estimarlo antes de tejer</h2>
<ul>
<li><strong>Mira el patrón.</strong> Muchos dicen cuánto hilo se necesita y con qué grosor.</li>
<li><strong>Usa una pieza tuya parecida.</strong> Es la mejor referencia, porque ya incluye tu tensión.</li>
<li><strong>Teje una parte y pésala.</strong> Si la cabeza pesó 12 g y es más o menos un tercio del muñeco, calcula unos 36 g y deja un margen.</li>
</ul>
<h2>¿Y si lo hago más grande?</h2>
<p>Aquí está la trampa: el doble de alto no es el doble de hilo. El tejido cubre la superficie del muñeco, así que con el mismo hilo y la misma aguja, al doble de altura necesitas <strong>cerca de cuatro veces más hilo</strong>. El relleno ocupa el volumen y sube todavía más, cerca de ocho veces. Tenlo en cuenta si te piden «el mismo, pero grande».</p>
<h2>Para no quedarte corta</h2>
<ul>
<li>Compra el hilo principal completo de una vez y revisa que el <strong>lote de color</strong> de la etiqueta sea el mismo.</li>
<li>Deja un margen de 10 a 15 % para muestras y errores.</li>
<li>Anota lo que gastó cada pieza. La segunda vez ya no tienes que calcular nada.</li>
</ul>
<p>Con los gramos en la mano, la ${CALC} te dice cuánto costó ese hilo. Y si quieres practicar, en la <a href="/tienda-de-patrones">tienda de patrones</a> hay varios en PDF gratis.</p>`,
  },
  {
    slug: 'como-organizar-inventario-de-hilos',
    titulo: 'Cómo organizar tu inventario de hilos (y dejar de comprar repetido)',
    seo: 'Cómo organizar tu inventario de hilos paso a paso',
    descripcion: 'Un sistema sencillo para saber qué hilos tienes, cuánto te queda de cada uno y cuándo reponer, sin comprar colores repetidos.',
    emoji: '🧺', minutos: 4, fecha: '2026-12-29',
    html: `
<p><strong>Respuesta corta:</strong> junta todo, anota de cada hilo marca, color, lote, gramos y precio, y descuenta cada vez que tejas. Lo difícil no es hacer la lista, es mantenerla al día.</p>
<h2>1. Saca todo y agrupa</h2>
<p>Junta los hilos de la caja, la bolsa y el cajón. Sepáralos primero por material (algodón, acrílico, lana) y después por grosor. El color va de último: así encuentras un reemplazo que sí teje parecido.</p>
<h2>2. Anota lo que importa</h2>
<ul>
<li><strong>Marca y línea</strong>, para volver a comprar el mismo.</li>
<li><strong>Color y número de lote.</strong> El mismo color en otro lote puede verse distinto.</li>
<li><strong>Gramos y metros por ovillo.</strong></li>
<li><strong>Precio que pagaste.</strong> Sin esto no puedes calcular el costo de tus piezas.</li>
<li><strong>Cuánto queda.</strong> Los ovillos empezados se pesan.</li>
</ul>
<h2>3. No olvides los insumos</h2>
<p>Ojos de seguridad, relleno, cierres, argollas y etiquetas también se acaban, y normalmente el día antes de una entrega. Los ojitos cuéntalos por pares, que es como los usas.</p>
<h2>4. Ponle un mínimo a lo que más usas</h2>
<p>Decide con cuánto te quedas tranquila, por ejemplo dos ovillos de blanco, y repón cuando bajes de ahí. No hace falta para todos: solo para los colores que salen en casi todo.</p>
<h2>5. Descuenta cuando tejes, no a fin de mes</h2>
<p>El inventario se daña cuando dejas las anotaciones para después. Al terminar la sesión, pesa el ovillo y registra la diferencia. Toma menos de un minuto.</p>
<h2>¿Cuaderno, Excel o app?</h2>
<p>El cuaderno sirve si tienes pocos hilos, pero no suma solo. Una hoja de cálculo suma, aunque es incómoda desde el teléfono con la aguja en la mano. Una app como <a href="/">NuditosCol</a> descuenta lo que usas, te avisa cuando un hilo está por acabarse y pasa ese gasto al costo del proyecto. Puedes probarla 14 días gratis, sin tarjeta.</p>
<p>El mejor sistema es el que vas a usar mañana. Empieza por tus diez hilos más usados y completa el resto después.</p>`,
  },
  {
    slug: 'que-responder-cuando-dicen-que-esta-caro',
    titulo: '«¿Tan caro?» Qué responder cuando dicen que tu tejido cuesta mucho',
    seo: 'Qué responder cuando dicen que tu tejido está caro',
    descripcion: 'Respuestas amables y listas para copiar cuando una clienta dice que tu amigurumi está caro, sin bajar el precio ni justificarte de más.',
    emoji: '💬', minutos: 4, fecha: '2026-12-29',
    html: `
<p><strong>Respuesta corta:</strong> agradece, cuenta en una frase qué incluye el precio y ofrece una opción más pequeña. No bajes el precio de la misma pieza.</p>
<h2>Primero: confía en tu número</h2>
<p>Es difícil defender un precio puesto al ojo. Si sabes que los materiales costaron $11.200 y que fueron cinco horas de trabajo, respondes tranquila. Si todavía no lo tienes claro, pásalo por la ${CALC} antes de contestar.</p>
<h2>Respuestas para copiar</h2>
<p><strong>Cuando preguntan por qué cuesta eso:</strong></p>
<blockquote>¡Hola! Gracias por escribir 💛 Está tejido a mano, puntada por puntada, y toma unas 5 horas. El precio incluye los materiales, el relleno y el empaque para regalo.</blockquote>
<p><strong>Cuando no les alcanza:</strong></p>
<blockquote>Te entiendo. Ese modelo tiene ese valor, pero puedo hacerte uno más pequeño o un llavero por menos. ¿Cuánto tenías pensado?</blockquote>
<p><strong>Cuando lo comparan con uno de fábrica:</strong></p>
<blockquote>Sí, los de fábrica son más económicos. Este lo hago yo, uno por uno, y puedes elegir los colores.</blockquote>
<p><strong>Cuando piden rebaja:</strong></p>
<blockquote>En una pieza no manejo descuento, porque el precio ya está ajustado. Si llevas tres o más, sí te puedo hacer un precio especial.</blockquote>
<h2>Qué evitar</h2>
<ul>
<li><strong>Bajar el precio de la misma pieza.</strong> Enseña que tu precio no era en serio. Mejor cambia el tamaño, los detalles o la cantidad.</li>
<li><strong>Dar explicaciones larguísimas.</strong> Dos frases bastan.</li>
<li><strong>Tomarlo personal.</strong> Muchas veces la persona solo no sabe cuánto trabajo lleva.</li>
</ul>
<h2>Evita la pregunta desde antes</h2>
<ul>
<li>Muestra el proceso: un video corto tejiendo vale más que un párrafo.</li>
<li>Publica el tamaño y las horas junto al precio.</li>
<li>Ten una pieza pequeña para quien quiere algo tuyo con menos presupuesto.</li>
</ul>
<p>No todo el mundo es tu clienta, y está bien. Un «no» a tiempo te deja horas libres para quien sí valora lo que haces.</p>`,
  },
]
