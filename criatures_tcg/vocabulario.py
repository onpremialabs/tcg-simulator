"""Vocabulario controlado de habilidades para cartas importadas.

La columna `habilidad` de la planilla acepta especificaciones como:

    al_entrar:robar(1)
    al_atacar:ganar_fuerza(1); imbloqueable
    al_jugar:botar_rival(3)                     (talismanes)
    continua:fuerza_aliados(1, raza=Bestia)     (tótems)
    anulacion                                    (talismán de respuesta)

Varias habilidades se separan con ";". Un valor fuera del vocabulario
rechaza la fila con un mensaje que lista las opciones disponibles.
"""

from __future__ import annotations

import re
import unicodedata

from . import habilidades as h

DISPARADORES = {"al_entrar": h.AL_ENTRAR, "al_atacar": h.AL_ATACAR,
                "al_morir": h.AL_MORIR, "al_jugar": h.AL_JUGAR}

# nombre -> (fábrica del efecto, objetivo requerido, plantilla de descripción)
EFECTOS = {
    "robar": (h.roba_cartas, None, "roba {n} carta(s)"),
    "recuperar": (h.recupera_castillo, None, "recupera {n} carta(s) del cementerio a tu castillo"),
    "botar_rival": (h.dana_castillo_rival, None, "el castillo rival bota {n} carta(s)"),
    "descartar_rival": (h.rival_descarta, None, "el rival descarta {n} carta(s) al azar"),
    "ganar_fuerza": (h.gana_fuerza_propia, None, "gana +{n} de fuerza permanente"),
    "potenciar": (lambda n: h.modifica_fuerza(n), h.OBJ_ALIADO_PROPIO,
                  "un aliado tuyo gana +{n} de fuerza"),
    "debilitar": (lambda n: h.modifica_fuerza(-n), h.OBJ_ALIADO_RIVAL,
                  "un aliado rival pierde {n} de fuerza"),
    "destruir_debil": (h.destruye_aliado_debil, h.OBJ_ALIADO_RIVAL,
                       "destruye un aliado rival de fuerza {n} o menos"),
    "remover_debil": (h.remueve_aliado_debil, h.OBJ_ALIADO_RIVAL,
                      "envía a la Remoción un aliado rival de fuerza {n} o menos"),
    "desterrar_debil": (h.destierra_aliado_debil, h.OBJ_ALIADO_RIVAL,
                        "destierra un aliado rival de fuerza {n} o menos"),
    "impedir_bloqueos": (lambda n: h.impide_bloqueos(), None,
                         "este turno el rival no puede bloquear"),
    "cancelar": (lambda n: h.cancela_efectos(), h.OBJ_PERMANENTE_RIVAL,
                 "cancela los efectos de un aliado o tótem rival en juego"),
    "destruir_objetivo": (lambda n: h.destruye_objetivo(), h.OBJ_ALIADO_RIVAL,
                          "destruye el aliado rival objetivo"),
    "desterrar_objetivo": (lambda n: h.destierra_objetivo(), h.OBJ_ALIADO_RIVAL,
                           "destierra el aliado rival objetivo"),
    "remover_castillo": (h.remueve_castillo_rival, None,
                         "remueve {n} carta(s) del Castillo rival"),
    "agrupar": (h.agrupa_recurso, None, "agrupa {n} Oro(s) a tu Reserva"),
    "rebote": (lambda n: h.rebota_objetivo(), h.OBJ_ALIADO_RIVAL,
               "devuelve un aliado rival a la mano de su dueño"),
    "robar_control": (lambda n: h.roba_control(), h.OBJ_ALIADO_RIVAL,
                      "toma el control de un aliado rival"),
}

