/** Put on something inside a row, so the row can be found when it goes. */
export const leavingRow = (key: string) => ({ "data-leaving-row": key });

const FADE_MS = 200;
const CLOSE_UP_MS = 220;
/** The list never refreshed: put the row back rather than hide it. */
const GIVE_UP_MS = 6000;

/**
 * Fades a deleted row out and closes the gap it leaves. Resolves when that
 * has played, which is when to refresh the list. The rows are let go the
 * moment the list redraws, so a table that reuses its row elements doesn't
 * keep a hidden one.
 */
export async function rowLeaves(key: string | undefined) {
  if (!key) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const marks = document.querySelectorAll(
    `[data-leaving-row="${CSS.escape(key)}"]`,
  );
  await Promise.all([...marks].map((mark) => leave(mark)));
}

async function leave(mark: Element) {
  const row = mark.closest("tr, li, [data-rows] > *");
  const list = row?.parentElement;
  // The phone's copy of a row on a desktop, or the other way round.
  if (!row || !list || !row.getClientRects().length) return;

  const played = [
    row.animate(
      { opacity: [1, 0] },
      { duration: FADE_MS, easing: "ease-out", fill: "forwards" },
    ),
  ];

  // In a grid the next one along isn't underneath, so it only fades.
  const next = row.nextElementSibling;
  if (next && getComputedStyle(list).display !== "grid") {
    const gap =
      next.getBoundingClientRect().top - row.getBoundingClientRect().top;
    for (let el: Element | null = next; el; el = el.nextElementSibling) {
      played.push(
        el.animate(
          { transform: ["translateY(0)", `translateY(${-gap}px)`] },
          {
            duration: CLOSE_UP_MS,
            delay: FADE_MS / 2,
            easing: "ease-in-out",
            fill: "forwards",
          },
        ),
      );
    }
  }

  const letGo = () => {
    redraw.disconnect();
    clearTimeout(giveUp);
    played.forEach((a) => a.cancel());
  };
  // Closing the box can redraw the cells with the same words in them. Only
  // a different set of rows, or another row in this one's place, counts.
  const words = row.textContent;
  const count = list.children.length;
  const redraw = new MutationObserver(() => {
    if (
      !row.isConnected ||
      row.textContent !== words ||
      list.children.length !== count
    ) {
      letGo();
    }
  });
  redraw.observe(list, { childList: true, subtree: true, characterData: true });
  const giveUp = setTimeout(letGo, GIVE_UP_MS);

  // Cancelled early if the list redraws first, which is fine.
  await Promise.allSettled(played.map((a) => a.finished));
}
