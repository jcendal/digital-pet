# Web adventure implementation brief

**Resume here after compaction.** Read this brief, the available original conversation about web adventures and XP, [the current state and review log](review.md), [the plan](../../web-adventure-experience-plan.md), then the linked specifications and evidence before continuing. Compare the latest user decisions with each section. If a conversation segment is unavailable, use the quoted excerpts and decision register below, and record any remaining gap. Check the actual working tree and the last verified revision. Update the review log after each pass with findings, changes, evidence, remaining risks and the next step. This file records a project request. It does not install a hook.

## Original request, verbatim

> Ahora debes ir bajando en la spec el plan a bajo nivel ver que afecta cada decision, arquitectonicamente y en el codigo donde debe ir, mantener el estilo de programacion, Analizar si tendra aefectos colaterales en otras partes, etc.
>
> Esto sera un trabajo de especificacion tecnica y funcional muy grande y tendras que crear muchos prototipos visuales para que puedas implementar bien la solucion.
>
> Realiza miniom 3 veces estas pasadass para garantizar que todo lo hablado se ha tenido en cuenta y que cumple con los requisitos aqui descritos. Guarda este prompt como el implementacion-brief o algo asi para que si compactas contexxto se leea esto y te obligue a leer todo lo que hablamos y ver en la espec el estaod de desarrollo

## Relevant user decisions, in order

> Realmente me gusta mas el sisteam actual de combate, Creo que debes estudiar como montar el modo aventura con el sistema actual de combate, sería interesante que la aventura sea un poco mas larga no? tendra que tener scroll el mapa de aventura pero eso esta bien porque va avanzando segun se avanza. Debes estudiar y pensar las decisiones del sistema de aventura para que sea atractivo.
>
> Creo que debes estudiar el sistema de experiencia (ignora el de la AI esto es para web) ya que no está bien definido actualmente y tiene bugs. Debes crear un sistema de experiencia sensato en el que importe realmente la experiencia. Que en la aventura valga la pena elegir monstruos mas dificiles que otros para ganar mas experiencia, que perdiendo peleas se pierda experiencia etc.

> Para la aventura se me ocurre que los datos dean experiencia directa, que cres otra cosa que dea multiplicador de exp en al aventura, que el refugio dea un escudo en caso de perder que te permita seguir en la aventura sin perder exp, como lo ves eso? Que en la aventura en funcion de la dificultad de la zona pase la aventura de tener 5 elecciones, a tener 7 elecciones, etc

> 4. Evolución, es cierto lo que dices, el combate de evolucion actualmente sería frustrante y no necesario puesto que el juego pasa a depender de las aventuras. Simplemente dejaría el combate de evolucion en los casos en los que se evoluciona apartir de la epxeriendcia ganada por combates multijugador. Que sucede si se supera la experiencia de evolucion en la mitad de una aventura? entiendo que se evoluciona simplemente no? y que despues se sigue con la aventura

> Lo del paso del tiempo creo que debemos ponerle un tope, que como mucho se aporte un 20% de la experiencia del nivel con tiempo y que nunca permita evolucion, que deje en el 99% como maximo
>
> Y si conserva la experiencia sobrante como dices que eso esta bien para evolucionar y no eprderla
>
> 3. Si conserva la aventura, simplemente cambiará la experiencia ganada imagino no? habria que calcular los valroes nada mas.
> 4. M,e parece bien lo que comentas si faltan requisitos
> 5. Yo no lo consideraria tampoco un problema, que disfrute la gente!
> 6. Si es posible si, aunque creo que no lo sera

## Scope and precedence

- Web only. Retain the three-hit duel. Preserve the existing UI frame, colorful zone palettes, a legible LCD equivalent, small screens and consistent buttons. Remember the reported foreground restart, impact layering and flipped attacks. These require explicit regression cases.
- Later decisions supersede automatic same-stage trials for all sources, freezing the bar until return, discarding excess, two-turn shelter and passive completion. The last credited action determines a Social trial. If care finishes a mostly Social bar, allow that. Missing conditions wait. Multiple changes during a journey are allowed.
- Keep local play, manual file and S3 backup, Google identification, and existing online boundaries. No new polling, authoritative remote progression, new database, editor progress changes or browser tests in GitHub Actions. Never inspect credentials.
- Prototype values are tunable. The proposed tables, timers, penalty floor, Social limits, mastery, shield/booster counts, five/seven/nine lengths, sparse routes and exceptional states require validation. User preference for the underlying mechanics does not approve every number.
- This task delivers documentation, models and design prototypes. Production implementation, release, branch changes and deployment are separate. Preserve unrelated work. Follow AGENTS.md and CONTRIBUTING.md. Keep repository documentation in English and the user-facing review in Spanish.

## Read next

1. [Functional rules and state transitions](rules.md).
2. [Code ownership and side effects](architecture.md).
3. [Storage, compatibility and release](compatibility.md).
4. [Screen flows and visual evidence](screens.md).
5. [Acceptance and verification](acceptance.md) and [review log](review.md).

## Later user direction · 2026-12-22

> Debes crear un migrador, para que se ajusten los datos guardados automaticamente entre versiones sabes?
>
> Creo que no debes mostrar la caratura de un digimon que no teine el usuasario, eso quita emocion a la digievolucion la verdad

Read [the implemented migration and reveal notes](migration-and-reveal.md) before resuming. This work was authorized after the original design-only request. Preserve ordered automatic upgrades, the ten visual comparisons and the hidden destination until the reveal. Reconcile further changes with the current working tree.

## Implementation authorization · 2026-12-22

> Vale comienza con la implementacion en orden de tood lo que nos falta, recuerda los pasos del implementation brief

