import type { Rules } from "./generated/campaign-settings";

export type CampaignRules = Required<Rules>

export interface CampaignRuleLimits {
    maxLevel: number,
    pointBuyBudget: { min: number, max: number },
    sharedScore: { min: number, max: number },
}
