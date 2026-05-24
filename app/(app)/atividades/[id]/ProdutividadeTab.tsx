'use client';

import { useState, useTransition } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Hint } from '@/components/ui/hint';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import type { Activity, ProductivityMode, Unit } from '@/lib/types/database';

import { updateProductivityAction } from './actions';

export function ProdutividadeTab({
  activity: a,
  units,
  onSaved,
}: {
  activity: Activity;
  units: Unit[];
  onSaved?: () => void;
}) {
  const [mode, setMode] = useState<ProductivityMode>(a.productivity_mode);
  const [manual, setManual] = useState<string>(
    a.productivity_manual?.toString() ?? '',
  );
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [pending, startTransition] = useTransition();

  const unit = units.find((u) => u.id === a.unit_id) ?? null;

  function save() {
    setError(null);
    setOk(false);
    startTransition(async () => {
      const value =
        manual.trim() === '' ? null : Number(manual.replace(',', '.'));
      if (mode === 'manual' && value != null && !Number.isFinite(value)) {
        setError('Valor inválido.');
        return;
      }
      const r = await updateProductivityAction(a.id, mode, value);
      if (r.error) {
        setError(r.error);
      } else {
        setOk(true);
        onSaved?.();
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Índice */}
      <section>
        <header className="mb-3">
          <h3 className="font-display text-lg text-ink">
            Índice de produtividade
          </h3>
          <p className="text-sm text-ink-secondary">
            Quanto se produz por dia útil.
          </p>
        </header>

        <div className="space-y-4">
          <div>
            <Label htmlFor="mode">
              <Hint text="Manual: você digita. Auto: sistema calcula a média de todos os lançamentos diários desta atividade.">
                Modo
              </Hint>
            </Label>
            <Select
              id="mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as ProductivityMode)}
            >
              <option value="auto">Automático (média dos lançamentos)</option>
              <option value="manual">Manual (você digita)</option>
            </Select>
          </div>

          {mode === 'manual' ? (
            <div>
              <Label htmlFor="manual">
                Índice {unit?.abbreviation ? `(${unit.abbreviation}/dia)` : '/dia'}
              </Label>
              <Input
                id="manual"
                value={manual}
                onChange={(e) => setManual(e.target.value)}
                placeholder="Ex.: 10"
                inputMode="decimal"
                className="font-mono"
                data-testid="prod-manual"
              />
              <p className="font-sans text-xs text-ink-muted mt-2 flex items-center gap-2">
                <Badge variant="neutral">manual</Badge> Definido manualmente —
                pode editar a qualquer momento.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border-2 bg-surface p-4">
              <Badge variant="warning">aguardando dados</Badge>
              <p className="font-sans text-sm text-ink-secondary mt-2">
                Vamos calcular a média assim que houver pelo menos 3
                lançamentos diários desta atividade. Lançamentos chegam no
                Bloco 4 (Diário de obra).
              </p>
              <p className="font-mono text-xs text-ink-muted mt-3">
                amostras: {a.productivity_sample_count} · calculado:{' '}
                {a.productivity_calculated == null
                  ? '—'
                  : Number(a.productivity_calculated).toLocaleString('pt-BR')}
              </p>
            </div>
          )}

          {error && <FormError>{error}</FormError>}
          {ok && (
            <p className="text-success text-sm" role="status">
              Salvo.
            </p>
          )}

          <Button onClick={save} loading={pending} data-testid="prod-save">
            Salvar produtividade
          </Button>
        </div>
      </section>

      {/* Histórico */}
      <section>
        <header className="mb-3">
          <h3 className="font-display text-lg text-ink">Histórico</h3>
          <p className="text-sm text-ink-secondary">
            Lançamentos diários desta atividade.
          </p>
        </header>
        <div className="rounded-xl border-2 bg-surface p-6 text-center">
          <p className="font-sans text-ink-secondary text-sm">
            Histórico aparece após os primeiros lançamentos diários.
          </p>
          <p className="font-mono text-xs text-ink-muted mt-2">
            Bloco 4 — Diário de obra
          </p>
        </div>
      </section>
    </div>
  );
}
