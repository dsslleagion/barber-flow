import React, { useState, useEffect } from "react";
import { BarbershopStorage, DEFAULT_COMPANY_SETTINGS } from "@/services/barbershopStorage";
import { Barber, ServiceItem, Appointment, CompanySettings } from "@/types/barbershop";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { LoyaltyHistoryView } from "@/components/loyalty/LoyaltyHistoryView";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { MadeWithDyad } from "@/components/made-with-dyad";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { normalizeWhatsAppPhone } from "@/lib/utils";
import { toast } from "sonner";
import {
  Scissors,
  Calendar,
  Award,
  LayoutDashboard,
  Clock,
  MapPin,
  Phone,
  Sparkles,
  Star,
  Coffee,
  Wifi,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Menu,
  X
} from "lucide-react";

type ActiveTab = "booking" | "loyalty" | "admin";

const Index = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>("booking");
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loyaltyPhone, setLoyaltyPhone] = useState<string>("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [companySettings, setCompanySettings] = useState<CompanySettings>(DEFAULT_COMPANY_SETTINGS);
  const [databaseError, setDatabaseError] = useState("");
  
  useEffect(() => {
    try {
      localStorage.removeItem("barberflow_admin_auth_v1");
      localStorage.removeItem("barberflow_admin_logged_in");
    } catch (error) {
      toast.error(BarbershopStorage.getErrorMessage(error));
    }

    Promise.all([
      BarbershopStorage.getBarbers(),
      BarbershopStorage.getServices(),
      BarbershopStorage.getCompanySettings(),
    ])
      .then(([loadedBarbers, loadedServices, settings]) => {
        setBarbers(loadedBarbers);
        setServices(loadedServices);
        setCompanySettings(settings);
        setDatabaseError("");
      })
      .catch((error: unknown) => {
        const message = BarbershopStorage.getErrorMessage(error);
        setDatabaseError(message);
        toast.error(message);
      });
  }, []);
  
  useEffect(() => {
    const handler = () => {
      BarbershopStorage.getCompanySettings()
        .then(setCompanySettings)
        .catch((error: unknown) => toast.error(BarbershopStorage.getErrorMessage(error)));
    };
    window.addEventListener("company-settings-updated", handler);
    return () => window.removeEventListener("company-settings-updated", handler);
  }, []);

  const handleNavigateToLoyalty = (phone: string) => {
    setLoyaltyPhone(phone);
    setActiveTab("loyalty");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBookingSuccess = (_appointment: Appointment) => {
    BarbershopStorage.getBarbers()
      .then(setBarbers)
      .catch((error: unknown) => toast.error(BarbershopStorage.getErrorMessage(error)));
  };

  const companyWhatsAppPhone = normalizeWhatsAppPhone(companySettings.phone);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col font-sans selection:bg-zinc-900 selection:text-white">
      {/* Top Banner Bar */}
            <div className="bg-zinc-950 text-zinc-300 text-xs py-2 px-4 border-b border-zinc-800">
                          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
                            <div className="flex items-center gap-4 text-[11px] sm:text-xs">
                              <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                Aberto hoje das {companySettings.openHours}
                              </span>
                              <span className="hidden sm:inline-flex items-center gap-1 text-zinc-400">
                                <MapPin className="w-3.5 h-3.5" />
                                {companySettings.address}
                              </span>
                            </div>
            
                            <div className="flex items-center gap-4 text-[11px]">
                              {companyWhatsAppPhone && (
                                <>
                                  <a
                                    href={`https://wa.me/${companyWhatsAppPhone}?text=Olá!%20Gostaria%20de%20tirar%20uma%20dúvida.`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-white flex items-center gap-1 transition-colors"
                                  >
                                    <Phone className="w-3 h-3 text-emerald-400" />
                                    WhatsApp: {companySettings.phone.trim()}
                                  </a>
                                  <span className="text-zinc-600 hidden sm:inline">•</span>
                                </>
                              )}
                              <span className="text-zinc-400 hidden sm:inline">Wi-Fi & Café Gourmet Cortesia</span>
                            </div>
                          </div>
                        </div>

      {/* Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("booking");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex items-center gap-2.5 group text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center font-bold shadow-xs transition-transform group-hover:scale-105 overflow-hidden">
              {companySettings.logoUrl ? (
                <img
                  src={companySettings.logoUrl}
                  alt="Logo da Barbearia"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Scissors className="w-5 h-5 -rotate-45" />
              )}
            </div>
            <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold tracking-tight text-base sm:text-lg text-zinc-950 dark:text-white leading-none truncate max-w-[140px] sm:max-w-none">
                              {companySettings.name}
                            </span>
                          </div>
                          <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-400 block mt-0.5 truncate max-w-[140px] sm:max-w-none">
                            {companySettings.slogan}
                          </span>
                        </div>
          </button>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/60 p-1 rounded-xl border border-zinc-200/60 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setActiveTab("booking")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "booking"
                  ? "bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 hover:bg-white/50 dark:hover:bg-zinc-800"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Agendar Horário
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("loyalty")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "loyalty"
                  ? "bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 hover:bg-white/50 dark:hover:bg-zinc-800"
              }`}
            >
              <Award className="w-3.5 h-3.5 text-amber-500" />
              Meus Cortes & Fidelidade
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("admin")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "admin"
                  ? "bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 hover:bg-white/50 dark:hover:bg-zinc-800"
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-zinc-500" />
              Painel do Barbeiro
            </button>
          </nav>

          {/* CTA Action button */}
          <div className="hidden md:flex items-center gap-2">
            {activeTab !== "booking" && (
              <Button
                onClick={() => setActiveTab("booking")}
                className="bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold px-4 shadow-sm"
              >
                Novo Agendamento
              </Button>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab("booking");
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-semibold ${
                activeTab === "booking"
                  ? "bg-zinc-900 text-white"
                  : "bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
              }`}
            >
              <span className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Agendar Horário
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("loyalty");
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-semibold ${
                activeTab === "loyalty"
                  ? "bg-zinc-900 text-white"
                  : "bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
              }`}
            >
              <span className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-500" />
                Meus Cortes & Fidelidade
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("admin");
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-semibold ${
                activeTab === "admin"
                  ? "bg-zinc-900 text-white"
                  : "bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
              }`}
            >
              <span className="flex items-center gap-2">
                <LayoutDashboard className="w-4 h-4 text-zinc-500" />
                Painel do Barbeiro
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 pb-16">
        {databaseError && (
          <div role="alert" className="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
            <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              Não foi possível carregar os dados do Supabase: {databaseError}. Configure as variáveis de ambiente e execute o esquema do banco.
            </div>
          </div>
        )}
        {activeTab === "booking" && (
          <div className="space-y-12">
            {/* Hero Section */}
            <section className="relative overflow-hidden pt-8 pb-10 sm:pt-14 sm:pb-14 border-b border-zinc-200/70 dark:border-zinc-800 bg-gradient-to-b from-white via-zinc-50/50 to-zinc-50 dark:from-zinc-900 dark:via-zinc-950 dark:to-zinc-950">
              <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Agendamento inteligente sem complicação</span>
                </div>

                <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-zinc-950 dark:text-white leading-[1.15] max-w-3xl mx-auto">
                  Seu estilo refinado no seu <span className="underline decoration-amber-500/80 underline-offset-8">próprio tempo</span>.
                </h1>

                <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-xl mx-auto leading-relaxed">
                  Escolha o serviço, selecione seu barbeiro de confiança e reserve seu horário em menos de 1 minuto. Sem filas, sem cadastro demorado.
                </p>

                {/* Quick Trust Badges */}
                <div className="pt-2 flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  <div className="flex items-center gap-1.5">
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                    <span><strong>4.98</strong> de avaliação média</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-zinc-500" />
                    <span>Horários pontuais sem espera</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Cancelamento grátis até 2h antes</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Booking Wizard Section */}
                        <section className="max-w-5xl mx-auto px-4 sm:px-6 -mt-4">
                          <BookingWizard
                            services={services}
                            barbers={barbers}
                            companyPhone={companySettings.phone}
                            onBookingSuccess={handleBookingSuccess}
                            onNavigateToLoyalty={handleNavigateToLoyalty}
                          />
                        </section>
            
                        {/* Team Showcase */}
                        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
                          <div className="text-center max-w-lg mx-auto mb-8 space-y-1">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                              Nossos Especialistas
                            </span>
                            <h3 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
                              Mestres da Tesoura e Navalha
                            </h3>
                            <p className="text-xs sm:text-sm text-zinc-500">
                              Profissionais treinados nas mais recentes técnicas de visagismo e barbearia clássica.
                            </p>
                          </div>
            
                          <div className="grid grid-cols-1 gap-4">
                            {barbers.map((barber) => (
                              <div
                                key={barber.id}
                                className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:border-zinc-400 transition-all text-center space-y-3"
                              >
                                <div className="relative w-16 h-16 mx-auto">
                                  <img
                                    src={barber.avatar}
                                    alt={barber.name}
                                    className="w-16 h-16 rounded-full object-cover border-2 border-white dark:border-zinc-800 shadow-sm"
                                  />
                                  <span className="absolute bottom-0 right-0 bg-emerald-500 w-3 h-3 rounded-full border-2 border-white dark:border-zinc-900" />
                                </div>
            
                                <div>
                                  <h4 className="font-bold text-base text-zinc-900 dark:text-white">
                                    {barber.name}
                                  </h4>
                                  <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                                    {barber.role}
                                  </p>
                                  <p className="text-xs text-zinc-500 mt-2 line-clamp-2">
                                    {barber.bio}
                                  </p>
                                </div>
            
                                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-medium">
                                  <span className="flex items-center text-amber-500 font-bold">
                                    <Star className="w-3 h-3 fill-amber-500 mr-1" />
                                    {barber.rating.toFixed(2)}
                                  </span>
                                  <span className="text-zinc-400 text-[10px]">
                                    {barber.reviewCount} cortes avaliados
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </section>

            {/* Studio Amenities */}
            <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-4">
              <div className="bg-zinc-900 text-white rounded-2xl p-6 sm:p-10 border border-zinc-800 shadow-md">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center sm:text-left">
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center shrink-0 text-amber-400">
                      <Coffee className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">Café Gourmet & Cerveja</h4>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Espresso italiano, água com gás e cervejas artesanais selecionadas cortesia.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center shrink-0 text-amber-400">
                      <Wifi className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">Espaço Conectado</h4>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Wi-Fi ultrarrápido de 500 Mbps e tomadas/USB para você trabalhar enquanto espera.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center shrink-0 text-amber-400">
                      <Award className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">Clube de Fidelidade</h4>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        A cada 8 cortes realizados você ganha 1 corte completo grátis no app.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {activeTab === "loyalty" && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8">
            <LoyaltyHistoryView
              initialPhone={loyaltyPhone}
              companyPhone={companySettings.phone}
              onBookAgain={() => {
                setActiveTab("booking");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          </div>
        )}

        {activeTab === "admin" && (
                  <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8">
                    <AdminLayout onLogout={() => setActiveTab("booking")} />
                  </div>
                )}
      </main>

      {/* Footer */}
            <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-10 px-4 sm:px-6 text-xs text-zinc-500">
              <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center font-bold overflow-hidden">
                    {companySettings.logoUrl ? (
                      <img
                        src={companySettings.logoUrl}
                        alt="Logo da Barbearia"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Scissors className="w-4 h-4 -rotate-45" />
                    )}
                  </div>
                  <span className="font-bold text-sm text-zinc-900 dark:text-white">
                    {companySettings.name}
                  </span>
                  <span className="text-zinc-400">© {new Date().getFullYear()} • Todos os direitos reservados</span>
                </div>

          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => {
                setActiveTab("booking");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Agendar Horário
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("loyalty");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Cartão Fidelidade
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("admin");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Área do Barbeiro
            </button>
          </div>
        </div>
      </footer>

      <MadeWithDyad />
    </div>
  );
};

export default Index;
