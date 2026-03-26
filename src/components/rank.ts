export enum Rank {
  RescuedStranger = 0,
  Swabbie         = 1,
  OrdinarySeaman  = 2,
  AbleSeaman      = 3,
}

export const RANK_NAMES: Record<Rank, string> = {
  [Rank.RescuedStranger]: 'Rescued Stranger',
  [Rank.Swabbie]:         'Swabbie',
  [Rank.OrdinarySeaman]:  'Ordinary Seaman',
  [Rank.AbleSeaman]:      'Able Seaman',
};

export interface RankComponent {
  rank: Rank;
}

export function createRank(): RankComponent {
  return { rank: Rank.RescuedStranger };
}
