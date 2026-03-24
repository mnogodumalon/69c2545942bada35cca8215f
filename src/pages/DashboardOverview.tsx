import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Artikelerfassung } from '@/types/app';
import { LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { ArtikelerfassungDialog } from '@/components/dialogs/ArtikelerfassungDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  IconAlertCircle,
  IconPlus,
  IconPencil,
  IconTrash,
  IconShoppingCart,
  IconCheck,
  IconRefresh,
  IconStack2,
} from '@tabler/icons-react';

const CATEGORY_ICONS: Record<string, string> = {
  obst: '🍎',
  gemuese: '🥦',
  getraenke: '🥤',
  haushalt: '🧹',
  milchprodukte: '🧀',
  fleisch_fisch: '🥩',
  backwaren: '🍞',
  tiefkuehlprodukte: '🧊',
  hygiene_pflege: '🧴',
  sonstiges: '📦',
};

const CATEGORY_COLORS: Record<string, string> = {
  obst: 'bg-red-50 border-red-100',
  gemuese: 'bg-green-50 border-green-100',
  getraenke: 'bg-blue-50 border-blue-100',
  haushalt: 'bg-yellow-50 border-yellow-100',
  milchprodukte: 'bg-orange-50 border-orange-100',
  fleisch_fisch: 'bg-rose-50 border-rose-100',
  backwaren: 'bg-amber-50 border-amber-100',
  tiefkuehlprodukte: 'bg-cyan-50 border-cyan-100',
  hygiene_pflege: 'bg-purple-50 border-purple-100',
  sonstiges: 'bg-muted border-border',
};

const CATEGORY_OPTIONS = LOOKUP_OPTIONS.artikelerfassung?.kategorie ?? [];

function formatMenge(menge?: number, einheit?: { key: string; label: string }) {
  if (menge == null) return '';
  const unit = einheit?.label ?? '';
  return `${menge} ${unit}`.trim();
}

