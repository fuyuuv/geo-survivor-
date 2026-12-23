"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Database,
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import {
  createItem,
  deleteItem,
  fetchAllItems,
  seedDefaultItems,
  updateItem,
} from "@/models/repositories/itemRepository";
import {
  formatVnd,
  ITEM_CATEGORIES,
  type ItemCategory,
  type StoreItem,
  type StoreItemInput,
} from "@/models/types";

interface ItemFormState {
  title: string;
  category: ItemCategory;
  price: string;
  imageUrl: string;
  description: string;
  isPublished: boolean;
}

const INITIAL_FORM_STATE: ItemFormState = {
  title: "",
  category: ITEM_CATEGORIES[0],
  price: "49000",
  imageUrl: "",
  description: "",
  isPublished: true,
};

function AdminItemsContent() {
  const { user } = useAuth();
  const toast = useToast();

  const [items, setItems] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [seeding, setSeeding] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | ItemCategory>(
    "ALL"
  );

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<StoreItem | null>(null);
  const [formState, setFormState] = useState<ItemFormState>(INITIAL_FORM_STATE);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<StoreItem | null>(
    null
  );
  const [deleting, setDeleting] = useState<boolean>(false);

  const loadItems = useCallback(
    async (isManual = false) => {
      if (isManual) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const fetched = await fetchAllItems();
        setItems(fetched);
        if (isManual) {
          toast.success("Đã làm mới kho vật phẩm.");
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Không thể tải kho vật phẩm từ Firestore.";
        toast.error(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    void loadItems(false);
  }, [loadItems]);

  const filteredItems = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== "ALL" && item.category !== categoryFilter) {
        return false;
      }
      if (!keyword) return true;
      return (
        item.title.toLowerCase().includes(keyword) ||
        item.description.toLowerCase().includes(keyword) ||
        item.category.toLowerCase().includes(keyword)
      );
    });
  }, [items, searchQuery, categoryFilter]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormState(INITIAL_FORM_STATE);
    setModalOpen(true);
  };

  const openEditModal = (item: StoreItem) => {
    setEditingItem(item);
    setFormState({
      title: item.title,
      category: item.category,
      price: String(item.price),
      imageUrl: item.imageUrl ?? "",
      description: item.description,
      isPublished: item.isPublished,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setModalOpen(false);
    setEditingItem(null);
  };

  const handleSeedDefaultItems = async () => {
    if (!user) {
      toast.error("Phiên đăng nhập không hợp lệ.");
      return;
    }

    setSeeding(true);
    try {
      const inserted = await seedDefaultItems(user.uid);
      if (inserted > 0) {
        toast.success(`Đã khởi tạo thành công ${inserted} vật phẩm mẫu.`);
        const refreshed = await fetchAllItems();
        setItems(refreshed);
      } else {
        toast.info("Kho đã có vật phẩm mẫu hoặc không có mục mới để thêm.");
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Không thể tạo dữ liệu vật phẩm mẫu.";
      toast.error(message);
    } finally {
      setSeeding(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) {
      toast.error("Phiên đăng nhập không hợp lệ.");
      return;
    }

    const title = formState.title.trim();
    const description = formState.description.trim();
    const parsedPrice = Number(formState.price);

    if (!title) {
      toast.error("Vui lòng nhập tên vật phẩm.");
      return;
    }
    if (!description) {
      toast.error("Vui lòng nhập mô tả vật phẩm.");
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      toast.error("Giá bán phải là số không âm hợp lệ.");
      return;
    }

    const payload: StoreItemInput = {
      title,
      category: formState.category,
      price: Math.round(parsedPrice),
      imageUrl: formState.imageUrl.trim(),
      description,
      isPublished: formState.isPublished,
    };

    setSubmitting(true);
    try {
      if (editingItem) {
        await updateItem(editingItem.id, payload);
        setItems((prev) =>
          prev.map((item) =>
            item.id === editingItem.id ? { ...item, ...payload } : item
          )
        );
        toast.success(`Đã cập nhật vật phẩm "${title}".`);
      } else {
        const created = await createItem(payload, user.uid);
        setItems((prev) => [created, ...prev]);
        toast.success(`Đã thêm mới vật phẩm "${title}".`);
      }
      setModalOpen(false);
      setEditingItem(null);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Không thể lưu thay đổi vật phẩm.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePublished = async (item: StoreItem) => {
    const nextPublished = !item.isPublished;
    setTogglingId(item.id);
    try {
      await updateItem(item.id, { isPublished: nextPublished });
      setItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id
            ? { ...entry, isPublished: nextPublished }
            : entry
        )
      );
      toast.success(
        nextPublished
          ? `Đã bật hiển thị "${item.title}".`
          : `Đã ẩn vật phẩm "${item.title}" khỏi cửa hàng.`
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Không thể cập nhật trạng thái hiển thị.";
      toast.error(message);
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteItem) return;
    setDeleting(true);
    try {
      await deleteItem(confirmDeleteItem.id);
      setItems((prev) =>
        prev.filter((item) => item.id !== confirmDeleteItem.id)
      );
      toast.success(`Đã xóa vĩnh viễn vật phẩm "${confirmDeleteItem.title}".`);
      setConfirmDeleteItem(null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Không thể xóa vật phẩm.";
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-mono font-semibold uppercase tracking-wider">
            <Shield className="w-3.5 h-3.5" />
            <span>Quản trị Kho Vật Phẩm (Full CRUD)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
            Kho vật phẩm cửa hàng
          </h1>
          <p className="text-sm text-slate-400">
            Thêm mới, chỉnh sửa, bật/tắt hiển thị công khai và xóa vĩnh viễn vật
            phẩm trên Firestore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadItems(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface hover:bg-panel border border-slate-800 text-slate-200 text-sm font-medium transition-colors disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 text-cyan-400 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSeedDefaultItems()}
            disabled={seeding || loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/35 text-purple-200 text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {seeding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Database className="w-4 h-4 text-purple-300" />
            )}
            <span>Tạo 6 vật phẩm mẫu</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-bold transition-colors shadow-[0_0_16px_-4px_rgba(34,211,238,0.55)]"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm vật phẩm</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl bg-surface border border-slate-800 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên hoặc mô tả vật phẩm..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-obsidian border border-slate-800 focus:border-cyan-500/60 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter("ALL")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              categoryFilter === "ALL"
                ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300"
                : "bg-obsidian border-slate-800 text-slate-400 hover:text-slate-200"
            }`}
          >
            Tất cả ({items.length})
          </button>
          {ITEM_CATEGORIES.map((category) => {
            const count = items.filter((i) => i.category === category).length;
            const active = categoryFilter === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setCategoryFilter(category)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  active
                    ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300"
                    : "bg-obsidian border-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                {category} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Items Table */}
      <section className="rounded-2xl bg-surface border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="h-16 rounded-xl bg-panel/60 border border-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="px-6 py-16 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-xl bg-panel border border-slate-700 flex items-center justify-center text-slate-400">
              {items.length === 0 ? (
                <Package className="w-6 h-6 text-purple-400" />
              ) : (
                <Sparkles className="w-6 h-6" />
              )}
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-200">
                {items.length === 0
                  ? "Kho vật phẩm hiện đang trống."
                  : "Không tìm thấy vật phẩm nào khớp bộ lọc."}
              </p>
              <p className="text-xs text-slate-400">
                {items.length === 0
                  ? "Bạn có thể khởi tạo nhanh 6 vật phẩm mẫu hoặc tự thêm vật phẩm mới."
                  : "Thử xóa từ khóa tìm kiếm hoặc chọn danh mục khác."}
              </p>
            </div>
            {items.length === 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void handleSeedDefaultItems()}
                  disabled={seeding}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-500 hover:bg-purple-400 text-slate-950 text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {seeding ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Database className="w-4 h-4" />
                  )}
                  <span>Tạo 6 vật phẩm mẫu</span>
                </button>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm vật phẩm thủ công</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-obsidian/60 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4">Vật phẩm</th>
                  <th className="py-3.5 px-4">Danh mục</th>
                  <th className="py-3.5 px-4">Giá bán</th>
                  <th className="py-3.5 px-4">Hiển thị</th>
                  <th className="py-3.5 px-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {filteredItems.map((item) => {
                  const isToggling = togglingId === item.id;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-panel/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 max-w-md">
                        <div className="font-semibold text-slate-100">
                          {item.title}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5 line-clamp-2">
                          {item.description}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-panel border border-slate-700 text-xs font-semibold text-cyan-300">
                          {item.category}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-amber-300 whitespace-nowrap">
                        {formatVnd(item.price)}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={item.isPublished}
                          aria-label={`Bật hoặc tắt hiển thị cho ${item.title}`}
                          disabled={isToggling}
                          onClick={() => void handleTogglePublished(item)}
                          className="inline-flex items-center gap-2.5 disabled:opacity-50"
                        >
                          <span
                            className={`relative inline-flex h-6 w-11 items-center rounded-full border transition-colors ${
                              item.isPublished
                                ? "bg-emerald-500/30 border-emerald-500/60"
                                : "bg-obsidian border-slate-700"
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                                item.isPublished
                                  ? "translate-x-5 bg-emerald-400"
                                  : "translate-x-1 bg-slate-500"
                              }`}
                            />
                          </span>
                          <span
                            className={`text-xs font-semibold ${
                              item.isPublished
                                ? "text-emerald-300"
                                : "text-slate-500"
                            }`}
                          >
                            {isToggling
                              ? "Đang lưu..."
                              : item.isPublished
                                ? "Công khai"
                                : "Đang ẩn"}
                          </span>
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-panel hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/40 text-slate-200 hover:text-cyan-300 text-xs font-semibold transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Sửa</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmDeleteItem(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Xóa</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-obsidian/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-item-modal-title"
        >
          <div className="w-full max-w-lg rounded-2xl bg-surface border border-slate-700 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2
                id="admin-item-modal-title"
                className="text-base font-bold text-slate-100"
              >
                {editingItem ? "Chỉnh sửa vật phẩm" : "Thêm vật phẩm mới"}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                aria-label="Đóng biểu mẫu"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-panel transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-item-title"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Tên vật phẩm <span className="text-rose-400">*</span>
                </label>
                <input
                  id="admin-item-title"
                  type="text"
                  required
                  value={formState.title}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="VD: Gói Chiến Binh 2.000 Vàng"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-obsidian border border-slate-800 focus:border-cyan-500/60 focus:outline-none text-sm text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-item-category"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    Danh mục <span className="text-rose-400">*</span>
                  </label>
                  <select
                    id="admin-item-category"
                    value={formState.category}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        category: e.target.value as ItemCategory,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg bg-obsidian border border-slate-800 focus:border-cyan-500/60 focus:outline-none text-sm text-slate-100"
                  >
                    {ITEM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-item-price"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    Giá bán (VNĐ) <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="admin-item-price"
                    type="number"
                    min={0}
                    step={1000}
                    required
                    value={formState.price}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        price: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg bg-obsidian border border-slate-800 focus:border-cyan-500/60 focus:outline-none text-sm font-mono text-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-item-image"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Đường dẫn hình ảnh (URL, không bắt buộc)
                </label>
                <input
                  id="admin-item-image"
                  type="url"
                  value={formState.imageUrl}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      imageUrl: e.target.value,
                    }))
                  }
                  placeholder="https://example.com/item-preview.png"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-obsidian border border-slate-800 focus:border-cyan-500/60 focus:outline-none text-sm text-slate-100"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-item-desc"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Mô tả chi tiết <span className="text-rose-400">*</span>
                </label>
                <textarea
                  id="admin-item-desc"
                  rows={3}
                  required
                  value={formState.description}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Mô tả lợi ích và hiệu ứng của vật phẩm..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-obsidian border border-slate-800 focus:border-cyan-500/60 focus:outline-none text-sm text-slate-100 resize-none"
                />
              </div>

              <label className="flex items-center gap-3 p-3 rounded-xl bg-obsidian border border-slate-800 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formState.isPublished}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      isPublished: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 rounded border-slate-700 bg-surface text-cyan-500 focus:ring-cyan-500"
                />
                <div className="text-xs">
                  <div className="font-semibold text-slate-200">
                    Hiển thị công khai trên cửa hàng
                  </div>
                  <div className="text-slate-500">
                    Bật để cho phép khách hàng xem và đặt mua ngay.
                  </div>
                </div>
              </label>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-panel hover:bg-slate-800 border border-slate-700 text-slate-300 text-sm font-medium transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-bold transition-colors disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {editingItem ? "Lưu thay đổi" : "Tạo vật phẩm"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Permanent Delete Confirmation Modal */}
      {confirmDeleteItem && (
        <div
          className="fixed inset-0 z-50 bg-obsidian/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-item-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-surface border border-rose-500/35 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2
                  id="delete-item-title"
                  className="text-base font-bold text-slate-100"
                >
                  Xác nhận xóa vĩnh viễn vật phẩm
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Bạn sắp xóa vật phẩm{" "}
                  <strong className="text-slate-100">
                    &ldquo;{confirmDeleteItem.title}&rdquo;
                  </strong>{" "}
                  khỏi Cloud Firestore. Hành động này không thể hoàn tác.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteItem(null)}
                className="px-4 py-2 rounded-lg bg-panel hover:bg-slate-800 border border-slate-700 text-slate-300 text-sm font-medium transition-colors"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 text-sm font-bold transition-colors disabled:opacity-60"
              >
                {deleting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>Xóa vĩnh viễn</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminItemsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminItemsContent />
    </ProtectedRoute>
  );
}
