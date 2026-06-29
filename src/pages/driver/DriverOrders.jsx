import { useEffect, useState } from 'react';
import { listOrders, updateOrderStatus } from '../../api/orders';
import { ErrorBanner, getErrorMessage } from '../../components/ErrorBanner';
import { Spinner } from '../../components/Spinner';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../components/Toast';
import { socket } from '../../socket/socket';

const NEXT_ACTION = {
  assigned: { label: 'Mark Picked Up', nextStatus: 'picked_up' },
  picked_up: { label: 'Mark In Transit', nextStatus: 'in_transit' },
  in_transit: { label: 'Mark Delivered', nextStatus: 'delivered' },
};

export default function DriverOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [actionErrors, setActionErrors] = useState({});
  const { addToast } = useToast();

  async function load() {
    setLoading(true);
    setError('');
    try {
      const { data } = await listOrders();
      setOrders(data.orders);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your orders.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    function handleNotification(payload) {
      addToast(payload.message);
      load();
    }

    socket.on('notification', handleNotification);
    return () => {
      socket.off('notification', handleNotification);
    };
  }, [addToast]);

  async function handleTransition(order, nextStatus) {
    setUpdatingId(order.id);
    setActionErrors((prev) => ({ ...prev, [order.id]: '' }));
    try {
      await updateOrderStatus(order.id, { status: nextStatus });
      await load();
    } catch (err) {
      setActionErrors((prev) => ({ ...prev, [order.id]: getErrorMessage(err, 'Could not update this order.') }));
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-semibold text-gray-900">Your Deliveries</h1>

      <div className="mt-6 space-y-4">
        {loading && <Spinner label="Loading your deliveries..." />}
        {!loading && <ErrorBanner message={error} />}

        {!loading && !error && orders.length === 0 && (
          <p className="rounded-md border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500">
            No deliveries assigned to you yet.
          </p>
        )}

        {!loading &&
          orders.map((order) => {
            const action = NEXT_ACTION[order.status];
            return (
              <div key={order.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-gray-900">Order #{order.id}</span>
                  <StatusBadge status={order.status} />
                </div>
                <dl className="mt-3 space-y-1 text-sm text-gray-600">
                  <div className="flex gap-2">
                    <dt className="font-medium text-gray-500">Customer:</dt>
                    <dd>Customer #{order.customerId}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium text-gray-500">Pickup:</dt>
                    <dd>{order.pickupAddress}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium text-gray-500">Dropoff:</dt>
                    <dd>{order.dropoffAddress}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium text-gray-500">Package:</dt>
                    <dd>
                      {order.packageDescription}
                      {order.packageWeightKg ? ` (${order.packageWeightKg} kg)` : ''}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium text-gray-500">Created:</dt>
                    <dd>{new Date(order.createdAt).toLocaleString()}</dd>
                  </div>
                </dl>

                {actionErrors[order.id] && (
                  <div className="mt-3">
                    <ErrorBanner message={actionErrors[order.id]} />
                  </div>
                )}

                <div className="mt-3">
                  {action ? (
                    <button
                      type="button"
                      disabled={updatingId === order.id}
                      onClick={() => handleTransition(order, action.nextStatus)}
                      className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {updatingId === order.id ? 'Updating...' : action.label}
                    </button>
                  ) : (
                    <span className="text-sm font-medium text-green-700">Completed</span>
                  )}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
