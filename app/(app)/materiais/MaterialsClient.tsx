'use client';

import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Drawer } from '@/components/ui/drawer';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { MultiSelect } from '@/components/ui/multi-select';
import { Select } from '@/components/ui/select';
import { TBody, Table, Td, Th, THead, Tr } from '@/components/ui/table';
import { Toggle } from '@/components/ui/toggle';
import type { Material, MaterialGroup, Unit } from '@/lib/types/database';

import {
  type ActionResult,
  deleteMaterialAction,
  duplicateMaterialAction,
  toggleMaterialActiveAction,
} from './actions';
import { ImportModal } from './ImportModal';
import { PriceUpdateModal } from './PriceUpdateModal';

export type ActivitySummary = {
  id: string;
  code: string;
  name: string;
  phases: { name: string; color: string | null }[];
};

type StatusFilter = 'all' | 'active' | 'inactive';
type PriceFilter = 'all' | 'with' | 'without';
type AsyncAction = () => Promise<ActionResult>;

export function MaterialsClient({
  materials,
  groups,
  units,
  usageByMaterial,
  activitiesByMaterial,
}: {
  materials: Material[];
  groups: MaterialGroup[];
  units: Unit[];
  usageByMaterial: Record<string, number>;
  activitiesByMaterial: Record<string, ActivitySummary[]>;
}) {
  const [search, setSearch] = useState('');
  const [groupIds, setGroupIds] = useState<string[]>([]);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [price, setPrice] = useState<PriceFilter>('all');

  const [deleting, setDeleting] = useState<Material | null>(null);
  const [usedInPanel, setUsedInPanel] = useState<Material | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [priceUpdateOpen, setPriceUpdateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: AsyncAction) {
    setError(null);
    startTransition(async () => {
      const r = await action();
      if (r.error) setError(r.error);
    });
  }

  const groupById = useMemo(() => {
    const m: Record<string, MaterialGroup> = {};
    for (const g of groups) m[g.id] = g;
    return m;
  }, [groups]);

  const unitById = useMemo(() => {
    const m: Record<string, Unit> = {};
    for (const u of units) m[u.id] = u;
    return m;
  }, [units]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return materials.filter((m) => {
      if (status === 'active' && !m.active) return false;
      if (status === 'inactive' && m.active) return false;

      const hasPrice = m.unit_cost != null && m.unit_cost > 0;
      if (price === 'with' && !hasPrice) return false;
      if (price === 'without' && hasPrice) return false;

      if (term) {
        const hit =
          m.code.toLowerCase().includes(term) ||
          m.description.toLowerCase().includes(term);
        if (!hit) return false;
      }

      if (groupIds.length > 0) {
        if (!m.group_id || !groupIds.includes(m.group_id)) return false;
      }

      return true;
    });
  }, [materials, search, groupIds, status, price]);

  const deletingUsage = deleting ? (usageByMaterial[deleting.id] ?? 0) : 0;
  const canDelete = deletingUsage === 0;

  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2 justify-end">
        <Button
          variant="ghost"
          onClick={() => setPriceUpdateOpen(true)}
          data-testid="price-update-button"
        >
          Atualizar preços
        </Button>
        <Button
          variant="ghost"
          onClick={() => setImportOpen(true)}
          data-testid="import-materials-button"
        >
          Importar CSV
        </Button>
        <Link href="/materiais/novo">
          <Button data-testid="new-material-button">+ Novo material</Button>
        </Link>
      </div>

      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="md:col-span-2">
            <Label htmlFor="search">Buscar</Label>
            <Input
              id="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Código ou descrição…"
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
              <option value="all">Todos</option>
              <option value="active">Ativos</option>
              <option value="inactive">Inativos</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="price">Preço</Label>
            <Select
              id="price"
              value={price}
              onChange={(e) => setPrice(e.target.value as PriceFilter)}
              data-testid="filter-price"
            >
              <option value="all">Todos</option>
              <option value="with">Com preço</option>
              <option value="without">Sem preço</option>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label>Grupo</Label>
            <MultiSelect
              options={groups.map((g) => ({ value: g.id, label: g.name }))}
              value={groupIds}
              onChange={setGroupIds}
              placeholder="Qualquer"
            />
          </div>
        </div>
      </Card>

      {error && <FormError className="mb-2">{error}</FormError>}

      <Card className="p-0 overflow-x-auto">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-ink-secondary">
            {materials.length === 0
              ? 'Nenhum material ainda. Crie o primeiro em "+ Novo material".'
              : 'Nenhum material bate com os filtros.'}
          </p>
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th className="w-28">Código</Th>
                <Th>Descrição</Th>
                <Th>Grupo</Th>
                <Th className="w-20">Unidade</Th>
                <Th>Custo</Th>
                <Th>Usado em</Th>
                <Th className="w-20">Status</Th>
                <Th className="w-44 text-right">Ações</Th>
              </Tr>
            </THead>
            <TBody>
              {filtered.map((m) => {
                const group = m.group_id ? groupById[m.group_id] : null;
                const unit = m.unit_id ? unitById[m.unit_id] : null;
                const usage = usageByMaterial[m.id] ?? 0;
                return (
                  <Tr key={m.id} data-testid={`material-row-${m.id}`}>
                    <Td className="font-mono">{m.code}</Td>
                    <Td>
                      <Link
                        href={`/materiais/${m.id}`}
                        className="text-primary hover:underline"
                      >
                        {m.description}
                      </Link>
                    </Td>
                    <Td>
                      {group ? (
                        <Badge variant="info">{group.name}</Badge>
                      ) : (
                        '—'
                      )}
                    </Td>
                    <Td className="font-mono">{unit?.abbreviation ?? '—'}</Td>
                    <Td>
                      <CostCell unitCost={m.unit_cost} />
                    </Td>
                    <Td>
                      {usage > 0 ? (
                        <button
                          type="button"
                          className="font-mono text-primary hover:underline cursor-pointer"
                          onClick={() => setUsedInPanel(m)}
                          data-testid={`usage-btn-${m.id}`}
                        >
                          {usage}
                        </button>
                      ) : (
                        <span className="font-mono text-ink-muted">—</span>
                      )}
                    </Td>
                    <Td>
                      <Toggle
                        checked={m.active}
                        onCheckedChange={(v) =>
                          run(() => toggleMaterialActiveAction(m.id, v))
                        }
                        size="sm"
                        label={m.active ? 'Ativo' : 'Inativo'}
                      />
                    </Td>
                    <Td>
                      <div className="flex gap-1 justify-end">
                        <Link href={`/materiais/${m.id}`}>
                          <Button size="sm" variant="ghost">
                            Editar
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            run(() => duplicateMaterialAction(m.id))
                          }
                          disabled={pending}
                        >
                          Duplicar
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleting(m)}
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
        {filtered.length} de {materials.length}{' '}
        {materials.length === 1 ? 'material' : 'materiais'}
      </p>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir material?"
        description={
          deleting
            ? canDelete
              ? `"${deleting.description}" (${deleting.code}) não está em uso. Esta ação é definitiva.`
              : `"${deleting.description}" está em uso em ${deletingUsage} atividade(s). Desative-o em vez de excluir.`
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
            disabled={!canDelete}
            onClick={() => {
              if (!deleting) return;
              const id = deleting.id;
              setDeleting(null);
              run(() => deleteMaterialAction(id));
            }}
          >
            Excluir
          </Button>
        </div>
      </Modal>

      <Drawer
        open={!!usedInPanel}
        onClose={() => setUsedInPanel(null)}
        title={
          usedInPanel
            ? `Atividades com "${usedInPanel.description}"`
            : undefined
        }
      >
        {usedInPanel && (
          <UsadoEmList
            material={usedInPanel}
            activities={activitiesByMaterial[usedInPanel.id] ?? []}
          />
        )}
      </Drawer>

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        materials={materials}
        units={units}
      />

      <PriceUpdateModal
        open={priceUpdateOpen}
        onClose={() => setPriceUpdateOpen(false)}
        materials={materials}
      />
    </>
  );
}

function UsadoEmList({
  material,
  activities,
}: {
  material: Material;
  activities: ActivitySummary[];
}) {
  if (activities.length === 0) {
    return (
      <p className="font-sans text-sm text-ink-secondary">
        Nenhuma atividade vincula este material.
      </p>
    );
  }

  return (
    <div>
      <p className="font-mono text-xs text-ink-muted mb-4">
        {material.code} · {activities.length}{' '}
        {activities.length === 1 ? 'atividade' : 'atividades'}
      </p>
      <ul className="space-y-4" data-testid="used-in-list">
        {activities.map((a) => (
          <li key={a.id} className="border-b border-DEFAULT pb-4 last:border-0 last:pb-0">
            <Link
              href={`/atividades/${a.id}`}
              className="font-mono text-sm text-primary hover:underline"
            >
              {a.code}
            </Link>
            <p className="font-sans text-ink mt-0.5">{a.name}</p>
            {a.phases.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1.5">
                {a.phases.map((p) => (
                  <Badge
                    key={p.name}
                    variant="info"
                    style={
                      p.color
                        ? { backgroundColor: p.color + '22', color: p.color }
                        : undefined
                    }
                  >
                    {p.name}
                  </Badge>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function CostCell({ unitCost }: { unitCost: number | null }) {
  if (unitCost == null || unitCost === 0) {
    return <Badge variant="warning">Sem preço</Badge>;
  }
  return (
    <span className="font-mono">
      R${' '}
      {unitCost.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}
    </span>
  );
}
