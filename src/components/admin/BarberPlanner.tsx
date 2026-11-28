import React, { useState, useMemo, useEffect } from "react";
import { Appointment, Barber, BlockedSlot, AppointmentStatus, ServiceItem } from "@/types/barbershop";
import { BarbershopStorage, TIME_SLOTS } from "@/services/barbershopStorage";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Calendar,
  Clock,
  DollarSign,
  Users,
  CheckCircle2,
  XCircle,
  Phone,
  PlusCircle,
  Ban,
  Scissors,
  Check,
  TrendingUp,
  Trash2,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { toast } from "sonner";

interface BarberPlannerProps {
  barbers: Barber[];
  services: ServiceItem[];
  onRefreshData?: () => Promise<void> | void;
}

interface PlannerSlot {
  time: string;
  appointment?: Appointment;
  blocked?: BlockedSlot;
  available: boolean;
}

export const BarberPlanner: React.FC<BarberPlannerProps> = ({ barbers, services, onRefreshData }) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([]);
  const [currentDate, setCurrentDate] = useState<string>(() => new Date().toISOString().split("T")[0]);
  const [selectedBarberId, setSelectedBarberId] = useState<string>("all");

  const reloadData = async () => {
    const [loadedAppointments, loadedBlockedSlots] = await Promise.all([
      BarbershopStorage.getAppointments(),
      BarbershopStorage.getBlockedSlots(),
    ]);
    setAppointments(loadedAppointments);
    setBlockedSlots(loadedBlockedSlots);
    if (onRefreshData) await onRefreshData();
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      BarbershopStorage.getAppointments(),
      BarbershopStorage.getBlockedSlots(),
    ])
      .then(([loadedAppointments, loadedBlockedSlots]) => {
        if (active) {
          setAppointments(loadedAppointments);
          setBlockedSlots(loadedBlockedSlots);
        }
      })
      .catch((error: unknown) => toast.error(BarbershopStorage.getErrorMessage(error)));
    return () => {
      active = false;
    };
  }, []);

  // Get week days starting from Monday of current week
  const weekDays = useMemo(() => {
    const currentDateObj = new Date(currentDate + "T00:00:00");
    const day = currentDateObj.getDay();
    const diff = (day === 0 ? -6 : 1) - day;
    const monday = new Date(currentDateObj);
    monday.setDate(currentDateObj.getDate() - diff);
    const days: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      days.push(d.toISOString().split("T")[0]);
    }
    return days;
  }, [currentDate]);

  const getSlotForDay = (date: string, time: string, barberId: string): PlannerSlot => {
    const apt = appointments.find(
      (a) => a.date === date && a.time === time && a.status !== "cancelled" && (barberId === "all" || a.barberId === barberId)
    );
    const blocked = blockedSlots.find(
      (b) => b.date === date && b.time === time && (barberId === "all" || b.barberId === barberId || b.barberId === "all")
    );
    const isBlocked = !!blocked;
    const isAvailable = !apt && !isBlocked;

    return { time, appointment: apt, blocked, available: isAvailable };
  };

  const handleUpdateStatus = async (id: string, status: AppointmentStatus) => {
    try {
      await BarbershopStorage.updateAppointmentStatus(id, status);
      toast.success(
        status === "completed"
          ? "Atendimento marcado como concluído! Selo de fidelidade computado."
          : status === "cancelled"
          ? "Agendamento cancelado."
          : "Status atualizado."
      );
      await reloadData();
    } catch (error) {
      toast.error(BarbershopStorage.getErrorMessage(error));
    }
  };

  const handleDeleteAppointment = async (id: string) => {
    if (window.confirm("Deseja realmente excluir este agendamento do sistema?")) {
      try {
        await BarbershopStorage.deleteAppointment(id);
        toast.info("Agendamento excluído.");
        await reloadData();
      } catch (error) {
        toast.error(BarbershopStorage.getErrorMessage(error));
      }
    }
  };

  const handleSaveBlock = async () => {
    try {
      await BarbershopStorage.addBlockedSlot({
        barberId: blockBarberId,
        date: blockDate,
        time: blockTime,
        reason: blockReason,
      });
      toast.success("Horário bloqueado com sucesso.");
      setIsBlockModalOpen(false);
      await reloadData();
    } catch (error) {
      toast.error(BarbershopStorage.getErrorMessage(error));
    }
  };

  const handleRemoveBlock = async (id: string) => {
    try {
      await BarbershopStorage.removeBlockedSlot(id);
      toast.info("Bloqueio removido.");
      await reloadData();
    } catch (error) {
      toast.error(BarbershopStorage.getErrorMessage(error));
    }
  };

  const handleSaveManual = async () => {
    if (!manualName.trim()) {
      toast.error("Informe o nome do cliente.");
      return;
    }
    try {
      await BarbershopStorage.saveAppointment({
        customerName: manualName,
        customerPhone: manualPhone.trim() || "(11) 99999-0000",
        serviceId: manualServiceId,
        barberId: manualBarberId === "all" ? "any" : manualBarberId,
        date: manualDate,
        time: manualTime,
        notes: "Agendado via balcão / painel",
      });
      toast.success("Agendamento avulso registrado com sucesso!");
      setIsManualModalOpen(false);
      setManualName("");
      setManualPhone("");
      await reloadData();
    } catch (error) {
      toast.error(BarbershopStorage.getErrorMessage(error));
    }
  };

  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [blockBarberId, setBlockBarberId] = useState<string>(selectedBarberId);
  const [blockDate, setBlockDate] = useState<string>(currentDate);
  const [blockTime, setBlockTime] = useState<string>("12:00");
  const [blockReason, setBlockReason] = useState<string>("Intervalo de Almoço");
  const [manualName, setManualName] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [manualServiceId, setManualServiceId] = useState("srv-corte");
  const [manualBarberId, setManualBarberId] = useState(selectedBarberId);
  const [manualTime, setManualTime] = useState(TIME_SLOTS[0]);
  const [manualDate, setManualDate] = useState(currentDate);

  const navigateWeek = (direction: number) => {
    const current = new Date(currentDate + "T00:00:00");
    current.setDate(current.getDate() + direction * 7);
    setCurrentDate(current.toISOString().split("T")[0]);
  };

  const getDayName = (dateStr: string) => {
    const d = new Date(dateStr + "T00:00:00");
    const days = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    return `${days[d.getDay()]} ${months[d.getMonth()]} ${d.getDate()}`;
  };

  const getMonthYear = (dateStr: string) => {
    const d = new Date(dateStr + "T00:00:00");
    const months = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    return `${months[d.getMonth()]} de ${d.getFullYear()}`;
  };

  const getAppointmentsForBarber = (barberId: string) => {
    const filtered = appointments.filter(
      (a) => a.date >= currentDate && a.date <= weekDays[weekDays.length - 1] && a.status !== "cancelled" && (barberId === "all" || a.barberId === barberId)
    );
    return filtered;
  };

  const getBlockedForBarber = (barberId: string) => {
    const filtered = blockedSlots.filter(
      (b) => b.date >= currentDate && b.date <= weekDays[weekDays.length - 1] && (barberId === "all" || b.barberId === barberId || b.barberId === "all")
    );
    return filtered;
  };

  const getStatsForWeek = (barberId: string) => {
    const weekApts = getAppointmentsForBarber(barberId);
    const completed = weekApts.filter((a) => a.status === "completed");
    const totalRevenue = completed.reduce((sum, a) => sum + a.servicePrice, 0);
    const totalAppointments = weekApts.length;
    const expectedRevenue = weekApts.filter((a) => a.status === "confirmed").reduce((sum, a) => sum + a.servicePrice, 0);

    return { totalAppointments, completed, totalRevenue, expectedRevenue };
  };

  const stats = getStatsForWeek(selectedBarberId);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Planner Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Badge className="bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5">
                Planner Visual
              </Badge>
              <span className="text-xs text-zinc-500">Agenda semanal</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-white mt-1">
              Agenda Semanal
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">
              {getMonthYear(currentDate)} • Visualização de agenda para barbeiros
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateWeek(-1)}
              className="border-zinc-200 dark:border-zinc-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentDate(new Date().toISOString().split("T")[0])}
              className="text-xs"
            >
              Hoje
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateWeek(1)}
              className="border-zinc-200 dark:border-zinc-800"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-zinc-500">Barbeiro:</span>
            <Select value={selectedBarberId} onValueChange={setSelectedBarberId}>
              <SelectTrigger className="h-8 text-xs w-full sm:w-[180px] border-zinc-200 dark:border-zinc-800">
                <SelectValue placeholder="Barbeiro" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Barbeiros</SelectItem>
                {barbers.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <span className="text-xs font-medium text-zinc-500">Estatísticas da Semana:</span>
            <div className="flex items-center gap-3 text-xs flex-wrap">
              <span className="flex items-center gap-1 text-zinc-600 dark:text-zinc-300">
                <Users className="w-3.5 h-3.5 text-zinc-400" />
                {stats.totalAppointments} agendamentos
              </span>
              <span className="flex items-center gap-1 text-zinc-600 dark:text-zinc-300">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                {stats.completed.length} concluídos
              </span>
              <span className="flex items-center gap-1 text-zinc-600 dark:text-zinc-300">
                <DollarSign className="w-3.5 h-3.5 text-amber-500" />
                R$ {stats.expectedRevenue.toFixed(2).replace(".", ",")} previstos
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Week Calendar Grid */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <div className="min-w-[800px]">
            {/* Week Header */}
            <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
              <div className="p-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400 border-r border-zinc-200 dark:border-zinc-800">
                Horário
              </div>
              {weekDays.map((day) => (
                <div
                  key={day}
                  className={`p-3 text-center border-l border-zinc-200 dark:border-zinc-800 ${
                    day === new Date().toISOString().split("T")[0] ? "bg-zinc-100/50" : ""
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{getDayName(day)}</div>
                  <div className="text-sm font-bold text-zinc-900 dark:text-white mt-0.5">{day.split("-").reverse().join("/")}</div>
                </div>
              ))}
            </div>

            {/* Time Slots */}
            <div className="max-h-[600px] overflow-y-auto">
              {TIME_SLOTS.map((time) => (
                <div key={time} className="grid grid-cols-[60px_repeat(7,1fr)] border-b border-zinc-100 dark:border-zinc-800/50 min-h-[56px]">
                  <div className="p-2 text-[10px] font-medium text-zinc-400 border-r border-zinc-200 dark:border-zinc-800 flex items-center justify-center">
                    {time}
                  </div>
                  {weekDays.map((day) => {
                    const slot = getSlotForDay(day, time, selectedBarberId);
                    const isToday = day === new Date().toISOString().split("T")[0];

                    if (slot.blocked) {
                      return (
                        <div
                          key={day}
                          className="p-2 border-l border-zinc-100 dark:border-zinc-800/50 bg-zinc-50 dark:bg-zinc-800/20 flex items-center justify-center"
                        >
                          <Badge variant="outline" className="text-[10px] bg-zinc-100 text-zinc-500 border-zinc-200">
                            Bloqueado
                          </Badge>
                        </div>
                      );
                    }

                    if (slot.appointment) {
                      const apt = slot.appointment;
                      const isConfirmed = apt.status === "confirmed";
                      const isCompleted = apt.status === "completed";
                      const isCancelled = apt.status === "cancelled";

                      return (
                        <div
                          key={day}
                          className={`p-2 border-l border-zinc-100 dark:border-zinc-800/50 transition-colors ${
                            isCancelled
                              ? "bg-zinc-50/50 opacity-60"
                              : isCompleted
                              ? "bg-emerald-50/50"
                              : isConfirmed
                              ? "bg-amber-50/50"
                              : "bg-zinc-50 dark:bg-zinc-800/20"
                          } ${isToday ? "ring-1 ring-inset ring-zinc-200 dark:ring-zinc-800" : ""}`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-bold text-zinc-900 dark:text-white truncate">
                                {apt.customerName}
                              </span>
                              {isConfirmed && <Badge className="text-[8px] bg-amber-100 text-amber-800 border-amber-200 px-1 py-0">Agendado</Badge>}
                              {isCompleted && <Badge className="text-[8px] bg-emerald-100 text-emerald-800 border-emerald-200 px-1 py-0">Concluído</Badge>}
                              {isCancelled && <Badge className="text-[8px] bg-rose-100 text-rose-800 border-rose-200 px-1 py-0">Cancelado</Badge>}
                            </div>
                            <div className="text-[10px] text-zinc-600 dark:text-zinc-400">
                              {apt.serviceName}
                            </div>
                            <div className="text-[10px] text-zinc-500 dark:text-zinc-500">
                              {apt.barberName} • R$ {apt.servicePrice.toFixed(2).replace(".", ",")}
                            </div>
                          </div>
                        </div>
                      );
                    }

                    if (slot.available) {
                      return (
                        <div
                          key={day}
                          className={`p-2 border-l border-zinc-100 dark:border-zinc-800/50 min-h-[56px] flex items-center justify-center transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/20 ${
                            isToday ? "bg-zinc-50/50" : ""
                          }`}
                        >
                          <span className="text-[10px] text-zinc-300 dark:text-zinc-600 font-medium">Livre</span>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={day}
                        className="p-2 border-l border-zinc-100 dark:border-zinc-800/50 bg-zinc-50 dark:bg-zinc-800/20 flex items-center justify-center"
                      >
                        <Badge variant="outline" className="text-[10px] bg-zinc-100 text-zinc-500 border-zinc-200">
                          Ocupado
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsBlockModalOpen(true)}
          className="text-xs border-zinc-200 dark:border-zinc-800"
        >
          <Ban className="w-3.5 h-3.5 mr-1.5 text-zinc-500" />
          Bloquear Horário
        </Button>

        <Button
          size="sm"
          onClick={() => setIsManualModalOpen(true)}
          className="bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold"
        >
          <PlusCircle className="w-3.5 h-3.5 mr-1.5" />
          Agendamento Rápido Balcão
        </Button>
      </div>

      {/* Block Slot Modal */}
      <Dialog open={isBlockModalOpen} onOpenChange={setIsBlockModalOpen}>
        <DialogContent className="sm:max-w-md p-6 bg-white dark:bg-zinc-950">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Bloquear Horário na Agenda</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Impeça novos agendamentos neste intervalo (ex: almoço, folga ou treinamento).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-xs pt-2">
            <div>
              <Label className="text-xs mb-1 block">Barbeiro</Label>
              <Select value={blockBarberId} onValueChange={setBlockBarberId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Barbeiros</SelectItem>
                  {barbers.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs mb-1 block">Data</Label>
                <Input type="date" value={blockDate} onChange={(e) => setBlockDate(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs mb-1 block">Horário</Label>
                <Select value={blockTime} onValueChange={setBlockTime}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIME_SLOTS.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}h
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-xs mb-1 block">Motivo do Bloqueio</Label>
              <Input placeholder="Ex: Almoço, Manutenção, Treinamento" value={blockReason} onChange={(e) => setBlockReason(e.target.value)} />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t mt-3">
            <Button variant="ghost" size="sm" onClick={() => setIsBlockModalOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={handleSaveBlock} className="bg-zinc-950 text-white hover:bg-zinc-800">
              Confirmar Bloqueio
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Manual Walk-in Modal */}
      <Dialog open={isManualModalOpen} onOpenChange={setIsManualModalOpen}>
        <DialogContent className="sm:max-w-md p-6 bg-white dark:bg-zinc-950">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Agendamento Rápido Balcão</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Registre um cliente presente ou por telefone diretamente na agenda.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-xs pt-2">
            <div>
              <Label className="text-xs mb-1 block">Nome do Cliente *</Label>
              <Input placeholder="Ex: Rafael Souza" value={manualName} onChange={(e) => setManualName(e.target.value)} />
            </div>

            <div>
              <Label className="text-xs mb-1 block">WhatsApp (Opcional)</Label>
              <Input placeholder="(11) 98888-7777" value={manualPhone} onChange={(e) => setManualPhone(e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs mb-1 block">Barbeiro</Label>
                <Select value={manualBarberId} onValueChange={setManualBarberId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {barbers.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs mb-1 block">Serviço</Label>
                <Select value={manualServiceId} onValueChange={setManualServiceId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {services.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name} (R$ {s.price})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs mb-1 block">Data</Label>
                <Input type="date" value={manualDate} onChange={(e) => setManualDate(e.target.value)} />
              </div>

              <div>
                <Label className="text-xs mb-1 block">Horário</Label>
                <Select value={manualTime} onValueChange={setManualTime}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIME_SLOTS.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}h
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t mt-3">
            <Button variant="ghost" size="sm" onClick={() => setIsManualModalOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={handleSaveManual} className="bg-emerald-600 text-white hover:bg-emerald-700">
              Registrar Agendamento
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};