const FOLDER_IDS = {
  cepreuni: "1RKJBuVx7MuGxI5gec14qZ5EKNclPPibm",
  presm: "1RQvCYoIfRmMTdJCiHnFtxDP8oRVAhM3l",
  ceprevi: "1km7dlbYKDLAQtcy-km9bVmYAvgLQHowx",
  escritos: "1tmkMRWUrau6S8K9vbPQDmPHvncbUigza"
};

const CURSOS_BASICOS = [
  "Física",
  "Química",
  "Álgebra",
  "Aritmética",
  "Trigonometría"
];

// Temarios reales de TioProject (sin Geometría ni problemas con figuras o construcciones geométricas)
const TEMARIOS_TIOPROJECT = {
  "Física": [
    "Análisis Dimensional",
    "Análisis Vectorial (método analítico)",
    "Cinemática: MRU y MRUV",
    "Caída Libre Vertical",
    "Movimiento Parabólico de Caída Libre",
    "Estática y Equilibrio Traslacional",
    "Dinámica Lineal y Rozamiento",
    "Trabajo Mecánico y Potencia",
    "Energía Mecánica y Conservación",
    "Cantidad de Movimiento e Impulso",
    "Gravitación Universal",
    "Movimiento Armónico Simple (MAS)",
    "Mecánica de Fluidos: Presión e Hidrostática",
    "Temperatura, Dilatación y Calorimetría",
    "Electrostática: Ley de Coulomb y Campo",
    "Electrodinámica: Ley de Ohm y Potencia",
    "Ondas Mecánicas y Sonido"
  ],
  "Química": [
    "Materia y Energía",
    "Estructura Atómica",
    "Números Cuánticos y Configuración Electrónica",
    "Tabla Periódica Moderna",
    "Enlaces Químicos",
    "Nomenclatura Inorgánica",
    "Unidades Químicas de Masa (Mol, Masa Molar)",
    "Comportamiento de los Gases Ideales",
    "Reacciones Químicas y Balanceo",
    "Estequiometría y Reactivo Limitante",
    "Sistemas Dispersos y Molaridad",
    "Cinética y Equilibrio Químico",
    "Ácidos, Bases y pH",
    "Electroquímica: Celdas y Electrólisis",
    "Química Orgánica: Hidrocarburos y Funciones"
  ],
  "Álgebra": [
    "Potenciación y Radicación",
    "Polinomios y Grado",
    "Productos Notables",
    "División Algebraica y Teorema del Resto",
    "Factorización",
    "Ecuaciones Lineales y Cuadráticas",
    "Inecuaciones Lineales y Cuadráticas",
    "Inecuaciones Racionales y Restricciones",
    "Valor Absoluto",
    "Logaritmos y Condiciones de Existencia",
    "Funciones: Dominio y Rango",
    "Sucesiones y Progresiones"
  ],
  "Aritmética": [
    "Razones y Proporciones",
    "Magnitudes Proporcionales y Regla de Tres",
    "Tanto por Ciento y Aplicaciones Comerciales",
    "Regla de Mezcla y Aleación",
    "Regla de Interés Simple",
    "Promedios (MA, MG, MH)",
    "Teoría de Conjuntos",
    "Numeración y Cambio de Base",
    "Divisibilidad y Criterios",
    "Números Primos y Cantidad de Divisores",
    "MCD y MCM",
    "Números Racionales y Fracciones"
  ],
  "Trigonometría": [
    "Sistemas de Medición Angular (S, C, R)",
    "Razones Trigonométricas de Ángulos Agudos",
    "Ángulos Verticales (Elevación y Depresión)",
    "Razones Trigonométricas en Posición Normal y Signos",
    "Reducción al Primer Cuadrante",
    "Identidades Trigonométricas Fundamentales",
    "Identidades de Ángulos Compuestos",
    "Identidades de Ángulo Doble y Mitad",
    "Transformaciones Trigonométricas",
    "Ecuaciones Trigonométricas Elementales"
  ]
};

// Enfoques variados de planteamiento preuniversitario para evitar problemas repetitivos
const ARQUETIPOS_PROBLEMA = [
  "Cálculo inverso: entrega el resultado final del proceso y pide hallar un dato inicial, parámetro o constante desconocida.",
  "Comparación proporcional: plantea cómo cambia una magnitud cuando otra se duplica, reduce a la mitad o varía en cierto porcentaje.",
  "Condición límite o restricción: exige verificar universo/dominio, reactivo limitante, cambio de signo o divisibilidad antes de concluir.",
  "Contexto aplicado estilo DECO: sitúa el problema en una situación cotidiana realista (compras, mezclas, recorridos, circuitos o laboratorio).",
  "Relación entre dos etapas o estados: conecta dos tramos, dos reacciones o dos condiciones sucesivas para hallar la incógnita."
];

