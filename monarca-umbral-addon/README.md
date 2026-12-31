# Monarca Umbral

Add-on original para **Minecraft Bedrock** (celular, tablet, consola con importación y PC). Subes de nivel, repartes estadísticas, despiertas como invocador y haces surgir como sombras a los enemigos que derrotas. Las 89 sombras cubren todos los mobs del juego y cada una tiene una habilidad exclusiva.

Es una obra propia inspirada en el género de "cazadores que suben de nivel": nombre, textos, rangos, modelos, iconos y texturas son originales.

## La forma más fácil: mundo listo

Abre `dist/MonarcaUmbral_v0.9.mcworld` con Minecraft. Se añade a tu lista de mundos con el add-on ya incluido y activado.

## Instalar en un mundo tuyo

1. Descarga `dist/MonarcaUmbral_v0.9.mcaddon`.
2. Ábrelo con Minecraft (Archivos → tocar el archivo → *Abrir con Minecraft*) y espera el aviso de importación completada.
3. Crea o edita un mundo → **Paquetes de comportamiento** → activa *Monarca Umbral v0.9*. Comprueba que en **Paquetes de recursos** también esté activo.
4. Entra al mundo: debe salir el título «MONARCA UMBRAL v0.9 activo» y recibirás tres objetos.

Requiere Minecraft **1.21.90 o superior**. No hacen falta funciones experimentales. Haz una copia del mundo antes de añadirlo a una partida importante.

## Cómo se juega

| Objeto | Usar (mantener pulsado) | Agachado + usar |
|---|---|---|
| **Núcleo del Sistema** | Abre el menú | — |
| **Sello de Extracción** | «¡Surge!»: intenta alzar los ecos a 12 bloques | Invoca o guarda a todo el ejército |
| **Sello de Artes** | Lanza el arte elegida | Cambia de arte |

Los recibes al entrar. Si pierdes alguno, sal y vuelve a entrar al mundo: se te devuelve solo.

1. **Niveles 1–9.** Derrota mobs y completa el entrenamiento diario. Cada nivel da 3 puntos para Fuerza, Agilidad, Vitalidad, Inteligencia o Percepción.
2. **Nivel 10.** Menú → *Prueba del Despertar*: tres oleadas. Al ganarla eres **Invocador Umbral**.
3. **Extracción.** Los enemigos que derrotes (tú o tus sombras) dejan un eco durante 60 s, con 3 intentos. Los más fuertes se resisten más.
4. **Nivel 40.** Te conviertes en **Soberano Umbral** y desbloqueas *Eclipse del Soberano*.

Rango del cazador: E → D (10) → C (20) → B (35) → A (50) → S (70) → S+ (90).

### Rangos de las sombras

| Rango | Nivel | Vida | Daño |
|---|---|---|---|
| Eco | 1 | x1 | x1 |
| Colmillo | 10 | x1.4 | x1.2 |
| Centinela | 20 | x1.9 | x1.45 (habilidades un 20 % más rápidas) |
| Verdugo | 35 | x2.6 | x1.75 |
| Señor de Guerra | 50 | x3.5 | x2.1 (habilidades un 25 % más potentes) |
| Tirano | 70 | x4.8 | x2.5 |
| Astro Oscuro | 90 | x6.5 | x3 |

Suben de nivel luchando. También puedes hacer que una absorba a otra. Si caen, regresan a los 5 s gastando tu maná; sin maná, tardan 60 s. No rompen bloques ni dañan a jugadores con habilidades de área.

### Comandos (requieren trucos)

- `/scriptevent umbral:menu` — abre el Sistema
- `/scriptevent umbral:nivel 40` — sube a ese nivel
- `/scriptevent umbral:despertar` — despierta sin la prueba

## Habilidades

![Las 89 sombras](docs/sombras.png)

