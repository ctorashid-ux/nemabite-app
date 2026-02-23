'use client';

import { useEffect, useRef, useState } from 'react';
import type {
  ComponentType,
  FormEvent,
  SVGProps,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  LogOut,
  Plus,
  Minus,
} from 'lucide-react';
import { createClient } from '@/src/utils/supabase/client';

type Order = {
  id: string | number;
  customer_name: string;
  status: string;
  amount: number;
};

type InventoryItem = {
  id: string | number;
  name?: string | null;
  stock_count: number;
};

type TabKey = 'overview' | 'orders' | 'inventory';

export default function DashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>('orders');

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [isLoadingInventory, setIsLoadingInventory] = useState(false);
  const [inventoryError, setInventoryError] = useState<string | null>(null);

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [isSubmittingNewOrder, setIsSubmittingNewOrder] = useState(false);

  const [toast, setToast] = useState<{ open: boolean; message: string }>({
    open: false,
    message: 'Saved',
  });
  const toastTimerRef = useRef<number | null>(null);

  const [savedOrderId, setSavedOrderId] = useState<Order['id'] | null>(null);
  const [savedInventoryId, setSavedInventoryId] = useState<InventoryItem['id'] | null>(
    null
  );

  function showToast(message = 'Saved') {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ open: true, message });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((t) => ({ ...t, open: false }));
    }, 1600);
  }

  async function refreshOrders() {
    setError(null);
    setIsLoading(true);

    const supabase = createClient();

    try {
      const { data, error } = await supabase
        .from('orders')
        .select('id, customer_name, status, amount');

      if (error) {
        setError(error.message);
        return;
      }

      setOrders((data || []) as Order[]);
    } catch (err) {
      setError('Failed to load orders.');
    } finally {
      setIsLoading(false);
    }
  }

  async function refreshInventory() {
    setInventoryError(null);
    setIsLoadingInventory(true);

    const supabase = createClient();

    try {
      const { data, error } = await supabase
        .from('inventory')
        .select('id, name, stock_count');

      if (error) {
        setInventoryError(error.message);
        return;
      }

      setInventory((data || []) as InventoryItem[]);
    } catch (err) {
      setInventoryError('Failed to load inventory.');
    } finally {
      setIsLoadingInventory(false);
    }
  }

  useEffect(() => {
    refreshOrders();

    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (activeTab === 'inventory' && inventory.length === 0 && !isLoadingInventory) {
      refreshInventory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  async function handleLogout() {
    setIsLoggingOut(true);
    const supabase = createClient();

    try {
      await supabase.auth.signOut();
      router.push('/login');
    } catch (err) {
      setIsLoggingOut(false);
    }
  }

  async function handleCreateOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCreateError(null);

    if (!newCustomerName || !newAmount) {
      setCreateError('Please provide both customer name and amount.');
      return;
    }

    const parsedAmount = Number(newAmount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setCreateError('Amount must be a positive number.');
      return;
    }

    setIsSubmittingNewOrder(true);

    const supabase = createClient();

    try {
      const { data, error } = await supabase
        .from('orders')
        .insert({
          customer_name: newCustomerName,
          amount: parsedAmount,
          status: 'Pending',
        })
        .select('id');

      if (error) {
        setCreateError(error.message);
        return;
      }

      await refreshOrders();
      showToast('Saved');

      if (data && data[0]?.id != null) {
        setSavedOrderId(data[0].id as Order['id']);
        window.setTimeout(() => setSavedOrderId(null), 1200);
      }

      setNewCustomerName('');
      setNewAmount('');
      setIsCreating(false);
    } catch (err) {
      setCreateError('Failed to create order. Please try again.');
    } finally {
      setIsSubmittingNewOrder(false);
    }
  }

  async function updateOrderStatus(orderId: Order['id'], nextStatus: string) {
    const previous = orders;
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
    );

    const supabase = createClient();
    const { error } = await supabase
      .from('orders')
      .update({ status: nextStatus })
      .eq('id', orderId);

    if (error) {
      setOrders(previous);
      setError(error.message);
      return;
    }

    showToast('Saved');
    setSavedOrderId(orderId);
    window.setTimeout(() => setSavedOrderId(null), 1200);
  }

  async function changeStock(itemId: InventoryItem['id'], delta: number) {
    const existing = inventory.find((i) => i.id === itemId);
    if (!existing) return;

    const nextCount = Math.max(0, (existing.stock_count || 0) + delta);
    const previous = inventory;
    setInventory((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, stock_count: nextCount } : i))
    );

    const supabase = createClient();
    const { error } = await supabase
      .from('inventory')
      .update({ stock_count: nextCount })
      .eq('id', itemId);

    if (error) {
      setInventory(previous);
      setInventoryError(error.message);
      return;
    }

    showToast('Saved');
    setSavedInventoryId(itemId);
    window.setTimeout(() => setSavedInventoryId(null), 1200);
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-slate-800 bg-gradient-to-b from-slate-950 to-slate-900/80 px-4 py-5">
        <div className="flex items-center gap-2 px-2 pb-6">
          <div className="h-8 w-8 rounded-xl bg-sky-500/10 border border-sky-500/60 flex items-center justify-center">
            <span className="text-sm font-semibold text-sky-400">NB</span>
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight">NemaBite</p>
            <p className="text-xs text-slate-400">Bio-control dashboard</p>
          </div>
        </div>

        <nav className="space-y-1 flex-1">
          <SidebarItem
            icon={LayoutDashboard}
            label="Overview"
            active={activeTab === 'overview'}
            onClick={() => setActiveTab('overview')}
          />
          <SidebarItem
            icon={ShoppingCart}
            label="Orders"
            active={activeTab === 'orders'}
            onClick={() => setActiveTab('orders')}
          />
          <SidebarItem
            icon={Package}
            label="Inventory"
            active={activeTab === 'inventory'}
            onClick={() => setActiveTab('inventory')}
          />
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800/80 transition disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <LogOut className="h-4 w-4" />
          <span>{isLoggingOut ? 'Logging out...' : 'Logout'}</span>
        </button>
      </aside>

      {/* Main content */}
      <main className="flex-1 px-4 py-6 md:px-8 md:py-8">
        {/* Top bar (mobile) */}
        <div className="mb-6 flex items-center justify-between gap-3 md:hidden">
          <div>
            <p className="text-sm font-semibold tracking-tight">NemaBite</p>
            <p className="text-xs text-slate-400">Bio-control dashboard</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800/80 transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <LogOut className="h-3 w-3" />
            <span>{isLoggingOut ? 'Logging out...' : 'Logout'}</span>
          </button>
        </div>

        {/* Header */}
        <header className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
              {activeTab === 'orders'
                ? 'Orders'
                : activeTab === 'inventory'
                ? 'Inventory'
                : 'Overview'}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {activeTab === 'orders'
                ? 'Create and manage NemaBite orders in real time.'
                : activeTab === 'inventory'
                ? 'Adjust stock counts instantly across your inventory.'
                : 'Welcome to NemaBite. Use the sidebar to manage operations.'}
            </p>
          </div>
          {activeTab === 'orders' && (
            <button
              type="button"
              onClick={() => {
                setIsCreating(true);
                setCreateError(null);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 shadow-lg shadow-sky-500/30 hover:bg-sky-400 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-slate-950" />
              <span>Create New Order</span>
            </button>
          )}
        </header>

        {activeTab === 'orders' ? (
          <section className="space-y-3">
            {isCreating && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-100">
                    Create New Order
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isSubmittingNewOrder) {
                        setIsCreating(false);
                        setCreateError(null);
                      }
                    }}
                    className="text-xs text-slate-400 hover:text-slate-200"
                  >
                    Cancel
                  </button>
                </div>

                <form
                  onSubmit={handleCreateOrder}
                  className="grid gap-3 sm:grid-cols-[2fr,1fr,auto]"
                >
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-300">
                      Customer Name
                    </label>
                    <input
                      type="text"
                      value={newCustomerName}
                      onChange={(e) => setNewCustomerName(e.target.value)}
                      className="block w-full rounded-md border border-slate-700 bg-slate-950/40 px-3 py-2 text-sm text-slate-50 outline-none transition focus:border-sky-500 focus:ring-0"
                      placeholder="Acme Farms"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-300">
                      Amount
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={newAmount}
                      onChange={(e) => setNewAmount(e.target.value)}
                      className="block w-full rounded-md border border-slate-700 bg-slate-950/40 px-3 py-2 text-sm text-slate-50 outline-none transition focus:border-sky-500 focus:ring-0"
                      placeholder="100.00"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={isSubmittingNewOrder}
                      className="inline-flex w-full items-center justify-center rounded-md bg-emerald-500 px-4 py-2 text-sm font-medium text-slate-950 shadow-lg shadow-emerald-500/30 hover:bg-emerald-400 transition disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {isSubmittingNewOrder ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </form>

                {createError && (
                  <p className="text-xs text-red-300">{createError}</p>
                )}
              </div>
            )}

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur">
              {error && (
                <div className="px-4 py-3 text-sm text-red-200 bg-red-500/10 border-b border-red-500/40">
                  {error}
                </div>
              )}

              <table className="min-w-full text-sm">
                <thead className="bg-slate-900/80 border-b border-slate-800">
                  <tr>
                    <Th>Customer Name</Th>
                    <Th>Status</Th>
                    <Th className="text-right">Amount</Th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <Td colSpan={3} className="text-center text-slate-400">
                        Loading orders...
                      </Td>
                    </tr>
                  ) : orders.length === 0 ? (
                    <tr>
                      <Td colSpan={3} className="text-center text-slate-400">
                        No orders found.
                      </Td>
                    </tr>
                  ) : (
                    orders.map((order) => (
                      <tr
                        key={order.id}
                        className={`border-b last:border-0 hover:bg-slate-900/80 transition ${
                          order.id === savedOrderId
                            ? 'border-emerald-500/70'
                            : 'border-slate-800/70'
                        }`}
                      >
                        <Td>{order.customer_name}</Td>
                        <Td>
                          <select
                            value={
                              ['Processing', 'Shipped', 'Delivered'].includes(
                                order.status
                              )
                                ? order.status
                                : 'Processing'
                            }
                            onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                            className="rounded-md border border-slate-700 bg-slate-950/40 px-2 py-1 text-xs font-medium text-slate-100 outline-none transition focus:border-sky-500"
                          >
                            <option value="Processing">Processing</option>
                            <option value="Shipped">Shipped</option>
                            <option value="Delivered">Delivered</option>
                          </select>
                        </Td>
                        <Td className="text-right font-medium text-slate-100">
                          {typeof order.amount === 'number'
                            ? order.amount.toLocaleString(undefined, {
                                style: 'currency',
                                currency: 'USD',
                              })
                            : order.amount}
                        </Td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        ) : activeTab === 'inventory' ? (
          <section className="space-y-3">
            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur">
              {inventoryError && (
                <div className="px-4 py-3 text-sm text-red-200 bg-red-500/10 border-b border-red-500/40">
                  {inventoryError}
                </div>
              )}

              <table className="min-w-full text-sm">
                <thead className="bg-slate-900/80 border-b border-slate-800">
                  <tr>
                    <Th>Item</Th>
                    <Th className="text-right">Stock Count</Th>
                    <Th className="text-right">Adjust</Th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingInventory ? (
                    <tr>
                      <Td colSpan={3} className="text-center text-slate-400">
                        Loading inventory...
                      </Td>
                    </tr>
                  ) : inventory.length === 0 ? (
                    <tr>
                      <Td colSpan={3} className="text-center text-slate-400">
                        No inventory items found.
                      </Td>
                    </tr>
                  ) : (
                    inventory.map((item) => (
                      <tr
                        key={item.id}
                        className={`border-b last:border-0 hover:bg-slate-900/80 transition ${
                          item.id === savedInventoryId
                            ? 'border-emerald-500/70'
                            : 'border-slate-800/70'
                        }`}
                      >
                        <Td>{item.name || `Item ${item.id}`}</Td>
                        <Td className="text-right font-medium text-slate-100">
                          {item.stock_count}
                        </Td>
                        <Td className="text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => changeStock(item.id, -1)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-950/40 text-slate-200 hover:bg-slate-900 transition"
                              aria-label="Decrease stock"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => changeStock(item.id, 1)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-950/40 text-slate-200 hover:bg-slate-900 transition"
                              aria-label="Increase stock"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </Td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <p className="text-sm text-slate-300">
              Select <span className="text-slate-50 font-medium">Orders</span> to manage order status and create new orders, or{' '}
              <span className="text-slate-50 font-medium">Inventory</span> to adjust stock counts.
            </p>
          </section>
        )}
      </main>

      {/* Toast */}
      <div
        className={`fixed bottom-4 right-4 z-50 transition-all ${
          toast.open ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-100 shadow-xl shadow-slate-950/60">
          {toast.message}
        </div>
      </div>
    </div>
  );
}

type SidebarItemProps = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  active?: boolean;
  onClick?: () => void;
};

function SidebarItem({ icon: Icon, label, active, onClick }: SidebarItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
        active
          ? 'bg-slate-800 text-slate-50'
          : 'text-slate-300 hover:bg-slate-900 hover:text-slate-50'
      }`}
    >
      <Icon className="h-4 w-4" />
      <span>{label}</span>
    </button>
  );
}

type ThProps = ThHTMLAttributes<HTMLTableCellElement>;

function Th({ className = '', ...props }: ThProps) {
  return (
    <th
      className={`px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 ${className}`}
      {...props}
    />
  );
}

type TdProps = TdHTMLAttributes<HTMLTableCellElement>;

function Td({ className = '', ...props }: TdProps) {
  return (
    <td
      className={`px-4 py-2 align-middle text-sm text-slate-200 ${className}`}
      {...props}
    />
  );
}

