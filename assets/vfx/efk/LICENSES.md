# Hero VFX 墨 — licencias

Los efectos de esta carpeta salen de los **ejemplos del editor oficial de Effekseer 1.80.8**
(`Effekseer1.80.8Win.zip`, carpeta `Sample`, https://github.com/effekseer/Effekseer/releases/tag/1808).
Según su `Sample/readme.txt`, **todos esos efectos son CC0**. Effekseer pide, si se puede, citar a Effekseer y al autor:
gracias a Effekseer y a los autores de los ejemplos (AndrewFM, NextSoft y Pierre).

Se pasaron a la paleta Sumi-e con `tools/vfx/efk_sumie.py`, que cambia colores, mezcla, texturas y tope de partículas, y luego los compila con el editor.

| id | ejemplo original (CC0) | uso en el juego |
|---|---|---|
| zan | 01_NextSoft01/Sword1 | `launchSlash`, `kusaThrow`, `backcut` |
| shinobi | 01_AndrewFM01/hit_eff | `bpoExec` 忍殺 |
| taikan | 01_AndrewFM01/actionLines_shockwave | `bpoBreak` 体幹 |
| hi | 01_AndrewFM01/actionLines_radial | `kgPerfect` 避 |
| rai | 01_NextSoft01/MagicThunder | especial de Raijin |
| tp | 01_AndrewFM01/actionLines_halo | `teleportToSword` |
| slam | 01_Pierre01/SonicBoom | slam contundente fuerte, remates 危 de jefe |
| henge | 01_AndrewFM01/magic_circle | `kgSynFX` (Henge y sinergias) |
| chest | 01_NextSoft01/MagicHeal1 | `chestOpen` (dorado ×1,5) |
| boss | 01_AndrewFM01/boss_death | muerte de Ō-oni, Karura y Ōmukade |

El runtime (`engine/effekseer/effekseer.min.js` + `effekseer.wasm`, EffekseerForWebGL 1.80.8) es **MIT**: ver `engine/effekseer/LICENSE`.
