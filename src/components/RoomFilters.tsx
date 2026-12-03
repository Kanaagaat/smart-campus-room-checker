import { SlidersHorizontal } from "lucide-react";
import type { Equipment } from "../types";
import { EQUIPMENT_OPTIONS } from "../lib/roomFilters";

interface Props {
  attendees: number;
  onAttendeesChange: (attendees: number) => void;
  equipment: Equipment[];
  onEquipmentChange: (equipment: Equipment[]) => void;
}

export default function RoomFilters({
  attendees,
  onAttendeesChange,
  equipment,
  onEquipmentChange,
}: Props) {
  const toggleEquipment = (item: Equipment) => {
    onEquipmentChange(
      equipment.includes(item)
        ? equipment.filter((e) => e !== item)
        : [...equipment, item]
    );
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-600">
        <SlidersHorizontal className="h-4 w-4" /> Requirements
      </h2>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-slate-600">Attendees</span>
        <input
          type="number"
          min={1}
          value={attendees}
          onChange={(e) => {
            const next = Math.floor(Number(e.target.value));
            onAttendeesChange(Number.isFinite(next) && next >= 1 ? next : 1);
          }}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
        />
      </label>

      <fieldset className="mt-4">
        <legend className="mb-2 text-xs font-medium text-slate-600">Equipment needed</legend>
        <div className="grid grid-cols-2 gap-2">
          {EQUIPMENT_OPTIONS.map((item) => (
            <label key={item} className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={equipment.includes(item)}
                onChange={() => toggleEquipment(item)}
                className="h-4 w-4 accent-sky-600"
              />
              {item}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
