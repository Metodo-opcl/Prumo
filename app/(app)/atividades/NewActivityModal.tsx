'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from 'react';

import {
  QuickCreateCategory,
  QuickCreatePhase,
  QuickCreateUnit,
} from '@/components/app/quick-create';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { MultiSelect } from '@/components/ui/multi-select';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Toggle } from '@/components/ui/toggle';
import type {
  ActivityCategory,
  InputGroupType,
  MaterialForPicker,
  Phase,
  Unit,
} from '@/lib/types/database';

import { getMaterialsForPickerAction } from './actions';
import {
  type DraftInput,
  createActivityWithInputsAction,
} from './nova/actions';

const CREATE_NEW = '__create_new__';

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

// ---------------------------------------------------------------------------
// NewActivityModal — formulário completo em uma única janela
// ---------------------------------------------------------------------------

export function NewActivityModal({
  open,
  onClose,
  categories: initialCategories,
  phases: initialPhases,
  units: initialUnits,
}: {
  open: boolean;
  onClose: () => void;
  categories: ActivityCategory[];
  phases: Phase[];
  units: Unit[];
}) {
  // ── listas locais (quick-add pode expandir) ─────────────────────────────
  const [units, setUnits] = useState(initialUnits);
  const [categories, setCategories] = useState(initialCategories);
  const [phases, setPhases] = useState(initialPhases);

  // ── campos básicos ───────────────────────────────────────────────────────
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [unitId, setUnitId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [phaseIds, setPhaseIds] = useState<string[]>([]);
  const [alertEnabled, setAlertEnabled] = useState(true);
  const [alertDays, setAlertDays] = useState(2);
  const [active, setActive] = useState(true);

  // ── quick-create modals ─────────────────────────────────────────────────
  const [unitModalOpen, setUnitModalOpen] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [phaseModalOpen, setPhaseModalOpen] = useState(false);

  // ── materiais (carregados ao abrir o modal) ──────────────────────────────
  const [materials, setMaterials] = useState<MaterialForPicker[]>([]);
  const [matsLoading, setMatsLoading] = useState(false);

  // ── insumos rascunho (local, não salvos até Criar) ───────────────────────
  const [draftInputs, setDraftInputs] = useState<(DraftInput & { _id: string })[]>([]);

  // ── formulário de adicionar insumo ───────────────────────────────────────
  const [draftMatId, setDraftMatId] = useState('');
  const [draftCode, setDraftCode] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [draftGroup, setDraftGroup] = useState<InputGroupType>('material');
  const [draftUnit, setDraftUnit] = useState('');
  const [draftCoef, setDraftCoef] = useState('1');
  const [draftCost, setDraftCost] = useState('0');

  // ── async ────────────────────────────────────────────────────────────────
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  // ── carrega materiais ao abrir ───────────────────────────────────────────
  useEffect(() => {
    if (!open) return;
    if (materials.length > 0) return; // já carregados
    setMatsLoading(true);
    getMaterialsForPickerAction()
      .then((mats) => setMaterials(mats))
      .finally(() => setMatsLoading(false));
  }, [open, materials.length]);

  // ── helpers ───────────────────────────────────────────────────────────────
  function resetForm() {
    setName('');
    setDescription('');
    setUnitId('');
    setCategoryId('');
    setPhaseIds([]);
    setAlertEnabled(true);
    setAlertDays(2);
    setActive(true);
    setDraftInputs([]);
    resetDraftForm();
    setError(null);
    setFieldErr({});
  }

  function resetDraftForm() {
    setDraftMatId('');
    setDraftCode('');
    setDraftDesc('');
    setDraftGroup('material');
    setDraftUnit(units[0]?.abbreviation ?? '');
    setDraftCoef('1');
    setDraftCost('0');
  }

  function close() {
    resetForm();
    onClose();
  }

  function handleUnitChange(v: string) {
    if (v === CREATE_NEW) return setUnitModalOpen(true);
    setUnitId(v);
  }
  function handleCategoryChange(v: string) {
    if (v === CREATE_NEW) return setCatModalOpen(true);
    setCategoryId(v);
  }

  // ── seleção de material do banco ─────────────────────────────────────────
  function handleMaterialSelect(mat: MaterialForPicker) {
    setDraftMatId(mat.id);
    setDraftCode(mat.code);
    setDraftDesc(mat.description);
    setDraftGroup(mat.group_input_type);
    if (mat.unit_abbreviation) setDraftUnit(mat.unit_abbreviation);
    setDraftCost(mat.unit_cost != null ? String(mat.unit_cost) : '0');
  }

  // ── adicionar insumo ao rascunho ─────────────────────────────────────────
  function addDraftInput() {
    const desc = draftDesc.trim();
    if (!desc) return;
    const coef = Number(draftCoef.replace(',', '.'));
    const cost = Number(draftCost.replace(',', '.'));
    if (!Number.isFinite(coef) || !Number.isFinite(cost)) return;

    setDraftInputs((prev) => [
      ...prev,
      {
        _id: crypto.randomUUID(),
        material_id: draftMatId || null,
        code: draftCode || null,
        description: desc,
        group_type: draftGroup,
        unit: draftUnit || (units[0]?.abbreviation ?? 'm²'),
        coefficient: coef,
        unit_cost: cost,
      },
    ]);
    resetDraftForm();
  }

  function removeDraftInput(id: string) {
    setDraftInputs((prev) => prev.filter((i) => i._id !== id));
  }

  // ── breakdown de custos (calculado localmente) ───────────────────────────
  const totals = useMemo(() => {
    const byGroup: Record<InputGroupType, number> = {
      material: 0,
      labor: 0,
      equipment: 0,
      other: 0,
    };
    let grand = 0;
    for (const i of draftInputs) {
      const t = i.coefficient * i.unit_cost;
      byGroup[i.group_type] = (byGroup[i.group_type] ?? 0) + t;
      grand += t;
    }
    return { byGroup, grand };
  }, [draftInputs]);

  const fmt = (v: number) =>
    v.toLocaleString('pt-BR', { minimumFractionDigits: 2 });

  // ── submeter: cria atividade + insumos de uma vez ─────────────────────────
  function save() {
    setError(null);
    setFieldErr({});
    startTransition(async () => {
      const r = await createActivityWithInputsAction({
        name,
        description: description || undefined,
        unit_id: unitId,
        category_id: categoryId,
        phase_ids: phaseIds,
        alert_enabled: alertEnabled,
        alert_days: alertDays,
        active,
        inputs: draftInputs.map(({ _id: _unused, code, ...rest }) => ({
          ...rest,
          code: code ?? undefined,
        })),
      });
      if (r.ok) {
        resetForm();
        onClose();
      } else {
        if (r.error) setError(r.error);
        if (r.fieldErrors) setFieldErr(r.fieldErrors);
      }
    });
  }

  // Material selecionado no rascunho
  const selectedMat = draftMatId
    ? materials.find((m) => m.id === draftMatId) ?? null
    : null;

  const previewTotal = useMemo(() => {
    const c = Number(draftCoef.replace(',', '.'));
    const u = Number(draftCost.replace(',', '.'));
    if (!Number.isFinite(c) || !Number.isFinite(u)) return 0;
    return c * u;
  }, [draftCoef, draftCost]);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <>
      <Modal open={open} onClose={close} title="Nova atividade" size="xl">
        <div className="space-y-5">

          {/* ── Dados básicos ─────────────────────────────────────────────── */}
          <Field
            label="Nome"
            description="Nome curto da atividade que sua equipe executa para medir produtividade."
            htmlFor="modal-name"
          >
            <Input
              id="modal-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Alvenaria de bloco cerâmico 14cm"
              error={!!fieldErr.name}
              autoFocus
            />
            <FormError>{fieldErr.name}</FormError>
            <p className="font-sans text-xs text-ink-muted mt-1.5">
              Código gerado automático das iniciais (ex.:{' '}
              <span className="font-mono">ABC-001</span>).
            </p>
          </Field>

          <Field label="Descrição" htmlFor="modal-desc">
            <Textarea
              id="modal-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalhes opcionais — aparece no PDF do pacote de serviço."
              rows={2}
            />
          </Field>

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Unidade" htmlFor="modal-unit">
              <Select
                id="modal-unit"
                value={unitId}
                onChange={(e) => handleUnitChange(e.target.value)}
                error={!!fieldErr.unit_id}
              >
                <option value="" disabled>
                  Selecione…
                </option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.abbreviation} — {u.name}
                  </option>
                ))}
                <option value={CREATE_NEW}>+ Criar nova…</option>
              </Select>
              <FormError>{fieldErr.unit_id}</FormError>
            </Field>

            <Field label="Categoria" htmlFor="modal-cat">
              <Select
                id="modal-cat"
                value={categoryId}
                onChange={(e) => handleCategoryChange(e.target.value)}
                error={!!fieldErr.category_id}
              >
                <option value="" disabled>
                  Selecione…
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                <option value={CREATE_NEW}>+ Criar nova…</option>
              </Select>
              <FormError>{fieldErr.category_id}</FormError>
            </Field>
          </div>

          <Field label="Fases vinculadas">
            <MultiSelect
              options={phases.map((p) => ({ value: p.id, label: p.name }))}
              value={phaseIds}
              onChange={setPhaseIds}
              placeholder="Nenhuma — você pode vincular depois"
              footer={
                <button
                  type="button"
                  onClick={() => setPhaseModalOpen(true)}
                  className="block w-full text-left px-3 py-2 text-sm text-primary hover:bg-surface"
                >
                  + Nova fase
                </button>
              }
            />
          </Field>

          {/* ── Separador: Composição ──────────────────────────────────────── */}
          <div className="border-t pt-5">
            <div className="flex items-center gap-2 mb-4">
              <p className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                Composição de insumos
              </p>
              <span className="text-xs text-ink-muted font-normal">
                — materiais, mão de obra e equipamentos (opcional)
              </span>
            </div>

            {/* Lista de insumos adicionados */}
            {draftInputs.length > 0 && (
              <div className="mb-3 rounded-xl border-2 overflow-hidden">
                {draftInputs.map((i, idx) => (
                  <div
                    key={i._id}
                    className={`flex items-center gap-3 px-3 py-2.5 ${
                      idx < draftInputs.length - 1 ? 'border-b' : ''
                    }`}
                  >
                    {/* Grupo badge */}
                    <span
                      className={`shrink-0 text-xs px-2 py-0.5 rounded-full border font-medium ${GROUP_COLOR[i.group_type]}`}
                    >
                      {GROUP_LABEL[i.group_type]}
                    </span>

                    {/* Código + descrição */}
                    <span className="grow min-w-0">
                      <span className="block text-sm text-ink truncate">
                        {i.description}
                      </span>
                      {i.code && (
                        <span className="font-mono text-xs text-ink-muted">
                          {i.code}
                        </span>
                      )}
                    </span>

                    {/* Coef × unidade */}
                    <span className="shrink-0 font-mono text-xs text-ink-muted whitespace-nowrap">
                      {Number(i.coefficient).toLocaleString('pt-BR', {
                        minimumFractionDigits: 4,
                        maximumFractionDigits: 4,
                      })}{' '}
                      {i.unit}
                    </span>

                    {/* Custo total */}
                    <span className="shrink-0 font-mono text-sm font-medium text-ink whitespace-nowrap">
                      R$ {fmt(i.coefficient * i.unit_cost)}
                    </span>

                    {/* Remover */}
                    <button
                      type="button"
                      onClick={() => removeDraftInput(i._id)}
                      className="shrink-0 w-6 h-6 flex items-center justify-center text-ink-muted hover:text-danger rounded"
                      aria-label={`Remover ${i.description}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Formulário de adição de insumo */}
            <div className="rounded-xl border-2 bg-surface/50 p-3 space-y-3">
              {/* Seletor de material */}
              <div>
                <Label className="text-xs mb-1 block">
                  {selectedMat ? 'Material vinculado' : 'Buscar no banco de materiais'}
                  <span className="text-ink-muted font-normal ml-1">
                    (opcional)
                  </span>
                </Label>

                {selectedMat ? (
                  <div className="flex items-center gap-3 rounded-lg border-2 border-primary/30 bg-primary/5 px-3 py-2">
                    <span className="font-mono text-xs text-ink-muted w-16 shrink-0">
                      {selectedMat.code}
                    </span>
                    <div className="grow min-w-0">
                      <p className="text-sm font-medium text-ink truncate">
                        {selectedMat.description}
                      </p>
                      <p className="text-xs text-ink-muted flex gap-2 flex-wrap">
                        {selectedMat.group_name && (
                          <span
                            className={`inline-block px-1.5 rounded-full border text-xs ${GROUP_COLOR[selectedMat.group_input_type]}`}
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
                      onClick={() => {
                        setDraftMatId('');
                        setDraftCode('');
                        setDraftDesc('');
                      }}
                      className="shrink-0 text-ink-muted"
                    >
                      × trocar
                    </Button>
                  </div>
                ) : (
                  <InlineCombobox
                    materials={materials}
                    loading={matsLoading}
                    onSelect={handleMaterialSelect}
                  />
                )}
              </div>

              {/* Campos do insumo */}
              <div className="grid grid-cols-12 gap-2 items-end">
                {/* Descrição — só quando não há material selecionado */}
                {!selectedMat && (
                  <div className="col-span-4">
                    <Label className="text-xs">Descrição *</Label>
                    <Input
                      value={draftDesc}
                      onChange={(e) => setDraftDesc(e.target.value)}
                      placeholder="Ex.: PEDREIRO"
                      className="h-9 text-sm"
                    />
                  </div>
                )}

                {/* Grupo */}
                <div className={selectedMat ? 'col-span-3' : 'col-span-2'}>
                  <Label className="text-xs">Grupo</Label>
                  <Select
                    value={draftGroup}
                    onChange={(e) =>
                      setDraftGroup(e.target.value as InputGroupType)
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

                {/* Unidade */}
                <div className="col-span-2">
                  <Label className="text-xs">Unidade</Label>
                  <Select
                    value={draftUnit}
                    onChange={(e) => setDraftUnit(e.target.value)}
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
                <div className="col-span-2">
                  <Label className="text-xs">Coeficiente</Label>
                  <Input
                    value={draftCoef}
                    onChange={(e) => setDraftCoef(e.target.value)}
                    inputMode="decimal"
                    placeholder="1,0000"
                    className="h-9 font-mono text-sm text-right"
                  />
                </div>

                {/* Custo unitário */}
                <div className="col-span-2">
                  <Label className="text-xs">Custo unit. (R$)</Label>
                  <Input
                    value={draftCost}
                    onChange={(e) => setDraftCost(e.target.value)}
                    inputMode="decimal"
                    placeholder="0,00"
                    className="h-9 font-mono text-sm text-right"
                  />
                </div>

                {/* Preview total */}
                <div className="col-span-2">
                  <p className="text-xs text-ink-muted mb-1">Total</p>
                  <p className="h-9 flex items-center justify-end font-mono text-sm font-semibold text-ink">
                    R$ {fmt(previewTotal)}
                  </p>
                </div>

                {/* Botão adicionar */}
                <div className="col-span-1 flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    onClick={addDraftInput}
                    disabled={!draftDesc.trim() && !selectedMat}
                    title="Adicionar insumo"
                    className="h-9 px-3"
                  >
                    +
                  </Button>
                </div>
              </div>
            </div>

            {/* Breakdown de custos — sempre visível */}
            <div className="mt-3 rounded-xl border-2 bg-surface p-4">
              <p className="text-xs font-medium text-ink-muted uppercase tracking-wide mb-3">
                Custos Unitários
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {GROUPS.map((g) => (
                  <div key={g}>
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
          </div>

          {/* ── Alertas de produção ────────────────────────────────────────── */}
          <div className="rounded-xl border-2 bg-surface p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="grow">
                <Label className="mb-0 text-ink text-sm">
                  Alertas de produção
                </Label>
                <p className="font-sans text-sm text-ink-secondary mt-0.5">
                  Avisar quando a equipe ficar dias úteis sem lançar esta
                  atividade.
                </p>
              </div>
              <Toggle
                checked={alertEnabled}
                onCheckedChange={setAlertEnabled}
                label="Alertas"
              />
            </div>
            {alertEnabled && (
              <div className="mt-3 flex items-center gap-2">
                <div className="w-20 shrink-0">
                  <Input
                    type="number"
                    min={0}
                    value={alertDays}
                    onChange={(e) =>
                      setAlertDays(Number(e.target.value) || 0)
                    }
                    className="font-mono text-center"
                  />
                </div>
                <span className="font-sans text-sm text-ink-secondary">
                  dias úteis sem lançamento → alerta
                </span>
              </div>
            )}
          </div>


          {/* ── Erros e botões ─────────────────────────────────────────────── */}
          {error && (
            <FormError className="text-center">{error}</FormError>
          )}

          <div className="flex gap-2 justify-end pt-2 border-t">
            <Button variant="secondary" onClick={close}>
              Cancelar
            </Button>
            <Button
              onClick={save}
              loading={pending}
              data-testid="modal-save"
            >
              {pending
                ? 'Criando…'
                : draftInputs.length > 0
                  ? `Criar atividade com ${draftInputs.length} insumo${draftInputs.length > 1 ? 's' : ''} →`
                  : 'Criar atividade →'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Quick-create helpers ──────────────────────────────────────────── */}
      <QuickCreateUnit
        open={unitModalOpen}
        onClose={() => setUnitModalOpen(false)}
        onCreated={(u) => {
          setUnits((prev) => [...prev, u as Unit]);
          setUnitId(u.id);
          setUnitModalOpen(false);
        }}
      />
      <QuickCreateCategory
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        onCreated={(c) => {
          setCategories((prev) => [...prev, c as ActivityCategory]);
          setCategoryId(c.id);
          setCatModalOpen(false);
        }}
      />
      <QuickCreatePhase
        open={phaseModalOpen}
        onClose={() => setPhaseModalOpen(false)}
        onCreated={(p) => {
          setPhases((prev) => [...prev, p as Phase]);
          setPhaseIds((prev) => [...prev, p.id]);
          setPhaseModalOpen(false);
        }}
      />
    </>
  );
}

// ---------------------------------------------------------------------------
// InlineCombobox — busca por código ou descrição
// ---------------------------------------------------------------------------

function InlineCombobox({
  materials,
  loading,
  onSelect,
}: {
  materials: MaterialForPicker[];
  loading: boolean;
  onSelect: (mat: MaterialForPicker) => void;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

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

  const GROUP_COLOR: Record<InputGroupType, string> = {
    material: 'bg-blue-50 text-blue-700 border-blue-200',
    labor: 'bg-amber-50 text-amber-700 border-amber-200',
    equipment: 'bg-purple-50 text-purple-700 border-purple-200',
    other: 'bg-gray-50 text-gray-600 border-gray-200',
  };

  const fmt = (v: number) =>
    v.toLocaleString('pt-BR', { minimumFractionDigits: 2 });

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
          loading
            ? 'Carregando materiais…'
            : materials.length === 0
              ? 'Nenhum material cadastrado — cadastre em /materiais'
              : 'Buscar por código ou descrição…'
        }
        disabled={loading || materials.length === 0}
        className="h-9 text-sm"
        autoComplete="off"
      />

      {open && materials.length > 0 && (
        <div className="absolute z-50 left-0 right-0 top-full mt-1 rounded-lg border-2 bg-white shadow-lg max-h-52 overflow-y-auto">
          {matches.length === 0 ? (
            <p className="px-3 py-3 text-sm text-ink-muted text-center">
              Nenhum resultado para &ldquo;{query}&rdquo;
            </p>
          ) : (
            <ul>
              {matches.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    className="w-full text-left px-3 py-2 hover:bg-surface flex items-start gap-3 border-b last:border-b-0"
                    onClick={() => handleSelect(m)}
                  >
                    <span className="font-mono text-xs text-ink-muted w-16 shrink-0 pt-0.5">
                      {m.code}
                    </span>
                    <span className="grow">
                      <span className="block text-sm text-ink">
                        {m.description}
                      </span>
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
                    <span className="shrink-0 font-mono text-sm text-ink-secondary pt-0.5">
                      {m.unit_cost != null ? (
                        `R$ ${fmt(m.unit_cost)}`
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
