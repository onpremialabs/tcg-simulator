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
    resultado = {"habilidades": [], "imbloqueable": False,
                 "bono_continuo": None, "palabras_clave": set(), "descripcion": ""}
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


def parsear_tolerante(especificacion: str | None) -> dict:
    """Como `parsear`, pero nunca lanza: degrada de forma explícita.

    Añade la clave ``soporte`` al resultado:
    - ``"completo"``: toda la especificación se representó como datos.
    - ``"parcial"``: el texto oficial abre con palabras clave que el motor SÍ
      ejecuta (furia, exhumar, relámpago…); se activan esas palabras y el
      resto del texto queda como reglas aún no soportadas.
    - ``"ninguno"``: no se pudo representar nada. El resultado queda vacío
      pero válido; la carta se marca pendiente y conserva su texto de reglas,
      sin fabricar comportamiento.

    Se usa al importar cartas oficiales (MyL), cuyo texto de reglas todavía no
    cabe completo en el vocabulario. El modo estricto (`parsear`, que lanza
    `ErrorDeVocabulario`) se mantiene para las cartas de diseño propio.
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
    if reconocidas or imbloqueable:
        resultado["palabras_clave"] = reconocidas
        resultado["imbloqueable"] = imbloqueable
        lineas = [DESCRIPCIONES_PALABRAS[p] for p in sorted(reconocidas)]
        if imbloqueable:
            lineas.append("no puede ser bloqueado")
        resultado["descripcion"] = "; ".join(lineas).capitalize() + "."
        resultado["soporte"] = (
            "completo" if not desconocidas and not resto else "parcial")
    else:
        resultado["soporte"] = "ninguno"
    return resultado
