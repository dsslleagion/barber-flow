import React, { useState, useEffect } from "react";
import { BarbershopStorage, DEFAULT_COMPANY_SETTINGS } from "@/services/barbershopStorage";
import { clearDemoAdminSession, isDemoAdminSession } from "@/lib/adminDemoAuth";
import { getSupabaseClient } from "@/lib/supabase";
import { Barber, CompanySettings, ServiceItem } from "@/types/barbershop";
import { AdminLogin } from "./AdminLogin";
import { BarberDashboard } from "./BarberDashboard";
import { BarberPlanner } from "./BarberPlanner";
import { AdminServiceManager } from "./AdminServiceManager";
import { AdminBarberManager } from "./AdminBarberManager";
import { AdminSettings } from "./AdminSettings";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LayoutDashboard, Scissors, Users, Settings, LogOut, ShieldCheck, CalendarDays } from "lucide-react";
import { toast } from "sonner";

interface AdminLayoutProps {
  onLogout: () => void;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ onLogout }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [companySettings, setCompanySettings] = useState<CompanySettings>(DEFAULT_COMPANY_SETTINGS);
  const [activeTab, setActiveTab] = useState<string>("dashboard");

  useEffect(() => {
    if (isDemoAdminSession()) {
      setIsAuthenticated(true);
      setIsCheckingSession(false);
      return;
    }

    let active = true;
    let subscription: { unsubscribe: () => void } | undefined;

    try {
      const supabase = getSupabaseClient();
      supabase.auth.getSession()
        .then(async ({ data, error }) => {
          if (error) throw error;
          if (!data.session) {
            if (active) setIsAuthenticated(false);
            return;
          }
          const { data: adminRecord, error: adminError } = await supabase
            .from("admin_users")
            .select("user_id")
            .eq("user_id", data.session.user.id)
            .maybeSingle();
          if (adminError) throw adminError;
          if (!adminRecord) {
            await supabase.auth.signOut();
            if (active) setIsAuthenticated(false);
            return;
          }
          if (active) setIsAuthenticated(true);
        })
        .catch((error: unknown) => {
          toast.error(BarbershopStorage.getErrorMessage(error));
        })
        .finally(() => {
          if (active) setIsCheckingSession(false);
        });

      const authState = supabase.auth.onAuthStateChange((_event, session) => {
        if (active && !session) setIsAuthenticated(false);
      });
      subscription = authState.data.subscription;
    } catch (error) {
      toast.error(BarbershopStorage.getErrorMessage(error));
      setIsCheckingSession(false);
    }

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    Promise.all([
      BarbershopStorage.getBarbers(),
      BarbershopStorage.getServices(),
      BarbershopStorage.getCompanySettings(),
    ])
      .then(([loadedBarbers, loadedServices, settings]) => {
        setBarbers(loadedBarbers);
        setServices(loadedServices);
        setCompanySettings(settings);
      })
      .catch((error: unknown) => toast.error(BarbershopStorage.getErrorMessage(error)));
  }, [isAuthenticated]);

  useEffect(() => {
    const handler = () => {
      BarbershopStorage.getCompanySettings()
        .then(setCompanySettings)
        .catch((error: unknown) => toast.error(BarbershopStorage.getErrorMessage(error)));
    };
    window.addEventListener("company-settings-updated", handler);
    return () => window.removeEventListener("company-settings-updated", handler);
  }, []);

  if (isCheckingSession) {
    return <div className="p-8 text-center text-sm text-zinc-500">Verificando sessão...</div>;
  }

  if (!isAuthenticated) {
    return <AdminLogin onLogin={() => setIsAuthenticated(true)} />;
  }

  const handleLogout = async () => {
    if (isDemoAdminSession()) {
      clearDemoAdminSession();
      setIsAuthenticated(false);
      onLogout();
      return;
    }

    try {
      const { error } = await getSupabaseClient().auth.signOut();
      if (error) throw error;
      setIsAuthenticated(false);
      onLogout();
    } catch (error) {
      toast.error(BarbershopStorage.getErrorMessage(error));
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Admin Header */}
      <header className="bg-white dark:bg-zinc-900 border-b border-zinc-200/90 dark:border-zinc-800 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center font-bold shadow-xs overflow-hidden">
              {companySettings.logoUrl ? (
                <img
                  src={companySettings.logoUrl}
                  alt="Logo da Barbearia"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
            </div>
            <div className="hidden sm:block">
                          <span className="font-extrabold tracking-tight text-lg text-zinc-950 dark:text-white leading-none">
                            {companySettings.name}
                          </span>
                          <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-400 block mt-0.5">
                            {companySettings.slogan}
                          </span>
                        </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-xs text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
            >
              <LogOut className="w-3.5 h-3.5 mr-1.5" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 p-1 h-auto rounded-xl w-full sm:w-auto overflow-x-auto overflow-scroll -mb-1 pb-1">
                                <TabsTrigger value="dashboard" className="flex items-center gap-1.5 text-xs py-2 shrink-0 whitespace-nowrap">
                        <LayoutDashboard className="w-3.5 h-3.5" />
                        Agenda
                      </TabsTrigger>
                      <TabsTrigger value="planner" className="flex items-center gap-1.5 text-xs py-2 shrink-0 whitespace-nowrap">
                        <CalendarDays className="w-3.5 h-3.5" />
                        Planner
                      </TabsTrigger>
                      <TabsTrigger value="services" className="flex items-center gap-1.5 text-xs py-2 shrink-0 whitespace-nowrap">
                        <Scissors className="w-3.5 h-3.5" />
                        Serviços
                      </TabsTrigger>
                      <TabsTrigger value="team" className="flex items-center gap-1.5 text-xs py-2 shrink-0 whitespace-nowrap">
                        <Users className="w-3.5 h-3.5" />
                        Equipe
                      </TabsTrigger>
                      <TabsTrigger value="settings" className="flex items-center gap-1.5 text-xs py-2 shrink-0 whitespace-nowrap">
                        <Settings className="w-3.5 h-3.5" />
                        Configurações
                      </TabsTrigger>
                    </TabsList>

          <TabsContent value="dashboard" className="mt-6">
                      <BarberDashboard
                        barbers={barbers}
                        services={services}
                        onRefreshData={async () => setBarbers(await BarbershopStorage.getBarbers())}
                      />
                    </TabsContent>
          
                    <TabsContent value="planner" className="mt-6">
                      <BarberPlanner
                        barbers={barbers}
                        services={services}
                        onRefreshData={async () => setBarbers(await BarbershopStorage.getBarbers())}
                      />
                    </TabsContent>
          
                    <TabsContent value="services" className="mt-6">
                      <AdminServiceManager onRefreshData={async () => setServices(await BarbershopStorage.getServices())} />
                    </TabsContent>

          <TabsContent value="team" className="mt-6">
                      <AdminBarberManager onRefreshData={async () => setBarbers(await BarbershopStorage.getBarbers())} />
          </TabsContent>

          <TabsContent value="settings" className="mt-6">
            <AdminSettings />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};