| Sombra de | Habilidad | Tipo | Efecto |
|---|---|---|---|
| Zombi | Mordida Desgarradora | al golpear | Muerde y deja al enemigo sangrando. |
| Aldeano Zombi | Contagio | al golpear | La mordida infecta y se propaga a los enemigos cercanos. |
| Momia | Maldición de Sequía | al golpear | Reseca al enemigo: lo debilita y le roba velocidad. |
| Ahogado | Tridente Abisal | a distancia | Lanza un tridente de agua oscura que empuja. |
| Zombi Helado | Garra Glacial | al golpear | Congela al enemigo en el sitio y le causa daño por frío. |
| Piglin Zombificado | Venganza de la Horda | al golpear | Cada golpe enfurece a todas tus sombras cercanas. |
| Esqueleto | Flecha Perforante | a distancia | Dispara una flecha oscura que atraviesa en línea. |
| Esqueleto Glacial | Flecha Escarchada | a distancia | Flecha helada que ralentiza mucho. |
| Esqueleto Pantanoso | Flecha de Esporas | a distancia | La flecha estalla en una nube tóxica. |
| Esqueleto Reseco | Flecha del Desierto | a distancia | Quita la fuerza y nubla la vista. |
| Esqueleto del Wither | Tajo Marchito | al golpear | Su espada marchita el cuerpo del enemigo. |
| Fantasma | Picado Nocturno | a distancia | Se lanza en picado y golpea muy fuerte. |
| Caballo Esqueleto | Galope Fúnebre | a distancia | Embiste e invoca una descarga sobre el objetivo. |
| Caballo Zombi | Coz Putrefacta | al golpear | Patea lejos al enemigo y le pudre la herida. |
| Nautilo Zombi | Embate Coralino | a distancia | Carga con su concha y astilla la armadura del enemigo. |
| Camello Momia | Tormenta de Arena | a distancia | Levanta arena que ciega y daña a todos alrededor. |
| Zoglin | Furia Ciega | al golpear | Cornea a todo lo que tiene cerca. |
| Araña | Telaraña y Ponzoña | al golpear | Lanza una telaraña que atrapa y ralentiza, y su mordida envenena. |
| Araña de Cueva | Veneno Letal | al golpear | Veneno concentrado que se acumula con cada mordida. |
| Lepisma | Enjambre Roedor | al golpear | Aparece una plaga que muerde muchas veces seguidas. |
| Endermite | Parásito del Vacío | al golpear | Se incrusta en el enemigo y lo teletransporta sin control. |
| Abeja | Aguijón Real | al golpear | Pica con veneno y te cura con miel. |
| Creeper | Detonación Umbral | a distancia | Explota sin morir y sin romper bloques. |
| Slime | Cuerpo Pegajoso | al golpear | Rebota al enemigo y lo deja pegado al suelo. |
| Cubo de Magma | Salto Volcánico | a distancia | Cae sobre el enemigo y deja un charco ardiente. |
| Cubo de Azufre | Gas Sulfúrico | a distancia | Suelta un gas que marea y corroe. |
| Enderman | Paso Fantasma | a distancia | Aparece a la espalda del enemigo y asesta un golpe crítico. |
| Bruja | Caldero Maldito | a distancia | Lanza una pócima al azar: veneno, debilidad, fuego o ceguera. |
| Guardián | Rayo Marino | a distancia | Rayo continuo que aumenta su daño. |
| Guardián Anciano | Maldición del Océano | a distancia | Rayo potente que agota y marca al objetivo. |
| Shulker | Proyectil Ingrávido | a distancia | Eleva al enemigo por los aires para que caiga. |
| Crujidor | Raíces del Jardín Pálido | al golpear | Raíces que inmovilizan y drenan vida. |
| Brisa | Carga de Viento | a distancia | Ráfaga que lanza muy alto a un grupo de enemigos. |
| Warden | Estallido Sónico | a distancia | Onda que atraviesa todo y sume en la oscuridad. |
| Saqueador | Ráfaga de Ballesta | a distancia | Dispara tres virotes seguidos. |
| Vindicador | Hacha del Verdugo | al golpear | Ejecuta a los enemigos con menos de una cuarta parte de vida. |
| Evocador | Colmillos del Suelo | a distancia | Hilera de colmillos que brota bajo los enemigos. |
| Vex | Estocada Espectral | a distancia | Atraviesa al enemigo tres veces ignorando obstáculos. |
| Devastador | Rugido Demoledor | a distancia | Rugido que aturde y arroja a todos a su alrededor. |
| Blaze | Trío Ígneo | a distancia | Tres bolas de fuego que incendian. |
| Ghast | Llanto Explosivo | a distancia | Bola de fuego que explota a gran distancia. |
| Piglin | Codicia Dorada | al golpear | Cada tanto arranca oro del enemigo para ti. |
| Piglin Bruto | Golpe Brutal | al golpear | Hachazo que rompe la guardia: el enemigo recibe más daño. |
| Hoglin | Colmillada Ascendente | al golpear | Lanza al enemigo por los aires y lo remata al caer. |
| Lavagante | Manto de Lava | pasiva | Te da resistencia al fuego y quema a los enemigos próximos. |
| Wither | Tríada de la Ruina | a distancia | Tres cráneos que explotan y marchitan en área. |
| Dragón del End | Aliento del Vacío | a distancia | Aliento que deja una gran zona de energía destructiva. |
| Gólem de Hierro | Puño de Coloso | al golpear | Eleva al enemigo, atrae la atención y te protege. |
| Gólem de Nieve | Ventisca | a distancia | Metralla de nieve que daña y frena. |
| Gólem de Cobre | Pararrayos Viviente | a distancia | Descarga que salta entre varios enemigos. |
| Aldeano | Trato Justo | pasiva | De vez en cuando consigue esmeraldas y Esencia para ti. |
| Vendedor Ambulante | Pócima de Viajero | pasiva | Te vuelve invisible un momento si estás malherido y te cura. |
| Vaca | Leche Purificadora | pasiva | Elimina tus efectos negativos. |
| Champivaca | Estofado Vital | pasiva | Quita el hambre y suelta esporas que confunden al enemigo. |
| Cerdo | Embestida Glotona | a distancia | Embiste y se cura con lo que muerde. |
| Oveja | Vellón Protector | pasiva | Te envuelve en lana que absorbe daño. |
| Gallina | Pluma Ligera | pasiva | Evita que te hagas daño al caer y bombardea con huevos. |
| Conejo | Patada Lunar | al golpear | Patadas veloces y te presta su salto. |
| Caballo | Carga de Caballería | a distancia | Carga que derriba y te contagia su velocidad. |
| Burro | Coz Terca | al golpear | Patea hacia atrás y se vuelve casi inamovible. |
| Mula | Lomo de Hierro | pasiva | Carga con parte del castigo: protege a todas las sombras. |
| Cabra | Topetazo Montés | a distancia | Embestida que lanza lejísimos. |
| Llama | Escupitajo Ácido | a distancia | Escupe y corroe la defensa. |
| Llama Mercader | Lluvia de Escupitajos | a distancia | Escupe a varios enemigos a la vez. |
| Camello | Pisotón del Desierto | a distancia | Pisotea y sacude el suelo. |
| Olfateador | Olfato Ancestral | pasiva | Desentierra semillas y revela enemigos ocultos. |
| Lobo | Instinto de Jauría | al golpear | Hace más daño por cada sombra aliada cercana y provoca sangrado. |
| Gato | Nueve Vidas | al golpear | Araña y cura a la sombra aliada más herida. |
| Ocelote | Acecho Felino | a distancia | Salta desde las sombras con daño doble si la víctima está sana. |
| Zorro | Ladrón Astuto | a distancia | Salta sobre su presa y a veces roba objetos. |
| Panda | Rodada Aplastante | a distancia | Rueda por encima del enemigo y lo aturde. |
| Oso Polar | Zarpazo Ártico | al golpear | Zarpazo amplio que hiela a los que tiene delante. |
| Loro | Eco Burlón | a distancia | Imita ruidos aterradores que espantan al enemigo. |
| Murciélago | Beso Vampírico | al golpear | Drena vida al enemigo y te la entrega. |
| Armadillo | Coraza Rodante | al golpear | Se enrolla y devuelve el golpe con púas. |
| Allay | Melodía Azul | pasiva | Canción que regenera tu maná y sana a tus sombras. |
| Ghast Feliz | Nube Benévola | pasiva | Te regenera y hace caer suavemente a los aliados. |
| Rana | Lengua Látigo | a distancia | Atrapa a distancia y arrastra al enemigo hacia ella. |
| Renacuajo | Potencial Latente | al golpear | Débil, pero aprende rápido y te da experiencia extra. |
| Bacalao | Coletazo | al golpear | Bofetada húmeda que apaga la fuerza del rival. |
| Salmón | Salto a Contracorriente | a distancia | Sale disparado como un torpedo. |
| Pez Tropical | Destello Tropical | a distancia | Un estallido de color que deslumbra a varios enemigos. |
| Pez Globo | Púas Tóxicas | a distancia | Se infla y envenena a todos los que están cerca. |
| Calamar | Tinta Cegadora | a distancia | Chorro de tinta que deja a ciegas. |
| Calamar Brillante | Tinta Luminosa | a distancia | Marca al objetivo y te da visión nocturna. |
| Delfín | Gracia Marina | a distancia | Nado y velocidad para ti, y un golpe sónico al enemigo. |
| Tortuga | Caparazón Ancestral | pasiva | Te cubre con un caparazón que reduce mucho el daño. |
| Ajolote | Regeneración Rosada | al golpear | Muerde y te regenera a ti y al ejército. |
| Nautilo | Espiral Marina | a distancia | Remolino que arrastra a los enemigos hacia el centro. |

