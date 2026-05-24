'use client';

import { useState } from 'react';
import { useFormState, useFormStatus } from 'react-dom';

import {
  QuickCreateCategory,
  QuickCreatePhase,
  QuickCreateUnit,
} from '@/components/app/quick-create';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormError } from '@/components/ui/form-error';
import { Hint } from '@/components/ui/hint';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MultiSelect } from '@/components/ui/multi-select';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Toggle } from '@/components/ui/toggle';
import type {
  ActivityCategory,
  Phase,
  Unit,
} from '@/lib/types/database';

import { createActivityAction, type CreateActivityResult } from './actions';

const CREATE_NEW = '__create_new__';

export function NewActivityForm({
  categories: initialCategories,
  phases: initialPhases,
  units: initialUnits,
}: {
  categories: ActivityCategory[];
  phases: Phase[];
  units: Unit[];
}) {
  const [state, formAction] = useFormState<
    CreateActivityResult | null,
    FormData
  >(createActivityAction, null);

  // Listas locais — crescem ao usar quick-add (props vêm do server inicial).
  const [units, setUnits] = useState(initialUnits);
  const [categories, setCategories] = useState(initialCategories);
  const [phases, setPhases] = useState(initialPhases);

  const [unitId, setUnitId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [phaseIds, setPhaseIds] = useState<string[]>([]);

  const [alertEnabled, setAlertEnabled] = useState(true);
  const [active, setActive] = useState(true);

  const [unitModalOpen, setUnitModalOpen] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [phaseModalOpen, setPhaseModalOpen] = useState(false);

  const fe = state?.fieldErrors ?? {};

  function handleUnitChange(v: string) {
    if (v === CREATE_NEW) {
      setUnitModalOpen(true);
      return;
    }
    setUnitId(v);
  }
  function handleCategoryChange(v: string) {
    if (v === CREATE_NEW) {
      setCatModalOpen(true);
      return;
    }
    setCategoryId(v);
  }

  return (
    <>
      <form action={formAction}>
        <input type="hidden" name="unit_id" value={unitId} />
        <input type="hidden" name="category_id" value={categoryId} />
        <input
          type="hidden"
          name="alert_enabled"
          value={alertEnabled ? 'true' : 'false'}
        />
        <input
          type="hidden"
          name="active"
          value={active ? 'true' : 'false'}
        />
        {phaseIds.map((id) => (
          <input key={id} type="hidden" name="phase_ids" value={id} />
        ))}

        <Card className="max-w-3xl">
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Nome da atividade</Label>
              <Input
                id="name"
                name="name"
                required
                placeholder="Ex.: Pintura interna 2 demãos"
                error={!!fe.name}
                aria-describedby={fe.name ? 'name-err' : undefined}
                data-testid="new-activity-name"
              />
              <FormError id="name-err">{fe.name}</FormError>
              <p className="font-sans text-xs text-ink-muted mt-1">
                O código é gerado automaticamente a partir das iniciais (ex.:
                "Pintura interna 2 demãos" → <span className="font-mono">PI2D-001</span>).
              </p>
            </div>

            <div>
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                name="description"
                placeholder="Descrição livre — aparece no PDF do pacote de serviço."
                rows={3}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="unit_id_select">
                  <Hint text="Como você mede a entrega: m², m³, un, vb…">
                    Unidade
                  </Hint>
                </Label>
                <Select
                  id="unit_id_select"
                  value={unitId}
                  onChange={(e) => handleUnitChange(e.target.value)}
                  error={!!fe.unit_id}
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
                <FormError>{fe.unit_id}</FormError>
              </div>
              <div>
                <Label htmlFor="category_id_select">
                  <Hint text="Agrupamento amplo (Pintura, Contrapiso, Estrutura…).">
                    Categoria
                  </Hint>
                </Label>
                <Select
                  id="category_id_select"
                  value={categoryId}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  error={!!fe.category_id}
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
                <FormError>{fe.category_id}</FormError>
              </div>
            </div>

            <div>
              <Label>
                <Hint text="Em quais fases essa atividade aparece. Pode estar em várias simultaneamente.">
                  Fases vinculadas
                </Hint>
              </Label>
              <MultiSelect
                options={phases.map((p) => ({
                  value: p.id,
                  label: p.name,
                }))}
                value={phaseIds}
                onChange={setPhaseIds}
                placeholder="Nenhuma — você pode vincular depois"
                emptyLabel="Crie a primeira em '+ Nova fase'."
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
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <Card className="bg-surface">
                <div className="flex items-center justify-between mb-2">
                  <Label htmlFor="alert-toggle" className="mb-0">
                    <Hint text="Avisa quando passa N dias úteis sem lançamento desta atividade na obra.">
                      Alertas de produção
                    </Hint>
                  </Label>
                  <Toggle
                    id="alert-toggle"
                    checked={alertEnabled}
                    onCheckedChange={setAlertEnabled}
                    size="sm"
                    label="Alertas"
                  />
                </div>
                <div>
                  <Label htmlFor="alert_days">Dias sem lançamento</Label>
                  <Input
                    id="alert_days"
                    name="alert_days"
                    type="number"
                    min={0}
                    defaultValue={2}
                    disabled={!alertEnabled}
                    className="font-mono"
                  />
                </div>
              </Card>

              <Card className="bg-surface">
                <div className="flex items-center justify-between mb-2">
                  <Label htmlFor="active-toggle" className="mb-0">
                    Status
                  </Label>
                  <Toggle
                    id="active-toggle"
                    checked={active}
                    onCheckedChange={setActive}
                    size="sm"
                    label="Ativa"
                  />
                </div>
                <p className="font-sans text-xs text-ink-muted">
                  Inativas continuam no banco, mas somem dos seletores em
                  orçamento e cronograma.
                </p>
              </Card>
            </div>

            {state?.error && (
              <FormError className="text-center">{state.error}</FormError>
            )}

            <SubmitButton />
          </div>
        </Card>
      </form>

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

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="lg"
      loading={pending}
      data-testid="new-activity-submit"
    >
      {pending ? 'Criando…' : 'Criar e continuar →'}
    </Button>
  );
}
