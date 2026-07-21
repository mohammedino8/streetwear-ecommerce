import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  ArrowLeft,
  Check,
  ImagePlus,
  LogOut,
  Menu,
  Minus,
  Moon,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import brandImage from "./assets/brand-image.jpg";
import "./index.css";


const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:4000/api" : "/api");
const statusLabels = {
  pending: "En attente",
  confirmed: "Confirmee",
  shipped: "Expediee",
  delivered: "Livree",
};
const emptyProduct = {
  name: "",
  description: "",
  price: 0,
  compareAtPrice: "",
  brand: "Fashion Abdel",
  category: "",
  sizes: ["M"],
  colors: ["Black"],
  images: [""],
  isNew: false,
  isTrending: false,
  stock: 0,
};

function money(value) {
  return `${Number(value || 0).toFixed(2)} MAD`;
}

function splitValues(value) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function hasDiscount(product) {
  return Number(product.compareAtPrice) > Number(product.price);
}

function stockLabel(stock) {
  return Number(stock) > 0 ? "En stock" : "Rupture de stock";
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function App() {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem("cart") || "[]"));
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("theme") === "dark");
  const [menuOpen, setMenuOpen] = useState(false);
  const isAdminRoute = window.location.pathname.startsWith("/admin");

  useEffect(() => {
    axios
      .get(`${API_URL}/products`)
      .then((response) => setProducts(response.data))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))],
    [products],
  );

  const visibleProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory = category ? product.category === category : true;
      const search = `${product.name} ${product.brand} ${product.description}`.toLowerCase();
      return matchesCategory && search.includes(query.toLowerCase());
    });
  }, [category, products, query]);

  function addToCart(product, selection) {
    if (Number(product.stock) <= 0) return;
    const key = `${product.id}-${selection.size}-${selection.color}`;
    setCart((current) => {
      const existing = current.find((item) => item.key === key);
      if (existing) {
        return current.map((item) =>
          item.key === key ? { ...item, qty: item.qty + selection.qty } : item,
        );
      }

      return [
        ...current,
        {
          key,
          productId: product.id,
          name: product.name,
          price: product.price,
          image: product.images[0],
          size: selection.size,
          color: selection.color,
          qty: selection.qty,
        },
      ];
    });
    setCartOpen(true);
  }

  function updateQty(key, qty) {
    if (qty <= 0) {
      setCart((current) => current.filter((item) => item.key !== key));
      return;
    }
    setCart((current) => current.map((item) => (item.key === key ? { ...item, qty } : item)));
  }

  function onOrderCreated(createdOrder) {
    setOrder(createdOrder);
    setCart([]);
    setCheckoutOpen(false);
  }

  if (isAdminRoute) {
    return <AdminApp />;
  }

  return (
    <div className={`app-shell min-h-screen bg-stone-50 text-neutral-950 ${darkMode ? "dark" : ""}`}>
      <Header
        cartCount={cart.reduce((sum, item) => sum + item.qty, 0)}
        darkMode={darkMode}
        onCart={() => setCartOpen(true)}
        onTheme={() => setDarkMode((current) => !current)}
        onMenu={() => setMenuOpen(true)}
      />
      <main>
        <Hero />
        <BrandTicker />
        <FilterBar
          categories={categories}
          category={category}
          query={query}
          onCategory={setCategory}
          onQuery={setQuery}
        />
        {loading ? (
          <div className="px-4 py-16 text-center text-sm text-neutral-500">Chargement du vestiaire...</div>
        ) : (
          <>
            <ProductSection title="Nouveautes" products={products.filter((product) => product.isNew)} onSelect={setSelectedProduct} />
            <ProductSection title="Tendances" products={products.filter((product) => product.isTrending)} onSelect={setSelectedProduct} />
            <ProductSection title="Toute la collection" products={visibleProducts} onSelect={setSelectedProduct} />
          </>
        )}
      </main>
      <Footer />
      {selectedProduct && (
        <ProductDetail
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAdd={addToCart}
        />
      )}
      <CartDrawer
        cart={cart}
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onQty={updateQty}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />
      {checkoutOpen && (
        <CheckoutModal
          cart={cart}
          onClose={() => setCheckoutOpen(false)}
          onCreated={onOrderCreated}
        />
      )}
      {order && <OrderSuccess order={order} onClose={() => setOrder(null)} />}
      <MobileMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        categories={categories}
        selectedCategory={category}
        onSelectCategory={setCategory}
      />
    </div>
  );
}