// Ejemplos breves inspirados en los JSON estáticos (1 por cada uno de los 5 cursos)
const EJEMPLOS_GUIA_RETOS = [
  `{"curso":"Física","tema":"Cinemática: MRU y MRUV","enunciado":"Un móvil parte del origen en línea recta con velocidad $v_0 = +20\\\\text{ m/s}$ y aceleración constante $a = -4\\\\text{ m/s}^2$. ¿Cuál es el recorrido total durante los primeros $8\\\\text{ s}$?","calculo_previo":"t_stop = 20/4 = 5 s; d1 = 20*5 - 0.5*4*25 = 50 m; en 3 s regresa d2 = 0.5*4*9 = 18 m; total = 50 + 18 = 68 m.","opciones":{"A":"$32\\\\text{ m}$","B":"$68\\\\text{ m}$","C":"$80\\\\text{ m}$","D":"$128\\\\text{ m}$"},"respuesta_correcta":"B","trampa_clasica":"Calcular solo el desplazamiento neto ($+32\\\\text{ m}$) olvidando que el móvil se detiene a los $5\\\\text{ s}$ y regresa.","explicacion_corta":"Se detiene en $t = 20/4 = 5\\\\text{ s}$ recorriendo $d_1 = 50\\\\text{ m}$. En los $3\\\\text{ s}$ siguientes retrocede $d_2 = \\\\frac{1}{2}(4)(3)^2 = 18\\\\text{ m}$. Recorrido total: $50 + 18 = 68\\\\text{ m}$."}`,
  `{"curso":"Álgebra","tema":"Logaritmos y Condiciones de Existencia","enunciado":"Determine la suma de soluciones reales de la ecuación $\\\\log_2(x - 1) + \\\\log_2(x + 1) = 3$.","calculo_previo":"CVA: x - 1 > 0 y x + 1 > 0 -> x > 1. Producto: (x-1)(x+1) = 2^3 -> x^2 - 1 = 8 -> x^2 = 9 -> x = 3 o x = -3. Solo cumple x = 3.","opciones":{"A":"$0$","B":"$3$","C":"$-3$","D":"$6$"},"respuesta_correcta":"B","trampa_clasica":"No verificar el universo de solución ($x > 1$) e incluir la raíz negativa $x = -3$.","explicacion_corta":"Restricción: $x - 1 > 0 \\\\Rightarrow x > 1$. Luego $(x-1)(x+1) = 2^3 \\\\Rightarrow x^2 - 1 = 8 \\\\Rightarrow x = \\\\pm 3$. Solo cumple $x = 3$."}`,
  `{"curso":"Química","tema":"Estequiometría y Reactivo Limitante","enunciado":"Se hacen reaccionar $4\\\\text{ mol}$ de $\\\\text{H}_2$ con $3\\\\text{ mol}$ de $\\\\text{O}_2$ según $2\\\\text{H}_2 + \\\\text{O}_2 \\\\rightarrow 2\\\\text{H}_2\\\\text{O}$. ¿Cuántas moles de agua se forman como máximo?","calculo_previo":"H2: 4/2 = 2 (limitante); O2: 3/1 = 3 (exceso). Por cada 2 mol H2 se producen 2 mol H2O -> 4 mol H2O.","opciones":{"A":"$2\\\\text{ mol}$","B":"$3\\\\text{ mol}$","C":"$4\\\\text{ mol}$","D":"$6\\\\text{ mol}$"},"respuesta_correcta":"C","trampa_clasica":"Usar el reactivo en exceso ($\\\\text{O}_2$) en lugar del reactivo limitante ($\\\\text{H}_2$).","explicacion_corta":"Relación molar: $4/2 = 2$ para $\\\\text{H}_2$ y $3/1 = 3$ para $\\\\text{O}_2$. El limitante es $\\\\text{H}_2$, produciendo $4\\\\text{ mol}$ de $\\\\text{H}_2\\\\text{O}$."}`,
  `{"curso":"Aritmética","tema":"Tanto por Ciento y Aplicaciones Comerciales","enunciado":"Un comerciante fija el precio de un artículo aumentando su costo en un $40\\\\%$, pero al venderlo realiza un descuento del $25\\\\%$ sobre el precio fijado. Si aun así ganó S/ 15, ¿cuál fue el precio de costo del artículo?","calculo_previo":"Pf = 1.40 C; Pv = 0.75 * 1.40 C = 1.05 C; Ganancia = 1.05 C - C = 0.05 C = 15 -> C = 15 / 0.05 = 300.","opciones":{"A":"S/ 250","B":"S/ 300","C":"S/ 350","D":"S/ 400"},"respuesta_correcta":"B","trampa_clasica":"Restar porcentajes directamente ($40\\\\% - 25\\\\% = 15\\\\%$) sobre el costo en vez de aplicar el descuento al precio fijado.","explicacion_corta":"El precio fijado es $1.40C$ y el de venta es $0.75(1.40C) = 1.05C$. La ganancia neta es $0.05C = 15 \\\\Rightarrow C = 300$, es decir, S/ 300."}`,
  `{"curso":"Trigonometría","tema":"Identidades Trigonométricas Fundamentales","enunciado":"Si $\\\\sin x + \\\\cos x = \\\\frac{\\\\sqrt{5}}{2}$, calcule el valor de $E = \\\\sin x \\\\cdot \\\\cos x$.","calculo_previo":"Elevando al cuadrado: (sin x + cos x)^2 = 5/4 -> 1 + 2 sin x cos x = 5/4 -> 2 sin x cos x = 1/4 -> sin x cos x = 1/8.","opciones":{"A":"$\\\\frac{1}{4}$","B":"$\\\\frac{1}{8}$","C":"$\\\\frac{3}{8}$","D":"$\\\\frac{1}{2}$"},"respuesta_correcta":"B","trampa_clasica":"Olvidar el doble producto al elevar el binomio al cuadrado y responder $5/4 - 1 = 1/4$.","explicacion_corta":"Elevamos al cuadrado: $(\\\\sin x + \\\\cos x)^2 = \\\\frac{5}{4} \\\\Rightarrow 1 + 2\\\\sin x \\\\cos x = \\\\frac{5}{4} \\\\Rightarrow \\\\sin x \\\\cos x = \\\\frac{1}{8}$."}`
];

