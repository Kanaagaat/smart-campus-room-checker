import type { Equipment, Room } from "../types";

export const EQUIPMENT_OPTIONS: Equipment[] = ["Projector", "Whiteboard", "Video conferencing", "Computers"];

export interface RoomFilterCriteria {
  attendees: number;
  equipment: Equipment[];
}

export function filterRooms(rooms: Room[], { attendees, equipment }: RoomFilterCriteria): Room[] {
  return rooms.filter(
    (room) =>
      room.capacity >= attendees &&
      equipment.every((item) => room.equipment.includes(item))
  );
}
