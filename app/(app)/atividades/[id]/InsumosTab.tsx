'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';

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
  MaterialForPicker,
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

// ---------------------------------------------------------------------------
// Constantes de grupo
// ---------------------------------------------------------------------------

const GROUP_LABEL: Record<InputGroupType, string> = {
  material: 'Material',
  labor: 'Mão de Obra',
  equipment: 'Equipamento',
  other: 'Outros',
};

const GROUP_COLOR: Record<InputGroupType, string> = {
  material: 'bg-blue-50 text-blue-700 border-blue-200',
  labor: 'bg-amber-50 text-amber-700 border-amber-200',
  equipment: 'bg-purple-50 text-purple-700 border-purple-200',
  other: 'bg-gray-50 text-gray-600 border-gray-200',
};

const GROUPS: InputGroupType[] = ['material', 'labor', 'equipment', 'other'];

type AsyncAction = () => Promise<ActionResult>;

// ---------------------------------------------------------------------------
// InsumosTab
// ---------------------------------------------------------------------------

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
  materials: MaterialForPicker[];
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

  // Totais por grupo e geral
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

  // Lookup de materiais por id — detecta preço desatualizado (AC-10.4).
  const materialById = useMemo(() => {
    const m: Record<string, MaterialForPicker> = {};
    for (const mat of materials) m[mat.id] = mat;
    return m;
  }, [materials]);

  const fmt = (v: number) =>
    v.toLocaleString('pt-BR', { minimumFractionDigits: 2 });

  return (
    <div className="space-y-5">
      {/* ------------------------------------------------------------------ */}
      {/* Modo de custo                                                        */}
      {/* ------------------------------------------------------------------ */}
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

      {/* ------------------------------------------------------------------ */}
      {/* Tabela de insumos (modo composto)                                   */}
      {/* ------------------------------------------------------------------ */}
      {mode === 'composed' && (
        <>
          <div className="rounded-xl border-2 overflow-x-auto">
            <Table>
              <THead>
                <Tr>
                  <Th className="w-24">Código</Th>
                  <Th>Descrição</Th>
                  <Th className="w-36">Grupo</Th>
                  <Th className="w-16">Unid.</Th>
                  <Th className="w-28 text-right">Coeficiente</Th>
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
                      className="text-center text-ink-secondary py-10"
                    >
                      <Badge variant="warning">sem insumos</Badge>
                      <p className="mt-2 text-sm">
                        Clique em{' '}
                        <span className="font-medium">+ Insumo</span> para
                        vincular materiais do banco ou cadastrar manualmente.
                      </p>
                    </Td>
                  </Tr>
                )}

                {inputs.map((i) => {
                  const linkedMat = i.material_id
                    ? materialById[i.material_id]
                    : null;
                  const matCost = linkedMat
                    ? (linkedMat.unit_cost ?? null)
                    : null;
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
                        <span className="block">{i.description}</span>
                        {linkedMat && (
                          <span className="font-mono text-xs text-ink-muted">
                            ↗ {linkedMat.code}
                          </span>
                        )}
                      </Td>
                      <Td>
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium border ${GROUP_COLOR[i.group_type]}`}
                        >
                          {GROUP_LABEL[i.group_type]}
                        </span>
                      </Td>
                      <Td className="font-mono text-sm">{i.unit}</Td>
                      <Td className="font-mono text-right">
                        {Number(i.coefficient).toLocaleString('pt-BR', {
                          minimumFractionDigits: 4,
                          maximumFractionDigits: 4,
                        })}
                      </Td>
                      <Td className="font-mono text-right">
                        <span>
                          R${' '}
                          {fmt(Number(i.unit_cost))}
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
                      <Td className="font-mono text-right font-medium">
                        R$ {fmt(Number(i.total_cost))}
                      </Td>
                      <Td>
                        <div className="flex gap-1 justify-end flex-wrap">
                          {isStale && (
                            <Button
                              size="sm"
                              variant="ghost"
                              title={`Sincronizar com R$ ${fmt(matCost ?? 0)}`}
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
              </TBody>
            </Table>

            {/* Botão + Insumo */}
            {editing !== 'new' && (
              <div className="p-3 border-t">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditing('new')}
                  data-testid="add-input"
                >
                  + Insumo
                </Button>
              </div>
            )}
          </div>

          {/* -------------------------------------------------------------- */}
          {/* Custos Unitários — sempre mostra os 4 grupos                     */}
          {/* -------------------------------------------------------------- */}
          <div className="rounded-xl border-2 bg-surface p-4">
            <p className="text-xs font-medium text-ink-muted uppercase tracking-wide mb-3">
              Custos Unitários
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {GROUPS.map((g) => (
                <div key={g} className="space-y-1">
                  <p className="text-xs text-ink-muted">{GROUP_LABEL[g]}</p>
                  <p className="font-mono text-sm font-medium text-ink">
                    R$ {fmt(totals.byGroup[g])}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t flex justify-between items-center">
              <span className="text-xs font-medium text-ink-muted uppercase tracking-wide">
                Custo Unitário Total
              </span>
              <span className="font-mono text-lg font-semibold text-ink">
                R$ {fmt(totals.grand)}
              </span>
            </div>
          </div>
        </>
      )}

      {error && <FormError>{error}</FormError>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// InputEditRow — formulário de adição/edição com seletor inteligente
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
  materials: MaterialForPicker[];
  onCancel: () => void;
  onSubmit: (fd: FormData) => void;
}) {
  // Campos controlados — auto-preenchidos pelo seletor de material.
  const [materialId, setMaterialId] = useState(input?.material_id ?? '');
  const [code, setCode] = useState(input?.code ?? '');
  const [description, setDescription] = useState(input?.description ?? '');
  const [unit, setUnit] = useState(
    input?.unit ?? units[0]?.abbreviation ?? '',
  );
  const [groupType, setGroupType] = useState<InputGroupType>(
    input?.group_type ?? 'material',
  );
  const [unitCost, setUnitCost] = useState(
    input?.unit_cost != null ? String(input.unit_cost) : '0',
  );
  const [coef, setCoef] = useState(
    input?.coefficient != null ? String(input.coefficient) : '1',
  );

  // Preview do custo total em tempo real.
  const previewTotal = useMemo(() => {
    const c = Number(coef.replace(',', '.'));
    const u = Number(unitCost.replace(',', '.'));
    if (!Number.isFinite(c) || !Number.isFinite(u)) return 0;
    return c * u;
  }, [coef, unitCost]);

  function handleMaterialSelect(mat: MaterialForPicker) {
    setMaterialId(mat.id);
    setCode(mat.code);
    setDescription(mat.description);
    setGroupType(mat.group_input_type);
    if (mat.unit_abbreviation) setUnit(mat.unit_abbreviation);
    setUnitCost(mat.unit_cost != null ? String(mat.unit_cost) : '0');
  }

  function clearMaterial() {
    setMaterialId('');
  }

  const key = input?.id ?? 'new';
  const fmt = (v: number) =>
    v.toLocaleString('pt-BR', { minimumFractionDigits: 2 });

  const selectedMat = materialId
    ? materials.find((m) => m.id === materialId)
    : null;

  return (
    <Tr>
      <Td colSpan={8} className="bg-surface p-0">
        <form action={onSubmit} className="p-4 space-y-4">
          {/* Hidden fields */}
          <input
            type="hidden"
            name="activity_id"
            value={input?.activity_id ?? activityId ?? ''}
          />
          {input && <input type="hidden" name="id" value={input.id} />}
          <input type="hidden" name="material_id" value={materialId} />
          <input type="hidden" name="code" value={code} />
          <input type="hidden" name="description" value={description} />
          <input type="hidden" name="group_type" value={groupType} />
          <input type="hidden" name="unit" value={unit} />
          <input type="hidden" name="unit_cost" value={unitCost} />
          <input type="hidden" name="coefficient" value={coef} />

          {/* ---------------------------------------------------------------- */}
          {/* Seletor de material do banco                                      */}
          {/* ---------------------------------------------------------------- */}
          <div>
            <Label className="text-xs mb-1 block">
              {selectedMat
                ? 'Material vinculado'
                : 'Buscar no banco de materiais'}
              <span className="text-ink-muted font-normal ml-1">(opcional — ou preencha manualmente abaixo)</span>
            </Label>

            {selectedMat ? (
              /* Material já selecionado — card resumo */
              <div className="flex items-center gap-3 rounded-lg border-2 border-primary/30 bg-primary/5 px-3 py-2">
                <div className="font-mono text-xs text-ink-muted w-16 shrink-0">
                  {selectedMat.code}
                </div>
                <div className="grow">
                  <p className="text-sm font-medium text-ink">
                    {selectedMat.description}
                  </p>
                  <p className="text-xs text-ink-muted flex gap-2">
                    {selectedMat.group_name && (
                      <span
                        className={`inline-block px-1.5 py-0 rounded-full border text-xs ${GROUP_COLOR[selectedMat.group_input_type]}`}
                      >
                        {selectedMat.group_name}
                      </span>
                    )}
                    {selectedMat.unit_abbreviation && (
                      <span>{selectedMat.unit_abbreviation}</span>
                    )}
                    {selectedMat.unit_cost != null ? (
                      <span>R$ {fmt(selectedMat.unit_cost)}/un</span>
                    ) : (
                      <Badge variant="warning" className="text-xs">
                        sem preço
                      </Badge>
                    )}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={clearMaterial}
                  className="shrink-0 text-ink-muted"
                >
                  × trocar
                </Button>
              </div>
            ) : (
              /* Combobox de busca */
              <MaterialCombobox
                materials={materials}
                onSelect={handleMaterialSelect}
              />
            )}
          </div>

          {/* ---------------------------------------------------------------- */}
          {/* Campos editáveis — preenchidos pelo material OU manualmente       */}
          {/* ---------------------------------------------------------------- */}
          <div className="grid sm:grid-cols-12 gap-3 items-end">
            {/* Descrição — exibe se não veio de material */}
            {!selectedMat && (
              <div className="sm:col-span-4">
                <Label htmlFor={`desc-${key}`} className="text-xs">
                  Descrição *
                </Label>
                <Input
                  id={`desc-${key}`}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required={!materialId}
                  placeholder="Ex: ARGAMASSA AC3 – 30KG"
                  className="h-9 text-sm"
                />
              </div>
            )}

            {/* Grupo */}
            <div className={selectedMat ? 'sm:col-span-3' : 'sm:col-span-2'}>
              <Label htmlFor={`group-${key}`} className="text-xs">
                Grupo *
              </Label>
              <Select
                id={`group-${key}`}
                value={groupType}
                onChange={(e) => setGroupType(e.target.value as InputGroupType)}
                className="h-9 text-sm"
              >
                {GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {GROUP_LABEL[g]}
                  </option>
                ))}
              </Select>
            </div>

            {/* Unidade */}
            <div className="sm:col-span-2">
              <Label htmlFor={`unit-${key}`} className="text-xs">
                Unidade *
              </Label>
              <Select
                id={`unit-${key}`}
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

            {/* Coeficiente */}
            <div className="sm:col-span-2">
              <Label htmlFor={`coef-${key}`} className="text-xs">
                Coeficiente
              </Label>
              <Input
                id={`coef-${key}`}
                value={coef}
                onChange={(e) => setCoef(e.target.value)}
                inputMode="decimal"
                placeholder="1,0000"
                className="h-9 font-mono text-sm text-right"
              />
            </div>

            {/* Custo unitário */}
            <div className="sm:col-span-2">
              <Label htmlFor={`cost-${key}`} className="text-xs">
                Custo unit. (R$)
              </Label>
              <Input
                id={`cost-${key}`}
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                inputMode="decimal"
                placeholder="0,00"
                className="h-9 font-mono text-sm text-right"
              />
            </div>

            {/* Total preview */}
            <div className="sm:col-span-2">
              <p className="text-xs text-ink-muted mb-1">Total</p>
              <p className="h-9 flex items-center justify-end font-mono text-sm font-semibold text-ink">
                R$ {previewTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>

            {/* Botões */}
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
                ×
              </Button>
            </div>
          </div>
        </form>
      </Td>
    </Tr>
  );
}

// ---------------------------------------------------------------------------
// MaterialCombobox — busca por código ou descrição com dropdown flutuante
// ---------------------------------------------------------------------------

function MaterialCombobox({
  materials,
  onSelect,
}: {
  materials: MaterialForPicker[];
  onSelect: (mat: MaterialForPicker) => void;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Filtra materiais pelo query
  const matches = useMemo(() => {
    if (!query.trim()) return materials.slice(0, 8);
    const q = query.toLowerCase();
    return materials
      .filter(
        (m) =>
          m.code.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q),
      )
      .slice(0, 10);
  }, [query, materials]);

  // Fecha o dropdown ao clicar fora
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  function handleSelect(mat: MaterialForPicker) {
    onSelect(mat);
    setQuery('');
    setOpen(false);
  }

  return (
    <div ref={wrapRef} className="relative">
      <Input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder={
          materials.length === 0
            ? 'Nenhum material cadastrado — cadastre em /materiais'
            : 'Buscar por código ou descrição…'
        }
        disabled={materials.length === 0}
        className="h-9 text-sm"
        autoComplete="off"
      />

      {open && materials.length > 0 && (
        <div className="absolute z-50 left-0 right-0 top-full mt-1 rounded-lg border-2 bg-white shadow-lg max-h-64 overflow-y-auto">
          {matches.length === 0 ? (
            <p className="px-3 py-4 text-sm text-ink-muted text-center">
              Nenhum resultado para &ldquo;{query}&rdquo;
            </p>
          ) : (
            <ul>
              {matches.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    className="w-full text-left px-3 py-2.5 hover:bg-surface flex items-start gap-3 border-b last:border-b-0"
                    onClick={() => handleSelect(m)}
                  >
                    {/* Código */}
                    <span className="font-mono text-xs text-ink-muted w-16 shrink-0 pt-0.5">
                      {m.code}
                    </span>

                    {/* Descrição + grupo + unidade */}
                    <span className="grow">
                      <span className="block text-sm text-ink">{m.description}</span>
                      <span className="flex gap-2 mt-0.5 flex-wrap">
                        {m.group_name && (
                          <span
                            className={`inline-block px-1.5 rounded-full border text-xs ${GROUP_COLOR[m.group_input_type]}`}
                          >
                            {m.group_name}
                          </span>
                        )}
                        {m.unit_abbreviation && (
                          <span className="text-xs text-ink-muted font-mono">
                            {m.unit_abbreviation}
                          </span>
                        )}
                      </span>
                    </span>

                    {/* Custo unitário */}
                    <span className="shrink-0 font-mono text-sm text-ink-secondary pt-0.5">
                      {m.unit_cost != null ? (
                        `R$ ${m.unit_cost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                      ) : (
                        <Badge variant="warning" className="text-xs">
                          sem preço
                        </Badge>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