// Ejemplos guía para Caza-Error (5 cursos y errores distribuidos en las líneas 1, 2, 3 y 4)
const EJEMPLOS_GUIA_ERRORES = [
  `{"curso":"Química","tema":"Comportamiento de los Gases Ideales","problema":"Un gas ideal ocupa $6\\\\text{ L}$ a $27^\\\\circ\\\\text{C}$ y presión constante. Si se calienta hasta $127^\\\\circ\\\\text{C}$, ¿cuál será su nuevo volumen?","calculo_previo":"Correcto: T1 = 300 K, T2 = 400 K, V2 = 6*(400/300) = 8 L. Error intencional en Paso 1: usar grados Celsius directamente como Kelvin (T1 = 27 K, T2 = 127 K).","pasos":["Paso 1: Identificamos las temperaturas absolutas: $T_1 = 27\\\\text{ K}$ y $T_2 = 127\\\\text{ K}$.","Paso 2: Como la presión es constante, aplicamos la Ley de Charles: $\\\\frac{V_1}{T_1} = \\\\frac{V_2}{T_2}$.","Paso 3: Reemplazamos los datos: $\\\\frac{6}{27} = \\\\frac{V_2}{127}$.","Paso 4: Despejamos el volumen final: $V_2 = \\\\frac{6 \\\\cdot 127}{27} \\\\approx 28.2\\\\text{ L}$."],"linea_error":1,"diagnostico":"Las temperaturas deben convertirse a Kelvin sumando $273$: $T_1 = 300\\\\text{ K}$ y $T_2 = 400\\\\text{ K}$, con lo que $V_2 = 8\\\\text{ L}$."}`,
  `{"curso":"Álgebra","tema":"Inecuaciones Racionales y Restricciones","problema":"Resuelva en $\\\\mathbb{R}$: $\\\\frac{x^2 - 4}{x - 2} > 0$","calculo_previo":"CVA: x != 2. Factorizando: (x+2)(x-2)/(x-2) > 0 -> x + 2 > 0 -> x > -2, pero excluyendo x = 2. El error intencional irá en el Paso 2 al cancelar sin restringir.","pasos":["Paso 1: Factorizamos el numerador: $\\\\frac{(x + 2)(x - 2)}{x - 2} > 0$","Paso 2: Simplificamos $(x - 2)$ directamente: $x + 2 > 0$","Paso 3: Despejamos la variable: $x > -2$","Paso 4: Conjunto solución: $x \\\\in \\\\langle -2; +\\\\infty \\\\rangle$"],"linea_error":2,"diagnostico":"Al cancelar $(x - 2)$ sin restringir $x \\\\neq 2$, se incluye un valor que anula el denominador."}`,
  `{"curso":"Física","tema":"Dinámica Lineal y Rozamiento","problema":"Un bloque de $4\\\\text{ kg}$ descansa sobre una superficie horizontal lisa y recibe una fuerza horizontal de $12\\\\text{ N}$ durante $3\\\\text{ s}$ partiendo del reposo. Halle su rapidez final.","calculo_previo":"Correcto: a = F/m = 12/4 = 3 m/s^2, vf = 0 + 3*3 = 9 m/s. Error intencional en Paso 2: invertir a = m/F = 4/12 = 1/3 m/s^2, arrastrando vf = (1/3)*3 = 1 m/s en Paso 4.","pasos":["Paso 1: Identificamos masa $m = 4\\\\text{ kg}$ y fuerza neta $F = 12\\\\text{ N}$.","Paso 2: Calculamos la aceleración: $a = \\\\frac{m}{F} = \\\\frac{4}{12} = \\\\frac{1}{3}\\\\text{ m/s}^2$.","Paso 3: Aplicamos $v_f = v_0 + a \\\\cdot t$ con $v_0 = 0$.","Paso 4: Obtenemos $v_f = 0 + \\\\left(\\\\frac{1}{3}\\\\right)(3) = 1\\\\text{ m/s}$."],"linea_error":2,"diagnostico":"La Segunda Ley de Newton es $a = F/m = 12/4 = 3\\\\text{ m/s}^2$, no $m/F$."}`,
  `{"curso":"Aritmética","tema":"Promedios (MA, MG, MH)","problema":"Un auto recorre un tramo de ida con rapidez constante de $30\\\\text{ km/h}$ y regresa por el mismo camino con rapidez constante de $60\\\\text{ km/h}$. Halle su rapidez promedio en todo el recorrido.","calculo_previo":"Correcto: MH = 2*30*60/(30+60) = 40 km/h. Error intencional en Paso 3: usar media aritmética (30+60)/2 = 45 km/h.","pasos":["Paso 1: Identificamos que las distancias de ida y vuelta son iguales ($d_1 = d_2 = d$).","Paso 2: La rapidez promedio total se define como $\\\\bar{v} = \\\\frac{\\\\text{distancia total}}{\\\\text{tiempo total}}$.","Paso 3: Calculamos la media aritmética de ambas rapideces: $\\\\bar{v} = \\\\frac{30 + 60}{2}$.","Paso 4: Obtenemos $\\\\bar{v} = 45\\\\text{ km/h}$."],"linea_error":3,"diagnostico":"Para distancias iguales, la rapidez promedio es la media armónica: $\\\\bar{v} = \\\\frac{2 \\\\cdot 30 \\\\cdot 60}{30 + 60} = 40\\\\text{ km/h}$, no la media aritmética."}`,
  `{"curso":"Trigonometría","tema":"Reducción al Primer Cuadrante","problema":"Calcule el valor exacto de $M = \\\\cos(120^\\\\circ) + \\\\sin(150^\\\\circ)$.","calculo_previo":"Correcto: cos(120) = -1/2, sin(150) = +1/2, M = -1/2 + 1/2 = 0. Error intencional en Paso 4: sumar -1/2 + 1/2 = 1.","pasos":["Paso 1: Ubicamos ambos ángulos en el segundo cuadrante ($90^\\\\circ < \\\\theta < 180^\\\\circ$).","Paso 2: Reducimos $\\\\cos(120^\\\\circ) = -\\\\cos(180^\\\\circ - 120^\\\\circ) = -\\\\cos(60^\\\\circ) = -\\\\frac{1}{2}$.","Paso 3: Reducimos $\\\\sin(150^\\\\circ) = +\\\\sin(180^\\\\circ - 150^\\\\circ) = +\\\\sin(30^\\\\circ) = \\\\frac{1}{2}$.","Paso 4: Sumamos ambos resultados: $M = -\\\\frac{1}{2} + \\\\frac{1}{2} = 1$."],"linea_error":4,"diagnostico":"La suma de dos números opuestos es $M = -\\\\frac{1}{2} + \\\\frac{1}{2} = 0$, no $1$."}`
];

const MODELOS_GROQ = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b"
];

const MODELOS_GEMINI = [
  "gemini-2.5-flash-lite",
  "gemini-3.5-flash-lite"
];

const MAX_RONDAS_2H = 4;

