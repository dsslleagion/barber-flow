import React, { useState, useEffect } from "react";
import { BarbershopStorage } from "@/services/barbershopStorage";
import { Appointment, CustomerLoyalty } from "@/types/barbershop";
import { normalizeWhatsAppPhone } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Award, 
  Search, 
  Calendar, 
  Clock, 
  User, 
  Scissors, 
  Sparkles, 
  CheckCircle2, 
  XCircle, 
  RotateCcw,
  Gift,
  HelpCircle,
  ExternalLink
} from "lucide-react";
import { toast } from "sonner";

interface LoyaltyHistoryViewProps {
  initialPhone?: string;
  companyPhone: string;
  onBookAgain: () => void;
}

export const LoyaltyHistoryView: React.FC<LoyaltyHistoryViewProps> = ({
  initialPhone = "",
  companyPhone,
  onBookAgain,
}) => {
  const [phoneInput, setPhoneInput] = useState<string>(
    initialPhone || BarbershopStorage.getLastUsedPhone() || ""
  );
  const [confirmationCode, setConfirmationCode] = useState("");
  const [searchedPhone, setSearchedPhone] = useState<string>("");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loyalty, setLoyalty] = useState<CustomerLoyalty | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const companyWhatsAppPhone = normalizeWhatsAppPhone(companyPhone);

  const fetchHistory = async (phone: string, code: string) => {
    const clean = phone.replace(/\D/g, "");
    if (!clean || !code.trim()) return;

    setIsLoading(true);
    setAppointments([]);
    setLoyalty(null);
    setSearchedPhone("");
    try {
      const data = await BarbershopStorage.getCustomerHistory(phone, code);
      setAppointments(data.appointments);
      setLoyalty(data.loyalty);
      setSearchedPhone(phone);
    } catch (error) {
      toast.error(BarbershopStorage.getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (initialPhone) {
      setPhoneInput(initialPhone);
    } else {
      const last = BarbershopStorage.getLastUsedPhone();
      if (last) setPhoneInput(last);
    }
  }, [initialPhone]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneInput.trim()) {
      toast.error("Por favor, digite seu número de WhatsApp.");
      return;
    }
    if (!confirmationCode.trim()) {
      toast.error("Digite o código de confirmação de um agendamento.");
      return;
    }
    void fetchHistory(phoneInput, confirmationCode);
  };

  const handleCancelAppointment = async (id: string) => {
    if (window.confirm("Deseja realmente cancelar este agendamento?")) {
      try {
        await BarbershopStorage.cancelCustomerAppointment(id, searchedPhone, confirmationCode);
        toast.info("Agendamento cancelado com sucesso.");
        if (searchedPhone) await fetchHistory(searchedPhone, confirmationCode);
      } catch (error) {
        toast.error(BarbershopStorage.getErrorMessage(error));
      }
    }
  };

  // Stamp calculation (target: 8 cuts = 1 free cut)
  const TARGET_STAMPS = 8;
  const currentStamps = loyalty ? loyalty.completedAppointmentsCount % TARGET_STAMPS : 0;
  const freeCutsAvailable = loyalty ? Math.floor(loyalty.completedAppointmentsCount / TARGET_STAMPS) : 0;

  // Active appointments vs history
  const activeAppointments = appointments.filter((apt) => apt.status === "confirmed");
  const pastAppointments = appointments.filter((apt) => apt.status !== "confirmed");

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Search Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 p-5 sm:p-6 shadow-sm">
        <div className="max-w-xl">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Área do Cliente
          </span>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-white mt-1">
            Consulte seus Agendamentos & Cartão Fidelidade
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Digite seu WhatsApp e o código de confirmação de um agendamento para consultar seu histórico com segurança.
          </p>
        </div>

        <form onSubmit={handleSearch} className="mt-4 flex flex-col sm:flex-row gap-2 max-w-2xl">
          <div className="relative flex-1">
            <Input
              type="text"
              placeholder="(11) 99999-9999"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-xs sm:text-sm"
            />
          </div>
          <Input
            type="text"
            placeholder="Código (ex.: BF-AB12CD34EF56)"
            value={confirmationCode}
            onChange={(e) => setConfirmationCode(e.target.value)}
            className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-xs sm:text-sm sm:max-w-[220px]"
          />
          <Button
            type="submit"
            disabled={isLoading}
            className="bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 text-xs font-semibold px-5"
          >
            <Search className="w-3.5 h-3.5 mr-1.5" />
            {isLoading ? "Consultando..." : "Consultar"}
          </Button>
        </form>
      </div>

      {searchedPhone && (
        <div className="space-y-6">
          {/* Digital Loyalty Card */}
          <div className="relative overflow-hidden bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 text-white rounded-2xl p-6 sm:p-8 shadow-xl border border-zinc-800">
            {/* Background subtle watermark icon */}
            <div className="absolute right-4 -bottom-6 opacity-5 pointer-events-none">
              <Scissors className="w-64 h-64 text-white" />
            </div>

            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-zinc-800">
              <div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5">
                    <Sparkles className="w-3 h-3 mr-1" />
                    BarberFlow Club VIP
                  </Badge>
                  <span className="text-xs text-zinc-400">
                    A cada 8 cortes, 1 é por nossa conta
                  </span>
                </div>
                <h3 className="text-2xl font-bold tracking-tight text-white mt-2">
                  {loyalty?.customerName || "Cliente BarberFlow"}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  WhatsApp: {searchedPhone}
                </p>
              </div>

              {/* Free cut badge / status */}
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3.5 text-center w-full sm:min-w-[160px]">
                <div className="flex items-center justify-center gap-1.5 text-amber-400 text-xs font-semibold mb-1">
                  <Gift className="w-4 h-4" />
                  <span>Cortes Grátis</span>
                </div>
                <span className="text-2xl font-bold tracking-tight text-white">
                  {freeCutsAvailable}
                </span>
                <p className="text-[10px] text-zinc-400 mt-0.5">
                  {freeCutsAvailable > 0
                    ? "Disponível para resgate no local!"
                    : "Acumule 8 selos para liberar"}
                </p>
              </div>
            </div>

            {/* Stamp Grid */}
            <div className="relative z-10 mt-6">
              <div className="flex items-center justify-between mb-3 text-xs">
                <span className="font-semibold text-zinc-300">
                  Progresso do Cartão Fidelidade
                </span>
                <span className="text-zinc-400 font-medium">
                  {currentStamps} de {TARGET_STAMPS} selos completados
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Array.from({ length: TARGET_STAMPS }).map((_, index) => {
                  const isFilled = index < currentStamps;
                  const isReward = index === TARGET_STAMPS - 1;

                  return (
                    <div
                      key={index}
                      className={`h-12 rounded-xl flex flex-col items-center justify-center border transition-all ${
                        isFilled
                          ? "bg-amber-500 text-zinc-950 border-amber-400 shadow-md font-bold scale-[1.02]"
                          : isReward
                          ? "bg-zinc-900/90 border-amber-500/40 text-amber-400/70 border-dashed"
                          : "bg-zinc-900/50 border-zinc-800 text-zinc-600"
                      }`}
                    >
                      {isFilled ? (
                        <>
                          <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
                          <span className="text-[10px] mt-0.5 font-bold">
                            {index + 1}º Corte
                          </span>
                        </>
                      ) : isReward ? (
                        <>
                          <Gift className="w-5 h-5 text-amber-400 animate-pulse" />
                          <span className="text-[9px] mt-0.5 font-bold text-amber-300">
                            GRÁTIS
                          </span>
                        </>
                      ) : (
                        <>
                          <Scissors className="w-4 h-4 opacity-40" />
                          <span className="text-[9px] mt-0.5 opacity-60">
                            {index + 1}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-zinc-400">
                <p>
                  {currentStamps === 0 && appointments.length === 0
                    ? "Faça seu primeiro agendamento para começar a preencher sua cartela."
                    : currentStamps === 0 && freeCutsAvailable > 0
                    ? "Parabéns! Você tem um corte gratuito disponível para uso."
                    : `Faltam apenas ${TARGET_STAMPS - currentStamps} corte(s) para você ganhar seu corte gratuito!`}
                </p>
                <span className="text-[11px] text-zinc-500 flex items-center gap-1">
                  <HelpCircle className="w-3 h-3" /> Selos computados após conclusão do atendimento.
                </span>
              </div>
            </div>
          </div>

          {/* Active Appointments */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <span>Próximos Agendamentos</span>
                <Badge variant="outline" className="text-xs">
                  {activeAppointments.length}
                </Badge>
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={onBookAgain}
                className="text-xs h-8 border-zinc-200 dark:border-zinc-800"
              >
                <Scissors className="w-3 h-3 mr-1.5" />
                Novo Agendamento
              </Button>
            </div>

            {activeAppointments.length === 0 ? (
              <div className="bg-white dark:bg-zinc-900 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl p-8 text-center space-y-3">
                <Calendar className="w-8 h-8 text-zinc-400 mx-auto" />
                <div>
                  <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                    Nenhum agendamento ativo no momento
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Que tal garantir seu próximo corte de cabelo ou barba hoje mesmo?
                  </p>
                </div>
                <Button
                  onClick={onBookAgain}
                  size="sm"
                  className="bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold"
                >
                  Agendar Agora
                </Button>
              </div>
            ) : (
                          <div className="grid grid-cols-1 gap-3">
                            {activeAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-xl p-5 shadow-xs space-y-3"
                  >
                    <div className="flex items-center justify-between border-b pb-2 border-zinc-100 dark:border-zinc-800">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded text-zinc-700 dark:text-zinc-300">
                          {apt.code}
                        </span>
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                          Confirmado
                        </Badge>
                      </div>
                      <span className="text-xs font-bold text-zinc-900 dark:text-white">
                        R$ {apt.servicePrice.toFixed(2).replace(".", ",")}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="font-semibold text-sm text-zinc-900 dark:text-white">
                        {apt.serviceName}
                      </div>
                      <div className="flex items-center text-zinc-600 dark:text-zinc-400 gap-1.5">
                        <User className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Profissional: <strong>{apt.barberName}</strong></span>
                      </div>
                      <div className="flex items-center text-zinc-600 dark:text-zinc-400 gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Data: <strong>{apt.date.split("-").reverse().join("/")}</strong></span>
                      </div>
                      <div className="flex items-center text-zinc-600 dark:text-zinc-400 gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Horário: <strong>{apt.time}h</strong> ({apt.serviceDuration} min)</span>
                      </div>
                      {apt.notes && (
                        <p className="text-[11px] text-zinc-500 italic pt-1">
                          "{apt.notes}"
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                      {companyWhatsAppPhone && (
                        <a
                          href={`https://wa.me/${companyWhatsAppPhone}?text=${encodeURIComponent(
                            `Olá! Gostaria de falar sobre meu agendamento ${apt.code} do dia ${apt.date.split("-").reverse().join("/")} às ${apt.time}h.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          WhatsApp Barbearia
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCancelAppointment(apt.id)}
                        className="text-xs text-rose-600 hover:text-rose-700 font-medium hover:underline"
                      >
                        Cancelar Horário
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Past Appointments History */}
          {pastAppointments.length > 0 && (
            <div className="space-y-3 pt-3">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <span>Histórico de Cortes Anteriores</span>
                <Badge variant="secondary" className="text-xs">
                  {pastAppointments.length}
                </Badge>
              </h3>

              <div className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-xl overflow-hidden divide-y divide-zinc-100 dark:divide-zinc-800">
                              {pastAppointments.map((apt) => (
                                <div key={apt.id} className="p-4 flex flex-col gap-2 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {apt.serviceName}
                        </span>
                        {apt.status === "completed" ? (
                          <Badge className="bg-zinc-100 text-zinc-800 border-zinc-200 text-[10px]">
                            <CheckCircle2 className="w-2.5 h-2.5 mr-1 text-emerald-600" />
                            Realizado
                          </Badge>
                        ) : (
                          <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-[10px]">
                            <XCircle className="w-2.5 h-2.5 mr-1" />
                            Cancelado
                          </Badge>
                        )}
                      </div>
                      <p className="text-zinc-500 mt-0.5">
                        Atendido por {apt.barberName} em {apt.date.split("-").reverse().join("/")} às {apt.time}h
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="font-bold text-zinc-800 dark:text-zinc-200">
                        R$ {apt.servicePrice.toFixed(2).replace(".", ",")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
