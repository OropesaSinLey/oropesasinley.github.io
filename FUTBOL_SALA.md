# Minijuego de fútbol sala

## Resumen

El minijuego utiliza la pista de fútbol sala existente en el mapa (`PISTAS.L`
con `id: 'futsal'`). No redibuja el suelo ni las líneas del campo y no
modifica la geometría real de las porterías del escenario.

El módulo principal es [futbol_sala.js](futbol_sala.js). Se carga desde
`index.html` después del resto de scripts del juego.

## Cómo iniciar una partida

1. Arranca el juego y ve a la pista de fútbol sala, junto a Santi.
2. Acércate al punto `F` situado a la izquierda de Santi.
3. Pulsa `E` para abrir el selector.
4. Elige una modalidad:
   - `0`: tanda de penaltis.
   - `1`: partido a un gol.
   - `2`: partido a dos goles.
5. La inscripción cuesta `10 €`.
6. Durante el juego:
   - `K` chuta o lanza un penalti.
   - El clic izquierdo realiza la misma acción.
   - En la tanda, `K` o el clic izquierdo sirven también para intentar
     detener el lanzamiento de la IA.
   - La dirección lateral del disparo depende de la orientación de la vista.

El punto `F` se oculta durante la actividad y vuelve a aparecer al terminar.

## Partido normal

El partido es un enfrentamiento 1 contra 1:

- El jugador y la IA empiezan en áreas opuestas.
- El balón se reinicia en el centro después de cada gol.
- El jugador vuelve a su área inicial después de cada reinicio.
- La IA sigue el balón con aceleración, frenado y una anticipación básica.
- El balón tiene velocidad, gravedad, fricción, rebote y rotación visual.
- Las bandas hacen rebotar el balón.
- Los fondos hacen rebotar el balón excepto cuando cruza el ancho válido
  de una portería.
- El gol solo se concede cuando el balón cruza la línea de gol dentro del
  ancho de la portería.

## Tanda de penaltis

La tanda se juega a tres lanzamientos como máximo y gana quien llega primero
a dos goles.

1. El jugador lanza primero.
2. La dirección lateral del tiro se toma de la orientación de la cámara.
3. Tras el lanzamiento hay una cuenta atrás visual de `2`, `1`, `0`.
4. La IA aparece en el área de lanzamiento, detrás del balón.
5. La IA hace una pequeña carrera y lanza hacia la portería del jugador.
6. El jugador puede intentar parar con `K` o clic izquierdo.
7. Si el balón golpea al portero antes de cruzar la línea, se detiene y cuenta
   como parada.
8. Solo se concede gol si el balón cruza la línea sin haber sido bloqueado.

La cámara cambia de orientación al colocarse como portero para mirar hacia el
centro del campo. La posición del portero se ajusta para conservar la
visibilidad del balón y del jugador.

## Economía y resultado

- Inscripción: `-10 €`.
- Victoria: `+20 €`.
- Derrota: no se añade una recompensa y se muestra `-10 €`, correspondiente
  a la inscripción.
- La pantalla final muestra `Ganado` o `Perdido`.

La tanda y los partidos normales utilizan la misma inscripción y el mismo
resultado económico.

## Archivos modificados

- `futbol_sala.js`: lógica del minijuego, física, IA, controles, cámara,
  marcador, penaltis y economía.
- `index.html`: carga del módulo con versión de caché.
- `misiones.js`: permite ocultar el punto de interacción durante el partido.

El nombre `futbol_sala.js` se reserva para esta pista. El nombre
`futbol.js` queda disponible para una futura versión de fútbol 11.

## Prueba local

El proyecto no necesita compilación ni dependencias de Node. Es recomendable
servirlo por HTTP para que todos los recursos se carguen igual que en
producción:

```powershell
cd C:\Users\alber\Desktop\oropesasinley.github.io-main
python -m http.server 8000
```

Abrir `http://localhost:8000` y utilizar `Ctrl + F5` después de cada cambio
de JavaScript para evitar la caché.

### Lista de comprobación

- El juego carga sin errores en la consola.
- El punto `F` aparece junto a Santi.
- El selector responde a `0`, `1` y `2`.
- La inscripción descuenta `10 €`.
- El balón responde a `K` y al clic izquierdo.
- El jugador puede marcar y la IA puede marcar.
- El balón rebota en bandas y fondos fuera de la boca de gol.
- Un balón detenido por el portero no cuenta como gol.
- La IA aparece detrás del balón durante su penalti.
- La cuenta atrás muestra `2`, `1` y `0`.
- La pantalla final muestra `Ganado` o `Perdido`.
- La recompensa mostrada es `+20 €` o `-10 €`.

## Procedimiento para entregar al dueño

Esta copia local no contiene `.git` ni un remoto, por lo que no se puede crear
una rama o un pull request desde ella. El procedimiento correcto cuando se
tenga acceso al repositorio es:

```powershell
git clone URL_DEL_REPOSITORIO
cd NOMBRE_DEL_REPOSITORIO
git switch -c feature/futbol-sala
```

Después se copian los archivos modificados (`futbol_sala.js`, `index.html`,
`misiones.js` y `FUTBOL_SALA.md`) al clon, se ejecuta la lista de comprobación
y se revisan los cambios:

```powershell
git status
git diff --check
git diff -- futbol_sala.js index.html misiones.js FUTBOL_SALA.md
```

Si todo está correcto:

```powershell
git add futbol_sala.js index.html misiones.js FUTBOL_SALA.md
git commit -m "Add futsal minigame"
git push -u origin feature/futbol-sala
```

Finalmente se abre un pull request desde
`feature/futbol-sala` hacia la rama que el dueño utilice como principal,
normalmente `main`. El PR debe incluir:

- Resumen funcional del minijuego.
- Controles y modalidades.
- Coste y recompensa.
- Evidencia de la prueba local.
- Nota de que no se han modificado las porterías reales del mapa.
- Cualquier limitación observada durante la prueba.

El dueño puede revisar el PR, probarlo en su clon y decidir si lo integra.
Hasta que lo apruebe, no se debe mezclar la rama con `main` ni publicar los
cambios.
