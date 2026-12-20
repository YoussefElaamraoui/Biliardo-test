# TECH_PLAN

- **Motore:** Phaser 4.3.0 (ultima stabile, 10 dicembre 2026), TypeScript, build con Vite, pubblicazione su GitHub Pages. Nessuna API di Phaser 3.
- **Fisica:** propria e deterministica (non Arcade Physics), per controllare knockback, piattaforme attraversabili e bordi.

## Moduli (src/)
| Cartella | Contenuto |
|---|---|
| `core/` | loop a passo fisso 60 Hz, hit-stop, slow-motion |
| `input/` | tastiera, joystick e pulsanti touch, buffer 150 ms |
| `physics/` | gravità, salto e doppio salto, piattaforme, bordi, blast zone |
| `combat/` | mosse da JSON (frame attivi, hitbox, danno, knockback base/crescita, angolo), scudo, schivata, contrattacco |
| `characters/` | macchina a stati per personaggio + mosse speciali |
| `anim/` | sprite a 12 fps sincronizzati con i frame delle mosse |
| `fx/` | linee di velocità, stelle d'impatto, onomatopee, fotogramma d'impatto |
| `ui/` | menu, selezione, HUD %, vittoria/sconfitta |
| `assets/` | caricamento atlas e suoni |

## Formula del knockback
`kb = (base + danno% × crescita) / peso` · hitstun = 0,08 s + kb × 0,032 s · espulsione oltre le blast zone = vita persa.

## Tappe (dal brief)
1. Direzione artistica (questo documento) → **approvazione**
2. Primo personaggio completo (Nigo) → approvazione
3. Arena funzionante + movimento + colpi
4. Speciali, effetti, knockback, rifinitura
5. Secondo personaggio (Mario)
6. Menu, selezione, HUD, schermate finali
