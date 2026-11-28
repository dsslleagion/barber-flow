import React, { useState, useMemo, useEffect } from "react";
import { Appointment, Barber, BlockedSlot, AppointmentStatus, ServiceItem } from "@/types/barbershop";
import { BarbershopStorage, TIME_SLOTS } from "@/services/barbershopStorage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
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
  BarChart3,
  LayoutGrid,
  CalendarDays,
  TrendingUp as TrendingUpIcon,
  DollarSign as DollarSignIcon,
} from "lucide-react";
import { toast } from "sonner";

interface BarberDashboardProps {
  barbers: Barber[];
  services: ServiceItem[];
  onRefreshData?: () => Promise<void> | void;
}

export const BarberDashboard: React.FC<BarberDashboardProps> = ({ barbers, services, onRefreshData }) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([]);

  // Filters
  const todayStr = new Date().toISOString().split("T")[0];
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>("today"); // "today", "tomorrow", "all"
  const [selectedBarberFilter, setSelectedBarberFilter] = useState<string>("all");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("all");

  // Modals
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [blockBarberId, setBlockBarberId] = useState<string>(barbers[0]?.id || "");
  const [blockDate, setBlockDate] = useState<string>(todayStr);
  const [blockTime, setBlockTime] = useState<string>("12:00");
  const [blockReason, setBlockReason] = useState<string>("Intervalo de Almoço");

  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualName, setManualName] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [manualServiceId, setManualServiceId] = useState("srv-corte");
  const [manualBarberId, setManualBarberId] = useState(barbers[0]?.id || "");
  const [manualTime, setManualTime] = useState(TIME_SLOTS[0]);
  const [manualDate, setManualDate] = useState(todayStr);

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

  // Filtered Appointments
  const filteredAppointments = useMemo(() => {
    return appointments.filter((apt) => {
      // Date filter
      if (selectedDateFilter === "today" && apt.date !== todayStr) return false;
      if (selectedDateFilter === "tomorrow") {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomStr = tomorrow.toISOString().split("T")[0];
        if (apt.date !== tomStr) return false;
      }

      // Barber filter
      if (selectedBarberFilter !== "all" && apt.barberId !== selectedBarberFilter) return false;

      // Status filter
      if (selectedStatusFilter !== "all" && apt.status !== selectedStatusFilter) return false;

      return true;
    });
  }, [appointments, selectedDateFilter, selectedBarberFilter, selectedStatusFilter, todayStr]);

  // Statistics calculation for current view
    const stats = useMemo(() => {
      const totalCount = filteredAppointments.length;
      const completedApts = filteredAppointments.filter((a) => a.status === "completed");
      const confirmedApts = filteredAppointments.filter((a) => a.status === "confirmed");
      const cancelledApts = filteredAppointments.filter((a) => a.status === "cancelled");
  
      const totalRevenue = completedApts.reduce((sum, a) => sum + a.servicePrice, 0);
      const expectedRevenue = confirmedApts.reduce((sum, a) => sum + a.servicePrice, 0) + totalRevenue;
  
      return {
        totalCount,
        completedCount: completedApts.length,
        confirmedCount: confirmedApts.length,
        cancelledCount: cancelledApts.length,
        totalRevenue,
        expectedRevenue,
      };
    }, [filteredAppointments]);
  
  const monthlyStats = useMemo(() => {
    const appointmentsByMonth = new Map<string, { count: number; revenue: number; dailyRevenue: Map<string, number> }>();
    appointments.forEach((appointment) => {
      const monthKey = appointment.date.substring(0, 7);
      if (!appointmentsByMonth.has(monthKey)) {
        appointmentsByMonth.set(monthKey, { count: 0, revenue: 0, dailyRevenue: new Map() });
      }
      const month = appointmentsByMonth.get(monthKey)!;
      month.count += 1;
      if (appointment.status === "completed") {
        month.revenue += appointment.servicePrice;
        month.dailyRevenue.set(
          appointment.date,
          (month.dailyRevenue.get(appointment.date) || 0) + appointment.servicePrice
        );
      }
    });

    const now = new Date();
    const monthNames = [
      "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
      "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
    ];
    const monthsData = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(now.getMonth() - i);
      const monthKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, "0")}`;
      const data = appointmentsByMonth.get(monthKey) || { count: 0, revenue: 0, dailyRevenue: new Map() };
      monthsData.push({
        month: `${monthNames[date.getMonth()]} ${date.getFullYear()}`,
        count: data.count,
        revenue: data.revenue,
        dailyRevenue: data.dailyRevenue,
      });
    }
    return { monthsData };
  }, [appointments]);

  // Status updates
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

  // Create block slot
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

  // Manual Walk-in Appointment
  const handleSaveManual = async () => {
    if (!manualName.trim()) {
      toast.error("Informe o nome do cliente.");
      return;
    }
    const cleanPhone = manualPhone.trim() || "(11) 99999-0000";

    try {
      await BarbershopStorage.saveAppointment({
        customerName: manualName,
        customerPhone: cleanPhone,
        serviceId: manualServiceId,
        barberId: manualBarberId,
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

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge className="bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5">
              Admin & Gestão
            </Badge>
            <span className="text-xs text-zinc-500">
              Controle em tempo real de atendimentos e equipe
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-white mt-1">
            Painel da Barbearia
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">
            Gerencie horários, marque cortes concluídos para acumular fidelidade e gerencie bloqueios de intervalo.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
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
      </div>

      {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-xl p-4 shadow-2xs">
                <div className="flex items-center justify-between text-zinc-500 text-xs font-medium mb-1">
                  <span>Total Agendados</span>
                  <Users className="w-4 h-4 text-zinc-400" />
                </div>
                <div className="text-2xl font-bold text-zinc-950 dark:text-white">
                  {stats.totalCount}
                </div>
                <span className="text-[11px] text-zinc-400">
                  {stats.confirmedCount} pendentes • {stats.completedCount} realizados
                </span>
              </div>
      
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-xl p-4 shadow-2xs">
                <div className="flex items-center justify-between text-zinc-500 text-xs font-medium mb-1">
                  <span>Faturamento Previsto</span>
                  <DollarSign className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-2xl font-bold text-zinc-950 dark:text-white">
                  R$ {stats.expectedRevenue.toFixed(2).replace(".", ",")}
                </div>
                <span className="text-[11px] text-emerald-600 font-medium">
                  R$ {stats.totalRevenue.toFixed(2).replace(".", ",")} já concluído
                </span>
              </div>
      
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-xl p-4 shadow-2xs">
                <div className="flex items-center justify-between text-zinc-500 text-xs font-medium mb-1">
                  <span>Atendimentos Concluídos</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl font-bold text-zinc-950 dark:text-white">
                  {stats.completedCount}
                </div>
                <span className="text-[11px] text-zinc-400">
                  Clientes pontuados na fidelidade
                </span>
              </div>
      
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-xl p-4 shadow-2xs">
                <div className="flex items-center justify-between text-zinc-500 text-xs font-medium mb-1">
                  <span>Taxa de Ocupação</span>
                  <TrendingUp className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="text-2xl font-bold text-zinc-950 dark:text-white">
                  {Math.min(100, Math.round((stats.totalCount / (barbers.length * 8)) * 100))}%
                </div>
                <span className="text-[11px] text-zinc-400">
                  Capacidade estimada da equipe
                </span>
              </div>
            </div>
      
            {/* Monthly Dashboard */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                    <BarChart3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-zinc-950 dark:text-white">Dashboard Mensal</h3>
                    <p className="text-xs text-zinc-500">Atendimentos por mês e faturamento diário por mês</p>
                  </div>
                </div>
              </div>
      
              {/* Monthly Attendance Chart */}
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-white flex items-center gap-1.5">
                  <CalendarDays className="w-4 h-4 text-zinc-500" />
                  Atendimentos por Mês (Últimos 6 meses)
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
                  {monthlyStats.monthsData.map((m, index) => {
                    const isCurrentMonth = index === monthlyStats.monthsData.length - 1;
                    return (
                      <div
                        key={m.month}
                        className={`p-3 rounded-xl text-center transition-all ${
                          isCurrentMonth
                            ? "bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800"
                            : "bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800"
                        }`}
                      >
                        <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                          {m.month}
                        </div>
                        <div className="text-2xl font-bold text-zinc-950 dark:text-white">
                          {m.count}
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5">
                          {m.count === 1 ? "atendimento" : "atendimentos"}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
      
              {/* Daily Revenue by Month */}
              <div className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-white flex items-center gap-1.5">
                  <DollarSignIcon className="w-4 h-4 text-amber-500" />
                  Faturamento Diário por Mês (Últimos 6 meses)
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        <th className="pb-2 px-2">Mês</th>
                        <th className="pb-2 px-2 text-right">Total Mês</th>
                        <th className="pb-2 px-2 text-right">Média/Dia</th>
                        <th className="pb-2 px-2 text-right">Melhor Dia</th>
                        <th className="pb-2 px-2 text-right">Dias com Atendimento</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthlyStats.monthsData.map((m) => {
                        const dailyRevenueEntries = Array.from(m.dailyRevenue.entries());
                        const daysWithRevenue = dailyRevenueEntries.map(([, value]) => value);
                        const totalMonthRevenue = daysWithRevenue.reduce((a, b) => a + b, 0);
                        const avgDaily = daysWithRevenue.length > 0
                          ? totalMonthRevenue / daysWithRevenue.length
                          : 0;
                        const bestDay = daysWithRevenue.length > 0
                          ? Math.max(...daysWithRevenue)
                          : 0;
                        
                        return (
                          <tr key={m.month} className="border-t border-zinc-100 dark:border-zinc-800">
                            <td className="py-2 px-2 font-medium text-zinc-900 dark:text-white">
                              {m.month}
                            </td>
                            <td className="py-2 px-2 text-right font-semibold text-zinc-900 dark:text-white">
                              R$ {totalMonthRevenue.toFixed(2).replace(".", ",")}
                            </td>
                            <td className="py-2 px-2 text-right text-zinc-600 dark:text-zinc-400">
                              R$ {avgDaily.toFixed(2).replace(".", ",")}
                            </td>
                            <td className="py-2 px-2 text-right text-emerald-600 dark:text-emerald-400 font-medium">
                              R$ {bestDay.toFixed(2).replace(".", ",")}
                            </td>
                            <td className="py-2 px-2 text-right text-zinc-500">
                              {daysWithRevenue.length} dia{daysWithRevenue.length !== 1 ? "s" : ""}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
      
            {/* Filter Toolbar */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-xl p-4 shadow-2xs flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3">
        {/* Date Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setSelectedDateFilter("today")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              selectedDateFilter === "today"
                ? "bg-zinc-900 text-white"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
            }`}
          >
            Hoje ({todayStr.split("-").reverse().slice(0, 2).join("/")})
          </button>
          <button
            type="button"
            onClick={() => setSelectedDateFilter("tomorrow")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              selectedDateFilter === "tomorrow"
                ? "bg-zinc-900 text-white"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
            }`}
          >
            Amanhã
          </button>
          <button
            type="button"
            onClick={() => setSelectedDateFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              selectedDateFilter === "all"
                ? "bg-zinc-900 text-white"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
            }`}
          >
            Ver Todos
          </button>
        </div>

        {/* Dropdowns */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Barber filter */}
          <Select value={selectedBarberFilter} onValueChange={setSelectedBarberFilter}>
            <SelectTrigger className="h-8 text-xs flex-1 sm:flex-none sm:w-[160px] border-zinc-200 dark:border-zinc-800">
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

          {/* Status filter */}
          <Select value={selectedStatusFilter} onValueChange={setSelectedStatusFilter}>
            <SelectTrigger className="h-8 text-xs flex-1 sm:flex-none sm:w-[140px] border-zinc-200 dark:border-zinc-800">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Status</SelectItem>
              <SelectItem value="confirmed">Confirmados</SelectItem>
              <SelectItem value="completed">Concluídos</SelectItem>
              <SelectItem value="cancelled">Cancelados</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Appointments Grid */}
      <div className="space-y-3">
        {filteredAppointments.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl p-10 text-center space-y-2">
            <Calendar className="w-8 h-8 text-zinc-400 mx-auto" />
            <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
              Nenhum agendamento encontrado para os filtros selecionados
            </h4>
            <p className="text-xs text-zinc-500">
              Altere a data ou o filtro de barbeiro para visualizar outros registros.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredAppointments.map((apt) => {
              const isConfirmed = apt.status === "confirmed";
              const isCompleted = apt.status === "completed";
              const isCancelled = apt.status === "cancelled";

              return (
                <div
                  key={apt.id}
                  className={`bg-white dark:bg-zinc-900 rounded-xl border p-4 shadow-xs transition-all flex flex-col justify-between ${
                    isCancelled
                      ? "opacity-60 border-zinc-200/60 dark:border-zinc-800 bg-zinc-50/50"
                      : isCompleted
                      ? "border-emerald-200 dark:border-emerald-950/60 bg-emerald-50/10"
                      : "border-zinc-200/90 dark:border-zinc-800 hover:border-zinc-400"
                  }`}
                >
                  <div>
                    {/* Top Tag & Code */}
                    <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800 text-xs mb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[11px] bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded text-zinc-800 dark:text-zinc-200">
                          {apt.code}
                        </span>
                        {isConfirmed && (
                          <Badge className="bg-amber-50 text-amber-800 border-amber-200 text-[10px]">
                            Agendado
                          </Badge>
                        )}
                        {isCompleted && (
                          <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-[10px]">
                            <Check className="w-2.5 h-2.5 mr-1" />
                            Concluído
                          </Badge>
                        )}
                        {isCancelled && (
                          <Badge className="bg-rose-50 text-rose-800 border-rose-200 text-[10px]">
                            Cancelado
                          </Badge>
                        )}
                      </div>

                      <span className="font-bold text-zinc-950 dark:text-white">
                        R$ {apt.servicePrice.toFixed(2).replace(".", ",")}
                      </span>
                    </div>

                    {/* Customer & Time Info */}
                    <div className="space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-sm text-zinc-950 dark:text-white">
                            {apt.customerName}
                          </h4>
                          <a
                            href={`https://wa.me/55${apt.customerPhone.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-zinc-500 hover:text-emerald-600 flex items-center gap-1 font-medium mt-0.5"
                          >
                            <Phone className="w-3 h-3 text-emerald-600" />
                            {apt.customerPhone}
                          </a>
                        </div>

                        <div className="text-right">
                          <span className="inline-flex items-center gap-1 font-bold text-zinc-900 dark:text-white bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
                            <Clock className="w-3 h-3 text-zinc-500" />
                            {apt.time}h
                          </span>
                          <span className="block text-[10px] text-zinc-400 mt-0.5">
                            {apt.date.split("-").reverse().join("/")}
                          </span>
                        </div>
                      </div>

                      <div className="bg-zinc-50 dark:bg-zinc-800/50 rounded-lg p-2 border border-zinc-100 dark:border-zinc-800 text-xs">
                        <div className="flex items-center gap-1.5 font-medium text-zinc-800 dark:text-zinc-200">
                          <Scissors className="w-3 h-3 text-zinc-400" />
                          <span>{apt.serviceName}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-zinc-500 mt-1">
                          <span>Barbeiro: <strong>{apt.barberName}</strong></span>
                        </div>
                      </div>

                      {apt.notes && (
                        <p className="text-[11px] text-zinc-500 italic bg-amber-50/40 p-1.5 rounded border border-amber-100">
                          "{apt.notes}"
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                    {/* WhatsApp direct talk */}
                    <a
                      href={`https://wa.me/55${apt.customerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(
                        `Olá ${apt.customerName}! Falamos da BarberFlow sobre seu agendamento de ${apt.serviceName} hoje às ${apt.time}h com ${apt.barberName}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg border border-zinc-200 hover:bg-emerald-50 hover:text-emerald-700 text-zinc-600 transition-colors"
                      title="Chamar cliente no WhatsApp"
                    >
                      <MessageSquare className="w-4 h-4 text-emerald-600" />
                    </a>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {isConfirmed && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleUpdateStatus(apt.id, "completed")}
                            className="h-7 text-[11px] bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100"
                          >
                            <Check className="w-3 h-3 mr-1" />
                            Concluir
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleUpdateStatus(apt.id, "cancelled")}
                            className="h-7 text-[11px] text-rose-600 hover:bg-rose-50"
                          >
                            Cancelar
                          </Button>
                        </>
                      )}

                      {isCompleted && (
                        <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Atendido
                        </span>
                      )}

                      {isCancelled && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleUpdateStatus(apt.id, "confirmed")}
                          className="h-7 text-[11px] text-zinc-600 hover:bg-zinc-100"
                        >
                          Reativar
                        </Button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDeleteAppointment(apt.id)}
                        className="p-1 text-zinc-400 hover:text-rose-600 transition-colors ml-1"
                        title="Excluir"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Blocked Slots Section */}
      {blockedSlots.length > 0 && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-xl p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <Ban className="w-4 h-4 text-zinc-500" />
              Horários Bloqueados / Intervalos Ativos
            </h4>
            <Badge variant="outline" className="text-xs">
              {blockedSlots.length} bloqueios
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {blockedSlots.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 text-xs"
              >
                <div>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200 block">
                    {b.time}h • {b.date.split("-").reverse().join("/")}
                  </span>
                  <span className="text-zinc-500 text-[11px]">
                    {b.reason} ({barbers.find((bar) => bar.id === b.barberId)?.name || "Todos"})
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleRemoveBlock(b.id)}
                  className="h-7 text-xs text-rose-600 hover:bg-rose-50"
                >
                  Desbloquear
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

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
                <Input
                  type="date"
                  value={blockDate}
                  onChange={(e) => setBlockDate(e.target.value)}
                />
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
              <Input
                placeholder="Ex: Almoço, Manutenção, Treinamento"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t mt-3">
            <Button variant="ghost" size="sm" onClick={() => setIsBlockModalOpen(false)}>
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleSaveBlock}
              className="bg-zinc-950 text-white hover:bg-zinc-800"
            >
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
              <Input
                placeholder="Ex: Rafael Souza"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
              />
            </div>

            <div>
              <Label className="text-xs mb-1 block">WhatsApp (Opcional)</Label>
              <Input
                placeholder="(11) 98888-7777"
                value={manualPhone}
                onChange={(e) => setManualPhone(e.target.value)}
              />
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
                <Input
                  type="date"
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                />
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
            <Button
              size="sm"
              onClick={handleSaveManual}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              Registrar Agendamento
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