function doGet(e) {
  const action = e && e.parameter ? e.parameter.action : "";
  const props = PropertiesService.getScriptProperties();

  if (action === "dinamico") {
    const guardado = props.getProperty("CONTENIDO_DINAMICO_2H");
    const salida = guardado
      ? parsearJSONSeguro_(guardado) || { ok: false, mensaje: "Error leyendo bloque 2H." }
      : { ok: false, mensaje: "Aún no se ha ejecutado la primera generación." };

    const guardadoSemana = props.getProperty("DUDAS_SEMANA_ACTUAL") || props.getProperty("DUDAS_SEMANALES");
    if (guardadoSemana) {
      const parsedSem = parsearJSONSeguro_(guardadoSemana);
      if (parsedSem && Array.isArray(parsedSem.dudas) && parsedSem.dudas.length > 0) {
        salida.dudas_semana = parsedSem.dudas;
        if (parsedSem.semana_id) salida.semana_id = parsedSem.semana_id;
        if (parsedSem.actualizado_en) salida.dudas_actualizado_en = parsedSem.actualizado_en;
      }
    }

    return ContentService
      .createTextOutput(JSON.stringify(salida))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === "dudas") {
    const guardadoSemana = props.getProperty("DUDAS_SEMANA_ACTUAL") || props.getProperty("DUDAS_SEMANALES");
    const salidaDudas = guardadoSemana
      ? parsearJSONSeguro_(guardadoSemana) || { ok: false, mensaje: "Error leyendo dudas semanales." }
      : { ok: false, mensaje: "Aún no se ha ejecutado la generación semanal de dudas." };

    return ContentService
      .createTextOutput(JSON.stringify(salidaDudas))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const payload = {
      ok: true,
      updatedAt: new Date().toISOString(),
      cepreuni: listFolderFiles_(FOLDER_IDS.cepreuni, 15),
      presm: listFolderFiles_(FOLDER_IDS.presm, 15),
      ceprevi: listFolderFiles_(FOLDER_IDS.ceprevi, 15),
      escritos: listFolderFiles_(FOLDER_IDS.escritos, 30)
    };

    return ContentService
      .createTextOutput(JSON.stringify(payload))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({
        ok: false,
        error: err && err.message ? err.message : String(err),
        cepreuni: [],
        presm: [],
        ceprevi: [],
        escritos: []
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function listFolderFiles_(folderId, limit) {
  const items = [];
  try {
    const folder = DriveApp.getFolderById(folderId);
    const files = folder.getFiles();

    while (files.hasNext()) {
      const file = files.next();
      if (file.isTrashed()) continue;

      const updatedDate = file.getLastUpdated();
      items.push({
        id: file.getId(),
        name: file.getName(),
        url: file.getUrl(),
        mimeType: file.getMimeType(),
        updated: updatedDate.toISOString(),
        _ts: updatedDate.getTime()
      });
    }

    items.sort((a, b) => b._ts - a._ts);
    return items.slice(0, limit).map(({ _ts, ...rest }) => rest);
  } catch (err) {
    Logger.log("Error leyendo carpeta " + folderId + ": " + err.message);
    return [];
  }
}

/**
 * FUNCIÓN AUTOMÁTICA 1: Programar en Activadores "Cada 2 horas"
 * Insiste en rondas variando temas/arquetipos hasta generar preguntas realmente nuevas y válidas.
 */
function actualizarContenidoCadaDosHoras() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    Logger.log("Otra instancia de actualizarContenidoCadaDosHoras ya está en ejecución.");
    return null;
  }

  try {
    const props = PropertiesService.getScriptProperties();
    const ahora = new Date();
    const bloqueDosHoras = Math.floor(ahora.getHours() / 2);
    const contadorBloques = parseInt(props.getProperty("CONTADOR_BLOQUES_2H") || "0", 10);

    const bloqueAnterior = parsearJSONSeguro_(props.getProperty("CONTENIDO_DINAMICO_2H"));
    const historial = leerHistorial_(props, "HISTORIAL_TEMAS_2H");

    for (let ronda = 1; ronda <= MAX_RONDAS_2H; ronda++) {
      const idxReto = (contadorBloques + (ronda - 1)) % CURSOS_BASICOS.length;
      const cursoReto = CURSOS_BASICOS[idxReto];

      // Desacopla el curso de Caza-Error para que cualquier par de cursos distintos pueda combinarse
      const cursosDisponiblesError = CURSOS_BASICOS.filter(c => c !== cursoReto);
      const cursoError = cursosDisponiblesError[Math.floor(Math.random() * cursosDisponiblesError.length)];

      const temaReto = elegirTemaNoRepetido_(cursoReto, historial.retos);
      const temaError = elegirTemaNoRepetido_(cursoError, historial.errores);

      // Sortea arquetipos distintos y la línea exacta donde irá el error (1 a 4)
      const idxArqReto = Math.floor(Math.random() * ARQUETIPOS_PROBLEMA.length);
      const arquetipoReto = ARQUETIPOS_PROBLEMA[idxArqReto];
      const otrosArq = ARQUETIPOS_PROBLEMA.filter((_, i) => i !== idxArqReto);
      const arquetipoError = otrosArq[Math.floor(Math.random() * otrosArq.length)];
      const lineaErrorObjetivo = Math.floor(Math.random() * 4) + 1;

      // Toma ejemplos guía preferentemente distintos a los cursos actuales para evitar calcos
      const muestrasRetoPool = EJEMPLOS_GUIA_RETOS.filter(e => !e.includes(`"curso":"${cursoReto}"`));
      const muestraReto = muestrasRetoPool[Math.floor(Math.random() * muestrasRetoPool.length)] || EJEMPLOS_GUIA_RETOS[0];

      const muestrasErrorPool = EJEMPLOS_GUIA_ERRORES.filter(e => e.includes(`"linea_error":${lineaErrorObjetivo}`));
      const muestraError = muestrasErrorPool[Math.floor(Math.random() * muestrasErrorPool.length)]
        || EJEMPLOS_GUIA_ERRORES[Math.floor(Math.random() * EJEMPLOS_GUIA_ERRORES.length)];

      const prompt = construirPromptUnificado(
        cursoReto,
        temaReto,
        cursoError,
        temaError,
        historial.retos,
        historial.errores,
        muestraReto,
        muestraError,
        arquetipoReto,
        arquetipoError,
        lineaErrorObjetivo
      );

      // Valida formato, coherencia de línea, cero spoilers/gráficos Y que ambas preguntas sean nuevas
      const validadorEstricto = function(data) {
        return validarPaquete(data) && esContenidoNuevo_(data, bloqueAnterior, historial);
      };

      const resIA = generarJSONConRespaldo_(props, prompt, validadorEstricto);

      if (resIA) {
        const dataLimpia = limpiarLaTeXPaquete_(resIA.data);

        // Elimina campos internos de razonamiento antes de guardar en ScriptProperties (límite 9 KB)
        if (dataLimpia.micro_reto) delete dataLimpia.micro_reto.calculo_previo;
        if (dataLimpia.caza_error) delete dataLimpia.caza_error.calculo_previo;

        const payloadFinal = {
          ok: true,
          proveedor_usado: resIA.proveedor,
          ronda_lograda: ronda,
          bloque_2h: bloqueDosHoras,
          actualizado_en: ahora.toISOString(),
          proxima_actualizacion_aprox: new Date(ahora.getTime() + 2 * 60 * 60 * 1000).toISOString(),
          micro_reto: dataLimpia.micro_reto,
          caza_error: dataLimpia.caza_error
        };

        props.setProperty("CONTENIDO_DINAMICO_2H", JSON.stringify(payloadFinal));
        props.setProperty("CONTADOR_BLOQUES_2H", String(contadorBloques + 1));

        const resumenReto = resumirEnunciado_(dataLimpia.micro_reto.enunciado);
        const resumenError = resumirEnunciado_(dataLimpia.caza_error.problema);
        historial.retos = actualizarListaHistorial_(historial.retos, `${cursoReto} • ${temaReto} (${resumenReto})`, 25);
        historial.errores = actualizarListaHistorial_(historial.errores, `${cursoError} • ${temaError} (${resumenError})`, 25);
        props.setProperty("HISTORIAL_TEMAS_2H", JSON.stringify(historial));

        limpiarTriggersReintento_(props);
        Logger.log("Contenido 2h actualizado (ronda " + ronda + ") [" + resIA.proveedor + "]: " + cursoReto + " (" + temaReto + ") / " + cursoError + " (" + temaError + ", L" + lineaErrorObjetivo + ")");
        return payloadFinal;
      }

      Logger.log("Ronda " + ronda + "/" + MAX_RONDAS_2H + " sin contenido nuevo válido. Reintentando con nuevos temas/arquetipos...");
      if (ronda < MAX_RONDAS_2H) Utilities.sleep(1500);
    }

    Logger.log("No se pudo validar nuevo contenido 2h tras " + MAX_RONDAS_2H + " rondas; programando reintento en 5 minutos...");
    programarReintento5Min_(props);
    return null;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Handler ejecutado por el activador temporal de 5 minutos cuando fallan las 4 rondas
 */
function reintentarContenido2H_() {
  const props = PropertiesService.getScriptProperties();
  limpiarTriggersReintento_(props);
  return actualizarContenidoCadaDosHoras();
}

function programarReintento5Min_(props) {
  try {
    limpiarTriggersReintento_(props);
    const trigger = ScriptApp.newTrigger("reintentarContenido2H_")
      .timeBased()
      .after(5 * 60 * 1000)
      .create();
    props.setProperty("TRIGGER_REINTENTO_2H_ID", trigger.getUniqueId());
  } catch (err) {
    Logger.log("No se pudo programar trigger de reintento a 5 min: " + err.message);
  }
}

function limpiarTriggersReintento_(props) {
  try {
    const savedId = props.getProperty("TRIGGER_REINTENTO_2H_ID");
    const triggers = ScriptApp.getProjectTriggers();
    for (let i = 0; i < triggers.length; i++) {
      const t = triggers[i];
      if ((savedId && t.getUniqueId() === savedId) || t.getHandlerFunction() === "reintentarContenido2H_") {
        ScriptApp.deleteTrigger(t);
      }
    }
    props.deleteProperty("TRIGGER_REINTENTO_2H_ID");
  } catch (err) {
    Logger.log("Aviso limpiando triggers temporales: " + err.message);
  }
}

function normalizarParaComparar_(texto) {
  return String(texto || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function esContenidoNuevo_(data, bloqueAnterior, historial) {
  const nuevoReto = normalizarParaComparar_(data.micro_reto && data.micro_reto.enunciado);
  const nuevoError = normalizarParaComparar_(data.caza_error && data.caza_error.problema);

  if (!nuevoReto || !nuevoError) return false;

  if (bloqueAnterior && bloqueAnterior.micro_reto && bloqueAnterior.caza_error) {
    const prevReto = normalizarParaComparar_(bloqueAnterior.micro_reto.enunciado);
    const prevError = normalizarParaComparar_(bloqueAnterior.caza_error.problema);
    if (nuevoReto === prevReto || nuevoError === prevError) return false;
  }

  if (historial) {
    const resReto = normalizarParaComparar_(resumirEnunciado_(data.micro_reto.enunciado));
    const resError = normalizarParaComparar_(resumirEnunciado_(data.caza_error.problema));
    if (resReto.length >= 25 && (historial.retos || []).some(h => normalizarParaComparar_(h).includes(resReto))) {
      return false;
    }
    if (resError.length >= 25 && (historial.errores || []).some(h => normalizarParaComparar_(h).includes(resError))) {
      return false;
    }
  }

  return true;
}

/**
 * FUNCIÓN AUTOMÁTICA 2: Programar en Activadores "Temporizador por semanas" (ej. Lunes 08:00)
 * Rota COMPLETAMENTE las 3 dudas semanales en 3 cursos distintos (incluyendo Física).
 */
function actualizarDudasSemanales() {
  const props = PropertiesService.getScriptProperties();
  const ahora = new Date();
  const semanaId = obtenerIdSemana_(ahora);
  const numSemana = parseInt(semanaId.split("-W")[1] || "1", 10);

  const otrosCursos = CURSOS_BASICOS.filter(c => c !== "Física");
  const curso2 = otrosCursos[numSemana % otrosCursos.length];
  const curso3 = otrosCursos[(numSemana + 2) % otrosCursos.length];
  const cursosSemana = ["Física", curso2, curso3];

  const dudasAnteriores = parsearJSONSeguro_(props.getProperty("DUDAS_SEMANA_ACTUAL"));
  const historialDudas = leerListaSimple_(props, "HISTORIAL_DUDAS_SEM");

  for (let ronda = 1; ronda <= 3; ronda++) {
    const temasElegidos = cursosSemana.map(c => elegirTemaNoRepetido_(c, historialDudas));
    const prompt = construirPromptDudasSemanales(cursosSemana, temasElegidos, historialDudas);

    const validadorDudas = function(data) {
      if (!validarDudasSemanales(data)) return false;
      if (!dudasAnteriores || !Array.isArray(dudasAnteriores.dudas)) return true;
      const prevSet = dudasAnteriores.dudas.map(d => normalizarParaComparar_(d.pregunta));
      return !data.dudas.slice(0, 3).some(d => prevSet.includes(normalizarParaComparar_(d.pregunta)));
    };

    const resIA = generarJSONConRespaldo_(props, prompt, validadorDudas);

    if (resIA) {
      const dudasLimpias = limpiarLaTeXPaquete_(resIA.data.dudas.slice(0, 3)).map(d => {
        if (d && typeof d === "object") delete d.calculo_previo;
        return d;
      });

      const payloadDudas = {
        ok: true,
        proveedor_usado: resIA.proveedor,
        semana_id: semanaId,
        actualizado_en: ahora.toISOString(),
        dudas: dudasLimpias
      };

      const jsonStr = JSON.stringify(payloadDudas);
      props.setProperty("DUDAS_SEMANA_ACTUAL", jsonStr);
      props.deleteProperty("DUDAS_SEMANALES");

      let nuevoHist = historialDudas;
      payloadDudas.dudas.forEach(d => {
        nuevoHist = actualizarListaHistorial_(nuevoHist, `${d.curso} -> ${String(d.pregunta).slice(0, 60)}`, 12);
      });
      props.setProperty("HISTORIAL_DUDAS_SEM", JSON.stringify(nuevoHist));

      Logger.log("Dudas semanales actualizadas (ronda " + ronda + ") [" + resIA.proveedor + "] para " + semanaId + ": " + cursosSemana.join(", "));
      return payloadDudas;
    }

    if (ronda < 3) Utilities.sleep(1500);
  }

  Logger.log("No se pudieron validar las 3 dudas semanales; se conservan las anteriores.");
  return null;
}

/**
 * Normaliza errores comunes de KaTeX generados por IA:
 * 1) Convierte delimitadores \(...\) y \[...\] a $...$ y $$...$$
 * 2) Saca exponentes o subíndices metidos dentro de \text{...} (ej. \text{m/s^2} -> \text{m/s}^2)
 * 3) Separa \cdot / \cdotp y funciones (\sinx -> \sin x) pegadas a letras
 * 4) Corrige dobles puntos en monedas como S/.. -> S/.
 * 5) Limpia escapes LaTeX sueltos (\% y \,) fuera de delimitadores $...$
 */
function limpiarTextoKaTeX_(texto) {
  if (typeof texto !== "string") return texto;

  let s = texto
    .replace(/\\\\?\(/g, "$")
    .replace(/\\\\?\)/g, "$")
    .replace(/\\\\?\[/g, "$$")
    .replace(/\\\\?\]/g, "$$");

  s = s.replace(/\\text\{([^{}^_]+)(\^\{?[^{}\s]+\}?|_\{?[^{}\s]+\}?)\}/g, "\\text{$1}$2");
  s = s
    .replace(/\\cdotp(?=[a-zA-Z])/g, "\\cdot ")
    .replace(/\\cdot(?=[a-zA-Z])/g, "\\cdot ")
    .replace(/\\(sin|cos|tan)(?=[A-Za-gi-z])/g, "\\$1 ")
    .replace(/\\(cot|sec|csc|ln|log)(?=[A-Za-z])/g, "\\$1 ");
  s = s.replace(/S\/\.+/g, "S/.");

  const partes = s.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g);
  for (let i = 0; i < partes.length; i++) {
    if (!partes[i].startsWith("$")) {
      partes[i] = partes[i]
        .replace(/\\%/g, "%")
        .replace(/\\(?:,|;|:|quad|qquad)/g, " ");
    }
  }
  return partes.join("");
}

function limpiarLaTeXPaquete_(valor) {
  if (typeof valor === "string") return limpiarTextoKaTeX_(valor);
  if (Array.isArray(valor)) return valor.map(limpiarLaTeXPaquete_);
  if (valor && typeof valor === "object") {
    const copia = {};
    Object.keys(valor).forEach(k => {
      copia[k] = limpiarLaTeXPaquete_(valor[k]);
    });
    return copia;
  }
  return valor;
}

function resumirEnunciado_(texto) {
  return String(texto || "")
    .replace(/\$+/g, "")
    .replace(/\\[a-zA-Z]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 75);
}

function construirPromptUnificado(
  cursoReto,
  temaReto,
  cursoError,
  temaError,
  histRetos,
  histErrores,
  muestraReto,
  muestraError,
  arquetipoReto,
  arquetipoError,
  lineaErrorObjetivo
) {
  const evitarRetos = histRetos.length > 0 ? histRetos.join(" | ") : "Ninguno aún";
  const evitarErrores = histErrores.length > 0 ? histErrores.join(" | ") : "Ninguno aún";

  return `Actúa como un docente de preparación preuniversitaria en el Perú (ciclo base / inicial para UNI, UNMSM, UNFV, UNAC).
Genera EN UN SOLO JSON dos ejercicios NUEVOS, ORIGINALES e independientes de nivel BÁSICO:
- "micro_reto": del curso de ${cursoReto}, tema "${temaReto}".
  - Enfoque de planteamiento obligatorio: ${arquetipoReto}
- "caza_error": del curso de ${cursoError}, tema "${temaError}".
  - Enfoque de planteamiento obligatorio: ${arquetipoError}
  - Ubicación exacta del error intencional: coloca la falla únicamente en el Paso ${lineaErrorObjetivo} ("linea_error": ${lineaErrorObjetivo}) y haz que los otros 3 pasos sean matemáticamente coherentes.

GUÍA DE TONO, NIVEL Y FORMATO (inspirada en nuestro banco base; PROHIBIDO copiar el contexto, la historia o los números de estos ejemplos, crea situaciones completamente nuevas):
- Ejemplo guía Micro-Reto: ${muestraReto}
- Ejemplo guía Caza-Error: ${muestraError}

PROBLEMAS Y TEMAS RECIENTES A NO REPETIR (PROHIBIDO usar la misma situación, contexto o datos numéricos):
- En Micro-Reto evita repetir: ${evitarRetos}
- En Caza-Error evita repetir: ${evitarErrores}

REGLAS OBLIGATORIAS PARA AMBOS:
1. PROHIBIDO TRIÁNGULOS, CÍRCULOS, FIGURAS, DIBUJOS O GEOMETRÍA VISUAL: Todo el enunciado debe resolverse 100% con texto y fórmulas algebraicas, aritméticas, trigonométricas, físicas o químicas. PROHIBIDO usar triángulos, círculos, circunferencias, sectores circulares, semejanza o congruencia de triángulos, segmentos/lados de figuras, polígonos, áreas o volúmenes geométricos, o frases como "en la figura", "según el gráfico", "en el triángulo", "triángulo ABC", "en la imagen" o requerir dibujar esquemas.
2. NIVEL BÁSICO PREUNIVERSITARIO (PERÚ): Problemas cortos, claros, numéricos o conceptuales de base sólida. Evita cálculo universitario.
3. RIGOR ALGEBRAICO Y VERIFICACIÓN MATEMÁTICA EXACTA:
  - Antes de elegir "respuesta_correcta", escribir "explicacion_corta" o redactar "pasos", resuelve todas las operaciones paso a paso dentro del campo "calculo_previo".
  - Cada signo igual (=) en las resoluciones debe ser 100% verdadero y exacto: NUNCA alteres numeradores, signos ni coeficientes intermedios para forzar un resultado final memorizado, ni omitas pasos de simplificación que hagan falsa una igualdad (por ejemplo, si divides $(\\\\sqrt{5}+3)/4$ entre $2$, da $(\\\\sqrt{5}+3)/8$, jamás $(\\\\sqrt{5}+1)/8$).
  - Usa datos numéricos limpios y ángulos o identidades notables que conduzcan a fracciones simples o raíces directas sin radicales anidados complejos.
4. ERRORES CLÁSICOS DE EXAMEN Y CERO SPOILERS / CERO RELLENO:
  - En "micro_reto": diseña las 4 opciones (A, B, C, D) usando distractores reales de admisión (ej. no convertir unidades, olvidar restricciones de dominio/base/denominador, error de signo, confundir desplazamiento con recorrido, no balancear).
  - En "caza_error":
    - Presenta un problema básico con una pregunta concreta y una resolución en EXACTAMENTE 4 pasos ("pasos"), donde ÚNICAMENTE el Paso ${lineaErrorObjetivo} ("linea_error": ${lineaErrorObjetivo}) tenga una falla algebraica o conceptual clásica y los otros 3 pasos sean válidos.
    - PROHIBIDO DELATAR EL ERROR EN LOS PASOS: Redacta los 4 pasos en primera persona plural afirmativa como un alumno convencido de que todo está correcto. NUNCA escribas etiquetas, paréntesis ni frases delatoras como "(error)", "(error de cálculo)", "(incorrecto)", "usando la fórmula incorrecta", "aplicamos mal", "sin convertir", "olvidando", "no restringimos", "de manera errónea", "equivocadamente" ni "por error" dentro de "pasos". Toda la explicación va únicamente en "diagnostico".
    - PROHIBIDO PASOS DE RELLENO EN L4: Los 4 pasos deben llegar estrictamente a la magnitud o respuesta solicitada en el enunciado del problema, sin inventar cálculos extra innecesarios en el Paso 4.
5. NOTACIÓN MATEMÁTICA LIMPIA (KATEX ESTRICTO):
  - Usa ÚNICAMENTE signos de dólar simples $...$ (doble barra invertida en JSON, ej. $\\\\frac{a}{b}$, $\\\\text{m/s}^2$, $\\\\sqrt{x}$). PROHIBIDO usar \\\\(...\\\\) ni \\\\[...\\\\].
  - PROHIBIDO poner exponentes (^) o subíndices (_) dentro de \\\\text{...}. Escribe siempre $\\\\text{m/s}^2$ o $\\\\text{cm}^3$, NUNCA $\\\\text{m/s^2}$.
  - Cuando uses \\\\cdot para multiplicar unidades o variables, deja siempre un espacio después (ej. $\\\\text{kg} \\\\cdot \\\\text{m/s}$, NUNCA $\\\\text{kg}\\\\cdot\\\\text{m/s}$ sin espacio ni $\\\\cdotpm$).
  - En texto normal fuera de $...$, escribe porcentajes sin barra invertida (ejemplo: 4%, NUNCA 4\\\\%) y espacios normales (150 g, NUNCA 150\\\\,g).
  - Escribe los montos en soles como S/ 1200 sin duplicar puntos al final.

Responde ÚNICAMENTE con un objeto JSON válido (sin markdown ni texto fuera del JSON) con esta estructura exacta:
{
  "micro_reto": {
    "curso": "${cursoReto}",
    "tema": "${temaReto}",
    "enunciado": "Enunciado nuevo y completo sin triángulos ni gráficos.",
    "calculo_previo": "Desarrollo aritmético/algebraico exacto paso a paso antes de redactar las opciones.",
    "opciones": {
      "A": "...",
      "B": "...",
      "C": "...",
      "D": "..."
    },
    "respuesta_correcta": "A",
    "trampa_clasica": "Explicación breve de la trampa clásica.",
    "explicacion_corta": "Solución clara y directa paso a paso, 100% coherente con calculo_previo."
  },
  "caza_error": {
    "curso": "${cursoError}",
    "tema": "${temaError}",
    "problema": "Enunciado breve del problema nuevo con pregunta exacta, sin triángulos ni gráficos.",
    "calculo_previo": "Resolución correcta completa y definición exacta de qué único paso (${lineaErrorObjetivo}) contendrá la falla intencional.",
    "pasos": [
      "Paso 1: ...",
      "Paso 2: ...",
      "Paso 3: ...",
      "Paso 4: ..."
    ],
    "linea_error": ${lineaErrorObjetivo},
    "diagnostico": "Por qué el Paso ${lineaErrorObjetivo} está mal y cuál es la corrección exacta."
  }
}`;
}

function construirPromptDudasSemanales(cursosSemana, temasElegidos, historialDudas) {
  const evitar = historialDudas.length > 0 ? historialDudas.join(" | ") : "Ninguna aún";

  return `Actúa como el docente principal de "TioProject" (preparación preuniversitaria en el Perú para UNI, UNMSM, UNFV, UNAC).
Genera EXACTAMENTE 3 dudas resueltas NUEVAS para esta semana, una para cada uno de estos 3 cursos y temas asignados:
1) Curso: "${cursosSemana[0]} • ${temasElegidos[0]}" (Alumno: "Postulante UNI • Ciclo Base")
2) Curso: "${cursosSemana[1]} • ${temasElegidos[1]}" (Alumno: "Alumno UNMSM • DECO")
3) Curso: "${cursosSemana[2]} • ${temasElegidos[2]}" (Alumno: "Postulante UNFV")

CONSULTAS DE SEMANAS ANTERIORES (PROHIBIDO REPETIRLAS O PARECERSE A ELLAS):
${evitar}

REGLAS OBLIGATORIAS:
1. PROHIBIDO TRIÁNGULOS, FIGURAS O GRÁFICOS: Toda pregunta y respuesta debe entenderse 100% con texto y fórmulas. Prohibido mencionar triángulos, figuras, dibujos, gráficos o esquemas.
2. ESTILO REAL DE AULA PREUNIVERSITARIA PERUANA: Preguntas auténticas y específicas sobre el tema asignado (errores de signo, condiciones de existencia, interpretación de fórmulas, unidades o casos borde) y respuestas pedagógicas, directas y claras.
3. RIGOR ALGEBRAICO Y VERIFICACIÓN EXACTA: Resuelve primero en "calculo_previo" comprobando cada igualdad (=) antes de redactar "explicacion". No omitas pasos de simplificación ni alteres coeficientes o signos intermedios.
4. NOTACIÓN MATEMÁTICA LIMPIA (KATEX ESTRICTO):
  - Usa ÚNICAMENTE signos de dólar simples $...$ (con doble barra invertida en JSON, ej. $\\\\frac{1}{2}$, $\\\\log_b(x)$, $\\\\text{m/s}^2$) para fórmulas y unidades. PROHIBIDO usar \\\\(...\\\\) ni asteriscos dobles (**).
  - PROHIBIDO poner exponentes (^) o subíndices (_) dentro de \\\\text{...}. Escribe siempre $\\\\text{m/s}^2$, NUNCA $\\\\text{m/s^2}$.
  - En texto normal fuera de $...$, escribe porcentajes sin barra invertida (ejemplo: 4%, NUNCA 4\\\\%) y espacios normales (150 g, NUNCA 150\\\\,g).

Responde ÚNICAMENTE con un objeto JSON válido (sin markdown ni texto fuera del JSON) con esta estructura exacta:
{
  "dudas": [
    {
      "curso": "${cursosSemana[0]} • ${temasElegidos[0]}",
      "alumno": "Postulante UNI • Ciclo Base",
      "pregunta": "...",
      "calculo_previo": "Verificación matemática exacta antes de redactar la respuesta.",
      "explicacion": "..."
    },
    {
      "curso": "${cursosSemana[1]} • ${temasElegidos[1]}",
      "alumno": "Alumno UNMSM • DECO",
      "pregunta": "...",
      "calculo_previo": "Verificación matemática exacta antes de redactar la respuesta.",
      "explicacion": "..."
    },
    {
      "curso": "${cursosSemana[2]} • ${temasElegidos[2]}",
      "alumno": "Postulante UNFV",
      "pregunta": "...",
      "calculo_previo": "Verificación matemática exacta antes de redactar la respuesta.",
      "explicacion": "..."
    }
  ]
}`;
}

function generarJSONConRespaldo_(props, prompt, validadorFn) {
  const groqKey = props.getProperty("GROQ_API_KEY");
  const geminiKey = props.getProperty("GEMINI_API_KEY");

  if (!groqKey && !geminiKey) {
    throw new Error("Configura GROQ_API_KEY o GEMINI_API_KEY en Configuración del proyecto > Propiedades del script.");
  }

  if (groqKey) {
    for (let i = 0; i < MODELOS_GROQ.length; i++) {
      const modeloGroq = MODELOS_GROQ[i];
      const data = llamarGroqJSON_(groqKey, prompt, modeloGroq);
      if (data) {
        if (!validadorFn || validadorFn(data)) {
          return { data: data, proveedor: "groq:" + modeloGroq };
        }
        Logger.log("Groq (" + modeloGroq + ") descartado por validación (spoiler, incoherencia, referencia visual o repetido). Probando siguiente...");
      }
      if (i < MODELOS_GROQ.length - 1) Utilities.sleep(1200);
    }
  }

  if (geminiKey) {
    for (let j = 0; j < MODELOS_GEMINI.length; j++) {
      const modeloGemini = MODELOS_GEMINI[j];
      const data = llamarGeminiJSON_(geminiKey, prompt, modeloGemini);
      if (data) {
        if (!validadorFn || validadorFn(data)) {
          return { data: data, proveedor: "gemini:" + modeloGemini };
        }
        Logger.log("Gemini (" + modeloGemini + ") descartado por validación (spoiler, incoherencia, referencia visual o repetido). Probando siguiente...");
      }
      if (j < MODELOS_GEMINI.length - 1) Utilities.sleep(1500);
    }
  }

  return null;
}

function llamarGroqJSON_(apiKey, prompt, modelo) {
  const url = "https://api.groq.com/openai/v1/chat/completions";
  const payload = {
    model: modelo,
    temperature: 0.3,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: "Eres un docente de preparación preuniversitaria básica en el Perú. Verificas cada operación paso a paso en calculo_previo antes de redactar opciones o explicaciones. Respondes únicamente con un objeto JSON válido, LaTeX bien escapado y cero spoilers en los pasos."
      },
      { role: "user", content: prompt }
    ]
  };

  const resp = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: { Authorization: "Bearer " + apiKey },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  if (resp.getResponseCode() !== 200) {
    Logger.log("Error HTTP Groq (" + modelo + "): " + resp.getResponseCode() + " - " + resp.getContentText());
    return null;
  }

  const jsonResp = parsearJSONSeguro_(resp.getContentText());
  const text = jsonResp && jsonResp.choices && jsonResp.choices[0] && jsonResp.choices[0].message
    ? jsonResp.choices[0].message.content
    : "";
  return parsearJSONSeguro_(text);
}

function llamarGeminiJSON_(apiKey, prompt, modelo) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.3,
      responseMimeType: "application/json"
    }
  };

  const resp = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  if (resp.getResponseCode() !== 200) {
    Logger.log("Error HTTP Gemini (" + modelo + "): " + resp.getResponseCode() + " - " + resp.getContentText());
    return null;
  }

  const jsonResp = parsearJSONSeguro_(resp.getContentText());
  const text = jsonResp && jsonResp.candidates && jsonResp.candidates[0] && jsonResp.candidates[0].content && jsonResp.candidates[0].content.parts
    ? jsonResp.candidates[0].content.parts[0].text
    : "";
  return parsearJSONSeguro_(text);
}

