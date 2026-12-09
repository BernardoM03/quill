import type { CampaignRules, RuleLimits } from "./campaignRules";
import type { Question } from "./generated/campaign-settings";

export interface CampaignDetails {
    name: string,
    role: 'gm' | 'player',
    description: string | null,
    characters: string[],
    allowedContent: Record<string, string[] | null>
    rules: CampaignRules,
    ruleLimits: RuleLimits,
    questions: Question[],
    problems: string[]
};
