/** localStorage keys of the members app that are saved to the member's account. */
export const MEMBER_SYNC_KEYS = ["ttp_streak", "ttp_prosperity", "ttp_counsel_history", "ttp_fav_verses"] as const;
/** Isolated Portuguese members app keys so pt-PT progress never collides with English /members. */
export const MEMBER_PT_SYNC_KEYS = ["ttp_pt_streak", "ttp_pt_prosperity", "ttp_pt_counsel_history", "ttp_pt_fav_verses"] as const;
/** Isolated Offer 4 members app keys so /offer-4/members progress never collides with /members. */
export const MEMBER_O4_SYNC_KEYS = ["ttp4_streak", "ttp4_prosperity", "ttp4_counsel_history", "ttp4_fav_verses"] as const;
/** Isolated French /prosperer/members keys so progress never collides with other offers. */
export const MEMBER_FR_SYNC_KEYS = ["ttpfr_streak", "ttpfr_prosperity", "ttpfr_counsel_history", "ttpfr_fav_verses"] as const;
export const MEMBER_SESSION_KEY = "ttp_member";
export const MEMBER_O4_SESSION_KEY = "ttp4_member";
export const MEMBER_FR_SESSION_KEY = "ttpfr_member";
