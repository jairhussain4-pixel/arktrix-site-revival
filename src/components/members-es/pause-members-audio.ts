/** Pause every members-area audio element so Guía and Audios never overlap. */
export function pauseMembersAudio(except?: HTMLAudioElement | null) {
  document.querySelectorAll("audio").forEach((node) => {
    if (node !== except) node.pause();
  });
}
