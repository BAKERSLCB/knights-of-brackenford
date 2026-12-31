// src/knights/game/systems.ts — the one list where a system joins the game. To add one: a field on Game,
// and a line in SYSTEMS. Its save section, its week and its screens all follow from that line.
import type { Armoury } from '../armoury';
import type { ClaimsState } from '../claims';
import type { DutiesState, HouseState, Town } from '../house';
import type { EstateState } from '../estate';
import type { FallsState } from '../falls';
import type { SeatState } from '../seat';
import type { FamiliesState, SoulsState } from '../families';
import type { FeastState } from '../feast';
import type { GroundsState } from '../grounds';
import type { Keep } from '../keep';
import type { LiegeState } from '../liege';
import type { Memory } from '../memory';
import type { NeighboursState } from '../neighbours';
import type { PagesState } from '../pages';
import type { QuestState } from '../quests';
import type { HousesState } from '../houses';
import type { Hosting } from '../hosting';
import type { StagesState } from '../stages';
import type { TrophiesState } from '../trophies';
import type { TroubleState } from '../trouble';
import type { RivalLedger, StrangerState, HatRack } from '../rivals';
import { ageing, type AgeingState } from './ageing';
import { armoury } from './armoury';
import { brings, type BringsState } from './brings';
import { banner, type BannerState } from './banner';
import { bids, type BidsState } from './bids';
import { boast, type BoastState } from './boast';
import type { Circuit } from '../tourney';
import { circuit } from './circuit';
import { claims } from './claims';
import { competitions, type CompetitionsState } from './competitions';
import { contracts, type ContractsState } from './contracts';
import { court, type CourtState } from './court';
import { crier, type CrierState } from './crier';
import { delve, type DelveState } from './delve';
import { duties } from './duties';
import { estate } from './estate';
import { falls } from './falls';
import { seat } from './seat';
import { families } from './families';
import { feast } from './feast';
import { grounds } from './grounds';
import { hosting } from './hosting';
import { keep } from './keep';
import { keepsakes, type KeepsakesState } from './keepsakes';
import { legs, type LegsState } from './legs';
import { longTable, type LongTableState } from './longTable';
import { liege } from './liege';
import { memory } from './memory';
import { pages } from './pages';
import { souls } from './souls';
import { neighbours } from './neighbours';
import { poaching, type PoachingState } from './poaching';
import { quests } from './quests';
import { lodgers, type LodgersState } from './lodgers';
import { hiring, type HiringState } from './hiring';
import { hall, type HallState } from './hall';
import { hats } from './hats';
import { houses } from './houses';
import { rivals } from './rivals';
import { stages } from './stages';
import { steward, type StewardState } from './steward';
import { stranger } from './stranger';
import { HOUSE_SCREENS } from './screens';
import { supper, type SupperState } from './supper';
import type { ScreenDef, System } from './system';
import { trophies } from './trophies';
import { trouble } from './trouble';
import { village } from './village';

export interface Game {
  house: HouseState;
  village: Town;
  lodgers: LodgersState;
  competitions: CompetitionsState;
  circuit: Circuit;
  /** How tired everybody is, yours and the rivals'. The circuit moves it on as each week ends. */
  legs: LegsState;
  /** The horses and gear the house owns. */
  armoury: Armoury;
  hosting: Hosting;
  /** What you have built to hold your own stage on, and where. */
  grounds: GroundsState;
  /** The tour: this week's wagon, the points, and every table there has been. */
  stages: StagesState;
  longTable: LongTableState;
  boast: BoastState;
  crier: CrierState;
  keepsakes: KeepsakesState;
  quests: QuestState;
  neighbours: NeighboursState;
  hiring: HiringState;
  houses: HousesState;
  /** The hole under Barrow Hill: what is known about it, and any trip that is still down there. */
  delve: DelveState;
  /** Records of service and the portraits that hang in the hall. */
  hall: HallState;
  /** Who has said they will retire, and how good everybody once was. */
  ageing: AgeingState;
  rivals: RivalLedger;
  hats: HatRack;
  steward: StewardState;
  liege: LiegeState;
  supper: SupperState;
  duties: DutiesState;
  keep: Keep;
  banner: BannerState;
  stranger: StrangerState;
  feast: FeastState;
  memory: Memory;
  court: CourtState;
  /** Who lives on your land, and who has gone elsewhere. */
  families: FamiliesState;
  /** Everybody in them, one by one: children growing up, and anybody lost. */
  souls: SoulsState;
  /** The dues, the grain, and who has said they will leave. */
  estate: EstateState;
  /** What everybody on your land has done for you, and the old knights among them. */
  brings: BringsState;
  /** The children learning to be knights, the coach, and everybody who grew up here. */
  pages: PagesState;
  /** Raids, and how close everybody is to an uprising. */
  trouble: TroubleState;
  /** Knights whose contracts ran out, and who are looking for a house. */
  contracts: ContractsState;
  /** Houses that want one of yours, and the rider you have asked about. */
  bids: BidsState;
  /** The house that has been talking to one of yours in secret. */
  poaching: PoachingState;
  /** Land claimed from other houses, and by them. */
  claims: ClaimsState;
  /** How each rival house is standing, and the ones that have changed hands. */
  falls: FallsState;
  /** How safely your own is, and who has your keep if you have lost it. */
  seat: SeatState;
  /** The seven silly trophies, one between you and each rival house. */
  trophies: TrophiesState;
}

/** Any one of the systems. `house` is not among them: it is what they all stand on. */
type AnySystem = { [K in Exclude<keyof Game, 'house'>]: System<Game, K> }[Exclude<keyof Game, 'house'>];

/** Steps that share a place in the week run in this order. Mornings run the other way, so the Crier reads what the competitions did before they clear it, and the keep adds to a new season's calendar once there is one. The court's comes after nearly everybody's, so that whoever comes to see you comes about the new week. */
export const SYSTEMS: readonly AnySystem[] = [memory, court, trouble, village, keep, competitions, stages, hosting, grounds, circuit, legs, armoury, crier, keepsakes, quests, boast, longTable, neighbours, houses, falls, delve, hall, ageing, contracts, bids, poaching, seat, pages, rivals, steward, supper, liege, duties, stranger, lodgers, hiring, hats, banner, feast, families, estate, souls, brings, claims, trophies];

/** Every screen there is. The house's own come first. */
export const SCREENS: readonly ScreenDef<Game>[] = [...HOUSE_SCREENS, ...SYSTEMS.flatMap((s) => s.screens ?? [])];
