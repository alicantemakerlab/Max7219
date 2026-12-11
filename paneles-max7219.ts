// Extensión para varios paneles MAX7219 (cada panel son varios módulos de 8x8 en cadena).
// Tú eliges cuántos módulos tiene cada panel: 4 = 32x8, 8 = 64x8, etc.
// Todos comparten DIN y CLK. Cada panel tiene su propio pin CS.
// Cada panel guarda su imagen en una lista de columnas (buffer): 8 por cada módulo.
// Cada columna del buffer es un número de 8 bits: el bit 0 es la fila de arriba.

//% weight=100 color=#2E7D32 icon="\uf26c" block="Paneles"
namespace paneles {


    // Si el texto sale al revés, se cambian estas dos con el bloque "orientación"
    let invertirX = false     // espeja el panel de izquierda a derecha
    let invertirY = false     // espeja el panel de arriba a abajo
    let invertirModulo = false  // espeja las 8 columnas dentro de cada módulo de 8x8

    let pinesCS: DigitalPin[] = []   // pin CS de cada panel
    let buffers: number[][] = []     // imagen de cada panel
    let posiciones: number[] = []    // posición del texto de cada panel (para el scroll)
    let modulosPanel: number[] = []  // cuántos módulos de 8x8 tiene cada panel (4 = 32x8, 8 = 64x8)
    let numerosPanel: number[] = []  // número que el usuario ha dado a cada panel

    // Fuente 5x7. Cada carácter son 5 columnas (10 cifras hexadecimales).
    // Empieza en el espacio (código 32) y acaba en la ~ (código 126).
    const FUENTE = Buffer.fromHex(
        "0000000000" +  // espacio
        "00005F0000" +  // !
        "0007000700" +  // "
        "147F147F14" +  // #
        "242A7F2A12" +  // $
        "2313086462" +  // %
        "3649552250" +  // &
        "0005030000" +  // '
        "001C224100" +  // (
        "0041221C00" +  // )
        "14083E0814" +  // *
        "08083E0808" +  // +
        "0050300000" +  // ,
        "0808080808" +  // -
        "0060600000" +  // .
        "2010080402" +  // /
        "3E5149453E" +  // 0
        "00427F4000" +  // 1
        "4261514946" +  // 2
        "2141454B31" +  // 3
        "1814127F10" +  // 4
        "2745454539" +  // 5
        "3C4A494930" +  // 6
        "0171090503" +  // 7
        "3649494936" +  // 8
        "064949291E" +  // 9
        "0036360000" +  // :
        "0056360000" +  // ;
        "0814224100" +  // <
        "1414141414" +  // =
        "0041221408" +  // >
        "0201510906" +  // ?
        "324979413E" +  // @
        "7E1111117E" +  // A
        "7F49494936" +  // B
        "3E41414122" +  // C
        "7F4141221C" +  // D
        "7F49494941" +  // E
        "7F09090901" +  // F
        "3E4149497A" +  // G
        "7F0808087F" +  // H
        "00417F4100" +  // I
        "2040413F01" +  // J
        "7F08142241" +  // K
        "7F40404040" +  // L
        "7F020C027F" +  // M
        "7F0408107F" +  // N
        "3E4141413E" +  // O
        "7F09090906" +  // P
        "3E4151215E" +  // Q
        "7F09192946" +  // R
        "4649494931" +  // S
        "01017F0101" +  // T
        "3F4040403F" +  // U
        "1F2040201F" +  // V
        "3F4038403F" +  // W
        "6314081463" +  // X
        "0708700807" +  // Y
        "6151494543" +  // Z
        "007F414100" +  // [
        "0204081020" +  // \
        "0041417F00" +  // ]
        "0402010204" +  // ^
        "4040404040" +  // _
        "0001020400" +  // `
        "2054545478" +  // a
        "7F48444438" +  // b
        "3844444420" +  // c
        "384444487F" +  // d
        "3854545418" +  // e
        "087E090102" +  // f
        "0C5252523E" +  // g
        "7F08040478" +  // h
        "00447D4000" +  // i
        "2040443D00" +  // j
        "7F10284400" +  // k
        "00417F4000" +  // l
        "7C04180478" +  // m
        "7C08040478" +  // n
        "3844444438" +  // o
        "7C14141408" +  // p
        "081414187C" +  // q
        "7C08040408" +  // r
        "4854545420" +  // s
        "043F444020" +  // t
        "3C4040207C" +  // u
        "1C2040201C" +  // v
        "3C4030403C" +  // w
        "4428102844" +  // x
        "0C5050503C" +  // y
        "4464544C44" +  // z
        "0008364100" +  // {
        "00007F0000" +  // |
        "0041360800" +  // }
        "0804081008"    // ~
    )

