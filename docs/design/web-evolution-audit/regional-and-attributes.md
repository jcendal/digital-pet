# Crianza regional y atributos de la Dex web

[Especificación vigente](spec.md) · [Reglas aplicadas](implementation.md) · [Catálogo de atributos y tipos](web-attributes.csv) · [Rutas individuales](web-v3.csv)

## Implementación web

El álbum de Perfil reúne nueve insignias. Las siluetas no revelan la especie de destino. La Dex marca la ruta inmediata con su medalla y el aviso de logro aparece al revelar la forma. Cuando hay que crear un alias para aceptar una invitación, el formulario conserva prioridad sobre el álbum.

La Dex muestra el atributo y el tipo de cada forma descubierta. Equipo muestra solo el atributo. Si falta espacio se conserva el icono con su nombre accesible. Los siete diseños miden 12 × 12 en color y LCD. Los 68 bebés sin atributo conservan el tipo en la Dex. Los datos se leen en local y no alteran las batallas.

## Al cambiar de versión

El [service worker](../../web-caching.md) espera al cierre de las pestañas controladas. La [migración local](../web-adventure/save-migrations.md) conserva la partida activa, la reserva y la copia para deshacer. Abrir la nueva versión y migrar un combate son decisiones distintas. Cancelar cada vez que se publique una corrección penalizaría al jugador incluso al cambiar una traducción. Tampoco evitaría migrar copias importadas.

