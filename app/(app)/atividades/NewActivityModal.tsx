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

import { createActivityInlineAction } from './nova/actions';

const CREATE_NEW = '__create_new__';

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
  const [units, setUnits] = useState(initialUnits);
  const [categories, setCategories] = useState(initialCategories);
  const [phases, setPhases] = useState(initialPhases);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [unitId, setUnitId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [phaseIds, setPhaseIds] = useState<string[]>([]);
  const [alertEnabled, setAlertEnabled] = useState(true);
  const [alertDays, setAlertDays] = useState(2);
  const [active, setActive] = useState(true);

  const [unitModalOpen, setUnitModalOpen] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [phaseModalOpen, setPhaseModalOpen] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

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
  }

  function close() {
    resetForm();
    onClose();
  }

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
      if (r.ok) {
        resetForm();
        onClose();
      } else {
        if (r.error) setError(r.error);
        if (r.fieldErrors) setFieldErr(r.fieldErrors);
      }
    });
  }

  function handleUnitChange(v: string) {
    if (v === CREATE_NEW) return setUnitModalOpen(true);
    setUnitId(v);
  }
  function handleCategoryChange(v: string) {
    if (v === CREATE_NEW) return setCatModalOpen(true);
    setCategoryId(v);
  }

  return (
    <>
      <Modal open={open} onClose={close} title="Nova atividade" size="md">
        <div className="space-y-5">
          <Field
            label="Nome"
            description='Nome curto da atividade que sua equipe executa para medir produtividade.'
            htmlFor="modal-name"
          >
            <Input
              id="modal-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Pintura interna 2 demãos"
              error={!!fieldErr.name}
              autoFocus
            />
            <FormError>{fieldErr.name}</FormError>
            <p className="font-sans text-xs text-ink-muted mt-1.5">
              Código gerado automático das iniciais (ex.: <span className="font-mono">PI2D-001</span>).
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

          <Field label="Unidade" htmlFor="modal-unit">
            <Select
              id="modal-unit"
              value={unitId}
              onChange={(e) => handleUnitChange(e.target.value)}
              error={!!fieldErr.unit_id}
            >
              <option value="" disabled>
                Selecione uma unidade…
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
                Selecione uma categoria…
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

          {/* Card de Alertas */}
          <div className="rounded-xl border-2 bg-surface p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="grow">
                <Label className="mb-0 text-ink text-sm">
                  Alertas de produção
                </Label>
                <p className="font-sans text-sm text-ink-secondary mt-0.5">
                  Avisar quando a equipe ficar dias úteis sem lançar produção desta atividade.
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

          {error && <FormError className="text-center">{error}</FormError>}

          <div className="flex gap-2 justify-end pt-2">
            <Button variant="secondary" onClick={close}>
              Cancelar
            </Button>
            <Button onClick={save} loading={pending} data-testid="modal-save">
              Salvar
            </Button>
          </div>
        </div>
      </Modal>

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
