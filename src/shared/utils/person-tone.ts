import { softTone } from "./tone";

/**
 * A person's colour for their initials: the same person always gets the
 * same one, anywhere (deal cards, a deal's people, Follow-ups, the
 * account menu, booking resources, loyalty), so a board or list of owners
 * can be read at a glance. Keyed by name, which every one of those places
 * has.
 */
export function personTone(name: string | null | undefined): string {
  return softTone(name);
}