function Header({ cartCount, darkMode, onCart, onTheme, onMenu }) {
  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-stone-50/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <button 
          className="grid h-10 w-10 place-items-center rounded-full border border-neutral-200 bg-white hover:bg-neutral-100 transition-colors" 
          type="button" 
          onClick={onMenu}
          aria-label="Menu"
        >
          <Menu size={19} />
        </button>
        <a href="/" className="flex items-center gap-2">
          <img src={brandImage} alt="Fashion Abdel Logo" className="h-9 w-9 rounded-full object-cover border border-neutral-200" />
          <div className="text-left leading-tight">
            <span className="block text-[10px] uppercase tracking-[0.25em] text-neutral-500">Streetwear</span>
            <strong className="text-sm uppercase tracking-[0.12em] font-black">Fashion Abdel</strong>
          </div>
        </a>
        <div className="flex items-center gap-2">
          <button className="icon-btn" type="button" onClick={onTheme} aria-label="Changer theme">
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button className="relative grid h-10 w-10 place-items-center rounded-full bg-neutral-950 text-white" type="button" onClick={onCart} aria-label="Panier">
            <ShoppingBag size={18} />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-stone-200 px-1 text-[11px] font-bold text-neutral-950">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative min-h-[78svh] overflow-hidden bg-neutral-950 text-white">
      <img
        className="absolute inset-0 h-full w-full object-cover opacity-75"
        src={brandImage}
        alt="Lookbook homme streetwear Fashion Abdel"
      />
      <div className="absolute inset-0 bg-black/35" />
      <div className="relative mx-auto flex min-h-[78svh] max-w-6xl flex-col justify-end px-4 pb-12 pt-24">
        <p className="mb-3 text-xs uppercase tracking-[0.35em] text-stone-200">Drop ete 2026</p>
        <h1 className="max-w-2xl text-5xl font-black uppercase leading-[0.9] tracking-normal sm:text-7xl">
          Fashion Abdel
        </h1>
        <p className="mt-4 max-w-md text-sm leading-6 text-stone-100">
          Pieces streetwear, coupes faciles, details premium. Commande sans compte, confirmation rapide.
        </p>
        <a className="mt-7 inline-flex h-12 w-fit items-center justify-center rounded-full bg-white px-6 text-sm font-bold uppercase tracking-[0.12em] text-neutral-950" href="#collection">
          Voir la collection
        </a>
      </div>
    </section>
  );
}

function BrandTicker() {
  const brands = ["Bershka", "Pull&Bear", "Zara", "Nike", "Adidas", "Urban Outfitters", "H&M", "Fashion Abdel"];
  const loop = [...brands, ...brands];

  return (
    <section className="brand-ticker border-y border-neutral-200 bg-white py-3" aria-label="Marques streetwear">
      <div className="ticker-track">
        {loop.map((brand, index) => (
          <span key={`${brand}-${index}`} className="ticker-brand">
            {brand}
          </span>
        ))}
      </div>
    </section>
  );
}

function FilterBar({ categories, category, query, onCategory, onQuery }) {
  return (
    <section id="collection" className="mx-auto max-w-6xl px-4 py-5">
      <div className="flex gap-2 overflow-x-auto pb-2">
        <button className={`chip ${!category ? "chip-active" : ""}`} type="button" onClick={() => onCategory("")}>
          Tout
        </button>
        {categories.map((item) => (
          <button key={item} className={`chip ${category === item ? "chip-active" : ""}`} type="button" onClick={() => onCategory(item)}>
            {item}
          </button>
        ))}
      </div>
      <label className="mt-3 flex h-12 items-center gap-2 rounded-full border border-neutral-200 bg-white px-4">
        <Search size={18} className="text-neutral-400" />
        <input
          className="w-full bg-transparent text-sm outline-none"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="Rechercher hoodie, cargo, veste..."
        />
      </label>
    </section>
  );
}

