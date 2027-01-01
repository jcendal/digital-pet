import type { Goal } from "./evolution-routes.ts"

// Web breeding policy v3. Each row orders the immediate choices, never their lottery weights.
// Regional paths are appended separately after checking the actual egg lineage.
const breedingRoutes: Readonly<Record<string, readonly (readonly [string, Goal])[]>> = {
  "1-001": [["2-001", "natural"]], // Algomon → Algomon
  "1-002": [
    ["2-013", "natural"],
    ["2-026", "care"],
    ["2-021", "natural"],
  ], // Botamon → Koromon, Wanyamon, Tokomon
  "1-003": [["2-006", "natural"]], // Chicomon → Chibimon
  "1-004": [["2-011", "natural"]], // Choromon → Capromon
  "1-005": [["2-012", "natural"]], // Cocomon → Chocomon
  "1-006": [["2-010", "natural"]], // Cotsucomon → Kakkinmon
  "1-007": [["2-007", "natural"]], // Dodomon → Dorimon
  "1-008": [["2-014", "natural"]], // Fufumon → Kyokyomon
  "1-009": [["2-027", "natural"]], // Kiimon → Yarmon
  "1-010": [["2-009", "natural"]], // Ketomon → Hopmon
  "1-011": [
    ["2-023", "natural"],
    ["2-017", "care"],
  ], // Kuramon → Tsumemon, Pagumon
  "1-012": [
    ["2-005", "natural"],
    ["2-037", "care"],
  ], // Mokumon → PetiMeramon, Sunmon
  "1-013": [
    ["2-003", "natural"],
    ["2-028", "care"],
  ], // Nyokimon → Budmon, Pyocomon
  "1-014": [
    ["2-015", "natural"],
    ["2-028", "care"],
  ], // Bubbmon → Mochimon, Pyocomon
  "1-015": [["2-002", "natural"]], // Petitmon → Babydmon
  "1-016": [
    ["2-004", "natural"],
    ["2-025", "care"],
  ], // Pitchmon → Pukamon, Upamon
  "1-017": [["2-021", "natural"]], // Poyomon → Tokomon
  "1-018": [
    ["2-024", "natural"],
    ["2-016", "care"],
  ], // Punimon → Tunomon, Nyaromon
  "1-019": [["2-018", "natural"]], // Pururumon → Poromon
  "1-020": [["2-022", "natural"]], // Puttimon → Tokomon X
  "1-021": [["2-019", "natural"]], // Sakumon → Sakuttomon
  "1-022": [["2-025", "natural"]], // Tsubumon → Upamon
  "1-023": [
    ["2-016", "natural"],
    ["2-032", "care"],
    ["2-034", "care"],
  ], // Yukimibotamon → Nyaromon, Hiyarimon, Moonmon
  "1-024": [
    ["2-020", "natural"],
    ["2-003", "care"],
  ], // Yuramon → Tanemon, Budmon
  "1-025": [["2-008", "natural"]], // Zerimon → Gummymon
  "1-026": [["2-017", "natural"]], // Zurumon → Pagumon
  "1-027": [["2-035", "natural"]], // Chibickmon → Pickmon
  "1-028": [["2-029", "natural"]], // Dokimon → Bibimon
  "1-029": [["2-030", "natural"]], // Jyarimon → Gigimon
  "1-030": [["2-036", "natural"]], // Relemon → Pokomon
  "1-031": [["2-031", "natural"]], // Sunamon → Goromon
  "2-001": [
    ["3-005", "natural"],
    ["3-027", "care"],
    ["3-045", "care"],
  ], // Algomon → Algomon, Ghostmon, Labramon
  "2-002": [
    ["3-016", "natural"],
    ["3-036", "care"],
    ["3-003", "natural"],
  ], // Babydmon → Dracomon, Hackmon, Agumon Hakase
  "2-003": [
    ["3-046", "natural"],
    ["3-053", "care"],
    ["3-077", "natural"],
  ], // Budmon → Lalamon, Mushmon, ToyAgumon
  "2-004": [
    ["3-029", "natural"],
    ["3-030", "care"],
    ["3-070", "natural"],
  ], // Pukamon → Gomamon, Gomamon X, Shakomon
  "2-005": [
    ["3-011", "natural"],
    ["3-079", "care"],
    ["3-014", "natural"],
  ], // PetiMeramon → Candmon, Vorvomon, PicoDevimon
  "2-006": [["3-078", "natural"]], // Chibimon → V-mon
  "2-007": [
    ["3-015", "natural"],
    ["3-082", "care"],
  ], // Dorimon → DORUmon, Agumon (Black)
  "2-008": [
    ["3-074", "natural"],
    ["3-075", "care"],
    ["3-057", "care"],
  ], // Gummymon → Terriermon, Terriermon X, Palmon X
  "2-009": [
    ["3-051", "natural"],
    ["3-039", "care"],
    ["3-040", "natural"],
  ], // Hopmon → Monodramon, Jazamon, Junkmon
  "2-010": [["3-049", "natural"]], // Kakkinmon → Ludomon
  "2-011": [
    ["3-033", "natural"],
    ["3-042", "care"],
    ["3-043", "care"],
  ], // Capromon → Hagurumon, Kokuwamon, Kokuwamon X
  "2-012": [
    ["3-047", "natural"],
    ["3-048", "care"],
    ["3-071", "care"],
  ], // Chocomon → Lopmon, Lopmon X, Shakomon X
  "2-013": [
    ["3-001", "natural"],
    ["3-032", "care"],
    ["3-007", "natural"],
    ["3-010", "care"],
  ], // Koromon → Agumon, Guilmon, Betamon, BushiAgumon
  "2-014": [["3-062", "natural"]], // Kyokyomon → Ryudamon
  "2-015": [
    ["3-073", "natural"],
    ["3-054", "care"],
    ["3-055", "care"],
  ], // Mochimon → Tentomon, Otamamon, Otamamon X
  "2-016": [
    ["3-063", "natural"],
    ["3-050", "care"],
    ["3-072", "natural"],
    ["3-064", "care"],
  ], // Nyaromon → Plotmon, Lunamon, Bakumon, Plotmon X
  "2-017": [
    ["3-028", "natural"],
    ["3-031", "care"],
    ["3-054", "natural"],
  ], // Pagumon → Gizamon, Gottsumon, Otamamon
  "2-018": [
    ["3-034", "natural"],
    ["3-020", "care"],
    ["3-025", "care"],
    ["3-060", "natural"],
  ], // Poromon → Hawkmon, Falcomon, Tailmon, Pomumon
  "2-019": [
    ["3-081", "natural"],
    ["3-036", "care"],
    ["3-062", "natural"],
  ], // Sakuttomon → Zubamon, Hackmon, Ryudamon
  "2-020": [
    ["3-056", "natural"],
    ["3-060", "care"],
    ["3-076", "natural"],
  ], // Tanemon → Palmon, Pomumon, Tinkermon
  "2-021": [
    ["3-058", "natural"],
    ["3-044", "care"],
    ["3-066", "natural"],
    ["3-013", "natural"],
  ], // Tokomon → Patamon, Kunemon, Shoutmon, Ganimon
  "2-022": [
    ["3-004", "natural"],
    ["3-023", "care"],
    ["3-035", "natural"],
    ["3-067", "natural"],
    ["3-061", "care"],
    ["3-017", "win"],
  ], // Tokomon X → Agumon X, Gabumon X, Herissmon, Sistermon Blanc, Renamon X, Dracomon X
  "2-023": [
    ["3-041", "natural"],
    ["3-082", "care"],
    ["3-002", "care"],
  ], // Tsumemon → Keramon X, Agumon (Black), Agumon (Black) X
  "2-024": [
    ["3-022", "natural"],
    ["3-019", "care"],
    ["3-078", "natural"],
  ], // Tunomon → Gabumon, Elecmon, V-mon
  "2-025": [
    ["3-006", "natural"],
    ["3-065", "care"],
    ["3-028", "natural"],
  ], // Upamon → Armadimon, Sangomon, Gizamon
  "2-026": [
    ["3-024", "natural"],
    ["3-068", "care"],
    ["3-052", "natural"],
    ["3-059", "natural"],
  ], // Wanyamon → Gaomon, Sunarizamon, Morphomon, Phascomon
  "2-027": [
    ["3-037", "natural"],
    ["3-038", "care"],
    ["3-015", "natural"],
  ], // Yarmon → Impmon, Impmon X, DORUmon
  "2-028": [
    ["3-008", "natural"],
    ["3-021", "care"],
    ["3-044", "natural"],
    ["3-053", "natural"],
  ], // Pyocomon → Piyomon, Floramon, Kunemon, Mushmon
  "2-029": [["3-084", "natural"]], // Bibimon → Pulsemon
  "2-030": [["3-032", "natural"]], // Gigimon → Guilmon
  "2-031": [["3-068", "natural"]], // Goromon → Sunarizamon
  "2-032": [["3-009", "natural"]], // Hiyarimon → Blucomon
  "2-033": [["3-080", "natural"]], // Minomon → Wormmon
  "2-034": [["3-050", "natural"]], // Moonmon → Lunamon
  "2-035": [["3-066", "natural"]], // Pickmon → Shoutmon
  "2-036": [["3-085", "natural"]], // Pokomon → Renamon
  "2-037": [["3-012", "natural"]], // Sunmon → Coronamon
  "3-001": [
    ["4-054", "natural"],
    ["4-050", "win"],
    ["4-135", "care"],
    ["7-041", "valor"],
  ], // Agumon → Greymon, GeoGreymon, Tyranomon, Agumon (Bond of Bravery)
  "3-002": [
    ["4-024", "natural"],
    ["4-003", "win"],
  ], // Agumon (Black) X → DarkTyranomon X, Allomon X
  "3-003": [
    ["4-019", "natural"],
    ["4-027", "win"],
  ], // Agumon Hakase → Coredramon (Green), Devidramon
  "3-004": [
    ["4-136", "natural"],
    ["4-054", "natural"],
  ], // Agumon X → Tyranomon X, Greymon
  "3-005": [
    ["4-008", "natural"],
    ["4-028", "win"],
  ], // Algomon → Algomon, Devimon
  "3-006": [
    ["4-005", "natural"],
    ["4-118", "natural"],
    ["4-111", "care"],
  ], // Armadimon → Ankylomon, Submarimon, Shellmon
  "3-007": [
    ["4-107", "natural"],
    ["4-002", "natural"],
    ["4-088", "win"],
    ["4-034", "win"],
  ], // Betamon → Seadramon, Airdramon, Numemon, Drimogemon
  "3-008": [
    ["4-014", "natural"],
    ["4-064", "natural"],
    ["4-096", "care"],
    ["4-150", "win"],
  ], // Piyomon → Birdramon, Cockatrimon, Peckmon, Pidmon
  "3-009": [
    ["4-094", "natural"],
    ["4-043", "natural"],
    ["4-149", "care"],
  ], // Blucomon → Paledramon, Yukidarumon, Hyougamon
  "3-010": [
    ["4-009", "natural"],
    ["4-103", "care"],
  ], // BushiAgumon → Arresterdramon, Reppamon
  "3-011": [
    ["4-079", "natural"],
    ["4-143", "win"],
    ["4-041", "care"],
  ], // Candmon → Meramon, Wizarmon, FlareLizamon
  "3-012": [
    ["4-040", "natural"],
    ["4-070", "natural"],
    ["4-044", "win"],
  ], // Coronamon → Firamon, Leomon, Gaogamon
  "3-013": [
    ["4-036", "natural"],
    ["4-111", "natural"],
    ["4-051", "care"],
    ["4-090", "win"],
  ], // Ganimon → Ebidramon, Shellmon, Gesomon, Octmon
  "3-014": [
    ["4-028", "natural"],
    ["4-011", "natural"],
    ["4-143", "care"],
    ["4-031", "win"],
  ], // PicoDevimon → Devimon, Bakemon, Wizarmon, Dokugumon
  "3-015": [
    ["4-033", "natural"],
    ["4-093", "win"],
    ["4-080", "win"],
  ], // DORUmon → DORUgamon, Omekamon, Meramon X
  "3-016": [
    ["4-018", "natural"],
    ["4-019", "natural"],
    ["4-050", "care"],
  ], // Dracomon → Coredramon (Blue), Coredramon (Green), GeoGreymon
  "3-017": [
    ["4-056", "natural"],
    ["4-021", "win"],
  ], // Dracomon X → Growmon X, Damemon
  "3-018": [
    ["4-140", "natural"],
    ["4-092", "win"],
  ], // Duskmon → Velgrmon, Orgemon X
  "3-019": [
    ["4-070", "natural"],
    ["4-043", "natural"],
    ["4-115", "win"],
    ["4-085", "win"],
  ], // Elecmon → Leomon, Yukidarumon, Starmon, Nanimon
  "3-020": [
    ["4-029", "natural"],
    ["4-096", "natural"],
  ], // Falcomon → Diatrymon, Peckmon
  "3-021": [
    ["4-102", "natural"],
    ["4-127", "natural"],
    ["4-145", "care"],
    ["4-063", "win"],
  ], // Floramon → RedVegimon, Togemon, Woodmon, Kiwimon
  "3-022": [
    ["4-046", "natural"],
    ["4-030", "care"],
    ["4-070", "win"],
    ["7-042", "friendship"],
  ], // Gabumon → Garurumon, Dobermon, Leomon, Gabumon (Bond of Friendship)
  "3-023": [
    ["4-046", "natural"],
    ["4-104", "win"],
    ["4-126", "win"],
  ], // Gabumon X → Garurumon, Rhinomon X, Tobucatmon
  "3-024": [
    ["4-044", "natural"],
    ["4-010", "natural"],
    ["4-069", "care"],
  ], // Gaomon → Gaogamon, Baboongamon, Lekismon
  "3-025": [["4-047", "natural"]], // Tailmon → Tailmon
  "3-026": [
    ["4-074", "natural"],
    ["4-027", "natural"],
    ["4-035", "win"],
    ["4-020", "win"],
  ], // Gazimon → MadLeomon, Devidramon, Duskmon, Cyclomon
  "3-027": [
    ["4-011", "natural"],
    ["4-142", "natural"],
    ["4-008", "win"],
    ["4-152", "care"],
  ], // Ghostmon → Bakemon, Witchmon, Algomon, Saberdramon
  "3-028": [
    ["4-025", "natural"],
    ["4-036", "natural"],
    ["4-125", "care"],
    ["4-132", "win"],
  ], // Gizamon → Deltamon, Ebidramon, Tobiumon, Tuskmon
  "3-029": [
    ["4-060", "natural"],
    ["4-032", "natural"],
    ["4-017", "care"],
    ["4-083", "win"],
  ], // Gomamon → Ikkakumon, Rukamon, Coelamon, Mojyamon
  "3-030": [
    ["4-076", "natural"],
    ["4-134", "win"],
  ], // Gomamon X → Mantaraymon X, Tylomon X
  "3-031": [
    ["4-084", "natural"],
    ["4-115", "natural"],
    ["4-129", "care"],
    ["4-091", "win"],
  ], // Gottsumon → Monochromon, Starmon, Tortamon, Orgemon
  "3-032": [
    ["4-055", "natural"],
    ["4-027", "win"],
    ["4-012", "win"],
  ], // Guilmon → Growmon, Devidramon, Baluchimon
  "3-033": [
    ["4-057", "natural"],
    ["4-078", "natural"],
    ["4-073", "win"],
    ["4-121", "care"],
  ], // Hagurumon → Guardromon, Mechanorimon, Machmon, Tankmon
  "3-034": [
    ["4-007", "natural"],
    ["4-064", "natural"],
    ["4-096", "care"],
  ], // Hawkmon → Aquilamon, Cockatrimon, Peckmon
  "3-035": [
    ["4-039", "natural"],
    ["4-106", "natural"],
    ["4-021", "care"],
  ], // Herissmon → Filmon, Sangloupmon, Damemon
  "3-036": [
    ["4-013", "natural"],
    ["4-018", "natural"],
    ["4-122", "care"],
  ], // Hackmon → BaoHuckmon, Coredramon (Blue), Targetmon
  "3-037": [
    ["4-143", "natural"],
    ["4-074", "natural"],
    ["4-110", "care"],
    ["4-130", "win"],
  ], // Impmon → Wizarmon, MadLeomon, Shadramon, Troopmon
  "3-038": [
    ["4-092", "natural"],
    ["4-003", "win"],
  ], // Impmon X → Orgemon X, Allomon X
  "3-039": [
    ["4-061", "natural"],
    ["4-073", "win"],
    ["4-100", "win"],
    ["4-093", "care"],
  ], // Jazamon → Jazardmon, Machmon, Pteranomon X, Omekamon
  "3-040": [
    ["4-065", "natural"],
    ["4-101", "natural"],
    ["4-082", "care"],
  ], // Junkmon → Komondomon, Raremon, Minotaurmon
  "3-041": [["7-012", "bond"]], // Keramon X → Diablomon X
  "3-042": [
    ["4-016", "natural"],
    ["4-026", "natural"],
    ["4-057", "care"],
    ["4-123", "win"],
    ["4-121", "gear"],
  ], // Kokuwamon → Clockmon, Revolmon, Guardromon, Thunderballmon, Tankmon
  "3-043": [["4-067", "natural"]], // Kokuwamon X → Kuwagamon X
  "3-044": [
    ["4-066", "natural"],
    ["4-034", "natural"],
    ["4-119", "win"],
  ], // Kunemon → Kuwagamon, Drimogemon, Scumon
  "3-045": [
    ["4-030", "natural"],
    ["4-083", "care"],
  ], // Labramon → Dobermon, Mojyamon
  "3-046": [["4-120", "natural"]], // Lalamon → Sunflowmon
  "3-047": [["4-131", "natural"]], // Lopmon → Turuiemon
  "3-048": [
    ["4-048", "natural"],
    ["4-052", "natural"],
    ["4-097", "win"],
    ["4-144", "win"],
  ], // Lopmon X → Tailmon X, Ginryumon, Pegasmon X, Wizarmon X
  "3-049": [
    ["4-124", "natural"],
    ["4-103", "care"],
  ], // Ludomon → TiaLudomon, Reppamon
  "3-050": [
    ["4-069", "natural"],
    ["4-044", "win"],
  ], // Lunamon → Lekismon, Gaogamon
  "3-051": [
    ["4-117", "natural"],
    ["4-037", "win"],
    ["4-101", "win"],
  ], // Monodramon → Strikedramon, Eosmon, Raremon
  "3-052": [
    ["4-059", "natural"],
    ["4-105", "natural"],
    ["4-137", "care"],
  ], // Morphomon → Hudiemon, Gokimon, Unimon
  "3-053": [
    ["4-145", "natural"],
    ["4-102", "natural"],
    ["4-127", "care"],
    ["4-087", "win"],
  ], // Mushmon → Woodmon, RedVegimon, Togemon, Igamon
  "3-054": [
    ["4-049", "natural"],
    ["4-129", "natural"],
    ["4-112", "win"],
    ["4-141", "win"],
    ["4-075", "coela"],
  ], // Otamamon → Gekomon, Tortamon, KaratukiNumemon, Whamon, Manbomon
  "3-055": [
    ["4-108", "natural"],
    ["4-089", "win"],
  ], // Otamamon X → Seadramon X, Numemon X
  "3-056": [
    ["4-127", "natural"],
    ["4-139", "natural"],
    ["4-145", "care"],
    ["4-102", "win"],
  ], // Palmon → Togemon, Vegimon, Woodmon, RedVegimon
  "3-057": [["4-128", "natural"]], // Palmon X → Togemon X
  "3-058": [
    ["4-004", "natural"],
    ["4-137", "natural"],
    ["4-150", "care"],
    ["4-015", "win"],
    ["4-075", "coela"],
    ["4-151", "finales"],
  ], // Patamon → Angemon, Unimon, Pidmon, Centalmon, Manbomon, Rhinomon
  "3-059": [
    ["4-099", "natural"],
    ["4-110", "natural"],
    ["4-130", "care"],
  ], // Phascomon → Porcupamon, Shadramon, Troopmon
  "3-060": [
    ["4-095", "natural"],
    ["4-064", "natural"],
    ["4-139", "care"],
  ], // Pomumon → Parasaurmon, Cockatrimon, Vegimon
  "3-061": [
    ["4-071", "natural"],
    ["4-106", "win"],
  ], // Renamon X → Leomon X, Sangloupmon
  "3-062": [
    ["4-052", "natural"],
    ["4-025", "win"],
  ], // Ryudamon → Ginryumon, Deltamon
  "3-063": [
    ["4-047", "natural"],
    ["4-077", "natural"],
    ["4-004", "care"],
  ], // Plotmon → Tailmon, Meicoomon, Angemon
  "3-064": [
    ["4-048", "natural"],
    ["4-086", "win"],
  ], // Plotmon X → Tailmon X, Nefertimon X
  "3-065": [
    ["4-090", "natural"],
    ["4-107", "natural"],
    ["4-111", "care"],
    ["4-058", "win"],
  ], // Sangomon → Octmon, Seadramon, Shellmon, Hookmon
  "3-066": [
    ["4-113", "natural"],
    ["4-081", "win"],
    ["4-022", "win"],
  ], // Shoutmon → Shoutmon X3, Mimicmon, Darcmon
  "3-067": [
    ["4-114", "natural"],
    ["4-021", "care"],
  ], // Sistermon Blanc → Sistermon Ciel, Damemon
  "3-068": [
    ["4-053", "natural"],
    ["4-129", "natural"],
    ["4-010", "care"],
  ], // Sunarizamon → Golemon, Tortamon, Baboongamon
  "3-069": [
    ["4-125", "natural"],
    ["4-118", "natural"],
    ["4-112", "care"],
  ], // Swimmon → Tobiumon, Submarimon, KaratukiNumemon
  "3-070": [
    ["4-051", "natural"],
    ["4-090", "natural"],
    ["4-107", "care"],
    ["4-133", "win"],
  ], // Shakomon → Gesomon, Octmon, Seadramon, Tylomon
  "3-071": [["4-134", "natural"]], // Shakomon X → Tylomon X
  "3-072": [
    ["4-006", "natural"],
    ["4-143", "care"],
  ], // Bakumon → Hanumon, Wizarmon
  "3-073": [
    ["4-062", "natural"],
    ["4-066", "natural"],
    ["4-042", "care"],
    ["4-116", "win"],
  ], // Tentomon → Kabuterimon, Kuwagamon, Flymon, Stingmon
  "3-074": [
    ["4-045", "natural"],
    ["4-131", "care"],
  ], // Terriermon → Galgomon, Turuiemon
  "3-075": [
    ["4-109", "natural"],
    ["4-033", "natural"],
    ["4-128", "win"],
  ], // Terriermon X → Siesamon X, DORUgamon, Togemon X
  "3-076": [
    ["4-098", "natural"],
    ["4-064", "care"],
  ], // Tinkermon → Petermon, Cockatrimon
  "3-077": [
    ["4-016", "natural"],
    ["4-026", "natural"],
    ["4-078", "care"],
    ["4-054", "win"],
  ], // ToyAgumon → Clockmon, Revolmon, Mechanorimon, Greymon
  "3-078": [
    ["4-038", "natural"],
    ["4-138", "natural"],
  ], // V-mon → XV-mon, V-dramon
  "3-079": [
    ["4-068", "natural"],
    ["4-079", "natural"],
    ["4-135", "care"],
    ["4-014", "win"],
  ], // Vorvomon → Lavorvomon, Meramon, Tyranomon, Birdramon
  "3-080": [
    ["4-116", "natural"],
    ["4-110", "natural"],
    ["4-059", "care"],
    ["4-105", "win"],
  ], // Wormmon → Stingmon, Shadramon, Hudiemon, Gokimon
  "3-081": [
    ["4-146", "natural"],
    ["4-122", "win"],
  ], // Zubamon → Zubaeagermon, Targetmon
  "3-082": [
    ["4-023", "natural"],
    ["4-054", "natural"],
    ["4-084", "care"],
    ["4-002", "win"],
  ], // Agumon (Black) → DarkTyranomon, Greymon, Monochromon, Airdramon
  "3-083": [["4-106", "natural"]], // Dracumon → Sangloupmon
  "3-084": [
    ["4-147", "natural"],
    ["4-123", "win"],
  ], // Pulsemon → Bulkmon, Thunderballmon
  "3-085": [
    ["4-103", "natural"],
    ["4-069", "natural"],
    ["4-148", "win"],
  ], // Renamon → Reppamon, Lekismon, Fugamon
  "4-001": [
    ["5-002", "natural"],
    ["5-016", "natural"],
  ], // Agnimon → Aldamon, Vritramon
  "4-002": [
    ["5-001", "natural"],
    ["5-080", "natural"],
    ["5-093", "care"],
  ], // Airdramon → AeroV-dramon, Megadramon, MetalTyranomon
  "4-003": [
    ["5-072", "natural"],
    ["5-074", "win"],
  ], // Allomon X → Mametyramon, Mammon X
  "4-004": [
    ["5-069", "natural"],
    ["5-004", "care"],
    ["5-100", "journey"],
  ], // Angemon → HolyAngemon, Angewomon, NeoDevimon
  "4-005": [
    ["5-131", "natural"],
    ["5-073", "care"],
  ], // Ankylomon → Triceramon, Mammon
  "4-006": [["5-073", "natural"]], // Hanumon → Mammon
  "4-007": [
    ["5-023", "natural"],
    ["5-043", "natural"],
    ["5-050", "journey"],
    ["5-106", "care"],
  ], // Aquilamon → Yatagaramon, Garudamon, Hippogriffomon, Parrotmon
  "4-008": [
    ["5-007", "natural"],
    ["5-070", "care"],
  ], // Algomon → Algomon, Mamemon
  "4-009": [
    ["5-115", "finales"],
    ["5-117", "natural"],
  ], // Arresterdramon → RizeGreymon, SaviorHackmon
  "4-010": [["5-046", "natural"]], // Baboongamon → Gogmamon
  "4-011": [
    ["5-107", "natural"],
    ["5-110", "natural"],
    ["5-098", "finales"],
    ["5-059", "care"],
  ], // Bakemon → Fantomon, Pumpmon, Vamdemon, LadyDevimon
  "4-012": [["5-075", "natural"]], // Baluchimon → Manticoremon
  "4-013": [["5-117", "natural"]], // BaoHuckmon → SaviorHackmon
  "4-014": [
    ["5-043", "natural"],
    ["5-044", "win"],
    ["5-061", "journey"],
  ], // Birdramon → Garudamon, Garudamon X, Lavogaritamon
  "4-015": [["5-045", "natural"]], // Centalmon → Giromon
  "4-016": [
    ["5-003", "natural"],
    ["5-058", "explore"],
  ], // Clockmon → Andromon, Knightmon
  "4-017": [
    ["5-082", "explore"],
    ["5-118", "natural"],
  ], // Coelamon → MegaSeadramon, Anomalocarimon
  "4-018": [["5-142", "natural"]], // Coredramon (Blue) → Wingdramon
  "4-019": [["5-048", "natural"]], // Coredramon (Green) → Groundramon
  "4-020": [["5-028", "natural"]], // Cyclomon → Nanomon
  "4-021": [
    ["5-003", "natural"],
    ["5-021", "natural"],
    ["5-125", "win"],
  ], // Damemon → Andromon, Cho-Hakkaimon, SkullBaluchimon
  "4-022": [["5-036", "natural"]], // Darcmon → Duramon
  "4-023": [
    ["5-093", "natural"],
    ["5-126", "win"],
    ["5-080", "care"],
    ["5-040", "care"],
  ], // DarkTyranomon → MetalTyranomon, SkullGreymon, Megadramon, Ex-Tyranomon
  "4-024": [
    ["5-089", "natural"],
    ["5-072", "care"],
  ], // DarkTyranomon X → MetalGreymon (Virus) X, Mametyramon
  "4-025": [
    ["5-104", "natural"],
    ["5-028", "natural"],
    ["5-039", "care"],
  ], // Deltamon → Orochimon, Nanomon, Etemon
  "4-026": [
    ["5-003", "natural"],
    ["5-086", "explore"],
  ], // Revolmon → Andromon, MetalGreymon
  "4-027": [
    ["5-080", "finales"],
    ["5-093", "natural"],
  ], // Devidramon → Megadramon, MetalTyranomon
  "4-028": [
    ["5-100", "natural"],
    ["5-098", "finales"],
    ["5-011", "journey"],
    ["5-059", "care"],
  ], // Devimon → NeoDevimon, Vamdemon, Baalmon, LadyDevimon
  "4-029": [["5-130", "natural"]], // Diatrymon → Toropiamon
  "4-030": [
    ["5-018", "natural"],
    ["5-056", "win"],
  ], // Dobermon → Cerberumon, Garummon
  "4-031": [
    ["5-059", "explore"],
    ["5-104", "natural"],
    ["5-051", "journey"],
  ], // Dokugumon → LadyDevimon, Orochimon, Hisyaryumon
  "4-032": [
    ["5-141", "natural"],
    ["5-143", "explore"],
  ], // Rukamon → Whamon, Zudomon
  "4-033": [
    ["5-034", "natural"],
    ["5-071", "win"],
  ], // DORUgamon → DORUguremon, Mamemon X
  "4-034": [
    ["5-018", "natural"],
    ["5-045", "natural"],
    ["5-147", "care"],
  ], // Drimogemon → Cerberumon, Giromon, Pandamon
  "4-035": [["5-134", "natural"]], // Duskmon → Velgrmon
  "4-036": [
    ["5-032", "natural"],
    ["5-082", "explore"],
    ["5-124", "care"],
  ], // Ebidramon → Hangyomon, MegaSeadramon, Sirenmon
  "4-037": [["5-038", "natural"]], // Eosmon → Eosmon
  "4-038": [
    ["5-031", "journey"],
    ["5-001", "natural"],
  ], // XV-mon → Dinobeemon, AeroV-dramon
  "4-039": [
    ["5-128", "natural"],
    ["5-072", "natural"],
    ["5-132", "win"],
  ], // Filmon → Stiffilmon, Mametyramon, Triceramon X
  "4-040": [["5-041", "natural"]], // Firamon → Flaremon
  "4-041": [
    ["5-127", "natural"],
    ["5-016", "natural"],
    ["5-131", "care"],
  ], // FlareLizamon → DeathMeramon, Vritramon, Triceramon
  "4-042": [
    ["5-101", "natural"],
    ["5-055", "natural"],
    ["5-017", "care"],
  ], // Flymon → Okuwamon, Jewelbeemon, CannonBeemon
  "4-043": [
    ["5-073", "natural"],
    ["5-022", "natural"],
    ["5-091", "win"],
    ["5-147", "care"],
  ], // Yukidarumon → Mammon, Crescemon, MetalMamemon, Pandamon
  "4-044": [
    ["5-068", "natural"],
    ["5-022", "care"],
  ], // Gaogamon → MachGaogamon, Crescemon
  "4-045": [
    ["5-112", "natural"],
    ["5-006", "journey"],
  ], // Galgomon → Rapidmon, Andiramon
  "4-046": [
    ["5-139", "natural"],
    ["5-018", "natural"],
    ["5-068", "win"],
  ], // Garurumon → WereGarurumon, Cerberumon, MachGaogamon
  "4-047": [
    ["5-004", "natural"],
    ["5-059", "care"],
    ["5-097", "star"],
  ], // Tailmon → Angewomon, LadyDevimon, Mummymon
  "4-048": [
    ["5-005", "natural"],
    ["5-096", "win"],
  ], // Tailmon X → Angewomon X, Monzaemon X
  "4-049": [["5-121", "natural"]], // Gekomon → TonosamaGekomon
  "4-050": [
    ["5-115", "natural"],
    ["5-142", "journey"],
  ], // GeoGreymon → RizeGreymon, Wingdramon
  "4-051": [
    ["5-032", "natural"],
    ["5-077", "explore"],
  ], // Gesomon → Hangyomon, MarinDevimon
  "4-052": [
    ["5-051", "natural"],
    ["5-047", "natural"],
    ["5-104", "care"],
  ], // Ginryumon → Hisyaryumon, Grademon, Orochimon
  "4-053": [
    ["5-046", "natural"],
    ["5-131", "win"],
  ], // Golemon → Gogmamon, Triceramon
  "4-054": [
    ["5-087", "natural"],
    ["5-088", "win"],
    ["5-126", "win"],
  ], // Greymon → MetalGreymon (Vaccine), MetalGreymon (Virus), SkullGreymon
  "4-055": [["5-135", "natural"]], // Growmon → MegaloGrowmon
  "4-056": [["5-136", "natural"]], // Growmon X → MegaloGrowmon X
  "4-057": [
    ["5-003", "natural"],
    ["5-080", "natural"],
    ["5-028", "journey"],
  ], // Guardromon → Andromon, Megadramon, Nanomon
  "4-058": [["5-124", "natural"]], // Hookmon → Sirenmon
  "4-059": [
    ["5-055", "natural"],
    ["5-017", "natural"],
    ["5-008", "journey"],
  ], // Hudiemon → Jewelbeemon, CannonBeemon, Archnemon
  "4-060": [
    ["5-143", "natural"],
    ["5-082", "natural"],
    ["5-076", "care"],
  ], // Ikkakumon → Zudomon, MegaSeadramon, MarinChimairamon
  "4-061": [["5-054", "natural"]], // Jazardmon → Jazarichmon
  "4-062": [
    ["5-081", "natural"],
    ["5-101", "natural"],
    ["5-055", "journey"],
  ], // Kabuterimon → AtlurKabuterimon, Okuwamon, Jewelbeemon
  "4-063": [
    ["5-014", "natural"],
    ["5-029", "care"],
  ], // Kiwimon → Blossomon, Delumon
  "4-064": [
    ["5-023", "natural"],
    ["5-109", "care"],
  ], // Cockatrimon → Yatagaramon, Piccolomon
  "4-065": [
    ["5-066", "natural"],
    ["5-137", "win"],
  ], // Komondomon → Locomon, WaruMonzaemon
  "4-066": [
    ["5-101", "natural"],
    ["5-017", "win"],
  ], // Kuwagamon → Okuwamon, CannonBeemon
  "4-067": [["5-102", "natural"]], // Kuwagamon X → Okuwamon X
  "4-068": [
    ["5-061", "natural"],
    ["5-041", "journey"],
  ], // Lavorvomon → Lavogaritamon, Flaremon
  "4-069": [["5-022", "natural"]], // Lekismon → Crescemon
  "4-070": [
    ["5-065", "natural"],
    ["5-041", "natural"],
    ["5-010", "care"],
    ["5-139", "journey"],
  ], // Leomon → LoaderLeomon, Flaremon, Asuramon, WereGarurumon
  "4-071": [
    ["5-019", "natural"],
    ["5-140", "win"],
  ], // Leomon X → Cerberumon X, WereGarurumon X
  "4-072": [
    ["5-012", "natural"],
    ["5-056", "natural"],
  ], // Wolfmon → Beowolfmon, Garummon
  "4-073": [
    ["5-065", "natural"],
    ["5-091", "win"],
    ["5-113", "care"],
  ], // Machmon → LoaderLeomon, MetalMamemon, Rebellimon
  "4-074": [
    ["5-065", "natural"],
    ["5-011", "finales"],
  ], // MadLeomon → LoaderLeomon, Baalmon
  "4-075": [["5-032", "natural"]], // Manbomon → Hangyomon
  "4-076": [
    ["5-119", "natural"],
    ["5-035", "journey"],
  ], // Mantaraymon X → Anomalocarimon X, Dagomon
  "4-077": [
    ["5-078", "natural"],
    ["5-079", "finales"],
  ], // Meicoomon → Meicrackmon, Meicrackmon: Vicious Mode
  "4-078": [
    ["5-080", "explore"],
    ["5-015", "natural"],
    ["5-137", "win"],
  ], // Mechanorimon → Megadramon, Valvemon, WaruMonzaemon
  "4-079": [
    ["5-127", "explore"],
    ["5-016", "natural"],
    ["5-041", "care"],
  ], // Meramon → DeathMeramon, Vritramon, Flaremon
  "4-080": [
    ["5-047", "natural"],
    ["5-026", "win"],
  ], // Meramon X → Grademon, Cyberdramon X
  "4-081": [["5-036", "natural"]], // Mimicmon → Duramon
  "4-082": [["5-065", "natural"]], // Minotaurmon → LoaderLeomon
  "4-083": [
    ["5-018", "natural"],
    ["5-109", "care"],
  ], // Mojyamon → Cerberumon, Piccolomon
  "4-084": [
    ["5-131", "explore"],
    ["5-072", "natural"],
    ["5-080", "care"],
    ["5-040", "care"],
  ], // Monochromon → Triceramon, Mametyramon, Megadramon, Ex-Tyranomon
  "4-085": [["5-030", "natural"]], // Nanimon → Digitamamon
  "4-086": [
    ["5-004", "natural"],
    ["5-050", "journey"],
  ], // Nefertimon X → Angewomon, Hippogriffomon
  "4-087": [
    ["5-091", "natural"],
    ["5-139", "explore"],
  ], // Igamon → MetalMamemon, WereGarurumon
  "4-088": [
    ["5-095", "natural"],
    ["5-039", "natural"],
    ["5-042", "care"],
  ], // Numemon → Monzaemon, Etemon, Gerbemon
  "4-089": [
    ["5-083", "natural"],
    ["5-102", "win"],
  ], // Numemon X → MegaSeadramon X, Okuwamon X
  "4-090": [
    ["5-035", "natural"],
    ["5-076", "natural"],
    ["5-077", "explore"],
    ["5-082", "care"],
  ], // Octmon → Dagomon, MarinChimairamon, MarinDevimon, MegaSeadramon
  "4-091": [
    ["5-113", "natural"],
    ["5-010", "natural"],
    ["5-030", "care"],
    ["5-070", "journey"],
  ], // Orgemon → Rebellimon, Asuramon, Digitamamon, Mamemon
  "4-092": [
    ["5-099", "natural"],
    ["5-072", "natural"],
    ["5-074", "win"],
  ], // Orgemon X → Vamdemon X, Mametyramon, Mammon X
  "4-093": [
    ["5-047", "natural"],
    ["5-103", "win"],
  ], // Omekamon → Grademon, OmegaShoutmon X
  "4-094": [["5-024", "natural"]], // Paledramon → CrysPaledramon
  "4-095": [
    ["5-130", "natural"],
    ["5-063", "care"],
  ], // Parasaurmon → Toropiamon, Lilimon
  "4-096": [["5-023", "natural"]], // Peckmon → Yatagaramon
  "4-097": [["5-051", "natural"]], // Pegasmon X → Hisyaryumon
  "4-098": [["5-062", "natural"]], // Petermon → Lilamon
  "4-099": [
    ["5-009", "finales"],
    ["5-125", "natural"],
  ], // Porcupamon → Astamon, SkullBaluchimon
  "4-100": [
    ["5-017", "natural"],
    ["5-071", "win"],
  ], // Pteranomon X → CannonBeemon, Mamemon X
  "4-101": [
    ["5-040", "natural"],
    ["5-065", "natural"],
    ["5-113", "care"],
    ["5-093", "care"],
  ], // Raremon → Ex-Tyranomon, LoaderLeomon, Rebellimon, MetalTyranomon
  "4-102": [
    ["5-020", "explore"],
    ["5-042", "natural"],
  ], // RedVegimon → Jyureimon, Gerbemon
  "4-103": [
    ["5-075", "natural"],
    ["5-012", "finales"],
    ["5-111", "care"],
  ], // Reppamon → Manticoremon, Beowolfmon, RaijiLudomon
  "4-104": [["5-140", "natural"]], // Rhinomon X → WereGarurumon X
  "4-105": [
    ["5-008", "natural"],
    ["5-031", "win"],
  ], // Gokimon → Archnemon, Dinobeemon
  "4-106": [
    ["5-067", "natural"],
    ["5-125", "win"],
  ], // Sangloupmon → Lucemon: Falldown Mode, SkullBaluchimon
  "4-107": [
    ["5-082", "natural"],
    ["5-076", "natural"],
    ["5-108", "care"],
  ], // Seadramon → MegaSeadramon, MarinChimairamon, Piranimon
  "4-108": [["5-083", "natural"]], // Seadramon X → MegaSeadramon X
  "4-109": [
    ["5-034", "natural"],
    ["5-047", "win"],
  ], // Siesamon X → DORUguremon, Grademon
  "4-110": [
    ["5-027", "finales"],
    ["5-031", "natural"],
  ], // Shadramon → DarkKnightmon, Dinobeemon
  "4-111": [
    ["5-035", "natural"],
    ["5-049", "natural"],
    ["5-085", "care"],
    ["5-138", "win"],
  ], // Shellmon → Dagomon, Gusokumon, Mermaimon, WaruSeadramon
  "4-112": [
    ["5-124", "natural"],
    ["5-129", "win"],
  ], // KaratukiNumemon → Sirenmon, Tekkamon
  "4-113": [["5-122", "natural"]], // Shoutmon X3 → Shoutmon X5
  "4-114": [
    ["5-021", "natural"],
    ["5-064", "win"],
  ], // Sistermon Ciel → Cho-Hakkaimon, Lilimon X
  "4-115": [
    ["5-149", "natural"],
    ["5-145", "win"],
    ["5-129", "care"],
  ], // Starmon → SuperStarmon, DarkSuperStarmon, Tekkamon
  "4-116": [
    ["5-031", "natural"],
    ["5-055", "care"],
  ], // Stingmon → Dinobeemon, Jewelbeemon
  "4-117": [["5-025", "natural"]], // Strikedramon → Cyberdramon
  "4-118": [["5-138", "natural"]], // Submarimon → WaruSeadramon
  "4-119": [
    ["5-039", "natural"],
    ["5-057", "journey"],
  ], // Scumon → Etemon, Chimairamon
  "4-120": [
    ["5-062", "finales"],
    ["5-063", "natural"],
    ["5-130", "care"],
  ], // Sunflowmon → Lilamon, Lilimon, Toropiamon
  "4-121": [
    ["5-058", "explore"],
    ["5-087", "natural"],
  ], // Tankmon → Knightmon, MetalGreymon (Vaccine)
  "4-122": [["5-039", "natural"]], // Targetmon → Etemon
  "4-123": [
    ["5-013", "natural"],
    ["5-045", "natural"],
    ["5-058", "explore"],
    ["5-144", "care"],
  ], // Thunderballmon → BigMamemon, Giromon, Knightmon, Boutmon
  "4-124": [
    ["5-111", "natural"],
    ["5-075", "journey"],
  ], // TiaLudomon → RaijiLudomon, Manticoremon
  "4-125": [
    ["5-049", "natural"],
    ["5-108", "natural"],
    ["5-119", "win"],
    ["5-138", "win"],
  ], // Tobiumon → Gusokumon, Piranimon, Anomalocarimon X, WaruSeadramon
  "4-126": [
    ["5-021", "natural"],
    ["5-023", "natural"],
    ["5-125", "win"],
  ], // Tobucatmon → Cho-Hakkaimon, Yatagaramon, SkullBaluchimon
  "4-127": [
    ["5-063", "natural"],
    ["5-014", "natural"],
    ["5-052", "care"],
  ], // Togemon → Lilimon, Blossomon, Jyagamon
  "4-128": [
    ["5-064", "natural"],
    ["5-014", "journey"],
  ], // Togemon X → Lilimon X, Blossomon
  "4-129": [
    ["5-046", "natural"],
    ["5-148", "natural"],
    ["5-081", "explore"],
  ], // Tortamon → Gogmamon, Scorpiomon, AtlurKabuterimon
  "4-130": [["5-027", "natural"]], // Troopmon → DarkKnightmon
  "4-131": [
    ["5-006", "natural"],
    ["5-112", "journey"],
  ], // Turuiemon → Andiramon, Rapidmon
  "4-132": [["5-028", "natural"]], // Tuskmon → Nanomon
  "4-133": [["5-082", "natural"]], // Tylomon → MegaSeadramon
  "4-134": [["5-071", "natural"]], // Tylomon X → Mamemon X
  "4-135": [
    ["5-093", "natural"],
    ["5-131", "natural"],
    ["5-040", "care"],
    ["5-048", "journey"],
  ], // Tyranomon → MetalTyranomon, Triceramon, Ex-Tyranomon, Groundramon
  "4-136": [
    ["5-094", "natural"],
    ["5-090", "win"],
  ], // Tyranomon X → MetalTyranomon X, MetalGreymon X
  "4-137": [
    ["5-050", "natural"],
    ["5-069", "care"],
  ], // Unimon → Hippogriffomon, HolyAngemon
  "4-138": [["5-001", "natural"]], // V-dramon → AeroV-dramon
  "4-139": [
    ["5-014", "natural"],
    ["5-130", "natural"],
    ["5-133", "care"],
  ], // Vegimon → Blossomon, Toropiamon, Vademon
  "4-140": [
    ["5-053", "natural"],
    ["5-060", "care"],
    ["5-084", "win"],
    ["5-092", "win"],
  ], // Velgrmon → KaiserLeomon, LadyDevimon X, Mephismon X, MetalFantomon
  "4-141": [
    ["5-082", "natural"],
    ["5-032", "journey"],
  ], // Whamon → MegaSeadramon, Hangyomon
  "4-142": [["5-100", "natural"]], // Witchmon → NeoDevimon
  "4-143": [
    ["5-011", "natural"],
    ["5-098", "natural"],
    ["5-107", "journey"],
    ["5-127", "explore"],
  ], // Wizarmon → Baalmon, Vamdemon, Fantomon, DeathMeramon
  "4-144": [
    ["5-116", "natural"],
    ["5-119", "win"],
  ], // Wizarmon X → RizeGreymon X, Anomalocarimon X
  "4-145": [
    ["5-020", "natural"],
    ["5-014", "care"],
  ], // Woodmon → Jyureimon, Blossomon
  "4-146": [
    ["5-036", "natural"],
    ["5-010", "win"],
  ], // Zubaeagermon → Duramon, Asuramon
  "4-147": [["5-144", "natural"]], // Bulkmon → Boutmon
  "4-148": [["5-068", "natural"]], // Fugamon → MachGaogamon
  "4-149": [["5-024", "natural"]], // Hyougamon → CrysPaledramon
  "4-150": [
    ["5-069", "natural"],
    ["5-004", "care"],
  ], // Pidmon → HolyAngemon, Angewomon
  "4-151": [["5-091", "natural"]], // Rhinomon → MetalMamemon
  "4-152": [
    ["5-098", "natural"],
    ["5-107", "win"],
  ], // Saberdramon → Vamdemon, Fantomon
  "5-001": [
    ["6-137", "natural"],
    ["6-057", "journey"],
  ], // AeroV-dramon → UlforceV-dramon, Goddramon
  "5-002": [
    ["6-048", "natural"],
    ["6-005", "journey"],
  ], // Aldamon → KaiserGreymon, AncientGreymon
  "5-003": [
    ["6-068", "natural"],
    ["6-125", "care"],
  ], // Andromon → HiAndromon, RustTyranomon
  "5-004": [
    ["6-100", "natural"],
    ["6-081", "finales"],
    ["6-139", "care"],
  ], // Angewomon → Ofanimon, Holydramon, Valkyrimon
  "5-005": [
    ["6-101", "natural"],
    ["6-082", "care"],
  ], // Angewomon X → Ofanimon X, Holydramon X
  "5-006": [["6-033", "natural"]], // Andiramon → Cherubimon (Virtue)
  "5-007": [["6-016", "natural"]], // Algomon → Algomon
  "5-008": [["6-003", "natural"]], // Archnemon → AncientBeatmon
  "5-009": [["6-026", "natural"]], // Astamon → Belphemon: Rage Mode
  "5-010": [
    ["6-044", "natural"],
    ["6-143", "explore"],
  ], // Asuramon → Durandamon, WarGreymon
  "5-011": [
    ["6-025", "natural"],
    ["6-099", "care"],
  ], // Baalmon → Beelzebumon, NoblePumpmon
  "5-012": [
    ["6-004", "natural"],
    ["6-083", "natural"],
    ["6-074", "finales"],
  ], // Beowolfmon → AncientGarurumon, MagnaGarurumon, Duftmon
  "5-013": [
    ["6-108", "natural"],
    ["6-029", "journey"],
  ], // BigMamemon → PlatinumNumemon, Boltmon
  "5-014": [["6-114", "natural"]], // Blossomon → Rafflesimon
  "5-015": [
    ["6-038", "natural"],
    ["6-091", "journey"],
  ], // Valvemon → CresGarurumon, MetalGarurumon
  "5-016": [
    ["6-005", "natural"],
    ["6-048", "journey"],
  ], // Vritramon → AncientGreymon, KaiserGreymon
  "5-017": [
    ["6-135", "natural"],
    ["6-061", "natural"],
    ["6-066", "care"],
  ], // CannonBeemon → TigerVespamon, GranKuwagamon, HerakleKabuterimon
  "5-018": [
    ["6-013", "natural"],
    ["6-060", "journey"],
  ], // Cerberumon → Anubimon, GrandDracumon
  "5-019": [
    ["6-085", "natural"],
    ["6-020", "natural"],
    ["6-127", "journey"],
  ], // Cerberumon X → BelialVamdemon, Baihumon, Sakuyamon X
  "5-020": [["6-113", "natural"]], // Jyureimon → Pinochimon
  "5-021": [
    ["6-085", "natural"],
    ["6-108", "care"],
  ], // Cho-Hakkaimon → BelialVamdemon, PlatinumNumemon
  "5-022": [
    ["6-041", "natural"],
    ["6-067", "journey"],
  ], // Crescemon → Dianamon, Hexeblaumon
  "5-023": [
    ["6-120", "natural"],
    ["6-140", "journey"],
  ], // Yatagaramon → Ravmon, Valdurmon
  "5-024": [
    ["6-067", "natural"],
    ["6-058", "journey"],
    ["6-082", "care"],
  ], // CrysPaledramon → Hexeblaumon, Goddramon X, Holydramon X
  "5-025": [
    ["6-071", "natural"],
    ["6-088", "win"],
  ], // Cyberdramon → Justimon: Blitz Arm, Megidramon
  "5-026": [
    ["6-070", "natural"],
    ["6-051", "journey"],
  ], // Cyberdramon X → Justimon X, Gaioumon
  "5-027": [
    ["6-025", "natural"],
    ["6-026", "finales"],
  ], // DarkKnightmon → Beelzebumon, Belphemon: Rage Mode
  "5-028": [["6-080", "natural"]], // Nanomon → Mugendramon
  "5-029": [
    ["6-063", "natural"],
    ["6-105", "explore"],
  ], // Delumon → Griffomon, Hououmon
  "5-030": [
    ["6-054", "natural"],
    ["6-136", "win"],
  ], // Digitamamon → Gankoomon, Titamon
  "5-031": [
    ["6-061", "natural"],
    ["7-019", "journey"],
  ], // Dinobeemon → GranKuwagamon, Imperialdramon: Fighter Mode
  "5-032": [
    ["6-008", "natural"],
    ["6-109", "natural"],
    ["6-112", "care"],
  ], // Hangyomon → AncientMermaimon, Plesiomon, Pukumon
  "5-034": [
    ["6-150", "finales"],
    ["6-002", "natural"],
    ["6-051", "care"],
  ], // DORUguremon → DORUgoramon, Alphamon, Gaioumon
  "5-035": [
    ["6-095", "natural"],
    ["6-112", "care"],
  ], // Dagomon → MetalSeadramon, Pukumon
  "5-036": [["6-044", "natural"]], // Duramon → Durandamon
  "5-037": [["6-047", "natural"]], // Entmon → Xuanwumon
  "5-038": [
    ["6-049", "natural"],
    ["6-135", "journey"],
  ], // Eosmon → Eosmon, TigerVespamon
  "5-039": [
    ["6-073", "natural"],
    ["6-090", "journey"],
  ], // Etemon → KingEtemon, MetalEtemon
  "5-040": [
    ["6-113", "natural"],
    ["6-051", "win"],
  ], // Ex-Tyranomon → Pinochimon, Gaioumon
  "5-041": [["6-015", "natural"]], // Flaremon → Apollomon
  "5-042": [["6-108", "natural"]], // Gerbemon → PlatinumNumemon
  "5-043": [["6-105", "natural"]], // Garudamon → Hououmon
  "5-044": [
    ["6-106", "natural"],
    ["6-145", "journey"],
  ], // Garudamon X → Hououmon X, Zhuqiaomon
  "5-045": [["6-036", "natural"]], // Giromon → Craniummon
  "5-046": [
    ["6-011", "natural"],
    ["6-042", "win"],
  ], // Gogmamon → AncientVolcamon, Dinorexmon
  "5-047": [
    ["6-002", "natural"],
    ["6-104", "natural"],
    ["6-150", "care"],
    ["6-051", "win"],
  ], // Grademon → Alphamon, Ouryumon, DORUgoramon, Gaioumon
  "5-048": [["6-030", "natural"]], // Groundramon → Breakdramon
  "5-049": [["6-121", "natural"]], // Gusokumon → Regalecusmon
  "5-050": [["6-103", "natural"]], // Hippogriffomon → Ornismon
  "5-051": [
    ["6-104", "natural"],
    ["6-098", "natural"],
    ["6-051", "care"],
  ], // Hisyaryumon → Ouryumon, Nidhoggmon, Gaioumon
  "5-052": [["6-009", "natural"]], // Jyagamon → AncientSphinxmon
  "5-053": [
    ["6-122", "natural"],
    ["6-009", "natural"],
    ["6-055", "care"],
    ["6-019", "win"],
  ], // KaiserLeomon → Raihimon, AncientSphinxmon, Deathmon, Bagramon
  "5-054": [
    ["6-093", "natural"],
    ["6-105", "natural"],
    ["6-116", "journey"],
  ], // Jazarichmon → Metallicdramon, Hououmon, Rapidmon X
  "5-055": [
    ["6-003", "natural"],
    ["6-061", "win"],
  ], // Jewelbeemon → AncientBeatmon, GranKuwagamon
  "5-056": [
    ["6-004", "natural"],
    ["6-083", "natural"],
  ], // Garummon → AncientGarurumon, MagnaGarurumon
  "5-057": [
    ["6-021", "natural"],
    ["6-088", "natural"],
    ["6-138", "care"],
    ["6-139", "win"],
  ], // Chimairamon → BanchoLeomon, Megidramon, UltimateBrachiomon, Valkyrimon
  "5-058": [
    ["6-077", "natural"],
    ["6-036", "natural"],
    ["6-074", "care"],
    ["6-045", "journey"],
  ], // Knightmon → LordKnightmon, Craniummon, Duftmon, Dynasmon
  "5-059": [
    ["6-076", "natural"],
    ["6-107", "care"],
  ], // LadyDevimon → Lilithmon, Piemon
  "5-060": [
    ["6-102", "natural"],
    ["6-124", "care"],
  ], // LadyDevimon X → Ofanimon: Falldown Mode X, Rosemon X
  "5-061": [["6-142", "natural"]], // Lavogaritamon → Volcanicdramon
  "5-062": [
    ["6-006", "natural"],
    ["6-078", "finales"],
    ["6-123", "care"],
  ], // Lilamon → AncientIrismon, Lotusmon, Rosemon
  "5-063": [
    ["6-123", "natural"],
    ["6-114", "natural"],
    ["6-149", "journey"],
    ["6-124", "care"],
  ], // Lilimon → Rosemon, Rafflesimon, BanchoLilimon, Rosemon X
  "5-064": [
    ["6-114", "natural"],
    ["6-140", "journey"],
  ], // Lilimon X → Rafflesimon, Valdurmon
  "5-065": [
    ["6-065", "natural"],
    ["6-062", "natural"],
    ["6-043", "care"],
  ], // LoaderLeomon → HeavyLeomon, GrandLocomon, Dinotigermon
  "5-066": [["6-062", "natural"]], // Locomon → GrandLocomon
  "5-067": [
    ["6-079", "natural"],
    ["6-037", "journey"],
  ], // Lucemon: Falldown Mode → Lucemon: Satan Mode, Demon
  "5-068": [
    ["6-096", "natural"],
    ["6-072", "journey"],
  ], // MachGaogamon → MirageGaogamon, Sleipmon
  "5-069": [
    ["6-128", "natural"],
    ["6-084", "journey"],
  ], // HolyAngemon → Seraphimon, Magnamon
  "5-070": [
    ["6-022", "natural"],
    ["6-028", "journey"],
  ], // Mamemon → BanchoMamemon, BlitzGreymon
  "5-071": [
    ["6-046", "natural"],
    ["6-082", "care"],
  ], // Mamemon X → Ebemon X, Holydramon X
  "5-072": [
    ["6-051", "natural"],
    ["6-032", "journey"],
    ["6-094", "journey"],
  ], // Mametyramon → Gaioumon, Chaosdramon X, MetalPiranimon
  "5-073": [
    ["6-130", "natural"],
    ["6-007", "journey"],
  ], // Mammon → SkullMammon, AncientMegatheriumon
  "5-074": [
    ["6-131", "natural"],
    ["6-024", "journey"],
  ], // Mammon X → SkullMammon X, BeelStarmon X
  "5-075": [["6-005", "natural"]], // Manticoremon → AncientGreymon
  "5-076": [
    ["6-056", "natural"],
    ["6-121", "natural"],
    ["6-146", "care"],
  ], // MarinChimairamon → GigaSeadramon, Regalecusmon, Vikemon
  "5-077": [
    ["6-008", "natural"],
    ["6-086", "care"],
  ], // MarinDevimon → AncientMermaimon, MarinAngemon
  "5-078": [["6-119", "natural"]], // Meicrackmon → Rasielmon
  "5-079": [["6-115", "natural"]], // Meicrackmon: Vicious Mode → Raguelmon
  "5-080": [
    ["6-001", "natural"],
    ["6-039", "journey"],
    ["6-080", "care"],
    ["6-095", "journey"],
  ], // Megadramon → Aegisdramon, Darkdramon, Mugendramon, MetalSeadramon
  "5-081": [["6-066", "natural"]], // AtlurKabuterimon → HerakleKabuterimon
  "5-082": [
    ["6-095", "natural"],
    ["6-086", "finales"],
  ], // MegaSeadramon → MetalSeadramon, MarinAngemon
  "5-083": [
    ["6-056", "natural"],
    ["6-095", "journey"],
    ["6-110", "journey"],
  ], // MegaSeadramon X → GigaSeadramon, MetalSeadramon, Plesiomon X
  "5-084": [
    ["6-035", "natural"],
    ["6-124", "care"],
  ], // Mephismon X → Cherubimon (Vice) X, Rosemon X
  "5-085": [
    ["6-008", "natural"],
    ["6-095", "journey"],
  ], // Mermaimon → AncientMermaimon, MetalSeadramon
  "5-086": [
    ["6-143", "natural"],
    ["6-028", "journey"],
  ], // MetalGreymon → WarGreymon, BlitzGreymon
  "5-087": [
    ["6-143", "natural"],
    ["6-028", "journey"],
  ], // MetalGreymon (Vaccine) → WarGreymon, BlitzGreymon
  "5-088": [
    ["6-028", "natural"],
    ["6-143", "journey"],
  ], // MetalGreymon (Virus) → BlitzGreymon, WarGreymon
  "5-089": [
    ["6-027", "natural"],
    ["6-138", "journey"],
  ], // MetalGreymon (Virus) X → BlackWarGreymon X, UltimateBrachiomon
  "5-090": [
    ["6-144", "natural"],
    ["6-140", "journey"],
  ], // MetalGreymon X → WarGreymon X, Valdurmon
  "5-091": [
    ["6-038", "natural"],
    ["6-065", "win"],
  ], // MetalMamemon → CresGarurumon, HeavyLeomon
  "5-092": [
    ["6-032", "natural"],
    ["6-094", "journey"],
    ["6-131", "journey"],
  ], // MetalFantomon → Chaosdramon X, MetalPiranimon, SkullMammon X
  "5-093": [
    ["6-125", "natural"],
    ["6-080", "natural"],
    ["6-064", "journey"],
    ["6-088", "journey"],
  ], // MetalTyranomon → RustTyranomon, Mugendramon, Gundramon, Megidramon
  "5-094": [
    ["6-125", "natural"],
    ["6-089", "journey"],
    ["6-144", "journey"],
  ], // MetalTyranomon X → RustTyranomon, Megidramon X, WarGreymon X
  "5-095": [
    ["6-147", "natural"],
    ["6-073", "care"],
  ], // Monzaemon → ShinMonzaemon, KingEtemon
  "5-096": [
    ["6-043", "natural"],
    ["6-046", "journey"],
  ], // Monzaemon X → Dinotigermon, Ebemon X
  "5-097": [["5-033", "natural"]], // Mummymon → DoneDevimon
  "5-098": [
    ["6-141", "natural"],
    ["6-085", "natural"],
    ["6-107", "journey"],
    ["6-023", "journey"],
  ], // Vamdemon → VenomVamdemon, BelialVamdemon, Piemon, Barbamon
  "5-099": [
    ["6-035", "natural"],
    ["6-040", "journey"],
  ], // Vamdemon X → Cherubimon (Vice) X, DarkKnightmon X
  "5-100": [["5-033", "natural"]], // NeoDevimon → DoneDevimon
  "5-101": [
    ["6-061", "natural"],
    ["6-066", "explore"],
    ["6-135", "care"],
  ], // Okuwamon → GranKuwagamon, HerakleKabuterimon, TigerVespamon
  "5-102": [["6-059", "natural"]], // Okuwamon X → GrandisKuwagamon
  "5-103": [
    ["6-116", "natural"],
    ["6-002", "natural"],
    ["6-043", "care"],
  ], // OmegaShoutmon X → Rapidmon X, Alphamon, Dinotigermon
  "5-104": [["6-098", "natural"]], // Orochimon → Nidhoggmon
  "5-105": [
    ["7-019", "journey"],
    ["6-084", "natural"],
    ["7-020", "bond"],
  ], // Paildramon → Imperialdramon: Fighter Mode, Magnamon, Imperialdramon: Paladin Mode
  "5-106": [["6-120", "natural"]], // Parrotmon → Ravmon
  "5-107": [
    ["6-037", "natural"],
    ["6-099", "natural"],
    ["6-107", "care"],
  ], // Fantomon → Demon, NoblePumpmon, Piemon
  "5-108": [
    ["6-075", "natural"],
    ["6-121", "journey"],
  ], // Piranimon → Leviamon, Regalecusmon
  "5-109": [["6-063", "natural"]], // Piccolomon → Griffomon
  "5-110": [
    ["6-099", "natural"],
    ["6-107", "natural"],
    ["6-034", "care"],
  ], // Pumpmon → NoblePumpmon, Piemon, Cherubimon (Virtue) X
  "5-111": [
    ["6-031", "natural"],
    ["6-018", "journey"],
  ], // RaijiLudomon → BryweLudramon, Qinglongmon
  "5-112": [["6-087", "natural"]], // Rapidmon → SaintGalgomon
  "5-113": [
    ["6-064", "natural"],
    ["6-065", "win"],
  ], // Rebellimon → Gundramon, HeavyLeomon
  "5-114": [
    ["6-009", "natural"],
    ["6-043", "journey"],
  ], // Raihimon → AncientSphinxmon, Dinotigermon
  "5-115": [
    ["6-129", "natural"],
    ["6-052", "finales"],
    ["6-074", "explore"],
  ], // RizeGreymon → ShineGreymon, Dukemon, Duftmon
  "5-116": [
    ["6-051", "natural"],
    ["6-104", "journey"],
  ], // RizeGreymon X → Gaioumon, Ouryumon
  "5-117": [["6-069", "natural"]], // SaviorHackmon → Jesmon
  "5-118": [
    ["6-109", "natural"],
    ["6-112", "care"],
  ], // Anomalocarimon → Plesiomon, Pukumon
  "5-119": [
    ["6-056", "natural"],
    ["6-110", "journey"],
  ], // Anomalocarimon X → GigaSeadramon, Plesiomon X
  "5-120": [
    ["6-132", "natural"],
    ["6-146", "natural"],
  ], // Shakkoumon → SlashAngemon, Vikemon
  "5-121": [
    ["6-109", "natural"],
    ["6-112", "care"],
  ], // TonosamaGekomon → Plesiomon, Pukumon
  "5-122": [["6-004", "natural"]], // Shoutmon X5 → AncientGarurumon
  "5-123": [
    ["6-139", "natural"],
    ["6-081", "care"],
  ], // Silphymon → Valkyrimon, Holydramon
  "5-124": [
    ["6-008", "natural"],
    ["6-004", "journey"],
  ], // Sirenmon → AncientMermaimon, AncientGarurumon
  "5-125": [
    ["6-013", "natural"],
    ["6-063", "natural"],
    ["6-140", "care"],
  ], // SkullBaluchimon → Anubimon, Griffomon, Valdurmon
  "5-126": [
    ["6-080", "natural"],
    ["6-051", "natural"],
    ["6-130", "journey"],
  ], // SkullGreymon → Mugendramon, Gaioumon, SkullMammon
  "5-127": [
    ["6-029", "natural"],
    ["6-130", "finales"],
  ], // DeathMeramon → Boltmon, SkullMammon
  "5-128": [
    ["6-117", "natural"],
    ["6-118", "natural"],
    ["6-040", "journey"],
    ["6-027", "journey"],
  ], // Stiffilmon → Rasenmon, Rasenmon: Fury Mode, DarkKnightmon X, BlackWarGreymon X
  "5-129": [["6-029", "natural"]], // Tekkamon → Boltmon
  "5-130": [["6-006", "natural"]], // Toropiamon → AncientIrismon
  "5-131": [
    ["6-042", "natural"],
    ["6-126", "win"],
  ], // Triceramon → Dinorexmon, SaberLeomon
  "5-132": [
    ["6-032", "natural"],
    ["6-094", "journey"],
    ["6-111", "journey"],
  ], // Triceramon X → Chaosdramon X, MetalPiranimon, PrinceMamemon X
  "5-133": [["6-068", "natural"]], // Vademon → HiAndromon
  "5-134": [
    ["6-043", "natural"],
    ["6-055", "win"],
  ], // Velgrmon → Dinotigermon, Deathmon
  "5-135": [
    ["6-052", "natural"],
    ["6-088", "journey"],
  ], // MegaloGrowmon → Dukemon, Megidramon
  "5-136": [
    ["6-089", "natural"],
    ["6-085", "journey"],
  ], // MegaloGrowmon X → Megidramon X, BelialVamdemon
  "5-137": [
    ["6-013", "natural"],
    ["6-126", "natural"],
    ["6-141", "care"],
  ], // WaruMonzaemon → Anubimon, SaberLeomon, VenomVamdemon
  "5-138": [
    ["6-056", "natural"],
    ["6-075", "journey"],
  ], // WaruSeadramon → GigaSeadramon, Leviamon
  "5-139": [
    ["6-091", "natural"],
    ["6-038", "journey"],
    ["6-013", "journey"],
  ], // WereGarurumon → MetalGarurumon, CresGarurumon, Anubimon
  "5-140": [
    ["6-092", "natural"],
    ["6-140", "journey"],
  ], // WereGarurumon X → MetalGarurumon X, Valdurmon
  "5-141": [
    ["6-086", "natural"],
    ["6-112", "care"],
  ], // Whamon → MarinAngemon, Pukumon
  "5-142": [["6-133", "natural"]], // Wingdramon → Slayerdramon
  "5-143": [
    ["6-146", "natural"],
    ["6-086", "explore"],
    ["6-056", "care"],
  ], // Zudomon → Vikemon, MarinAngemon, GigaSeadramon
  "5-144": [["6-148", "natural"]], // Boutmon → Kazuchimon
  "5-145": [
    ["6-005", "natural"],
    ["6-011", "journey"],
  ], // DarkSuperStarmon → AncientGreymon, AncientVolcamon
  "5-146": [
    ["6-150", "finales"],
    ["6-002", "natural"],
    ["6-051", "care"],
  ], // DORUguremon → DORUgoramon, Alphamon, Gaioumon
  "5-147": [
    ["6-021", "natural"],
    ["6-096", "journey"],
  ], // Pandamon → BanchoLeomon, MirageGaogamon
  "5-148": [["6-003", "natural"]], // Scorpiomon → AncientBeatmon
  "5-149": [
    ["6-011", "natural"],
    ["6-048", "journey"],
  ], // SuperStarmon → AncientVolcamon, KaiserGreymon
  "6-019": [["7-011", "natural"]], // Bagramon → DarknessBagramon
  "6-023": [["7-003", "bond"]], // Barbamon → Barbamon X
  "6-024": [
    ["7-004", "finales"],
    ["7-012", "bond"],
  ], // BeelStarmon X → Beelzebumon X, Diablomon X
  "6-025": [
    ["7-005", "journey"],
    ["7-004", "bond"],
  ], // Beelzebumon → Beelzebumon: Blast Mode, Beelzebumon X
  "6-026": [["7-006", "bond"]], // Belphemon: Rage Mode → Belphemon X
  "6-036": [["7-009", "bond"]], // Craniummon → Craniummon X
  "6-037": [["7-010", "bond"]], // Demon → Demon X
  "6-045": [["7-013", "bond"]], // Dynasmon → Dynasmon X
  "6-052": [["7-016", "bond"]], // Dukemon → Dukemon X
  "6-054": [["7-017", "bond"]], // Gankoomon → Gankoomon X
  "6-064": [["7-002", "journey"]], // Gundramon → Armagemon
  "6-069": [["7-021", "bond"]], // Jesmon → Jesmon X
  "6-072": [["7-022", "bond"]], // Sleipmon → Sleipmon X
  "6-074": [["7-023", "bond"]], // Duftmon → Duftmon X
  "6-075": [["7-024", "bond"]], // Leviamon → Leviamon X
  "6-076": [["7-025", "bond"]], // Lilithmon → Lilithmon X
  "6-077": [["7-026", "bond"]], // LordKnightmon → LordKnightmon X
  "6-080": [["7-045", "journey"]], // Mugendramon → Chaosdramon
  "6-084": [["7-028", "bond"]], // Magnamon → Magnamon X
  "6-092": [["7-034", "bond"]], // MetalGarurumon X → Omegamon X
  "6-093": [["7-015", "bond"]], // Metallicdramon → Examon X
  "6-118": [["7-038", "natural"]], // Rasenmon: Fury Mode → Rasenmon
  "6-137": [["7-040", "bond"]], // UlforceV-dramon → UlforceV-dramon X
  "6-144": [["7-034", "bond"]], // WarGreymon X → Omegamon X
}

