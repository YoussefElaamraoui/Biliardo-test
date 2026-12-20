# ASSET_PIPELINE

## Limite tecnico da sapere subito
Non posso dipingere a mano illustrazioni raster fotogramma per fotogramma. Le strade realistiche sono due:

| | **A. Modelli 3D → sprite 2D inchiostrati (proposta)** | B. Vettoriale disegnato in codice |
|---|---|---|
| Come | Modelli CC0 animati, renderizzati offline con un filtro manga (inchiostro, tratteggio, colori piatti) e salvati come sprite sheet | Personaggi costruiti a pezzi (SVG/canvas) e animati a ossa |
| Pro | Animazioni vere e complete per tutte le 13 azioni del brief, frame coerenti, proporzioni chibi da Clash Royale già pronte | Proporzioni e facce libere |
| Contro | Facce e anatomia partono dal modello e vanno ritoccate | Ogni posa a mano, personaggi più poveri, molte più ore per animazione |

Il gioco resta 2D (Phaser + sprite sheet): il 3D serve solo nella fabbrica degli sprite, come fanno vari giochi 2D commerciali.

## Fonti e licenze
| Fonte | Uso | Licenza | Stato |
|---|---|---|---|
| KayKit Character Pack: Adventures 1.0 (Kay Lousberg) | Corpi, rig, 75 animazioni | CC0, uso commerciale, nessuna attribuzione | In uso |
| Kenney.nl | UI e prototipi arena | CC0 | Da valutare |
| OpenGameArt / itch.io | Effetti, suoni | Varia: verificare caso per caso | Nessun asset importato |
| Clash Royale, Smash, ArtStation | Solo studio visivo | Copyright: **mai importare** | — |

Regola: nessun file entra in `assets/` senza riga in questa tabella (fonte, autore, licenza, link).

## Fasi per ogni personaggio
1. **Design:** foglio personaggio (fronte, 3/4, lato, retro, ritratto) → approvazione.
2. **Ritocco:** ridipingere faccia e dettagli nell'atlas texture (occhi anime, sopracciglia, accessori), scalare le ossa per l'esagerazione (es. tricipiti).
3. **Bake:** `tools/sheet.html` renderizza ogni azione a 12 fps, 320 px di altezza, sfondo trasparente → `assets/sprites/<nome>.png` + JSON atlas.
4. **Controllo:** anteprima dei frame affiancati, test silhouette a 64 px, controllo che i piedi restino sulla stessa linea in tutti i frame.
5. **Integrazione:** atlas caricato in Phaser, hitbox definite per frame in JSON.

## Prova fatta
`assets/sprites/nigo_sheet_v0.png`: Nigo cotto con la pipeline A (viste, idle, corsa, pugno, tricipite, danno, salto, speciale, vittoria). Aggiornato alla direzione v1: colori Clash Royale, faccia ridipinta (decalcomania disegnata sulla testa, 5 espressioni: normale, arrabbiato, concentrato, colpito, felice), occhi originali cancellati dal modello. `assets/sprites/nigo_variants.png`: le 3 varianti di proporzioni da cui scegliere. Livello attuale: tra 2 e 3 su 5.