export default function DashboardOverview() {
  const { artikelerfassung, loading, error, fetchAll } = useDashboardData();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [multiAddMode, setMultiAddMode] = useState(false);
  const [editRecord, setEditRecord] = useState<Artikelerfassung | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Artikelerfassung | null>(null);
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());
  const [showBought, setShowBought] = useState(false);

  const grouped = useMemo(() => {
    const visible = showBought ? artikelerfassung : artikelerfassung.filter(a => !a.fields.bereits_gekauft);
    const map: Record<string, Artikelerfassung[]> = {};
    for (const item of visible) {
      const key = item.fields.kategorie?.key ?? 'sonstiges';
      if (!map[key]) map[key] = [];
      map[key].push(item);
    }
    // Sort categories by their defined order
    const ordered: Array<{ key: string; label: string; items: Artikelerfassung[] }> = [];
    for (const opt of CATEGORY_OPTIONS) {
      if (map[opt.key]) {
        ordered.push({ key: opt.key, label: opt.label, items: map[opt.key] });
      }
    }
    if (map['sonstiges'] && !CATEGORY_OPTIONS.find(o => o.key === 'sonstiges')) {
      ordered.push({ key: 'sonstiges', label: 'Sonstiges', items: map['sonstiges'] });
    }
    return ordered;
  }, [artikelerfassung, showBought]);

  const totalCount = artikelerfassung.length;
  const boughtCount = artikelerfassung.filter(a => a.fields.bereits_gekauft).length;
  const remainingCount = totalCount - boughtCount;

  async function handleToggleBought(item: Artikelerfassung) {
    setTogglingIds(prev => new Set(prev).add(item.record_id));
    try {
      await LivingAppsService.updateArtikelerfassungEntry(item.record_id, {
        bereits_gekauft: !item.fields.bereits_gekauft,
      });
      fetchAll();
    } finally {
      setTogglingIds(prev => {
        const next = new Set(prev);
        next.delete(item.record_id);
        return next;
      });
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await LivingAppsService.deleteArtikelerfassungEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  }

  async function handleMarkAllBought() {
    const unbought = artikelerfassung.filter(a => !a.fields.bereits_gekauft);
    for (const item of unbought) {
      await LivingAppsService.updateArtikelerfassungEntry(item.record_id, { bereits_gekauft: true });
    }
    fetchAll();
  }

  async function handleClearBought() {
    const bought = artikelerfassung.filter(a => a.fields.bereits_gekauft);
    for (const item of bought) {
      await LivingAppsService.deleteArtikelerfassungEntry(item.record_id);
    }
    fetchAll();
  }

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-foreground truncate">Einkaufsliste</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {remainingCount === 0 && totalCount > 0
              ? 'Alles erledigt! 🎉'
              : remainingCount === 0
              ? 'Liste ist leer'
              : `${remainingCount} von ${totalCount} Artikeln noch zu kaufen`}
          </p>
        </div>
        <div className="flex gap-2 shrink-0 flex-wrap">
          <Button
            variant="outline"
            onClick={() => { setEditRecord(null); setMultiAddMode(true); setDialogOpen(true); }}
            className="gap-2"
          >
            <IconStack2 size={16} />
            Mehrere hinzufügen
          </Button>
          <Button
            onClick={() => { setEditRecord(null); setMultiAddMode(false); setDialogOpen(true); }}
            className="gap-2"
          >
            <IconPlus size={16} />
            Artikel hinzufügen
          </Button>
        </div>
      </div>

      {/* Progress bar */}
      {totalCount > 0 && (
        <div className="rounded-2xl bg-card border border-border p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-foreground">Fortschritt</span>
            <span className="text-sm font-semibold text-primary">{boughtCount}/{totalCount}</span>
          </div>
          <div className="h-2.5 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${totalCount > 0 ? (boughtCount / totalCount) * 100 : 0}%` }}
            />
          </div>
          {boughtCount > 0 && (
            <div className="flex gap-2 mt-3 flex-wrap">
              <button
                onClick={handleClearBought}
                className="text-xs text-muted-foreground hover:text-destructive transition-colors"
              >
                {boughtCount} Gekaufte löschen
              </button>
              {remainingCount > 0 && (
                <>
                  <span className="text-xs text-muted-foreground">·</span>
                  <button
                    onClick={handleMarkAllBought}
                    className="text-xs text-muted-foreground hover:text-primary transition-colors"
                  >
                    Alle als gekauft markieren
                  </button>
                </>
              )}
            </div>
          )}
          {remainingCount > 0 && boughtCount === 0 && (
            <button
              onClick={handleMarkAllBought}
              className="text-xs text-muted-foreground hover:text-primary transition-colors mt-2 block"
            >
              Alle als gekauft markieren
            </button>
          )}
        </div>
      )}

      {/* Toggle: show bought */}
      {boughtCount > 0 && (
        <div className="flex justify-end">
          <button
            onClick={() => setShowBought(s => !s)}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5"
          >
            <IconCheck size={14} className="shrink-0" />
            {showBought ? 'Gekaufte ausblenden' : `${boughtCount} gekaufte Artikel anzeigen`}
          </button>
        </div>
      )}

      {/* Empty state */}
      {totalCount === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
          <div className="w-16 h-16 rounded-3xl bg-primary/10 flex items-center justify-center">
            <IconShoppingCart size={32} className="text-primary" stroke={1.5} />
          </div>
          <div>
            <h3 className="font-semibold text-foreground mb-1">Liste ist leer</h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              Füge deinen ersten Artikel hinzu, um loszulegen.
            </p>
          </div>
          <Button onClick={() => { setEditRecord(null); setMultiAddMode(false); setDialogOpen(true); }} className="gap-2">
            <IconPlus size={16} />
            Ersten Artikel hinzufügen
          </Button>
        </div>
      )}

      {/* Grouped list */}
      {grouped.length > 0 && (
        <div className="space-y-4">
          {grouped.map(group => (
            <div
              key={group.key}
              className={`rounded-2xl border overflow-hidden ${CATEGORY_COLORS[group.key] ?? 'bg-muted border-border'}`}
            >
              {/* Category header */}
              <div className="px-4 py-3 flex items-center gap-2">
                <span className="text-lg leading-none">{CATEGORY_ICONS[group.key] ?? '📦'}</span>
                <span className="font-semibold text-sm text-foreground">{group.label}</span>
                <Badge variant="secondary" className="ml-auto text-xs shrink-0">
                  {group.items.length}
                </Badge>
              </div>

              {/* Items */}
              <div className="bg-card divide-y divide-border">
                {group.items.map(item => {
                  const isBought = !!item.fields.bereits_gekauft;
                  const isToggling = togglingIds.has(item.record_id);
                  const mengeStr = formatMenge(item.fields.menge, item.fields.einheit);
                  return (
                    <div
                      key={item.record_id}
                      className={`flex items-center gap-3 px-4 py-3 transition-colors ${isBought ? 'opacity-50' : ''}`}
                    >
                      {/* Checkbox */}
                      <button
                        onClick={() => handleToggleBought(item)}
                        disabled={isToggling}
                        className={`shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                          isBought
                            ? 'bg-primary border-primary'
                            : 'border-border hover:border-primary'
                        } ${isToggling ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                        aria-label={isBought ? 'Als nicht gekauft markieren' : 'Als gekauft markieren'}
                      >
                        {isBought && <IconCheck size={12} className="text-primary-foreground" />}
                        {isToggling && (
                          <IconRefresh size={12} className="text-muted-foreground animate-spin" />
                        )}
                      </button>

                      {/* Name + quantity */}
                      <div className="flex-1 min-w-0">
                        <span className={`font-medium text-sm truncate block ${isBought ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                          {item.fields.artikel_name ?? '—'}
                        </span>
                        {mengeStr && (
                          <span className="text-xs text-muted-foreground">{mengeStr}</span>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex gap-1 shrink-0">
                        <button
                          onClick={() => { setEditRecord(item); setDialogOpen(true); }}
                          className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                          aria-label="Bearbeiten"
                        >
                          <IconPencil size={15} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(item)}
                          className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          aria-label="Löschen"
                        >
                          <IconTrash size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* No remaining items but there are bought items */}
      {grouped.length === 0 && totalCount > 0 && !showBought && (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
            <IconCheck size={24} className="text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground mb-1">Alles erledigt!</h3>
            <p className="text-sm text-muted-foreground">Alle Artikel wurden gekauft.</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleClearBought}
            className="gap-2"
          >
            <IconTrash size={14} />
            Liste leeren
          </Button>
        </div>
      )}

      {/* Dialog */}
      <ArtikelerfassungDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); setMultiAddMode(false); }}
        onSubmit={async (fields) => {
          if (editRecord) {
            await LivingAppsService.updateArtikelerfassungEntry(editRecord.record_id, fields);
            setEditRecord(null);
          } else {
            await LivingAppsService.createArtikelerfassungEntry(fields);
            if (multiAddMode) {
              // Reopen dialog so user can add the next item
              setTimeout(() => setDialogOpen(true), 50);
            }
          }
          fetchAll();
        }}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Artikelerfassung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Artikelerfassung']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Artikel löschen"
        description={`"${deleteTarget?.fields.artikel_name ?? 'Artikel'}" wirklich löschen?`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-40" />
      </div>
      <Skeleton className="h-20 rounded-2xl" />
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
