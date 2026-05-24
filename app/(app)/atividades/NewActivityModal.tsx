'use client';

import { useState, useTransition } from 'react';

import {
  QuickCreateCategory,
  QuickCreatePhase,
  QuickCreateUnit,
} from '@/components/app/quick-create';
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
  Phase,
  Unit,
} from '@/lib/types/database';

import {
  type EditActivityData,
  getActivityForEditAction,
} from './[id]/actions';
import { InsumosTab } from './[id]/InsumosTab';
import { createActivityInlineAction } from './nova/actions';

const CREATE_NEW = '__create_new__';

// ---------------------------------------------------------------------------
// Tipos de passo do wizard
// ---------------------------------------------------------------------------
type Step = 'dados' | 'composicao';

// ---------------------------------------------------------------------------
// NewActivityModal — wizard 2 passos
//   Passo 1: Dados básicos (nome, unidade, categoria, fases, alerta)
//   Passo 2: Composição de insumos (materiais + mão de obra + equipamentos)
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

  // ── campos do passo 1 ───────────────────────────────────────────────────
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

  // ── wizard state ────────────────────────────────────────────────────────
  const [step, setStep] = useState<Step>('dados');
  const [editData, setEditData] = useState<EditActivityData | null>(null);

  // ── async ────────────────────────────────────────────────────────────────
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  // ── helpers ──────────────────────────────────────────────────────────────
  function resetForm() {
    setName('');
    setDescription('');
    setUnitId('');
    setCategoryId('');
    setPhaseIds([]);
    setAlertEnabled(true);
    setAlertDays(2);
    setActive(true);
    setError(null);
    setFieldErr({});
    setStep('dados');
    setEditData(null);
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

  // ── passo 1 → criar atividade + avançar ──────────────────────────────────
  function save() {
    setError(null);
    setFieldErr({});
    startTransition(async () => {
      const r = await createActivityInlineAction({
        name,
        description: description || undefined,
        unit_id: unitId,
        category_id: categoryId,
        phase_ids: phaseIds,
        alert_enabled: alertEnabled,
        alert_days: alertDays,
        active,
      });

      if (!r.ok) {
        if (r.error) setError(r.error);
        if (r.fieldErrors) setFieldErr(r.fieldErrors);
        return;
      }

      // Carrega dados completos (materiais + insumos) para o passo 2
      const ed = await getActivityForEditAction(r.id);
      if (ed.ok) {
        setEditData(ed.data);
        setStep('composicao');
      } else {
        // Atividade criada mas falha ao carregar insumos — fecha normalmente
        close();
      }
    });
  }

  // ── recarrega insumos após cada ação no passo 2 ──────────────────────────
  async function reloadEditData() {
    if (!editData) return;
    const ed = await getActivityForEditAction(editData.activity.id);
    if (ed.ok) setEditData(ed.data);
  }

  // ── render ────────────────────────────────────────────────────────────────
  const isCompose = step === 'composicao';

  return (
    <>
      <Modal
        open={open}
        onClose={close}
        title={
          isCompose
            ? (editData?.activity.name ?? 'Nova atividade')
            : 'Nova atividade'
        }
        description={
          isCompose
            ? `Código ${editData?.activity.code} · adicione os insumos da composição`
            : undefined
        }
        size={isCompose ? 'xl' : 'md'}
      >
        {/* ---------------------------------------------------------------- */}
        {/* Passo 1 — Dados básicos                                           */}
        {/* ---------------------------------------------------------------- */}
        {step === 'dados' && (
          <div className="space-y-5">
            {/* Indicador de progresso */}
            <div className="flex items-center gap-2 text-xs text-ink-muted font-mono mb-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-primary text-surface flex items-center justify-center font-semibold text-xs">1</span>
                Dados gerais
              </span>
              <span className="flex-1 border-t border-dashed border-ink-muted/40" />
              <span className="inline-flex items-center gap-1.5 opacity-50">
                <span className="w-5 h-5 rounded-full border border-ink-muted flex items-center justify-center font-semibold text-xs">2</span>
                Insumos
              </span>
            </div>

            <Field
              label="Nome"
              description="Nome curto da atividade que sua equipe executa para medir produtividade."
              htmlFor="modal-name"
            >
              <Input
                id="modal-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Assentamento de piso 60x60"
                error={!!fieldErr.name}
                autoFocus
              />
              <FormError>{fieldErr.name}</FormError>
              <p className="font-sans text-xs text-ink-muted mt-1.5">
                Código gerado automático das iniciais (ex.:{' '}
                <span className="font-mono">AP6-001</span>).
              </p>
            </Field>

            <Field label="Descrição" htmlFor="modal-desc">
              <Textarea
                id="modal-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detalhes opcionais sobre a atividade"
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
                options={phases.map((p) => ({
                  value: p.id,
                  label: p.name,
                }))}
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

            {/* Alertas de produção */}
            <div className="rounded-xl border-2 bg-surface p-5">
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
                <div className="mt-4 flex items-center gap-2">
                  <Input
                    type="number"
                    min={0}
                    value={alertDays}
                    onChange={(e) =>
                      setAlertDays(Number(e.target.value) || 0)
                    }
                    className="w-20 font-mono text-center"
                  />
                  <span className="font-sans text-sm text-ink-secondary">
                    dias úteis sem lançamento → alerta
                  </span>
                </div>
              )}
            </div>

            {error && (
              <FormError className="text-center">{error}</FormError>
            )}

            <div className="flex gap-2 justify-end pt-2">
              <Button variant="secondary" onClick={close}>
                Cancelar
              </Button>
              <Button
                onClick={save}
                loading={pending}
                data-testid="modal-save"
              >
                {pending ? 'Criando…' : 'Próximo: Insumos →'}
              </Button>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------------------- */}
        {/* Passo 2 — Composição de insumos                                   */}
        {/* ---------------------------------------------------------------- */}
        {step === 'composicao' && (
          <div className="space-y-4">
            {/* Indicador de progresso */}
            <div className="flex items-center gap-2 text-xs text-ink-muted font-mono mb-1">
              <span className="inline-flex items-center gap-1.5 opacity-50">
                <span className="w-5 h-5 rounded-full border border-ink-muted flex items-center justify-center font-semibold text-xs">✓</span>
                Dados gerais
              </span>
              <span className="flex-1 border-t border-solid border-primary/40" />
              <span className="inline-flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-primary text-surface flex items-center justify-center font-semibold text-xs">2</span>
                Insumos
              </span>
            </div>

            <p className="text-sm text-ink-secondary">
              Adicione materiais, mão de obra e equipamentos para compor o custo
              unitário desta atividade. Você pode{' '}
              <strong className="text-ink">pular</strong> e completar depois.
            </p>

            {editData ? (
              <InsumosTab
                activity={editData.activity}
                inputs={editData.inputs}
                units={units}
                materials={editData.materials}
                onSaved={reloadEditData}
              />
            ) : (
              <p className="text-ink-secondary text-sm py-8 text-center">
                Carregando…
              </p>
            )}

            <div className="flex justify-end pt-2 border-t">
              <Button onClick={close} data-testid="compose-done">
                Concluir ✓
              </Button>
            </div>
          </div>
        )}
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
