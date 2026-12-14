'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useApi } from '@/core/contexts/api.context';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
} from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Trash2, Search } from 'lucide-react';
import { useLoad, useLoader } from "@/core/hooks/useLoad";
import {
  WishlistSummaryHeader,
  WishlistControlsBar,
  WishlistBatchBar,
  WishlistGridCard,
  WishlistListCard,
  WishlistTableRow,
  WishlistEmptyState,
  WishlistSkeleton,
} from '@/modules/wishlist/wishlist.components';

export default function Wishlist() {
  const navigate = useNavigate();
  const { wishlist, cart } = useApi();
  const { load, loading: isLoadLoading } = useLoad();

  // Reactive Wishlist Module
  const list = wishlist.state || wishlist.list || [];
  const loading = wishlist.loading || {};

  // Filter & Layout Controls
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list' | 'table'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Selection & Batch Action State
  const [selectedIds, setSelectedIds] = useState([]);
  const [isClearing, setIsClearing] = useState(false);
  const [isBatchProcessing, setIsBatchProcessing] = useState(false);
  const [isMovingAll, setIsMovingAll] = useState(false);
  const [addingProductIds, setAddingProductIds] = useState([]);

  // Fetch initial wishlist using useLoad
  useEffect(() => {
    load(wishlist);
  }, []);

  // Compute Categories available in Wishlist
  const categories = useMemo(() => {
    const cats = new Set();
    list.forEach((item) => {
      if (item.category?.name) {
        cats.add(item.category.name);
      }
    });
    return Array.from(cats);
  }, [list]);

  // Compute In-Stock count and Total Saved Value
  const { inStockCount, cartableInStockCount, totalValue } = useMemo(() => {
    let inStock = 0;
    let cartableInStock = 0;
    let total = 0;
    list.forEach((item) => {
      if (item.stock > 0) {
        inStock += 1;
        if (!item.is_whatsapp) cartableInStock += 1;
      }
      total += Number(item.price || 0);
    });
    return {
      inStockCount: inStock,
      cartableInStockCount: cartableInStock,
      totalValue: total,
    };
  }, [list]);

  // Filter & Sort Products
  const filteredProducts = useMemo(() => {
    let result = [...list];

    // Search filter
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.category?.name?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q)
      );
    }

    // Category filter
    if (categoryFilter !== 'all') {
      result = result.filter((p) => p.category?.name === categoryFilter);
    }

    // Stock filter
    if (stockFilter === 'in_stock') {
      result = result.filter((p) => p.stock > 0);
    } else if (stockFilter === 'low_stock') {
      result = result.filter((p) => p.stock > 0 && p.stock <= 5);
    } else if (stockFilter === 'out_of_stock') {
      result = result.filter((p) => p.stock <= 0);
    }

    // Sorting
    result.sort((a, b) => {
      const priceA = Number(a.price || 0);
      const priceB = Number(b.price || 0);

      switch (sortBy) {
        case 'price_low':
          return priceA - priceB;
        case 'price_high':
          return priceB - priceA;
        case 'name_asc':
          return (a.name || '').localeCompare(b.name || '');
        case 'rating_high': {
          const ratingA = a.reviews?.length
            ? a.reviews.reduce((s, r) => s + (r.rating || 0), 0) / a.reviews.length
            : 0;
          const ratingB = b.reviews?.length
            ? b.reviews.reduce((s, r) => s + (r.rating || 0), 0) / b.reviews.length
            : 0;
          return ratingB - ratingA;
        }
        case 'newest':
        default:
          return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      }
    });

    return result;
  }, [list, search, categoryFilter, stockFilter, sortBy]);

  // Batch Selection Helpers
  const allFilteredSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((p) => selectedIds.includes(p._id));

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredProducts.map((p) => p._id));
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedProducts = useMemo(() => {
    return list.filter((p) => selectedIds.includes(p._id));
  }, [list, selectedIds]);

  const selectedTotalValue = useMemo(() => {
    return selectedProducts.reduce((sum, p) => sum + Number(p.price || 0), 0);
  }, [selectedProducts]);

  // Single Actions
  const handleAddToCart = async (product) => {
    if (product.stock <= 0 || product.is_whatsapp) return;
    setAddingProductIds((prev) => [...prev, product._id]);
    await cart.addToCart(product);
    setSelectedIds((prev) => prev.filter((id) => id !== product._id));
    setAddingProductIds((prev) => prev.filter((id) => id !== product._id));
  };

  const handleRemoveItem = async (productId) => {
    await wishlist.removeProduct(productId);
    setSelectedIds((prev) => prev.filter((id) => id !== productId));
  };

  // Batch Operations
  const handleMoveSelectedToCart = async () => {
    const cartableSelected = selectedProducts.filter(
      (p) => p.stock > 0 && !p.is_whatsapp
    );
    const whatsappSkipped = selectedProducts.filter((p) => p.is_whatsapp).length;

    if (cartableSelected.length === 0) {
      toast.error(
        whatsappSkipped > 0
          ? 'WhatsApp products cannot be added to cart — please inquire via WhatsApp'
          : 'None of the selected items are currently in stock'
      );
      return;
    }

    setIsBatchProcessing(true);
    for (const prod of cartableSelected) {
      await cart.addToCart(prod);
      await wishlist.removeProduct(prod._id);
    }
    if (whatsappSkipped > 0) {
      toast.info(
        `Skipped ${whatsappSkipped} WhatsApp ${whatsappSkipped === 1 ? 'product' : 'products'} (inquire via WhatsApp)`
      );
    }
    setSelectedIds([]);
    setIsBatchProcessing(false);
  };

  const handleRemoveSelected = async () => {
    setIsBatchProcessing(true);
    for (const id of selectedIds) {
      await wishlist.removeProduct(id);
    }
    setSelectedIds([]);
    setIsBatchProcessing(false);
  };

  const handleMoveAllInStockToCart = async () => {
    const inStockItems = list.filter((p) => p.stock > 0 && !p.is_whatsapp);
    const whatsappSkipped = list.filter((p) => p.stock > 0 && p.is_whatsapp).length;

    if (inStockItems.length === 0) {
      toast.error(
        whatsappSkipped > 0
          ? 'WhatsApp products cannot be added to cart — please inquire via WhatsApp'
          : 'No in-stock items available to move'
      );
      return;
    }

    setIsMovingAll(true);
    for (const prod of inStockItems) {
      await cart.addToCart(prod);
      await wishlist.removeProduct(prod._id);
    }
    if (whatsappSkipped > 0) {
      toast.info(
        `Skipped ${whatsappSkipped} WhatsApp ${whatsappSkipped === 1 ? 'product' : 'products'} (inquire via WhatsApp)`
      );
    }
    setSelectedIds([]);
    setIsMovingAll(false);
  };

  const handleClearAll = async () => {
    setIsClearing(true);
    await wishlist.clear();
    setSelectedIds([]);
    setIsClearing(false);
  };

  const isInitialLoading = loading?.global && list.length === 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 min-h-[85vh]">
      {/* Header Banner */}
      <WishlistSummaryHeader
        totalCount={list.length}
        inStockCount={inStockCount}
        cartableInStockCount={cartableInStockCount}
        totalValue={totalValue}
        selectedCount={selectedIds.length}
        onMoveAllInStockToCart={handleMoveAllInStockToCart}
        isMovingAll={isMovingAll}
        onClearAll={
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive text-xs font-medium"
                disabled={isClearing || list.length === 0}
              >
                <Trash2 className="size-3.5" />
                Clear All
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear your entire wishlist?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action will remove all {list.length} saved products from your wishlist. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleClearAll}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Clear Wishlist
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        }
      />

      {/* Main Content Area */}
      {isInitialLoading ? (
        <WishlistSkeleton viewMode={viewMode} />
      ) : list.length === 0 ? (
        <WishlistEmptyState />
      ) : (
        <>
          {/* Filter, View Switcher & Controls */}
          <WishlistControlsBar
            search={search}
            onSearchChange={setSearch}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            categories={categories}
            stockFilter={stockFilter}
            onStockFilterChange={setStockFilter}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            allSelected={allFilteredSelected}
            onToggleSelectAll={handleToggleSelectAll}
            totalItems={filteredProducts.length}
          />

          {/* Filtered 0 items result state */}
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center border rounded-xl bg-card">
              <Search className="size-8 text-muted-foreground/50 mb-2" />
              <p className="font-semibold text-base">No matching products found</p>
              <p className="text-sm text-muted-foreground max-w-sm mt-1 mb-4">
                Try adjusting your search query or filters to find what you're looking for.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('all');
                  setStockFilter('all');
                }}
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            /* Views rendering */
            <>
              {viewMode === 'grid' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                  {filteredProducts.map((product) => (
                    <WishlistGridCard
                      key={product._id}
                      product={product}
                      isSelected={selectedIds.includes(product._id)}
                      onToggleSelect={handleToggleSelect}
                      onAddToCart={handleAddToCart}
                      onRemove={handleRemoveItem}
                      isAddingToCart={addingProductIds.includes(product._id)}
                    />
                  ))}
                </div>
              )}

              {viewMode === 'list' && (
                <div className="space-y-4">
                  {filteredProducts.map((product) => (
                    <WishlistListCard
                      key={product._id}
                      product={product}
                      isSelected={selectedIds.includes(product._id)}
                      onToggleSelect={handleToggleSelect}
                      onAddToCart={handleAddToCart}
                      onRemove={handleRemoveItem}
                      isAddingToCart={addingProductIds.includes(product._id)}
                    />
                  ))}
                </div>
              )}

              {viewMode === 'table' && (
                <div className="border rounded-xl overflow-hidden bg-card shadow-2xs">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40">
                        <TableHead className="w-[40px] text-center">
                          <Checkbox
                            checked={allFilteredSelected}
                            onCheckedChange={handleToggleSelectAll}
                            className="size-4 rounded-[4px]"
                          />
                        </TableHead>
                        <TableHead className="w-[80px]">Image</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Price</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredProducts.map((product) => (
                        <WishlistTableRow
                          key={product._id}
                          product={product}
                          isSelected={selectedIds.includes(product._id)}
                          onToggleSelect={handleToggleSelect}
                          onAddToCart={handleAddToCart}
                          onRemove={handleRemoveItem}
                          isAddingToCart={addingProductIds.includes(product._id)}
                        />
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </>
          )}

          {/* Floating Batch Action Bar */}
          <WishlistBatchBar
            selectedCount={selectedIds.length}
            selectedTotalValue={selectedTotalValue}
            onMoveSelectedToCart={handleMoveSelectedToCart}
            onRemoveSelected={handleRemoveSelected}
            onClearSelection={() => setSelectedIds([])}
            isProcessing={isBatchProcessing}
          />
        </>
      )}
    </div>
  );
}