import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactElement } from 'react';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useNavigate } from 'react-router';
import { ApiError } from '../../api/client';
import { placeOrder } from '../../api/orders';
import type { PlaceOrderRequest } from '../../api/types';
import { Button } from '../../components/button/button';
import { checkoutSchema, todayIsoDate, type CheckoutForm } from '../../lib/checkout-schema';
import { formatPeso } from '../../lib/money';
import { selectSubtotalCentavos, useCartStore } from '../../stores/cart';

const RATE_LIMIT_MESSAGE = 'Please wait a few minutes — too many orders from this connection';
const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';
const DELIVERY_HELPER = "We'll arrange the courier with you after ordering";
const NOTES_PLACEHOLDER = 'Rush details, delivery area, or anything else we should know';

const FIELD_CLASS = 'min-h-11 rounded-xl border border-taupe/40 bg-surface px-3 text-ink';
const LABEL_CLASS = 'text-sm font-medium text-ink';
const ERROR_CLASS = 'text-sm text-red-700';

export function CheckoutPage(): ReactElement {
  const navigate = useNavigate();
  const items = useCartStore((state) => state.items);
  const clear = useCartStore((state) => state.clear);
  const subtotalCentavos = useCartStore(selectSubtotalCentavos);
  const [submitError, setSubmitError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Clearing the cart on success re-renders this page with an empty cart before the
  // navigation to /order-placed commits, which would otherwise trip the empty-cart
  // guard below and redirect to /cart instead. A ref (not state) suppresses the guard
  // immediately, with no extra render in between.
  const hasPlacedOrderRef = useRef(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customerName: '',
      phone: '',
      email: '',
      messengerHandle: '',
      preferredDate: todayIsoDate(),
      isRush: false,
      notes: '',
      fulfillmentType: 'Pickup',
      paymentMethod: 'ManualGcash',
    },
  });

  const fulfillmentType = watch('fulfillmentType');

  if (items.length === 0 && !hasPlacedOrderRef.current) {
    return <Navigate to="/cart" replace />;
  }

  async function onSubmit(values: CheckoutForm): Promise<void> {
    setSubmitError(undefined);
    setIsSubmitting(true);

    const request: PlaceOrderRequest = {
      items: items.map((item) => ({ productSlug: item.slug, quantity: item.quantity })),
      customerName: values.customerName,
      phone: values.phone,
      email: values.email || undefined,
      messengerHandle: values.messengerHandle || undefined,
      preferredDate: values.preferredDate,
      isRush: values.isRush,
      notes: values.notes || undefined,
      fulfillmentType: values.fulfillmentType,
      paymentMethod: values.paymentMethod,
    };

    try {
      const order = await placeOrder(request);
      hasPlacedOrderRef.current = true;
      clear();
      navigate('/order-placed', {
        state: { order, phone: values.phone, paymentMethod: values.paymentMethod },
      });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 429) {
          setSubmitError(RATE_LIMIT_MESSAGE);
        } else if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
          setSubmitError(Object.values(err.fieldErrors).flat().join(' '));
        } else {
          setSubmitError(err.detail ?? err.title);
        }
      } else {
        setSubmitError(GENERIC_ERROR_MESSAGE);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="px-6 py-12 pb-28">
      <h1 className="font-display text-3xl text-ink">Checkout</h1>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 flex flex-col gap-6">
        {submitError ? (
          <p role="alert" className="rounded-2xl bg-surface p-4 text-sm text-red-700">
            {submitError}
          </p>
        ) : null}

        <div className="flex flex-col gap-1">
          <label htmlFor="customerName" className={LABEL_CLASS}>
            Name
          </label>
          <input
            id="customerName"
            type="text"
            className={FIELD_CLASS}
            aria-invalid={errors.customerName ? true : undefined}
            aria-describedby={errors.customerName ? 'customerName-error' : undefined}
            {...register('customerName')}
          />
          {errors.customerName ? (
            <p id="customerName-error" className={ERROR_CLASS}>
              {errors.customerName.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="phone" className={LABEL_CLASS}>
            Phone
          </label>
          <input
            id="phone"
            type="tel"
            className={FIELD_CLASS}
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={errors.phone ? 'phone-error' : undefined}
            {...register('phone')}
          />
          {errors.phone ? (
            <p id="phone-error" className={ERROR_CLASS}>
              {errors.phone.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="email" className={LABEL_CLASS}>
            Email (optional)
          </label>
          <input
            id="email"
            type="email"
            className={FIELD_CLASS}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...register('email')}
          />
          {errors.email ? (
            <p id="email-error" className={ERROR_CLASS}>
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="messengerHandle" className={LABEL_CLASS}>
            Messenger handle (optional)
          </label>
          <input id="messengerHandle" type="text" className={FIELD_CLASS} {...register('messengerHandle')} />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="preferredDate" className={LABEL_CLASS}>
            Preferred date
          </label>
          <input
            id="preferredDate"
            type="date"
            min={todayIsoDate()}
            className={FIELD_CLASS}
            aria-invalid={errors.preferredDate ? true : undefined}
            aria-describedby={errors.preferredDate ? 'preferredDate-error' : undefined}
            {...register('preferredDate')}
          />
          {errors.preferredDate ? (
            <p id="preferredDate-error" className={ERROR_CLASS}>
              {errors.preferredDate.message}
            </p>
          ) : null}
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className={LABEL_CLASS}>Fulfillment</legend>
          <label className="flex min-h-11 items-center gap-2 text-ink">
            <input type="radio" value="Pickup" {...register('fulfillmentType')} />
            Pickup
          </label>
          <label className="flex min-h-11 items-center gap-2 text-ink">
            <input type="radio" value="Delivery" {...register('fulfillmentType')} />
            Delivery
          </label>
          {fulfillmentType === 'Delivery' ? <p className="text-sm text-taupe">{DELIVERY_HELPER}</p> : null}
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className={LABEL_CLASS}>Payment method</legend>
          <label className="flex min-h-11 items-center gap-2 text-ink">
            <input type="radio" value="ManualGcash" {...register('paymentMethod')} />
            GCash
          </label>
          <label className="flex min-h-11 items-center gap-2 text-ink">
            <input type="radio" value="ManualBankTransfer" {...register('paymentMethod')} />
            Bank transfer
          </label>
          <label className="flex min-h-11 items-center gap-2 text-ink">
            <input type="radio" value="Cod" {...register('paymentMethod')} />
            Cash
          </label>
        </fieldset>

        <label className="flex min-h-11 items-center gap-2 text-ink">
          <input type="checkbox" {...register('isRush')} />
          Rush order
        </label>

        <div className="flex flex-col gap-1">
          <label htmlFor="notes" className={LABEL_CLASS}>
            Notes (optional)
          </label>
          <textarea
            id="notes"
            placeholder={NOTES_PLACEHOLDER}
            className={`${FIELD_CLASS} py-2`}
            {...register('notes')}
          />
        </div>

        <div className="rounded-2xl bg-surface p-4">
          <h2 className="font-display text-lg text-ink">Order summary</h2>
          <div className="mt-2 flex flex-col gap-1">
            {items.map((item) => (
              <div key={item.slug} className="flex justify-between text-sm text-ink">
                <span>
                  {item.name} × {item.quantity}
                </span>
                <span>{formatPeso(item.priceCentavos * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-between font-display text-lg text-ink">
            <span>Subtotal</span>
            <span>{formatPeso(subtotalCentavos)}</span>
          </div>
        </div>

        <Button type="submit" isLoading={isSubmitting} className="w-full">
          Place order
        </Button>
      </form>
    </main>
  );
}
