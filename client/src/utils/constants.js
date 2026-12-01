export const ITEM_CATEGORIES = [
  { value: 'electronics', label: 'Electronics & Gadgets' },
  { value: 'id_cards', label: 'ID & Access Cards' },
  { value: 'keys', label: 'Keys & Keychains' },
  { value: 'wallets_bags', label: 'Wallets & Bags' },
  { value: 'books_notes', label: 'Books & Notes' },
  { value: 'accessories', label: 'Watches & Accessories' },
  { value: 'other', label: 'Other Items' }
];

export const CAMPUS_BUILDINGS = [
  'Main Library',
  'Science Block',
  'Engineering Block',
  'Student Center / Cafeteria',
  'Sports Complex',
  'Hostel Area',
  'Admin Block',
  'Parking Lot',
  'Campus Security Desk',
  'Other Campus Area'
];

export const STATUS_META = {
  open: {
    label: 'Open',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
  },
  claim_pending: {
    label: 'Claim Pending',
    badgeClass: 'bg-amber-50 text-amber-700 ring-amber-600/20'
  },
  handed_to_security: {
    label: 'At Security Desk',
    badgeClass: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20'
  },
  resolved: {
    label: 'Resolved',
    badgeClass: 'bg-slate-100 text-slate-700 ring-slate-500/20'
  },
  archived: {
    label: 'Archived',
    badgeClass: 'bg-slate-100 text-slate-500 ring-slate-400/20'
  }
};

export const CLAIM_STATUS_META = {
  pending: {
    label: 'Pending Review',
    badgeClass: 'bg-amber-50 text-amber-700 ring-amber-600/20'
  },
  approved: {
    label: 'Approved',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
  },
  rejected: {
    label: 'Rejected',
    badgeClass: 'bg-rose-50 text-rose-700 ring-rose-600/20'
  },
  escalated: {
    label: 'Escalated to Security',
    badgeClass: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20'
  }
};

export function getCategoryLabel(value) {
  return ITEM_CATEGORIES.find((c) => c.value === value)?.label || value;
}

export function formatRelativeDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}
