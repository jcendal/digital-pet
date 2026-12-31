# Evoluciones web · auditoría y seguimiento

[Brief](implementation-brief.md) · [Especificación](spec.md) · [Auditoría de partida](route-audit.md) · [Parejas documentadas](source-review.md#separate-two-parent-ledger)

La auditoría inicial comparó 1.291 rutas individuales con una propuesta de 1.053. La propuesta tenía 142 rutas sin requisito real. Los CSV de aquella auditoría se conservan como referencia previa.

| Punto | Hallazgo | Decisión de implementación |
|---|---|---|
| A01 | 142 rutas exigían marcar sin otra condición | Dar a cada par una regla explícita. Marcar solo asegura una ruta disponible. |
| A02 | El sorteo ignoraba nueve regionales y una estrella | Incluir todas las rutas habilitadas una vez por ID. |
| A03 | 53 cambios de forma terminal y 460 enlaces retirados | Mantener la política de la forma que ya se está criando y validar recorridos históricos. |
| A04 | Se pierde la oportunidad de fusionar al cruzar el 100 % | Permitir reservar la fusión desde la Dex y confirmar manualmente. |
| A05 | Seis recetas y dos resultados mixtos | Ampliar con cuatro parejas documentadas. Reservar Omegamon y Paildramon para la fusión. |
| A06 | Saltos automáticos de varias etapas | Exigir objetivos en todos los saltos. |
| A07 | 93,7 % de rutas solo por XP | Mantener líneas principales accesibles y recompensar la exploración, el cuidado y los finales. |
| A08 | La Dex asume que todo requisito único es una lista | Distinguir contadores, regiones y condiciones de cuenta. Compartir el árbol en ambos sentidos. |
| A09 | Falta una vía de crianza para dos ingredientes | Verificar desde los diez huevos cada ingrediente y las formas previamente alcanzables. |

## Resultado local · política web v3

Los nueve puntos tienen implementación y comprobaciones locales. El [detalle de las 1.509 parejas](web-v3.csv) permite filtrar por ID, etapa, condición, origen y cambio. Se mantienen 517 enlaces con la misma regla, 314 cambian de regla, se incorporan 218 y se retiran 460. Los datos se aplican en [la tabla de crianza](../../../packages/web-digital-pet/src/domain/pet/evolution-policy.ts) y [el evaluador de condiciones](../../../packages/web-digital-pet/src/domain/pet/evolution-routes.ts). El catálogo generado queda intacto.

### A01, A02 y A07 · incentivos y sorteo

Una ruta individual cuenta una pareja origen → destino. La barra de XP es necesaria en todas. Las filas siguientes son excluyentes. Las eclosiones, ofertas de reclutamiento y fusiones se cuentan aparte.

| Requisito adicional | Rutas | Qué cuenta |
|---|---:|---|
| Ninguno | 582 | Antes eran 1.210 de 1.291. La proporción baja del 93,7 % al 55,5 % |
| Cuidados | 177 | 10 piden 2 acciones, 35 piden 3, 46 piden 4, 48 piden 5 y 38 piden 6 |
| Victorias en regiones distintas | 138 | 65 piden una, 51 piden dos y 22 piden tres |
| Victoria en una región concreta | 3 | Dos en Océano Digital y una en Sabana Orientación |
| Regiones completadas | 115 | 23 piden una, 82 piden dos y 10 piden tres |
| Cuidados y regiones completadas | 24 | Una de 4 + 2, dos de 8 + 2 y 21 de 8 + 3 |
| Origen del huevo | 9 | Una rama por cada familia regional |
| Estrella de la Pirámide Invertida | 1 | Tailmon → Mummymon |
| **Total** | **1.049** | **477 orígenes y 583 destinos distintos** |

**281 rutas** usan una condición de aventura, incluida la estrella. **201** usan cuidados. Se solapan las 24 mixtas. Un cofre ayuda a **139** rutas, incluso si contiene una oferta que rechazas. No se exige obtener un cofre en exclusiva. Vencer al jefe también completa la región. Los guardianes de recorridos anteriores conservan su crédito. Una victoria de aventura cuenta una vez por región en la forma actual. Los duelos sociales siguen dando XP según sus propias reglas. Dar comida o limpiar una deposición suma un cuidado. No se exige dejar suciedad.

De las 142 rutas pendientes, 50 reciben victorias, 45 finales, 24 cuidados y 21 objetivos mixtos. Stingmon → Paildramon pasa a fusión. Paildramon → Magnamon queda libre para no forzar un salto de etapa. No hay ninguna que exija marcarla para entrar al sorteo. Marcar solo asegura el siguiente paso. Si falta un requisito, se conservan la barra y el excedente hasta cumplirlo o confirmar una alternativa válida. Sin marcar, cada ID habilitado tiene el mismo peso. No hay selección de una línea completa.

Por ejemplo, con Agumon recién obtenido solo está disponible Greymon. Una victoria añade GeoGreymon. Cuatro cuidados añaden Tyranomon. Ocho cuidados y dos regiones completadas habilitan el vínculo. Con todas las condiciones satisfechas y sin ruta marcada hay un 25 % por destino. Con una ruta marcada y cumplida hay un 100 % para ella.

| Etapa de origen | XP | Cuidados | Victorias | Finales | Mixtas | Origen o estrella | Total |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | 32 | 10 | 0 | 0 | 0 | 0 | 42 |
| 2 | 59 | 35 | 1 | 0 | 0 | 9 | 104 |
| 3 | 131 | 46 | 67 | 1 | 3 | 0 | 248 |
| 4 | 186 | 48 | 56 | 33 | 0 | 1 | 324 |
| 5 | 172 | 38 | 17 | 77 | 1 | 0 | 305 |
| 6 | 2 | 0 | 0 | 4 | 20 | 0 | 26 |

La primera pasada dejó 657 caminos libres. La segunda encontró 82 bifurcaciones enteramente libres. Se ajustaron 75 alternativas. Agumon X, Falcomon, V-mon, Agnimon, Wolfmon, Garummon y Shakkoumon mantienen dos opciones libres. Turuiemon sigue llegando a Andiramon por XP. Rapidmon recompensa completar una región. La propuesta prioriza la línea principal al elegir la salida libre. Los umbrales de esfuerzo son decisiones de diseño, no datos oficiales de los dispositivos.

### A03 y A06 · continuidad y saltos

La [migración](../web-adventure/save-migrations.md) conserva la forma actual. Una ruta antigua marcada sigue siendo válida aunque falte en el árbol nuevo, salvo las siete entradas individuales a las dos fusiones. El cambio de forma inicia la política v3. Las 30 formas anteriormente terminales pueden adoptar objetivos desde la Dex sin perder maestría. De las 23 que pasan a terminales, 21 mantienen sus reglas anteriores durante la forma en curso. WarGreymon y MetalGarurumon pasan a maestría si se llena la barra sin reservar la fusión. La importación admite recorridos interrumpidos que cambian de política a mitad de aventura. La versión 12 de IndexedDB evita escrituras de clientes antiguos. Las copias con rutas v3 o reserva de fusión usan formato 8. Desplegar el lector del backend antes de que la web emita esas copias.

Los seis saltos tienen objetivos. Los dos vínculos requieren ocho cuidados y dos finales. Keramon X → Diablomon X pide cuatro cuidados y dos finales. Dinobeemon o Paildramon → Fighter pide dos finales. Paildramon → Paladin exige ocho cuidados y tres finales. De las 23 formas que esperan si se llena la barra sin cumplir nada, 22 son de etapa 6 y la otra es Keramon X. La Dex permite seguir objetivos con la barra llena. Una prueba pendiente por XP multijugador mantiene prioridad.

### A04 y A05 · fusión manual

La [tabla de recetas](../../../packages/digital-pet-core/src/domain/fusion.ts) pasa de seis a diez parejas sin repetir ingredientes. La [comprobación de la Dex](../../../packages/web-digital-pet/src/domain/pet/fusion.ts) acepta el historial propio, la reserva y las generaciones retiradas. Exige el ID exacto y el 80 % de la barra actual, 384 de 480 o 576 de 720. La pareja no se consume. Ambos órdenes funcionan. La reserva de fusión es opcional, incompatible con otra ruta marcada y bloquea el intercambio del compañero hasta retirarla. Al 100 % espera la confirmación. Liberarla reanuda el progreso, que puede evolucionar inmediatamente. El excedente va a la forma obtenida sin saltarse su presentación.

| Ingredientes | Resultado | Obtención |
|---|---|---|
| XV-mon + Stingmon | Paildramon | Exclusiva |
| WarGreymon + MetalGarurumon | Omegamon (Omnimon) | Exclusiva |
| Angemon + Ankylomon | Shakkoumon | Exclusiva |
| Aquilamon + Tailmon | Silphymon | Exclusiva |
| Apollomon + Dianamon | GraceNovamon | Exclusiva |
| BlitzGreymon + CresGarurumon | Omegamon Alter-S | Exclusiva |
| Breakdramon + Slayerdramon | [Examon](https://wikimon.net/Examon) | Nueva exclusiva |
| BryweLudramon + Durandamon | [RagnaLordmon](https://digimon.net/reference_en/detail.php?directory_name=ragnaloardmon) | Nueva exclusiva |
| BanchoLeomon + Darkdramon | [Chaosmon](https://wikimon.net/Chaosmon) | Nueva exclusiva |
| Alphamon + Ouryumon | [Alphamon Ouryuken](https://digimon.net/reference_en/detail.php?directory_name=alphamon%3Aouryuken) | Nueva exclusiva |

Al migrar o importar, una ruta marcada desde un ingrediente válido pasa a reserva de fusión. También se conserva así una barra completa pendiente de Omegamon. Si falta la pareja en la Dex, se puede liberar la reserva. Ankylomon, Hudiemon y Submarimon pierden únicamente la selección obsoleta de Paildramon. La partida actual y la anterior conservan los compañeros, los registros, el excedente y las aventuras.

Se excluyen los diez resultados de los cofres nuevos y de las nuevas ofertas por victoria. Se respetan ofertas previas. La etiqueta Jogress por sí sola no acredita una pareja.

### A08 y A09 · Dex y alcance

La Dex oculta nombres y retratos sin descubrir, separa contadores de listas de regiones y enlaza el objetivo geográfico correcto. El mapa de desarrollo se abre con `npm run web:evolutions`. Calcula cada origen por separado antes de elegir el camino más corto. Su estimación optimista de finales ahora incluye el cofre. Con probabilidad de victoria condicional q usa 0,85 + 0,15 × q suponiendo que siempre se llega al último paso. No representa el tiempo real de una aventura.

| Huevo | Alcance anterior | XP y origen | Con cuidados | Todas las condiciones | Exclusivos de crianza |
|---|---:|---:|---:|---:|---:|
| Inicial | 218 | 38 | 115 | 188 | 41 |
| Sabana | 122 | 17 | 66 | 123 | 37 |
| Acuático | 99 | 28 | 56 | 79 | 22 |
| Bosque | 115 | 21 | 50 | 88 | 20 |
| Máquina | 100 | 20 | 37 | 69 | 17 |
| Dragón | 62 | 14 | 24 | 55 | 16 |
| Jungla | 104 | 13 | 67 | 127 | 16 |
| Pesadilla | 137 | 18 | 55 | 101 | 24 |
| Oscuridad | 65 | 21 | 32 | 72 | 24 |
| Misterio | 53 | 12 | 61 | 124 | 18 |
| **Unión sin duplicados** | **413** | **181** | **360** | **492** | **235** |

El cálculo parte de la eclosión real de cada familia y repite todas las opciones. No incluye el huevo en los totales. Al incluir fusiones se mantienen todos los ID antes alcanzables. Omegamon, Paildramon e Imperialdramon Paladin Mode dejan de ser alcanzables solo por crianza individual. Paladin Mode sigue estando disponible en cofres. Sí cambia qué huevo conduce a cada uno. Los 20 ingredientes tienen al menos un origen. Añadiendo las fusiones y su descendencia se llega a 504 de 649. Otras 138 formas están en algún conjunto posible de cofres. Las siete restantes son jefes. DarknessBagramon también tiene una ruta desde Bagramon reclutado. Las otras seis sin padre individual son Armagemon, Murmukusmon, Voltobautamon, Lucemon X, Ogudomon y Ogudomon X. Son candidatas a reclutamiento al vencerlas.

### Comprobaciones y límites

- Se recorrieron las 1.049 rutas con su objetivo marcado y cada intervalo de sorteo habilitado. Se probaron 458 bloqueos por condición incumplida y las nueve exclusiones por origen. Las 2.333 transiciones anteriores y nuevas se exportaron e importaron antes y después de evolucionar. Se comprobaron también 353 estados terminales entre ambas versiones.
- Pasaron `npm run validate`, la compilación estática, 180 pruebas unitarias web, 67 del backend y 52 escenarios de Chromium de las seis suites de evolución, fusión, migración, equipo y aventura seleccionadas. Ejecutar el navegador después de la compilación. Al solaparlos, dos solicitudes dieron 404 durante la sustitución de archivos.
- Queda medir el ritmo con jugadores. La cobertura del grafo no mide el tiempo hasta completar la Dex. Vigilar el esfuerzo de las 20 rutas mixtas de etapa 6, la menor variedad con el huevo Máquina y la rareza de los seis jefes sin padre. Con una tasa de reclutamiento del 15 % tras victoria, incluso derrotando siempre a un jefe concreto hacen falta en promedio 6,67 victorias contra él. No se han cambiado esas probabilidades ni se ha desplegado.
