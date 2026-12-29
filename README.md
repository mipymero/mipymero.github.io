# Mipymero

Un juego de decisiones. Empiezas vendiendo en la puerta de tu casa y tienes 60 días para levantar tu negocio en La Habana.

Para jugar: https://mipymero.github.io

## Remate (voleibol)

Juego en `voleibol/` (HTML, canvas y JavaScript, sin compilación). Tres modos: playa 2x2, cancha 3x3 y cancha 6x6 con puestos, rotaciones y líbero. Cada persona lleva a un solo jugador; los puestos vacíos los juegan bots.

- `index.html`: pantallas y estilos. `juego.js`: física, reglas, bots, dibujo y juego en línea.
- `servidor/`: Worker de Cloudflare que sirve el juego y reenvía los mensajes de las salas. Se prueba con `npx wrangler dev` y se sube con `npx wrangler deploy` desde esa carpeta.
- Publicado en https://remate.ramonabrahamlabrada.workers.dev
- Cada toque tiene su velocidad: el remate sale tenso y rápido; la recepción y la colocación llevan suspensión (`sus` en `paso`) y se quedan un momento arriba.
- Cada jugador tiene apodo, ventaja, frases y festejo (`CAR` y `DON` en `juego.js`).
- La primera vez se ofrece un tutorial jugable de 11 lecciones (`TUT` en `juego.js`); luego está en "Cómo se juega".
- Partidos: un set a 11 o al mejor de tres a 11 (el tercero a 7), por dos de ventaja y con tope de cuatro puntos más. En el teléfono se juega en vertical. Al colocar, la palanca escoge a quién: un lado, atrás (zaguero) o, sin moverla, rápida al más cercano. Relámpago: si el rematador salta antes del pase (con buen recibo) y se pulsa Colocar con él en el aire, la pelota le va directa y el remate sale más duro.
- Torneo: 16 equipos, de octavos a la final (al mejor de 3); cada ronda el rival es más fuerte (`NIV` en `juego.js`). Si pierdes, quedas fuera. Se guarda solo. En línea, quien entra con el código juega en el mismo equipo; la sala lleva el cuadro (`red.sala.to`) y quien la creó avanza de ronda.
- Los equipos de bots tienen estilo propio (`TAC`: pegan duro, rápidos, fintas, bloqueo, defensa). Tras cada punto festejan juntos (`festejo`). `Récords` guarda en el teléfono los números y los últimos partidos.
- Una cruz pequeña dice dónde cae la pelota (`caida`). En el segundo toque hay dos botones: Colocar la coloca y Rematar ataca por sorpresa (`segundo`). La ayuda al moverte solo te lleva sola en Mucha. Un saque que no pasa la net es punto del rival: nadie de su equipo lo puede tocar.
- Repetición en cámara lenta (`rep`), solo contra bots. Música del menú hecha con código (`musica`). Uniforme y nombre del equipo (`UNI`); en línea manda el de quien crea la sala. Liga de tres divisiones (`lig`) y rango por puntos (`RAN`), guardados en el teléfono.
- El juego también puede servirse desde `https://mipymero.github.io/voleibol/`: ahí las salas y las cuentas se piden al Worker (`SRV` en `juego.js`, `CASAS` en `servidor/cuentas.js`).
- Interfaz negra y dorada: los colores están en `:root` y en el bloque «Piel» de `index.html`. Las fotos de las tarjetas y el fondo salen del propio juego en 3D. Viñeta de quien hace el punto: `luce` y `retrato` (`3d/fuente.js`).
- Entrenamiento: siete ejercicios que se repiten sin marcador (recibir, colocar, rematar, relámpago, bloquear, sacar y libre), solo o en línea con el mismo código de sala.
- Se dibuja en 3D (`?2d` fuerza el dibujo de antes). Código en `voleibol/3d`, se junta en `voleibol/tres.js` con `TRES=<carpeta con three@0.188.0 y esbuild> sh voleibol/3d/arma.sh`. Si el teléfono no puede con WebGL, sigue en 2D.
- En línea, los teléfonos se conectan directo (WebRTC, señales por el Worker) y, si la red no lo permite, juegan por el Worker. El contador de ms sale bajo el marcador.
- En línea, quien crea la sala simula el partido. Si esa persona se va, la sala se cierra.
