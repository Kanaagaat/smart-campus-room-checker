export type Equipment = "Projector" | "Whiteboard" | "Video conferencing" | "Computers";

export interface Room {
  id: string;
  name: string;
  building: string;
  capacity: number;
  equipment: Equipment[];
  blocked: boolean;
}

export interface Booking {
  id: string;
  roomId: string;
  start: number; // minutes from midnight
  end: number;   // minutes from midnight
  bookedBy: string;
}

export type Decision = "available" | "unavailable";

export interface CheckResult {
  decision: Decision;
  reasons: string[];
}

/** Machine-readable cause of a rule failure; the text for the user stays in Violation.message. */
export type ViolationCode =
  | "invalid_time"
  | "past_time"
  | "duration_exceeded"
  | "blocked"
  | "overlap";

export interface Violation {
  code: ViolationCode;
  message: string;
}
