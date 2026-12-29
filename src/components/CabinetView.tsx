import { useState } from 'react';
import {
  AlertTriangle,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Medicine, ReminderPreferences } from '../types';
import { formatFrequencySummary, formatTimeDisplay } from '../lib/dateUtils';
import { MedicineIcon } from './MedicineIcon';

export type CabinetFilter = 'all' | 'active' | 'low_stock' | 'paused';

interface CabinetViewProps {
  medicines: Medicine[];
  preferences: ReminderPreferences;
  initialFilter?: CabinetFilter;
  onEdit: (medicine: Medicine) => void;
  onToggleActive: (id: string) => void;
  onRefill: (id: string, amount: number) => void;
  onDelete: (id: string) => void;
  onAddMedicine: () => void;
}

export function CabinetView({
  medicines,
  preferences,
  initialFilter = 'all',
  onEdit,
  onToggleActive,
  onRefill,
  onDelete,
  onAddMedicine,
}: CabinetViewProps) {
  const [filter, setFilter] = useState<CabinetFilter>(initialFilter);
  const [query, setQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const filtered = medicines.filter((m) => {
    if (filter === 'active' && !m.active) return false;
    if (filter === 'paused' && m.active) return false;
    if (
      filter === 'low_stock' &&
      !(m.active && m.quantityRemaining <= m.refillThreshold)
    ) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      m.name.toLowerCase().includes(normalizedQuery) ||
      m.instructions.toLowerCase().includes(normalizedQuery) ||
      (m.prescriber?.toLowerCase().includes(normalizedQuery) ?? false)
    );
  });

  const lowStockCount = medicines.filter(
    (m) => m.active && m.quantityRemaining <= m.refillThreshold
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-[#DCE3DF] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-[#4F5F58]">Medication inventory</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#14221D]">
            Medicine cabinet
          </h1>
        </div>
        <p className="text-xs text-[#667770] tabular-nums">
          {medicines.length} total
          {lowStockCount > 0 ? ` · ${lowStockCount} needing refill` : ''}
        </p>
      </div>

      {/* Search & Filter Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667770]"
            strokeWidth={2}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search medicines"
            className="min-h-[40px] w-full rounded-lg border border-[#DCE3DF] bg-white pl-9 pr-3 text-sm text-[#14221D] placeholder:text-[#667770]/80"
          />
        </div>

        <div
          className="inline-flex w-fit items-center gap-1 rounded-lg bg-[#EFF3F1] p-1"
          role="tablist"
          aria-label="Filter cabinet"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'active', label: 'Active' },
              { id: 'low_stock', label: `Low stock${lowStockCount ? ` (${lowStockCount})` : ''}` },
              { id: 'paused', label: 'Paused' },
            ] as { id: CabinetFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                filter === tab.id
                  ? 'bg-white text-[#14221D] shadow-xs'
                  : 'text-[#4F5F58] hover:text-[#14221D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inventory List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE3DF] bg-white px-6 py-14 text-center">
          <p className="font-display text-lg font-medium text-[#14221D]">
            {medicines.length === 0
              ? 'Your medicine cabinet is empty.'
              : 'No medicines match your search.'}
          </p>
          <p className="mt-1 text-sm text-[#667770]">
            {medicines.length === 0
              ? 'Add a prescription or supplement to track doses and refills.'
              : 'Clear your search or choose another filter.'}
          </p>
          {medicines.length === 0 && (
            <button
              type="button"
              onClick={onAddMedicine}
              className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0F6A57] px-4 py-2 text-sm font-medium text-white hover:bg-[#0B5344]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.2} />
              <span>Add medicine</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((med) => {
            const isLow = med.active && med.quantityRemaining <= med.refillThreshold;
            const confirmingDelete = confirmDeleteId === med.id;
            return (
              <article
                key={med.id}
                className="flex flex-col justify-between rounded-2xl border border-[#DCE3DF] bg-white p-5"
              >
                <div>
                  <div className="flex items-start gap-3.5">
                    <MedicineIcon form={med.form} color={med.color} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h2 className="truncate font-display text-lg font-semibold text-[#14221D]">
                          {med.name}
                        </h2>
                        <span
                          className={`shrink-0 text-xs font-medium ${
                            med.active ? 'text-[#166534]' : 'text-[#667770]'
                          }`}
                        >
                          {med.active ? 'Active' : 'Paused'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#667770] tabular-nums">
                        <span>
                          {med.dosageAmount} {med.dosageUnit}
                        </span>
                        <span className="mx-1.5 text-[#C7D1CC]" aria-hidden="true">
                          ·
                        </span>
                        <span className="capitalize">{med.form}</span>
                        <span className="mx-1.5 text-[#C7D1CC]" aria-hidden="true">
                          ·
                        </span>
                        <span>{med.instructions}</span>
                      </p>
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[#EFF3F1] pt-4 text-xs">
                    <div>
                      <dt className="text-[#667770]">Schedule</dt>
                      <dd className="mt-0.5 font-medium text-[#14221D]">
                        {formatFrequencySummary(med)}
                      </dd>
                      <dd className="mt-0.5 font-mono text-[11px] text-[#667770] tabular-nums">
                        {med.times
                          .map((t) =>
                            formatTimeDisplay(t, preferences.use24HourClock)
                          )
                          .join(', ')}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[#667770]">Stock remaining</dt>
                      <dd
                        className={`mt-0.5 flex items-center gap-1 font-mono text-sm font-semibold tabular-nums ${
                          isLow ? 'text-[#B45309]' : 'text-[#14221D]'
                        }`}
                      >
                        <span>{med.quantityRemaining} doses</span>
                        {isLow && (
                          <AlertTriangle
                            className="h-3.5 w-3.5 shrink-0"
                            strokeWidth={2}
                          />
                        )}
                      </dd>
                      {isLow && (
                        <dd className="mt-0.5 text-[11px] text-[#B45309]">
                          Below alert threshold ({med.refillThreshold})
                        </dd>
                      )}
                    </div>
                  </dl>

                  {(med.prescriber || med.notes) && (
                    <p className="mt-3 text-xs text-[#667770]">
                      {med.prescriber ? `${med.prescriber}` : ''}
                      {med.prescriber && med.notes ? ' · ' : ''}
                      {med.notes ?? ''}
                    </p>
                  )}
                </div>

                {confirmingDelete ? (
                  <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[#F2D5D5] bg-[#FBEAEA]/60 px-3 py-2.5">
                    <span className="text-xs font-medium text-[#B91C1C]">
                      Delete {med.name}?
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(med.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[32px] rounded-md bg-[#B91C1C] px-3 text-xs font-medium text-white hover:bg-[#991B1B]"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[32px] rounded-md px-2.5 text-xs font-medium text-[#4F5F58] hover:bg-white"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFF3F1] pt-3.5">
                    <button
                      type="button"
                      onClick={() => onRefill(med.id, 30)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#DCE3DF] bg-white px-3 py-1.5 text-xs font-medium text-[#14221D] transition-colors hover:bg-[#EFF3F1]"
                    >
                      <Plus className="h-3.5 w-3.5 text-[#0F6A57]" strokeWidth={2.2} />
                      <span>Refill +30</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleActive(med.id)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#4F5F58] transition-colors hover:bg-[#EFF3F1] hover:text-[#14221D]"
                      >
                        {med.active ? (
                          <>
                            <Pause className="h-3.5 w-3.5" strokeWidth={2} />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" strokeWidth={2} />
                            <span>Resume</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(med)}
                        aria-label={`Edit ${med.name}`}
                        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#4F5F58] transition-colors hover:bg-[#EFF3F1] hover:text-[#14221D]"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(med.id)}
                        aria-label={`Delete ${med.name}`}
                        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#667770] transition-colors hover:bg-[#FBEAEA] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
