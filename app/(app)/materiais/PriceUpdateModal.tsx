'use client';

import { useRef, useState, useTransition } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Tab, TabList, TabPanel, Tabs } from '@/components/ui/tabs';
import { TBody, Table, Td, Th, THead, Tr } from '@/components/ui/table';
import type { Material } from '@/lib/types/database';

import {
  updatePricesBatchAction,
  type PriceUpdateResult,
  type PriceUpdateRow,
} from './price-update-action';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type MatchedRow = {
  rowIndex: number;
  code: string;
  material_id: string;
  current_cost: number | null;
  new_cost: number | null;
};

type ErrorRow = {
  rowIndex: number;
  code: string;
  cost_raw: string;
  error: string;
};

type Step = 'upload' | 'preview' | 'updating' | 'done';

// ---------------------------------------------------------------------------
// CSV template
// ---------------------------------------------------------------------------

const TEMPLATE_CSV = [
  'codigo,custo_unitario',
  '00125,42.50',
  '00126,89.00',
].join('\n');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    if (!line.trim()) continue;
    const cols: string[] = [];
    let i = 0;
    while (i < line.length) {
      if (line[i] === '"') {
        i++;
        let field = '';
        while (i < line.length) {
          if (line[i] === '"' && line[i + 1] === '"') {
            field += '"';
            i += 2;
          } else if (line[i] === '"') {
            i++;
            break;
          } else {
            field += line[i++];
          }
        }
        cols.push(field);
        if (line[i] === ',') i++;
      } else {
        const j = line.indexOf(',', i);
        if (j === -1) {
          cols.push(line.slice(i));
          break;
        }
        cols.push(line.slice(i, j));
        i = j + 1;
      }
    }
    if (line.endsWith(',')) cols.push('');
    rows.push(cols);
  }
  return rows;
}

/** Aceita ponto (42.50) e vírgula PT-BR (42,50 / 1.250,00). */
function parseCost(raw: string): { cost: number | null; error?: string } {
  const s = raw.trim();
  if (!s) return { cost: null };
  const normalized = s.includes(',')
    ? s.replace(/\./g, '').replace(',', '.')
    : s;
  const n = Number(normalized);
  if (Number.isNaN(n)) return { cost: null, error: 'Custo inválido.' };
  if (n < 0) return { cost: null, error: 'Custo não pode ser negativo.' };
  return { cost: n };
}

