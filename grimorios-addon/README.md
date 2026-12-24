# Grimorios Estelares (Minecraft Bedrock 1.21.90 o superior)

Diez libros de magia 3D originales, con 40 hechizos. La estrella en relieve de la tapa indica la rareza.

![Vista previa](vista-previa.png)

## Instalar
1. Descarga `Grimorios.mcaddon` en el celular y ábrelo con Minecraft.
2. Al crear o editar un mundo, activa **Grimorios Estelares** en *Paquetes de comportamiento* y comprueba que también esté activo en *Paquetes de recursos*. No necesita experimentos.

## Usar
- **Seleccionar el grimorio:** sale de tu mano y se abre frente a ti.
- **Mantener pulsada la pantalla (usar):** lanza el hechizo de la página actual.
- **Agacharse + usar:** pasa la página.
- El maná se recupera solo (8 por segundo). En creativo no se gasta.

## Conseguir
- **Grimorios** (libro cerrado, `grim:grimorios`): recibes uno la primera vez que entras al mundo y puedes fabricar más en la mesa. En creativo abre un menú para elegir; en supervivencia te toca un grimorio al azar: 3 puntas 75 %, 4 puntas 20 %, 5 puntas 5 %.

  | | | |
  |---|---|---|
  | Amatista | Lapislázuli | Amatista |
  | Lapislázuli | Libro | Lapislázuli |
  | Amatista | Diamante | Amatista |
- **Wither y Dragón del End:** sueltan uno de 5 puntas. **Warden y Guardián anciano:** uno de 4 o 5.
- En creativo están todos en el inventario, o con `/give @s grim:fuego`.

## Hechizos (maná)
| Grimorio | Estrella | Página 1 | Página 2 | Página 3 | Página 4 |
|---|---|---|---|---|---|
| Fuego (`grim:fuego`) | 3 | Orbe Ígneo (15) | Anillo de Brasas (25) | Lanza Solar (35) | Alas de Ceniza (30) |
| Agua (`grim:agua`) | 3 | Proyectil de Marea (12) | Manantial Sanador (35) | Prisión de Burbuja (30) | Gran Oleaje (30) |
| Tierra (`grim:tierra`) | 3 | Meteoro de Roca (15) | Muralla Viva (25) | Temblor (30) | Piel de Piedra (35) |
| Viento (`grim:viento`) | 3 | Hoja de Aire (10) | Ráfaga (15) | Torbellino (35) | Paso de Pluma (20) |
| Tormenta (`grim:tormenta`) | 4 | Descarga (25) | Arco en Cadena (30) | Paso Relámpago (25) | Cielo Quebrado (60) |
| Luz (`grim:luz`) | 4 | Lanza de Aurora (18) | Destello (25) | Gracia (45) | Lluvia Radiante (55) |
| Antimagia (`grim:antimagia`) | 5 | Tajo Nulo (12) | Disipar (20) | Embestida Negra (22) | Despertar Vacío (70) |
| Gravedad (`grim:gravedad`) | 5 | Aplastar (25) | Atracción (20) | Ingravidez (30) | Estrella Negra (75) |
| Sangre (`grim:sangre`) | 5 | Lanza Carmesí (18) | Zarcillos (28) | Pacto Escarlata (10) | Marea Carmesí (65) |
| Hueso (`grim:hueso`) | 5 | Púa Ósea (12) | Jaula de Costillas (30) | Lluvia de Púas (55) | Coraza Ósea (45) |

## Modificar
Edita `datos.py`, `arte.py`, `generar.py` o `scripts/` y ejecuta `python3 generar.py` (requiere Pillow y numpy).
