import React, { useEffect, useMemo, useState } from "react";
import { BarbershopStorage } from "@/services/barbershopStorage";
import { Clock, Sun, Sunset, Moon, AlertCircle } from "lucide-react";

interface DateTimeSelectorProps {
  selectedDate: string; // YYYY-MM-DD
  selectedTime: string; // HH:mm
  selectedBarberId: string;
  onSelectDate: (date: string) => void;
  onSelectTime: (time: string) => void;
}

export const DateTimeSelector: React.FC<DateTimeSelectorProps> = ({
  selectedDate,
  selectedTime,
  selectedBarberId,
  onSelectDate,
  onSelectTime,
}) => {
  const [timeSlots, setTimeSlots] = useState<{ time: string; available: boolean; reason?: string }[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");

  // Generate next 14 available dates
  const nextDays = useMemo(() => {
    const days: {
      dateStr: string;
      dayOfWeek: string;
      dayNumber: string;
      month: string;
      isToday: boolean;
      isTomorrow: boolean;
      isClosed: boolean;
    }[] = [];

    const weekDaysMap = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const monthsMap = [
      "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", 
      "Jul", "Ago", "Set", "Out", "Nov", "Dez"
    ];

    const now = new Date();

    for (let i = 0; i < 14; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);

      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const dateStr = `${year}-${month}-${day}`;

      const dayOfWeekIdx = d.getDay();
      const isClosed = dayOfWeekIdx === 0; // Fechado aos domingos

      days.push({
        dateStr,
        dayOfWeek: weekDaysMap[dayOfWeekIdx],
        dayNumber: String(d.getDate()),
        month: monthsMap[d.getMonth()],
        isToday: i === 0,
        isTomorrow: i === 1,
        isClosed,
      });
    }

    return days;
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoadingSlots(true);
    setAvailabilityError("");
    BarbershopStorage.getAvailableTimes(selectedDate, selectedBarberId)
      .then((slots) => {
        if (active) setTimeSlots(slots);
      })
      .catch((error: unknown) => {
        if (active) {
          setTimeSlots([]);
          setAvailabilityError(BarbershopStorage.getErrorMessage(error));
        }
      })
      .finally(() => {
        if (active) setIsLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDate, selectedBarberId]);

  // Group into morning (before 12:00), afternoon (12:00 to 17:00), night (17:00+)
  const morningSlots = timeSlots.filter((s) => {
    const hour = parseInt(s.time.split(":")[0], 10);
    return hour < 12;
  });

  const afternoonSlots = timeSlots.filter((s) => {
    const hour = parseInt(s.time.split(":")[0], 10);
    return hour >= 12 && hour < 17;
  });

  const eveningSlots = timeSlots.filter((s) => {
    const hour = parseInt(s.time.split(":")[0], 10);
    return hour >= 17;
  });

  const currentSelectedDay = nextDays.find((d) => d.dateStr === selectedDate);

  return (
    <div className="space-y-6">
      {/* Date Carousel */}
      <div>
        <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
          1. Escolha o Dia
        </label>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {nextDays.map((day) => {
            const isSelected = selectedDate === day.dateStr;
            return (
              <button
                key={day.dateStr}
                type="button"
                disabled={day.isClosed}
                onClick={() => {
                  onSelectDate(day.dateStr);
                  // Reset time if selected time is not valid
                  onSelectTime("");
                }}
                className={`flex flex-col items-center justify-center min-w-[70px] py-3 px-2 rounded-xl border transition-all text-center ${
                  day.isClosed
                    ? "opacity-35 cursor-not-allowed bg-zinc-50 border-zinc-200"
                    : isSelected
                    ? "bg-zinc-950 text-white border-zinc-950 shadow-md ring-1 ring-zinc-950"
                    : "bg-white border-zinc-200/90 text-zinc-800 hover:border-zinc-400 hover:bg-zinc-50 shadow-xs"
                }`}
              >
                <span
                  className={`text-[10px] uppercase font-bold tracking-wider ${
                    isSelected ? "text-amber-400" : day.isClosed ? "text-zinc-400" : "text-zinc-500"
                  }`}
                >
                  {day.isToday ? "Hoje" : day.isTomorrow ? "Amanhã" : day.dayOfWeek}
                </span>
                <span className="text-lg font-bold my-0.5 leading-none">
                  {day.dayNumber}
                </span>
                <span
                  className={`text-[10px] ${
                    isSelected ? "text-zinc-400" : "text-zinc-400"
                  }`}
                >
                  {day.month}
                </span>
                {day.isClosed && (
                  <span className="text-[9px] text-zinc-400 mt-1">Fechado</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Time Picker */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider">
            2. Horários Disponíveis
          </label>
          {isLoadingSlots && <span className="text-xs text-zinc-400">Carregando...</span>}
          <div className="flex items-center gap-3 text-xs text-zinc-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Livre
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-zinc-300"></span> Ocupado
            </span>
          </div>
        </div>

        {availabilityError && (
          <p role="alert" className="mb-3 text-xs text-rose-600">{availabilityError}</p>
        )}

        {currentSelectedDay?.isClosed ? (
          <div className="p-6 rounded-xl border border-dashed border-zinc-200 bg-zinc-50 text-center">
            <AlertCircle className="w-6 h-6 text-zinc-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-zinc-700">
              Barbearia fechada neste dia
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">
              Por favor, selecione outra data de segunda a sábado.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Morning */}
            {morningSlots.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 mb-2">
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  <span>Manhã</span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {morningSlots.map((slot) => {
                    const isSelected = selectedTime === slot.time;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        title={slot.reason}
                        onClick={() => onSelectTime(slot.time)}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 ${
                          !slot.available
                            ? "bg-zinc-100/70 text-zinc-400 border-zinc-200/50 line-through cursor-not-allowed"
                            : isSelected
                            ? "bg-zinc-950 text-white border-zinc-950 shadow-sm"
                            : "bg-white text-zinc-800 border-zinc-200 hover:border-zinc-900 hover:bg-zinc-50"
                        }`}
                      >
                        <Clock className="w-3 h-3 opacity-60" />
                        <span>{slot.time}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Afternoon */}
            {afternoonSlots.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 mb-2">
                  <Sunset className="w-3.5 h-3.5 text-amber-600" />
                  <span>Tarde</span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {afternoonSlots.map((slot) => {
                    const isSelected = selectedTime === slot.time;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        title={slot.reason}
                        onClick={() => onSelectTime(slot.time)}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 ${
                          !slot.available
                            ? "bg-zinc-100/70 text-zinc-400 border-zinc-200/50 line-through cursor-not-allowed"
                            : isSelected
                            ? "bg-zinc-950 text-white border-zinc-950 shadow-sm"
                            : "bg-white text-zinc-800 border-zinc-200 hover:border-zinc-900 hover:bg-zinc-50"
                        }`}
                      >
                        <Clock className="w-3 h-3 opacity-60" />
                        <span>{slot.time}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Evening */}
            {eveningSlots.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 mb-2">
                  <Moon className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Noite</span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {eveningSlots.map((slot) => {
                    const isSelected = selectedTime === slot.time;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        title={slot.reason}
                        onClick={() => onSelectTime(slot.time)}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 ${
                          !slot.available
                            ? "bg-zinc-100/70 text-zinc-400 border-zinc-200/50 line-through cursor-not-allowed"
                            : isSelected
                            ? "bg-zinc-950 text-white border-zinc-950 shadow-sm"
                            : "bg-white text-zinc-800 border-zinc-200 hover:border-zinc-900 hover:bg-zinc-50"
                        }`}
                      >
                        <Clock className="w-3 h-3 opacity-60" />
                        <span>{slot.time}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