function downloadCSV(filename: string, content: string) {
  const bom = '﻿';
  const blob = new Blob([bom + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function formatCost(cost: number | null) {
  if (cost == null) return <Badge variant="warning">Sem preço</Badge>;
  return (
    <span className="font-mono">
      R${' '}
      {cost.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function PriceUpdateModal({
  open,
  onClose,
  materials,
}: {
  open: boolean;
  onClose: () => void;
  materials: Material[];
}) {
  const [step, setStep] = useState<Step>('upload');
  const [parseError, setParseError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const [matched, setMatched] = useState<MatchedRow[]>([]);
  const [errors, setErrors] = useState<ErrorRow[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const [result, setResult] = useState<PriceUpdateResult | null>(null);
  const [pending, startTransition] = useTransition();

  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleClose() {
    setStep('upload');
    setParseError(null);
    setMatched([]);
    setErrors([]);
    setSelected(new Set());
    setResult(null);
    onClose();
  }

  function processFile(file: File) {
    if (!file.name.endsWith('.csv') && file.type !== 'text/csv') {
      setParseError('Apenas arquivos .csv são aceitos.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => processCSV(e.target?.result as string);
    reader.readAsText(file, 'utf-8');
  }

  function processCSV(text: string) {
    setParseError(null);
    const rows = parseCSV(text);
    if (rows.length === 0) { setParseError('Arquivo vazio.'); return; }

    const header = rows[0].map((h) => h.trim().toLowerCase());
    if (!header.includes('codigo') || !header.includes('custo_unitario')) {
      setParseError('Cabeçalho inválido — colunas obrigatórias: codigo, custo_unitario.');
      return;
    }

    const iCodigo = header.indexOf('codigo');
    const iCusto = header.indexOf('custo_unitario');

    const materialByCode: Record<string, Material> = {};
    for (const m of materials) {
      materialByCode[m.code.trim().toLowerCase()] = m;
    }

    const newMatched: MatchedRow[] = [];
    const newErrors: ErrorRow[] = [];

    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const code = (r[iCodigo] ?? '').trim();
      const cost_raw = (r[iCusto] ?? '').trim();
      const rowIndex = i + 1;

      if (!code) {
        newErrors.push({ rowIndex, code, cost_raw, error: 'Código vazio.' });
        continue;
      }

      const { cost, error: costError } = parseCost(cost_raw);
      if (costError) {
        newErrors.push({ rowIndex, code, cost_raw, error: costError });
        continue;
      }

      const existing = materialByCode[code.toLowerCase()];
      if (!existing) {
        newErrors.push({
          rowIndex,
          code,
          cost_raw,
          error: `Material "${code}" não encontrado.`,
        });
        continue;
      }

      newMatched.push({
        rowIndex,
        code,
        material_id: existing.id,
        current_cost: existing.unit_cost,
        new_cost: cost,
      });
    }

    if (newMatched.length + newErrors.length === 0) {
      setParseError('Nenhuma linha de dados encontrada.');
      return;
    }

    setMatched(newMatched);
    setErrors(newErrors);
    setSelected(new Set(newMatched.map((r) => r.rowIndex)));
    setStep('preview');
  }

  function toggleRow(rowIndex: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(rowIndex)) next.delete(rowIndex);
      else next.add(rowIndex);
      return next;
    });
  }

  function toggleAll(checked: boolean) {
    setSelected(checked ? new Set(matched.map((r) => r.rowIndex)) : new Set());
  }

  function handleConfirm() {
    const rows: PriceUpdateRow[] = matched
      .filter((r) => selected.has(r.rowIndex))
      .map(({ material_id, new_cost }) => ({ material_id, unit_cost: new_cost }));

    setStep('updating');
    startTransition(async () => {
      const r = await updatePricesBatchAction(rows);
      setResult(r);
      setStep('done');
    });
  }

  function handleErrorReport() {
    const header = 'linha,codigo,custo_unitario,erro';
    const lines = errors.map((r) =>
      [r.rowIndex, r.code, r.cost_raw, r.error]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(','),
    );
    downloadCSV('erros-precos.csv', [header, ...lines].join('\n'));
  }

  const allSelected = matched.length > 0 && matched.every((r) => selected.has(r.rowIndex));

  return (
    <Modal
      open={open}
      onClose={step === 'updating' ? () => {} : handleClose}
      title="Atualizar preços em lote"
      size="lg"
      className="max-w-3xl"
    >
      {/* ── Upload ── */}
      {step === 'upload' && (
        <div className="space-y-4">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files[0];
              if (file) processFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-card p-10 text-center cursor-pointer transition-colors
              ${dragging ? 'border-primary bg-primary/5' : 'border-DEFAULT hover:border-primary'}`}
          >
            <p className="font-sans text-ink-secondary">
              Arraste um arquivo <span className="font-mono">.csv</span> aqui
            </p>
            <p className="font-sans text-xs text-ink-muted mt-1">ou clique para selecionar</p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) processFile(file);
                e.target.value = '';
              }}
            />
          </div>

          {parseError && (
            <p className="font-sans text-sm text-danger text-center">{parseError}</p>
          )}

          <p className="font-sans text-xs text-ink-muted">
            Colunas: <span className="font-mono">codigo, custo_unitario</span>. Use ponto como separador decimal (ex.{' '}
            <span className="font-mono">42.50</span>). Materiais não encontrados são listados como erro.
            <strong> Insumos de atividades existentes não são alterados.</strong>
          </p>

          <div className="flex gap-2 justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => downloadCSV('template-precos.csv', TEMPLATE_CSV)}
              type="button"
            >
              Baixar template
            </Button>
            <Button variant="ghost" onClick={handleClose} type="button">
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {/* ── Preview ── */}
      {step === 'preview' && (
        <div className="space-y-4">
          <Tabs defaultValue="update">
            <TabList>
              <Tab value="update">Serão atualizados ({matched.length})</Tab>
              <Tab value="errors">Não encontrados / erros ({errors.length})</Tab>
            </TabList>

            <TabPanel value="update">
              {matched.length === 0 ? (
                <p className="font-sans text-sm text-ink-secondary py-4">
                  Nenhum material encontrado para atualizar.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <THead>
                      <Tr>
                        <Th className="w-10">
                          <input
                            type="checkbox"
                            checked={allSelected}
                            onChange={(e) => toggleAll(e.target.checked)}
                            aria-label="Selecionar todos"
                            className="cursor-pointer"
                          />
                        </Th>
                        <Th className="w-28">Código</Th>
                        <Th>Preço atual</Th>
                        <Th>Novo preço</Th>
                      </Tr>
                    </THead>
                    <TBody>
                      {matched.map((r) => (
                        <Tr
                          key={r.rowIndex}
                          className={selected.has(r.rowIndex) ? '' : 'opacity-40'}
                        >
                          <Td>
                            <input
                              type="checkbox"
                              checked={selected.has(r.rowIndex)}
                              onChange={() => toggleRow(r.rowIndex)}
                              aria-label={`Selecionar ${r.code}`}
                              className="cursor-pointer"
                            />
                          </Td>
                          <Td className="font-mono">{r.code}</Td>
                          <Td>{formatCost(r.current_cost)}</Td>
                          <Td>{formatCost(r.new_cost)}</Td>
                        </Tr>
                      ))}
                    </TBody>
                  </Table>
                </div>
              )}
            </TabPanel>

            <TabPanel value="errors">
              {errors.length === 0 ? (
                <p className="font-sans text-sm text-ink-secondary py-4">Nenhum erro.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <THead>
                      <Tr>
                        <Th className="w-16">Linha</Th>
                        <Th className="w-28">Código</Th>
                        <Th>Erro</Th>
                      </Tr>
                    </THead>
                    <TBody>
                      {errors.map((r) => (
                        <Tr key={r.rowIndex}>
                          <Td className="font-mono">{r.rowIndex}</Td>
                          <Td className="font-mono">{r.code || '—'}</Td>
                          <Td>
                            <span className="text-danger text-sm">{r.error}</span>
                          </Td>
                        </Tr>
                      ))}
                    </TBody>
                  </Table>
                </div>
              )}
            </TabPanel>
          </Tabs>

          <div className="flex items-center gap-2 justify-between pt-2 border-t border-DEFAULT">
            <div>
              {errors.length > 0 && (
                <Button variant="ghost" size="sm" onClick={handleErrorReport} type="button">
                  Baixar erros
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={handleClose} disabled={pending} type="button">
                Cancelar
              </Button>
              <Button
                onClick={handleConfirm}
                disabled={selected.size === 0 || pending}
                loading={pending}
                type="button"
                data-testid="price-update-confirm-button"
              >
                Atualizar {selected.size} preço{selected.size !== 1 ? 's' : ''}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Updating ── */}
      {step === 'updating' && (
        <div className="py-12 text-center">
          <p className="font-sans text-ink-secondary">Atualizando preços…</p>
        </div>
      )}

      {/* ── Done ── */}
      {step === 'done' && result && (
        <div className="space-y-4">
          {result.error ? (
            <p className="font-sans text-danger">Erro: {result.error}</p>
          ) : (
            <div className="space-y-1">
              <p className="font-sans text-success">
                {result.updated} preço{result.updated !== 1 ? 's' : ''} atualizado
                {result.updated !== 1 ? 's' : ''}.
              </p>
              {errors.length > 0 && (
                <p className="font-sans text-ink-secondary text-sm">
                  {errors.length} linha{errors.length !== 1 ? 's' : ''} não processada
                  {errors.length !== 1 ? 's' : ''}.
                </p>
              )}
              <p className="font-sans text-xs text-ink-muted mt-2">
                Insumos de atividades existentes não foram alterados.
              </p>
            </div>
          )}

          <div className="flex gap-2 justify-between">
            <div>
              {errors.length > 0 && (
                <Button variant="ghost" size="sm" onClick={handleErrorReport} type="button">
                  Baixar relatório de erros
                </Button>
              )}
            </div>
            <Button onClick={handleClose} data-testid="price-update-done-button">
              Fechar
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