    // Envía un registro y un dato a un módulo
    function escribir(dato1: number, dato2: number) {
        pins.spiWrite(dato1)
        pins.spiWrite(dato2)
    }

    // Envía la misma orden a todos los módulos de un panel
    function ordenATodos(cs: DigitalPin, modulos: number, registro: number, valor: number) {
        pins.digitalWritePin(cs, 0)
        for (let m = 0; m < modulos; m++) {
            escribir(registro, valor)
        }
        pins.digitalWritePin(cs, 1)
    }

    // Manda la imagen de un panel a todos sus módulos.
    // En estos módulos cada registro (1 a 8) es una FILA del módulo,
    // y cada bit de ese registro es una columna (el bit 0 es la de la izquierda).
    // El registro 1 es la fila de abajo y el 8 la de arriba.
    function enviarPanel(panel: number) {
        let cs = pinesCS[panel]
        let modulos = modulosPanel[panel]
        let columnas = modulos * 8
        for (let r = 0; r < 8; r++) {
            // Fila del texto que corresponde a este registro (el bit 0 del buffer es la fila de arriba)
            let fila = 7 - r
            if (invertirY) {
                fila = r
            }
            pins.digitalWritePin(cs, 0)
            // El primer dato enviado llega al último módulo de la cadena
            for (let m = modulos - 1; m >= 0; m--) {
                let dato = 0
                for (let j = 0; j < 8; j++) {
                    // Columna del panel que corresponde al bit j de este módulo
                    let x = m * 8 + j
                    if (invertirModulo) {
                        x = m * 8 + (7 - j)   // columnas del módulo al revés
                    }
                    if (invertirX) {
                        x = columnas - 1 - x  // todo el panel al revés
                    }
                    // Si el punto está encendido en el buffer, enciende el bit j
                    if ((buffers[panel][x] >> fila) & 1) {
                        dato = dato | (1 << j)
                    }
                }
                escribir(r + 1, dato)
            }
            pins.digitalWritePin(cs, 1)
        }
    }

    // Devuelve la posición interna del panel con ese número, o -1 si no existe
    function buscarPanel(numero: number): number {
        for (let i = 0; i < numerosPanel.length; i++) {
            if (numerosPanel[i] == numero) {
                return i
            }
        }
        return -1
    }

    // Borra la imagen de un panel (solo en memoria)
    function borrarBuffer(panel: number) {
        for (let x = 0; x < modulosPanel[panel] * 8; x++) {
            buffers[panel][x] = 0
        }
    }

    //% block="iniciar paneles DIN %din CLK %clk"
    //% din.defl=DigitalPin.P15 clk.defl=DigitalPin.P13
    //% weight=100
    export function iniciar(din: DigitalPin, clk: DigitalPin) {
        pins.spiPins(din, DigitalPin.P14, clk)
        pins.spiFormat(8, 3)
        pins.spiFrequency(1000000)
        pinesCS = []
        buffers = []
        posiciones = []
        modulosPanel = []
        numerosPanel = []
    }

