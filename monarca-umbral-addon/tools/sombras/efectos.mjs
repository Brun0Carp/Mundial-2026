// Partículas y tamaños de las sombras. El formato de las partículas es el de visor/ataques.js.
export const PART = {
  sombra_disperso: { n: 16, radio: 0.45, v: [0.8, 2.6], vida: [0.4, 1], tam: 0.2, crece: 0.18, g: 0.6, roce: 3, tile: 2, grad: [[0, "05070c", 0.9], [0.5, "05070c", 0.6], [1, "101a28", 0]] },
  sombra_humo: { n: 3, radio: 0.45, v: [0.15, 0.6], vida: [0.9, 1.8], tam: 0.16, crece: 0.3, g: 0.45, roce: 1.4, tile: 2, grad: [[0, "05070c", 0], [0.2, "05070c", 0.75], [0.7, "0a1018", 0.4], [1, "101a28", 0]] },
  sombra_motas: { n: 2, radio: 0.7, v: [0.1, 0.4], vida: [0.8, 1.7], tam: 0.06, g: 0.9, roce: 1, tile: 0, suma: true, grad: [[0, "ffffff", 0], [0.15, "cfeaff", 1], [0.7, "5ab0ff", 0.8], [1, "1f5fae", 0]] },
  sombra_brote: { n: 26, radio: 0.35, v: [3, 7], vida: [0.35, 0.9], tam: 0.17, g: -9, roce: 1.5, rebote: 0.2, tile: 0, grad: [[0, "0a1420", 1], [0.6, "05070c", 0.9], [1, "05070c", 0]] },
  sombra_brillo: { n: 22, radio: 0.4, v: [2, 5.5], vida: [0.4, 1], tam: 0.08, g: -4, roce: 1.6, tile: 0, suma: true, grad: [[0, "ffffff", 1], [0.4, "8fd0ff", 1], [1, "2a70c8", 0]] },
};
export const ESCALA = { cave_spider: 0.7, wither_skeleton: 1.2, husk: 1.06, slime: 2, magma_cube: 2, elder_guardian: 1.8, ghast: 0.6, happy_ghast: 0.6, wither: 1.6, ender_dragon: 1.4, polar_bear: 1.2, turtle: 1.2, witch: 0.9375, villager_v2: 0.9375, wandering_trader: 0.9375, vindicator: 0.9375, evocation_illager: 0.9375, pillager: 0.9375, rabbit: 0.6, phantom: 0.9, donkey: 0.87, mule: 0.92, squid: 1.3, glow_squid: 1.3, frog: 1.1 };
