'use client';

import { useState } from 'react';
import { useFormState, useFormStatus } from 'react-dom';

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
import type { ActivityCategory, Phase, Unit } from '@/lib/types/database';

import { createActivityAction, type CreateActivityResult } from './actions';

export function NewActivityForm({
  categories,
  phases,
  units,
}: {
  categories: ActivityCategory[];
  phases: Phase[];
  units: Unit[];
}) {
  const [state, formAction] = useFormState<
    CreateActivityResult | null,
    FormData
  >(createActivityAction, null);

  const [alertEnabled, setAlertEnabled] = useState(true);
  const [active, setActive] = useState(true);
  const [phaseIds, setPhaseIds] = useState<string[]>([]);

  const fe = state?.fieldErrors ?? {};

  return (
    <form action={formAction}>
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
          <div className="grid sm:grid-cols-[200px_1fr] gap-3">
            <div>
              <Label htmlFor="code">
                <Hint text="Identificador único da atividade no seu banco. Aparece em orçamentos e cronogramas.">
                  Código
                </Hint>
              </Label>
              <Input
                id="code"
                name="code"
                required
                placeholder="Ex.: PIN-101"
                className="font-mono"
                error={!!fe.code}
                aria-describedby={fe.code ? 'code-err' : undefined}
                data-testid="new-activity-code"
              />
              <FormError id="code-err">{fe.code}</FormError>
            </div>
            <div>
              <Label htmlFor="name">Nome</Label>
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
            </div>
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
              <Label htmlFor="unit_id">
                <Hint text="Como você mede a entrega: m², m³, un, vb…">
                  Unidade
                </Hint>
              </Label>
              <Select
                id="unit_id"
                name="unit_id"
                required
                defaultValue=""
                error={!!fe.unit_id}
                aria-describedby={fe.unit_id ? 'unit-err' : undefined}
              >
                <option value="" disabled>
                  Selecione…
                </option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.abbreviation} — {u.name}
                  </option>
                ))}
              </Select>
              <FormError id="unit-err">{fe.unit_id}</FormError>
            </div>
            <div>
              <Label htmlFor="category_id">
                <Hint text="Agrupamento amplo (Pintura, Contrapiso, Estrutura…).">
                  Categoria
                </Hint>
              </Label>
              <Select
                id="category_id"
                name="category_id"
                required
                defaultValue=""
                error={!!fe.category_id}
                aria-describedby={fe.category_id ? 'cat-err' : undefined}
              >
                <option value="" disabled>
                  Selecione…
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <FormError id="cat-err">{fe.category_id}</FormError>
            </div>
          </div>

          <div>
            <Label>
              <Hint text="Em quais fases essa atividade aparece. Pode estar em várias simultaneamente.">
                Fases vinculadas
              </Hint>
            </Label>
            <MultiSelect
              options={phases.map((p) => ({ value: p.id, label: p.name }))}
              value={phaseIds}
              onChange={setPhaseIds}
              placeholder="Nenhuma — você pode vincular depois"
              emptyLabel="Crie fases em /configuracoes/fases primeiro."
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
