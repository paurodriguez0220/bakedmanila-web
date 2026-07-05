import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useState } from 'react';
import { getAdminOrders, updateOrderPayment, updateOrderStatus } from '../../api/admin';
import type { OrderStatus, PaymentStatus } from '../../api/admin-types';
import { ApiError } from '../../api/client';
import { AdminOrderCard } from '../../components/admin-order-card/admin-order-card';
import { PageState } from '../../components/page-state/page-state';

const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';
const EMPTY_MESSAGE = 'No orders yet — share the site!';

const STATUS_FILTERS: Array<OrderStatus | 'All'> = [
  'All',
  'Pending',
  'Confirmed',
  'Ready',
  'Completed',
  'Cancelled',
];

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.detail ?? error.title;
  }
  return GENERIC_ERROR_MESSAGE;
}

export function AdminOrdersPage(): ReactElement {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [bannerError, setBannerError] = useState<string | undefined>();
  // A shared useMutation's isPending/variables only reflect its MOST RECENT
  // .mutate() call, so a second mutation on another order would wrongly
  // re-enable the first card while its request is still in flight. Track every
  // in-flight order id explicitly instead.
  const [mutatingIds, setMutatingIds] = useState<ReadonlySet<number>>(new Set());
  const queryClient = useQueryClient();

  const filters = statusFilter === 'All' ? {} : { status: statusFilter };

  const {
    data: orders,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin', 'orders', filters],
    queryFn: () => getAdminOrders(filters),
  });

  function markMutating(id: number): void {
    setMutatingIds((previous) => new Set(previous).add(id));
  }

  function unmarkMutating(id: number): void {
    setMutatingIds((previous) => {
      const next = new Set(previous);
      next.delete(id);
      return next;
    });
  }

  const advanceMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: OrderStatus }) =>
      updateOrderStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] }),
    onError: (mutationError) => setBannerError(errorMessage(mutationError)),
    onSettled: (_data, _error, { id }) => unmarkMutating(id),
  });

  const paymentMutation = useMutation({
    mutationFn: ({ id, next }: { id: number; next: PaymentStatus }) =>
      updateOrderPayment(id, next),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] }),
    onError: (mutationError) => setBannerError(errorMessage(mutationError)),
    onSettled: (_data, _error, { id }) => unmarkMutating(id),
  });

  function handleFilterChange(status: OrderStatus | 'All'): void {
    setBannerError(undefined);
    setStatusFilter(status);
  }

  function handleAdvance(id: number, status: OrderStatus): void {
    setBannerError(undefined);
    markMutating(id);
    advanceMutation.mutate({ id, status });
  }

  function handleTogglePayment(id: number, next: PaymentStatus): void {
    setBannerError(undefined);
    markMutating(id);
    paymentMutation.mutate({ id, next });
  }

  return (
    <main className="px-6 py-12">
      <h1 className="font-display text-3xl text-ink">Orders</h1>

      <div className="mt-6 flex flex-wrap gap-2">
        {STATUS_FILTERS.map((status) => {
          const isSelected = status === statusFilter;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleFilterChange(status)}
              className={`min-h-11 rounded-full px-4 text-sm font-medium ${
                isSelected
                  ? 'bg-ink text-cream'
                  : 'border border-taupe/40 text-ink active:bg-ink/10'
              }`}
            >
              {status}
            </button>
          );
        })}
      </div>

      {bannerError ? (
        <p role="alert" className="mt-4 rounded-2xl bg-surface p-4 text-sm text-red-700">
          {bannerError}
        </p>
      ) : null}

      <div className="mt-6">
        {isPending ? <PageState variant="loading" /> : null}
        {isError ? (
          <PageState variant="error" message={errorMessage(error)} onRetry={() => refetch()} />
        ) : null}
        {!isPending && !isError && orders.length === 0 ? (
          <PageState variant="empty" message={EMPTY_MESSAGE} />
        ) : null}
        {!isPending && !isError && orders.length > 0 ? (
          <div className="flex flex-col gap-4">
            {orders.map((order) => (
              <AdminOrderCard
                key={order.id}
                order={order}
                onAdvance={handleAdvance}
                onTogglePayment={handleTogglePayment}
                isMutating={mutatingIds.has(order.id)}
              />
            ))}
          </div>
        ) : null}
      </div>
    </main>
  );
}