# Razas conocidas en plural -> singular, para "si controlas Héroes".
_RAZA_SINGULAR = {
    "eternos": "Eterno", "tenebris": "Tenebris", "heroes": "Héroe",
    "dragones": "Dragón", "sombras": "Sombra", "faeries": "Faerie",
    "serpientes": "Serpiente", "bestias": "Bestia", "espiritus": "Espíritu",
}
# En singular tal como aparecen en "por cada <raza> que controles".
_RAZA_DIRECTA = {
    "eterno": "Eterno", "tenebris": "Tenebris", "heroe": "Héroe",
    "dragon": "Dragón", "sombra": "Sombra", "faerie": "Faerie",
    "serpiente": "Serpiente", "bestia": "Bestia", "espiritu": "Espíritu",
}

PALABRAS_CLAVE = {"imbloqueable", "anulacion"}

# Palabras clave de estado del juego oficial (se guardan sin tildes en la carta).
# Se aceptan con o sin tilde en la planilla: 'única'/'unica', 'relámpago'/...
PALABRAS_CLAVE_ESTADO = {
    "exhumar", "relampago", "inmunidad", "unica", "retorno",
    "furia", "absorcion", "mercenario", "barrera",
}

DESCRIPCIONES_PALABRAS = {
    "exhumar": "puede jugarse desde el Cementerio (si es Talismán, se remueve)",
    "relampago": "puede jugarse en cualquier fase, incluso en el turno rival",
    "inmunidad": "no puede ser elegido como objetivo por efectos del rival",
    "unica": "solo una copia por mazo",
    "retorno": "puede jugarse desde el Destierro (si es Talismán, se remueve)",
    "furia": "puede atacar el turno en que entra en juego",
    "absorcion": "cuando bloquea, reduce a cero el daño que se filtra",
    "mercenario": "sin límite de copias por mazo",
    "barrera": "al ser botada por daño, detiene la secuencia de daño en curso",
}

_PATRON = re.compile(r"^(\w+):(\w+)\((\d+)(?:\s*,\s*raza\s*=\s*([^)]+))?\)$")


def _sin_tildes(texto: str) -> str:
    forma = unicodedata.normalize("NFKD", texto)
    return "".join(c for c in forma if not unicodedata.combining(c))


class ErrorDeVocabulario(ValueError):
    pass


def _error(pieza: str) -> ErrorDeVocabulario:
    return ErrorDeVocabulario(
        f"habilidad desconocida: '{pieza}'. Usa disparador:efecto(n) con "
        f"disparadores {sorted(DISPARADORES)} y efectos {sorted(EFECTOS)}, "
        f"'continua:fuerza_aliados(n[, raza=R])' para tótems, o las palabras "
        f"clave {sorted(PALABRAS_CLAVE | PALABRAS_CLAVE_ESTADO)}.")


