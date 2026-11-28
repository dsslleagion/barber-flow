import { getSupabaseClient } from "@/lib/supabase";
import {
  Appointment,
  AppointmentStatus,
  Barber,
  BlockedSlot,
  CompanySettings,
  CustomerLoyalty,
  ServiceItem,
} from "@/types/barbershop";

export const DEFAULT_COMPANY_SETTINGS: CompanySettings = {
  name: "BarberFlow",
  slogan: "Studio & Grooming",
  logoUrl: "",
  phone: "5511999998888",
  address: "Rua Oscar Freire, 1000 - Jardins, SP",
  openHours: "09h às 20h",
};

export const TIME_SLOTS = [
  "09:00", "09:40", "10:20", "11:00", "11:40",
  "13:20", "14:00", "14:40", "15:20", "16:00",
  "16:40", "17:20", "18:00", "18:40", "19:20",
];

type DatabaseAppointment = {
  id: string;
  code: string;
  customer_name: string;
  customer_phone: string;
  service_id: string;
  service_name: string;
  service_price: number;
  service_duration: number;
  barber_id: string;
  barber_name: string;
  appointment_date: string;
  appointment_time: string;
  status: AppointmentStatus;
  notes: string;
  created_at: string;
};

type DatabaseBarber = {
  id: string;
  name: string;
  role: string;
  specialty: string;
  avatar: string;
  rating: number | string;
  review_count: number;
  bio: string;
  available_days: number[];
};

type DatabaseService = {
  id: string;
  name: string;
  category: ServiceItem["category"];
  price: number | string;
  duration_minutes: number;
  description: string;
  popular: boolean;
};

function mapBarber(row: DatabaseBarber): Barber {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    specialty: row.specialty,
    avatar: row.avatar,
    rating: Number(row.rating),
    reviewCount: row.review_count,
    bio: row.bio,
    availableDays: row.available_days,
  };
}

function mapService(row: DatabaseService): ServiceItem {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: Number(row.price),
    durationMinutes: row.duration_minutes,
    description: row.description,
    popular: row.popular,
  };
}

