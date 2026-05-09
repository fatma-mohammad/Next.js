'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { useState } from 'react';
import { Wallet, Plus, ArrowUpRight, CheckCircle } from 'lucide-react';
import { toast } from '@/lib/toast';

export default function WalletPage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [amount, setAmount] = useState('');
  const [step, setStep] = useState<'idle' | 'confirm'>('idle');

  const { data: walletData, isLoading } = useQuery({
    queryKey: ['wallet'],
    queryFn: () => api.get('/users/wallet').then(r => r.data.data),
  });

  const topUpMutation = useMutation({
    mutationFn: () => api.post('/users/wallet/topup', { amount: Number(amount) }),
    onSuccess: (res) => {
      // In real app: use Stripe Elements to complete payment with clientSecret
      // For demo we simulate a successful top-up
      console.log('Stripe clientSecret:', res.data.data.clientSecret);
      toast.success('In production: complete card payment here');
      setStep('confirm');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Top-up failed'),
  });

  const confirmMutation = useMutation({
    mutationFn: (paymentIntentId: string) =>
      api.post('/users/wallet/confirm', { paymentIntentId, amount: Number(amount) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wallet'] });
      setAmount('');
      setStep('idle');
      toast.success('Wallet topped up!');
    },
  });

  const balance = walletData?.balance ?? user?.walletBalance ?? 0;

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">My Wallet</h1>

      {/* Balance card */}
      <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-2xl p-8 text-white mb-8">
        <div className="flex items-center gap-3 mb-4 opacity-80">
          <Wallet size={20} />
          <span className="text-sm font-medium">Available Balance</span>
        </div>
        <p className="text-5xl font-bold mb-1">
          {isLoading ? '...' : `$${balance.toFixed(2)}`}
        </p>
        <p className="text-indigo-200 text-sm">Use your wallet balance at checkout</p>
      </div>

      {/* Top up */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-5 flex items-center gap-2">
          <Plus size={18} /> Add Money
        </h2>

        <div className="grid grid-cols-4 gap-2 mb-4">
          {[10, 25, 50, 100].map((v) => (
            <button
              key={v}
              onClick={() => setAmount(String(v))}
              className={`py-2 rounded-xl border text-sm font-medium transition ${
                amount === String(v) ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-gray-200 hover:border-gray-300 text-gray-700'
              }`}
            >
              ${v}
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          <div className="relative flex-1">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">$</span>
            <input
              type="number" min="1" value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Custom amount"
              className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            onClick={() => topUpMutation.mutate()}
            disabled={!amount || Number(amount) <= 0 || topUpMutation.isPending}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium transition disabled:opacity-50"
          >
            {topUpMutation.isPending ? 'Processing...' : 'Add Funds'}
          </button>
        </div>

        {step === 'confirm' && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-xl">
            <div className="flex items-center gap-3 mb-3">
              <CheckCircle size={18} className="text-green-600" />
              <p className="text-sm font-medium text-green-800">
                Payment ready — click confirm to add ${amount} to your wallet
              </p>
            </div>
            <button
              onClick={() => confirmMutation.mutate('mock_payment_intent_id')}
              disabled={confirmMutation.isPending}
              className="text-sm bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition"
            >
              {confirmMutation.isPending ? 'Confirming...' : 'Confirm Top-Up'}
            </button>
          </div>
        )}
      </div>

      {/* How it works */}
      <div className="bg-gray-50 rounded-2xl p-6">
        <h3 className="font-semibold text-gray-900 mb-4">How it works</h3>
        <div className="space-y-3 text-sm text-gray-600">
          {[
            { icon: '💳', text: 'Add money to your wallet using your credit or debit card' },
            { icon: '🛒', text: 'Select "Wallet" as your payment method at checkout' },
            { icon: '⚡', text: 'Instant payment — no need to re-enter card details' },
            { icon: '🔒', text: 'Unused balance stays in your wallet for future orders' },
          ].map((item) => (
            <div key={item.text} className="flex items-start gap-3">
              <span>{item.icon}</span>
              <span>{item.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