Proceed in [acceptance order](acceptance.md). The design-only restriction above is historical. Check [implementation progress](review.md#implementation-progress) for the actual activation boundary. No release or production data change was requested.

## Region difficulty and travel · 2026-12-22

> Realmente si no existen "suficientes rivales válidos" sera porque el usuario intenta ir a una zona demasiado dificil no? en ese caso  pues le pones los rivales que puedas, no tiene mucho mas.
>
> Debes revisar que la dificultad de cada zona se estea mostrando de forma visualmente correcta y suficiente a los usuarios. Estaría bien que en funcion del digimon primario si es demasiado dificil se avise al elegir una zona demasiado dificil de que su digimon aun es demasiado debil, que posiblemente vaya a ser derrotado y si esta seguro

This supersedes the regional redirect from the original study. Keep the chosen destination, use available local opponents and let the player confirm or cancel high-risk travel. Consult R1 and F02 before changing this behavior.

## Region icons

> La dificultad en vez de con esos indicadores hazlo con calaveras de icono, primero una cara normal, despues otra de calavera  y la ultima calavera roja con cuernos sabes?? busca en itnernet ese tipo de de ejemplo e itera tu 3 vecces a ver que sacas.
>
> las calaveras me gustan pero algo mas curradas que se ven pochas
>
> la cara verde mas humana y no verde

Replace bars with a human face, a bone skull and a red horned skull. Keep the separate primary-partner warning.

## Atlas revision · supersedes the first icon placement

> Recuerad que visualmente debe tener el estilo del tema y que debe ser estilo digimon!. me gustaba cuando en el mapa marcabas los destinos con el punto azul aquel
>
> No no me gusta ya lo entiendo, en doned ganaste cambias el icono por la estrella eso esta bien si!!!
>
> Me gusta como lo dejaste todo, implementa!

Use the approved blue pin design with a progress toggle. A cleared destination shows a star in place of its pin in progress mode. Keep the difficulty faces in the selection, destination dialog and regional guide. Previewing a zone must leave the saved visit untouched.

## Post-release adventure feedback

> primero arregla la dvoluciln en el mapa de aventura y el pamel que muestra la experiencia ganada y perdida y la psoibilidad de victoria

Play through a real browser route. Fix movement and decision readability before
researching optional attack and defense decisions. Preserve three hits, saved
plans and existing odds until a new combat design has been evaluated.

## Three-command combat · user decision after balance review

> me gudta si, el nuevo sistema es mejor, simplemente incorpora tu recomendacion de los 2 bloqueos por combqte msximo.
>
> Ahora mueve a spec y ponte a creat los diseños de alta fidelidad

Read [the three-command contract](combat-commands.md) before changing adventure combat. The approved direction retains three impacts and adds normal, guard (+8 points per use until the next attack, twice per fighter per duel) and a piercing heavy at 80% accuracy. This supersedes the earlier one-command study. The user subsequently requested implementation. New web journeys now opt into command combat. Preserve the shared planner for other hosts and existing saved plans.

The user wants the outcome to remain a surprise. Keep the duel commands to an icon and a name, with accuracy values and bonuses internal. The shield icons beside the fighters show remaining uses. This applies only to web adventures. Leave Cursor, OpenCode and their shared combat defaults unchanged.

## Adventure lives · design and diagnosis after web 0.20.0

> Cuando empiezas la aventura tienes que tener una vida, una posibilidad de que si pierdes puedes continuar. Y tiene que indicarse en algún sitio. Como máximo puedes tener dos. Y cuando vas a un refugio consigues otro de esos corazones de aventura.

See [adventure lives](adventure-lives.md) before changing defeat, shelter, journey history or end conditions. The user subsequently requested implementation. New web trips start with one life, cap at two and end on an unprotected loss. Preserve legacy trips, the IndexedDB v6 writer boundary and the portable v5 reader.

## Latest web direction · committed routes and remaining lives

> En la aventura exista un 15% de probabilidades de que en esa aventura vaya a estar el boss final. Y si no, simplemente se termina la aventura con una recompensa.
>
> Si tienes dos, puedes perder una y te queda una vida, y entonces si pierdes otra vez perdiste la aventura.

The user also wants the chosen road to determine the next supply. [R1 and R2](rules.md) supersede manual boss choices, unrestricted crossings and the extra-retry interpretation of hearts. Use one draw at departure and a chest in the other 85% of runs. IndexedDB 8 fences older writers. Preserve the recorded plans and receipts of existing trips.

## Departure map and hidden destination

> La primera, la pantalla inicial de la aventura debe de ser ya el mapa de la aventura. Pero en la última casilla [...] debe aparecer un interrogante.

Reuse the playable map for the preview. Hide the destination until the final choice. Preserve the existing Back and Start controls, rewards and lives. Start commits the preview and starts the cooldown.

## Web adventure opponents · combat 3

> La normal que mantenga el perfil de combate conociendo los escudos que me quedan a mi y tambien cuando existen bonos de precision por defensa. La tonta que juegue random siguiendo solo su modo (agresivo, normal o defensivo).
>
> Rompe siempre el escudo y suma un impacto

For new web adventures apply [three levels and three styles](combat-commands.md). Smart opponents may evaluate the matchup. Keep the player's command hidden. Preserve combat 2 and existing peer rules. IndexedDB 9 fences older writers.

## Web chest and team selection

> En el chest puede haber dos recompensas: el 80% de las veces que la recompensa sea experiencia [...] Después el chest tiene que tener un 20% de que te toque un Digimon para sustituir por el tuyo.
>
> Tiene que permitir sustituir, cuando clicas en sustituir, que te deje elegir si es el primario o el secundario, o puedes cancelar si no quieres.

[R2](rules.md) supersedes the flat 20% of stage XP. Use a regional base and cap the stage bonus in easier zones. Use the slot picker for battle and chest offers.
