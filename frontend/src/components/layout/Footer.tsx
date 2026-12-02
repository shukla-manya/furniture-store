import Link from "next/link";

function IconGlobe({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </svg>
  );
}

function IconGitHub({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
    </svg>
  );
}

function IconLinkedIn({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452z" />
    </svg>
  );
}

const socialIconClass =
  "h-5 w-5 transition-colors group-hover:text-stone-900 dark:group-hover:text-stone-100";

const socialLinkClass =
  "group inline-flex items-center justify-center rounded-lg p-2 text-stone-500 hover:bg-stone-200/80 dark:text-stone-400 dark:hover:bg-stone-800/80";

export function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-stone-50 dark:border-stone-800 dark:bg-stone-900">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <p className="font-semibold text-stone-900 dark:text-stone-100">Furniture Store</p>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
              Quality furniture for every home.
            </p>
          </div>
          <div>
            <p className="font-semibold text-stone-900 dark:text-stone-100">Shop</p>
            <ul className="mt-2 space-y-1 text-sm text-stone-600 dark:text-stone-400">
              <li><Link href="/products" className="hover:text-stone-900 dark:hover:text-stone-100">Products</Link></li>
              <li><Link href="/cart" className="hover:text-stone-900 dark:hover:text-stone-100">Cart</Link></li>
              <li><Link href="/wishlist" className="hover:text-stone-900 dark:hover:text-stone-100">Wishlist</Link></li>
              <li><Link href="/#featured" className="hover:text-stone-900 dark:hover:text-stone-100">Featured</Link></li>
              <li><Link href="/#categories" className="hover:text-stone-900 dark:hover:text-stone-100">Categories</Link></li>
              <li><Link href="/#deals" className="hover:text-stone-900 dark:hover:text-stone-100">Deals</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-stone-900 dark:text-stone-100">Account</p>
            <ul className="mt-2 space-y-1 text-sm text-stone-600 dark:text-stone-400">
              <li><Link href="/login" className="hover:text-stone-900 dark:hover:text-stone-100">Login</Link></li>
              <li><Link href="/signup" className="hover:text-stone-900 dark:hover:text-stone-100">Sign up</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-stone-900 dark:text-stone-100">Support</p>
            <ul className="mt-2 space-y-1 text-sm text-stone-600 dark:text-stone-400">
              <li><Link href="/support" className="hover:text-stone-900 dark:hover:text-stone-100">Support</Link></li>
              <li><Link href="/contact" className="hover:text-stone-900 dark:hover:text-stone-100">Contact</Link></li>
              <li><Link href="/faq" className="hover:text-stone-900 dark:hover:text-stone-100">FAQ</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t border-stone-200 pt-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:text-stone-400">
          <p className="font-medium text-stone-700 dark:text-stone-300">Connect</p>
          <div className="mt-4 flex flex-wrap items-end justify-center gap-3 sm:gap-4">
            <a
              href="https://manya-shukla.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className={`${socialLinkClass} flex min-w-[4.5rem] flex-col items-center gap-1 py-2`}
              title="https://manya-shukla.vercel.app/"
              aria-label="Portfolio: manya-shukla.vercel.app"
            >
              <IconGlobe className={socialIconClass} />
              <span className="max-w-[5.5rem] truncate text-[10px] leading-tight text-stone-500 group-hover:text-stone-800 dark:text-stone-400 dark:group-hover:text-stone-200">
                manya-shukla
              </span>
            </a>
            <a
              href="https://shuklamanya.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className={`${socialLinkClass} flex min-w-[4.5rem] flex-col items-center gap-1 py-2`}
              title="https://shuklamanya.vercel.app/"
              aria-label="Portfolio: shuklamanya.vercel.app"
            >
              <IconGlobe className={socialIconClass} />
              <span className="max-w-[5.5rem] truncate text-[10px] leading-tight text-stone-500 group-hover:text-stone-800 dark:text-stone-400 dark:group-hover:text-stone-200">
                shuklamanya
              </span>
            </a>
            <a
              href="https://manyashukla.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className={`${socialLinkClass} flex min-w-[4.5rem] flex-col items-center gap-1 py-2`}
              title="https://manyashukla.vercel.app/"
              aria-label="Portfolio: manyashukla.vercel.app"
            >
              <IconGlobe className={socialIconClass} />
              <span className="max-w-[5.5rem] truncate text-[10px] leading-tight text-stone-500 group-hover:text-stone-800 dark:text-stone-400 dark:group-hover:text-stone-200">
                manyashukla
              </span>
            </a>
            <a
              href="https://github.com/MANYA-SHUKLA"
              target="_blank"
              rel="noopener noreferrer"
              className={`${socialLinkClass} flex flex-col items-center gap-1 py-2`}
              title="https://github.com/MANYA-SHUKLA"
              aria-label="GitHub: MANYA-SHUKLA"
            >
              <IconGitHub className={socialIconClass} />
              <span className="text-[10px] leading-tight text-stone-500 group-hover:text-stone-800 dark:text-stone-400 dark:group-hover:text-stone-200">
                GitHub
              </span>
            </a>
            <a
              href="https://www.linkedin.com/in/manya-shukla99/"
              target="_blank"
              rel="noopener noreferrer"
              className={`${socialLinkClass} flex flex-col items-center gap-1 py-2`}
              title="https://www.linkedin.com/in/manya-shukla99/"
              aria-label="LinkedIn: Manya Shukla"
            >
              <IconLinkedIn className={socialIconClass} />
              <span className="text-[10px] leading-tight text-stone-500 group-hover:text-stone-800 dark:text-stone-400 dark:group-hover:text-stone-200">
                LinkedIn
              </span>
            </a>
          </div>
          <p className="mt-8">© {new Date().getFullYear()} Furniture Store. All rights reserved.</p>
          <p className="mt-2">
            Made with love by MANYA SHUKLA 2026 ·{" "}
            <a
              href="https://wa.me/918005586588"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-stone-700 dark:hover:text-stone-300"
              aria-label="Chat on WhatsApp"
            >
              WP 8005586588
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
