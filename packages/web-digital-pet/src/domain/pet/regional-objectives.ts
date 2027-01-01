import type { WEB_BOSS_SLOTS } from "@jcendal/digital-pet-fields/data/bosses.ts"
import type { RouteProgress } from "./evolution-routes.ts"
import type { RegionOrigin } from "./regional-badges.ts"

type RegionalObjective = { region: keyof typeof WEB_BOSS_SLOTS; slot?: 0 | 1 } | { badge: RegionOrigin }

// Only replace requirements. Identity, ordering and alternatives come from the breeding policy.
const regionalObjectives: Readonly<Record<string, RegionalObjective>> = {
  "4-014/5-044": { region: "tropical-jungle" }, // Birdramon → Garudamon X
  "4-023/5-126": { region: "ancient-dino-region" }, // DarkTyranomon → SkullGreymon
  "4-043/5-091": { region: "digital-city" }, // Yukidarumon → MetalMamemon
  "4-046/5-068": { region: "gear-savannah" }, // Garurumon → MachGaogamon
  "4-054/5-088": { region: "digital-city" }, // Greymon → MetalGreymon (Virus)
  "4-066/5-017": { region: "digital-forest" }, // Kuwagamon → CannonBeemon
  "4-073/5-091": { region: "digital-city" }, // Machmon → MetalMamemon
  "4-089/5-102": { region: "digital-forest" }, // Numemon X → Okuwamon X
  "4-111/5-138": { region: "digital-ocean" }, // Shellmon → WaruSeadramon
  "4-112/5-129": { region: "digital-city" }, // KaratukiNumemon → Tekkamon
  "4-125/5-119": { region: "digital-ocean" }, // Tobiumon → Anomalocarimon X
  "4-136/5-090": { region: "ancient-dino-region" }, // Tyranomon X → MetalGreymon X
  "5-025/6-088": { region: "ancient-dino-region" }, // Cyberdramon → Megidramon
  "5-030/6-136": { region: "gear-savannah" }, // Digitamamon → Titamon
  "5-040/6-051": { region: "ancient-dino-region" }, // Ex-Tyranomon → Gaioumon
  "5-046/6-042": { region: "ancient-dino-region" }, // Gogmamon → Dinorexmon
  "5-047/6-051": { region: "ancient-dino-region" }, // Grademon → Gaioumon
  "5-053/6-019": { region: "wasteland" }, // KaiserLeomon → Bagramon
  "5-055/6-061": { region: "digital-forest" }, // Jewelbeemon → GranKuwagamon
  "5-057/6-139": { region: "tropical-jungle" }, // Chimairamon → Valkyrimon
  "5-091/6-065": { region: "gear-savannah" }, // MetalMamemon → HeavyLeomon
  "5-113/6-065": { region: "digital-city" }, // Rebellimon → HeavyLeomon
  "5-131/6-126": { region: "gear-savannah" }, // Triceramon → SaberLeomon
  "5-134/6-055": { region: "vamdemon-castle" }, // Velgrmon → Deathmon
  "5-039/6-090": { region: "gear-savannah", slot: 0 }, // Etemon → MetalEtemon
  "5-085/6-095": { region: "digital-ocean", slot: 0 }, // Mermaimon → MetalSeadramon
  "5-086/6-028": { region: "digital-city", slot: 0 }, // MetalGreymon → BlitzGreymon
  "5-089/6-138": { region: "ancient-dino-region", slot: 1 }, // MetalGreymon (Virus) X → UltimateBrachiomon
  "5-044/6-145": { region: "tropical-jungle", slot: 0 }, // Garudamon X → Zhuqiaomon
  "5-063/6-149": { region: "digital-forest", slot: 0 }, // Lilimon → BanchoLilimon
  "6-024/7-012": { region: "upside-down-pyramid", slot: 1 }, // BeelStarmon X → Diablomon X
  "6-025/7-004": { region: "wasteland", slot: 1 }, // Beelzebumon → Beelzebumon X
  "3-026/4-035": { badge: "dark" }, // Gazimon → Duskmon
  "3-037/4-130": { badge: "nightmare" }, // Impmon → Troopmon
}

