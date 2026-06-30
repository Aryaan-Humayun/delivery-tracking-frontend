import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createOrder } from '../../api/orders';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorBanner, getErrorMessage } from '../../components/ErrorBanner';

const INPUT_CLASSES =
  'mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent';
const LABEL_CLASSES = 'block text-sm font-medium text-muted';

export default function CreateOrder() {
  const [pickupAddress, setPickupAddress] = useState('');
  const [dropoffAddress, setDropoffAddress] = useState('');
  const [packageDescription, setPackageDescription] = useState('');
  const [weight, setWeight] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await createOrder({
        pickupAddress,
        dropoffAddress,
        packageDescription,
        packageWeightKg: weight ? Number(weight) : undefined,
      });
      navigate('/customer/orders');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create the order.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[560px]">
      <h1 className="text-2xl font-semibold text-fg">Create Order</h1>

      <Card className="mt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="pickupAddress" className={LABEL_CLASSES}>
              Pickup address
            </label>
            <input
              id="pickupAddress"
              type="text"
              required
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              className={INPUT_CLASSES}
            />
          </div>

          <div>
            <label htmlFor="dropoffAddress" className={LABEL_CLASSES}>
              Dropoff address
            </label>
            <input
              id="dropoffAddress"
              type="text"
              required
              value={dropoffAddress}
              onChange={(e) => setDropoffAddress(e.target.value)}
              className={INPUT_CLASSES}
            />
          </div>

          <div>
            <label htmlFor="packageDescription" className={LABEL_CLASSES}>
              Package description
            </label>
            <input
              id="packageDescription"
              type="text"
              required
              value={packageDescription}
              onChange={(e) => setPackageDescription(e.target.value)}
              className={INPUT_CLASSES}
            />
          </div>

          <div>
            <label htmlFor="weight" className={LABEL_CLASSES}>
              Weight (kg, optional)
            </label>
            <input
              id="weight"
              type="number"
              min="0"
              step="0.1"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className={INPUT_CLASSES}
            />
          </div>

          <ErrorBanner message={error} />

          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Creating...' : 'Create Order'}
            </Button>
            <Button type="button" variant="secondary" onClick={() => navigate('/customer/orders')}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
