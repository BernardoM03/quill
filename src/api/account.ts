import { apiClient } from "./client";

// User must match the server's ERASE_PHRASE.
export const ERASE_PHRASE = "ERASE_DATA";
export const ACCOUNT_EXPORT_URL = "/api/account/export";

// 'snapshot' keeps a copy the admin can restore for 30 days
// 'erase' deletes all data permanently
export function deleteAccount(mode: 'snapshot' | 'erase', confirm: string): Promise<void> {
    return apiClient.delete("/account", { data: { mode, confirm } }).then(() => undefined);
}
