import type { Room, Booking } from "../types";

export const rooms: Room[] = [
  { id: "A101", name: "Lecture Hall A", building: "North Wing", capacity: 120, equipment: ["Projector", "Whiteboard", "Video conferencing"], blocked: false },
  { id: "B204", name: "Computer Lab", building: "Tech Block", capacity: 40, equipment: ["Projector", "Whiteboard", "Computers"], blocked: true },
  { id: "C310", name: "Study Room C", building: "Library", capacity: 12, equipment: ["Whiteboard"], blocked: false },
  { id: "D105", name: "Seminar Room", building: "South Wing", capacity: 25, equipment: ["Projector", "Whiteboard"], blocked: false },
  { id: "E220", name: "Media Studio", building: "Arts Center", capacity: 30, equipment: ["Projector", "Video conferencing"], blocked: false },
];

export const bookings: Booking[] = [
  { id: "bk1", roomId: "A101", start: 540, end: 600, bookedBy: "Dr. Chen" },
  { id: "bk2", roomId: "A101", start: 780, end: 840, bookedBy: "Prof. Lopez" },
  { id: "bk3", roomId: "C310", start: 600, end: 660, bookedBy: "Study Group J" },
  { id: "bk4", roomId: "C310", start: 900, end: 960, bookedBy: "Book Club" },
  { id: "bk5", roomId: "D105", start: 480, end: 540, bookedBy: "Admin Meeting" },
  { id: "bk6", roomId: "D105", start: 840, end: 900, bookedBy: "Dept. Review" },
  { id: "bk7", roomId: "E220", start: 660, end: 720, bookedBy: "Film Soc." },
  { id: "bk8", roomId: "E220", start: 1020, end: 1080, bookedBy: "Podcast Team" },
];
