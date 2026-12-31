import type { REGION_BOSS_SLOTS } from "@jcendal/digital-pet-fields/data/bosses.ts"
import type { RegionOrigin } from "./regional-badges.ts"

type RegionalObjective = { region: keyof typeof REGION_BOSS_SLOTS; slot?: 0 | 1 } | { badge: RegionOrigin }

// Only replace requirements. Identity, ordering and alternatives come from the breeding policy.
export const regionalObjectives: Readonly<Record<string, RegionalObjective>> = {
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
