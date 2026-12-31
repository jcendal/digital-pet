# Web evolution audit · implementation brief

Resume here after every context compaction that affects this work. Read [the live specification and progress](spec.md), then the available user conversation, [the adventure brief](../web-adventure/implementation-brief.md), [the review log](../web-adventure/review.md), [evolution policy history](../web-adventure/evolution-guide.md) and the current repository guidance. Check git status, HEAD and the actual rules before continuing. Recompute the evidence when inputs change. Record unresolved questions and completed checks in the spec. This is a project convention for agents that read the repository guidance.

## Current decision · web only

Omnimon (Omegamon) and Paildramon now require manual fusion, as do the other eight reviewed results. Keep the 80% gauge requirement, the other parent’s Dex record and explicit confirmation. Preserve old acquisitions and history. Read the database 12 migration contract before changing compatibility.

The later request to implement the outstanding items covers the local Profile album and regional badges, plus proportional 12 × 12 attribute icons in Dex and Team. Review the current spec for their scope and tests.

The later C–E follow-up asks for review of an earlier proposal. Read [the regional and attribute study](regional-and-attributes.md) before resuming. Do not treat the earlier wording as an instruction to cancel live trips or change the selection contract.

## Original request, verbatim

> Ahora debes analizar todo el arbol y encontrar digievoluciones que no tiene sentido, si existen nodos que tiene demasiadas, si los huevos de cada region aportan realmente alguna ventaja al obtener digimones especiales, etc.
>
> Haz un estuidio y una auditoria en detalle y una vez estea realizada debes proponer una solucion.
>
> Debes ir almacenando en una spec todo lo que descubras y leerla siempre cuando termines de compactar el context, create un implementation brief con el prompt original para que asi se realicen siempre bien los pasos.
>
> Tambien debes observar las evoluciones que necesitan tener cacas sin limpiar y las que necesitan una cantidad de batallas minimas ganadas, con esto me gustaría que estadisticamente y con los numeros ofrecieses una opcion de mejora.
>
> Quiero tambien que revises finalmente como está lo de las fusiones

## Scope and procedure

1. Inspect the complete runtime catalog and its inputs. Separate current web rules, old web saves, device rules, inactive references and alternative ways to acquire forms. Use actual stages and canonical identifiers.
2. Quantify branching, dead ends, skipped stages, reachability, regional egg advantages, special targets, care masks, win thresholds and overlaps. Distinguish possibility, random progression and intentional targeting. Keep source provenance for questionable routes.
3. Check fusion inputs, pairs, conflicts, UI and actual execution. Verify representative cases with primary sources where available. Label editorial judgments and uncertainty.
4. Propose a web-only design after the audit. Compare before and after on the same population, including regressions, saves, Dex, tests and rollout. Preserve the user's open work. This request authorizes research, evidence and a proposal. Gameplay changes await a subsequent decision.

## Follow-up decisions · supersede the audit-only scope

> Los de nivel Bajo puedes aplicarlos.
>
> 1. No quiero que exista ningun tipo de guia en el juego hasta la evolucion final,... eso lo dejamos ya claro ahora... simplemente puedes ver las suiguientes evoluciones sin saber ni el nombre ni tampoco la miniatura si no los has desbloqueado ya y puedes ver sus requisitos de evolucion y marcarlos para seguir sus requisitos de evolucion.
> 2. Si pienso lo mismo, creo que deberías implementar eso, tampoco que sean super fuertes los huevos regionales (al final el huevo inicial tiene que tener bastantes) pero que lo sea mas que ahora y mas exclusivo.
> 3. Excluye las fusiones de los cofres.
> 4. Esto es cierto, actualmente tenemos ya scripts de migracion no? Estos pueden arreglar estos problemas con la data.
>
> Objetivos exclusivos de crianza regional: Necesito mas inforamcion, Seguimiento automático de líneas evolutivas, Retirar determinadas evoluciones del sorteo aleatorio, Migrar requisitos antiguos y Fusiones que consumen al secundario necesitas mas informacion?
>
> He estado pensando que las fusiones es casi imposible que se cumplan teniendo a los 2 digimones en el equipo, creo que con tal de que estea desbloqueado en la DEX se debería permitir la fusion, tu que opinas?

Clarification on chest exclusions, verbatim:

> Solo fusiones con pareja identificada, como Omegamon, Alter-S, Paildramon y las demás parejas revisadas

> has compactado contexto, debes estudiar todo en detalle otra vez
>
> y antes una pregunta, Cuantas evoluciones son ezclusivas por fusion?

Read the implementation update at the top of the spec first. Do not treat proposals about Dex fusion, badges, automatic chains, consuming partners or removing old automatic exits as authorization. Check actual availability before publishing.

## Follow-up · manual fusion on web

> Pues debemos crear la mecanica de fusion en la web y tambien su animacion, actualemnte tenemos la animacion de evolucion pero no la de fusion. Por cierto, para la fusion se debe tener registrado en la dex y además un mínimo del 80% de experienciaa, asi evitamos evoluciones directas. Cuales recomendarias para que sean evoluciones exclusivas de fusion?
>
> Comienza a implementar eso

This supersedes the pending Dex decision above. The four exclusive results are an implementation recommendation. Re-evaluate the exact pairs and alternative acquisitions before adding any. Preserve the existing automatic exits and do not consume the reserve.

## Follow-up · compare the evolution map before changing code

