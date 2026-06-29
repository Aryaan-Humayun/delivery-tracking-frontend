import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listOrders } from '../../api/orders';
import { ErrorBanner, getErrorMessage } from '../../components/ErrorBanner';
import { Spinner } from '../../components/Spinner';
import { StatusBadge } from '../../components/StatusBadge';

const TRACKABLE_STATUSES = ['assigned', 'picked_up', 'in_transit'];

export default function CustomerOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const { data } = await listOrders();
        if (!cancelled) setOrders(data.orders);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load your orders.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-3xl p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Your Orders</h1>
        <button
          type="button"
          onClick={() => navigate('/customer/create')}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Create Order
        </button>
      </div>

      <div className="mt-6 space-y-4">
        {loading && <Spinner label="Loading your orders..." />}
        {!loading && <ErrorBanner message={error} />}

        {!loading && !error && orders.length === 0 && (
          <p className="rounded-md border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500">
            You don't have any orders yet.
          </p>
        )}

        {!loading &&
          orders.map((order) => (
            <div key={order.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-900">Order #{order.id}</span>
                <StatusBadge status={order.status} />
              </div>
              <dl className="mt-3 space-y-1 text-sm text-gray-600">
                <div className="flex gap-2">
                  <dt className="font-medium text-gray-500">Pickup:</dt>
                  <dd>{order.pickupAddress}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="font-medium text-gray-500">Dropoff:</dt>
                  <dd>{order.dropoffAddress}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="font-medium text-gray-500">Created:</dt>
                  <dd>{new Date(order.createdAt).toLocaleString()}</dd>
                </div>
              </dl>

              {TRACKABLE_STATUSES.includes(order.status) && (
                <button
                  type="button"
                  onClick={() => navigate(`/customer/track/${order.id}`)}
                  className="mt-3 rounded-md border border-indigo-600 px-3 py-1.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
                >
                  Track Order
                </button>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}
