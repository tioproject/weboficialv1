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
  "Geometría",
  "Trigonometría"
];

const MODELOS_GROQ = [
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant"
];

const MODELOS_GEMINI = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash"
];

function doGet(e) {
  const action = e && e.parameter ? e.parameter.action : "";

  if (action === "dinamico") {
    const props = PropertiesService.getScriptProperties();
    const guardado2H = props.getProperty("CONTENIDO_DINAMICO_2H");
    const guardadoSemana = props.getProperty("DUDAS_SEMANA_ACTUAL");

    const salida = guardado2H
      ? JSON.parse(guardado2H)
      : { ok: false, mensaje: "Aún no se ha ejecutado la primera generación." };

    if (guardadoSemana) {
      try {
        const parsedSem = JSON.parse(guardadoSemana);
        if (Array.isArray(parsedSem.dudas)) {
          salida.dudas_semana = parsedSem.dudas;
          salida.semana_id = parsedSem.semana_id;
        }
      } catch (err) {}
    }

    return ContentService
      .createTextOutput(JSON.stringify(salida))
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

function obtenerIdSemana_(fecha) {
  const d = new Date(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return d.getUTCFullYear() + "-W" + String(weekNo).padStart(2, "0");
}

function actualizarContenidoCadaDosHoras() {
  const props = PropertiesService.getScriptProperties();
  const groqKey = props.getProperty("GROQ_API_KEY");
  const geminiKey = props.getProperty("GEMINI_API_KEY");

  if (!groqKey && !geminiKey) {
    throw new Error("Configura GROQ_API_KEY o GEMINI_API_KEY en Configuración del proyecto > Propiedades del script.");
  }

  const ahora = new Date();
  const semanaActual = obtenerIdSemana_(ahora);
  let necesitaDudasNuevas = true;

  const rawDudasGuardadas = props.getProperty("DUDAS_SEMANA_ACTUAL");
  if (rawDudasGuardadas) {
    try {
      const parsedDudas = JSON.parse(rawDudasGuardadas);
      if (parsedDudas.semana_id === semanaActual && Array.isArray(parsedDudas.dudas) && parsedDudas.dudas.length >= 2) {
        necesitaDudasNuevas = false;
      }
    } catch (e) {}
  }

  const bloqueDosHoras = Math.floor(ahora.getHours() / 2);
  const cursoReto = CURSOS_BASICOS[bloqueDosHoras % CURSOS_BASICOS.length];
  const cursoError = CURSOS_BASICOS[(bloqueDosHoras + 3) % CURSOS_BASICOS.length];
  const prompt = construirPromptUnificado(cursoReto, cursoError, necesitaDudasNuevas);

  if (groqKey) {
    for (let i = 0; i < MODELOS_GROQ.length; i++) {
      const modeloGroq = MODELOS_GROQ[i];
      const resultado = llamarGroqJSON_(groqKey, prompt, modeloGroq);
      if (validarPaquete(resultado, necesitaDudasNuevas)) {
        return guardarBloque_(props, ahora, bloqueDosHoras, semanaActual, "groq:" + modeloGroq, resultado);
      }
      Logger.log("Groq (" + modeloGroq + ") descartado. Probando siguiente...");
      if (i < MODELOS_GROQ.length - 1) Utilities.sleep(1500);
    }
  }

  if (geminiKey) {
    for (let j = 0; j < MODELOS_GEMINI.length; j++) {
      const modeloGemini = MODELOS_GEMINI[j];
      const resultado = llamarGeminiJSON_(geminiKey, prompt, modeloGemini);
      if (validarPaquete(resultado, necesitaDudasNuevas)) {
        return guardarBloque_(props, ahora, bloqueDosHoras, semanaActual, "gemini:" + modeloGemini, resultado);
      }
      Logger.log("Gemini (" + modeloGemini + ") descartado. Probando siguiente...");
      if (j < MODELOS_GEMINI.length - 1) Utilities.sleep(2000);
    }
  }

  Logger.log("Ningún proveedor respondió con contenido válido; se conserva el bloque anterior.");
  return null;
}

function guardarBloque_(props, ahora, bloqueDosHoras, semanaActual, proveedorUsado, resultado) {
  if (Array.isArray(resultado.dudas_semana) && resultado.dudas_semana.length >= 2) {
    props.setProperty("DUDAS_SEMANA_ACTUAL", JSON.stringify({
      semana_id: semanaActual,
      actualizado_en: ahora.toISOString(),
      dudas: resultado.dudas_semana
    }));
    Logger.log("Dudas de la semana actualizadas para " + semanaActual);
  }

  const payloadFinal = {
    ok: true,
    proveedor_usado: proveedorUsado,
    bloque_2h: bloqueDosHoras,
    semana_id: semanaActual,
    actualizado_en: ahora.toISOString(),
    proxima_actualizacion_aprox: new Date(ahora.getTime() + 2 * 60 * 60 * 1000).toISOString(),
    micro_reto: resultado.micro_reto,
    caza_error: resultado.caza_error
  };

  props.setProperty("CONTENIDO_DINAMICO_2H", JSON.stringify(payloadFinal));
  Logger.log("Contenido actualizado con [" + proveedorUsado + "]: " + resultado.micro_reto.curso + " / " + resultado.caza_error.curso);
  return payloadFinal;
}

function llamarGroqJSON_(apiKey, prompt, modelo) {
  const url = "https://api.groq.com/openai/v1/chat/completions";
  const payload = {
    model: modelo,
    temperature: 0.65,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: "Eres un docente de preparación preuniversitaria básica en el Perú. Respondes únicamente con un objeto JSON válido."
      },
      {
        role: "user",
        content: prompt
      }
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

  try {
    const jsonResp = JSON.parse(resp.getContentText());
    const text = jsonResp && jsonResp.choices && jsonResp.choices[0] && jsonResp.choices[0].message
      ? jsonResp.choices[0].message.content
      : "";
    return JSON.parse(text);
  } catch (e) {
    Logger.log("Error parseando JSON de Groq (" + modelo + "): " + e);
    return null;
  }
}

function llamarGeminiJSON_(apiKey, prompt, modelo) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.65,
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

  try {
    const jsonResp = JSON.parse(resp.getContentText());
    const text = jsonResp?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    return JSON.parse(text);
  } catch (e) {
    Logger.log("Error parseando JSON de Gemini (" + modelo + "): " + e);
    return null;
  }
}

function construirPromptUnificado(cursoReto, cursoError, incluirDudasSemana) {
  const bloqueDudasPrompt = incluirDudasSemana
    ? `- "dudas_semana": un arreglo con exactamente 3 dudas conceptuales típicas de alumnos preuniversitarios (de cursos distintos entre Física, Química, Álgebra, Aritmética, Geometría o Trigonometría), con pregunta realista de alumno y explicación clara del profesor.`
    : "";

  const bloqueDudasSchema = incluirDudasSemana
    ? `,
  "dudas_semana": [
    {
      "curso": "Física",
      "alumno": "Mateo R. • Ciclo Base",
      "pregunta": "¿Por qué en caída libre la aceleración sigue siendo $g$ hacia abajo incluso en el punto más alto cuando $v = 0$?",
      "explicacion": "Porque la velocidad instantánea cero no significa fuerza cero: la gravedad sigue actuando en todo momento y hace que la velocidad cambie de subir a bajar."
    },
    {
      "curso": "Álgebra",
      "alumno": "Valeria C. • Pre San Marcos",
      "pregunta": "Duda breve y natural del alumno sin gráficos.",
      "explicacion": "Respuesta clara, directa y formativa usando $...$ si hay fórmulas."
    },
    {
      "curso": "Química",
      "alumno": "Diego M. • Ciclo UNI",
      "pregunta": "Duda breve y natural del alumno sin gráficos.",
      "explicacion": "Respuesta clara, directa y formativa usando $...$ si hay fórmulas."
    }
  ]`
    : "";

  return `Actúa como un docente de preparación preuniversitaria en el Perú (ciclo base / inicial para UNI, UNMSM, UNFV, UNAC).
Genera EN UN SOLO JSON:
- "micro_reto": un ejercicio de nivel BÁSICO del curso de ${cursoReto}.
- "caza_error": un ejercicio de nivel BÁSICO del curso de ${cursoError}.
${bloqueDudasPrompt}

REGLAS OBLIGATORIAS:
1. SIN FIGURAS NI DIBUJOS: Todo debe entenderse y resolverse 100% con el texto y fórmulas. PROHIBIDO usar frases como "en la figura", "según el gráfico", "en el triángulo mostrado".
2. NIVEL BÁSICO PREUNIVERSITARIO (PERÚ): Problemas cortos, claros y formativos.
3. ERRORES CLÁSICOS DE EXAMEN:
   - En "micro_reto": diseña opciones distractoras basadas en errores reales de admisión.
   - En "caza_error": presenta una resolución en 4 líneas ("pasos") donde EXACTAMENTE UNA línea (1, 2, 3 o 4) tenga una falla conceptual o algebraica clásica.
4. NOTACIÓN MATEMÁTICA: Usa LaTeX estándar con $...$ para fórmulas o unidades cuando ayude a la claridad.

Responde ÚNICAMENTE con un objeto JSON válido (sin markdown ni texto fuera del JSON) con esta estructura exacta:
{
  "micro_reto": {
    "curso": "${cursoReto}",
    "tema": "Nombre corto del tema básico",
    "enunciado": "Enunciado completo sin necesidad de gráfico.",
    "opciones": {
      "A": "...",
      "B": "...",
      "C": "...",
      "D": "..."
    },
    "respuesta_correcta": "A",
    "trampa_clasica": "Explicación breve de la trampa en la que suelen caer.",
    "explicacion_corta": "Solución clara y directa paso a paso."
  },
  "caza_error": {
    "curso": "${cursoError}",
    "tema": "Nombre corto del tema básico",
    "problema": "Enunciado breve del problema básico sin gráficos.",
    "pasos": [
      "Paso 1: ...",
      "Paso 2: ...",
      "Paso 3: ...",
      "Paso 4: ..."
    ],
    "linea_error": 3,
    "diagnostico": "Por qué ese paso está mal y cuál es la corrección exacta."
  }${bloqueDudasSchema}
}`;
}

function validarPaquete(data, exigirDudasSemana) {
  if (!data || !data.micro_reto || !data.caza_error) return false;

  const r = data.micro_reto;
  const c = data.caza_error;

  const tieneCamposReto =
    r.curso && r.enunciado && r.opciones &&
    r.opciones.A && r.opciones.B && r.opciones.C && r.opciones.D &&
    ["A", "B", "C", "D"].includes(String(r.respuesta_correcta).trim()) &&
    r.explicacion_corta;

  const tieneCamposError =
    c.curso && c.problema && Array.isArray(c.pasos) && c.pasos.length === 4 &&
    [1, 2, 3, 4].includes(Number(c.linea_error)) &&
    c.diagnostico;

  if (!tieneCamposReto || !tieneCamposError) return false;

  if (exigirDudasSemana) {
    if (!Array.isArray(data.dudas_semana) || data.dudas_semana.length < 2) return false;
    const dudasValidas = data.dudas_semana.every(d => d && d.curso && d.alumno && d.pregunta && d.explicacion);
    if (!dudasValidas) return false;
  }

  const textoCompleto = `${r.enunciado} ${c.problema} ${c.pasos.join(" ")}`;
  const mencionaGrafico = /\b(figura|gr[aá]fico|dibujo|esquema mostrado|tri[aá]ngulo adjunto)\b/i.test(textoCompleto);
  if (mencionaGrafico) return false;

  return true;
}