## Desarrollo

`BP/scripts/mobs.js` contiene el catálogo (vida, daño, habilidad) y `arte/` las formas, texturas y animaciones de las sombras. Tras editar, ejecuta `node tools/build.mjs` para regenerar los paquetes y el `.mcaddon`.

## Novedades de la v0.4

- **Placa sobre cada sombra**, siempre visible: emblema de rango, nombre, rango, nivel, barra de vida, vida exacta y daño por golpe. Se elige completa, compacta u oculta en *Ajustes*.
- **Ventana del Sistema** con siete pestañas, retratos de las 89 sombras e iconos propios.
- **Interfaz clásica** de reserva: usa el Núcleo agachado, o actívala en *Ajustes*.

Las imágenes `docs/interfaz.png` y `docs/placas.png` son simulaciones hechas con las texturas del add-on, no capturas del juego.

### Actualizar un mundo que ya tienes

1. Haz una copia del mundo (Editar mundo → Copiar mundo).
2. Abre `MonarcaUmbral_v0.9.mcaddon`.
3. En los ajustes del mundo, quita la versión anterior y activa la v0.9 en **Paquetes de comportamiento** y en **Paquetes de recursos**.

El add-on conserva su identificador, así que el progreso guardado sigue siendo válido.

## Novedades de la v0.5

