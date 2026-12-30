import { Link, useNavigate } from "react-router-dom";
import {
  Car,
  Truck,
  ShieldCheck,
  RotateCcw,
  Award,
  Mail,
  MapPin,
  ArrowUp,
  Heart,
  ShoppingCart,
  Package,
} from "lucide-react";
import { useApi } from "@/core/contexts/api.context";

// Clean Automotive & Brand Social Icons
const InstagramIcon = ({ className = "size-4" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const YoutubeIcon = ({ className = "size-4" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

export default function Footer() {
  const navigate = useNavigate();
  const { categories } = useApi();
  const categoriesList = categories?.list || [];

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="border-t border-border/80 bg-card dark:bg-neutral-950 text-foreground dark:text-neutral-200 transition-colors">
      <section className="border-t border-border/60 bg-background/50 py-5">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-border/60 bg-card/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border/50 overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3">
              <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Truck className="size-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-xs text-foreground leading-tight">
                  All-India Delivery
                </p>
                <p className="text-[11px] text-muted-foreground leading-tight mt-0.5 truncate">
                  Reliable courier partners nationwide
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 px-4 py-3">
              <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="size-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-xs text-foreground leading-tight">
                  Secure Checkout
                </p>
                <p className="text-[11px] text-muted-foreground leading-tight mt-0.5 truncate">
                  256-bit SSL encrypted payments
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 px-4 py-3">
              <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <RotateCcw className="size-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-xs text-foreground leading-tight">
                  Replacement Available
                </p>
                <p className="text-[11px] text-muted-foreground leading-tight mt-0.5 truncate">
                  With appropriate unboxing video
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 px-4 py-3">
              <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Award className="size-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-xs text-foreground leading-tight">
                  Collector Certified
                </p>
                <p className="text-[11px] text-muted-foreground leading-tight mt-0.5 truncate">
                  100% genuine diecast &amp; RC brands
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* ─── 2. MAIN FOOTER CONTENT ─── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Brand Info & Mission (Col 1-5) */}
          <div className="lg:col-span-5 space-y-4">
            <Link to="/" className="flex items-center gap-3 group inline-flex" aria-label="Torque Toyzz Home">
              <img
                src="/logo.png"
                alt="Torque Toyzz"
                className="size-11 sm:size-12 object-contain group-hover:scale-105 transition-transform duration-200 shrink-0"
              />
              <div className="flex flex-col text-left">
                <span className="font-heading font-extrabold text-xl tracking-tight text-foreground dark:text-white select-none leading-none">
                  Torque <span className="text-primary">Toyzz</span>
                </span>
                <span className="text-[10px] tracking-wider uppercase font-semibold text-muted-foreground dark:text-neutral-400 group-hover:text-primary transition-colors duration-200 mt-1 select-none">
                  Engineered for Fun
                </span>
              </div>
            </Link>

            <p className="text-xs sm:text-sm text-muted-foreground dark:text-neutral-400 leading-relaxed max-w-sm">
              India's premier scale-model destination for automotive purists. We curate officially licensed precision diecast hypercars, Formula 1 champions, and hobby-grade RC drift machines.
            </p>

            {/* Quick Contact & Dispatch */}
            <div className="space-y-2.5 pt-2 text-xs text-muted-foreground dark:text-neutral-400">
              <div className="flex items-center gap-2.5">
                <MapPin className="size-3.5 text-primary shrink-0" />
                <span>Chennai, Tamil Nadu, India</span>
              </div>
              <a
                href="mailto:torquetoyzz@gmail.com"
                className="flex items-center gap-2.5 hover:text-foreground dark:hover:text-white transition-colors group"
              >
                <Mail className="size-3.5 text-primary shrink-0 group-hover:scale-110 transition-transform" />
                <span>torquetoyzz@gmail.com</span>
              </a>
            </div>

            {/* Social Channels */}
            <div className="pt-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground dark:text-neutral-400 mb-2">
                Follow the Grid
              </p>
              <div className="flex items-center gap-2.5">
                <a
                  href="https://instagram.com/torquetoyzz"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="size-9 rounded-xl bg-muted/60 dark:bg-neutral-900 border border-border/80 hover:border-primary/60 text-muted-foreground hover:text-rose-500 dark:text-neutral-300 flex items-center justify-center transition-all hover:scale-105 shadow-2xs"
                  aria-label="Follow Torque Toyzz on Instagram"
                >
                  <InstagramIcon className="size-4" />
                </a>

                <a
                  href="https://youtube.com/@torquetoyzz"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="size-9 rounded-xl bg-muted/60 dark:bg-neutral-900 border border-border/80 hover:border-primary/60 text-muted-foreground hover:text-red-500 dark:text-neutral-300 flex items-center justify-center transition-all hover:scale-105 shadow-2xs"
                  aria-label="Subscribe to Torque Toyzz on YouTube"
                >
                  <YoutubeIcon className="size-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Quick Categories & Scale (Col 6-8) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-heading font-bold text-sm tracking-wide text-foreground dark:text-white uppercase">
              Collections
            </h4>
            <ul className="space-y-2 text-xs text-muted-foreground dark:text-neutral-400">
              {categoriesList.slice(0, 6).map((cat) => (
                <li key={cat._id || cat.id}>
                  <Link
                    to={`/products?category=${cat._id || cat.id}`}
                    className="hover:text-primary transition-colors flex items-center gap-1.5"
                  >
                    <span>{cat.name}</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/products?sort=latest"
                  className="hover:text-primary transition-colors font-medium text-foreground dark:text-neutral-300"
                >
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link
                  to="/products?sort=price-low"
                  className="hover:text-primary transition-colors font-medium text-foreground dark:text-neutral-300"
                >
                  Budget Picks Under ₹2,500
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Care & Orders (Col 9-12) */}
          <div className="lg:col-span-4 space-y-3">
            <h4 className="font-heading font-bold text-sm tracking-wide text-foreground dark:text-white uppercase">
              Customer Concierge
            </h4>
            <ul className="space-y-2.5 text-xs text-muted-foreground dark:text-neutral-400">
              <li>
                <Link to="/orders" className="hover:text-primary transition-colors flex items-center gap-1.5">
                  <Package className="size-3.5 text-primary/80" />
                  <span>Track Your Order</span>
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-primary transition-colors flex items-center gap-1.5">
                  <ShoppingCart className="size-3.5 text-primary/80" />
                  <span>Shopping Cart</span>
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-primary transition-colors flex items-center gap-1.5">
                  <Heart className="size-3.5 text-primary/80" />
                  <span>Saved Collector Wishlist</span>
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-primary transition-colors">
                  Collector Profile &amp; Addresses
                </Link>
              </li>
              <li>
                <Link to="/settings" className="hover:text-primary transition-colors">
                  Account Preferences
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* ─── 3. BOTTOM COPYRIGHT & BACK-TO-TOP STRIP ─── */}
      <div className="border-t border-border/80 bg-muted/20 dark:bg-neutral-950 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground dark:text-neutral-500">
          <div className="flex flex-col sm:flex-row items-center gap-2 text-center sm:text-left">
            <span>© {new Date().getFullYear()} Torque Toyzz. All rights reserved.</span>
            <span className="hidden sm:inline">•</span>
            <span>Crafted with precision for diecast &amp; RC enthusiasts.</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-[11px] text-muted-foreground/80 dark:text-neutral-400 font-mono">
              256-BIT SSL ENCRYPTED
            </span>
            <button
              onClick={scrollToTop}
              className="flex items-center gap-1.5 text-xs text-muted-foreground dark:text-neutral-400 hover:text-foreground dark:hover:text-white transition-colors cursor-pointer px-2.5 py-1 rounded-lg hover:bg-muted dark:hover:bg-neutral-900 border border-border/60"
              aria-label="Scroll back to top"
            >
              <span>Back to Top</span>
              <ArrowUp className="size-3 text-primary" />
            </button>
          </div>
        </div>
      </div>


    </footer>
  );
}
