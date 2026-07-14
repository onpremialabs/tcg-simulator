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
}

PALABRAS_CLAVE = {"imbloqueable", "anulacion"}

_PATRON = re.compile(r"^(\w+):(\w+)\((\d+)(?:\s*,\s*raza\s*=\s*([^)]+))?\)$")


class ErrorDeVocabulario(ValueError):
    pass


def _error(pieza: str) -> ErrorDeVocabulario:
    return ErrorDeVocabulario(
        f"habilidad desconocida: '{pieza}'. Usa disparador:efecto(n) con "
        f"disparadores {sorted(DISPARADORES)} y efectos {sorted(EFECTOS)}, "
        f"'continua:fuerza_aliados(n[, raza=R])' para tótems, o las palabras "
        f"clave {sorted(PALABRAS_CLAVE)}.")


def parsear(especificacion: str | None) -> dict:
    """Convierte la columna `habilidad` en piezas de carta.

    Devuelve {"habilidades": [Habilidad], "imbloqueable": bool,
    "bono_continuo": dict | None, "descripcion": str}.
    """
    resultado = {"habilidades": [], "imbloqueable": False,
                 "bono_continuo": None, "descripcion": ""}
    if not especificacion or not str(especificacion).strip():
        return resultado

    descripciones: list[str] = []
    for pieza in str(especificacion).split(";"):
        pieza = pieza.strip().lower()
        if not pieza:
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
