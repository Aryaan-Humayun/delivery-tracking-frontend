const STATUS_STYLES = {
  created: 'bg-gray-500/20 text-gray-300',
  assigned: 'bg-accent text-white',
  picked_up: 'bg-warning text-gray-900',
  in_transit: 'bg-blue-500 text-white',
  delivered: 'bg-success text-white',
};

const STATUS_LABELS = {
  created: 'Created',
  assigned: 'Assigned',
  picked_up: 'Picked Up',
  in_transit: 'In Transit',
  delivered: 'Delivered',
};

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] ?? 'bg-gray-500/20 text-gray-300';
  const label = STATUS_LABELS[status] ?? status;

  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${style}`}>
      {label}
    </span>
  );
}
