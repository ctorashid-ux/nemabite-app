'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Settings,
  LogOut,
  DollarSign,
  Activity,
  Boxes,
} from 'lucide-react';
import { createClient } from '../../utils/supabase/client';

type Order = {
  id: string | number;
  customer_name: string;
  status: string;
  amount: number;
};

export default function DashboardPage() {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();

    async function loadOrders() {
      try {
        const { data, error } = await supabase
          .from('orders')
          .select('id, customer_name, status, amount')
          .limit(10);

        if (error) {
          setOrdersError(error.message);
          return;
        }

        setOrders((data || []) as Order[]);
      } catch (err) {
        setOrdersError('Unable to load recent orders.');
      } finally {
        setIsLoadingOrders(false);
      }
    }

    loadOrders();
  }, []);

  async function handleLogout() {
    setIsLoggingOut(true);
    const supabase = createClient();

    try {
      await supabase.auth.signOut();
      router.push('/login');
    } catch (error) {
      // Optional: surface a toast or inline error if desired
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-slate-800 bg-gradient-to-b from-slate-950 to-slate-900/80 px-4 py-5">
        <div className="flex items-center gap-2 px-2 pb-6">
          <div className="h-8 w-8 rounded-xl bg-sky-500/10 border border-sky-500/50 flex items-center justify-center">
            <span className="text-sm font-semibold text-sky-400">NB</span>
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight">NemaBite</p>
            <p className="text-xs text-slate-400">Bio-control dashboard</p>
          </div>
        </div>

        <nav className="space-y-1 flex-1">
          <SidebarItem icon={LayoutDashboard} label="Overview" active />
          <SidebarItem icon={ShoppingBag} label="Orders" />
          <SidebarItem icon={Package} label="Inventory" />
          <SidebarItem icon={Settings} label="Settings" />
        </nav>

        <button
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
        {/* Top bar (for smaller screens, includes logout) */}
        <div className="mb-6 flex items-center justify-between gap-3 md:hidden">
          <div>
            <p className="text-sm font-semibold tracking-tight">NemaBite</p>
            <p className="text-xs text-slate-400">Bio-control dashboard</p>
          </div>
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800/80 transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <LogOut className="h-3 w-3" />
            <span>{isLoggingOut ? 'Logging out...' : 'Logout'}</span>
          </button>
        </div>

        {/* Header */}
        <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
              Overview
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              High-level view of your NemaBite performance today.
            </p>
          </div>
        </div>

        {/* Stats grid */}
        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            icon={DollarSign}
            label="Total Sales"
            value="$32,480"
            helper="+12.3% vs last week"
          />
          <StatCard
            icon={Activity}
            label="Active Orders"
            value="84"
            helper="18 dispatches in the last 24h"
          />
          <StatCard
            icon={Boxes}
            label="NemaBite Stock"
            value="12,450 units"
            helper="Warehouse: 3 locations"
          />
        </section>

        {/* Recent orders table */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-slate-100">
                Recent Orders
              </h2>
              <p className="text-xs text-slate-400">
                Latest NemaBite shipments across your network.
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur">
            {ordersError ? (
              <div className="px-4 py-3 text-sm text-red-200 bg-red-500/10 border-b border-red-500/40">
                {ordersError}
              </div>
            ) : null}

            <table className="min-w-full text-sm">
              <thead className="bg-slate-900/80 border-b border-slate-800">
                <tr>
                  <Th>Customer Name</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Amount</Th>
                </tr>
              </thead>
              <tbody>
                {isLoadingOrders ? (
                  <tr>
                    <Td colSpan={3} className="text-center text-slate-400">
                      Loading orders...
                    </Td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <Td colSpan={3} className="text-center text-slate-400">
                      No recent orders found.
                    </Td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-slate-800/70 last:border-0 hover:bg-slate-900/80 transition"
                    >
                      <Td>{order.customer_name}</Td>
                      <Td>
                        <StatusPill status={order.status} />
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
      </main>
    </div>
  );
}

type SidebarItemProps = {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  label: string;
  active?: boolean;
};

function SidebarItem({ icon: Icon, label, active }: SidebarItemProps) {
  return (
    <button
      type="button"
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

type StatCardProps = {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  label: string;
  value: string;
  helper?: string;
};

function StatCard({ icon: Icon, label, value, helper }: StatCardProps) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg shadow-slate-950/50">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            {label}
          </p>
          <p className="mt-1 text-xl font-semibold tracking-tight text-slate-50">
            {value}
          </p>
          {helper && (
            <p className="mt-1 text-xs text-slate-400">
              {helper}
            </p>
          )}
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/10 border border-sky-500/40 text-sky-400">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="pointer-events-none absolute -right-8 -top-8 h-20 w-20 rounded-full bg-sky-500/10 blur-2xl" />
    </div>
  );
}

type ThProps = React.ThHTMLAttributes<HTMLTableCellElement>;

function Th({ className = '', ...props }: ThProps) {
  return (
    <th
      className={`px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 ${className}`}
      {...props}
    />
  );
}

type TdProps = React.TdHTMLAttributes<HTMLTableCellElement>;

function Td({ className = '', ...props }: TdProps) {
  return (
    <td
      className={`px-4 py-2 align-middle text-sm text-slate-200 ${className}`}
      {...props}
    />
  );
}

type StatusPillProps = {
  status: 'Shipped' | 'Processing' | 'Delivered' | 'Pending' | string;
};

function StatusPill({ status }: StatusPillProps) {
  let colorClasses =
    'bg-slate-800/70 text-slate-200 border-slate-700';

  if (status === 'Shipped' || status === 'Delivered') {
    colorClasses = 'bg-emerald-500/10 text-emerald-300 border-emerald-500/40';
  } else if (status === 'Processing') {
    colorClasses = 'bg-sky-500/10 text-sky-300 border-sky-500/40';
  } else if (status === 'Pending') {
    colorClasses = 'bg-amber-500/10 text-amber-300 border-amber-500/40';
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${colorClasses}`}
    >
      {status}
    </span>
  );
}

