export interface TierResult {
  tierType: 'computed' | 'abnormal' | 'custom' | 'exception';
  tierLevel: number;
}

export interface TestResultTiers {
  highestTier: number;
  customTier: number;
  computedTier: number;
  abnormalTier: number;
}
