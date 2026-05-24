'use client';

import { useMemo, useState, useTransition } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Hint } from '@/components/ui/hint';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { TBody, Table, Td, Th, THead, Tr } from '@/components/ui/table';
import type {
  Activity,
  ActivityInput,
  CostMode,
  InputGroupType,
  Material,
  Unit,
} from '@/lib/types/database';

import {
  type ActionResult,
  addInputAction,
  deleteInputAction,
  syncInputPriceAction,
  updateCostModeAction,
  updateInputAction,
} from './actions';

const GROUP_LABEL: Record<InputGroupType, string> = {
  material: 'Material',
  labor: 'Mão de obra',
  equipment: 'Equipamento',
  other: 'Outros',
};

const GROUPS: InputGroupType[] = ['material', 'labor', 'equipment', 'other'];

type AsyncAction = () => Promise<ActionResult>;

export function InsumosTab({
  activity: a,
  inputs,
  units,
  materials,
  onSaved,
}: {
  activity: Activity;
  inputs: ActivityInput[];
  units: Unit[];
  materials: Material[];
  onSaved?: () => void;
}) {
  const [mode, setMode] = useState<CostMode>(a.cost_mode);
  const [directCost, setDirectCost] = useState<string>(
    a.direct_cost?.toString() ?? '',
  );
  const [error, setError] = useState<string | null>(null);
  const [okModo, setOkModo] = useState(false);
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<string | null>(null);

  function run(action: AsyncAction, after?: () => void) {
    setError(null);
    setOkModo(false);
    startTransition(async () => {
      const r = await action();
      if (r.error) setError(r.error);
      else {
        after?.();
        onSaved?.();
      }
    });
  }

  function saveMode() {
    const dc =
      mode === 'simple' && directCost.trim() !== ''
        ? Number(directCost.replace(',', '.'))
        : null;
    if (mode === 'simple' && dc != null && !Number.isFinite(dc)) {
      setError('Custo direto inválido.');
      return;
    }
    run(
      () => updateCostModeAction(a.id, mode, dc),
      () => setOkModo(true),
    );
  }

  const totals = useMemo(() => {
    const byGroup: Record<InputGroupType, number> = {
      material: 0,
      labor: 0,
      equipment: 0,
      other: 0,
    };
    let grand = 0;
    for (const i of inputs) {
      const t = Number(i.total_cost);
      byGroup[i.group_type] = (byGroup[i.group_type] ?? 0) + t;
      grand += t;
    }
    return { byGroup, grand };
  }, [inputs]);

  // Lookup de materiais por id — para detectar preço desatualizado (AC-10.4).
  const materialById = useMemo(() => {
    const m: Record<string, Material> = {};
    for (const mat of materials) m[mat.id] = mat;
    return m;
  }, [materials]);

  return (
    <div className="space-y-5">
      <section className="rounded-xl border-2 bg-surface p-5">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="grow">
            <Label htmlFor="cost-mode">
              <Hint text="Composto: lista insumos com coeficientes — gera orçamento completo + pacote de serviço. Simplificado: você informa só o custo direto por unidade — orçamento funciona, sem composição.">
                Modo de custo
              </Hint>
            </Label>
            <Select
              id="cost-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as CostMode)}
              data-testid="cost-mode"
            >
              <option value="composed">Composto (insumos)</option>
              <option value="simple">Simplificado (custo direto)</option>
            </Select>
          </div>
          {mode === 'simple' && (
            <div>
              <Label htmlFor="direct-cost">
                Custo direto por unidade (R$)
              </Label>
              <Input
                id="direct-cost"
                value={directCost}
                onChange={(e) => setDirectCost(e.target.value)}
                placeholder="218,67"
                inputMode="decimal"
                className="font-mono w-40"
                data-testid="direct-cost"
              />
            </div>
          )}
          <Button onClick={saveMode} loading={pending}>
            Salvar modo
          </Button>
        </div>

        {mode === 'simple' && (
          <p className="mt-3">
            <Badge variant="warning">custo direto</Badge>{' '}
            <span className="text-ink-secondary text-sm">
              Modo simplificado: sem composição de materiais. Pode migrar para
              composto a qualquer momento.
            </span>
          </p>
        )}

        {okModo && (
          <p className="mt-3 text-success text-sm" role="status">
            Modo salvo.
          </p>
        )}
      </section>

      {mode === 'composed' && (
        <div className="rounded-xl border-2 overflow-x-auto">
          <Table>
            <THead>
              <Tr>
                <Th className="w-24">Código</Th>
                <Th>Descrição</Th>
                <Th className="w-32">Grupo</Th>
                <Th className="w-20">Unid.</Th>
                <Th className="w-28 text-right">Coef.</Th>
                <Th className="w-36 text-right">Custo unit.</Th>
                <Th className="w-32 text-right">Custo total</Th>
                <Th className="w-40 text-right">Ações</Th>
              </Tr>
            </THead>
            <TBody>
              {inputs.length === 0 && editing !== 'new' && (
                <Tr>
                  <Td
                    colSpan={8}
                    className="text-center text-ink-secondary py-8"
                  >
                    <Badge variant="warning">sem insumos</Badge>
                    <p className="mt-2 text-sm">
                      Adicione o primeiro insumo abaixo. Use o seletor
                      &ldquo;Vincular do banco de materiais&rdquo; para
                      preencher automaticamente.
                    </p>
                  </Td>
                </Tr>
              )}

              {inputs.map((i) => {
                // Detecção de preço desatualizado (AC-10.4).
                const linkedMat = i.material_id
                  ? materialById[i.material_id]
                  : null;
                const matCost = linkedMat ? (linkedMat.unit_cost ?? 0) : null;
                const isStale =
                  matCost !== null &&
                  Math.abs(matCost - Number(i.unit_cost)) > 0.001;

                return editing === i.id ? (
                  <InputEditRow
                    key={i.id}
                    input={i}
                    units={units}
                    materials={materials}
                    onCancel={() => setEditing(null)}
                    onSubmit={(fd) =>
                      run(
                        () => updateInputAction(fd),
                        () => setEditing(null),
                      )
                    }
                  />
                ) : (
                  <Tr key={i.id} data-testid={`input-row-${i.id}`}>
                    <Td className="font-mono text-xs">{i.code ?? '—'}</Td>
                    <Td>
                      {i.description}
                      {linkedMat && (
                        <span className="block font-mono text-xs text-ink-muted mt-0.5">
                          ↗ {linkedMat.code}
                        </span>
                      )}
                    </Td>
                    <Td>{GROUP_LABEL[i.group_type]}</Td>
                    <Td className="font-mono">{i.unit}</Td>
                    <Td className="font-mono text-right">
                      {Number(i.coefficient).toLocaleString('pt-BR', {
                        maximumFractionDigits: 4,
                      })}
                    </Td>
                    <Td className="font-mono text-right">
                      <span>
                        {Number(i.unit_cost).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                      {isStale && (
                        <Badge
                          variant="warning"
                          className="block text-center mt-0.5 text-xs"
                        >
                          desatualizado
                        </Badge>
                      )}
                    </Td>
                    <Td className="font-mono text-right">
                      {Number(i.total_cost).toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                      })}
                    </Td>
                    <Td>
                      <div className="flex gap-1 justify-end flex-wrap">
                        {isStale && (
                          <Button
                            size="sm"
                            variant="ghost"
                            title={`Sincronizar com R$ ${(matCost ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                            onClick={() =>
                              run(() => syncInputPriceAction(i.id))
                            }
                            data-testid={`sync-price-${i.id}`}
                          >
                            ↑ Sinc.
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditing(i.id)}
                        >
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            run(() => deleteInputAction(i.id, a.id))
                          }
                          aria-label={`Excluir insumo ${i.description}`}
                        >
                          ×
                        </Button>
                      </div>
                    </Td>
                  </Tr>
                );
              })}

              {editing === 'new' && (
                <InputEditRow
                  activityId={a.id}
                  units={units}
                  materials={materials}
                  onCancel={() => setEditing(null)}
                  onSubmit={(fd) =>
                    run(
                      () => addInputAction(fd),
                      () => setEditing(null),
                    )
                  }
                />
              )}

              <Tr className="bg-surface font-mono text-xs uppercase tracking-wide">
                <Td colSpan={6} className="text-right">
                  Total geral
                </Td>
                <Td className="text-right">
                  R${' '}
                  {totals.grand.toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                  })}
                </Td>
                <Td></Td>
              </Tr>
            </TBody>
          </Table>

          {editing !== 'new' && (
            <div className="p-3 border-t flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setEditing('new')}
                data-testid="add-input"
              >
                + Item
              </Button>
              <div className="font-mono text-xs text-ink-muted flex flex-wrap gap-4">
                {GROUPS.map(
                  (g) =>
                    totals.byGroup[g] > 0 && (
                      <span key={g}>
                        {GROUP_LABEL[g]}: R${' '}
                        {totals.byGroup[g].toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                    ),
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {error && <FormError>{error}</FormError>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// InputEditRow
// ---------------------------------------------------------------------------

function InputEditRow({
  input,
  activityId,
  units,
  materials,
  onCancel,
  onSubmit,
}: {
  input?: ActivityInput;
  activityId?: string;
  units: Unit[];
  materials: Material[];
  onCancel: () => void;
  onSubmit: (fd: FormData) => void;
}) {
  // Campos controlados — auto-preenchidos pelo seletor de material.
  const [materialId, setMaterialId] = useState(input?.material_id ?? '');
  const [description, setDescription] = useState(input?.description ?? '');
  const [unit, setUnit] = useState(
    input?.unit ?? units[0]?.abbreviation ?? '',
  );
  const [groupType, setGroupType] = useState<InputGroupType>(
    input?.group_type ?? 'material',
  );
  const [unitCost, setUnitCost] = useState(
    String(input?.unit_cost ?? 0),
  );

  // Lookup unidade por id (para auto-preencher unidade ao vincular material).
  const unitById = useMemo(() => {
    const m: Record<string, Unit> = {};
    for (const u of units) m[u.id] = u;
    return m;
  }, [units]);

  function handleMaterialChange(matId: string) {
    setMaterialId(matId);
    if (!matId) return;
    const mat = materials.find((m) => m.id === matId);
    if (!mat) return;
    // Snapshot: copia campos do material (AC-10.1).
    setDescription(mat.description);
    if (mat.unit_id) {
      const u = unitById[mat.unit_id];
      if (u) setUnit(u.abbreviation);
    }
    setGroupType('material'); // group_type padrão para insumos do banco
    setUnitCost(String(mat.unit_cost ?? 0));
  }

  const key = input?.id ?? 'new';

  return (
    <Tr>
      <Td colSpan={8} className="bg-surface p-0">
        <form action={onSubmit} className="p-3 space-y-3">
          <input
            type="hidden"
            name="activity_id"
            value={input?.activity_id ?? activityId ?? ''}
          />
          {input && <input type="hidden" name="id" value={input.id} />}
          <input type="hidden" name="material_id" value={materialId} />

          {/* Seletor de material (opcional) */}
          <div>
            <Label htmlFor={`mat-${key}`} className="text-xs">
              Vincular do banco de materiais{' '}
              <span className="text-ink-muted font-normal">(opcional)</span>
            </Label>
            <Select
              id={`mat-${key}`}
              value={materialId}
              onChange={(e) => handleMaterialChange(e.target.value)}
              className="h-9 text-sm"
            >
              <option value="">— sem vínculo —</option>
              {materials
                .filter((m) => m.active)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code} · {m.description}
                  </option>
                ))}
            </Select>
          </div>

          {/* Campos principais */}
          <div className="grid sm:grid-cols-9 gap-2 items-end">
            <div className="sm:col-span-1">
              <Label htmlFor={`code-${key}`} className="text-xs">
                Código
              </Label>
              <Input
                id={`code-${key}`}
                name="code"
                defaultValue={input?.code ?? ''}
                className="h-9 font-mono text-sm"
              />
            </div>
            <div className="sm:col-span-3">
              <Label htmlFor={`desc-${key}`} className="text-xs">
                Descrição *
              </Label>
              <Input
                id={`desc-${key}`}
                name="description"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div>
              <Label htmlFor={`group-${key}`} className="text-xs">
                Grupo *
              </Label>
              <Select
                id={`group-${key}`}
                name="group_type"
                required
                value={groupType}
                onChange={(e) =>
                  setGroupType(e.target.value as InputGroupType)
                }
                className="h-9 text-sm"
              >
                {GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {GROUP_LABEL[g]}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor={`unit-${key}`} className="text-xs">
                Unid *
              </Label>
              <Select
                id={`unit-${key}`}
                name="unit"
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="h-9 text-sm font-mono"
              >
                {units.map((u) => (
                  <option key={u.id} value={u.abbreviation}>
                    {u.abbreviation}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor={`coef-${key}`} className="text-xs">
                Coef
              </Label>
              <Input
                id={`coef-${key}`}
                name="coefficient"
                type="number"
                step="0.0001"
                min={0}
                defaultValue={input?.coefficient ?? 0}
                className="h-9 font-mono text-sm text-right"
              />
            </div>
            <div>
              <Label htmlFor={`cost-${key}`} className="text-xs">
                Custo unit
              </Label>
              <Input
                id={`cost-${key}`}
                name="unit_cost"
                type="number"
                step="0.01"
                min={0}
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                className="h-9 font-mono text-sm text-right"
              />
            </div>
            <div className="sm:col-span-1 flex gap-1 justify-end">
              <Button type="submit" size="sm">
                Salvar
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={onCancel}
              >
                Cancelar
              </Button>
            </div>
          </div>
        </form>
      </Td>
    </Tr>
  );
}
