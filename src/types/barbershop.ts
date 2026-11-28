export interface Barber {
  id: string;
  name: string;
  role: string;
  specialty: string;
  avatar: string;
  rating: number;
  reviewCount: number;
  bio: string;
  availableDays: number[]; // 0 = domingo, 1 = segunda, etc.
}

export interface ServiceItem {
  id: string;
  name: string;
  category: "corte" | "barba" | "combo" | "tratamento";
  price: number;
  durationMinutes: number;
  description: string;
  popular?: boolean;
}

export type AppointmentStatus = "confirmed" | "completed" | "cancelled";

export interface Appointment {
  id: string;
  code: string; // Código aleatório de confirmação, por exemplo BF-A1B2C3D4E5F6
  customerName: string;
  customerPhone: string;
  serviceId: string;
  serviceName: string;
  servicePrice: number;
  serviceDuration: number;
  barberId: string;
  barberName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  status: AppointmentStatus;
  notes?: string;
  createdAt: string;
}

export interface BlockedSlot {
  id: string;
  barberId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  reason: string;
}

export interface CustomerLoyalty {
  phone: string;
  customerName: string;
  completedAppointmentsCount: number;
  totalSpent: number;
  freeCutsEarned: number;
  freeCutsUsed: number;
}

export interface CompanySettings {
  name: string;
  slogan: string;
  logoUrl?: string; // Base64 data URI or image URL
  phone: string; // WhatsApp business phone (digits or formatted)
  address: string;
  openHours: string;
}
