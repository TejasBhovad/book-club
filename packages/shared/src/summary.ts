const MARKER = /^(?:[-*•]|\d+[.)])\s+/;
/** The optional discussion question the prompt asks for. Some models forget its "- " marker. */
const CLUB_QUESTION = /^to raise at club\s*:/i;

/**
 * Turn model text into at most five bullets. Markers (`-`, `*`, `1.`) and markdown bold are stripped.
 * When the text has bullet lines, any line without a marker before the first bullet is a preamble and
 * is dropped; one after a bullet is treated as that bullet wrapping onto a new line.
 */
export function bulletsFromSummary(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const hasMarkers = lines.some((line) => MARKER.test(line));
  if (hasMarkers) {
    const bullets: string[] = [];
    for (const line of lines) {
      if (MARKER.test(line)) bullets.push(clean(line.replace(MARKER, "")));
      else if (CLUB_QUESTION.test(clean(line))) bullets.push(clean(line));
      else if (bullets.length > 0) bullets[bullets.length - 1] = `${bullets[bullets.length - 1]} ${clean(line)}`;
    }
    return bullets.filter((line) => line.length > 0).slice(0, 5);
  }

  if (lines.length > 1) return lines.map(clean).filter(Boolean).slice(0, 5);

  return text
    .split(/(?<=[.!?])\s+/)
    .map(clean)
    .filter((line) => line.length > 0)
    .slice(0, 5);
}

function clean(line: string) {
  return line
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    // The prompt marks untimed notes "[no time]"; models sometimes echo it back.
    .replace(/\s*[([]no time[)\]]/gi, "")
    .trim();
}

/** Split the "To raise at club:" lead from a bullet, so the UI can style the question differently. */
export function clubQuestion(bullet: string) {
  const match = bullet.match(/^to raise at club\s*:\s*/i);
  return match ? bullet.slice(match[0].length) : null;
}

/** Bullets in progress while text is still streaming; the last one may be half-written. */
export function partialBullets(text: string) {
  if (!text.trim()) return [];
  return bulletsFromSummary(text.endsWith("\n") ? text : `${text}\n`);
}

/**
 * Match a cited video time inside a bullet: `(03:12)`, `[03:12]`, a range `(00:03–00:04)` or a list
 * `(00:03, 01:10)`. Group 1 holds the times; pick them out with `TIME_IN_CITE`.
 */
export const CITED_TIME = /[([]\s*(\d{1,3}:\d{2}(?:\s*(?:[-–—]|,|and|to)\s*\d{1,3}:\d{2})*)\s*[)\]]/g;
export const TIME_IN_CITE = /(\d{1,3}):(\d{2})/g;
