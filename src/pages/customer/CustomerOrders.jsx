import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listOrders } from '../../api/orders';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorBanner, getErrorMessage } from '../../components/ErrorBanner';
import { ArrowDownIcon, ArrowUpIcon } from '../../components/Icons';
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
    <div className="mx-auto max-w-5xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-fg">Your Orders</h1>
        <Button onClick={() => navigate('/customer/create')}>Create Order</Button>
      </div>

      <div className="mt-6">
        {loading && <Spinner label="Loading your orders..." />}
        {!loading && <ErrorBanner message={error} />}

        {!loading && !error && orders.length === 0 && (
          <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">
            You don't have any orders yet.
          </p>
        )}

        {!loading && orders.length > 0 && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {orders.map((order) => (
              <Card key={order.id}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-fg">Order #{order.id}</span>
                  <StatusBadge status={order.status} />
                </div>
                <div className="mt-3 space-y-1.5 text-sm text-muted">
                  <div className="flex items-center gap-2">
                    <ArrowUpIcon className="h-4 w-4 shrink-0 text-success" />
                    <span>{order.pickupAddress}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ArrowDownIcon className="h-4 w-4 shrink-0 text-danger" />
                    <span>{order.dropoffAddress}</span>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-muted">{new Date(order.createdAt).toLocaleString()}</span>
                  {TRACKABLE_STATUSES.includes(order.status) && (
                    <Button variant="secondary" className="px-4 py-1.5 text-sm" onClick={() => navigate(`/customer/track/${order.id}`)}>
                      Track Order
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
