// Generic calendar event shape the Schedule grid renders — deliberately
// not tied to the Appointment type. Today every event comes from our own
// appointments table (source: "appointment"), but this is the seam for
// a future Google Calendar sync: an external busy-time event would map
// to the same shape (source: "google", no appointmentId) so the grid,
// day-cell rendering, and click-through logic don't need to change when
// that's added — only the hook that produces this list gains a second
// source to merge in.
export type ScheduleEventSource = "appointment" | "google";

export type ScheduleEvent = {
  id: string;
  source: ScheduleEventSource;
  title: string;
  startAt: string;
  endAt: string;
  status: string;
  appointmentId?: string; // present when source === "appointment"
};
