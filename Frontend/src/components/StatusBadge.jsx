import React from 'react';

export const StatusBadge = ({ status, type = 'order' }) => {
  if (!status) return null;

  const getStatusClass = () => {
    const s = status.toUpperCase();

    // Positive / Completed
    if (['DELIVERED', 'PAID', 'COMPLETED', 'APPROVED', 'ACTIVE'].includes(s)) {
      return 'badge-success';
    }

    // In Progress / Active
    if (['PROCESSING', 'SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'PACKED', 'PICKUP_SCHEDULED'].includes(s)) {
      return 'badge-info';
    }

    // Pending / Action Required
    if (['PENDING', 'READY_TO_SHIP', 'REQUESTED', 'NOT_SHIPPED'].includes(s)) {
      return 'badge-warning';
    }

    // Neutral / Refunded
    if (['REFUNDED', 'RETURNED', 'RETURN_REQUESTED'].includes(s)) {
      return 'badge-purple';
    }

    // Negative / Failed / Cancelled / Rejected
    if (['CANCELLED', 'FAILED', 'REJECTED', 'INACTIVE'].includes(s)) {
      return 'badge-danger';
    }

    return 'badge-secondary';
  };

  const formatText = (text) => {
    return text.replace(/_/g, ' ');
  };

  return (
    <span className={`status-badge ${getStatusClass()}`}>
      {formatText(status)}
    </span>
  );
};

export default StatusBadge;
