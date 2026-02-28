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

  Package,

  ShoppingCart,

  LogOut,

  Plus,

  Minus,

  MoreHorizontal,

  Mail,

  FileText,

  Trash2,

} from 'lucide-react';

import { createClient } from '@/src/utils/supabase/client';



type Order = {

  id: string | number;

  customer_name: string;

  status: string;

  amount: number;

  created_at?: string | null;

};



type InventoryItem = {

  id: string | number;

  item_name?: string | null;

  stock_count: number;

};



type TabKey = 'orders' | 'inventory';



export default function DashboardPage() {

  const router = useRouter();

  const [activeTab, setActiveTab] = useState<TabKey>('orders');



  const [orders, setOrders] = useState<Order[]>([]);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);



  const [inventory, setInventory] = useState<InventoryItem[]>([]);

  const [isLoadingInventory, setIsLoadingInventory] = useState(false);

  const [inventoryError, setInventoryError] = useState<string | null>(null);



  const [totalUsers, setTotalUsers] = useState<number | null>(null);

  const [isLoadingUsers, setIsLoadingUsers] = useState(false);



  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [isCreating, setIsCreating] = useState(false);

  const [newCustomerName, setNewCustomerName] = useState('');

  const [newAmount, setNewAmount] = useState('');

  const [createError, setCreateError] = useState<string | null>(null);

  const [isSubmittingNewOrder, setIsSubmittingNewOrder] = useState(false);

  const [orderSearch, setOrderSearch] = useState('');

  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');

  const [openOrderActionsId, setOpenOrderActionsId] = useState<Order['id'] | null>(

    null

  );

  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);



  const [toast, setToast] = useState<{ open: boolean; message: string }>({

    open: false,

    message: 'Saved',

  });

  const toastTimerRef = useRef<number | null>(null);



  const [savedOrderId, setSavedOrderId] = useState<Order['id'] | null>(null);

  const [savedInventoryId, setSavedInventoryId] = useState<InventoryItem['id'] | null>(

    null

  );



  const [editingStockId, setEditingStockId] = useState<InventoryItem['id'] | null>(

    null

  );

  const [editingStockValue, setEditingStockValue] = useState('');



  const [isQuickAdjustOpen, setIsQuickAdjustOpen] = useState(false);

  const [quickAdjustItemId, setQuickAdjustItemId] =

    useState<InventoryItem['id'] | null>(null);

  const [quickAdjustDelta, setQuickAdjustDelta] = useState('');

  const [quickAdjustReason, setQuickAdjustReason] = useState('Stock In');

  const [quickAdjustError, setQuickAdjustError] = useState<string | null>(null);

  const [isSubmittingQuickAdjust, setIsSubmittingQuickAdjust] = useState(false);



  const [lastUpdated, setLastUpdated] = useState<

    Record<string | number, string>

  >({});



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

        .select('id, customer_name, status, amount, created_at')

        .order('created_at', { ascending: false });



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



  async function refreshTotalUsers() {

    setIsLoadingUsers(true);

    const supabase = createClient();



    try {

      const { count, error } = await supabase

        .from('auth.users' as any)

        .select('*', { count: 'exact', head: true });



      if (error) {

        console.error('Failed to load total users', error.message);

        return;

      }



      if (typeof count === 'number') {

        setTotalUsers(count);

      }

    } finally {

      setIsLoadingUsers(false);

    }

  }



  async function refreshInventory() {

    setInventoryError(null);

    setIsLoadingInventory(true);



    const supabase = createClient();



    try {

      const { data, error } = await supabase

        .from('inventory')

        .select('id, item_name, stock_count');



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

    refreshTotalUsers();



    return () => {

      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);

    };

  }, []);



  useEffect(() => {

    if (inventory.length === 0 && !isLoadingInventory) {

      refreshInventory();

    }

    // eslint-disable-next-line react-hooks/exhaustive-deps

  }, []);



  // Realtime inventory sync so dashboard reflects marketplace claims instantly

  useEffect(() => {

    const supabase = createClient();



    const channel = supabase

      .channel('inventory-realtime')

      .on(

        'postgres_changes',

        { event: '*', schema: 'public', table: 'inventory' },

        (payload) => {

          setInventory((prev) => {

            const next = [...prev];

            if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {

              const newRow = payload.new as { id: InventoryItem['id']; item_name?: string | null; stock_count: number };

              const idx = next.findIndex((i) => i.id === newRow.id);

              if (idx === -1) {

                next.push({

                  id: newRow.id,

                  item_name: newRow.item_name,

                  stock_count: newRow.stock_count,

                });

              } else {

                next[idx] = {

                  ...next[idx],

                  stock_count: newRow.stock_count,

                  item_name: newRow.item_name ?? next[idx].item_name,

                };

              }

            } else if (payload.eventType === 'DELETE') {

              const deleted = payload.old as { id: InventoryItem['id'] };

              return next.filter((i) => i.id !== deleted.id);

            }

            return next;

          });

        }

      )

      .subscribe();



    return () => {

      supabase.removeChannel(channel);

    };

  }, []);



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



  async function deleteOrder(orderId: Order['id']) {

    const previous = orders;

    setOrders((prev) => prev.filter((o) => o.id !== orderId));



    const supabase = createClient();

    const { error } = await supabase.from('orders').delete().eq('id', orderId);



    if (error) {

      setOrders(previous);

      setError(error.message);

      return;

    }



    showToast('Saved');

  }



  function shortOrderId(id: Order['id']) {

    if (typeof id !== 'string') return String(id);

    return id.replace(/-/g, '').slice(0, 8).toUpperCase();

  }



  function formatOrderDate(createdAt?: string | null) {

    if (!createdAt) return '—';

    const d = new Date(createdAt);

    if (Number.isNaN(d.getTime())) return '—';

    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' });

  }



  const normalizedSearch = orderSearch.trim().toLowerCase();

  const filteredOrders = orders.filter((o) => {

    const matchesSearch =

      !normalizedSearch || (o.customer_name || '').toLowerCase().includes(normalizedSearch);

    const matchesStatus =

      orderStatusFilter === 'All' ||

      (o.status || '').toLowerCase() === orderStatusFilter.toLowerCase();

    return matchesSearch && matchesStatus;

  });



  const pendingCount = orders.filter((o) => (o.status || '').toLowerCase() === 'pending').length;

  const shippedCount = orders.filter((o) => (o.status || '').toLowerCase() === 'shipped').length;

  const completedCount = orders.length;

  const totalRevenue = orders.reduce((sum, o) => {

    const amt = typeof o.amount === 'number' ? o.amount : Number(o.amount ?? 0);

    return Number.isNaN(amt) ? sum : sum + amt;

  }, 0);

  const lowStockCount = inventory.filter((i) => (i.stock_count ?? 0) < 5).length;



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

    setLastUpdated((prev) => ({

      ...prev,

      [itemId]: new Date().toLocaleString(),

    }));

  }



  async function setStockExact(itemId: InventoryItem['id'], value: number) {

    const existing = inventory.find((i) => i.id === itemId);

    if (!existing) return;



    const nextCount = Math.max(0, Math.floor(value));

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

    setLastUpdated((prev) => ({

      ...prev,

      [itemId]: new Date().toLocaleString(),

    }));

  }



  async function handleQuickAdjustSubmit(e: FormEvent<HTMLFormElement>) {

    e.preventDefault();

    setQuickAdjustError(null);



    if (!quickAdjustItemId) {

      setQuickAdjustError('Please select an item.');

      return;

    }



    if (!quickAdjustDelta) {

      setQuickAdjustError('Please enter a quantity change.');

      return;

    }



    const numericDelta = Number(quickAdjustDelta);

    if (Number.isNaN(numericDelta) || numericDelta === 0) {

      setQuickAdjustError('Quantity change must be a non-zero number.');

      return;

    }



    setIsSubmittingQuickAdjust(true);



    try {

      await changeStock(quickAdjustItemId, numericDelta);

      // Reason is currently not persisted, but can be wired into an audit table later

      showToast('Saved');

      setIsQuickAdjustOpen(false);

      setQuickAdjustDelta('');

      setQuickAdjustReason('Stock In');

    } catch {

      setQuickAdjustError('Failed to apply quick adjustment.');

    } finally {

      setIsSubmittingQuickAdjust(false);

    }

  }



  return (

    <div className="min-h-screen bg-slate-950 text-slate-50 flex">

      {/* Sidebar */}

      <aside className="hidden md:flex w-64 flex-col border-r border-[#8C1C1C]/30 bg-gradient-to-b from-[#8C1C1C]/40 to-slate-950 px-4 py-5">

        <div className="flex items-center gap-2 px-2 pb-6">

          <div className="h-8 w-8 rounded-xl bg-[#4A773C]/20 border border-[#4A773C]/60 flex items-center justify-center">

            <span className="text-sm font-semibold text-[#4A773C]">NB</span>

          </div>

          <div>

            <p className="text-sm font-semibold tracking-tight">NemaBite</p>

            <p className="text-xs text-slate-400">Bio-control dashboard</p>

          </div>

        </div>



        <nav className="space-y-1 flex-1">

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

        <header className="mb-6 flex flex-col gap-4">

          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">

            <div>

              <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">

                {activeTab === 'orders'

                  ? 'Orders'

                  : 'Inventory'}

              </h1>

              <p className="mt-1 text-sm text-slate-400">

                {activeTab === 'orders'

                  ? 'Create and manage NemaBite orders in real time.'

                  : 'Adjust stock counts instantly across your inventory.'}

              </p>

            </div>

            {activeTab === 'orders' && (

              <button

                type="button"

                onClick={() => {

                  setIsCreating(true);

                  setCreateError(null);

                }}

                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#4A773C] px-4 py-2 text-sm font-medium text-slate-50 shadow-lg shadow-[#4A773C]/30 hover:bg-[#3f6534] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A773C] focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"

              >

                <span className="h-1.5 w-1.5 rounded-full bg-slate-50" />

                <span>Create New Order</span>

              </button>

            )}

          </div>



          {/* Global stats row */}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">

              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">

                Total Users

              </p>

              <p className="mt-1 text-2xl font-semibold text-slate-50">

                {isLoadingUsers

                  ? '—'

                  : totalUsers != null

                  ? totalUsers.toLocaleString()

                  : '—'}

              </p>

              <p className="mt-1 text-[11px] text-slate-500">

                Target: <span className="font-medium text-emerald-400">500</span> users

              </p>

            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">

              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">

                Meals Saved

              </p>

              <p className="mt-1 text-2xl font-semibold text-slate-50">

                {completedCount.toLocaleString()}

              </p>

              <p className="mt-1 text-[11px] text-slate-500">

                Count of all NemaBite orders

              </p>

            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">

              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">

                Total Revenue

              </p>

              <p className="mt-1 text-2xl font-semibold text-slate-50">

                {totalRevenue.toLocaleString(undefined, {

                  style: 'currency',

                  currency: 'AED',

                })}

              </p>

              <p className="mt-1 text-[11px] text-slate-500">

                Gross value of all orders

              </p>

            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">

              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">

                Inventory Health

              </p>

              <p className="mt-1 text-2xl font-semibold text-slate-50">

                {lowStockCount.toLocaleString()}

              </p>

              <p className="mt-1 text-[11px] text-slate-500">

                Items with stock below 5

              </p>

            </div>

          </div>

        </header>



        {activeTab === 'orders' ? (

          <section className="space-y-3">

            {/* Summary pills */}

            <div className="flex flex-wrap gap-2">

              <StatPill label="Pending" value={pendingCount} tone="amber" />

              <StatPill label="Shipped" value={shippedCount} tone="sky" />

              <StatPill label="Completed" value={completedCount} tone="emerald" />

            </div>



            {/* Search + filter */}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

              <div className="flex-1">

                <input

                  type="text"

                  value={orderSearch}

                  onChange={(e) => setOrderSearch(e.target.value)}

                  placeholder="Search customers…"

                  className="w-full rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-sm text-slate-50 outline-none transition focus:border-sky-500"

                />

              </div>

              <div className="flex items-center gap-2">

                <select

                  value={orderStatusFilter}

                  onChange={(e) => setOrderStatusFilter(e.target.value)}

                  className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-sm text-slate-50 outline-none transition focus:border-sky-500"

                >

                  <option value="All">All statuses</option>

                  <option value="Pending">Pending</option>

                  <option value="Processing">Processing</option>

                  <option value="Shipped">Shipped</option>

                  <option value="Delivered">Delivered</option>

                  <option value="Completed">Completed</option>

                </select>

              </div>

            </div>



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

                    <Th>Date</Th>

                    <Th>Order ID</Th>

                    <Th>Customer Name</Th>

                    <Th>Status</Th>

                    <Th className="text-right">Amount</Th>

                    <Th className="text-right">Actions</Th>

                  </tr>

                </thead>

                <tbody>

                  {isLoading ? (

                    <tr>

                      <Td colSpan={6} className="text-center text-slate-400">

                        Loading orders...

                      </Td>

                    </tr>

                  ) : filteredOrders.length === 0 ? (

                    <tr>

                      <Td colSpan={6} className="text-center text-slate-400">

                        No orders found matching your criteria.

                      </Td>

                    </tr>

                  ) : (

                    filteredOrders.map((order) => (

                      <tr

                        key={order.id}

                        className={`border-b last:border-0 hover:bg-slate-900/80 transition ${

                          order.id === savedOrderId

                            ? 'border-emerald-500/70'

                            : 'border-slate-800/70'

                        }`}

                      >

                        <Td className="text-slate-300">{formatOrderDate(order.created_at)}</Td>

                        <Td className="font-mono text-xs text-slate-200">

                          {shortOrderId(order.id)}

                        </Td>

                        <Td>{order.customer_name}</Td>

                        <Td>

                          <select

                            value={

                              ['Processing', 'Shipped', 'Delivered'].includes(order.status)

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

                        <Td className="text-right">

                          <div className="relative inline-flex">

                            <button

                              type="button"

                              onClick={() =>

                                setOpenOrderActionsId((prev) =>

                                  prev === order.id ? null : order.id

                                )

                              }

                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-950/40 text-slate-200 hover:bg-slate-900 transition"

                              aria-label="More actions"

                            >

                              <MoreHorizontal className="h-4 w-4" />

                            </button>



                            {openOrderActionsId === order.id && (

                              <>

                                <button

                                  type="button"

                                  className="fixed inset-0 z-30 cursor-default"

                                  onClick={() => setOpenOrderActionsId(null)}

                                  aria-label="Close menu"

                                />

                                <div className="absolute right-0 top-9 z-40 w-48 overflow-hidden rounded-lg border border-slate-800 bg-slate-950 shadow-xl shadow-black/40">

                                  <button

                                    type="button"

                                    onClick={() => {

                                      setReceiptOrder(order);

                                      setOpenOrderActionsId(null);

                                    }}

                                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-slate-100 hover:bg-slate-900"

                                  >

                                    <FileText className="h-4 w-4 text-slate-300" />

                                    View Receipt

                                  </button>

                                  <button

                                    type="button"

                                    onClick={() => {

                                      showToast('Email not configured');

                                      setOpenOrderActionsId(null);

                                    }}

                                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-slate-100 hover:bg-slate-900"

                                  >

                                    <Mail className="h-4 w-4 text-slate-300" />

                                    Email Customer

                                  </button>

                                  <div className="h-px bg-slate-800" />

                                  <button

                                    type="button"

                                    onClick={() => {

                                      setOpenOrderActionsId(null);

                                      void deleteOrder(order.id);

                                    }}

                                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-red-200 hover:bg-red-500/10"

                                  >

                                    <Trash2 className="h-4 w-4 text-red-300" />

                                    Delete Order

                                  </button>

                                </div>

                              </>

                            )}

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

                    <Th className="text-right">Last Updated</Th>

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

                        <Td>{item.item_name || `Item ${item.id}`}</Td>

                        <Td className="text-right font-medium">

                          {editingStockId === item.id ? (

                            <input

                              type="number"

                              value={editingStockValue}

                              onChange={(e) => setEditingStockValue(e.target.value)}

                              onBlur={() => {

                                const value = Number(editingStockValue);

                                if (!Number.isNaN(value)) {

                                  void setStockExact(item.id, value);

                                }

                                setEditingStockId(null);

                              }}

                              onKeyDown={(e) => {

                                if (e.key === 'Enter') {

                                  e.preventDefault();

                                  const value = Number(editingStockValue);

                                  if (!Number.isNaN(value)) {

                                    void setStockExact(item.id, value);

                                  }

                                  setEditingStockId(null);

                                } else if (e.key === 'Escape') {

                                  setEditingStockId(null);

                                }

                              }}

                              className="w-20 rounded-md border border-slate-700 bg-slate-950/60 px-2 py-1 text-right text-sm text-slate-50 outline-none focus:border-sky-500"

                              autoFocus

                            />

                          ) : (

                            <button

                              type="button"

                              onClick={() => {

                                setEditingStockId(item.id);

                                setEditingStockValue(String(item.stock_count ?? 0));

                              }}

                              className={`inline-flex items-center justify-end text-right text-sm ${

                                item.stock_count < 20

                                  ? 'text-red-400'

                                  : 'text-slate-100'

                              }`}

                            >

                              {item.stock_count}

                            </button>

                          )}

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

                        <Td className="text-right text-xs text-slate-400">

                          {lastUpdated[item.id] || '—'}

                        </Td>

                      </tr>

                    ))

                  )}

                </tbody>

              </table>

            </div>



            <div className="flex justify-end">

              <button

                type="button"

                onClick={() => {

                  setQuickAdjustItemId(

                    inventory.length ? (inventory[0].id as InventoryItem['id']) : null

                  );

                  setQuickAdjustError(null);

                  setIsQuickAdjustOpen(true);

                }}

                className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-slate-100 shadow-sm hover:bg-slate-700 transition"

              >

                Quick Adjust

              </button>

            </div>

          </section>

        )}

      </main>



      {/* Quick Adjust Modal */}

      {isQuickAdjustOpen && (

        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4">

          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/95 p-5 shadow-2xl shadow-black/70">

            <div className="mb-3 flex items-center justify-between">

              <h2 className="text-sm font-semibold text-slate-100">

                Quick Adjust Stock

              </h2>

              <button

                type="button"

                onClick={() => setIsQuickAdjustOpen(false)}

                className="text-xs text-slate-400 hover:text-slate-200"

              >

                Close

              </button>

            </div>



            <form className="space-y-3" onSubmit={handleQuickAdjustSubmit}>

              <div className="space-y-1.5">

                <label className="block text-xs font-medium text-slate-300">

                  Item

                </label>

                <select

                  value={quickAdjustItemId ?? ''}

                  onChange={(e) =>

                    setQuickAdjustItemId(

                      e.target.value

                        ? (e.target.value as unknown as InventoryItem['id'])

                        : null

                    )

                  }

                  className="block w-full rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-50 outline-none focus:border-sky-500"

                >

                  <option value="">Select an item</option>

                  {inventory.map((item) => (

                    <option key={item.id} value={String(item.id)}>

                      {item.item_name || `Item ${item.id}`}

                    </option>

                  ))}

                </select>

              </div>



              <div className="space-y-1.5">

                <label className="block text-xs font-medium text-slate-300">

                  Quantity Change

                </label>

                <input

                  type="number"

                  value={quickAdjustDelta}

                  onChange={(e) => setQuickAdjustDelta(e.target.value)}

                  placeholder="+50 or -10"

                  className="block w-full rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-50 outline-none focus:border-sky-500"

                />

              </div>



              <div className="space-y-1.5">

                <label className="block text-xs font-medium text-slate-300">

                  Reason

                </label>

                <select

                  value={quickAdjustReason}

                  onChange={(e) => setQuickAdjustReason(e.target.value)}

                  className="block w-full rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-50 outline-none focus:border-sky-500"

                >

                  <option value="Stock In">Stock In</option>

                  <option value="Sale">Sale</option>

                  <option value="Damage">Damage</option>

                </select>

              </div>



              {quickAdjustError && (

                <p className="text-xs text-red-300">{quickAdjustError}</p>

              )}



              <div className="mt-3 flex justify-end gap-2">

                <button

                  type="button"

                  onClick={() => setIsQuickAdjustOpen(false)}

                  className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"

                >

                  Cancel

                </button>

                <button

                  type="submit"

                  disabled={isSubmittingQuickAdjust}

                  className="rounded-md bg-[#4A773C] px-4 py-1.5 text-xs font-medium text-slate-50 shadow-sm hover:bg-[#3f6534] disabled:cursor-not-allowed disabled:opacity-70"

                >

                  {isSubmittingQuickAdjust ? 'Saving...' : 'Apply'}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}



      {/* Receipt Modal */}

      {receiptOrder && (

        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4">

          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/95 p-5 shadow-2xl shadow-black/70">

            <div className="mb-3 flex items-center justify-between">

              <h2 className="text-sm font-semibold text-slate-100">

                Receipt

              </h2>

              <button

                type="button"

                onClick={() => setReceiptOrder(null)}

                className="text-xs text-slate-400 hover:text-slate-200"

              >

                Close

              </button>

            </div>



            <div className="space-y-2 text-sm">

              <div className="flex items-center justify-between">

                <span className="text-xs text-slate-400">Order ID</span>

                <span className="font-mono text-xs text-slate-200">

                  {shortOrderId(receiptOrder.id)}

                </span>

              </div>

              <div className="flex items-center justify-between">

                <span className="text-xs text-slate-400">Date</span>

                <span className="text-xs text-slate-200">

                  {formatOrderDate(receiptOrder.created_at)}

                </span>

              </div>

              <div className="flex items-center justify-between">

                <span className="text-xs text-slate-400">Customer</span>

                <span className="text-xs text-slate-200">{receiptOrder.customer_name}</span>

              </div>

              <div className="flex items-center justify-between">

                <span className="text-xs text-slate-400">Status</span>

                <span className="text-xs text-slate-200">{receiptOrder.status}</span>

              </div>

              <div className="h-px bg-slate-800 my-2" />

              <div className="flex items-center justify-between">

                <span className="text-xs font-medium text-slate-200">Amount</span>

                <span className="text-xs font-semibold text-slate-50">

                  {typeof receiptOrder.amount === 'number'

                    ? receiptOrder.amount.toLocaleString(undefined, {

                        style: 'currency',

                        currency: 'USD',

                      })

                    : receiptOrder.amount}

                </span>

              </div>

            </div>

          </div>

        </div>

      )}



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



type StatPillProps = {

  label: string;

  value: number;

  tone: 'amber' | 'sky' | 'emerald';

};



function StatPill({ label, value, tone }: StatPillProps) {

  const toneClasses =

    tone === 'amber'

      ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'

      : tone === 'sky'

      ? 'border-sky-500/40 bg-sky-500/10 text-sky-200'

      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200';



  return (

    <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${toneClasses}`}>

      <span className="font-medium">{label}</span>

      <span className="rounded-full bg-slate-950/40 px-2 py-0.5 text-xs font-semibold text-slate-50">

        {value}

      </span>

    </div>

  );

}