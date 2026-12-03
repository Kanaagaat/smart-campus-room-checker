import { useEffect, useMemo, useState } from "react";
import { Building2 } from "lucide-react";
import type { Equipment } from "./types";
import { rooms as sampleRooms, bookings as sampleBookings } from "./data/campus";
import { findViolations, getRoomBookings, toCheckResult } from "./lib/availability";
import { labelToMinutes } from "./lib/time";
import { filterRooms } from "./lib/roomFilters";
import RoomFilters from "./components/RoomFilters";
import RoomList from "./components/RoomList";
import BookingForm from "./components/BookingForm";
import Timeline from "./components/Timeline";
import FreeSlots from "./components/FreeSlots";
import ResultBanner from "./components/ResultBanner";
import ExplainPanel from "./components/ExplainPanel";
import { primaryReasonCode, type ExplainInput } from "./lib/explain";

const DEFAULT_FORM = {
  attendees: 1,
  roomId: sampleRooms[0].id,
  startLabel: "10:00",
  endLabel: "11:00",
  /** Simulated "current time" in minutes from midnight (09:00). */
  currentTime: 9 * 60,
};

export default function App() {
  const [attendees, setAttendees] = useState(DEFAULT_FORM.attendees);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [roomId, setRoomId] = useState(DEFAULT_FORM.roomId);
  const [startLabel, setStartLabel] = useState(DEFAULT_FORM.startLabel);
  const [endLabel, setEndLabel] = useState(DEFAULT_FORM.endLabel);
  const [currentTime, setCurrentTime] = useState(DEFAULT_FORM.currentTime);
  const [checked, setChecked] = useState(false);

  const filteredRooms = useMemo(
    () => filterRooms(sampleRooms, { attendees, equipment }),
    [attendees, equipment]
  );

  const selectedRoom =
    filteredRooms.find((r) => r.id === roomId) ?? filteredRooms[0] ?? null;

  // Keep the stored selection equal to the room that is shown. Without this, a filter that hides
  // the selected room shows the first room while roomId still names the hidden one, and widening
  // the filter later silently switches back to it (RR-01).
  useEffect(() => {
    if (selectedRoom && selectedRoom.id !== roomId) setRoomId(selectedRoom.id);
  }, [selectedRoom, roomId]);

  const roomBookings = selectedRoom ? getRoomBookings(sampleBookings, selectedRoom.id) : [];

  const candidateStart = useMemo(() => labelToMinutes(startLabel), [startLabel]);
  const candidateEnd = useMemo(() => labelToMinutes(endLabel), [endLabel]);

  const violations = useMemo(
    () =>
      checked && selectedRoom
        ? findViolations(
            candidateStart,
            candidateEnd,
            currentTime,
            selectedRoom,
            getRoomBookings(sampleBookings, selectedRoom.id)
          )
        : null,
    [checked, selectedRoom, candidateStart, candidateEnd, currentTime]
  );

  const result = useMemo(() => (violations ? toCheckResult(violations) : null), [violations]);

  const explainInput = useMemo<ExplainInput | null>(() => {
    if (!violations || !result || !selectedRoom) return null;
    return {
      roomLabel: selectedRoom.name,
      startLabel,
      endLabel,
      isAvailable: result.decision === "available",
      reasonCode: primaryReasonCode(violations),
    };
  }, [violations, result, selectedRoom, startLabel, endLabel]);

  const handleReset = () => {
    setAttendees(DEFAULT_FORM.attendees);
    setEquipment([]);
    setRoomId(DEFAULT_FORM.roomId);
    setStartLabel(DEFAULT_FORM.startLabel);
    setEndLabel(DEFAULT_FORM.endLabel);
    setCurrentTime(DEFAULT_FORM.currentTime);
    setChecked(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-sky-50 to-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800 sm:text-xl">
              Smart Campus Room Availability
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Check whether a room is free before you request it.
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          {/* LEFT: Requirements and room selection */}
          <section className="space-y-5">
            <RoomFilters
              attendees={attendees}
              onAttendeesChange={setAttendees}
              equipment={equipment}
              onEquipmentChange={setEquipment}
            />
            <RoomList
              rooms={filteredRooms}
              selectedRoomId={selectedRoom?.id ?? null}
              onSelect={setRoomId}
            />
          </section>

          {/* RIGHT: Form + result */}
          <section className="space-y-5">
            <BookingForm
              startLabel={startLabel}
              endLabel={endLabel}
              currentTime={currentTime}
              canCheck={selectedRoom !== null}
              onStartChange={(value) => {
                setStartLabel(value);
                setChecked(false);
              }}
              onEndChange={(value) => {
                setEndLabel(value);
                setChecked(false);
              }}
              onCurrentTimeChange={(value) => {
                setCurrentTime(value);
                setChecked(false);
              }}
              onCheck={() => setChecked(true)}
              onReset={handleReset}
            />

            {selectedRoom && (
              <>
                <Timeline
                  bookings={roomBookings}
                  candidateStart={candidateStart}
                  candidateEnd={candidateEnd}
                />

                <ResultBanner result={result} />

                <ExplainPanel input={explainInput} />

                {/* Below the result on purpose: the banner must stay visible right after Check (review on PR #7). */}
                <FreeSlots
                  room={selectedRoom}
                  bookings={roomBookings}
                  currentTime={currentTime}
                  onPick={(start, end) => {
                    setStartLabel(start);
                    setEndLabel(end);
                    setChecked(false);
                  }}
                />

                <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-sm">
                  <p>
                    <span className="font-semibold text-slate-700">Selected:</span>{" "}
                    {selectedRoom.name} ({selectedRoom.id}) — {selectedRoom.building},
                    capacity {selectedRoom.capacity}
                  </p>
                </div>
              </>
            )}
          </section>
        </div>
      </main>

      <footer className="mx-auto max-w-5xl px-4 pb-8 text-center text-xs text-slate-400 sm:px-6">
        Fictional sample data for demonstration only.
      </footer>
    </div>
  );
}
