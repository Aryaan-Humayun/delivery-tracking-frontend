import { useEffect, useState } from 'react';
import { listOrders, updateOrderStatus } from '../../api/orders';
import { Card } from '../../components/Card';
import { ErrorBanner, getErrorMessage } from '../../components/ErrorBanner';
import { Spinner } from '../../components/Spinner';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../components/Toast';
import { socket } from '../../socket/socket';

const NEXT_ACTION = {
  assigned: { label: 'Mark Picked Up', nextStatus: 'picked_up', buttonClasses: 'bg-warning text-gray-900 hover:bg-amber-400' },
  picked_up: { label: 'Mark In Transit', nextStatus: 'in_transit', buttonClasses: 'bg-blue-500 text-white hover:bg-blue-600' },
  in_transit: { label: 'Mark Delivered', nextStatus: 'delivered', buttonClasses: 'bg-success text-white hover:bg-green-600' },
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

  // Display-only ordering: active deliveries pinned above completed ones,
  // without altering the data fetched or its underlying order.
  const sortedOrders = [...orders].sort(
    (a, b) => (a.status === 'delivered' ? 1 : 0) - (b.status === 'delivered' ? 1 : 0)
  );

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold text-fg">Your Deliveries</h1>

      <div className="mt-6 space-y-4">
        {loading && <Spinner label="Loading your deliveries..." />}
        {!loading && <ErrorBanner message={error} />}

        {!loading && !error && orders.length === 0 && (
          <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">
            No deliveries assigned to you yet.
          </p>
        )}

        {!loading &&
          sortedOrders.map((order) => {
            const action = NEXT_ACTION[order.status];
            const isDelivered = order.status === 'delivered';
            return (
              <Card
                key={order.id}
                className={
                  isDelivered
                    ? 'opacity-60'
                    : 'border-l-4 border-l-accent'
                }
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-fg">Order #{order.id}</span>
                  <StatusBadge status={order.status} />
                </div>
                <dl className="mt-3 space-y-1 text-sm text-muted">
                  <div className="flex gap-2">
                    <dt className="font-medium">Customer:</dt>
                    <dd className="text-fg">Customer #{order.customerId}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium">Pickup:</dt>
                    <dd className="text-fg">{order.pickupAddress}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium">Dropoff:</dt>
                    <dd className="text-fg">{order.dropoffAddress}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium">Package:</dt>
                    <dd className="text-fg">
                      {order.packageDescription}
                      {order.packageWeightKg ? ` (${order.packageWeightKg} kg)` : ''}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium">Created:</dt>
                    <dd className="text-fg">{new Date(order.createdAt).toLocaleString()}</dd>
                  </div>
                </dl>

                {actionErrors[order.id] && (
                  <div className="mt-3">
                    <ErrorBanner message={actionErrors[order.id]} />
                  </div>
                )}

                <div className="mt-4">
                  {action ? (
                    <button
                      type="button"
                      disabled={updatingId === order.id}
                      onClick={() => handleTransition(order, action.nextStatus)}
                      className={`w-full rounded-lg px-5 py-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${action.buttonClasses}`}
                    >
                      {updatingId === order.id ? 'Updating...' : action.label}
                    </button>
                  ) : (
                    <span className="text-sm font-medium text-success">Completed</span>
                  )}
                </div>
              </Card>
            );
          })}
      </div>
    </div>
  );
}
