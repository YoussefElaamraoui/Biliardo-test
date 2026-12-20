# ART_DIRECTION — Mortal Biliardo (picchiaduro platform 2D)

Stato: **v1, direzione definitiva ricevuta il 20/12/2026.** Il concept approvato è arrivato (illustrazione arancio/blu con personaggi compatti in volo). Le immagini di riferimento non sono nel repository pubblico perché coperte da copyright: restano solo come studio.

## Regola di base
- **Il mondo** ha la grafica del concept: illustrazione 2D, contorni neri spessi e puliti, colori saturi, cel-shading, bagliore chiaro attorno ai personaggi, effetti d'azione enormi (scie, fulmini, linee di velocità), sfondi illustrati in prospettiva dinamica.
- **I personaggi** hanno proporzioni, forme e leggibilità da Clash Royale.
- **Il combattimento** ha la dinamica di Super Smash Bros (anche le schermate di platform fighter 2D inviate: piattaforme piatte e leggibili davanti a sfondi dipinti).
Le tre parti si sviluppano separatamente e poi si integrano. Non si copia né il concept né Clash Royale.

## Personaggi (sostituisce la versione v0)
- **Proporzioni compatte:** testa grande e riconoscibile, corpo robusto, mani e piedi esagerati, armature e armi sovradimensionate. Niente anatomia realistica, niente corpi sottili o allungati.
- **Facce semplici ma caratteristiche:** occhi piccoli con pupilla nera, sopracciglia nere molto spesse, bocca grande con denti nelle espressioni forti (come nel concept). Niente facce anime dettagliate.
- **Silhouette:** riconoscibile come sagoma nera a 64 px.
- **Contorni:** neri, spessi e puliti all'esterno (≈3 px su sprite da 320 px), sottili all'interno.
- **Ombre:** cel-shading a 3 toni con leggera grana illustrata; bagliore caldo sul bordo (rim light) come nel concept. Il tratteggio manga è eliminato.
- **Colori:** vivaci e contrastati, 3–4 tinte per personaggio + oro per le finiture.
- **Coerenza:** stesse proporzioni, colori e accessori in ritratto, concept, idle, movimento, attacchi e speciali.
- **Nigo (primo personaggio):** cappuccio viola reale, finiture oro, guanti di cuoio enormi, tricipiti esagerati. Tre varianti di proporzioni in `assets/sprites/nigo_variants.png`: quella scelta diventa il modello per tutti.

## Animazione
- Sprite mostrati a **12 fps ("on twos")** sopra un gioco che gira a 60 fps: le posizioni e la telecamera sono fluide, le pose scattano come in un anime.
- Ogni colpo ha 4 tempi: anticipazione (pose tenuta 2–3 frame), azione (1–2 frame con smear), impatto (hit-stop 50–120 ms + fotogramma d'impatto in bianco/nero invertito sui colpi forti), recupero.
- Effetti 2D disegnati sopra nello stile del concept: scie colorate, fulmini bianchi, linee di velocità, stelle d'impatto con bordo nero, scia del knockback, polvere all'atterraggio.

## Arene
- Piano principale + 2–3 piattaforme sottili attraversabili dal basso, come Smash.
- Area di gioco sempre più contrastata dello sfondo: piattaforme piatte a colori pieni con contorno spesso, sfondo dipinto più morbido e meno saturo.
- Prima arena: tavolo da biliardo gigante sospeso, piattaforme come stecche/rastrelliere, palle giganti sullo sfondo.

## HUD
- Stile Smash: riquadro per giocatore con ritratto manga, **percentuale di danno** (bianco → arancio → rosso), vite, barra super.
- Font corsivo pesante con contorno d'inchiostro, cornici "da vignetta" leggermente storte.
- Indicatore a bolla ai bordi quando un personaggio esce dallo schermo.

## Controllo qualità (ogni personaggio, prima di integrarlo)
Coerenza artistica · proporzioni · silhouette a 64 px · fluidità a 12 fps · coerenza tra frame (niente salti di scala/posizione) · effetti · leggibilità in gioco · prestazioni (60 fps su telefono di fascia media).
