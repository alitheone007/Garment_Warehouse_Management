import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, inr } from '@/components/ui-kit';
import { TID } from '@/lib/testIds';
import { ScanBarcode, Trash2, Plus, Minus, Receipt, X, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function POS() {
  const qc = useQueryClient();
  const [storeId, setStoreId] = useState('');
  const [cart, setCart] = useState([]);
  const [barcode, setBarcode] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [paymentMode, setPaymentMode] = useState('CASH');
  const [discountPct, setDiscountPct] = useState(0);
  const [invoice, setInvoice] = useState(null);
  const [search, setSearch] = useState('');

  const { data: stores } = useQuery({
    queryKey: ['stores'],
    queryFn: async () => (await api.get('/inventory/stores')).data.items,
  });

  useEffect(() => {
    if (stores?.length && !storeId) setStoreId(stores[0].id);
  }, [stores, storeId]);

  const { data: stockResults } = useQuery({
    enabled: !!storeId,
    queryKey: ['pos-stock', storeId, search],
    queryFn: async () => (await api.get('/inventory/store-stock', { params: { storeId, search, limit: 24 } })).data,
  });

  const addToCart = (product) => {
    setCart((c) => {
      const existing = c.find((i) => i.productId === product.id);
      if (existing) return c.map((i) => i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...c, {
        productId: product.id, name: product.name, sku: product.sku,
        price: Number(product.sellingPrice), quantity: 1, imageUrl: product.imageUrl,
      }];
    });
  };

  const submitBarcode = async (e) => {
    e?.preventDefault();
    if (!barcode.trim()) return;
    try {
      const { data: p } = await api.get(`/products/barcode/${barcode.trim()}`);
      addToCart(p);
      setBarcode('');
    } catch {
      toast.error('Product not found');
    }
  };

  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const discount = Math.round(subtotal * (discountPct / 100));
  const tax = Math.round((subtotal - discount) * 0.05);
  const total = subtotal - discount + tax;

  const saleMut = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/sales', {
        storeId,
        customerName: customerName || null,
        paymentMode,
        discount,
        taxRate: 5,
        items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity, price: i.price, discount: 0 })),
      });
      return data;
    },
    onSuccess: (data) => {
      setInvoice(data);
      setCart([]);
      setCustomerName('');
      setDiscountPct(0);
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Sale failed'),
  });

  return (
    <>
      <PageHeader kicker="Point of Sale" title="POS Register" subtitle="Scan barcodes, build the cart, and complete sales." />
      <PageBody>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[calc(100vh-220px)]">
          <Card className="lg:col-span-2 p-5 flex flex-col">
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <select data-testid={TID.posStoreSelect} value={storeId} onChange={(e) => setStoreId(e.target.value)}
                className="h-10 px-3 rounded-md border border-zinc-200 text-sm bg-white">
                {stores?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>

              <form onSubmit={submitBarcode} className="relative flex-1 max-w-md">
                <ScanBarcode size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  data-testid={TID.posBarcode}
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="Scan or enter barcode and press Enter"
                  className="w-full h-10 pl-9 pr-3 rounded-md border border-zinc-200 text-sm focus:outline-none focus:border-zinc-950 focus:ring-1 focus:ring-zinc-950 mono"
                />
              </form>

              <div className="relative flex-1 max-w-xs">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Browse catalogue…"
                  className="w-full h-10 pl-9 pr-3 rounded-md border border-zinc-200 text-sm focus:outline-none focus:border-zinc-950 focus:ring-1 focus:ring-zinc-950" />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 overflow-y-auto pr-1">
              {stockResults?.items.filter(r => r.quantity > 0).map((row) => (
                <button
                  key={row.id}
                  onClick={() => addToCart(row.product)}
                  className="text-left border border-zinc-200 rounded-md bg-white hover:border-zinc-950 transition-colors p-3 group"
                >
                  {row.product.imageUrl ? (
                    <img src={row.product.imageUrl} alt="" className="w-full h-24 object-cover rounded-md border border-zinc-100" />
                  ) : <div className="w-full h-24 rounded-md bg-zinc-100" />}
                  <div className="text-xs font-medium text-zinc-900 mt-2 line-clamp-2">{row.product.name}</div>
                  <div className="text-[10px] text-zinc-500 mono">{row.product.sku}</div>
                  <div className="flex items-center justify-between mt-1.5">
                    <div className="text-sm font-semibold">{inr(row.product.sellingPrice)}</div>
                    <div className="text-[10px] text-zinc-500">{row.quantity} in stock</div>
                  </div>
                </button>
              ))}
              {stockResults?.items.length === 0 && (
                <div className="col-span-full text-center text-sm text-zinc-500 py-12">No products available.</div>
              )}
            </div>
          </Card>

          <Card className="p-5 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-[Outfit] text-lg font-medium tracking-tight">Cart</h3>
              {cart.length > 0 && <button onClick={() => setCart([])} className="text-xs text-zinc-500 hover:text-red-600">Clear</button>}
            </div>

            <div className="flex-1 overflow-y-auto -mx-2 px-2 min-h-[200px]">
              {cart.length === 0 && <div className="text-sm text-zinc-500 text-center py-10">Cart is empty</div>}
              {cart.map((item) => (
                <div key={item.productId} data-testid={TID.posCartItem(item.productId)}
                  className="flex items-center gap-3 py-2 border-b border-zinc-100">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-zinc-900 truncate">{item.name}</div>
                    <div className="text-[11px] text-zinc-500 mono">{item.sku} · {inr(item.price)}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setCart(c => c.map(i => i.productId === item.productId ? { ...i, quantity: Math.max(1, i.quantity - 1) } : i))}
                      className="size-6 rounded border border-zinc-200 flex items-center justify-center hover:bg-zinc-50"><Minus size={11} /></button>
                    <span className="w-7 text-center text-sm mono">{item.quantity}</span>
                    <button onClick={() => setCart(c => c.map(i => i.productId === item.productId ? { ...i, quantity: i.quantity + 1 } : i))}
                      className="size-6 rounded border border-zinc-200 flex items-center justify-center hover:bg-zinc-50"><Plus size={11} /></button>
                  </div>
                  <button onClick={() => setCart(c => c.filter(i => i.productId !== item.productId))}
                    className="text-zinc-400 hover:text-red-600"><Trash2 size={13} /></button>
                </div>
              ))}
            </div>

            <div className="border-t border-zinc-200 mt-3 pt-3 space-y-3">
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer name (optional)"
                className="w-full h-9 px-3 rounded-md border border-zinc-200 text-sm focus:outline-none focus:border-zinc-950 focus:ring-1 focus:ring-zinc-950" />

              <div className="grid grid-cols-2 gap-2">
                <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}
                  className="h-9 px-2 rounded-md border border-zinc-200 text-sm bg-white">
                  <option>CASH</option><option>CARD</option><option>UPI</option>
                </select>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-zinc-500">Disc%</span>
                  <input type="number" min="0" max="100" value={discountPct} onChange={(e) => setDiscountPct(Number(e.target.value || 0))}
                    className="h-9 px-2 rounded-md border border-zinc-200 text-sm w-full mono" />
                </div>
              </div>

              <div className="text-sm space-y-1.5">
                <div className="flex justify-between text-zinc-600"><span>Subtotal</span><span className="mono">{inr(subtotal)}</span></div>
                <div className="flex justify-between text-zinc-600"><span>Discount</span><span className="mono">-{inr(discount)}</span></div>
                <div className="flex justify-between text-zinc-600"><span>Tax (5%)</span><span className="mono">{inr(tax)}</span></div>
                <div className="flex justify-between font-semibold text-zinc-950 text-base pt-1 border-t border-zinc-200"
                  data-testid={TID.posTotal}>
                  <span>Total</span><span className="mono">{inr(total)}</span>
                </div>
              </div>

              <button
                data-testid={TID.posCheckout}
                onClick={() => saleMut.mutate()}
                disabled={cart.length === 0 || saleMut.isPending}
                className="w-full h-11 rounded-md bg-zinc-950 text-white font-medium text-sm hover:bg-zinc-800 disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <Receipt size={16} /> Checkout
              </button>
            </div>
          </Card>
        </div>

        <AnimatePresence>
          {invoice && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
              <motion.div initial={{ scale: 0.96, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 12 }}
                data-testid={TID.posInvoice}
                className="bg-white rounded-md border border-zinc-200 w-full max-w-md max-h-[90vh] overflow-y-auto">
                <div className="p-5 border-b border-zinc-200 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500">Invoice</div>
                    <div className="font-[Outfit] text-xl font-semibold mono">{invoice.invoiceNo}</div>
                  </div>
                  <button onClick={() => setInvoice(null)} className="p-1 rounded hover:bg-zinc-100"><X size={16} /></button>
                </div>
                <div className="p-5 text-sm space-y-1.5">
                  <div className="flex justify-between"><span className="text-zinc-500">Store</span><span>{invoice.store?.name}</span></div>
                  <div className="flex justify-between"><span className="text-zinc-500">Date</span><span>{new Date(invoice.createdAt).toLocaleString()}</span></div>
                  <div className="flex justify-between"><span className="text-zinc-500">Payment</span><span>{invoice.paymentMode}</span></div>
                </div>
                <div className="border-t border-zinc-200">
                  <table className="w-full text-sm">
                    <thead><tr className="text-[10px] uppercase tracking-wider text-zinc-500 border-b border-zinc-200">
                      <th className="text-left px-5 py-2">Item</th><th className="text-right px-2">Qty</th><th className="text-right px-5">Total</th>
                    </tr></thead>
                    <tbody>
                      {invoice.items.map((it) => (
                        <tr key={it.id} className="border-b border-zinc-100">
                          <td className="px-5 py-2">{it.product?.name}</td>
                          <td className="text-right px-2 mono">{it.quantity}</td>
                          <td className="text-right px-5 mono">{inr(it.lineTotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="p-5 space-y-1.5 text-sm border-t border-zinc-200">
                  <div className="flex justify-between"><span>Subtotal</span><span className="mono">{inr(invoice.subtotal)}</span></div>
                  <div className="flex justify-between"><span>Discount</span><span className="mono">-{inr(invoice.discount)}</span></div>
                  <div className="flex justify-between"><span>Tax</span><span className="mono">{inr(invoice.tax)}</span></div>
                  <div className="flex justify-between font-semibold pt-1 border-t border-zinc-200"><span>Total</span><span className="mono">{inr(invoice.total)}</span></div>
                </div>
                <div className="p-5 border-t border-zinc-200 flex gap-2">
                  <button onClick={() => window.print()} className="flex-1 h-10 rounded-md border border-zinc-200 text-sm font-medium hover:bg-zinc-50">Print</button>
                  <button onClick={() => setInvoice(null)} className="flex-1 h-10 rounded-md bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800">Done</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </PageBody>
    </>
  );
}