    //% block="añadir panel número %numero en el pin CS %cs de %modulos módulos de 8x8"
    //% numero.min=1 numero.defl=1
    //% cs.defl=DigitalPin.P16
    //% modulos.min=1 modulos.defl=4
    //% weight=90
    export function anadirPanel(numero: number, cs: DigitalPin, modulos: number) {
        let columnasTotal = modulos * 8   // 4 módulos = 32 columnas, 8 módulos = 64 columnas
        // Si ya existe un panel con ese número se reutiliza; si no, se crea uno nuevo
        let p = buscarPanel(numero)
        if (p < 0) {
            numerosPanel.push(numero)
            pinesCS.push(cs)
            modulosPanel.push(modulos)
            buffers.push([])
            posiciones.push(0)
            p = numerosPanel.length - 1
        }
        pinesCS[p] = cs
        modulosPanel[p] = modulos
        let columnas: number[] = []
        for (let x = 0; x < columnasTotal; x++) {
            columnas.push(0)
        }
        buffers[p] = columnas
        posiciones[p] = columnasTotal   // el texto empieza fuera, por la derecha
        pins.digitalWritePin(cs, 1)
        ordenATodos(cs, modulos, 0x0F, 0)   // modo test apagado
        ordenATodos(cs, modulos, 0x09, 0)   // sin decodificación
        ordenATodos(cs, modulos, 0x0B, 7)   // usar las 8 filas
        ordenATodos(cs, modulos, 0x0A, 3)   // brillo
        ordenATodos(cs, modulos, 0x0C, 1)   // encendido
        enviarPanel(p)
    }

    //% block="brillo %nivel (0 a 15)"
    //% nivel.min=0 nivel.max=15 nivel.defl=3
    //% weight=80
    export function brillo(nivel: number) {
        for (let p = 0; p < pinesCS.length; p++) {
            ordenATodos(pinesCS[p], modulosPanel[p], 0x0A, nivel)
        }
    }

    //% block="orientación espejo horizontal %x espejo vertical %y espejo dentro de cada módulo %modulo"
    //% weight=70
    export function orientacion(x: boolean, y: boolean, modulo: boolean) {
        invertirX = x
        invertirY = y
        invertirModulo = modulo
    }

    //% block="mostrar texto %texto en panel %panel desplazado %desplazamiento"
    //% panel.min=1 panel.defl=1
    //% desplazamiento.defl=0
    //% weight=60
    export function mostrarTexto(texto: string, panel: number, desplazamiento: number) {
        let p = buscarPanel(panel)
        if (p < 0) {
            return   // ese número de panel no existe
        }
        borrarBuffer(p)
        for (let i = 0; i < texto.length; i++) {
            let codigo = texto.charCodeAt(i)
            if (codigo < 32 || codigo > 126) {
                codigo = 63   // carácter no válido: se dibuja una ?
            }
            // Cada letra ocupa 5 columnas y deja 1 en blanco (6 en total)
            for (let c = 0; c < 5; c++) {
                let x = desplazamiento + i * 6 + c
                if (x >= 0 && x < modulosPanel[p] * 8) {
                    buffers[p][x] = FUENTE.getUint8((codigo - 32) * 5 + c)
                }
            }
        }
        enviarPanel(p)
    }

    //% block="desplazar texto %texto en panel %panel"
    //% panel.min=1 panel.defl=1
    //% weight=55
    export function desplazarTexto(texto: string, panel: number) {
        let p = buscarPanel(panel)
        if (p < 0) {
            return   // ese número de panel no existe
        }
        // Dibuja el texto en su posición actual
        mostrarTexto(texto, panel, posiciones[p])
        // Lo mueve una columna a la izquierda
        posiciones[p] = posiciones[p] - 1
        // Si ya ha salido entero por la izquierda, vuelve a empezar por la derecha
        if (posiciones[p] < 0 - anchoTexto(texto)) {
            posiciones[p] = modulosPanel[p] * 8
        }
    }

    //% block="ancho del texto %texto"
    //% weight=50
    export function anchoTexto(texto: string): number {
        return texto.length * 6
    }

    //% block="borrar panel %panel"
    //% panel.min=1 panel.defl=1
    //% weight=40
    export function borrar(panel: number) {
        let p = buscarPanel(panel)
        if (p < 0) {
            return   // ese número de panel no existe
        }
        borrarBuffer(p)
        enviarPanel(p)
    }
}
