# Paneles MAX7219 para micro:bit (MakeCode)

Extensión de MakeCode para usar **varios paneles MAX7219 a la vez**, cada uno con su propio texto y su propio scroll, desde una sola micro:bit.

Está pensada para los paneles de 4 módulos de 8x8 en cadena (32x8), pero **tú eliges cuántos módulos tiene cada panel**: 4 = 32x8, 8 = 64x8, etc. Se pueden mezclar tamaños distintos en el mismo programa.

Creada en Alicante Maker Lab / Crea Tu Mundo para usar en clase.

## Para qué sirve

Las extensiones habituales de MAX7219 solo manejan **una** pantalla. Esta guarda una imagen por panel y envía cada una a su panel mediante su pin CS, así que puedes tener varios textos moviéndose a la vez sin pausas ni parpadeos.

Probada con una micro:bit V2 y la placa de expansión, con cuatro paneles a la vez (tres de 32x8 y uno de 64x8).

## Cómo añadirla en MakeCode

1. Abre [makecode.microbit.org](https://makecode.microbit.org) y crea un proyecto nuevo.
2. Pulsa el engranaje y elige **Extensiones**.
3. Pega esta dirección y pulsa Enter:

   `https://github.com/alicantemakerlab/Max7219`

4. Aparece una categoría nueva llamada **Paneles**.

## Cableado

Todos los paneles **comparten** tres líneas y cada uno tiene su **propio CS**:

| Panel | micro:bit | Se comparte entre paneles |
|---|---|---|
| DIN | P15 | Sí |
| CLK | P13 | Sí |
| GND | GND | Sí |
| VCC | 5 V | Sí |
| CS del panel 1 | P16 | No |
| CS del panel 2 | P1 | No |
| CS del panel 3 | P2 | No |

Los pines de CS pueden ser otros, siempre que uses uno distinto para cada panel.

**Alimentación.** Con varios paneles, la micro:bit no tiene corriente suficiente. Alimenta los paneles con una fuente de 5 V externa y une su GND con el de la micro:bit. Si la micro:bit se reinicia o se queda colgada, mira primero esto y los cables sueltos.

**Cables.** Si algo no funciona, lo más probable es un cable mal conectado. Etiqueta cada CS para saber cuál revisar.

## Tutorial paso a paso

### 1. Un panel con un texto fijo

Empieza siempre por aquí, para comprobar que el panel y el cableado funcionan.

```
al iniciar:
    iniciar paneles DIN P15 CLK P13
    añadir panel número 1 en el pin CS P16 de 4 módulos de 8x8
    brillo 3

para siempre:
    mostrar texto "HOLA" en panel 1 desplazado 0
```

Si ves HOLA, ya está todo bien. Si sale al revés o espejado, mira el apartado de orientación.

### 2. Un texto con scroll

```
al iniciar:
    iniciar paneles DIN P15 CLK P13
    añadir panel número 1 en el pin CS P16 de 4 módulos de 8x8
    brillo 3

para siempre:
    desplazar texto "Hola mundo" en panel 1
    pausa 40 ms
```

El bloque `desplazar texto` mueve el texto una columna cada vez que se ejecuta. Cuando el texto sale entero por la izquierda, vuelve a entrar por la derecha. La pausa regula la velocidad.

### 3. Varios paneles, cada uno con su texto

El número de cada panel lo eliges tú al añadirlo, y ese mismo número se usa en el resto de bloques. El orden en que escribas las líneas `añadir panel` no cambia qué panel es cuál.

```
al iniciar:
    iniciar paneles DIN P15 CLK P13
    añadir panel número 1 en el pin CS P16 de 4 módulos de 8x8
    añadir panel número 2 en el pin CS P1 de 4 módulos de 8x8
    añadir panel número 3 en el pin CS P2 de 4 módulos de 8x8
    brillo 3

para siempre:
    desplazar texto "Texto uno" en panel 1
    desplazar texto "Texto dos" en panel 2
    desplazar texto "Texto tres" en panel 3
    pausa 40 ms
```

### 4. Un panel más largo

Para un panel de 64x8 (8 módulos en cadena), cambia el número de módulos:

```
añadir panel número 1 en el pin CS P16 de 8 módulos de 8x8
```

Todo lo demás es igual.

### 5. Un texto que no se mueve

Con `mostrar texto ... desplazado X` colocas el texto tú mismo. X = 0 es el borde izquierdo, y un número negativo lo mete por la izquierda. Si lo cambias dentro de un bucle, haces tus propios movimientos.

## Bloques

| Bloque | Qué hace |
|---|---|
| iniciar paneles DIN CLK | Configura el SPI. Va una sola vez, al principio. |
| añadir panel número N en el pin CS de M módulos | Da un número al panel que está en ese pin CS e indica cuántos módulos de 8x8 tiene. Ese número es el que se usa en los demás bloques. |
| brillo | De 0 a 15. Afecta a todos los paneles. |
| orientación | Espejos para corregir cómo sale el texto (ver abajo). |
| mostrar texto en panel desplazado | Dibuja un texto en una posición concreta. |
| desplazar texto en panel | Dibuja el texto y lo mueve una columna. Se llama en cada vuelta del bucle. |
| ancho del texto | Número de columnas que ocupa un texto (6 por letra). |
| borrar panel | Apaga todos los puntos de un panel. |

## Si el texto sale mal (orientación)

El bloque **orientación** tiene tres opciones. Por defecto van en falso y con los módulos habituales de 4 en 1 deberían funcionar.

| Qué ves | Qué activar |
|---|---|
| El texto sale de derecha a izquierda, espejado | espejo horizontal |
| Las letras salen boca abajo | espejo vertical |
| Cada módulo muestra su trozo de texto al revés | espejo dentro de cada módulo |

Pon el bloque `orientación` justo después de añadir los paneles.

## Limitaciones

- La fuente es de 5x7 y solo incluye caracteres ASCII: letras sin tilde, números y signos. Las tildes y la ñ se dibujan como `?`.
- Cada panel se redibuja entero en cada vuelta, así que cuantos más módulos, más lento.
- Todos los paneles comparten brillo.

## Créditos

Basada en el funcionamiento de la extensión [pxt-MAX7219_8x8](https://github.com/alankrantas/pxt-MAX7219_8x8) de Alan Wang (MIT), que sirvió de referencia para saber cómo se mandan los datos a estos módulos. Este código está escrito desde cero para poder manejar varios paneles independientes.

## Licencia

MIT
