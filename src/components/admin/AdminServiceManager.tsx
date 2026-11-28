import React, { useEffect, useState } from "react";
import { ServiceItem } from "@/types/barbershop";
import { BarbershopStorage } from "@/services/barbershopStorage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Edit3, DollarSign, Clock, Tag } from "lucide-react";
import { toast } from "sonner";

interface AdminServiceManagerProps {
  onRefreshData?: () => Promise<void> | void;
}

export const AdminServiceManager: React.FC<AdminServiceManagerProps> = ({ onRefreshData }) => {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [formData, setFormData] = useState<{
    name: string;
    category: ServiceItem["category"];
    price: string;
    durationMinutes: string;
    description: string;
    popular: boolean;
  }>({
    name: "",
    category: "corte",
    price: "",
    durationMinutes: "",
    description: "",
    popular: false,
  });

  const categories = [
    { value: "corte", label: "Corte" },
    { value: "barba", label: "Barba" },
    { value: "combo", label: "Combo" },
    { value: "tratamento", label: "Tratamento" },
  ];

  const reloadData = async () => {
    setServices(await BarbershopStorage.getServices());
    if (onRefreshData) await onRefreshData();
  };

  useEffect(() => {
    BarbershopStorage.getServices()
      .then(setServices)
      .catch((error: unknown) => toast.error(BarbershopStorage.getErrorMessage(error)));
  }, []);

  const openAdd = () => {
    setEditingService(null);
    setFormData({ name: "", category: "corte", price: "", durationMinutes: "", description: "", popular: false });
    setIsDialogOpen(true);
  };

  const openEdit = (service: ServiceItem) => {
    setEditingService(service);
    setFormData({
      name: service.name,
      category: service.category,
      price: service.price.toString(),
      durationMinutes: service.durationMinutes.toString(),
      description: service.description,
      popular: service.popular || false,
    });
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error("Informe o nome do serviço.");
      return;
    }
    const price = parseFloat(formData.price);
    const duration = parseInt(formData.durationMinutes, 10);
    if (isNaN(price) || price < 0) {
      toast.error("Informe um preço válido.");
      return;
    }
    if (isNaN(duration) || duration <= 0) {
      toast.error("Informe uma duração válida em minutos.");
      return;
    }

    const serviceData: Omit<ServiceItem, "id"> & { id?: string } = {
      id: editingService?.id,
      name: formData.name.trim(),
      category: formData.category,
      price,
      durationMinutes: duration,
      description: formData.description.trim(),
      popular: formData.popular,
    };

    try {
      await BarbershopStorage.saveService(serviceData);
      toast.success(editingService ? "Serviço atualizado com sucesso!" : "Serviço cadastrado com sucesso!");
      setIsDialogOpen(false);
      await reloadData();
    } catch (error) {
      toast.error(BarbershopStorage.getErrorMessage(error));
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Deseja realmente excluir este serviço? Agendamentos existentes manterão o histórico.")) {
      try {
        await BarbershopStorage.deleteService(id);
        toast.info("Serviço removido.");
        await reloadData();
      } catch (error) {
        toast.error(BarbershopStorage.getErrorMessage(error));
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-zinc-950 dark:text-white">Serviços e Preços</h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Gerencie o catálogo de serviços, preços e durações. Alterações refletem imediatamente no agendamento do cliente.
          </p>
        </div>
        <Button
          size="sm"
          onClick={openAdd}
          className="bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold"
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Novo Serviço
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4">
              {services.length === 0 ? (
                <div className="col-span-1 bg-white dark:bg-zinc-900 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl p-10 text-center">
                  <p className="text-zinc-500 text-sm">Nenhum serviço cadastrado.</p>
                </div>
              ) : (
                services.map((service) => (
                  <div
                    key={service.id}
                    className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:border-zinc-400 transition-all"
                  >
              <div className="flex items-center justify-between mb-3">
                <Badge
                  className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 ${
                    service.category === "combo"
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : service.category === "barba"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : service.category === "tratamento"
                      ? "bg-indigo-50 text-indigo-800 border-indigo-200"
                      : "bg-zinc-100 text-zinc-800 border-zinc-200"
                  }`}
                >
                  {service.category}
                </Badge>
                {service.popular && (
                  <Badge className="bg-zinc-950 text-white text-[10px] uppercase font-bold tracking-wider px-2 py-0.5">
                    Mais Pedido
                  </Badge>
                )}
              </div>

              <h4 className="font-bold text-base text-zinc-900 dark:text-white mb-1">{service.name}</h4>
              <p className="text-xs text-zinc-500 mb-4 line-clamp-2">{service.description}</p>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="flex items-center gap-2 p-2 rounded-lg bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800">
                  <DollarSign className="w-3.5 h-3.5 text-zinc-500" />
                  <span className="text-sm font-bold text-zinc-900 dark:text-white">R$ {service.price.toFixed(2).replace(".", ",")}</span>
                </div>
                <div className="flex items-center gap-2 p-2 rounded-lg bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800">
                  <Clock className="w-3.5 h-3.5 text-zinc-500" />
                  <span className="text-sm font-bold text-zinc-900 dark:text-white">{service.durationMinutes} min</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEdit(service)}
                  className="flex-1 text-xs border-zinc-200 dark:border-zinc-800"
                >
                  <Edit3 className="w-3 h-3 mr-1" />
                  Editar
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(service.id)}
                  className="flex-1 text-xs text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-3 h-3 mr-1" />
                  Excluir
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md p-6 bg-white dark:bg-zinc-950">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {editingService ? "Editar Serviço" : "Cadastrar Novo Serviço"}
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Preço e duração são usados no agendamento do cliente e no faturamento do painel.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-xs pt-2">
            <div>
              <Label className="text-xs mb-1 block" htmlFor="service-name">Nome do Serviço *</Label>
              <Input
                id="service-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div>
              <Label className="text-xs mb-1 block" htmlFor="service-category">Categoria</Label>
              <Select value={formData.category} onValueChange={(val) => setFormData({ ...formData, category: val as ServiceItem["category"] })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs mb-1 block" htmlFor="service-price">Preço (R$) *</Label>
                <Input
                  id="service-price"
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-xs mb-1 block" htmlFor="service-duration">Duração (min) *</Label>
                <Input
                  id="service-duration"
                  type="number"
                  value={formData.durationMinutes}
                  onChange={(e) => setFormData({ ...formData, durationMinutes: e.target.value })}
                />
              </div>
            </div>

            <div>
              <Label className="text-xs mb-1 block" htmlFor="service-description">Descrição</Label>
              <Input
                id="service-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                id="service-popular"
                type="checkbox"
                checked={formData.popular}
                onChange={(e) => setFormData({ ...formData, popular: e.target.checked })}
                className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-zinc-950 focus:ring-zinc-950"
              />
              <Label htmlFor="service-popular" className="text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                Marcar como "Mais Pedido" (destaque no agendamento)
              </Label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t mt-3">
            <Button variant="ghost" size="sm" onClick={() => setIsDialogOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={handleSave} className="bg-zinc-950 text-white hover:bg-zinc-800">
              {editingService ? "Salvar Alterações" : "Cadastrar Serviço"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