> Quiero que estudies el arbol de evoluciones y las compruebes bien. Posiblemente muchas no tengan sentido y otras que deberían. existir no lo hacen. Crea una propuesta completa, te llevará mucho tiempo hacerlo y revisarlo. Busca fuentes fiables en internet que creo que son https://digimon-db.omnipet.app.br/ y la url de wiki que se abre desde la Dex. Antes de tocar codigo debes crear ese nuevo mapa en un documento, o mismamente en una pestaña del mapa interactivo de evolucionq ue tenemos

Read the [source review](source-review.md), [map](source-comparison.csv), [decisions](candidate-routes.csv) and current implementation in the spec. The alternative models are review documents. No scenario has been approved for implementation. Keep the existing web and other hosts unchanged during the review. The previous working tree contains separate local implementation work.

## Follow-up · hierarchical review before implementation

> hay evoluciones raras como agumon a angemon o a garurumon. Eso tipo de evoluciones raras son las que creo que debemos eliminar no? Si un digimon tiene 3 o 4 esta bien pero si tiene muchas posiblemente las raras las podamos eliminar. La idea es ir desde digimones con nivel mas bajo analizando para cada uno sus evoluciones y eliminar las actuales sin sentido y añadir alguna que tenga sentido.
>
> Una vez se termine de ir revisando jerarquicamente todos los digimones deberiamos revisar que digimones que han quedado tirados o sueltos y decidir a cual lo conectamos que tenga mas sentido. Como lo ves eso?
>
> Cada sabes cuales tiene  mas sentido y cuales menos ya dispones actualmente d emuchas fuentes de informacion asique les puedes dar pesos.
>
> esto es una lqbor larga y tediosa asique no te prepcupes en emplear muchos recursos, creo que no debes pasar muchos test mientras estar calibrando las evoluciones porque realmente no tiene sentiso hatsa que terminemos el balanceo no?

Resume at [branch balance](branch-balance.md) and its two complete ledgers. This is a new scenario for review. Keep the underlying catalog and live game intact until the design is approved.

## Follow-up · exceptions to the branch limit

> a lo mekor habia algun digimon que podia tener muchas evoluciónes y es nirmal, me refiero a un digimon que le pase como en pokemon a eevee sabes? ten vuidaod con eso que en ese caso estaría bien. Si existen digimones que realmente les pase eso y sea normal podemos ponerles condiciones de evolucion para que sea mas guay no?

Read [the exception scenario](branch-exceptions.md) with the repaired balance. The proposed six objectives, three removals and regional trade-offs are pending review. Keep the game unchanged during calibration.

## Follow-up · eligibility and tracking

> En el sorteo solamente entran si están desbloqueadas. Quiero decir, si cumple los requisitos entra en el sorteo. Si no los cumple, obviamente no. Pero si el usuario marca la ruta y cumple los requisitos, entonces en ese caso evoluciona a ese. Si no marca la ruta, aunque se cumplan los requisitos, entra en el sorteo

Apply the [selection contract](spec.md#individual-route-selection) before using any earlier scenario or export. Tracking guarantees a ready destination. It is never itself an unlock requirement.

## Follow-up · audit by acquisition method

> Vale, ahora quiero que analices todo lo que acabamos de hacer y que busques si existe algún problema. Haz una auditoría en las evoluciones y encuentra problemas. Me gustaría que en el resumen que me des al final de todo, indiques claramente cuántas evoluciones hay, cuántas evoluciones son de experiencia, cuántas evoluciones son por abrir cofres, cuántas evoluciones son por ganar batallas, etcétera, etcétera. Que me hagas un desglose de los tipos de evolución y también para las fusiones

Resume with [the reconciled counts and risks](route-audit.md). Resolve selection-only entries, mastery semantics and compatibility before treating the proposed graph as playable.

## Implementation request · resume after every compaction

> comienza a solucionar problemas uno a uno y estudiando bien como, creo que tenemos demasiadas evoluciones solo por exp y que no estamos fomentando nada evoluciones que hagan que el usuario le valga la oena las aventuras y el cuidsdo y asi sabes? lo mismo para la fusion, que es algo pequeño peor deberia tener mas funcion, estoy seguro que hay mas casos utiles pars fusion.
>
> Create un markdoen con esta auditoria y comienza a solución ar los puntos uno a uno revisando documrntos y soec csds vez que compactes contexto

This request authorizes implementation. Read [the current specification](spec.md), [baseline audit](route-audit.md), [A01–A09 implementation log](implementation.md) and actual working tree together on every resume. Preserve pre-existing work. Keep changes to gameplay scoped to web.

## Regional routes and repeated attempts · web v4

> a lo mekor tienes un digimon con requisitos de una evolucion de sigues sin cumplir y amtes de cumplirlos se llega al 100% para evolucionar 2 veces, porque quieres limitar el restado del 50% de exp solo una vez? A lo mejor no completa los requisitos hasta el tercer intento de exp llegando al 100%...
>
> me parecen bien las excepciones que comentas

Use [the updated regional rules](regional-design.md) after compaction. No per-stage limit. Never charge without confirmation. A ready tracked goal wins automatically. When nothing is eligible, wait for free. Preserve pre-v4 active forms.


## Web v5 · approved variety and badges

> Implementa y dime cuql es el siguiente paso al terminar

Read [the current state](spec.md), [H](variety.md) and [the approved badge ledger](badge-variety.md). Preserve earlier route versions on current forms. The two-hour pacing, 25% boss draw, repeated voluntary retry, tracked priority and fusion rules remain unchanged.
