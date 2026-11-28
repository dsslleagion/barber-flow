import React, { useState } from "react";
import { ServiceItem } from "@/types/barbershop";
import { Badge } from "@/components/ui/badge";
import { Clock, Check, Sparkles } from "lucide-react";

interface ServiceSelectorProps {
  services: ServiceItem[];
  selectedServiceId: string;
  onSelectService: (service: ServiceItem) => void;
}

export const ServiceSelector: React.FC<ServiceSelectorProps> = ({
  services,
  selectedServiceId,
  onSelectService,
}) => {
  const [filterCategory, setFilterCategory] = useState<string>("all");

  const categories = [
    { id: "all", label: "Todos os Serviços" },
    { id: "combo", label: "Combos" },
    { id: "corte", label: "Cabelo" },
    { id: "barba", label: "Barba" },
    { id: "tratamento", label: "Tratamentos" },
  ];

  const filteredServices = services.filter((s) => {
    if (filterCategory === "all") return true;
    return s.category === filterCategory;
  });

  return (
    <div className="space-y-4">
      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setFilterCategory(cat.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              filterCategory === cat.id
                ? "bg-zinc-900 text-white shadow-sm"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Services List */}
      <div className="grid grid-cols-1 gap-3">
        {filteredServices.map((service) => {
          const isSelected = selectedServiceId === service.id;
          return (
            <div
              key={service.id}
              onClick={() => onSelectService(service)}
              className={`group relative p-4 rounded-xl border text-left cursor-pointer transition-all ${
                isSelected
                  ? "border-zinc-900 bg-zinc-950 text-white shadow-md ring-1 ring-zinc-900"
                  : "border-zinc-200/80 bg-white hover:border-zinc-400 hover:bg-zinc-50/60 text-zinc-900 shadow-sm"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 pr-6 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-base leading-tight tracking-tight">
                      {service.name}
                    </span>
                    {service.popular && (
                      <Badge
                        variant="secondary"
                        className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
                          isSelected
                            ? "bg-zinc-800 text-zinc-200 border-zinc-700"
                            : "bg-amber-100 text-amber-900 border-amber-200"
                        }`}
                      >
                        <Sparkles className="w-2.5 h-2.5 mr-1 text-amber-500" />
                        Mais Pedido
                      </Badge>
                    )}
                  </div>
                  <p
                    className={`text-xs leading-relaxed line-clamp-2 ${
                      isSelected ? "text-zinc-300" : "text-zinc-500"
                    }`}
                  >
                    {service.description}
                  </p>
                </div>

                {/* Selection Circle */}
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center border transition-colors shrink-0 ${
                    isSelected
                      ? "bg-white text-zinc-950 border-white shadow-xs"
                      : "border-zinc-300 text-transparent group-hover:border-zinc-400"
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
              </div>

              {/* Price and Duration */}
              <div className="mt-4 pt-3 border-t flex items-center justify-between border-dashed border-zinc-200/50 dark:border-zinc-800">
                <div
                  className={`flex items-center text-xs font-medium ${
                    isSelected ? "text-zinc-400" : "text-zinc-500"
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 mr-1.5 opacity-70" />
                  <span>{service.durationMinutes} min</span>
                </div>
                <div className="text-right">
                  <span
                    className={`text-lg font-bold tracking-tight ${
                      isSelected ? "text-white" : "text-zinc-950"
                    }`}
                  >
                    R$ {service.price.toFixed(2).replace(".", ",")}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};