const additionalObjectives: Readonly<Record<string, RegionalObjective>> = {
  "3-033/4-121": { badge: "machine" }, // Hagurumon → Tankmon
  "3-034/4-096": { badge: "forest" }, // Hawkmon → Peckmon
  "3-058/4-150": { badge: "mystery" }, // Patamon → Pidmon
  "3-068/4-010": { badge: "savannah" }, // Sunarizamon → Baboongamon
  "3-069/4-112": { badge: "aquatic" }, // Swimmon → KaratukiNumemon
  "3-080/4-059": { badge: "jungle" }, // Wormmon → Hudiemon
  "3-082/4-084": { badge: "dragon" }, // Agumon (Black) → Monochromon
  "4-023/5-080": { badge: "machine" }, // DarkTyranomon → Megadramon
  "4-028/5-059": { badge: "dark" }, // Devimon → LadyDevimon
  "4-034/5-147": { badge: "savannah" }, // Drimogemon → Pandamon
  "4-036/5-124": { badge: "mystery" }, // Ebidramon → Sirenmon
  "4-041/5-131": { badge: "dragon" }, // FlareLizamon → Triceramon
  "4-042/5-017": { badge: "jungle" }, // Flymon → CannonBeemon
  "4-047/5-097": { region: "upside-down-pyramid" }, // Tailmon → Mummymon
  "4-057/5-080": { region: "digital-city" }, // Guardromon → Megadramon
  "4-059/5-017": { region: "digital-city" }, // Hudiemon → CannonBeemon
  "4-060/5-082": { region: "digital-ocean" }, // Ikkakumon → MegaSeadramon
  "4-062/5-101": { region: "digital-forest" }, // Kabuterimon → Okuwamon
  "4-079/5-041": { badge: "nightmare" }, // Meramon → Flaremon
  "4-090/5-082": { badge: "aquatic" }, // Octmon → MegaSeadramon
  "4-091/5-010": { region: "tropical-jungle" }, // Orgemon → Asuramon
  "4-101/5-065": { region: "digital-city" }, // Raremon → LoaderLeomon
  "4-120/5-130": { badge: "forest" }, // Sunflowmon → Toropiamon
  "4-135/5-131": { region: "ancient-dino-region" }, // Tyranomon → Triceramon
  "5-017/6-061": { region: "digital-forest" }, // CannonBeemon → GranKuwagamon
  "5-019/6-020": { region: "gear-savannah" }, // Cerberumon X → Baihumon
  "5-032/6-109": { badge: "aquatic" }, // Hangyomon → Plesiomon
  "5-047/6-150": { badge: "dragon" }, // Grademon → DORUgoramon
  "5-051/6-098": { region: "ancient-dino-region" }, // Hisyaryumon → Nidhoggmon
  "5-054/6-105": { region: "gear-savannah" }, // Jazarichmon → Hououmon
  "5-062/6-123": { badge: "forest" }, // Lilamon → Rosemon
  "5-063/6-114": { region: "digital-forest" }, // Lilimon → Rafflesimon
  "5-065/6-062": { badge: "machine" }, // LoaderLeomon → GrandLocomon
  "5-093/6-080": { region: "digital-city" }, // MetalTyranomon → Mugendramon
  "5-101/6-135": { badge: "jungle" }, // Okuwamon → TigerVespamon
  "5-103/6-002": { region: "digital-city" }, // OmegaShoutmon X → Alphamon
  "5-107/6-099": { badge: "nightmare" }, // Fantomon → NoblePumpmon
  "5-110/6-107": { badge: "dark" }, // Pumpmon → Piemon
  "5-120/6-146": { region: "digital-ocean" }, // Shakkoumon → Vikemon
  "5-125/6-063": { badge: "mystery" }, // SkullBaluchimon → Griffomon
  "5-126/6-051": { region: "ancient-dino-region" }, // SkullGreymon → Gaioumon
  "5-128/6-118": { region: "ancient-dino-region" }, // Stiffilmon → Rasenmon: Fury Mode
  "5-137/6-126": { badge: "savannah" }, // WaruMonzaemon → SaberLeomon
  "6-079/7-027": { badge: "mystery" }, // Lucemon: Satan Mode → Lucemon X (v6)
}

export const regionalObjective = (version: RouteProgress["version"], pair: string): RegionalObjective | undefined =>
  version < 4 ? undefined : ((version >= 5 ? additionalObjectives[pair] : undefined) ?? regionalObjectives[pair])