- Con reglas compatibles, mantener la aventura y el combate en el punto confirmado. Una recompensa ya aplicada conserva su recibo. No volver a sortear el mapa ni el premio.
- Si se retira una versión, intentar una migración determinista antes de cancelar. Propuesta de último recurso para aventuras locales irrecuperables tras una incompatibilidad conocida y comprobada: crear copia de seguridad, conservar XP, formas y premios ya liquidados, liberar la espera de esa expedición y explicar el cierre una sola vez. No crear un cofre, victoria o derrota. Un archivo corrupto o de versión futura debe seguir protegido y sin sobrescribir.
- En duelos online, distinguir la negociación del resultado confirmado. Recuperar la decisión registrada antes de tocar efectos locales. Una versión incompatible debe impedir un reto nuevo entre clientes incompatibles. Evitar cierres unilaterales y marcadores divergentes. Ver [recuperación online](../../web-backend-service-design.md#live-battles-and-device-transfer).

## Decisiones de evolución ya resueltas

Las diez fusiones son explícitas. Ninguna de sus formas se sortea como evolución individual ni aparece en ofertas nuevas de reclutamiento por victoria o cofre. El resto de rutas individuales habilitadas mantiene el contrato vigente. Marcar una ruta elegible la asegura. Una marcada sin cumplir espera. Sin marcar, solo participan las opciones desbloqueadas. No se han creado excepciones nuevas basadas en un mensaje anterior.

Hay seis saltos de más de una etapa entre las 1.049 rutas individuales. Se comparó la etapa real del catálogo, nunca el prefijo del ID. Todos tienen objetivos adicionales a la XP.

| Origen | Destino | Cuidados | Regiones completadas |
|---|---|---:|---:|
| Agumon | Vínculo de valor | 8 | 2 |
| Gabumon | Vínculo de amistad | 8 | 2 |
| Keramon X | Diablomon X | 4 | 2 |
| Dinobeemon | Imperialdramon Fighter | 0 | 2 |
| Paildramon | Imperialdramon Fighter | 0 | 2 |
| Paildramon | Imperialdramon Paladin | 8 | 3 |

En el grafo individual desde los diez huevos, 7 de 73 combinaciones alcanzables de huevo y forma de etapa 7 admiten un recorrido abreviado. Se cuentan pares distintos, sin fusiones, reclutamientos ni probabilidades de victoria. Las tres rutas directas desde etapa 3 son accesibles desde Inicial, Sabana y Misterio, respectivamente. Las otras cuatro combinaciones pasan por Dinobeemon. Paildramon requiere una fusión previa. Keramon X tiene una sola salida, retirarla del sorteo sin alternativa lo bloquearía. Mantener los seis requisitos mientras se mide el tiempo real de crianza. Por separado, las cinco formas finales de esta tabla pueden salir en algún cofre de su etapa. Recibir una forma tampoco demuestra haber completado una ruta.

## Insignias de crianza

Una por cada ruta regional existente. Se obtiene la primera vez que se registra la transición exacta con el huevo correcto, tanto si salió por sorteo como si se marcó. Es una colección visual sin bonificación. El huevo inicial conserva sus opciones generales. Revelar el huevo y el requisito, manteniendo ocultos nombre, atributo, tipo y sprite del destino sin descubrir. Los siguientes datos son para mantenimiento, no una pantalla de guía para el jugador.

| Huevo | Forma previa | Resultado | Regiones con el resultado en algún conjunto posible de cofres |
|---|---|---|---:|
| Sabana | Tunomon | Lopmon | 1 |
| Acuático | Pukamon | Swimmon | 1 |
| Bosque | Tanemon | Hawkmon | 1 |
| Máquina | Capromon | Junkmon | 1 |
| Dragón | Babydmon | Monodramon | 3 |
| Jungla | Mochimon | Wormmon | 4 |
| Pesadilla | PetiMeramon | Ghostmon | 1 |
| Oscuridad | Yarmon | Dracumon | 2 |
| Misterio | Tsumemon | Gazimon | 4 |

Los nueve destinos son exclusivos de una familia al recorrer las rutas individuales desde los huevos actuales. Los nueve pueden reclutarse de otras maneras. No adjudicar una insignia solo por el ID en la Dex, una oferta, un intercambio, una captura o una fusión. La cantidad de regiones es cobertura potencial, no una tasa de aparición.

La colección pertenece a la partida. Se reconstruye a partir del origen y dos eventos consecutivos de un mismo historial, sin duplicados. Se usa el historial visible del principal, la reserva y el archivo de retirados. La evolución puede estar ya guardada mientras se reproduce su animación. En ese caso se espera a la revelación. Al cambiar, retirar, intercambiar o sustituir un compañero, se conserva su historial local. El receptor de un intercambio comienza otro historial. La copia portátil v8 conserva el origen opcional de los retirados y deshacer recupera la colección de la partida anterior. No se asigna una familia por conjetura cuando falta en un archivo antiguo.

## Atributos y tipos

Cruce de 649 IDs sin el huevo con 638 claves distintas de la [enciclopedia de la Dex](https://digimon.net/reference_en/). El [catálogo web](web-attributes.csv) conserva la clave y la ficha de cada ID, el valor original y una propuesta de traducción. Los textos españoles son editoriales. Hay 115 tipos con nombre y una categoría sin datos, no 116 iconos necesarios.

1. Unir cada clave exacta de la URL oficial del catálogo con la instantánea de 1.541 registros de [OmniPet](https://digimon-db.omnipet.app.br/docs) usada en la [auditoría de fuentes](source-review.md). La nueva petición a OmniPet devolvió HTTP 530. La instantánea contenía una coincidencia exacta por ID. Conservar formas que comparten enlace y no deduplicar por nombre.
2. Comparar con los siete filtros de atributo del buscador inglés de Bandai, recorriendo cada página del índice hasta el último resultado. Los 581 registros con etiqueta coinciden. Los otros 68 son bebés I o II sin atributo listado. El tipo se tomó de OmniPet y se cotejaron fichas individuales representativas en Bandai, sin una segunda verificación exhaustiva de los 649 tipos.
3. Revalidar IDs, etapas y enlaces contra el catálogo del árbol de trabajo. Evitar peticiones a servicios externos en el juego. Una futura integración usaría una tabla local por ID y textos traducibles.

| Atributo | IDs | Ejemplo | Tipo propuesto |
|---|---:|---|---|
| Virus | 184 | [Gazimon](https://digimon.net/reference_en/detail.php?directory_name=gazimon) | Mamífero |
| Vacuna | 172 | [Agumon](https://digimon.net/reference_en/detail.php?directory_name=agumon) | Reptil |
| Dato | 172 | [Lopmon](https://digimon.net/reference_en/detail.php?directory_name=lopmon) | Bestia |
| Sin atributo listado | 68 | [Tunomon](https://digimon.net/reference_en/detail.php?directory_name=tunomon) | Menor |
| Libre | 24 | [Wormmon](https://digimon.net/reference_en/detail.php?directory_name=wormmon) | Larva |
| Variable | 15 | [Agnimon](https://digimon.net/reference_en/detail.php?directory_name=agnimon) | Mago |
| Desconocido | 13 | [Keramon X](https://digimon.net/reference_en/detail.php?directory_name=keramon_x) | Sin identificar |
| Sin datos | 1 | [Huanglongmon](https://digimon.net/reference_en/detail.php?directory_name=huanglongmon) | Bestia divina |

El tipo sin datos corresponde a [Alphamon Ouryuken](https://digimon.net/reference_en/detail.php?directory_name=alphamon%3Aouryuken), que sí tiene atributo Vacuna. Mostrar atributo con icono y texto en la Dex, tipo como texto secundario. En Equipo solo atributo, sin modificar los indicadores de combate. Priorizar fusión si falta espacio y evitar truncar nombres largos. No mostrar un interrogante para bebés sin atributo. Los ejemplos de la leyenda son ilustrativos, en la aplicación solo se deberían usar nombres ya descubiertos. No se proponen ventajas elementales.

## Comprobaciones de diseño

Tras los prototipos se revisó la web compilada en Chromium con partidas temporales. Se comprobaron fichas y Equipo a 320, 390 y 487 px en color y LCD, incluidos tipos largos. El primer aviso de logro heredaba el ancho del escenario y tapaba al compañero. Se limitó la medalla a 16 × 18 y se comprobó la evolución por alimentación hasta el contador de Perfil. La segunda revisión con fusión y reserva detectó texto recortado a 320 px. Se volvió a comprobar el espacio de Equipo en español, gallego, inglés y coreano a 320, 375 y 390 px. No se han revisado una a una las 649 fichas en todos los navegadores.
