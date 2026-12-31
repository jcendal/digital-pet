# Crianza regional y jefes · simulación web

Revisión de `622168b`. [Resultados por forma y zona](regional-simulation.csv) · [Especificación](spec.md) · [Rutas](web-v3.csv). Estudio histórico al 15 %. Consulta los [cambios aplicados en v4](regional-design.md) para el reparto actual del 25 %.

## Qué depende de un jefe

- Las nueve insignias de Perfil son conmemorativas. Ninguna de las 1.049 rutas individuales las exige. La [regla de crianza](../../../packages/web-digital-pet/src/domain/pet/regional-badges.ts) comprueba huevo y cambio de forma consecutivo en un mismo historial.
- El [desbloqueo del huevo](../../../packages/digital-pet-fields/src/data/egg-discoveries.ts) sí pide una victoria contra cualquiera de los dos jefes de su región, salvo el inicial. Se conserva para toda la partida. El bebé puede nacer mucho después con un compañero distinto. El cofre no desbloquea el huevo.
- De las [rutas v3](../../../packages/web-digital-pet/src/domain/pet/evolution-routes.ts), 141 piden victorias que pueden ser normales y 139 aceptan finales de cofre o jefe. Solo **Tailmon adulto → Mummymon** exige directamente una estrella, de la Pirámide invertida. Cualquier compañero puede haberla ganado. No bloquea Angewomon ni LadyDevimon. Es la única entrada por evolución individual a Mummymon. La crianza desde huevo hasta ese Tailmon pasa por Sabana. También hay otras vías de adquisición como los cofres.
- Etapas 1 a 3 sin estrellas obligatorias. Tokomon X → Dracomon X pide una victoria en cualquier región. Kokuwamon → Tankmon pide una en Sabana. Otamamon y Patamon → Manbomon piden una en Playa Coela. Con combate automático se estima un 76 %, 88 %, 85 % y 91 % de conseguir al menos una victoria por salida, respectivamente, usando Sabana en el primer caso. Keramon X solo tiene una salida individual y pide cuatro cuidados y dos regiones completadas, que pueden ser fáciles. El acceso por crianza a Keramon X exige antes el huevo Misterio.
- Recorrido ascendente por separado desde cada familia, manteniendo el origen y permitiendo cumplir objetivos futuros. De 492 formas alcanzables sin fusión, 188 se crían desde el huevo inicial. Las 304 restantes precisan otra familia. **78 dependen exclusivamente del conjunto de tres huevos difíciles**. Son 3, 5, 14, 23, 15, 17 y 1 formas en etapas 1 a 7. El cálculo excluye reclutamiento, intercambio, fusiones y huevos antiguos. No implica que 78 fichas sean imposibles por otras vías.

## El coste de llegar al jefe

El [sorteo](../../../packages/web-digital-pet/src/domain/adventure/preview.ts) asigna un 15 % a la salida. No hay garantía acumulativa. Para obtener la primera estrella hace falta llegar vivo y ganar. Con dos vidas se puede reintentar el jefe una vez tras una derrota. Un empate final no otorga estrella. La espera es de dos horas desde cada inicio por compañero.

| Forma fija en Pirámide | Alcanza al jefe si salió | Gana al llegar, con reintento | Estrella por salida | Media de salidas | Mediana | P90 |
|---|---:|---:|---:|---:|---:|---:|
| Agumon | 6,7 % | 12,8 % | 0,13 % | 779 | 540 | 1.793 |
| Tailmon adulto | 20,7 % | 19,6 % | 0,61 % | 165 | 114 | 379 |
| MetalGreymon | 15,9 % | 32,7 % | 0,78 % | 128 | 89 | 294 |
| WarGreymon | 18,6 % | 58,9 % | 1,65 % | 61 | 42 | 139 |
| Omegamon | 18,7 % | 58,0 % | 1,63 % | 61 | 43 | 141 |

Cada forma genera su propia dificultad de ruta. Aumentar de etapa no siempre facilita llegar al final. Las medias con forma fija son comparaciones, especialmente en bebés que evolucionan pronto. No se deben interpretar como duración de una partida real. P90 es el número de intentos para que el 90 % haya tenido éxito. Subir el sorteo al 30 % aún dejaría a Tailmon en unas 82 salidas de media. Los combates manuales y otras elecciones cambian los resultados.

## Trayectorias con XP y espera

En 900 partidas sin estrella previa, Tailmon empieza con 0/480 XP y Mummymon marcado. Se conserva el estado entre aventuras en la Pirámide, separadas por dos horas, sin comida, limpieza, sustituciones, duelos ni cambios de ruta. Se detiene la serie al conseguir la primera estrella o al intento 120.

- En 856 de 900 la barra se llenó en una salida anterior a la estrella o continuaba esperando al acabar el estudio. La mediana de ese grupo fue 9 salidas. Solo 47 obtuvieron la estrella en 10 intentos y 140 en 30. A los 120 intentos seguían esperando 449 de 900.
- Entre los 451 éxitos, 28 aún no completaban la XP al ganar, 56 terminaron en Mummymon y 367 pasaron directamente por Mummymon hasta DoneDevimon en la misma liquidación. Ambas formas quedan registradas. El problema es que el jugador apenas usa la forma buscada. En las 760 partidas aún sin estrella tras 30 salidas, el excedente mediano rondaba 1.140 XP. No se recomienda borrar XP.
- Otras 800 series con Omegamon, hasta 100 salidas, dieron una mediana de 42 intentos y 155 series sin éxito al corte. A tres aventuras diarias, 42 y 120 intentos equivalen a unos 14 y 40 días.

