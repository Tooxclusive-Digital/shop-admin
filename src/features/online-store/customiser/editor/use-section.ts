/* eslint-disable @typescript-eslint/no-explicit-any */

export type SaveSections = (
  next: any[],
  opts?: { debounceMs?: number },
) => void;

/** The first homepage section of a type, and a way to change part of it. */
export function useSection(
  sections: any[],
  type: string,
  autosaveSections: SaveSections,
) {
  const idx = sections.findIndex((s) => s?.type === type);
  const section = idx >= 0 ? sections[idx] : null;
  const patch = (
    changes: Record<string, unknown>,
    opts?: { debounceMs?: number },
  ) =>
    autosaveSections(
      sections.map((s, i) => (i === idx ? { ...s, ...changes } : s)),
      opts,
    );
  return { section, patch };
}
