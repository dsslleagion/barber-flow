import React, { useState, useRef, useEffect } from "react";
import { BarbershopStorage, DEFAULT_COMPANY_SETTINGS } from "@/services/barbershopStorage";
import { AdminAccessManager } from "@/components/admin/AdminAccessManager";
import { getSupabaseClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { User, Mail, Lock, Save, Eye, EyeOff, Building, Upload, X, Scissors, Trash2, AlertTriangle, Database } from "lucide-react";
import { toast } from "sonner";
import { CompanySettings } from "@/types/barbershop";

export const AdminSettings: React.FC = () => {
  const [companySettings, setCompanySettings] = useState<CompanySettings>(
    DEFAULT_COMPANY_SETTINGS
  );
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      BarbershopStorage.getCompanySettings(),
      getSupabaseClient().auth.getUser(),
    ])
      .then(([settings, { data, error }]) => {
        if (error) throw error;
        setCompanySettings(settings);
        setEmail(data.user?.email || "");
      })
      .catch((error: unknown) => toast.error(BarbershopStorage.getErrorMessage(error)));
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Arquivo muito grande. Máximo 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      setIsUploading(true);
      try {
        const updated = await BarbershopStorage.saveCompanySettings({ logoUrl: base64 });
        setCompanySettings(updated);
        toast.success("Logo atualizado com sucesso!");
        window.dispatchEvent(new CustomEvent("company-settings-updated"));
      } catch (error) {
        toast.error(BarbershopStorage.getErrorMessage(error));
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!email.trim() || !email.includes("@")) {
      toast.error("Informe um e-mail válido.");
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      toast.error("As senhas não coincidem.");
      return;
    }
    if (newPassword && newPassword.length < 6) {
      toast.error("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    setIsLoading(true);
    try {
      const currentUser = await getSupabaseClient().auth.getUser();
      if (currentUser.error) throw currentUser.error;

      const settings = await BarbershopStorage.saveCompanySettings(companySettings);
      setCompanySettings(settings);

      if (email.trim() !== currentUser.data.user?.email || newPassword) {
        const { error } = await getSupabaseClient().auth.updateUser({
          email: email.trim(),
          ...(newPassword ? { password: newPassword } : {}),
        });
        if (error) throw error;
      }

      toast.success("Configurações atualizadas com sucesso!");
      setNewPassword("");
      setConfirmPassword("");
      window.dispatchEvent(new CustomEvent("company-settings-updated"));
    } catch (error) {
      toast.error(BarbershopStorage.getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompanyFieldChange = (
    field: keyof CompanySettings,
    value: string
  ) => {
    const updated = { ...companySettings, [field]: value };
    setCompanySettings(updated);
  };

  const handleRemoveLogo = async () => {
    try {
      const updated = await BarbershopStorage.saveCompanySettings({ logoUrl: "" });
      setCompanySettings(updated);
      window.dispatchEvent(new CustomEvent("company-settings-updated"));
    } catch (error) {
      toast.error(BarbershopStorage.getErrorMessage(error));
    }
  };

  const handleImportLegacyData = async () => {
    if (!window.confirm("Importar barbeiros, serviços, agendamentos e bloqueios guardados neste navegador? Os exemplos de agendamento serão ignorados e nada será apagado.")) {
      return;
    }

    setIsImporting(true);
    try {
      const imported = await BarbershopStorage.importLegacyData();
      toast.success(
        `Importação concluída: ${imported.barbers} barbeiros, ${imported.services} serviços, ${imported.appointments} agendamentos e ${imported.blockedSlots} bloqueios.`
      );
      window.dispatchEvent(new CustomEvent("company-settings-updated"));
    } catch (error) {
      toast.error(BarbershopStorage.getErrorMessage(error));
    } finally {
      setIsImporting(false);
    }
  };
  
    const handleResetData = async () => {
      if (
        window.confirm(
          "ATENÇÃO: Esta ação é IRREVERSÍVEL!\n\nSerão excluídos PERMANENTEMENTE:\n• Todos os agendamentos (confirmados, concluídos, cancelados)\n• Todos os horários bloqueados / intervalos\n• Histórico de fidelidade dos clientes\n• Último telefone usado\n\nBarbeiros, serviços, credenciais de admin e configurações da empresa SERÃO MANTIDOS.\n\nTem certeza que deseja continuar?"
        )
      ) {
        try {
          await BarbershopStorage.resetSchedulingData();
          toast.success("Dados de agendamento resetados com sucesso! A página será recarregada.");
          setTimeout(() => window.location.reload(), 1500);
        } catch (error) {
          toast.error(BarbershopStorage.getErrorMessage(error));
        }
      }
    };
  
    // Listen for company settings updates from other components
  useEffect(() => {
    const handler = (e: CustomEvent) => {
      if (e.type === "company-settings-updated") {
        BarbershopStorage.getCompanySettings()
          .then(setCompanySettings)
          .catch((error: unknown) => toast.error(BarbershopStorage.getErrorMessage(error)));
      }
    };
    window.addEventListener("company-settings-updated", handler);
    return () => window.removeEventListener("company-settings-updated", handler);
  }, []);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-bold text-zinc-950 dark:text-white">Configurações</h2>
        <p className="text-sm text-zinc-500 mt-1">
          Gerencie as configurações do seu negócio.
        </p>
      </div>

      <Card className="border-zinc-200/90 dark:border-zinc-800">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Building className="w-4 h-4 text-zinc-500" /> Dados da Empresa
          </CardTitle>
          <CardDescription className="text-xs">
            Configure as informações da sua barbearia.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Logo Upload */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              {companySettings.logoUrl ? (
                <img
                  src={companySettings.logoUrl}
                  alt="Logo da Barbearia"
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-zinc-200 dark:border-zinc-800"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center border-2 border-dashed border-zinc-300 dark:border-zinc-700">
                  <Scissors className="w-8 h-8 text-zinc-400" />
                </div>
              )}
              {companySettings.logoUrl && (
                <button
                  type="button"
                  onClick={handleRemoveLogo}
                  className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleLogoUpload}
            />
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-semibold px-4 w-full sm:w-auto"
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" /> Fazer Upload do Logo
            </Button>
            <p className="text-[11px] text-zinc-500">PNG, JPG ou SVG. Máximo 2MB.</p>
          </div>

          <div className="grid grid-cols-1 gap-4">
                      <div>
                        <Label htmlFor="company-name" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
                          <Building className="w-3.5 h-3.5 text-zinc-400" /> Nome da Empresa
                        </Label>
                        <Input
                          id="company-name"
                          value={companySettings.name}
                          onChange={(e) => handleCompanyFieldChange("name", e.target.value)}
                          className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 w-full"
                        />
                      </div>
          
                      <div>
                        <Label htmlFor="company-phone" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
                          <Building className="w-3.5 h-3.5 text-zinc-400" /> Telefone WhatsApp
                        </Label>
                        <Input
                          id="company-phone"
                          value={companySettings.phone}
                          onChange={(e) => handleCompanyFieldChange("phone", e.target.value)}
                          className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 w-full"
                        />
                      </div>
                    </div>

          <div>
            <Label htmlFor="company-slogan" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
              <Building className="w-3.5 h-3.5 text-zinc-400" /> Slogan
            </Label>
            <Input
              id="company-slogan"
              value={companySettings.slogan}
              onChange={(e) => handleCompanyFieldChange("slogan", e.target.value)}
              className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
            />
          </div>

          <div>
            <Label htmlFor="company-address" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
              <Building className="w-3.5 h-3.5 text-zinc-400" /> Endereço
            </Label>
            <Input
              id="company-address"
              value={companySettings.address}
              onChange={(e) => handleCompanyFieldChange("address", e.target.value)}
              className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
            />
          </div>

          <div>
            <Label htmlFor="company-hours" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
              <Building className="w-3.5 h-3.5 text-zinc-400" /> Horário de Funcionamento
            </Label>
            <Input
              id="company-hours"
              value={companySettings.openHours}
              onChange={(e) => handleCompanyFieldChange("openHours", e.target.value)}
              className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
            />
          </div>
        </CardContent>
      </Card>

      <AdminAccessManager />

      <Card className="border-zinc-200/90 dark:border-zinc-800">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <User className="w-4 h-4 text-zinc-500" /> Dados do Administrador
          </CardTitle>
          <CardDescription className="text-xs">
            O acesso ao painel usa a conta de administrador autenticada no Supabase.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="email" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
              <Mail className="w-3.5 h-3.5 text-zinc-400" /> E-mail de Acesso
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
            />
            <p className="text-[11px] text-zinc-500 mt-1">
              A alteração do e-mail pode exigir confirmação pelo endereço novo.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="border-zinc-200/90 dark:border-zinc-800">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Lock className="w-4 h-4 text-zinc-500" /> Alterar Senha
                </CardTitle>
                <CardDescription className="text-xs">
                  Deixe em branco se não quiser alterar a senha atual.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="new-password" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
                    <Lock className="w-3.5 h-3.5 text-zinc-400" /> Nova Senha
                  </Label>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 pr-10"
                      placeholder="Mínimo 6 caracteres"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <Label htmlFor="confirm-password" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
                    <Lock className="w-3.5 h-3.5 text-zinc-400" /> Confirmar Nova Senha
                  </Label>
                  <Input
                    id="confirm-password"
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
                  />
                </div>
              </CardContent>
            </Card>
      
            <Card className="border-zinc-200/90 dark:border-zinc-800">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Database className="w-4 h-4 text-zinc-500" /> Importar dados deste navegador
                </CardTitle>
                <CardDescription className="text-xs">
                  Transfere dados antigos do localStorage para o Supabase. Os agendamentos de demonstração são ignorados; credenciais antigas não são importadas.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleImportLegacyData}
                  disabled={isImporting}
                >
                  <Database className="w-3.5 h-3.5 mr-1.5" />
                  {isImporting ? "Importando..." : "Importar dados antigos"}
                </Button>
              </CardContent>
            </Card>

            {/* Reset Data Section */}
            <Card className="border-rose-200/90 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-950/20">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2 text-rose-700 dark:text-rose-400">
                  <AlertTriangle className="w-4 h-4" /> Resetar Dados de Agendamento
                </CardTitle>
                <CardDescription className="text-xs text-rose-600 dark:text-rose-500">
                  Exclui todos os agendamentos, horários bloqueados e histórico de fidelidade. Mantém barbeiros, serviços, credenciais e configurações da empresa.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">O que será excluído:</p>
                    <ul className="text-[11px] text-zinc-500 mt-1 space-y-0.5 list-disc list-inside">
                      <li>Todos os agendamentos (confirmados, concluídos, cancelados)</li>
                      <li>Horários bloqueados / intervalos</li>
                      <li>Histórico de fidelidade dos clientes</li>
                      <li>Último telefone usado</li>
                    </ul>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleResetData}
                    className="bg-rose-600 hover:bg-rose-700 text-white"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                    Resetar Agendamentos
                  </Button>
                </div>
              </CardContent>
            </Card>
      
            <div className="flex justify-end">
              <Button
                onClick={handleSave}
                disabled={isLoading}
                className="bg-zinc-950 hover:bg-zinc-800 text-white font-semibold px-6 w-full sm:w-auto"
              >
                <Save className="w-4 h-4 mr-2" /> {isLoading ? "Salvando..." : "Salvar Alterações"}
              </Button>
            </div>
          </div>
        );
      };