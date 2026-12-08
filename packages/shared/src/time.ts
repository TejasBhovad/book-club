/** `01:24` — tabular clock used by notes, the scrubber, and summary jumps. */
export function formatTimestamp(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function spokenDuration(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  const minuteLabel = minutes === 1 ? "minute" : "minutes";
  const secondLabel = secs === 1 ? "second" : "seconds";
  return `${minutes} ${minuteLabel} ${secs} ${secondLabel}`;
}

export function spokenRange(positionSec: number, durationSec: number) {
  return `${spokenDuration(positionSec)} of ${spokenDuration(durationSec)}`;
}
