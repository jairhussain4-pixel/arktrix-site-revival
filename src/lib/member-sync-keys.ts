/** localStorage keys of the members app that are saved to the member's account. */
export const MEMBER_SYNC_KEYS = ["ttp_streak", "ttp_prosperity", "ttp_counsel_history", "ttp_fav_verses"] as const;
/** Isolated Portuguese members app keys so pt-PT progress never collides with English /members. */
export const MEMBER_PT_SYNC_KEYS = ["ttp_pt_streak", "ttp_pt_prosperity", "ttp_pt_counsel_history", "ttp_pt_fav_verses"] as const;
export const MEMBER_SESSION_KEY = "ttp_member";