def parsear(especificacion: str | None) -> dict:
    """Convierte la columna `habilidad` en piezas de carta.

    Devuelve {"habilidades": [Habilidad], "imbloqueable": bool,
    "bono_continuo": dict | None, "descripcion": str}.
    """
    resultado = {"habilidades": [], "imbloqueable": False, "bono_continuo": None,
                 "palabras_clave": set(), "reduccion_coste": None, "descripcion": ""}
    if not especificacion or not str(especificacion).strip():
        return resultado

    descripciones: list[str] = []
    for pieza in str(especificacion).split(";"):
        pieza = pieza.strip().lower()
        if not pieza:
            continue
        token = _sin_tildes(pieza)
        if token in PALABRAS_CLAVE_ESTADO:
            resultado["palabras_clave"].add(token)
            descripciones.append(DESCRIPCIONES_PALABRAS[token])
            continue
        if pieza == "imbloqueable":
            resultado["imbloqueable"] = True
            descripciones.append("no puede ser bloqueado")
            continue
        if pieza == "anulacion":
            resultado["habilidades"].append(h.Habilidad(
                "Anulación", "Anula la carta que tu rival acaba de jugar.",
                h.ANULACION, h.sin_efecto))
            descripciones.append("anula la carta que tu rival acaba de jugar")
            continue
        coincidencia = _PATRON.match(pieza)
        if not coincidencia:
            raise _error(pieza)
        disparador, efecto, n, raza = coincidencia.groups()
        n = int(n)
        if disparador == "continua":
            if efecto != "fuerza_aliados":
                raise _error(pieza)
            resultado["bono_continuo"] = {"fuerza_aliados": n}
            texto = f"tus aliados ganan +{n} de fuerza"
            if raza:
                resultado["bono_continuo"]["raza"] = raza.strip().title()
                texto = f"tus aliados {raza.strip().title()} ganan +{n} de fuerza"
            descripciones.append(texto)
            continue
        if disparador not in DISPARADORES or efecto not in EFECTOS:
            raise _error(pieza)
        fabrica, objetivo, plantilla = EFECTOS[efecto]
        texto = plantilla.format(n=n)
        nombre_legible = efecto.replace("_", " ").title()
        resultado["habilidades"].append(h.Habilidad(
            nombre_legible, f"{disparador.replace('_', ' ').capitalize()}, {texto}.",
            DISPARADORES[disparador], fabrica(n), objetivo=objetivo))
        descripciones.append(f"{disparador.replace('_', ' ')}: {texto}")

    resultado["descripcion"] = "; ".join(descripciones).capitalize() + "." if descripciones else ""
    return resultado


def _extraer_palabras_iniciales(texto: str) -> tuple[set, bool, list, str]:
    """Extrae la lista inicial de palabras clave del texto oficial de una carta.

    Las cartas de MyL suelen abrir con una enumeración ("Furia, exhumar,
    retorno. Cuando entra en juego…"). Si la primera oración comienza con una
    palabra clave reconocida, se recogen todas las reconocidas de esa oración.
    Devuelve (reconocidas, imbloqueable, no_reconocidas, resto_del_texto).
    """
    primera, _, resto = str(texto).partition(".")
    piezas = [p.strip() for p in primera.split(",") if p.strip()]
    if not piezas:
        return set(), False, [], str(texto)
    primero = _sin_tildes(piezas[0].lower())
    if primero not in PALABRAS_CLAVE_ESTADO and primero != "imbloqueable":
        return set(), False, [], str(texto)  # no es una lista de palabras clave
    reconocidas: set = set()
    imbloqueable = False
    desconocidas: list[str] = []
    for pieza in piezas:
        token = _sin_tildes(pieza.lower())
        if token in PALABRAS_CLAVE_ESTADO:
            reconocidas.add(token)
        elif token == "imbloqueable":
            imbloqueable = True
        else:
            desconocidas.append(pieza)
    return reconocidas, imbloqueable, desconocidas, resto.strip()


# --- Extractor de patrones de lenguaje natural (textos oficiales del set VK) ---
#
# Reconoce las frases de plantilla más frecuentes del set y las mapea a los
# efectos del motor. Es TOLERANTE: una frase no reconocida no se representa
# (la carta queda parcial). No hay casos por nombre de carta (constitución III).

# Disparadores por la frase que abre la oración.
_DISPARADORES_TEXTO = [
    (re.compile(r"^cuando entra en juego\b"), h.AL_ENTRAR, "al entrar"),
    (re.compile(r"^cuando juegues esta carta\b"), h.AL_JUGAR, "al jugar"),
]

# Efectos reconocibles dentro de una oración disparadora: (regex, efecto,
# usa_numero). El regex captura el número en el grupo 1 cuando corresponde.
# El objetivo (propio/rival) lo determina el efecto en EFECTOS.
_NUM_PALABRA = {"una": 1, "un": 1, "dos": 2, "tres": 3}


def _numero(texto: str) -> int:
    texto = texto.strip().lower()
    return int(texto) if texto.isdigit() else _NUM_PALABRA.get(texto, 1)


