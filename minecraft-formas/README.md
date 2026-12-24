# Formas de Mobs (addon para Minecraft Bedrock)

Mata **5 veces** a un mob y transfórmate en él: su aspecto, vida, velocidad, resistencia y una habilidad propia.

**Requiere Minecraft 1.26.70 o superior.** No hacen falta los experimentos.

## Instalar en el celular

1. Descarga `FormasDeMobs.mcaddon` y ábrelo con Minecraft.
2. Crea o edita un mundo y activa **Formas de Mobs** en *Paquetes de comportamiento*.
   Comprueba que también quede activo en *Paquetes de recursos*.
3. Haz una copia del mundo si ya tenías uno que te importe.

## Cómo se juega

Al entrar recibes dos objetos, que no se pierden al morir:

- **Cristal de Formas**: abre el menú para transformarte (se rehace con vidrio + hueso).
- **Garra de Habilidad**: usa la habilidad de tu forma (se rehace con pedernal + hueso).

| Mob | Corazones | Velocidad | Pasiva | Habilidad |
|---|---|---|---|---|
| Vaca | 5 | x0.85 | Resistencia I | Leche curativa |
| Cerdo | 5 | x0.95 | - | Desentierra comida |
| Oveja | 4 | x0.9 | - | Come pasto: cura y da lana |
| Gallina | 2 | x1 | Caída lenta | Ráfaga de huevos |
| Conejo | 1.5 | x1.4 | Salto | Súper salto |
| Lobo | 4 | x1.3 | Más ataque | Aullido |
| Zombi | 10 | x0.85 | Resistencia I | Mordida que cura |
| Esqueleto | 10 | x1 | - | Lluvia de flechas |
| Creeper | 10 | x0.9 | - | Explosión |
| Araña | 8 | x1.2 | Visión nocturna, trepa paredes | Telaraña |
| Enderman | 20 | x1.3 | Más ataque | Teletransporte |
| Blaze | 10 | x1 | Inmune al fuego | Bolas de fuego |
| Gólem de hierro | 50 | x0.7 | Resistencia II, sin retroceso, mucho ataque | Golpe sísmico |
| Murciélago | 3 | x1.1 | Caída lenta, visión nocturna | Aleteo para volar |

Al morir vuelves a ser humano, pero conservas las formas desbloqueadas.

## Limitaciones

- El cuerpo cambia de aspecto, no de tamaño de colisión: de gallina no cabes por huecos de un bloque.
- En primera persona sigues viendo tu brazo. La armadura puede verse mal puesta en formas no humanas.
- No es compatible con otros addons que también modifiquen al jugador (`player.json`).

## Cambiar cosas

- Muertes necesarias: `MUERTES` en `BP/scripts/main.js`.
- Habilidades: `BP/scripts/habilidades.js`. Espera y textos: `BP/scripts/formas.js`.
- Vida, velocidad y ataque: grupos `formas:*` en `BP/entities/player.json`.

Después de cambiar algo, sube la versión en los dos `manifest.json` y vuelve a comprimir `BP` y `RP` en el `.mcaddon`.
