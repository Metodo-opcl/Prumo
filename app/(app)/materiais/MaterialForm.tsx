'use client';

import { FormEvent, useState, useTransition } from 'react';

import {
  QuickCreateMaterialGroup,
  QuickCreateUnit,
} from '@/components/app/quick-create';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormError } from '@/components/ui/form-error';
import { Hint } from '@/components/ui/hint';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Toggle } from '@/components/ui/toggle';
import type { Material, MaterialGroup, Unit } from '@/lib/types/database';

const CREATE_NEW = '__create_new__';

export type MaterialFormPayload = {
  code: string;
  description: string;
  detailed_description: string | null;
  group_id: string;
  unit_id: string;
  unit_cost: number | null;
  active: boolean;
};

export type MaterialFormResult = {
  error?: string;
  fieldErrors?: Partial<Record<keyof MaterialFormPayload, string>>;
};

export function MaterialForm({
  mode,
  material,
  groups: initialGroups,
  units: initialUnits,
  submit,
}: {
  mode: 'create' | 'edit';
  material?: Material | null;
  groups: MaterialGroup[];
  units: Unit[];
  submit: (payload: MaterialFormPayload) => Promise<MaterialFormResult>;
}) {
  const [groups, setGroups] = useState(initialGroups);
  const [units, setUnits] = useState(initialUnits);

  const [code, setCode] = useState(material?.code ?? '');
  const [description, setDescription] = useState(material?.description ?? '');
  const [detailedDescription, setDetailedDescription] = useState(
    material?.detailed_description ?? '',
  );
  const [groupId, setGroupId] = useState(material?.group_id ?? '');
  const [unitId, setUnitId] = useState(material?.unit_id ?? '');
  const [unitCost, setUnitCost] = useState<string>(
    material?.unit_cost != null
      ? material.unit_cost
          .toLocaleString('pt-BR', { minimumFractionDigits: 2 })
          // Formatting com separador de milhar atrapalha quando o usuario
          // edita; mantemos so o decimal com virgula.
          .replace(/\./g, '')
      : '',
  );
  const [active, setActive] = useState(material?.active ?? true);

  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof MaterialFormPayload, string>>
  >({});
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();

  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [unitModalOpen, setUnitModalOpen] = useState(false);

  function handleGroupChange(v: string) {
    if (v === CREATE_NEW) {
      setGroupModalOpen(true);
      return;
    }
    setGroupId(v);
  }

  function handleUnitChange(v: string) {
    if (v === CREATE_NEW) {
      setUnitModalOpen(true);
      return;
    }
    setUnitId(v);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setSavedAt(null);

    // Preco PT-BR: aceita "42", "42,00", "1.234,56". Vazio = sem preco
    // (badge amarelo no banco). Negativo eh rejeitado pelo banco e aqui.
    let parsedCost: number | null = null;
    const raw = unitCost.trim();
    if (raw) {
      // Remove separador de milhar (.) e troca decimal (,) por ponto.
      const normalized = raw.replace(/\./g, '').replace(',', '.');
      const n = Number(normalized);
      if (Number.isNaN(n)) {
        setFieldErrors({ unit_cost: 'Valor numérico inválido.' });
        return;
      }
      if (n < 0) {
        setFieldErrors({ unit_cost: 'Preço não pode ser negativo.' });
        return;
      }
      parsedCost = n;
    }

    startTransition(async () => {
      const r = await submit({
        code: code.trim(),
        description: description.trim(),
        detailed_description: detailedDescription.trim() || null,
        group_id: groupId,
        unit_id: unitId,
        unit_cost: parsedCost,
        active,
      });
      if (r.fieldErrors) setFieldErrors(r.fieldErrors);
      if (r.error) setError(r.error);
      if (!r.error && !r.fieldErrors) {
        setSavedAt(Date.now());
      }
    });
  }

  return (
    <>
      <form onSubmit={handleSubmit}>
        <Card className="max-w-3xl">
          <div className="space-y-4">
            <div className="grid sm:grid-cols-[180px_1fr] gap-3">
              <div>
                <Label htmlFor="code">
                  <Hint text="Código interno de referência. Use um padrão numérico ou alfanumérico consistente.">
                    Código
                  </Hint>
                </Label>
                <Input
                  id="code"
                  name="code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  placeholder="00125"
                  className="font-mono"
                  error={!!fieldErrors.code}
                  aria-describedby={fieldErrors.code ? 'code-err' : undefined}
                  data-testid="material-code"
                />
                <FormError id="code-err">{fieldErrors.code}</FormError>
              </div>
              <div>
                <Label htmlFor="description">Descrição</Label>
                <Input
                  id="description"
                  name="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  placeholder="ARGAMASSA AC3 - 30KG"
                  error={!!fieldErrors.description}
                  aria-describedby={
                    fieldErrors.description ? 'description-err' : undefined
                  }
                  data-testid="material-description"
                />
                <FormError id="description-err">
                  {fieldErrors.description}
                </FormError>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="group_id">
                  <Hint text="Classifica o tipo de insumo. Afeta o agrupamento de custos no orçamento.">
                    Grupo
                  </Hint>
                </Label>
                <Select
                  id="group_id"
                  value={groupId}
                  onChange={(e) => handleGroupChange(e.target.value)}
                  error={!!fieldErrors.group_id}
                  data-testid="material-group"
                >
                  <option value="" disabled>
                    Selecione…
                  </option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                      {!g.active ? ' (inativo)' : ''}
                    </option>
                  ))}
                  <option value={CREATE_NEW}>+ Criar novo…</option>
                </Select>
                <FormError>{fieldErrors.group_id}</FormError>
              </div>
              <div>
                <Label htmlFor="unit_id">Unidade</Label>
                <Select
                  id="unit_id"
                  value={unitId}
                  onChange={(e) => handleUnitChange(e.target.value)}
                  error={!!fieldErrors.unit_id}
                  data-testid="material-unit"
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
                <FormError>{fieldErrors.unit_id}</FormError>
              </div>
            </div>

            <div>
              <Label htmlFor="unit_cost">
                <Hint text="Preço atual do material por unidade. Usado no cálculo automático do custo das atividades.">
                  Custo unitário
                </Hint>
              </Label>
              <div className="flex items-center gap-2">
                <span className="font-mono text-ink-muted">R$</span>
                <Input
                  id="unit_cost"
                  name="unit_cost"
                  value={unitCost}
                  onChange={(e) => setUnitCost(e.target.value)}
                  placeholder="42,00 (opcional)"
                  inputMode="decimal"
                  className="font-mono max-w-xs"
                  error={!!fieldErrors.unit_cost}
                  data-testid="material-cost"
                />
              </div>
              <p className="font-sans text-xs text-ink-muted mt-1">
                Deixe em branco para sinalizar &quot;Sem preço&quot;. Não
                bloqueia o cadastro nem a vinculação em atividades.
              </p>
              <FormError>{fieldErrors.unit_cost}</FormError>
            </div>

            <div>
              <Label htmlFor="detailed_description">
                Descrição detalhada
              </Label>
              <Textarea
                id="detailed_description"
                name="detailed_description"
                value={detailedDescription}
                onChange={(e) => setDetailedDescription(e.target.value)}
                rows={3}
                placeholder="Especificações técnicas adicionais (opcional)."
                data-testid="material-detailed"
              />
            </div>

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
                  label="Ativo"
                />
              </div>
              <p className="font-sans text-xs text-ink-muted">
                Inativos continuam no banco, mas somem dos seletores de
                insumo nas atividades.
              </p>
            </Card>

            {error && (
              <FormError className="text-center">{error}</FormError>
            )}

            {savedAt && mode === 'edit' && (
              <p className="font-sans text-sm text-success text-center">
                Alterações salvas.
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              loading={pending}
              data-testid="material-submit"
            >
              {mode === 'create'
                ? pending
                  ? 'Criando…'
                  : 'Criar material'
                : pending
                  ? 'Salvando…'
                  : 'Salvar alterações'}
            </Button>
          </div>
        </Card>
      </form>

      <QuickCreateMaterialGroup
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        onCreated={(g) => {
          setGroups((prev) => [...prev, g as MaterialGroup]);
          setGroupId(g.id);
          setGroupModalOpen(false);
        }}
      />
      <QuickCreateUnit
        open={unitModalOpen}
        onClose={() => setUnitModalOpen(false)}
        onCreated={(u) => {
          setUnits((prev) => [...prev, u as Unit]);
          setUnitId(u.id);
          setUnitModalOpen(false);
        }}
      />
    </>
  );
}
