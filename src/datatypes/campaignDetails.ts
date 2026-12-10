import type { CampaignRules, CampaignRuleLimits } from "./campaignRules";
import type { Question } from "./generated/campaign-settings";

export interface CampaignDetails {
    name: string,
    role: 'gm' | 'player',
    description: string | null,
    characters: string[],
    allowedContent: Record<string, string[] | null>
    rules: CampaignRules,
    ruleLimits: CampaignRuleLimits,
    questions: Question[],
    problems: string[]
};