_PATRONES_EFECTO = [
    # bota N al Castillo rival: exige "objetivo"/"rival" antes de "bota"
    (re.compile(r"(?:objetivo|rival)[^.]{0,25}?bota (\d+) carta"), "botar_rival", True),
    # remueve N primeras cartas del Castillo (del rival: "su Castillo")
    (re.compile(r"remueve las (\d+) primeras cartas de su castillo"), "remover_castillo", True),
    # destruye el Aliado objetivo (sin tope de fuerza)
    (re.compile(r"destruye (?:el|un|al) aliado objetivo"), "destruir_objetivo", False),
    # destierra el Aliado objetivo
    (re.compile(r"destierra (?:el|un|al) aliado objetivo"), "desterrar_objetivo", False),
    # el jugador objetivo descarta (al azar) N/una carta de su Mano
    (re.compile(r"objetivo descarta (?:al azar )?(\w+) carta"), "descartar_rival", True),
    # roba(s)/robar N cartas (propio): no precedido por "objetivo"
    (re.compile(r"(?<!objetivo )rob(?:a|as|ar) (\w+) carta"), "robar", True),
    # agrupa el/hasta N Oro(s) → devolver recurso a la Reserva
    (re.compile(r"agrupa (?:el|los|hasta )?(\w+) oro"), "agrupar", True),
    (re.compile(r"agrupa el oro objetivo"), "agrupar", False),  # "el Oro objetivo" = 1
    # sube a la Mano … el Aliado objetivo → rebote
    (re.compile(r"sube a la mano[^.]*aliado objetivo"), "rebote", False),
    # ganas el control … del Aliado objetivo → robo de control
    (re.compile(r"ganas el control[^.]*aliado objetivo"), "robar_control", False),
]

# Reducción de coste (spec 007): descriptor evaluado por Jugador.coste_de.
_REDUCCIONES = [
    # "reduce su coste en N por cada <raza> que controles"
    (re.compile(r"reduce su coste en (\d+) por cada (\w+) que controles"), "por_raza"),
    # "reduce su coste en N por cada Aliado en juego" (propios, en esta parte)
    (re.compile(r"reduce su coste en (\d+) por cada aliado en juego"), "aliados"),
    # "reduce su coste en N si controlas <raza>" (ambos órdenes de la frase)
    (re.compile(r"reduce su coste en (\d+) si controlas (\w+)"), "si_raza"),
    (re.compile(r"si controlas (\w+), reduce su coste en (\d+)"), "si_raza_inv"),
    # "reduce su coste en N por cada carta que tengas en tu mano"
    (re.compile(r"reduce su coste en (\d+) por cada carta que tengas en tu mano"), "mano"),
    # --- dependientes del rival o del turno (spec 008) ---
    (re.compile(r"reduce su coste en (\d+) por cada carta en el cementerio del jugador objetivo"),
     "cementerio_rival"),
    (re.compile(r"reduce su coste en (\d+) si jugaste (\w+) este turno"), "si_turno"),
    (re.compile(r"si jugaste (\w+) este turno, reduce su coste en (\d+)"), "si_turno_inv"),
    (re.compile(r"si tienes (\d+) o menos cartas en tu mano, reduce su coste en (\d+)"),
     "si_mano_max"),
]


