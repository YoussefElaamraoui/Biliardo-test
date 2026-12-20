# ART_DIRECTION — Mortal Biliardo (picchiaduro platform manga)

Stato: **proposta v0, in attesa di approvazione.** Il concept approvato citato nel brief non è ancora stato allegato: queste regole vanno riallineate appena arriva (resta la referenza n.1).

## Gerarchia delle referenze
1. Concept approvato (mancante) → identità visiva complessiva.
2. Clash Royale → proporzioni, silhouette, colori, leggibilità.
3. Super Smash Bros → gameplay, arene, HUD.
4. Manga/anime → matita, inchiostro, tratteggio, effetti.
Tekken è escluso.

## Personaggi
- **Proporzioni:** circa 2,5–3 teste. Testa grande, mani e piedi "a guanto/blocco", arti spessi. Una caratteristica esagerata per personaggio (Nigo: tricipiti a ×1,35 da fermo e ×1,75 nei colpi pesanti; Mario: stecca lunga e kabuto).
- **Silhouette:** ogni personaggio riconoscibile come sagoma nera piena a 64 px di altezza. Test obbligatorio: sprite riempito di nero su fondo chiaro.
- **Contorno:** esterno spesso (2,6–4 px a 320 px di altezza sprite), interno sottile (1,2–2 px), con tremolio irregolare che cambia ogni 2 fotogrammi ("line boil").
- **Colore:** 3–4 tinte piatte per personaggio + 1 accento. Ombre a 2 livelli; il tratteggio incrociato compare solo nelle ombre più profonde. Niente sfumature morbide.
- **Facce:** occhi grandi a mandorla con riflesso bianco, sopracciglia spesse che cambiano con l'azione (normale, arrabbiato, colpito, vittoria). Oggi i modelli hanno facce semplici: vanno ridipinte (vedi ASSET_PIPELINE, fase 2).
- **Palette personaggi (accento HUD):** Nigo viola `#7b4bd6` + verde cappuccio; Mario rosso `#d62828` + nero kabuto.

## Animazione
- Sprite mostrati a **12 fps ("on twos")** sopra un gioco che gira a 60 fps: le posizioni e la telecamera sono fluide, le pose scattano come in un anime.
- Ogni colpo ha 4 tempi: anticipazione (pose tenuta 2–3 frame), azione (1–2 frame con smear), impatto (hit-stop 50–120 ms + fotogramma d'impatto in bianco/nero invertito sui colpi forti), recupero.
- Effetti 2D disegnati sopra: linee di velocità, stelle d'impatto con bordo d'inchiostro, onomatopee (PAF, SBAM!!, DOKAN!!), scia del knockback, polvere all'atterraggio.

## Arene
- Piano principale + 2–3 piattaforme sottili attraversabili dal basso, come Smash.
- Area di gioco sempre più contrastata dello sfondo: sfondo a retino (screentone) e linee sottili, primo piano a colori pieni e contorno spesso.
- Prima arena: tavolo da biliardo gigante sospeso, piattaforme come stecche/rastrelliere, palle giganti sullo sfondo.

## HUD
- Stile Smash: riquadro per giocatore con ritratto manga, **percentuale di danno** (bianco → arancio → rosso), vite, barra super.
- Font corsivo pesante con contorno d'inchiostro, cornici "da vignetta" leggermente storte.
- Indicatore a bolla ai bordi quando un personaggio esce dallo schermo.

## Controllo qualità (ogni personaggio, prima di integrarlo)
Coerenza artistica · proporzioni · silhouette a 64 px · fluidità a 12 fps · coerenza tra frame (niente salti di scala/posizione) · effetti · leggibilità in gioco · prestazioni (60 fps su telefono di fascia media).
