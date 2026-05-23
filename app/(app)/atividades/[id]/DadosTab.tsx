'use client';

import { useState, useTransition } from 'react';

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
  Activity,
  ActivityCategory,
  Phase,
  Unit,
} from '@/lib/types/database';

import { updateActivityDataAction, updatePhaseLinksAction } from './actions';

export function DadosTab({
  activity: a,
  categories,
  phases,
  units,
  phaseIds: initialPhaseIds,
}: {
  activity: Activity;
  categories: ActivityCategory[];
  phases: Phase[];
  units: Unit[];
  phaseIds: string[];
}) {
  const [alertEnabled, setAlertEnabled] = useState(a.alert_enabled);
  const [active, setActive] = useState(a.active);
  const [phaseIds, setPhaseIds] = useState<string[]>(initialPhaseIds);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(fd: FormData) {
    setError(null);
    setOk(false);
    startTransition(async () => {
      const r1 = await updateActivityDataAction(fd);
      if (r1.error) {
        setError(r1.error);
        return;
      }
      const r2 = await updatePhaseLinksAction(a.id, phaseIds);
      if (r2.error) {
        setError(r2.error);
        return;
      }
      setOk(true);
    });
  }

  return (
    <form action={handleSubmit}>
      <input type="hidden" name="id" value={a.id} />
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

      <Card className="max-w-3xl">
        <div className="space-y-4">
          <div className="grid sm:grid-cols-[200px_1fr] gap-3">
            <div>
              <Label htmlFor="code">
                <Hint text="Identificador único da atividade no seu banco.">
                  Código
                </Hint>
              </Label>
              <Input
                id="code"
                name="code"
                required
                defaultValue={a.code}
                className="font-mono"
              />
            </div>
            <div>
              <Label htmlFor="name">Nome</Label>
              <Input id="name" name="name" required defaultValue={a.name} />
            </div>
          </div>

          <div>
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              name="description"
              rows={3}
              defaultValue={a.description ?? ''}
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
                defaultValue={a.unit_id ?? ''}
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
            </div>
            <div>
              <Label htmlFor="category_id">
                <Hint text="Agrupamento amplo (Pintura, Contrapiso…).">
                  Categoria
                </Hint>
              </Label>
              <Select
                id="category_id"
                name="category_id"
                required
                defaultValue={a.category_id ?? ''}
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
              placeholder="Nenhuma"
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
                  defaultValue={a.alert_days}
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
                Inativas continuam no banco, mas somem dos seletores.
              </p>
            </Card>
          </div>

          {error && <FormError>{error}</FormError>}
          {ok && (
            <p className="text-success text-sm" role="status">
              Salvo.
            </p>
          )}

          <Button type="submit" loading={pending} data-testid="dados-save">
            Salvar dados
          </Button>
        </div>
      </Card>
    </form>
  );
}
