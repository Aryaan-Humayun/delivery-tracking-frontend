import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { getOrder } from '../../api/orders';
import { getDriverLocation } from '../../api/drivers';
import { Card } from '../../components/Card';
import { ErrorBanner, getErrorMessage } from '../../components/ErrorBanner';
import { Spinner } from '../../components/Spinner';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../components/Toast';
import { socket } from '../../socket/socket';

const PAKISTAN_CENTER = [30, 70];
const DEFAULT_ZOOM = 6;
const DARK_TILE_URL = 'https://cartodb-basemaps-a.global.ssl.fastly.net/dark_all/{z}/{x}/{y}.png';
const DARK_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

const driverIcon = L.divIcon({
  className: '',
  html: '<div style="width:16px;height:16px;border-radius:50%;background:#6366f1;border:3px solid #f1f5f9;box-shadow:0 0 0 4px rgba(99,102,241,0.35);"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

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
        addToast(payload.message, payload.status === 'delivered' ? 'success' : 'info');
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
    <div>
      <Link to="/customer/orders" className="text-sm text-accent hover:underline">
        &larr; Back to orders
      </Link>

      <h1 className="mt-2 text-2xl font-semibold text-fg">Track Order</h1>

      {loading && <Spinner label="Loading order..." />}
      {!loading && error && <div className="mt-4"><ErrorBanner message={error} /></div>}

      {!loading && !error && order && (
        <div className="mt-4 flex flex-col gap-4 lg:flex-row">
          <div className="overflow-hidden rounded-xl border border-border lg:w-[65%]" style={{ height: '65vh' }}>
            <MapContainer center={PAKISTAN_CENTER} zoom={DEFAULT_ZOOM} style={{ height: '100%', width: '100%' }}>
              <TileLayer attribution={DARK_TILE_ATTRIBUTION} url={DARK_TILE_URL} />
              {driverLocation && (
                <Marker position={[driverLocation.latitude, driverLocation.longitude]} icon={driverIcon}>
                  <Popup>
                    Driver #{driverLocation.driverId}
                    <br />
                    Last updated: {new Date(driverLocation.updatedAt).toLocaleString()}
                  </Popup>
                </Marker>
              )}
            </MapContainer>
          </div>

          <Card className="lg:w-[35%]">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-fg">Order #{order.id}</span>
              <StatusBadge status={order.status} />
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-muted">Driver</dt>
                <dd className="mt-0.5 text-fg">{order.driverId ? `Driver #${order.driverId}` : 'Not yet assigned'}</dd>
              </div>
              <div>
                <dt className="text-muted">Pickup</dt>
                <dd className="mt-0.5 text-fg">{order.pickupAddress}</dd>
              </div>
              <div>
                <dt className="text-muted">Dropoff</dt>
                <dd className="mt-0.5 text-fg">{order.dropoffAddress}</dd>
              </div>
            </dl>
            {!driverLocation && (
              <p className="mt-4 text-xs text-muted">No live location yet for this driver.</p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
