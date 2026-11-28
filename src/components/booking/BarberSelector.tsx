import React from "react";
import { Barber } from "@/types/barbershop";
import { Star, Check, Sparkles, UserCheck } from "lucide-react";

interface BarberSelectorProps {
  barbers: Barber[];
  selectedBarberId: string;
  onSelectBarber: (barberId: string) => void;
}

export const BarberSelector: React.FC<BarberSelectorProps> = ({
  barbers,
  selectedBarberId,
  onSelectBarber,
}) => {
  const isAnySelected = selectedBarberId === "any";

  return (
    <div className="space-y-3">
      {/* Option: Any Available Barber */}
      <div
        onClick={() => onSelectBarber("any")}
        className={`group p-4 rounded-xl border cursor-pointer transition-all ${
          isAnySelected
            ? "border-zinc-900 bg-zinc-950 text-white shadow-md ring-1 ring-zinc-900"
            : "border-zinc-200/90 bg-white hover:border-zinc-400 hover:bg-zinc-50/60 text-zinc-900 shadow-sm"
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center border font-bold text-sm shrink-0 transition-colors ${
                isAnySelected
                  ? "bg-zinc-800 border-zinc-700 text-white"
                  : "bg-zinc-100 border-zinc-200 text-zinc-700 group-hover:bg-zinc-200"
              }`}
            >
              <UserCheck className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-sm sm:text-base leading-tight">
                  Primeiro Barbeiro Disponível
                </h4>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    isAnySelected
                      ? "bg-zinc-800 text-amber-300 border border-zinc-700"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  }`}
                >
                  <Sparkles className="w-2.5 h-2.5 inline mr-1" />
                  Mais Rápido
                </span>
              </div>
              <p
                className={`text-xs mt-0.5 ${
                  isAnySelected ? "text-zinc-300" : "text-zinc-500"
                }`}
              >
                Atendimento com qualquer um dos nossos barbeiros certificados de acordo com seu horário preferido.
              </p>
            </div>
          </div>

          <div
            className={`w-6 h-6 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
              isAnySelected
                ? "bg-white text-zinc-950 border-white shadow-xs"
                : "border-zinc-300 text-transparent group-hover:border-zinc-400"
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </div>
        </div>
      </div>

      {/* Specific Barbers Grid */}
            <div className="grid grid-cols-1 gap-3">
              {barbers.map((barber) => {
          const isSelected = selectedBarberId === barber.id;
          return (
            <div
              key={barber.id}
              onClick={() => onSelectBarber(barber.id)}
              className={`group p-4 rounded-xl border cursor-pointer text-left transition-all ${
                isSelected
                  ? "border-zinc-900 bg-zinc-950 text-white shadow-md ring-1 ring-zinc-900"
                  : "border-zinc-200/80 bg-white hover:border-zinc-400 hover:bg-zinc-50/60 text-zinc-900 shadow-sm"
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <img
                  src={barber.avatar}
                  alt={barber.name}
                  className="w-14 h-14 rounded-full object-cover border border-zinc-200/80 shadow-xs"
                />
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                    isSelected
                      ? "bg-white text-zinc-950 border-white shadow-xs"
                      : "border-zinc-300 text-transparent group-hover:border-zinc-400"
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-sm leading-tight">
                  {barber.name}
                </h4>
                <p
                  className={`text-xs font-medium mt-0.5 ${
                    isSelected ? "text-zinc-300" : "text-zinc-600"
                  }`}
                >
                  {barber.role}
                </p>
                <p
                  className={`text-[11px] mt-1 line-clamp-1 ${
                    isSelected ? "text-zinc-400" : "text-zinc-500"
                  }`}
                >
                  {barber.specialty}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t flex items-center justify-between border-dashed border-zinc-200/50 dark:border-zinc-800">
                <div className="flex items-center text-xs font-semibold text-amber-500">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 mr-1" />
                  <span>{barber.rating.toFixed(2)}</span>
                </div>
                <span
                  className={`text-[11px] ${
                    isSelected ? "text-zinc-400" : "text-zinc-400"
                  }`}
                >
                  {barber.reviewCount} avaliações
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
