import { Lock, Users, MapPin } from "lucide-react";
import type { Room } from "../types";

interface Props {
  room: Room;
  selected: boolean;
  onSelect: () => void;
}

export default function RoomCard({ room, selected, onSelect }: Props) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={[
        "relative w-full rounded-xl border p-4 text-left transition-all duration-200",
        "focus:outline-none focus:ring-2 focus:ring-sky-400",
        room.blocked
          ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-60"
          : selected
            ? "border-sky-500 bg-sky-50 shadow-sm ring-1 ring-sky-500"
            : "border-slate-200 bg-white hover:border-sky-300 hover:shadow-sm",
      ].join(" ")}
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">{room.name}</h3>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {room.building}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3" /> {room.capacity}
            </span>
          </div>
          <span className="mt-1 block text-xs text-slate-400">{room.equipment.join(", ")}</span>
        </div>
        {room.blocked && (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-600">
            <Lock className="h-3 w-3" /> Blocked
          </span>
        )}
        {!room.blocked && selected && (
          <span className="inline-flex items-center rounded-full bg-sky-500 px-2 py-0.5 text-xs font-medium text-white">
            Selected
          </span>
        )}
      </div>
    </button>
  );
}
