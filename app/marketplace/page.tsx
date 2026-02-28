'use client';

import { useEffect, useState } from 'react';
import { Toaster, toast } from 'sonner';
import Link from 'next/link';
import { createClient } from '@/src/utils/supabase/client';

type InventoryItem = {
  id: string | number;
  item_name: string | null;
  stock_count: number;
  price?: number | null;
};

export default function MarketplacePage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userName, setUserName] = useState('');
  const [isClaimingId, setIsClaimingId] = useState<InventoryItem['id'] | null>(
    null
  );

  useEffect(() => {
    const supabase = createClient();

    async function fetchInventory() {
      try {
        const { data, error } = await supabase
          .from('inventory')
          .select('id, item_name, stock_count, price')
          .order('stock_count', { ascending: false });

        if (error) {
          setError(error.message);
          return;
        }

        setItems((data || []) as InventoryItem[]);
      } catch (err) {
        setError('Unable to load surplus meals.');
      } finally {
        setLoading(false);
      }
    }

    fetchInventory();
  }, []);

  function getPrice(item: InventoryItem): number {
    if (typeof item.price === 'number') return item.price;
    return 25;
  }

  async function handleClaim(item: InventoryItem) {
    if (!userName.trim()) {
      toast.error('Please enter your name first.');
      return;
    }

    if (!item.stock_count || item.stock_count <= 0) {
      toast.error('Sold out. This meal is no longer available.');
      return;
    }

    const supabase = createClient();
    const price = getPrice(item);

    setIsClaimingId(item.id);

    try {
      // 1. Decrease stock_count in inventory by 1
      const { data: updated, error: stockError } = await supabase
        .from('inventory')
        .update({ stock_count: item.stock_count - 1 })
        .eq('id', item.id)
        .gt('stock_count', 0)
        .select('id, stock_count')
        .single();

      if (stockError || !updated) {
        toast.error('Sold out. This meal is no longer available.');
        setIsClaimingId(null);
        return;
      }

      // 2. Insert new row into orders with user's name, price, status 'Pending'
      const { error: orderError } = await supabase.from('orders').insert({
        customer_name: userName.trim(),
        amount: price,
        status: 'Pending',
      });

      if (orderError) {
        toast.error('Order could not be created. Please try again.');
        setIsClaimingId(null);
        return;
      }

      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id
            ? { ...i, stock_count: Math.max(0, (i.stock_count || 0) - 1) }
            : i
        )
      );

      toast.success('Meal Reserved! Check your email for pickup instructions.');
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsClaimingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0505] text-slate-50">
      {/* Mobile-first: max width like a phone app */}
      <main className="mx-auto flex min-h-screen max-w-md flex-col gap-4 px-4 py-5 sm:max-w-lg">
        {/* Header - NemaBite Red */}
        <header className="space-y-2">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="text-xs text-slate-400 hover:text-slate-200"
            >
              ← Back
            </Link>
          </div>
          <div className="rounded-xl border border-[#8C1C1C]/60 bg-[#8C1C1C]/20 px-4 py-3">
            <h1 className="text-lg font-bold text-[#fca5a5]">
              NemaBite Surplus
            </h1>
            <p className="mt-0.5 text-sm text-slate-300">
              Reserve discounted meals from local restaurants
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3">
            <label className="block text-xs font-medium text-slate-400">
              Your name (for pickup)
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="e.g. Rashid"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-black/40 px-3 py-2 text-sm text-slate-50 outline-none focus:border-[#4A773C]"
            />
          </div>
        </header>

        {/* Surplus Meal Cards */}
        <section>
          {error && (
            <div className="mb-4 rounded-lg border border-red-500/60 bg-red-500/10 px-3 py-2 text-sm text-red-100">
              {error}
            </div>
          )}

          {loading ? (
            <p className="text-sm text-slate-400">Loading surplus meals…</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-slate-400">
              No surplus meals available. Check back later.
            </p>
          ) : (
            <div className="grid gap-3">
              {items.map((item) => {
                const price = getPrice(item);
                const soldOut = !item.stock_count || item.stock_count <= 0;

                return (
                  <article
                    key={item.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60"
                  >
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-50">
                            {item.item_name || 'Premium Dinner Bag'}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {item.stock_count} left in stock
                          </p>
                        </div>
                        <p className="text-lg font-bold text-[#4A773C]">
                          AED {price.toFixed(2)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleClaim(item)}
                        disabled={
                          isClaimingId === item.id || soldOut
                        }
                        className="inline-flex w-full items-center justify-center rounded-xl bg-[#4A773C] py-3 text-sm font-semibold text-slate-50 shadow-lg transition hover:bg-[#3f6534] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {soldOut
                          ? 'Sold Out'
                          : isClaimingId === item.id
                          ? 'Reserving…'
                          : 'Claim Surplus'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Toaster richColors position="bottom-center" />
    </div>
  );
}
