"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  EyeOff,
  Info,
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import {
  createItem,
  fetchAllItems,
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

function StaffItemsContent() {
  const { user } = useAuth();
  const toast = useToast();

  const [items, setItems] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | ItemCategory>(
    "ALL"
  );

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<StoreItem | null>(null);
  const [formState, setFormState] = useState<ItemFormState>(INITIAL_FORM_STATE);
  const [submitting, setSubmitting] = useState<boolean>(false);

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
          toast.success("Đã cập nhật danh sách vật phẩm.");
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách vật phẩm.";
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
          : "Không thể lưu vật phẩm lên Firestore.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-purple-500/15 border border-purple-500/30 text-purple-300 text-xs font-mono font-semibold uppercase tracking-wider">
            <Package className="w-3.5 h-3.5" />
            <span>Quản lý nội dung vật phẩm</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
            Danh mục vật phẩm cửa hàng
          </h1>
          <p className="text-sm text-slate-400">
            Tạo mới và biên tập thông tin vật phẩm GeoSurvivor hiển thị tới
            khách hàng.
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
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-bold transition-colors shadow-[0_0_16px_-4px_rgba(34,211,238,0.55)]"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm vật phẩm mới</span>
          </button>
        </div>
      </div>

      {/* RBAC Policy Note (No Delete controls rendered on /staff/items) */}
      <div className="rounded-xl bg-surface/90 border border-purple-500/25 px-4 py-3 flex items-center gap-3 text-xs sm:text-sm text-slate-300">
        <Info className="w-4 h-4 text-purple-400 shrink-0" />
        <span>
          <strong className="text-purple-300 font-semibold">
            Phân quyền nội dung:
          </strong>{" "}
          Nhân viên chỉ được thêm mới và chỉnh sửa nội dung. Để ẩn vật phẩm khỏi
          cửa hàng, hãy bỏ chọn mục <em>Hiển thị công khai</em> trong biểu mẫu
          chỉnh sửa.
        </span>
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

      {/* Items Grid / Table */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-surface border border-slate-800 p-5 space-y-4 animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="h-5 w-24 rounded bg-slate-800" />
                <div className="h-5 w-20 rounded bg-slate-800" />
              </div>
              <div className="h-6 w-3/4 rounded bg-slate-800" />
              <div className="space-y-2">
                <div className="h-3.5 w-full rounded bg-slate-800/70" />
                <div className="h-3.5 w-5/6 rounded bg-slate-800/70" />
              </div>
              <div className="pt-2 flex items-center justify-between">
                <div className="h-6 w-24 rounded bg-slate-800" />
                <div className="h-8 w-24 rounded-lg bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-slate-800 px-6 py-16 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-xl bg-panel border border-slate-700 flex items-center justify-center text-slate-400">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-200">
              Không tìm thấy vật phẩm nào phù hợp.
            </p>
            <p className="text-xs text-slate-400">
              Thử thay đổi từ khóa tìm kiếm hoặc bấm &ldquo;Thêm vật phẩm
              mới&rdquo; để khởi tạo nội dung.
            </p>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm vật phẩm mới</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl bg-surface border border-slate-800 hover:border-slate-700 p-5 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-panel border border-slate-700 text-[11px] font-semibold text-cyan-300">
                    {item.category}
                  </span>
                  {item.isPublished ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-semibold text-emerald-300">
                      <CheckCircle2 className="w-3 h-3" />
                      Đang hiển thị
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-400">
                      <EyeOff className="w-3 h-3" />
                      Đang ẩn
                    </span>
                  )}
                </div>

                {item.imageUrl ? (
                  <div className="h-32 w-full rounded-xl overflow-hidden bg-obsidian border border-slate-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : null}

                <div>
                  <h3 className="text-base font-bold text-slate-100 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1.5 line-clamp-3 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-3">
                <span className="text-base font-mono font-bold text-amber-300">
                  {formatVnd(item.price)}
                </span>
                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-panel hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/40 text-slate-200 hover:text-cyan-300 text-xs font-semibold transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Chỉnh sửa</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-obsidian/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="staff-item-modal-title"
        >
          <div className="w-full max-w-lg rounded-2xl bg-surface border border-slate-700 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2
                id="staff-item-modal-title"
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
                  htmlFor="staff-item-title"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Tên vật phẩm <span className="text-rose-400">*</span>
                </label>
                <input
                  id="staff-item-title"
                  type="text"
                  required
                  value={formState.title}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="VD: Skin Core: Neon Prism"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-obsidian border border-slate-800 focus:border-cyan-500/60 focus:outline-none text-sm text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="staff-item-category"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    Danh mục <span className="text-rose-400">*</span>
                  </label>
                  <select
                    id="staff-item-category"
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
                    htmlFor="staff-item-price"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    Giá bán (VNĐ) <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="staff-item-price"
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
                  htmlFor="staff-item-image"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Đường dẫn hình ảnh (URL, không bắt buộc)
                </label>
                <input
                  id="staff-item-image"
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
                  htmlFor="staff-item-desc"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Mô tả chi tiết <span className="text-rose-400">*</span>
                </label>
                <textarea
                  id="staff-item-desc"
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
                    Khách hàng có thể nhìn thấy và đặt mua vật phẩm này.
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
    </div>
  );
}

export default function StaffItemsPage() {
  return (
    <ProtectedRoute allowedRoles={["user", "admin"]}>
      <StaffItemsContent />
    </ProtectedRoute>
  );
}
