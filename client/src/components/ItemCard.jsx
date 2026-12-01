import { Link } from 'react-router-dom';
import {
  BookOpen,
  Clock,
  CreditCard,
  KeyRound,
  Laptop,
  MapPin,
  Package,
  ShieldCheck,
  Wallet,
  Watch
} from 'lucide-react';
import {
  formatRelativeDate,
  getCategoryLabel,
  STATUS_META
} from '../utils/constants.js';

const CATEGORY_ICONS = {
  electronics: Laptop,
  id_cards: CreditCard,
  keys: KeyRound,
  wallets_bags: Wallet,
  books_notes: BookOpen,
  accessories: Watch,
  other: Package
};

export function ItemCard({ item }) {
  const statusInfo = STATUS_META[item.status] || STATUS_META.open;
  const Icon = CATEGORY_ICONS[item.category] || Package;
  const firstImage = item.publicImages?.[0]?.url;

  return (
    <Link
      to={`/items/${item.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
    >
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        {firstImage ? (
          <img
            src={firstImage}
            alt={item.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-indigo-50/50 text-slate-400">
            <Icon className="h-12 w-12 text-indigo-300" />
            <span className="mt-2 text-xs font-medium text-slate-500">
              {getCategoryLabel(item.category)}
            </span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide shadow-xs ${
              item.type === 'lost'
                ? 'bg-rose-600 text-white'
                : 'bg-emerald-600 text-white'
            }`}
          >
            {item.type}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${statusInfo.badgeClass}`}
          >
            {statusInfo.label}
          </span>
        </div>

        {item.securityCustody?.inCustody && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Tag {item.securityCustody.custodyTagNumber}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-base font-semibold text-slate-900 group-hover:text-indigo-600">
            {item.title}
          </h3>
        </div>

        {item.brandModel && (
          <p className="mt-0.5 text-xs font-medium text-indigo-600">{item.brandModel}</p>
        )}

        <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600">
          {item.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {item.campusLocation?.building}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {formatRelativeDate(item.dateTimeLostOrFound)}
          </span>
        </div>
      </div>
    </Link>
  );
}
