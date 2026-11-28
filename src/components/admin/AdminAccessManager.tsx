import { type FormEvent, useCallback, useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";

type AdminAccessStatus = "active" | "pending";

type AdminAccess = {
  email: string;
  status: AdminAccessStatus;
  isCurrentUser: boolean;
};

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return "Não foi possível gerenciar os administradores.";
}

function parseAdminAccess(data: unknown): AdminAccess[] {
  if (!Array.isArray(data)) {
    throw new Error("Resposta inválida ao carregar os administradores.");
  }

  return data.map((item: unknown) => {
    if (typeof item !== "object" || item === null) {
      throw new Error("Resposta inválida ao carregar os administradores.");
    }

    const row = item as Record<string, unknown>;
    if (
      typeof row.email !== "string" ||
      (row.status !== "active" && row.status !== "pending") ||
      typeof row.is_current_user !== "boolean"
    ) {
      throw new Error("Resposta inválida ao carregar os administradores.");
    }

    return {
      email: row.email,
      status: row.status,
      isCurrentUser: row.is_current_user,
    };
  });
}

export const AdminAccessManager = () => {
  const [adminAccess, setAdminAccess] = useState<AdminAccess[]>([]);
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [removingEmail, setRemovingEmail] = useState<string | null>(null);

  const refreshAdminAccess = useCallback(async (showLoading = false) => {
    if (showLoading) setIsLoading(true);
    try {
      const { data, error } = await getSupabaseClient().rpc("list_admin_access");
      if (error) throw new Error(error.message);
      setAdminAccess(parseAdminAccess(data));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAdminAccess(true);
  }, [refreshAdminAccess]);

  const handleAddAdmin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      toast.error("Informe o e-mail que deseja autorizar.");
      return;
    }

    setIsSaving(true);
    try {
      const { data, error } = await getSupabaseClient().rpc("grant_admin_access", {
        p_email: normalizedEmail,
      });
      if (error) throw new Error(error.message);

      toast.success(
        data === "active"
          ? "Acesso de administrador liberado para esse e-mail."
          : "Convite criado. O usuário poderá criar a conta com esse e-mail."
      );
      setEmail("");
      await refreshAdminAccess();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveAdmin = async (entry: AdminAccess) => {
    const action = entry.status === "active" ? "revogar o acesso de" : "cancelar o convite de";
    if (!window.confirm(`Deseja ${action} ${entry.email}?`)) return;

    setRemovingEmail(entry.email);
    try {
      const { error } = await getSupabaseClient().rpc("revoke_admin_access", {
        p_email: entry.email,
      });
      if (error) throw new Error(error.message);

      toast.success(
        entry.status === "active"
          ? "Acesso de administrador revogado."
          : "Convite cancelado."
      );
      await refreshAdminAccess();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setRemovingEmail(null);
    }
  };

  const activeAdminCount = adminAccess.filter((entry) => entry.status === "active").length;

  return (
    <Card className="border-zinc-200/90 dark:border-zinc-800">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-zinc-500" /> Administradores autorizados
        </CardTitle>
        <CardDescription className="text-xs">
          Autorize e remova e-mails com acesso ao painel. O último administrador e sua própria conta não podem ser removidos.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleAddAdmin} className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1">
            <Label htmlFor="admin-access-email" className="text-xs font-semibold mb-1.5 block">
              E-mail autorizado
            </Label>
            <Input
              id="admin-access-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nome@exemplo.com"
              disabled={isSaving}
            />
          </div>
          <Button type="submit" disabled={isSaving}>
            <UserPlus className="w-4 h-4 mr-2" />
            {isSaving ? "Salvando..." : "Autorizar e-mail"}
          </Button>
        </form>

        <p className="text-xs text-zinc-500">
          Se a conta já existir e estiver confirmada, o acesso é liberado imediatamente. Caso contrário, o e-mail ficará como convite até o usuário concluir o cadastro e confirmar o endereço.
        </p>

        {isLoading ? (
          <p className="text-sm text-zinc-500">Carregando acessos...</p>
        ) : adminAccess.length === 0 ? (
          <p className="text-sm text-zinc-500">Nenhum administrador ou convite encontrado.</p>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {adminAccess.map((entry) => {
              const cannotRemove =
                entry.isCurrentUser ||
                (entry.status === "active" && activeAdminCount <= 1) ||
                removingEmail === entry.email;

              return (
                <li
                  key={`${entry.status}:${entry.email}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200 break-all">
                      {entry.email}
                      {entry.isCurrentUser && (
                        <span className="ml-2 text-xs font-normal text-zinc-500">(você)</span>
                      )}
                    </p>
                    <span
                      className={
                        entry.status === "active"
                          ? "text-xs text-emerald-700 dark:text-emerald-400"
                          : "text-xs text-amber-700 dark:text-amber-400"
                      }
                    >
                      {entry.status === "active" ? "Administrador ativo" : "Convite pendente"}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={cannotRemove}
                    onClick={() => void handleRemoveAdmin(entry)}
                  >
                    {removingEmail === entry.email
                      ? "Removendo..."
                      : entry.status === "active"
                        ? "Revogar acesso"
                        : "Cancelar convite"}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
