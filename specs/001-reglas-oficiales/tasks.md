# Tasks: Reglas oficiales de Mitos y Leyendas (iteración P1–P2)

- [x] T01 Modelo de cartas: TIPO_TOTEM, Arma con bono_fuerza, Totem con
      bono_continuo, Aliado con raza y armas anexadas (cartas.py)
- [x] T02 Jugador por zonas: castillo-mazo, líneas, reserva/oro pagado,
      destierro; botar cartas como daño (jugador.py)
- [x] T03 Motor: fases oficiales (agrupación, vigilia, batalla con daño por
      diferencia, final con robo y descarte a 8), mulligan y preparación
      oficial (motor.py)
- [x] T04 Efecto anexar arma + efectos existentes sobre las zonas nuevas
      (habilidades.py)
- [x] T05 Cartas base rebalanceadas: razas, armas anexables, 2 tótems, mazo
      básico de 50 (datos_cartas.py, coleccion.py)
- [x] T06 Árbol re-mapeado: protección, recuperación (arbol_habilidades.py)
- [x] T07 Mazos: tamaño 50 y migración de mazos guardados (mazos.py)
- [x] T08 Controladores IA y humano de consola: API mulligan/descarte y
      heurísticas sobre líneas (controladores.py)
- [x] T09 GUI: zonas nuevas en el tablero, solicitudes mulligan/descarte,
      tótems visibles (interfaz_grafica/tablero.py)
- [x] T10 CLI: textos de zonas nuevas (main.py)
- [x] T11 Tests: reglas del manual codificadas (daño bota, derrota por
      castillo vacío, tabla de combate, mareo bloquea, oro primera carta,
      ciclo reserva/pagado, armas en cascada, tótem con raza, mulligan,
      límite de mano, migración de mazos, árbol nuevo)
- [x] T12 Demo bot actualizado, demo HTML y grafo regenerados, README de
      reglas actualizado
- [x] T13 Suite completa verde + partidas IA vs IA en 20 semillas (SC-001)
- [x] US5 Guerra de Talismanes: ventana alternada de Talismanes en la
      Batalla, comenzando por el defensor, hasta doble pase
- [x] US5 Anulación: talismán de respuesta (Trafuca) que manda la carta
      rival recién jugada al Cementerio sin efecto
- [x] Enmienda del usuario: zona de Remoción (junto al Oro Pagado, sobre el
      Cementerio) además del Destierro (bajo el Cementerio); retirar a esas
      zonas no dispara "al morir". Efectos remover_debil/desterrar_debil en
      el vocabulario, carta "Soplo del Olvido", visor de zonas en la GUI y
      conteos en consola. Castillo boca abajo documentado como regla de
      información oculta (constitución 1.1.0).
