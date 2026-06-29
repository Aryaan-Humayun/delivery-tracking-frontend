import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { getOrder } from '../../api/orders';
import { getDriverLocation } from '../../api/drivers';
import { ErrorBanner, getErrorMessage } from '../../components/ErrorBanner';
import { Spinner } from '../../components/Spinner';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../components/Toast';
import { socket } from '../../socket/socket';

const PAKISTAN_CENTER = [30, 70];
const DEFAULT_ZOOM = 6;

export default function TrackOrder() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [driverLocation, setDriverLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { addToast } = useToast();

  useEffect(() => {
    const numericOrderId = Number(orderId);
    socket.emit('order:subscribe', { orderId: numericOrderId });

    function handleTracking(payload) {
      setDriverLocation({
        driverId: payload.driverId,
        latitude: payload.latitude,
        longitude: payload.longitude,
        updatedAt: payload.timestamp,
      });
    }

    function handleNotification(payload) {
      if (Number(payload.orderId) === numericOrderId) {
        addToast(payload.message);
      }
    }

    socket.on('order:tracking', handleTracking);
    socket.on('notification', handleNotification);

    return () => {
      socket.off('order:tracking', handleTracking);
      socket.off('notification', handleNotification);
    };
  }, [orderId, addToast]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const { data } = await getOrder(orderId);
        if (cancelled) return;
        setOrder(data.order);

        if (data.order.driverId) {
          try {
            const { data: locationData } = await getDriverLocation(data.order.driverId);
            if (!cancelled) setDriverLocation(locationData.location);
          } catch {
            // No location recorded yet for this driver - leave the map without a marker.
          }
        }
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load this order.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  return (
    <div className="mx-auto max-w-3xl p-8">
      <Link to="/customer/orders" className="text-sm text-indigo-600 hover:underline">
        &larr; Back to orders
      </Link>

      <h1 className="mt-2 text-2xl font-semibold text-gray-900">Track Order</h1>

      {loading && <Spinner label="Loading order..." />}
      {!loading && error && <div className="mt-4"><ErrorBanner message={error} /></div>}

      {!loading && !error && order && (
        <>
          <div className="mt-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-900">Order #{order.id}</span>
              <StatusBadge status={order.status} />
            </div>
            <dl className="mt-3 space-y-1 text-sm text-gray-600">
              <div className="flex gap-2">
                <dt className="font-medium text-gray-500">Driver:</dt>
                <dd>{order.driverId ? `Driver #${order.driverId}` : 'Not yet assigned'}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium text-gray-500">Pickup:</dt>
                <dd>{order.pickupAddress}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium text-gray-500">Dropoff:</dt>
                <dd>{order.dropoffAddress}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-4 overflow-hidden rounded-lg border border-gray-200" style={{ height: '400px' }}>
            <MapContainer center={PAKISTAN_CENTER} zoom={DEFAULT_ZOOM} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {driverLocation && (
                <Marker position={[driverLocation.latitude, driverLocation.longitude]}>
                  <Popup>
                    Driver #{driverLocation.driverId}
                    <br />
                    Last updated: {new Date(driverLocation.updatedAt).toLocaleString()}
                  </Popup>
                </Marker>
              )}
            </MapContainer>
          </div>
          {!driverLocation && (
            <p className="mt-2 text-xs text-gray-500">
              No live location yet for this driver. Live tracking is coming in Day 3.
            </p>
          )}
        </>
      )}
    </div>
  );
}