// v6 adds a branch to a former terminal form. Older forms opt in by following it.
export const routesForVersion = (id: string, version: number) =>
  version >= 6 && id === "6-079"
    ? ([["7-027", "badge"]] as const) // Lucemon: Satan Mode → Lucemon X
    : (breedingRoutes[id] ?? [])

// v5 changes requirements only. Keep the v3 order and all previous goals for active forms.
export const revisedGoals: Readonly<Record<string, "care" | "win" | "journey" | "explore" | "gear" | "coela">> = {
  "1-002/2-021": "win", // Botamon → Tokomon
  "1-023/2-034": "win", // Yukimibotamon → Moonmon
  "2-001/3-045": "win", // Algomon → Labramon
  "2-002/3-003": "win", // Babydmon → Agumon Hakase
  "2-003/3-077": "win", // Budmon → ToyAgumon
  "2-004/3-070": "win", // Pukamon → Shakomon
  "2-005/3-014": "win", // PetiMeramon → PicoDevimon
  "2-008/3-057": "win", // Gummymon → Palmon X
  "2-009/3-040": "win", // Hopmon → Junkmon
  "2-011/3-043": "win", // Capromon → Kokuwamon X
  "2-012/3-071": "coela", // Chocomon → Shakomon X
  "2-013/3-007": "win", // Koromon → Betamon
  "2-013/3-010": "journey", // Koromon → BushiAgumon
  "2-015/3-055": "win", // Mochimon → Otamamon X
  "2-016/3-064": "gear", // Nyaromon → Plotmon X
  "2-016/3-072": "win", // Nyaromon → Bakumon
  "2-017/3-054": "win", // Pagumon → Otamamon
  "2-018/3-025": "gear", // Poromon → Tailmon
  "2-018/3-060": "win", // Poromon → Pomumon
  "2-019/3-062": "win", // Sakuttomon → Ryudamon
  "2-020/3-076": "win", // Tanemon → Tinkermon
  "2-021/3-013": "journey", // Tokomon → Ganimon
  "2-021/3-066": "win", // Tokomon → Shoutmon
  "2-022/3-035": "journey", // Tokomon X → Herissmon
  "2-022/3-061": "coela", // Tokomon X → Renamon X
  "2-022/3-067": "gear", // Tokomon X → Sistermon Blanc
  "2-023/3-002": "win", // Tsumemon → Agumon (Black) X
  "2-024/3-078": "win", // Tunomon → V-mon
  "2-025/3-028": "win", // Upamon → Gizamon
  "2-026/3-052": "win", // Wanyamon → Morphomon
  "2-026/3-059": "journey", // Wanyamon → Phascomon
  "2-027/3-015": "win", // Yarmon → DORUmon
  "2-028/3-044": "win", // Pyocomon → Kunemon
  "2-028/3-053": "journey", // Pyocomon → Mushmon
  "3-004/4-054": "win", // Agumon X → Greymon
  "3-006/4-118": "coela", // Armadimon → Submarimon
  "3-007/4-002": "journey", // Betamon → Airdramon
  "3-007/4-034": "care", // Betamon → Drimogemon
  "3-008/4-064": "gear", // Piyomon → Cockatrimon
  "3-009/4-043": "win", // Blucomon → Yukidarumon
  "3-010/4-103": "win", // BushiAgumon → Reppamon
  "3-012/4-070": "care", // Coronamon → Leomon
  "3-013/4-111": "journey", // Ganimon → Shellmon
  "3-014/4-011": "journey", // PicoDevimon → Bakemon
  "3-015/4-080": "care", // DORUmon → Meramon X
  "3-019/4-043": "care", // Elecmon → Yukidarumon
  "3-019/4-085": "gear", // Elecmon → Nanimon
  "3-020/4-096": "win", // Falcomon → Peckmon
  "3-021/4-127": "gear", // Floramon → Togemon
  "3-023/4-126": "care", // Gabumon X → Tobucatmon
  "3-024/4-010": "gear", // Gaomon → Baboongamon
  "3-026/4-027": "care", // Gazimon → Devidramon
  "3-027/4-142": "journey", // Ghostmon → Witchmon
  "3-028/4-036": "coela", // Gizamon → Ebidramon
  "3-029/4-032": "journey", // Gomamon → Rukamon
  "3-031/4-115": "gear", // Gottsumon → Starmon
  "3-032/4-012": "care", // Guilmon → Baluchimon
  "3-033/4-078": "journey", // Hagurumon → Mechanorimon
  "3-034/4-064": "win", // Hawkmon → Cockatrimon
  "3-035/4-106": "win", // Herissmon → Sangloupmon
  "3-036/4-018": "win", // Hackmon → Coredramon (Blue)
  "3-037/4-074": "win", // Impmon → MadLeomon
  "3-039/4-100": "gear", // Jazamon → Pteranomon X
  "3-040/4-101": "win", // Junkmon → Raremon
  "3-042/4-026": "journey", // Kokuwamon → Revolmon
  "3-044/4-034": "gear", // Kunemon → Drimogemon
  "3-048/4-052": "care", // Lopmon X → Ginryumon
  "3-048/4-144": "journey", // Lopmon X → Wizarmon X
  "3-051/4-101": "care", // Monodramon → Raremon
  "3-052/4-105": "win", // Morphomon → Gokimon
  "3-053/4-102": "gear", // Mushmon → RedVegimon
  "3-054/4-129": "journey", // Otamamon → Tortamon
  "3-054/4-141": "care", // Otamamon → Whamon
  "3-056/4-139": "journey", // Palmon → Vegimon
  "3-058/4-137": "journey", // Patamon → Unimon
  "3-059/4-110": "win", // Phascomon → Shadramon
  "3-060/4-064": "gear", // Pomumon → Cockatrimon
  "3-063/4-077": "win", // Plotmon → Meicoomon
  "3-065/4-107": "coela", // Sangomon → Seadramon
  "3-066/4-022": "care", // Shoutmon → Darcmon
  "3-068/4-129": "win", // Sunarizamon → Tortamon
  "3-069/4-118": "coela", // Swimmon → Submarimon
  "3-070/4-090": "coela", // Shakomon → Octmon
  "3-073/4-066": "journey", // Tentomon → Kuwagamon
  "3-075/4-033": "care", // Terriermon X → DORUgamon
  "3-077/4-026": "journey", // ToyAgumon → Revolmon
  "3-078/4-138": "win", // V-mon → V-dramon
  "3-079/4-079": "journey", // Vorvomon → Meramon
  "3-080/4-110": "journey", // Wormmon → Shadramon
  "3-082/4-054": "journey", // Agumon (Black) → Greymon
  "3-085/4-069": "care", // Renamon → Lekismon
  "4-002/5-080": "journey", // Airdramon → Megadramon
  "4-007/5-043": "journey", // Aquilamon → Garudamon
  "4-007/5-050": "win", // Aquilamon → Hippogriffomon
  "4-009/5-115": "journey", // Arresterdramon → RizeGreymon
  "4-011/5-110": "journey", // Bakemon → Pumpmon
  "4-021/5-021": "journey", // Damemon → Cho-Hakkaimon
  "4-023/5-040": "journey", // DarkTyranomon → Ex-Tyranomon
  "4-025/5-028": "journey", // Deltamon → Nanomon
  "4-027/5-080": "journey", // Devidramon → Megadramon
  "4-032/5-143": "journey", // Rukamon → Zudomon
  "4-034/5-045": "journey", // Drimogemon → Giromon
  "4-036/5-082": "journey", // Ebidramon → MegaSeadramon
  "4-039/5-072": "journey", // Filmon → Mametyramon
  "4-041/5-016": "journey", // FlareLizamon → Vritramon
  "4-042/5-055": "journey", // Flymon → Jewelbeemon
  "4-043/5-022": "journey", // Yukidarumon → Crescemon
  "4-046/5-018": "journey", // Garurumon → Cerberumon
  "4-052/5-047": "journey", // Ginryumon → Grademon
  "4-070/5-041": "journey", // Leomon → Flaremon
  "4-070/5-139": "win", // Leomon → WereGarurumon
  "4-074/5-011": "journey", // MadLeomon → Baalmon
  "4-084/5-040": "journey", // Monochromon → Ex-Tyranomon
  "4-088/5-039": "journey", // Numemon → Etemon
  "4-090/5-076": "journey", // Octmon → MarinChimairamon
  "4-092/5-072": "journey", // Orgemon X → Mametyramon
  "4-101/5-093": "journey", // Raremon → MetalTyranomon
  "4-107/5-076": "journey", // Seadramon → MarinChimairamon
  "4-111/5-049": "journey", // Shellmon → Gusokumon
  "4-116/5-055": "journey", // Stingmon → Jewelbeemon
  "4-123/5-045": "journey", // Thunderballmon → Giromon
  "4-125/5-108": "care", // Tobiumon → Piranimon
  "4-126/5-023": "journey", // Tobucatmon → Yatagaramon
  "4-127/5-014": "journey", // Togemon → Blossomon
  "4-129/5-148": "journey", // Tortamon → Scorpiomon
  "4-139/5-130": "journey", // Vegimon → Toropiamon
  "4-140/5-092": "journey", // Velgrmon → MetalFantomon
  "4-143/5-098": "journey", // Wizarmon → Vamdemon
  "4-143/5-107": "win", // Wizarmon → Fantomon
  "5-012/6-083": "win", // Beowolfmon → MagnaGarurumon
  "5-047/6-104": "explore", // Grademon → Ouryumon
  "5-053/6-009": "explore", // KaiserLeomon → AncientSphinxmon
  "5-056/6-083": "care", // Garummon → MagnaGarurumon
  "5-057/6-088": "explore", // Chimairamon → Megidramon
  "5-058/6-036": "win", // Knightmon → Craniummon
  "5-072/6-094": "explore", // Mametyramon → MetalPiranimon
  "5-080/6-095": "explore", // Megadramon → MetalSeadramon
  "5-083/6-110": "explore", // MegaSeadramon X → Plesiomon X
  "5-092/6-131": "explore", // MetalFantomon → SkullMammon X
  "5-093/6-088": "explore", // MetalTyranomon → Megidramon
  "5-094/6-144": "explore", // MetalTyranomon X → WarGreymon X
  "5-098/6-023": "care", // Vamdemon → Barbamon
  "5-098/6-085": "explore", // Vamdemon → BelialVamdemon
  "5-128/6-027": "explore", // Stiffilmon → BlackWarGreymon X
  "5-132/6-111": "explore", // Triceramon X → PrinceMamemon X
  "5-139/6-013": "explore", // WereGarurumon → Anubimon
}
