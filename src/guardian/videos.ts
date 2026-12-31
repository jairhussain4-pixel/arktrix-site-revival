/**
 * Guardian offer — external video URLs and delayed CTA reveal timings.
 *
 * Replace the placeholder URLs below with your hosted MP4/CDN links
 * (videos are intentionally excluded from git due to GitHub's 100 MB limit).
 *
 * Original filenames for reference:
 * - FRONT_GUARDIAN:        vsl_guardian_original.mp4
 * - FRONT_13_SEALED_WORDS: vsl_13sealedwords.mp4
 * - UPSELL_SHIELD:         upsell1_heavens_shield.mp4
 * - UPSELL_VISION:         upsell2_heavens_wave.mp4
 * - UPSELL_CONNECTION:     upsell3_heavens_up3.mp4
 */

export const GUARDIAN_VIDEOS = {
  /** /guardian — VSL A ("The Guardian", $17) */
  FRONT_GUARDIAN: "https://YOUR_VIDEO_HOST/guardian/vsl_guardian_original.mp4",
  /** /guardian — VSL B ("The 13 Sealed Words", $17) */
  FRONT_13_SEALED_WORDS: "https://YOUR_VIDEO_HOST/guardian/vsl_13sealedwords.mp4",
  /** /guardian/shield & /guardian/ups1-appsell — Heaven's Shield */
  UPSELL_SHIELD: "https://YOUR_VIDEO_HOST/guardian/upsell1_heavens_shield.mp4",
  /** /guardian/vision & /guardian/ups2-appsell — Heaven's Wave */
  UPSELL_VISION: "https://YOUR_VIDEO_HOST/guardian/upsell2_heavens_wave.mp4",
  /** /guardian/connection & /guardian/ups3-appsell — Heaven's Up 3 */
  UPSELL_CONNECTION: "https://YOUR_VIDEO_HOST/guardian/upsell3_heavens_up3.mp4",
} as const;

/**
 * Seconds of video playback before the buy button is revealed on each page.
 * Adjust these to match your final video pitches.
 */
export const GUARDIAN_VIDEO_DELAYS = {
  /** /guardian — VSL A ("The Guardian"). Set to the pitch timestamp in seconds. */
  FRONT_GUARDIAN: 0,
  /** /guardian — VSL B ("The 13 Sealed Words"). Set to the pitch timestamp in seconds. */
  FRONT_13_SEALED_WORDS: 0,
  /** /guardian/shield (original HTML: 222 s) */
  SHIELD: 222,
  /** /guardian/vision (original HTML: 250 s) */
  VISION: 250,
  /** /guardian/connection (original HTML: 330 s) */
  CONNECTION: 330,
  /** /guardian/ups1-appsell (original HTML: 22222 s — likely meant to be 222 s) */
  UPS1_APPSELL: 22222,
  /** /guardian/ups2-appsell (original HTML: 250 s) */
  UPS2_APPSELL: 250,
  /** /guardian/ups3-appsell (original HTML: 330 s) */
  UPS3_APPSELL: 330,
} as const;
