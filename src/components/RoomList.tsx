import { DoorOpen, SearchX } from "lucide-react";
import type { Room } from "../types";
import RoomCard from "./RoomCard";

interface Props {
  rooms: Room[];
  selectedRoomId: string | null;
  onSelect: (roomId: string) => void;
}

export default function RoomList({ rooms, selectedRoomId, onSelect }: Props) {
  return (
    <div>
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-600">
        <DoorOpen className="h-4 w-4" /> Select a Room
      </h2>

      {rooms.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
          <SearchX className="h-6 w-6 text-slate-400" />
          <p className="text-sm text-slate-600">
            No rooms match your requirements. Try fewer attendees or less equipment.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {rooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              selected={room.id === selectedRoomId}
              onSelect={() => onSelect(room.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
