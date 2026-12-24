// Datos de cada forma. La vida, velocidad y ataque reales están en ../entities/player.json
export const FORMAS = [
  {"num": 1, "id": "cow", "nombre": "Vaca", "vida": 10, "velocidad": 0.85, "efectos": [["resistance", 0]], "habilidad": "Leche curativa", "descripcion": "Quita los efectos malos y te cura 2 corazones", "espera": 30},
  {"num": 2, "id": "pig", "nombre": "Cerdo", "vida": 10, "velocidad": 0.95, "efectos": [], "habilidad": "Olfato de trufas", "descripcion": "Desentierra comida del suelo (sobre tierra o pasto)", "espera": 20},
  {"num": 3, "id": "sheep", "nombre": "Oveja", "vida": 8, "velocidad": 0.9, "efectos": [], "habilidad": "Comer pasto", "descripcion": "Te comes el pasto de abajo: te cura y sueltas lana", "espera": 10},
  {"num": 4, "id": "chicken", "nombre": "Gallina", "vida": 4, "velocidad": 1.0, "efectos": [["slow_falling", 0]], "habilidad": "Ráfaga de huevos", "descripcion": "Dispara 5 huevos que dañan y frenan", "espera": 6},
  {"num": 5, "id": "rabbit", "nombre": "Conejo", "vida": 3, "velocidad": 1.4, "efectos": [["jump_boost", 2]], "habilidad": "Súper salto", "descripcion": "Un gran salto hacia donde miras", "espera": 3},
  {"num": 6, "id": "wolf", "nombre": "Lobo", "vida": 8, "velocidad": 1.3, "efectos": [], "habilidad": "Aullido", "descripcion": "Te da fuerza y velocidad, y debilita a los monstruos cercanos", "espera": 25},
  {"num": 7, "id": "zombie", "nombre": "Zombi", "vida": 20, "velocidad": 0.85, "efectos": [["resistance", 0]], "habilidad": "Mordida infecciosa", "descripcion": "Muerde al que miras y te cura", "espera": 6},
  {"num": 8, "id": "skeleton", "nombre": "Esqueleto", "vida": 20, "velocidad": 1.0, "efectos": [], "habilidad": "Lluvia de flechas", "descripcion": "Dispara 3 flechas a la vez", "espera": 4},
  {"num": 9, "id": "creeper", "nombre": "Creeper", "vida": 20, "velocidad": 0.9, "efectos": [], "habilidad": "Explosión", "descripcion": "Explotas sin hacerte daño", "espera": 12},
  {"num": 10, "id": "spider", "nombre": "Araña", "vida": 16, "velocidad": 1.2, "efectos": [["night_vision", 0]], "habilidad": "Telaraña", "descripcion": "Atrapa y envenena al que miras. Además trepas paredes manteniendo saltar", "espera": 7},
  {"num": 11, "id": "enderman", "nombre": "Enderman", "vida": 40, "velocidad": 1.3, "efectos": [], "habilidad": "Teletransporte", "descripcion": "Apareces en el bloque que miras (hasta 32 bloques)", "espera": 4},
  {"num": 12, "id": "blaze", "nombre": "Blaze", "vida": 20, "velocidad": 1.0, "efectos": [["fire_resistance", 0]], "habilidad": "Bolas de fuego", "descripcion": "Lanza 3 bolas de fuego seguidas", "espera": 6},
  {"num": 13, "id": "iron_golem", "nombre": "Gólem de hierro", "vida": 100, "velocidad": 0.7, "efectos": [["resistance", 1]], "habilidad": "Golpe sísmico", "descripcion": "Golpea el suelo y manda a volar a los que estén cerca", "espera": 10},
  {"num": 14, "id": "bat", "nombre": "Murciélago", "vida": 6, "velocidad": 1.1, "efectos": [["slow_falling", 0], ["night_vision", 0]], "habilidad": "Aleteo", "descripcion": "Un impulso para volar; repítelo para seguir en el aire", "espera": 0.6},
];
