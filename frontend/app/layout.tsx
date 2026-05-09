import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/lib/providers';
import Navbar from '@/components/layout/Navbar';
import CartDrawer from '@/components/cart/CartDrawer';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: { default: 'ShopHub', template: '%s | ShopHub' },
  description: 'Your one-stop online marketplace',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <Navbar />
          <CartDrawer />
          <main className="min-h-screen bg-gray-50">{children}</main>
          <footer className="bg-gray-900 text-gray-400 text-sm py-8 text-center">
            © {new Date().getFullYear()} ShopHub. All rights reserved.
          </footer>
        </Providers>
      </body>
    </html>
  );
}
