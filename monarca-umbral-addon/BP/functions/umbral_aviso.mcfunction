scoreboard objectives add umbral_t dummy
scoreboard players add @a[tag=!umbral_ok] umbral_t 1
execute as @a[tag=!umbral_ok,scores={umbral_t=300}] run titleraw @s actionbar {"rawtext":[{"text":"§cMonarca Umbral: scripts apagados"}]}
execute as @a[tag=!umbral_ok,scores={umbral_t=300..}] run tellraw @s {"rawtext":[{"text":"§c[Monarca Umbral] El paquete cargó, pero tu Minecraft no puede ejecutar sus scripts. Actualiza el juego a 1.21.90 o superior."}]}
scoreboard players set @a[tag=!umbral_ok,scores={umbral_t=300..}] umbral_t 0