def extraer_reduccion(texto: str) -> dict | None:
    """Descriptor de reducción de coste auto-referencial, o None.

    Solo formas que miran el tablero/mano PROPIOS (spec 007). Las que dependen
    del rival o del historial del turno se ignoran (quedan pendientes).
    """
    bajo = _sin_tildes(str(texto).lower())
    for patron, tipo in _REDUCCIONES:
        m = patron.search(bajo)
        if not m:
            continue
        # El orden invertido pone la raza en el grupo 1 y el número en el 2.
        if tipo == "si_raza_inv":
            raza = _RAZA_SINGULAR.get(m.group(1)) or _RAZA_DIRECTA.get(m.group(1))
            return {"cantidad": int(m.group(2)), "si_raza": raza} if raza else None
        if tipo == "cementerio_rival":
            return {"por_cementerio_rival": int(m.group(1))}
        if tipo == "si_turno":
            raza = _RAZA_SINGULAR.get(m.group(2)) or _RAZA_DIRECTA.get(m.group(2))
            return {"cantidad": int(m.group(1)), "si_jugaste_raza": raza} if raza else None
        if tipo == "si_turno_inv":
            raza = _RAZA_SINGULAR.get(m.group(1)) or _RAZA_DIRECTA.get(m.group(1))
            return {"cantidad": int(m.group(2)), "si_jugaste_raza": raza} if raza else None
        if tipo == "si_mano_max":
            return {"si_mano_max": int(m.group(1)), "cantidad": int(m.group(2))}
        cantidad = int(m.group(1))
        if tipo == "por_raza":
            palabra = m.group(2)
            if palabra == "aliado":
                return {"cantidad": cantidad, "por": "aliados"}
            raza = _RAZA_DIRECTA.get(palabra)
            if raza:
                return {"cantidad": cantidad, "por_raza": raza}
            return None  # raza no reconocida: se deja pendiente
        if tipo == "si_raza":
            raza = _RAZA_SINGULAR.get(m.group(2)) or _RAZA_DIRECTA.get(m.group(2))
            if raza:
                return {"cantidad": cantidad, "si_raza": raza}
            return None
        return {"cantidad": cantidad, "por": tipo}  # "aliados" | "mano"
    return None


# Búsqueda en el Castillo propio a la Mano. Exige "en tu castillo" y "pon…".
_BUSQUEDA = re.compile(
    r"busca (?:un |una |hasta \d+ )?(aliado|totem|oro|carta[^.]*?) en tu castillo[^.]*pon")


def _extraer_busqueda(bajo: str):
    """Filtro de una búsqueda a la Mano, o False si la oración no es una.

    Devuelve None (cualquier carta), "aliado", "totem", "oro" o una raza.
    """
    m = _BUSQUEDA.search(bajo)
    if not m:
        return False
    palabra = m.group(1)
    if palabra.startswith("aliado"):
        return "aliado"
    if palabra.startswith("totem"):
        return "totem"
    if palabra == "oro":
        return "oro"
    # "carta de <raza>" → raza; "carta …" / "carta que no sea oro" → cualquiera.
    m2 = re.search(r"carta de (\w+)", palabra)
    if m2:
        return _RAZA_DIRECTA.get(m2.group(1))  # None si no es raza conocida
    return None


def extraer_de_texto(texto: str) -> tuple[list, list[str], bool]:
    """Extrae habilidades de las oraciones disparadoras de un texto oficial.

    Devuelve (habilidades, descripciones, todo_cubierto). `todo_cubierto` es
    True si cada oración no vacía fue una oración disparadora que produjo al
    menos un efecto (permite marcar la carta JUGABLE).
    """
    habilidades: list = []
    descripciones: list[str] = []
    todo_cubierto = True
    for oracion in str(texto).split("."):
        limpia = oracion.strip()
        if not limpia:
            continue
        bajo = _sin_tildes(limpia.lower())
        disparador = next((d for pat, d, _ in _DISPARADORES_TEXTO
                           if pat.search(bajo) for d in [d]), None)
        etiqueta_disp = next((et for pat, _, et in _DISPARADORES_TEXTO
                              if pat.search(bajo)), "")
        if disparador is None:
            todo_cubierto = False  # oración no disparadora: queda pendiente
            continue
        efectos_en_oracion = 0
        for patron, nombre_efecto, usa_n in _PATRONES_EFECTO:
            m = patron.search(bajo)
            if not m:
                continue
            fabrica, objetivo, plantilla = EFECTOS[nombre_efecto]
            # 'agrupar' sin número explícito ("el Oro objetivo") vale 1.
            n = _numero(m.group(1)) if usa_n else (1 if nombre_efecto == "agrupar" else 0)
            texto_efecto = plantilla.format(n=n) if "{n}" in plantilla else plantilla
            habilidades.append(h.Habilidad(
                nombre_efecto.replace("_", " ").title(),
                f"{etiqueta_disp.capitalize()}, {texto_efecto}.",
                disparador, fabrica(n), objetivo=objetivo))
            descripciones.append(f"{etiqueta_disp}: {texto_efecto}")
            efectos_en_oracion += 1
        # Búsqueda/tutor: "busca [filtro] en tu Castillo y ponl… en tu Mano".
        filtro = _extraer_busqueda(bajo)
        if filtro is not False:
            habilidades.append(h.Habilidad(
                "Buscar", f"{etiqueta_disp.capitalize()}, busca una carta en tu Castillo.",
                disparador, h.busca_en_castillo(filtro)))
            descripciones.append(f"{etiqueta_disp}: busca una carta en tu Castillo")
            efectos_en_oracion += 1
        if efectos_en_oracion == 0:
            todo_cubierto = False  # disparador sin efecto reconocido
    return habilidades, descripciones, todo_cubierto


