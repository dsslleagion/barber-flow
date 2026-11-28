import React, { useEffect, useState } from "react";
import { Barber } from "@/types/barbershop";
import { BarbershopStorage } from "@/services/barbershopStorage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Edit3, Star, UserPlus, Upload, X } from "lucide-react";
import { toast } from "sonner";

interface AdminBarberManagerProps {
  onRefreshData?: () => Promise<void> | void;
}

export const AdminBarberManager: React.FC<AdminBarberManagerProps> = ({ onRefreshData }) => {
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBarber, setEditingBarber] = useState<Barber | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    role: "",
    specialty: "",
    bio: "",
    rating: "5.0",
    reviewCount: "0",
    availableDays: [1, 2, 3, 4, 5, 6] as number[],
  });

  const reloadData = async () => {
    setBarbers(await BarbershopStorage.getBarbers());
    if (onRefreshData) await onRefreshData();
  };

  useEffect(() => {
    BarbershopStorage.getBarbers()
      .then(setBarbers)
      .catch((error: unknown) => toast.error(BarbershopStorage.getErrorMessage(error)));
  }, []);

  const openAdd = () => {
    setEditingBarber(null);
    setAvatarPreview("");
    setFormData({ name: "", role: "", specialty: "", bio: "", rating: "5.0", reviewCount: "0", availableDays: [1, 2, 3, 4, 5, 6] });
    setIsDialogOpen(true);
  };

  const openEdit = (barber: Barber) => {
    setEditingBarber(barber);
    setAvatarPreview(barber.avatar);
    setFormData({
      name: barber.name,
      role: barber.role,
      specialty: barber.specialty,
      bio: barber.bio,
      rating: barber.rating.toString(),
      reviewCount: barber.reviewCount.toString(),
      availableDays: barber.availableDays,
    });
    setIsDialogOpen(true);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error("Informe o nome do barbeiro.");
      return;
    }
    if (formData.availableDays.length === 0) {
      toast.error("Selecione ao menos um dia de atendimento.");
      return;
    }

    const barberData: Omit<Barber, "id"> & { id?: string } = {
      id: editingBarber?.id,
      name: formData.name.trim(),
      role: formData.role.trim() || "Barbeiro",
      specialty: formData.specialty.trim(),
      avatar: avatarPreview || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
      rating: parseFloat(formData.rating) || 5.0,
      reviewCount: parseInt(formData.reviewCount, 10) || 0,
      bio: formData.bio.trim(),
      availableDays: formData.availableDays,
    };

    try {
      await BarbershopStorage.saveBarber(barberData);
      toast.success(editingBarber ? "Barbeiro atualizado com sucesso!" : "Barbeiro cadastrado com sucesso!");
      setIsDialogOpen(false);
      await reloadData();
    } catch (error) {
      toast.error(BarbershopStorage.getErrorMessage(error));
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Deseja realmente remover este barbeiro da equipe?")) {
      try {
        await BarbershopStorage.deleteBarber(id);
        toast.info("Barbeiro removido.");
        await reloadData();
      } catch (error) {
        toast.error(BarbershopStorage.getErrorMessage(error));
      }
    }
  };

  const toggleDay = (day: number) => {
    const current = formData.availableDays;
    const newDays = current.includes(day)
      ? current.filter((d) => d !== day)
      : [...current, day].sort();
    setFormData({ ...formData, availableDays: newDays });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-zinc-950 dark:text-white">Equipe de Barbeiros</h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Cadastre colaboradores, gerencie disponibilidade e fotos de perfil.
          </p>
        </div>
        <Button
          size="sm"
          onClick={openAdd}
          className="bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold"
        >
          <UserPlus className="w-3.5 h-3.5 mr-1.5" />
          Novo Barbeiro
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4">
              {barbers.length === 0 ? (
                <div className="col-span-1 bg-white dark:bg-zinc-900 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl p-10 text-center">
                  <p className="text-zinc-500 text-sm">Nenhum barbeiro cadastrado.</p>
                </div>
              ) : (
                barbers.map((barber) => (
                  <div
                    key={barber.id}
                    className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:border-zinc-400 transition-all"
                  >
              <div className="flex items-center gap-4 mb-3">
                <img
                  src={barber.avatar}
                  alt={barber.name}
                  className="w-14 h-14 rounded-full object-cover border-2 border-white dark:border-zinc-800 shadow-sm"
                />
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-base text-zinc-900 dark:text-white truncate">{barber.name}</h4>
                  <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">{barber.role}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                    <span className="text-xs font-bold text-zinc-900 dark:text-white">{barber.rating.toFixed(2)}</span>
                    <span className="text-[10px] text-zinc-400">({barber.reviewCount} avaliações)</span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-zinc-500 mb-3 line-clamp-2">{barber.specialty}</p>

              <div className="flex items-center justify-between gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEdit(barber)}
                  className="flex-1 text-xs border-zinc-200 dark:border-zinc-800"
                >
                  <Edit3 className="w-3 h-3 mr-1" />
                  Editar
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(barber.id)}
                  className="flex-1 text-xs text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-3 h-3 mr-1" />
                  Remover
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md p-6 bg-white dark:bg-zinc-950 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {editingBarber ? "Editar Barbeiro" : "Cadastrar Novo Barbeiro"}
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Cadastre colaboradores com foto de perfil e configure os dias de atendimento.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-xs pt-2">
            <div className="flex items-center gap-4">
              <div className="relative">
                <img
                  src={avatarPreview || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80"}
                  alt="Avatar"
                  className="w-16 h-16 rounded-full object-cover border-2 border-zinc-200 dark:border-zinc-800"
                />
                <label className="absolute -bottom-1 -right-1 bg-zinc-950 text-white p-1.5 rounded-full cursor-pointer hover:bg-zinc-800 transition-colors">
                  <Upload className="w-3 h-3" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarUpload}
                  />
                </label>
              </div>
              <div className="flex-1">
                <Label className="text-xs mb-1 block">Foto de Perfil</Label>
                <p className="text-[10px] text-zinc-400 mb-2">Upload automático via base64.</p>
                {avatarPreview && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setAvatarPreview("")}
                    className="text-[10px] h-6 text-rose-600 hover:bg-rose-50"
                  >
                    <X className="w-3 h-3 mr-1" />
                    Remover foto
                  </Button>
                )}
              </div>
            </div>

            <div>
              <Label className="text-xs mb-1 block" htmlFor="barber-name">Nome Completo *</Label>
              <Input
                id="barber-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs mb-1 block" htmlFor="barber-role">Função / Cargo</Label>
                <Input
                  id="barber-role"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  placeholder="Ex: Master Barber"
                />
              </div>
              <div>
                <Label className="text-xs mb-1 block" htmlFor="barber-rating">Avaliação (0-5)</Label>
                <Input
                  id="barber-rating"
                  type="number"
                  step="0.01"
                  min="0"
                  max="5"
                  value={formData.rating}
                  onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                />
              </div>
            </div>

            <div>
              <Label className="text-xs mb-1 block" htmlFor="barber-specialty">Especialidade</Label>
              <Input
                id="barber-specialty"
                value={formData.specialty}
                onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                placeholder="Ex: Degradê navalhado & Texturização"
              />
            </div>

            <div>
              <Label className="text-xs mb-1 block" htmlFor="barber-bio">Bio / Descrição</Label>
              <Input
                id="barber-bio"
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              />
            </div>

            <div>
              <Label className="text-xs mb-1 block mb-2">Dias de Atendimento</Label>
              <div className="flex flex-wrap gap-2">
                {[0, 1, 2, 3, 4, 5, 6].map((day) => {
                  const dayNames = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
                  const isSelected = formData.availableDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                        isSelected
                          ? "bg-zinc-950 text-white border-zinc-950"
                          : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400"
                      }`}
                    >
                      {dayNames[day]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t mt-3">
            <Button variant="ghost" size="sm" onClick={() => setIsDialogOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={handleSave} className="bg-zinc-950 text-white hover:bg-zinc-800">
              {editingBarber ? "Salvar Alterações" : "Cadastrar Barbeiro"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