function ProductSection({ title, products, onSelect }) {
  if (!products.length) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-5">
      <div className="mb-3 flex items-end justify-between">
        <h2 className="text-xl font-black uppercase tracking-normal">{title}</h2>
        <span className="text-xs uppercase tracking-[0.2em] text-neutral-500">{products.length} pieces</span>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {products.map((product) => (
          <button key={product.id} className="product-card text-left" type="button" onClick={() => onSelect(product)}>
            <span className="relative block aspect-[3/4] overflow-hidden rounded-md bg-stone-200">
              <AutoImage images={product.images} alt={product.name} className="h-full w-full object-cover transition duration-300 hover:scale-105" />
              <span className="absolute left-2 top-2 flex gap-1">
                {product.isNew && <span className="badge">New</span>}
                {product.isTrending && <span className="badge bg-neutral-950 text-white">Hot</span>}
              </span>
              <span className={`stock-pill ${Number(product.stock) > 0 ? "stock-in" : "stock-out"}`}>
                {stockLabel(product.stock)}
              </span>
            </span>
            <span className="mt-2 block text-[11px] font-black uppercase tracking-[0.16em] text-neutral-500">{product.brand || "Fashion Abdel"}</span>
            <span className="mt-2 block text-sm font-semibold">{product.name}</span>
            <span className="block text-xs text-neutral-500">{product.category}</span>
            <span className="mt-1 flex flex-wrap items-center gap-2">
              {hasDiscount(product) && <span className="text-xs font-bold text-neutral-400 line-through">{money(product.compareAtPrice)}</span>}
              <span className="text-sm font-black">{money(product.price)}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function AutoImage({ images, alt, className }) {
  const gallery = images?.filter(Boolean) || [];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (gallery.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % gallery.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [gallery.length]);

  if (!gallery.length) {
    return <span className={`${className} grid place-items-center bg-stone-200 text-xs font-bold uppercase text-neutral-500`}>Image</span>;
  }

  return <img className={className} src={gallery[index]} alt={alt} />;
}

function ProductDetail({ product, onClose, onAdd }) {
  const [size, setSize] = useState(product.sizes[0]);
  const [color, setColor] = useState(product.colors[0]);
  const [qty, setQty] = useState(1);
  const inStock = Number(product.stock) > 0;

  return (
    <div className="fixed inset-0 z-40 bg-black/45" role="dialog" aria-modal="true">
      <div className="absolute inset-x-0 bottom-0 max-h-[94svh] overflow-y-auto rounded-t-2xl bg-stone-50 md:inset-y-6 md:left-1/2 md:right-auto md:w-[760px] md:-translate-x-1/2 md:rounded-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-neutral-200 bg-stone-50 px-4 py-3">
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Fermer">
            <ArrowLeft size={18} />
          </button>
          <span className="text-xs font-bold uppercase tracking-[0.24em]">Detail produit</span>
          <span className="h-10 w-10" />
        </div>
        <div className="grid gap-5 p-4 md:grid-cols-2">
          <div className="relative overflow-hidden rounded-md">
            <AutoImage images={product.images} alt={product.name} className="aspect-[3/4] w-full rounded-md object-cover" />
            <span className={`stock-pill ${inStock ? "stock-in" : "stock-out"}`}>
              {stockLabel(product.stock)}
            </span>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-neutral-500">{product.brand || "Fashion Abdel"} / {product.category}</p>
            <h2 className="mt-2 text-3xl font-black uppercase tracking-normal">{product.name}</h2>
            <div className="mt-2 flex flex-wrap items-end gap-3">
              {hasDiscount(product) && <p className="text-lg font-bold text-neutral-400 line-through">{money(product.compareAtPrice)}</p>}
              <p className="text-2xl font-black">{money(product.price)}</p>
            </div>
            <p className="mt-4 text-sm leading-6 text-neutral-600">{product.description}</p>
            <OptionGroup label="Taille" values={product.sizes} selected={size} onSelect={setSize} />
            <OptionGroup label="Couleur" values={product.colors} selected={color} onSelect={setColor} />
            <div className="mt-5 flex items-center justify-between">
              <span className="text-sm font-bold">Quantite</span>
              <div className="flex items-center rounded-full border border-neutral-200 bg-white">
                <button className="grid h-10 w-10 place-items-center" type="button" onClick={() => setQty(Math.max(1, qty - 1))}>
                  <Minus size={16} />
                </button>
                <span className="w-8 text-center text-sm font-bold">{qty}</span>
                <button className="grid h-10 w-10 place-items-center" type="button" onClick={() => setQty(qty + 1)}>
                  <Plus size={16} />
                </button>
              </div>
            </div>
            <button className="primary-btn mt-6 w-full" type="button" disabled={!inStock} onClick={() => onAdd(product, { size, color, qty })}>
              {inStock ? "Ajouter au panier" : "Rupture de stock"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function OptionGroup({ label, values, selected, onSelect }) {
  return (
    <div className="mt-5">
      <p className="mb-2 text-sm font-bold">{label}</p>
      <div className="flex flex-wrap gap-2">
        {values.map((value) => (
          <button key={value} className={`choice ${selected === value ? "choice-active" : ""}`} type="button" onClick={() => onSelect(value)}>
            {value}
          </button>
        ))}
      </div>
    </div>
  );
}

function CartDrawer({ cart, open, onClose, onQty, onCheckout }) {
  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/45">
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-stone-50">
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-4">
          <h2 className="text-xl font-black uppercase tracking-normal">Panier</h2>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Fermer le panier">
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {cart.length === 0 ? (
            <p className="py-10 text-center text-sm text-neutral-500">Votre panier est vide.</p>
          ) : (
            <div className="space-y-3">
              {cart.map((item) => (
                <div key={item.key} className="flex gap-3 rounded-md bg-white p-2">
                  <img className="h-24 w-20 rounded object-cover" src={item.image} alt={item.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{item.name}</p>
                    <p className="text-xs text-neutral-500">{item.size} / {item.color}</p>
                    <p className="mt-1 text-sm font-black">{money(item.price)}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-neutral-200">
                        <button className="grid h-8 w-8 place-items-center" type="button" onClick={() => onQty(item.key, item.qty - 1)}>
                          <Minus size={14} />
                        </button>
                        <span className="w-7 text-center text-xs font-bold">{item.qty}</span>
                        <button className="grid h-8 w-8 place-items-center" type="button" onClick={() => onQty(item.key, item.qty + 1)}>
                          <Plus size={14} />
                        </button>
                      </div>
                      <button className="grid h-8 w-8 place-items-center text-neutral-500" type="button" onClick={() => onQty(item.key, 0)} aria-label="Supprimer">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="border-t border-neutral-200 p-4">
          <div className="mb-3 flex items-center justify-between text-sm">
            <span>Total</span>
            <strong>{money(total)}</strong>
          </div>
          <button className="primary-btn w-full" type="button" disabled={!cart.length} onClick={onCheckout}>
            Valider la commande
          </button>
        </div>
      </aside>
    </div>
  );
}

function CheckoutModal({ cart, onClose, onCreated }) {
  const [guest, setGuest] = useState(false);
  const [form, setForm] = useState({ customerName: "", customerEmail: "", customerPhone: "", address: "" });
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSending(true);
    setError("");

    try {
      const response = await axios.post(`${API_URL}/orders`, {
        ...form,
        items: cart.map((item) => ({
          productId: item.productId,
          size: item.size,
          color: item.color,
          qty: item.qty,
        })),
      });
      onCreated(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Impossible de valider la commande.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/45 p-0 md:place-items-center md:p-4">
      <div className="w-full max-w-md rounded-t-2xl bg-stone-50 p-4 md:rounded-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-black uppercase tracking-normal">Checkout</h2>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </button>
        </div>
        {!guest ? (
          <div>
            <p className="text-lg font-black">As-tu un compte ?</p>
            <p className="mt-2 text-sm leading-6 text-neutral-600">
              La boutique accepte les commandes invitees. La connexion disponible ici est reservee a l'admin.
            </p>
            <div className="mt-5 grid gap-2">
              <a className="secondary-btn text-center" href="/admin/login">Oui, me connecter</a>
              <button className="primary-btn" type="button" onClick={() => setGuest(true)}>Non, continuer en invite</button>
            </div>
          </div>
        ) : (
          <form className="grid gap-3" onSubmit={submit}>
            <Input label="Nom complet" value={form.customerName} onChange={(value) => setForm({ ...form, customerName: value })} />
            <Input label="Email" type="email" value={form.customerEmail} onChange={(value) => setForm({ ...form, customerEmail: value })} />
            <Input label="Telephone" value={form.customerPhone} onChange={(value) => setForm({ ...form, customerPhone: value })} />
            <label className="text-sm font-bold">
              Adresse
              <textarea className="input mt-1 min-h-24 resize-none py-3" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} required />
            </label>
            {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button className="primary-btn" type="submit" disabled={sending}>{sending ? "Envoi..." : "Confirmer la commande"}</button>
          </form>
        )}
      </div>
    </div>
  );
}

function OrderSuccess({ order, onClose }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-5 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-green-100 text-green-700">
          <Check size={22} />
        </div>
        <h2 className="mt-4 text-xl font-black uppercase tracking-normal">Commande recue</h2>
        <p className="mt-2 text-sm text-neutral-600">Numero de commande</p>
        <p className="mt-1 text-lg font-black">{order.orderNumber}</p>
        <p className="mt-3 text-sm leading-6 text-neutral-600">Un email de confirmation est envoye si SMTP est configure.</p>
        <button className="primary-btn mt-5 w-full" type="button" onClick={onClose}>Fermer</button>
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer className="mt-10 border-t border-neutral-200 px-4 py-8 text-center text-xs uppercase tracking-[0.2em] text-neutral-500">
      Fashion Abdel - Streetwear casual - Casablanca
    </footer>
  );
}

function AdminApp() {
  const [token, setToken] = useState(() => localStorage.getItem("adminToken") || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyProduct);
  const [error, setError] = useState("");
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("theme") === "dark");

  const api = useMemo(
    () => axios.create({ baseURL: API_URL, headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const refreshAdmin = useCallback(async () => {
    const [productsResponse, ordersResponse] = await Promise.all([
      api.get("/admin/products"),
      api.get("/admin/orders"),
    ]);
    setProducts(productsResponse.data);
    setOrders(ordersResponse.data);
  }, [api]);

  useEffect(() => {
    if (!token) return;
    refreshAdmin();
  }, [refreshAdmin, token]);

  useEffect(() => {
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  async function login(event) {
    event.preventDefault();
    setError("");
    try {
      const response = await axios.post(`${API_URL}/admin/login`, { email, password });
      localStorage.setItem("adminToken", response.data.token);
      setToken(response.data.token);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Connexion impossible.");
    }
  }

  async function saveProduct(event) {
    event.preventDefault();
    const payload = {
      ...form,
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
      stock: Number(form.stock),
      sizes: Array.isArray(form.sizes) ? form.sizes : splitValues(form.sizes),
      colors: Array.isArray(form.colors) ? form.colors : splitValues(form.colors),
      images: (Array.isArray(form.images) ? form.images : splitValues(form.images)).filter(Boolean),
    };

    if (editing) {
      await api.put(`/admin/products/${editing.id}`, payload);
    } else {
      await api.post("/admin/products", payload);
    }
    setEditing(null);
    setForm(emptyProduct);
    await refreshAdmin();
  }

  async function removeProduct(id) {
    await api.delete(`/admin/products/${id}`);
    await refreshAdmin();
  }

  async function setOrderStatus(id, status) {
    await api.patch(`/admin/orders/${id}/status`, { status });
    await refreshAdmin();
  }

  function logout() {
    localStorage.removeItem("adminToken");
    setToken("");
  }

  if (!token) {
    return (
      <main className="grid min-h-screen place-items-center bg-neutral-950 p-4 text-white">
        <form className="w-full max-w-sm rounded-xl bg-white p-5 text-neutral-950" onSubmit={login}>
          <p className="text-xs uppercase tracking-[0.3em] text-neutral-500">Fashion Abdel</p>
          <h1 className="mt-2 text-3xl font-black uppercase tracking-normal">Admin login</h1>
          <div className="mt-5 grid gap-3">
            <Input label="Email" type="email" value={email} onChange={setEmail} />
            <Input label="Mot de passe" type="password" value={password} onChange={setPassword} />
            {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button className="primary-btn" type="submit">Se connecter</button>
            <a className="text-center text-sm font-bold text-neutral-500" href="/">Retour boutique</a>
          </div>
        </form>
      </main>
    );
  }

  return (
    <main className={`app-shell min-h-screen bg-stone-50 text-neutral-950 ${darkMode ? "dark" : ""}`}>
      <div className="sticky top-0 z-20 border-b border-neutral-200 bg-stone-50">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-neutral-500">Admin</p>
            <h1 className="text-xl font-black uppercase tracking-normal">Dashboard</h1>
          </div>
          <div className="flex gap-2">
            <button className="icon-btn" type="button" onClick={() => setDarkMode((current) => !current)} aria-label="Changer theme">
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="icon-btn" type="button" onClick={logout} aria-label="Deconnexion">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[360px_1fr]">
        <section className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="text-lg font-black uppercase tracking-normal">{editing ? "Editer produit" : "Ajouter produit"}</h2>
          <ProductForm form={form} setForm={setForm} onSubmit={saveProduct} onCancel={() => { setEditing(null); setForm(emptyProduct); }} />
        </section>
        <section className="grid gap-6">
          <div>
            <h2 className="mb-3 text-lg font-black uppercase tracking-normal">Produits</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {products.map((product) => (
                <div key={product.id} className="rounded-md bg-white p-3 shadow-sm">
                  <div className="flex gap-3">
                    <img className="h-20 w-16 rounded object-cover" src={product.images[0]} alt={product.name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{product.name}</p>
                      <p className="text-xs font-black uppercase tracking-[0.14em] text-neutral-500">{product.brand || "Fashion Abdel"}</p>
                      <p className="text-sm text-neutral-500">
                        {product.category} - {hasDiscount(product) && <span className="line-through">{money(product.compareAtPrice)} </span>}
                        {money(product.price)}
                      </p>
                      <p className={`text-xs font-bold ${Number(product.stock) > 0 ? "text-green-700" : "text-red-700"}`}>
                        {stockLabel(product.stock)} ({product.stock})
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      className="secondary-btn h-10 flex-1"
                      type="button"
                      onClick={() => {
                        setEditing(product);
                        setForm({ ...emptyProduct, ...product, compareAtPrice: product.compareAtPrice || "" });
                      }}
                    >
                      Editer
                    </button>
                    <button className="danger-btn h-10 w-12" type="button" onClick={() => removeProduct(product.id)} aria-label="Supprimer">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-3 text-lg font-black uppercase tracking-normal">Commandes</h2>
            <div className="grid gap-3">
              {orders.map((order) => (
                <div key={order.id} className="rounded-md bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-black">{order.orderNumber}</p>
                      <p className="text-sm text-neutral-500">{order.customerName} - {order.customerPhone}</p>
                    </div>
                    <Package size={20} className="text-neutral-400" />
                  </div>
                  <div className="mt-3 space-y-1 text-sm text-neutral-600">
                    {order.items.map((item) => (
                      <p key={`${order.id}-${item.productId}-${item.size}-${item.color}`}>{item.name} x{item.qty} - {item.size}/{item.color}</p>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <strong>{money(order.total)}</strong>
                    <select className="input h-10 max-w-40" value={order.status} onChange={(event) => setOrderStatus(order.id, event.target.value)}>
                      {Object.entries(statusLabels).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function ProductForm({ form, setForm, onSubmit, onCancel }) {
  const imagesValue = (Array.isArray(form.images) ? form.images : splitValues(form.images)).filter(Boolean);

  async function addFiles(files) {
    const dataUrls = await Promise.all(Array.from(files).map(fileToDataUrl));
    setForm({ ...form, images: [...imagesValue, ...dataUrls] });
  }

  function removeImage(index) {
    setForm({ ...form, images: imagesValue.filter((_, imageIndex) => imageIndex !== index) });
  }

  return (
    <form className="mt-4 grid gap-3" onSubmit={onSubmit}>
      <Input label="Nom" value={form.name} onChange={(value) => setForm({ ...form, name: value })} />
      <Input label="Marque" value={form.brand} onChange={(value) => setForm({ ...form, brand: value })} />
      <div className="grid grid-cols-2 gap-2">
        <Input label="Prix ancien" type="number" value={form.compareAtPrice || ""} onChange={(value) => setForm({ ...form, compareAtPrice: value })} required={false} />
        <Input label="Prix actuel" type="number" value={form.price} onChange={(value) => setForm({ ...form, price: value })} />
      </div>
      <Input label="Categorie" value={form.category} onChange={(value) => setForm({ ...form, category: value })} />
      <Input label="Stock" type="number" value={form.stock} onChange={(value) => setForm({ ...form, stock: value })} />
      <label className="text-sm font-bold">
        Description
        <textarea className="input mt-1 min-h-24 resize-none py-3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required />
      </label>
      <Input label="Tailles (separees par virgules)" value={Array.isArray(form.sizes) ? form.sizes.join(", ") : form.sizes} onChange={(value) => setForm({ ...form, sizes: value })} />
      <Input label="Couleurs (separees par virgules)" value={Array.isArray(form.colors) ? form.colors.join(", ") : form.colors} onChange={(value) => setForm({ ...form, colors: value })} />
      <label className="text-sm font-bold">
        Images URL (separees par virgules)
        <textarea
          className="input mt-1 min-h-24 resize-none py-3"
          value={imagesValue.join(", ")}
          onChange={(event) => setForm({ ...form, images: event.target.value })}
          required
        />
      </label>
      <label className="secondary-btn cursor-pointer gap-2">
        <ImagePlus size={17} />
        Ajouter images
        <input
          className="sr-only"
          type="file"
          accept="image/*"
          multiple
          onChange={(event) => {
            addFiles(event.target.files || []);
            event.target.value = "";
          }}
        />
      </label>
      {!!imagesValue.length && (
        <div className="grid grid-cols-3 gap-2">
          {imagesValue.map((image, index) => (
            <div key={`${image.slice(0, 24)}-${index}`} className="relative overflow-hidden rounded-md bg-stone-200">
              <img className="aspect-square w-full object-cover" src={image} alt={`Produit ${index + 1}`} />
              <button className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-white text-neutral-950 shadow" type="button" onClick={() => removeImage(index)} aria-label="Retirer image">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
      <label className="flex items-center gap-2 text-sm font-bold">
        <input type="checkbox" checked={form.isNew} onChange={(event) => setForm({ ...form, isNew: event.target.checked })} />
        Nouveaute
      </label>
      <label className="flex items-center gap-2 text-sm font-bold">
        <input type="checkbox" checked={form.isTrending} onChange={(event) => setForm({ ...form, isTrending: event.target.checked })} />
        Tendance
      </label>
      <button className="primary-btn" type="submit">Enregistrer</button>
      <button className="secondary-btn" type="button" onClick={onCancel}>Annuler</button>
    </form>
  );
}

function Input({ label, value, onChange, type = "text", required = true }) {
  return (
    <label className="text-sm font-bold">
      {label}
      <input className="input mt-1" type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} />
    </label>
  );
}

function MobileMenu({ open, onClose, categories, selectedCategory, onSelectCategory }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/45 md:hidden" onClick={onClose}>
      <aside 
        className="absolute left-0 top-0 flex h-full w-full max-w-[280px] flex-col bg-stone-50 p-5 shadow-xl transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
          <div className="flex items-center gap-2">
            <img src={brandImage} alt="Logo" className="h-8 w-8 rounded-full object-cover border border-neutral-200" />
            <strong className="text-sm uppercase tracking-wider font-black">Fashion Abdel</strong>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Fermer le menu">
            <X size={18} />
          </button>
        </div>
        
        <nav className="mt-6 flex flex-col gap-4">
          <a 
            href="/" 
            className="text-sm font-bold uppercase tracking-wider text-neutral-900 hover:text-neutral-500"
            onClick={(e) => {
              onClose();
            }}
          >
            Accueil
          </a>
          <a 
            href="#collection" 
            className="text-sm font-bold uppercase tracking-wider text-neutral-900 hover:text-neutral-500"
            onClick={onClose}
          >
            Collection
          </a>
          
          <div className="border-t border-neutral-200 my-2"></div>
          
          <p className="text-xs uppercase tracking-wider text-neutral-400 font-black">Catégories</p>
          <div className="flex flex-col gap-2 pl-1">
            <button 
              className={`text-left text-xs uppercase tracking-wider py-1 font-extrabold ${!selectedCategory ? "text-neutral-950" : "text-neutral-500"}`}
              onClick={() => {
                onSelectCategory("");
                onClose();
              }}
            >
              Tout voir
            </button>
            {categories.map((cat) => (
              <button 
                key={cat}
                className={`text-left text-xs uppercase tracking-wider py-1 font-extrabold ${selectedCategory === cat ? "text-neutral-950" : "text-neutral-500"}`}
                onClick={() => {
                  onSelectCategory(cat);
                  onClose();
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="border-t border-neutral-200 my-2"></div>

          <a 
            href="/admin" 
            className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-neutral-950 hover:text-neutral-500 mt-2"
          >
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-600 animate-pulse"></span>
            Espace Admin
          </a>
        </nav>
        
        <div className="mt-auto border-t border-neutral-200 pt-4 text-center text-[10px] text-neutral-400 uppercase tracking-widest font-bold">
          Fashion Abdel © 2026
        </div>
      </aside>
    </div>
  );
}

export default App;
