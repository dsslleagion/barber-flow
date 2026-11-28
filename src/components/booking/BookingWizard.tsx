import React, { useState } from "react";
import { ServiceItem, Barber, Appointment } from "@/types/barbershop";
import { BarbershopStorage } from "@/services/barbershopStorage";
import { ServiceSelector } from "./ServiceSelector";
import { BarberSelector } from "./BarberSelector";
import { DateTimeSelector } from "./DateTimeSelector";
import { BookingConfirmationDialog } from "./BookingConfirmationDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ArrowLeft, ArrowRight, Check, ShieldCheck, Sparkles, User, Phone, FileText } from "lucide-react";
import { toast } from "sonner";

interface BookingWizardProps {
  services: ServiceItem[];
  barbers: Barber[];
  companyPhone: string;
  onBookingSuccess?: (appointment: Appointment) => void;
  onNavigateToLoyalty: (phone: string) => void;
}

export const BookingWizard: React.FC<BookingWizardProps> = ({
  services,
  barbers,
  companyPhone,
  onBookingSuccess,
  onNavigateToLoyalty,
}) => {
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Form State - safely handle initial empty services
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(
    () => services[0] || null
  );
  const [selectedBarberId, setSelectedBarberId] = useState<string>("any");

  // Keep selectedService in sync if services array arrives later
  React.useEffect(() => {
    if (!selectedService && services.length > 0) {
      setSelectedService(services[0]);
    }
  }, [services, selectedService]);
  
  // Default to today
  const todayStr = new Date().toISOString().split("T")[0];
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedTime, setSelectedTime] = useState<string>("");

  // Customer info
  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>(BarbershopStorage.getLastUsedPhone() || "");
  const [notes, setNotes] = useState<string>("");

  // Confirmation modal state
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);
  const [isConfirmationOpen, setIsConfirmationOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Format phone (XX) XXXXX-XXXX
  const handlePhoneChange = (val: string) => {
    let digits = val.replace(/\D/g, "");
    if (digits.length > 11) digits = digits.slice(0, 11);

    let formatted = "";
    if (digits.length > 0) {
      formatted = `(${digits.slice(0, 2)}`;
      if (digits.length > 2) {
        formatted += `) ${digits.slice(2, 7)}`;
        if (digits.length > 7) {
          formatted += `-${digits.slice(7)}`;
        }
      }
    }
    setCustomerPhone(formatted);
  };

  const steps = [
    { number: 1, title: "Serviço" },
    { number: 2, title: "Profissional" },
    { number: 3, title: "Data & Hora" },
    { number: 4, title: "Confirmação" },
  ];

  const handleNext = () => {
    if (currentStep === 1) {
      if (!selectedService) {
        toast.error("Por favor, selecione um serviço.");
        return;
      }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(3);
    } else if (currentStep === 3) {
      if (!selectedTime) {
        toast.error("Por favor, selecione um horário disponível.");
        return;
      }
      setCurrentStep(4);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleConfirmBooking = async () => {
    if (!selectedService) {
      toast.error("Por favor, selecione um serviço.");
      return;
    }
    if (!customerName.trim()) {
      toast.error("Por favor, informe seu nome.");
      return;
    }
    const cleanDigits = customerPhone.replace(/\D/g, "");
    if (cleanDigits.length < 10) {
      toast.error("Por favor, informe um WhatsApp válido com DDD.");
      return;
    }
    if (!selectedTime) {
      toast.error("Por favor, escolha um horário.");
      return;
    }

    setIsSubmitting(true);
    try {
      const apt = await BarbershopStorage.saveAppointment({
        customerName,
        customerPhone,
        serviceId: selectedService.id,
        barberId: selectedBarberId,
        date: selectedDate,
        time: selectedTime,
        notes,
      });

      setConfirmedAppointment(apt);
      setIsConfirmationOpen(true);
      toast.success("Agendamento realizado com sucesso!");

      if (onBookingSuccess) {
        onBookingSuccess(apt);
      }

      // Reset step for next time
      setCurrentStep(1);
      setSelectedTime("");
    } catch (error) {
      toast.error(BarbershopStorage.getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Find selected barber object
  const selectedBarber = barbers.find((b) => b.id === selectedBarberId);

  return (
    <div className="w-full max-w-3xl mx-auto bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-sm p-4 sm:p-7">
      {/* Step Indicator Header */}
            <div className="mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    Passo {currentStep} de 4
                  </span>
                  <h3 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white mt-0.5">
                    {currentStep === 1 && "Escolha o Serviço Desejado"}
                    {currentStep === 2 && "Escolha seu Barbeiro"}
                    {currentStep === 3 && "Escolha a Melhor Data e Horário"}
                    {currentStep === 4 && "Finalize seu Agendamento"}
                  </h3>
                </div>
      
                <div className="hidden sm:flex items-center gap-1.5 text-xs text-zinc-500">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Sem necessidade de cadastro prévio</span>
                </div>
              </div>
      
              {/* Progress Bar */}
              <div className="grid grid-cols-4 gap-1 sm:gap-2">
                {steps.map((s) => {
                  const isCompleted = currentStep > s.number;
                  const isCurrent = currentStep === s.number;
                  return (
                    <div key={s.number} className="space-y-1">
                      <div
                        className={`h-1.5 rounded-full transition-all ${
                          isCompleted || isCurrent
                            ? "bg-zinc-900 dark:bg-zinc-100"
                            : "bg-zinc-100 dark:bg-zinc-800"
                        }`}
                      />
                      <span
                        className={`text-[9px] sm:text-[10px] font-medium truncate leading-tight ${
                          isCurrent
                            ? "text-zinc-900 dark:text-zinc-100 font-semibold"
                            : isCompleted
                            ? "text-zinc-600 dark:text-zinc-400"
                            : "text-zinc-400 dark:text-zinc-600"
                        }`}
                      >
                        {s.title}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

      {/* Step Content */}
      <div className="min-h-[300px]">
        {currentStep === 1 && (
          <ServiceSelector
            services={services}
            selectedServiceId={selectedService?.id || ""}
            onSelectService={(srv) => setSelectedService(srv)}
          />
        )}

        {currentStep === 2 && (
          <BarberSelector
            barbers={barbers}
            selectedBarberId={selectedBarberId}
            onSelectBarber={(id) => setSelectedBarberId(id)}
          />
        )}

        {currentStep === 3 && (
          <DateTimeSelector
            selectedDate={selectedDate}
            selectedTime={selectedTime}
            selectedBarberId={selectedBarberId}
            onSelectDate={(date) => setSelectedDate(date)}
            onSelectTime={(time) => setSelectedTime(time)}
          />
        )}

        {currentStep === 4 && (
          <div className="space-y-5">
            {/* Summary Box */}
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/60">
              <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                Resumo da Reserva
              </span>
              <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                <div>
                  <h4 className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {selectedService?.name || "Serviço Selecionado"}
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {selectedBarber ? selectedBarber.name : "Primeiro Barbeiro Disponível"} • {selectedDate.split("-").reverse().join("/")} às {selectedTime}h ({selectedService?.durationMinutes || 0} min)
                  </p>
                </div>
                <div className="sm:text-right">
                  <span className="text-xs text-zinc-500 block">Total a pagar:</span>
                  <span className="text-lg font-bold text-zinc-950 dark:text-white">
                    R$ {(selectedService?.price || 0).toFixed(2).replace(".", ",")}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Customer Form */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="name" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
                  <User className="w-3.5 h-3.5 text-zinc-400" />
                  Seu Nome Completo *
                </Label>
                <Input
                  id="name"
                  placeholder="Ex: João da Silva"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
                />
              </div>

              <div>
                <Label htmlFor="phone" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
                  <Phone className="w-3.5 h-3.5 text-zinc-400" />
                  WhatsApp para Confirmação e Lembretes *
                </Label>
                <Input
                  id="phone"
                  placeholder="(11) 99999-9999"
                  value={customerPhone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
                />
                <p className="text-[11px] text-zinc-500 mt-1">
                  Enviaremos o comprovante e aviso prévio pelo WhatsApp.
                </p>
              </div>

              <div>
                <Label htmlFor="notes" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
                  <FileText className="w-3.5 h-3.5 text-zinc-400" />
                  Observações ou Preferências (Opcional)
                </Label>
                <Textarea
                  id="notes"
                  placeholder="Ex: Prefiro degradê baixo na navalha, corte bem curto no topo..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-xs resize-none"
                />
              </div>

              <div className="p-3 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-900/40 rounded-lg flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Pagamento realizado no local em dinheiro, PIX ou cartões. Cancelamento sem custo até 2 horas antes.
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation Buttons */}
                  <div className="mt-8 pt-4 border-t border-zinc-200/80 dark:border-zinc-800 flex flex-col sm:flex-row items-stretch sm:items-center sm:justify-between gap-3 w-full">
                    {currentStep > 1 ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleBack}
                        className="text-xs font-medium border-zinc-200 dark:border-zinc-700 w-full sm:w-auto"
                      >
                        <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
                        Voltar
                      </Button>
                    ) : (
                      <div className="w-full sm:w-auto" />
                    )}
           
                    {currentStep < 4 ? (
                      <Button
                        type="button"
                        onClick={handleNext}
                        className="bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-xs font-semibold px-6 shadow-sm w-full sm:w-auto"
                      >
                        Continuar
                        <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleConfirmBooking}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-6 shadow-sm w-full sm:w-auto"
                      >
                        <Check className="w-4 h-4 mr-1.5 stroke-[2.5]" />
                        Confirmar Agendamento
                      </Button>
                    )}
            </div>

      {/* Confirmation Dialog */}
      <BookingConfirmationDialog
        isOpen={isConfirmationOpen}
        appointment={confirmedAppointment}
        companyPhone={companyPhone}
        onClose={() => setIsConfirmationOpen(false)}
        onViewLoyalty={(phone) => {
          setIsConfirmationOpen(false);
          onNavigateToLoyalty(phone);
        }}
      />
    </div>
  );
};