def parsear_tolerante(especificacion: str | None) -> dict:
    """Como `parsear`, pero nunca lanza: degrada de forma explícita.

    Añade la clave ``soporte`` al resultado:
    - ``"completo"``: toda la especificación se representó como datos (la carta
      queda JUGABLE): palabras clave iniciales + efectos extraídos del texto
      cubren todo el texto.
    - ``"parcial"``: se representó parte (palabras clave y/o algunos efectos);
      queda texto sin cubrir.
    - ``"ninguno"``: no se pudo representar nada (PENDIENTE); conserva su texto.

    Se usa al importar cartas oficiales (MyL). El modo estricto (`parsear`, que
    lanza `ErrorDeVocabulario`) se mantiene para las cartas de diseño propio.
    """
    try:
        resultado = parsear(especificacion)
        resultado["soporte"] = "completo"
        return resultado
    except ErrorDeVocabulario:
        pass
    resultado = parsear(None)  # resultado vacío pero válido
    reconocidas, imbloqueable, desconocidas, resto = (
        _extraer_palabras_iniciales(especificacion))

    # Extractor de patrones sobre el texto tras las palabras clave iniciales.
    habilidades, descripciones, cubierto = extraer_de_texto(resto or "")
    resultado["habilidades"] = habilidades

    # Reducción de coste (descriptor, no efecto): se evalúa sobre todo el texto.
    reduccion = extraer_reduccion(especificacion)
    if reduccion is not None:
        resultado["reduccion_coste"] = reduccion
        descripciones = descripciones + ["reduce su coste según tu tablero"]

    if reconocidas or imbloqueable:
        resultado["palabras_clave"] = reconocidas
        resultado["imbloqueable"] = imbloqueable
        descripciones = [DESCRIPCIONES_PALABRAS[p] for p in sorted(reconocidas)] + (
            ["no puede ser bloqueado"] if imbloqueable else []) + descripciones
        # Cubierto si la lista de palabras no dejó colas y el texto restante
        # quedó totalmente cubierto por el extractor.
        cubierto_total = not desconocidas and cubierto
        resultado["soporte"] = "completo" if cubierto_total else "parcial"
    elif habilidades:
        # Sin palabras clave iniciales pero con efectos extraídos del texto.
        resultado["soporte"] = "completo" if cubierto else "parcial"
    elif reduccion is not None:
        # Solo reducción de coste: mecánica representada, resto pendiente.
        resultado["soporte"] = "parcial"
    else:
        resultado["soporte"] = "ninguno"

    if descripciones:
        resultado["descripcion"] = "; ".join(descripciones).capitalize() + "."
    return resultado
