import React, { useState } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { startDemoAdminSession } from "@/lib/adminDemoAuth";
import { Shield, Lock, LogIn } from "lucide-react";
import { toast } from "sonner";

interface AdminLoginProps {
  onLogin: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error("Preencha e-mail e senha.");
      return;
    }

    setIsLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();

      if (isRegistering) {
        if (normalizedEmail !== "dionisiosamuel61@gmail.com") {
          toast.error("O cadastro está reservado ao e-mail autorizado.");
          return;
        }
        if (password.length < 12) {
          toast.error("Use uma senha exclusiva com pelo menos 12 caracteres.");
          return;
        }

        const { data, error } = await getSupabaseClient().auth.signUp({
          email: normalizedEmail,
          password,
        });
        if (error) throw error;
        toast.success(
          data.session
            ? "Conta criada. Agora entre com seu e-mail e senha."
            : "Cadastro enviado. Confirme o e-mail antes de entrar."
        );
        setIsRegistering(false);
        setPassword("");
        return;
      }

      if (import.meta.env.DEV && normalizedEmail === "admin@admin") {
        if (password !== "barbershop") {
          toast.error("Credenciais do perfil de demonstração inválidas.");
          return;
        }
        startDemoAdminSession();
        onLogin();
        return;
      }

      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (error) throw error;
      const { data: adminRecord, error: adminError } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", data.user.id)
        .maybeSingle();
      if (adminError) throw adminError;
      if (!adminRecord) {
        await supabase.auth.signOut();
        toast.error("Esta conta não tem acesso de administrador.");
        return;
      }
      onLogin();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível entrar.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 px-4">
      <div className="max-w-md w-full bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-xl p-8 sm:p-10">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center mx-auto mb-4 font-bold shadow-xs">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">Acesso do Administrador</h2>
          <p className="text-sm text-zinc-500 mt-2">
            {isRegistering
              ? "Crie a conta para o e-mail administrativo autorizado."
              : "Entre com a conta de administrador cadastrada."}
            {!isRegistering && import.meta.env.DEV && " Em desenvolvimento local, use o perfil de demonstração."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="email" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
              <UserIcon className="w-3.5 h-3.5 text-zinc-400" />
              E-mail
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="admin@barbearia.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
              disabled={isLoading}
            />
          </div>

          <div>
            <Label htmlFor="password" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
              <Lock className="w-3.5 h-3.5 text-zinc-400" />
              Senha
            </Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={isRegistering ? 12 : undefined}
              className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
              disabled={isLoading}
            />
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full bg-zinc-950 hover:bg-zinc-800 text-white font-semibold py-3 text-sm shadow-sm disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <LogIn className="w-4 h-4 mr-2 animate-spin" />
                Entrando...
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4 mr-2" />
                {isRegistering ? "Criar conta admin" : "Entrar no Painel"}
              </>
            )}
          </Button>
        </form>

        <Button
          type="button"
          variant="ghost"
          className="w-full mt-2 text-sm"
          disabled={isLoading}
          onClick={() => setIsRegistering((registering) => !registering)}
        >
          {isRegistering ? "Voltar para o login" : "Criar conta admin"}
        </Button>

        <div className="mt-8 pt-6 border-t border-zinc-200/80 dark:border-zinc-800 text-center">
          <p className="text-[10px] text-zinc-400">
            Os clientes não precisam de login para agendar.
          </p>
        </div>
      </div>
    </div>
  );
};

function UserIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
