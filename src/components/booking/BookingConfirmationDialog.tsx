import React from "react";
import { Appointment } from "@/types/barbershop";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { normalizeWhatsAppPhone } from "@/lib/utils";
import { CheckCircle2, Calendar, Clock, User, Scissors, PhoneCall, Award } from "lucide-react";

interface BookingConfirmationDialogProps {
  isOpen: boolean;
  appointment: Appointment | null;
  companyPhone: string;
  onClose: () => void;
  onViewLoyalty: (phone: string) => void;
}

export const BookingConfirmationDialog: React.FC<BookingConfirmationDialogProps> = ({
  isOpen,
  appointment,
  companyPhone,
  onClose,
  onViewLoyalty,
}) => {
  if (!appointment) return null;

  // Format date: "24 de Outubro, 2025"
  const [year, month, day] = appointment.date.split("-");
  const monthNames = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ];
  const formattedDate = `${parseInt(day, 10)} de ${monthNames[parseInt(month, 10) - 1]}`;

  // WhatsApp text format - use actual newlines
  const cleanPhone = normalizeWhatsAppPhone(companyPhone);
  const whatsappText = `Olá BarberFlow! Acabei de agendar um horário pelo app.

Código: ${appointment.code}
Cliente: ${appointment.customerName}
Serviço: ${appointment.serviceName}
Profissional: ${appointment.barberName}
Data: ${formattedDate} às ${appointment.time}h
Valor: R$ ${appointment.servicePrice.toFixed(2)}`;

  const encodedText = encodeURIComponent(whatsappText);
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodedText}`;

  // Google Calendar URL generator
  const createGoogleCalendarUrl = () => {
    const startDateTime = `${year}${month}${day}T${appointment.time.replace(":", "00")}`;
    const startDate = new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10), ...appointment.time.split(":").map(Number));
    const endDate = new Date(startDate.getTime() + appointment.serviceDuration * 60000);
    const endDateTime = `${endDate.getFullYear()}${String(endDate.getMonth() + 1).padStart(2, "0")}${String(endDate.getDate()).padStart(2, "0")}T${String(endDate.getHours()).padStart(2, "0")}${String(endDate.getMinutes()).padStart(2, "0")}00`;

    const title = encodeURIComponent(`Barbearia: ${appointment.serviceName} - BarberFlow`);
    const details = encodeURIComponent(`Agendamento com ${appointment.barberName}.\nCódigo: ${appointment.code}\nValor: R$ ${appointment.servicePrice}`);
    const location = encodeURIComponent("BarberFlow Studio, Rua Oscar Freire, 1000 - Jardins, SP");
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startDateTime}/${endDateTime}&details=${details}&location=${location}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md p-6 bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800">
        <DialogHeader className="text-center pb-2">
          <div className="mx-auto w-14 h-14 bg-emerald-50 dark:bg-emerald-950/50 rounded-full flex items-center justify-center mb-3">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 stroke-[2.2]" />
          </div>
          <DialogTitle className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Agendamento Confirmado!
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-500">
            Seu horário foi reservado com sucesso no sistema.
          </DialogDescription>
        </DialogHeader>

        {/* Code badge */}
        <div className="bg-zinc-50 dark:bg-zinc-900 rounded-xl p-4 border border-zinc-200/80 dark:border-zinc-800 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-200/60 dark:border-zinc-800">
            <span className="text-xs text-zinc-500 font-medium">Código do Agendamento</span>
            <span className="font-mono font-bold text-sm tracking-wide bg-zinc-200/80 dark:bg-zinc-800 px-2.5 py-0.5 rounded text-zinc-900 dark:text-zinc-100">
              {appointment.code}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="flex items-center gap-1.5 text-zinc-400 mb-0.5">
                <Scissors className="w-3.5 h-3.5" />
                <span>Serviço</span>
              </div>
              <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                {appointment.serviceName}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-zinc-400 mb-0.5">
                <User className="w-3.5 h-3.5" />
                <span>Profissional</span>
              </div>
              <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                {appointment.barberName}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-zinc-400 mb-0.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>Data</span>
              </div>
              <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                {formattedDate}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-zinc-400 mb-0.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Horário</span>
              </div>
              <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                {appointment.time}h ({appointment.serviceDuration} min)
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold">
            <span className="text-zinc-500">Valor a pagar no local:</span>
            <span className="text-sm font-bold text-zinc-900 dark:text-white">
              R$ {appointment.servicePrice.toFixed(2).replace(".", ",")}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          {cleanPhone && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs transition-colors shadow-sm"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Confirmar / Enviar no WhatsApp</span>
            </a>
          )}

          <a
            href={createGoogleCalendarUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 text-zinc-800 dark:text-zinc-200 font-medium text-xs transition-colors"
          >
            <Calendar className="w-4 h-4 text-zinc-500" />
            <span>Adicionar ao Google Agenda</span>
          </a>

          <Button
            variant="outline"
            className="w-full text-xs font-medium border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
            onClick={() => {
              onClose();
              onViewLoyalty(appointment.customerPhone);
            }}
          >
            <Award className="w-4 h-4 mr-1.5 text-amber-500" />
            Ver meu Cartão Fidelidade
          </Button>

          <Button
            variant="ghost"
            className="w-full text-xs text-zinc-500 hover:text-zinc-900"
            onClick={onClose}
          >
            Concluir
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