- **Bola de Fuego**: primer arte con modelo 3D propio. Disponible desde el nivel 1 (14 de maná). Al chocar estalla, daña y quema a los enemigos en unos 3 bloques. No rompe bloques ni daña animales.
- Prueba libre, sin gastar maná: `/scriptevent umbral:bola` (requiere trucos).
- Corregidas las patas de las arañas y los tentáculos de los calamares.

`visor/ataques.js` contiene el modelo, la animación y las partículas. Lo usan tanto el add-on como la página de prueba (`visor/index.html`).

## Novedades de la v0.6

- **Sombras con forma de Minecraft**: las 89 usan la silueta de su mob, en negro ahumado, con bordes celestes y ojos brillantes.
- **Surgir**: el enemigo caído deja un charco. Al extraerlo, el charco se abre en espiral y la sombra sale primero con los brazos.
- **Ejército**: al invocar a todas, surgen juntas y en formación desde un charco gigante.
- **Reverencia**: al terminar la pelea se arrodillan ante ti unos segundos. Si vuelve el combate, se levantan.
- **Hundirse**: al guardarlas, vuelven al suelo.

`docs/escena.mp4` es una simulación hecha con los modelos y animaciones del add-on, no una captura del juego.

### Origen de las formas

Las medidas de los mobs parten de [bedrock-samples](https://github.com/Mojang/bedrock-samples), las muestras que Mojang publica para creadores de add-ons. Las texturas, animaciones y efectos son propios. Para regenerarlas (requiere las muestras): `python3 tools/sombras/pintar.py`, `animar.py`, `charco.py` y `velo.py`, y luego `node tools/build.mjs`. Las imágenes de `arte/retratos` ya están incluidas.

## Novedades de la v0.7

- **Sombras intangibles**: el cuerpo es translúcido, con humo que se mueve por dentro, y las extremidades se deshacen.
- **Aura de partículas** pegada a cada sombra: humo, lenguas, trozos que se desprenden y niebla en los pies. Al caminar dejan estela.
- **Al recibir un golpe** se dispersan en humo un instante.
- **Ajustes → Aura de sombra**: completa, ligera o sin aura. Con más de 6 sombras fuera, las demás usan la ligera.

`docs/intangibles.mp4` es una simulación, no una captura del juego.

## Novedades de la v0.8

- **Más humo**, en dos densidades.
- **Luz volumétrica imitada**: resplandor dentro del humo, haces de luz, brillo en el suelo y destellos en los ojos. No ilumina los bloques del mundo.
- **Un aspecto por rango**. Los adornos se suman y se adaptan al cuerpo de cada mob:

| Rango | Nivel | Color | Se añade |
|---|---|---|---|
| Eco | 1 | Celeste | Forma básica |
| Colmillo | 10 | Blanco | Cuernos |
| Centinela | 20 | Verde | Hombreras |
| Verdugo | 35 | Azul | Púas en la espalda y cuchillas |
| Señor de Guerra | 50 | Dorado | Cuernos grandes y corona flotante |
| Tirano | 70 | Rojo | Alas |
| Astro Oscuro | 90 | Violeta | Eclipse y fragmentos en órbita |

`docs/rangos.mp4` es una simulación, no una captura del juego. Colores y adornos: `tools/sombras/rangos.mjs`.

## Novedades de la v0.9

- **Ritual de los jefes** (Warden, Wither, Dragón del End y Guardián Anciano): eclipse, oscuridad, cristales y manos que brotan del charco, y un surgir de 4 segundos con rugido que empuja a los enemigos cercanos. Al regresar tras caer, surgen sin el ritual.
- **Forma de Soberano**: Warden, Wither y Dragón tienen adornos exclusivos y un núcleo de luz en el pecho.
- **Juicio**: la habilidad de los jefes encierra al enemigo en sombra y lo rompe en pedazos. No encierra a otros jefes.
- Prueba (requiere trucos y haber despertado): `/scriptevent umbral:sombra warden 50`. También sirve con `wither`, `ender_dragon` o cualquier mob del bestiario.

`docs/jefe.mp4` es una simulación, no una captura del juego. Diseño de los jefes: `tools/sombras/jefes.mjs`.