function parsearJSONSeguro_(rawText) {
  if (!rawText || typeof rawText !== "string") return null;
  let limpio = rawText.trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  // Protege comandos LaTeX que empiezan con \f, \t, \n, \r, \b antes de JSON.parse
  // para evitar que se corrompan silenciosamente en caracteres de control.
  const protegido = limpio.replace(
    /(?<!\\)\\(?=(?:frac|text|times|tan|theta|tau|neq|nabla|nu|rho|rad|right|beta|binom|bar)\b)/g,
    "\\\\"
  );

  try {
    return JSON.parse(protegido);
  } catch (e1) {
    try {
      const reparado = protegido.replace(/\\(?!["\\/bfnrtu])/g, "\\\\");
      return JSON.parse(reparado);
    } catch (e2) {
      Logger.log("Error parseando JSON seguro: " + e2);
      return null;
    }
  }
}

function validarPaquete(data) {
  if (!data || !data.micro_reto || !data.caza_error) return false;

  const r = data.micro_reto;
  const c = data.caza_error;

  const tieneCamposReto =
    r.curso && r.enunciado && r.opciones &&
    r.opciones.A && r.opciones.B && r.opciones.C && r.opciones.D &&
    ["A", "B", "C", "D"].includes(String(r.respuesta_correcta).trim()) &&
    r.explicacion_corta;

  const lineaErrNum = Number(c.linea_error);
  const tieneCamposError =
    c.curso && c.problema && Array.isArray(c.pasos) && c.pasos.length === 4 &&
    [1, 2, 3, 4].includes(lineaErrNum) &&
    c.diagnostico;

  if (!tieneCamposReto || !tieneCamposError) return false;

  // Verifica coherencia entre linea_error y menciones explícitas de paso/línea en diagnostico
  const mencionesDiag = String(c.diagnostico).match(/\b(?:paso|l[ií]nea)\s*([1-4])\b/gi);
  if (mencionesDiag && mencionesDiag.length > 0) {
    const numsMencionados = mencionesDiag
      .map(m => parseInt(m.replace(/\D+/g, ""), 10))
      .filter(n => [1, 2, 3, 4].includes(n));
    if (numsMencionados.length > 0 && !numsMencionados.includes(lineaErrNum)) {
      return false;
    }
  }

  // Rechaza al instante si algún paso incluye spoilers entre paréntesis o en texto corrido
  const textoPasos = c.pasos.join(" ");
  if (contieneSpoilerEnPasos_(textoPasos)) return false;

  const textoCompleto = `${r.enunciado} ${r.explicacion_corta} ${c.problema} ${textoPasos} ${c.diagnostico}`;
  if (contieneReferenciaVisual_(textoCompleto)) return false;

  return true;
}

function contieneSpoilerEnPasos_(textoPasos) {
  const etiquetaDelatora = /\(\s*(?:paso\s*)?(?:error|err[oó]neo|fallo|incorrecto|incorrecta|falso|falsa|mal|equivocado|equivocada|trampa)[^)]*\)|\[\s*(?:error|fallo|incorrecto|falso|mal)[^\]]*\]|(?:<--|←|->|—|-)\s*(?:aqui\s+est[aá]\s+el\s+)?(?:error|incorrecto|falla|mal)\b/i;
  const fraseDelatora = /\b(?:f[oó]rmula|ecuaci[oó]n|ley|propiedad|c[aá]lculo|procedimiento|despeje|signo|paso|valor|conversi[oó]n|m[eé]todo)\s+(?:incorrect[oa]|err[oó]ne[oa]|equivocad[oa]|fals[oa])|\b(?:de\s+forma|de\s+manera)\s+(?:incorrecta|err[oó]nea|equivocada)|\b(?:por\s+error|equivocadamente|sin\s+convertir|olvidando|aplicamos\s+mal|no\s+restringimos|no\s+consideramos|omitimos)\b/i;
  return etiquetaDelatora.test(textoPasos) || fraseDelatora.test(textoPasos);
}

function validarDudasSemanales(data) {
  if (!data || !Array.isArray(data.dudas) || data.dudas.length < 3) return false;

  const cursosVistos = {};
  for (let i = 0; i < 3; i++) {
    const d = data.dudas[i];
    if (!d || !d.curso || !d.alumno || !d.pregunta || !d.explicacion) return false;

    const cursoBase = String(d.curso).split("•")[0].trim().toLowerCase();
    if (cursosVistos[cursoBase]) return false;
    cursosVistos[cursoBase] = true;

    const texto = `${d.pregunta} ${d.explicacion}`;
    if (contieneReferenciaVisual_(texto)) return false;
  }

  return true;
}

function contieneReferenciaVisual_(texto) {
  return /\b(figura|gr[aá]fico|dibujo|imagen|ilustraci[oó]n|esquema mostrado|tri[aá]ngulo(?:s)?|tri[aá]ngulo adjunto|mostrado en|semejanza|congruencia|c[ií]rculo(?:s)?|circunferencia(?:s)?|sector\s+circular|pol[ií]gono(?:s)?)\b/i.test(texto);
}

function elegirTemaNoRepetido_(curso, historialLista) {
  const listaTemas = TEMARIOS_TIOPROJECT[curso] || ["Conceptos Fundamentales"];
  const histTexto = (historialLista || []).join(" | ").toLowerCase();

  const disponibles = listaTemas.filter(t => !histTexto.includes(t.toLowerCase()));
  const pool = disponibles.length > 0 ? disponibles : listaTemas;
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx];
}

function leerHistorial_(props, clave) {
  const raw = props.getProperty(clave);
  const parsed = raw ? parsearJSONSeguro_(raw) : null;
  return {
    retos: parsed && Array.isArray(parsed.retos) ? parsed.retos : [],
    errores: parsed && Array.isArray(parsed.errores) ? parsed.errores : []
  };
}

function leerListaSimple_(props, clave) {
  const raw = props.getProperty(clave);
  const parsed = raw ? parsearJSONSeguro_(raw) : null;
  return Array.isArray(parsed) ? parsed : [];
}

function actualizarListaHistorial_(lista, nuevoItem, maxItems) {
  const actual = Array.isArray(lista) ? lista.slice() : [];
  actual.push(nuevoItem);
  return actual.slice(-maxItems);
}

function obtenerIdSemana_(fecha) {
  const d = new Date(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return d.getUTCFullYear() + "-W" + String(weekNo).padStart(2, "0");
}
