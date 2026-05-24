'use client';

import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { MultiSelect } from '@/components/ui/multi-select';
import { Select } from '@/components/ui/select';
import { TBody, Table, Td, Th, THead, Tr } from '@/components/ui/table';
import { Toggle } from '@/components/ui/toggle';
import {
  type EffectiveIndex,
  computeEffectiveIndex,
} from '@/lib/activities';
import type {
  Activity,
  ActivityCategory,
  Phase,
  Unit,
} from '@/lib/types/database';

import {
  type ActionResult,
  deleteActivityAction,
  duplicateActivityAction,
  toggleActivityActiveAction,
} from './actions';
import { EditActivityModal } from './EditActivityModal';
import { ImportButton } from './import/ImportButton';
import { NewActivityModal } from './NewActivityModal';

type StatusFilter = 'all' | 'active' | 'inactive';
type AsyncAction = () => Promise<ActionResult>;

export function ActivitiesClient({
  activities,
  categories,
  phases,
  units,
  phasesByActivity,
  inputCountByActivity,
  initialEditId,
}: {
  activities: Activity[];
  categories: ActivityCategory[];
  phases: Phase[];
  units: Unit[];
  phasesByActivity: Record<string, string[]>;
  inputCountByActivity: Record<string, number>;
  initialEditId?: string | null;
}) {
  const [search, setSearch] = useState('');
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [phaseIds, setPhaseIds] = useState<string[]>([]);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [onlyWithIndex, setOnlyWithIndex] = useState(false);
  const [onlyWithInputs, setOnlyWithInputs] = useState(false);

  const [deleting, setDeleting] = useState<Activity | null>(null);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(
    initialEditId ?? null,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: AsyncAction) {
    setError(null);
    startTransition(async () => {
      const r = await action();
      if (r.error) setError(r.error);
    });
  }

  const unitById = useMemo(() => {
    const m: Record<string, Unit> = {};
    for (const u of units) m[u.id] = u;
    return m;
  }, [units]);

  const catById = useMemo(() => {
    const m: Record<string, ActivityCategory> = {};
    for (const c of categories) m[c.id] = c;
    return m;
  }, [categories]);

  const phaseById = useMemo(() => {
    const m: Record<string, Phase> = {};
    for (const p of phases) m[p.id] = p;
    return m;
  }, [phases]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return activities.filter((a) => {
      if (status === 'active' && !a.active) return false;
      if (status === 'inactive' && a.active) return false;

      if (term) {
        const hit =
          a.code.toLowerCase().includes(term) ||
          a.name.toLowerCase().includes(term);
        if (!hit) return false;
      }

      if (categoryIds.length > 0) {
        if (!a.category_id || !categoryIds.includes(a.category_id))
          return false;
      }

      if (phaseIds.length > 0) {
        const aPhases = phasesByActivity[a.id] ?? [];
        const hit = phaseIds.some((id) => aPhases.includes(id));
        if (!hit) return false;
      }

      if (onlyWithIndex) {
        const idx = computeEffectiveIndex(a);
        if (idx.status === 'waiting' || idx.value == null) return false;
      }

      if (onlyWithInputs) {
        if ((inputCountByActivity[a.id] ?? 0) === 0) return false;
      }

      return true;
    });
  }, [
    activities,
    search,
    categoryIds,
    phaseIds,
    status,
    onlyWithIndex,
    onlyWithInputs,
    phasesByActivity,
    inputCountByActivity,
  ]);

  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2 justify-end">
        <ImportButton
          units={units}
          categories={categories}
          phases={phases}
          existingActivities={activities.map((a) => ({
            id: a.id,
            code: a.code,
          }))}
        />
        <Button
          onClick={() => setNewModalOpen(true)}
          data-testid="new-activity-button"
        >
          + Nova atividade
        </Button>
      </div>

      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="md:col-span-2">
            <Label htmlFor="search">Buscar</Label>
            <Input
              id="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Código ou nome…"
              data-testid="filter-search"
            />
          </div>
          <div>
            <Label htmlFor="status">Status</Label>
            <Select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as StatusFilter)}
              data-testid="filter-status"
            >
              <option value="all">Todas</option>
              <option value="active">Ativas</option>
              <option value="inactive">Inativas</option>
            </Select>
          </div>
          <div>
            <Label>Categoria</Label>
            <MultiSelect
              options={categories.map((c) => ({
                value: c.id,
                label: c.name,
              }))}
              value={categoryIds}
              onChange={setCategoryIds}
              placeholder="Qualquer"
            />
          </div>
          <div>
            <Label>Fase</Label>
            <MultiSelect
              options={phases.map((p) => ({ value: p.id, label: p.name }))}
              value={phaseIds}
              onChange={setPhaseIds}
              placeholder="Qualquer"
            />
          </div>
          <div className="md:col-span-2 flex flex-wrap gap-x-6 gap-y-3 items-center">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <Toggle
                id="only-index"
                checked={onlyWithIndex}
                onCheckedChange={setOnlyWithIndex}
                size="sm"
                label="Só com índice"
              />
              <span className="font-sans text-sm text-ink whitespace-nowrap">
                só com índice
              </span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <Toggle
                id="only-inputs"
                checked={onlyWithInputs}
                onCheckedChange={setOnlyWithInputs}
                size="sm"
                label="Só com insumos"
              />
              <span className="font-sans text-sm text-ink whitespace-nowrap">
                só com insumos
              </span>
            </label>
          </div>
        </div>
      </Card>

      {error && <FormError className="mb-2">{error}</FormError>}

      <Card className="p-0 overflow-x-auto">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-ink-secondary">
            {activities.length === 0
              ? 'Nenhuma atividade ainda. Crie sua primeira em "+ Nova atividade".'
              : 'Nenhuma atividade bate com os filtros.'}
          </p>
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th className="w-28">Código</Th>
                <Th>Nome</Th>
                <Th>Categoria</Th>
                <Th className="w-20">Unidade</Th>
                <Th>Fases</Th>
                <Th>Índice</Th>
                <Th>Insumos</Th>
                <Th className="w-20">Status</Th>
                <Th className="w-44 text-right">Ações</Th>
              </Tr>
            </THead>
            <TBody>
              {filtered.map((a) => {
                const idx = computeEffectiveIndex(a);
                const aPhases = phasesByActivity[a.id] ?? [];
                const unit = a.unit_id ? unitById[a.unit_id] : null;
                const cat = a.category_id ? catById[a.category_id] : null;
                const inputCount = inputCountByActivity[a.id] ?? 0;
                return (
                  <Tr key={a.id} data-testid={`activity-row-${a.id}`}>
                    <Td className="font-mono">{a.code}</Td>
                    <Td>
                      <button
                        type="button"
                        onClick={() => setEditingId(a.id)}
                        className="text-primary hover:underline text-left"
                      >
                        {a.name}
                      </button>
                    </Td>
                    <Td>{cat?.name ?? '—'}</Td>
                    <Td className="font-mono">
                      {unit?.abbreviation ?? '—'}
                    </Td>
                    <Td>
                      {aPhases.length === 0 ? (
                        '—'
                      ) : (
                        <span className="inline-flex flex-wrap gap-1">
                          {aPhases.map((id) => {
                            const ph = phaseById[id];
                            if (!ph) return null;
                            return (
                              <Badge
                                key={id}
                                variant="info"
                                style={
                                  ph.color
                                    ? {
                                        backgroundColor: ph.color,
                                        color: '#F5F2EC',
                                      }
                                    : undefined
                                }
                              >
                                {ph.name}
                              </Badge>
                            );
                          })}
                        </span>
                      )}
                    </Td>
                    <Td>
                      <IndexCell
                        idx={idx}
                        unitAbbr={unit?.abbreviation}
                      />
                    </Td>
                    <Td>
                      <InputsCell
                        count={inputCount}
                        costMode={a.cost_mode}
                        directCost={a.direct_cost}
                      />
                    </Td>
                    <Td>
                      <Toggle
                        checked={a.active}
                        onCheckedChange={(v) =>
                          run(() => toggleActivityActiveAction(a.id, v))
                        }
                        size="sm"
                        label={a.active ? 'Ativa' : 'Inativa'}
                      />
                    </Td>
                    <Td>
                      <div className="flex gap-1 justify-end">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingId(a.id)}
                        >
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            run(() => duplicateActivityAction(a.id))
                          }
                          disabled={pending}
                        >
                          Duplicar
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleting(a)}
                        >
                          Excluir
                        </Button>
                      </div>
                    </Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>

      <p className="font-mono text-xs text-ink-muted mt-3">
        {filtered.length} de {activities.length}{' '}
        {activities.length === 1 ? 'atividade' : 'atividades'}
      </p>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir atividade?"
        description={
          deleting
            ? `"${deleting.name}" (${deleting.code}) será removida permanentemente. Insumos e vínculos com fases vão junto.`
            : ''
        }
      >
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" onClick={() => setDeleting(null)}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            loading={pending}
            onClick={() => {
              if (!deleting) return;
              const id = deleting.id;
              setDeleting(null);
              run(() => deleteActivityAction(id));
            }}
          >
            Excluir
          </Button>
        </div>
      </Modal>

      <NewActivityModal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        categories={categories}
        phases={phases}
        units={units}
      />

      <EditActivityModal
        activityId={editingId}
        onClose={() => setEditingId(null)}
        categories={categories}
        phases={phases}
        units={units}
      />
    </>
  );
}

function IndexCell({
  idx,
  unitAbbr,
}: {
  idx: EffectiveIndex;
  unitAbbr?: string;
}) {
  if (idx.status === 'waiting') {
    return <Badge variant="warning">aguardando dados</Badge>;
  }
  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-mono">
        {idx.value?.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
        {unitAbbr ? ` ${unitAbbr}/dia` : ''}
      </span>
      <Badge variant={idx.status === 'manual' ? 'neutral' : 'success'}>
        {idx.status}
      </Badge>
    </span>
  );
}

function InputsCell({
  count,
  costMode,
  directCost,
}: {
  count: number;
  costMode: 'simple' | 'composed';
  directCost: number | null;
}) {
  if (costMode === 'simple') {
    return (
      <span className="inline-flex items-center gap-2">
        <Badge variant="warning">custo direto</Badge>
        {directCost != null && (
          <span className="font-mono text-xs text-ink-muted">
            R${' '}
            {directCost.toLocaleString('pt-BR', {
              minimumFractionDigits: 2,
            })}
          </span>
        )}
      </span>
    );
  }
  if (count === 0) {
    return <Badge variant="warning">sem insumos</Badge>;
  }
  return <span className="font-mono">{count}</span>;
}