## Alternativas para decidir

Mantener la estrella exclusivamente por vencer al jefe. Probar como acceso al huevo una victoria contra el jefe o tres cofres de la misma región, acumulados por partida. Conservar los desbloqueos existentes. Abrir el cofre debe contar aunque se rechace al compañero. No exigir que aparezcan tres cofres seguidos.

| Huevo con Omegamon | Media actual | Jefe o tres cofres |
|---|---:|---:|
| Sabana | 13,5 | 4,5 |
| Acuático | 13,7 | 4,6 |
| Bosque | 22,2 | 7,2 |
| Máquina | 23,5 | 7,5 |
| Dragón | 22,8 | 7,3 |
| Jungla | 22,5 | 7,2 |
| Pesadilla | 66,9 | 16,9 |
| Oscuridad | 63,6 | 16,1 |
| Misterio | 61,5 | 15,6 |
| **Nueve huevos** | **310** | **87** |

Son salidas dedicadas a las nueve regiones desde cero, sin contar la crianza. Para la ruta individual de Tailmon, mantener la estrella previa como atajo y aceptar una expedición completada en la Pirámide con Tailmon, incluido cofre. La forma aún debe tener 480 XP. En 2.500 series por umbral se simuló la elegibilidad en memoria al abrir el cofre indicado. La simulación reutilizó el predicado de estrella como señal temporal, sin escribir en partidas. En el juego se debe consultar el final de región, nunca fabricar una victoria.

| Alternativa para Tailmon | Mediana de salidas hasta evolucionar | P90 | Termina la salida ya en DoneDevimon |
|---|---:|---:|---:|
| Jefe o 1 cofre | 9 | 15 | 0,32 % |
| Jefe o 2 cofres | 10 | 21 | 3,92 % |
| Jefe o 3 cofres | 14 | 28 | 21,52 % |

Para el caso de un solo cofre ya existe el dato por forma en `routes.finales`. Para los huevos hace falta persistir un contador por región, acotado y actualizado una vez por recibo, independiente de la etapa. Revisar copias, deshacer, cambios de equipo y compatibilidad de rutas marcadas. No reconstruir conteos históricos a partir de la Dex o de regiones distintas. Mostrar el progreso en la selección de huevo. Mantener el sorteo de evoluciones elegibles y explicar que seguir una ruta asegura solo el siguiente cambio.

## Crianza y azar

180.000 ensayos desde la eclosión, 5.000 por familia y escenario, semilla 709. Sin rutas marcadas y sin cuidados adicionales, la probabilidad de insignia por huevo es de un tercio o la mitad. Con dos cuidados en bebé I y tres en bebé II, la competencia sube. En seis familias queda en 1/8, en las otras tres en 1/4. Al marcar ambos pasos correctos por separado se obtuvieron 45.000 de 45.000. El origen permanece desbloqueado aunque se falle una crianza. La pantalla del huevo podría indicar que existe una insignia, respetando el secreto de los destinos. No forzar ni revelar una línea completa.

## Método y límites

- Se ejecutaron las funciones reales de [aventura](../../../packages/web-digital-pet/src/domain/adventure/journey.ts) y combate v3 en Bun. Se usó el cierre automático del duelo mediante skip, que ejecuta las rondas con Auto. Se rechazaron las ofertas. Se eligió el refugio visible o el carril que llevaba a él y, en su defecto, la primera opción disponible. Nunca se consultó el final oculto para elegir.
- 320.000 salidas independientes, con 1.165.320 combates, ocho formas en las diez regiones, mitad de mapas con jefe y mitad con cofre para medir ambos finales por separado. Semilla 912374. Control adicional con el sorteo natural del 15 % en 70.000 salidas de Pirámide, semilla 6234104. En 15.000 de Tailmon priorizando refugios aparecieron 2.236 mapas con jefe, se alcanzó a 474 y se ganó a 102. Con decisiones aleatorias fueron 14 estrellas en 10.000 salidas. Con Omegamon, 269 de 15.000 y 66 de 10.000 respectivamente.
- El CSV usa 245.760 mapas adicionales y probabilidades de combate automático calculadas con el método del [estudio de rutas](../../../packages/web-digital-pet/tooling/evolution-tree/route-study.ts), contando cada estado de vidas, bifurcación y segundo intento. Semilla 481, ambos jefes equiprobables. 2.048 mapas por jefe y final para Tailmon y Omegamon en las diez regiones. 512 para diez formas adicionales en cuatro regiones. Si p es la probabilidad de estrella por salida y c la de abrir cofre, la media hasta la primera estrella es 1/p. La media con alternativa de k cofres es (1 − (c/(p+c))^k)/p. Las probabilidades del CSV son porcentajes. No se promedian las dos ramas al 50 % para estimar la duración.
- Las series continuas usan el sorteo real, semilla 497000, 77.472 salidas de Tailmon y 39.110 de Omegamon. Las variantes son contrafactuales, sin cambios de código de producción. Las cifras son estimaciones, sin telemetría de jugadores. La dificultad manual, el tiempo de juego y las estrategias de ruta no se infieren de estas muestras.