function mapAppointment(row: DatabaseAppointment): Appointment {
  return {
    id: row.id,
    code: row.code,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    serviceId: row.service_id,
    serviceName: row.service_name,
    servicePrice: Number(row.service_price),
    serviceDuration: row.service_duration,
    barberId: row.barber_id,
    barberName: row.barber_name,
    date: row.appointment_date,
    time: row.appointment_time,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

function throwIfError(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

function readLegacyArray<T>(key: string): T[] {
  const raw = localStorage.getItem(key);
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error(`Os dados antigos em ${key} estão inválidos.`);
  return parsed as T[];
}

function mapErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Ocorreu um erro inesperado.";
}

export const BarbershopStorage = {
  getErrorMessage: mapErrorMessage,

  async getBarbers(): Promise<Barber[]> {
    const { data, error } = await getSupabaseClient()
      .from("barbers")
      .select("*")
      .order("name");
    throwIfError(error);
    return (data || []).map(mapBarber);
  },

  async saveBarber(barber: Omit<Barber, "id"> & { id?: string }): Promise<Barber> {
    const row = {
      id: barber.id || `barber-${crypto.randomUUID()}`,
      name: barber.name,
      role: barber.role,
      specialty: barber.specialty,
      avatar: barber.avatar,
      rating: barber.rating,
      review_count: barber.reviewCount,
      bio: barber.bio,
      available_days: barber.availableDays,
    };
    const { data, error } = await getSupabaseClient()
      .from("barbers")
      .upsert(row)
      .select("*")
      .single();
    throwIfError(error);
    return mapBarber(data);
  },

  async deleteBarber(id: string): Promise<void> {
    const { data, error } = await getSupabaseClient()
      .from("barbers")
      .delete()
      .eq("id", id)
      .select("id")
      .single();
    throwIfError(error);
    if (!data) throw new Error("Barbeiro não encontrado.");
  },

  async getServices(): Promise<ServiceItem[]> {
    const { data, error } = await getSupabaseClient()
      .from("services")
      .select("*")
      .order("name");
    throwIfError(error);
    return (data || []).map(mapService);
  },

  async saveService(service: Omit<ServiceItem, "id"> & { id?: string }): Promise<ServiceItem> {
    const row = {
      id: service.id || `srv-${crypto.randomUUID()}`,
      name: service.name,
      category: service.category,
      price: service.price,
      duration_minutes: service.durationMinutes,
      description: service.description,
      popular: service.popular ?? false,
    };
    const { data, error } = await getSupabaseClient()
      .from("services")
      .upsert(row)
      .select("*")
      .single();
    throwIfError(error);
    return mapService(data);
  },

  async deleteService(id: string): Promise<void> {
    const { data, error } = await getSupabaseClient()
      .from("services")
      .delete()
      .eq("id", id)
      .select("id")
      .single();
    throwIfError(error);
    if (!data) throw new Error("Serviço não encontrado.");
  },

  async getCompanySettings(): Promise<CompanySettings> {
    const { data, error } = await getSupabaseClient()
      .from("company_settings")
      .select("*")
      .eq("id", 1)
      .single();
    throwIfError(error);
    return {
      name: data.name,
      slogan: data.slogan,
      logoUrl: data.logo_url,
      phone: data.phone,
      address: data.address,
      openHours: data.open_hours,
    };
  },

  async saveCompanySettings(settings: Partial<CompanySettings>): Promise<CompanySettings> {
    const row: Record<string, unknown> = { id: 1 };
    if (settings.name !== undefined) row.name = settings.name;
    if (settings.slogan !== undefined) row.slogan = settings.slogan;
    if (settings.logoUrl !== undefined) row.logo_url = settings.logoUrl;
    if (settings.phone !== undefined) row.phone = settings.phone;
    if (settings.address !== undefined) row.address = settings.address;
    if (settings.openHours !== undefined) row.open_hours = settings.openHours;

    const { data, error } = await getSupabaseClient()
      .from("company_settings")
      .upsert(row)
      .select("*")
      .single();
    throwIfError(error);
    return {
      name: data.name,
      slogan: data.slogan,
      logoUrl: data.logo_url,
      phone: data.phone,
      address: data.address,
      openHours: data.open_hours,
    };
  },

  async getAppointments(): Promise<Appointment[]> {
    const { data, error } = await getSupabaseClient()
      .from("appointments")
      .select("*")
      .order("appointment_date", { ascending: true })
      .order("appointment_time", { ascending: true });
    throwIfError(error);
    return (data || []).map(mapAppointment);
  },

  async saveAppointment(data: {
    customerName: string;
    customerPhone: string;
    serviceId: string;
    barberId: string;
    date: string;
    time: string;
    notes?: string;
  }): Promise<Appointment> {
    const { data: row, error } = await getSupabaseClient().rpc("create_appointment", {
      p_customer_name: data.customerName.trim(),
      p_customer_phone: data.customerPhone.trim(),
      p_service_id: data.serviceId,
      p_barber_id: data.barberId,
      p_date: data.date,
      p_time: data.time,
      p_notes: data.notes?.trim() || "",
    });
    throwIfError(error);
    this.setLastUsedPhone(data.customerPhone);
    return mapAppointment(row as DatabaseAppointment);
  },

  async updateAppointmentStatus(id: string, status: AppointmentStatus): Promise<void> {
    const { data, error } = await getSupabaseClient()
      .from("appointments")
      .update({ status })
      .eq("id", id)
      .select("id")
      .single();
    throwIfError(error);
    if (!data) throw new Error("Agendamento não encontrado.");
  },

  async deleteAppointment(id: string): Promise<void> {
    const { data, error } = await getSupabaseClient()
      .from("appointments")
      .delete()
      .eq("id", id)
      .select("id")
      .single();
    throwIfError(error);
    if (!data) throw new Error("Agendamento não encontrado.");
  },

  async getBlockedSlots(): Promise<BlockedSlot[]> {
    const { data, error } = await getSupabaseClient()
      .from("blocked_slots")
      .select("*")
      .order("slot_date")
      .order("slot_time");
    throwIfError(error);
    return (data || []).map((row) => ({
      id: row.id,
      barberId: row.barber_id,
      date: row.slot_date,
      time: row.slot_time,
      reason: row.reason,
    }));
  },

  async addBlockedSlot(slot: Omit<BlockedSlot, "id">): Promise<BlockedSlot> {
    const { data, error } = await getSupabaseClient()
      .from("blocked_slots")
      .insert({
        barber_id: slot.barberId,
        slot_date: slot.date,
        slot_time: slot.time,
        reason: slot.reason,
      })
      .select("*")
      .single();
    throwIfError(error);
    return {
      id: data.id,
      barberId: data.barber_id,
      date: data.slot_date,
      time: data.slot_time,
      reason: data.reason,
    };
  },

  async removeBlockedSlot(id: string): Promise<void> {
    const { data, error } = await getSupabaseClient()
      .from("blocked_slots")
      .delete()
      .eq("id", id)
      .select("id")
      .single();
    throwIfError(error);
    if (!data) throw new Error("Bloqueio não encontrado.");
  },

  async getAvailableTimes(
    date: string,
    barberId: string
  ): Promise<{ time: string; available: boolean; reason?: string }[]> {
    const { data, error } = await getSupabaseClient().rpc("get_available_times", {
      p_date: date,
      p_barber_id: barberId,
    });
    throwIfError(error);
    return (data || []).map((slot) => ({
      time: slot.time,
      available: slot.available,
      reason: slot.reason || undefined,
    }));
  },

  async getCustomerHistory(phone: string, code: string): Promise<{
    appointments: Appointment[];
    loyalty: CustomerLoyalty;
  }> {
    const { data, error } = await getSupabaseClient().rpc("get_customer_history", {
      p_phone: phone,
      p_code: code,
    });
    throwIfError(error);
    const appointments = (data || []).map(mapAppointment);
    const completed = appointments.filter((appointment) => appointment.status === "completed");
    return {
      appointments,
      loyalty: {
        phone,
        customerName: appointments[0]?.customerName || "Cliente BarberFlow",
        completedAppointmentsCount: completed.length,
        totalSpent: completed.reduce((total, appointment) => total + appointment.servicePrice, 0),
        freeCutsEarned: Math.floor(completed.length / 8),
        freeCutsUsed: 0,
      },
    };
  },

  async cancelCustomerAppointment(id: string, phone: string, code: string): Promise<void> {
    const { error } = await getSupabaseClient().rpc("cancel_customer_appointment", {
      p_appointment_id: id,
      p_phone: phone,
      p_code: code,
    });
    throwIfError(error);
  },

  async importLegacyData(): Promise<{ barbers: number; services: number; appointments: number; blockedSlots: number }> {
    const client = getSupabaseClient();
    const legacyBarbers = readLegacyArray<Barber>("barberflow_barbers_v1");
    const legacyServices = readLegacyArray<ServiceItem>("barberflow_services_v1");
    const legacyAppointments = readLegacyArray<Appointment>("barberflow_appointments_v1")
      .filter((appointment) => !appointment.id.startsWith("seed-"));
    const legacyBlockedSlots = readLegacyArray<BlockedSlot>("barberflow_blocked_slots_v1");

    if (legacyBarbers.length) {
      const { error } = await client.from("barbers").upsert(legacyBarbers.map((barber) => ({
        id: barber.id,
        name: barber.name,
        role: barber.role,
        specialty: barber.specialty,
        avatar: barber.avatar,
        rating: barber.rating,
        review_count: barber.reviewCount,
        bio: barber.bio,
        available_days: barber.availableDays,
      })));
      throwIfError(error);
    }

    if (legacyServices.length) {
      const { error } = await client.from("services").upsert(legacyServices.map((service) => ({
        id: service.id,
        name: service.name,
        category: service.category,
        price: service.price,
        duration_minutes: service.durationMinutes,
        description: service.description,
        popular: service.popular ?? false,
      })));
      throwIfError(error);
    }

    const legacyCompanySettings = localStorage.getItem("barberflow_company_settings_v1");
    if (legacyCompanySettings) {
      const settings = JSON.parse(legacyCompanySettings) as CompanySettings;
      const { error } = await client.from("company_settings").upsert({
        id: 1,
        name: settings.name,
        slogan: settings.slogan,
        logo_url: settings.logoUrl || "",
        phone: settings.phone,
        address: settings.address,
        open_hours: settings.openHours,
      });
      throwIfError(error);
    }

    const { data: existingAppointments, error: appointmentsError } = await client
      .from("appointments")
      .select("code");
    throwIfError(appointmentsError);
    const appointmentCodes = new Set(
      (existingAppointments || []).map((appointment) => appointment.code.toUpperCase())
    );
    const appointmentsToImport = legacyAppointments
      .filter((appointment) => {
        const code = appointment.code?.toUpperCase();
        if (!code || appointmentCodes.has(code)) return false;
        appointmentCodes.add(code);
        return true;
      })
      .map((appointment) => ({
        code: appointment.code,
        customer_name: appointment.customerName,
        customer_phone: appointment.customerPhone,
        service_id: appointment.serviceId,
        service_name: appointment.serviceName,
        service_price: appointment.servicePrice,
        service_duration: appointment.serviceDuration,
        barber_id: appointment.barberId,
        barber_name: appointment.barberName,
        appointment_date: appointment.date,
        appointment_time: appointment.time,
        status: appointment.status,
        notes: appointment.notes || "",
        created_at: appointment.createdAt,
      }));

    if (appointmentsToImport.length) {
      const { error } = await client.from("appointments").insert(appointmentsToImport);
      throwIfError(error);
    }

    const { data: existingBlockedSlots, error: blockedSlotsError } = await client
      .from("blocked_slots")
      .select("barber_id,slot_date,slot_time,reason");
    throwIfError(blockedSlotsError);
    const blockedSlotKeys = new Set(
      (existingBlockedSlots || []).map((slot) => `${slot.barber_id}|${slot.slot_date}|${slot.slot_time}|${slot.reason}`)
    );
    const blockedSlotsToImport = legacyBlockedSlots
      .filter((slot) => {
        const key = `${slot.barberId}|${slot.date}|${slot.time}|${slot.reason}`;
        if (blockedSlotKeys.has(key)) return false;
        blockedSlotKeys.add(key);
        return true;
      })
      .map((slot) => ({
        barber_id: slot.barberId,
        slot_date: slot.date,
        slot_time: slot.time,
        reason: slot.reason,
      }));

    if (blockedSlotsToImport.length) {
      const { error } = await client.from("blocked_slots").insert(blockedSlotsToImport);
      throwIfError(error);
    }

    return {
      barbers: legacyBarbers.length,
      services: legacyServices.length,
      appointments: appointmentsToImport.length,
      blockedSlots: blockedSlotsToImport.length,
    };
  },

  getLastUsedPhone(): string {
    return localStorage.getItem("barberflow_last_phone_v1") || "";
  },

  setLastUsedPhone(phone: string): void {
    localStorage.setItem("barberflow_last_phone_v1", phone);
  },

  async resetSchedulingData(): Promise<void> {
    const { error } = await getSupabaseClient().rpc("reset_scheduling_data");
    throwIfError(error);
    localStorage.removeItem("barberflow_last_phone_v1");
  },
};

export { mapErrorMessage };
