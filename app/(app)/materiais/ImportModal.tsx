'use client';

import { useRef, useState, useTransition } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Tab, TabList, TabPanel, Tabs } from '@/components/ui/tabs';
import { TBody, Table, Td, Th, THead, Tr } from '@/components/ui/table';
import type { Material, Unit } from '@/lib/types/database';

import {
  importMaterialsAction,
  type ImportCreateRow,
  type ImportResult,
  type ImportUpdateRow,
} from './import-action';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type GoodRow = {
  rowIndex: number;
  code: string;
  description: string;
  detailed_description: string | null;
  group_name: string;
  unit_id: string;
  unit_abbreviation: string;
  unit_cost: number | null;
  active: boolean;
  isUpdate: boolean;
  existing_id: string | null;
};

type ErrorRow = {
  rowIndex: number;
  code: string;
  description: string;
  group_name: string;
  unit_abbreviation: string;
  unit_cost_raw: string;
  error: string;
};

type Step = 'upload' | 'preview' | 'importing' | 'done';

// ---------------------------------------------------------------------------
// CSV template
// ---------------------------------------------------------------------------

// Custo usa ponto decimal no template (CSV usa virgula como delimitador).
const TEMPLATE_CSV = [
  'codigo,descricao,descricao_detalhada,grupo,unidade,custo_unitario,ativo',
  '00125,ARGAMASSA AC3 - 30KG,,Material,sc,42.50,sim',
  '00126,CIMENTO CP5 - 50KG,,Material,sc,,sim',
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
    // Handle trailing comma
    if (line.endsWith(',')) cols.push('');
    rows.push(cols);
  }
  return rows;
}

/**
 * Parseia custo aceito ponto (42.50) e vírgula (42,50 / 1.250,00).
 * Com vírgula: trata ponto como separador de milhar → remove, troca vírgula
 * por ponto. Sem vírgula: usa ponto diretamente (padrão internacional).
 */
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

function parseActive(raw: string): boolean {
  const s = raw.trim().toLowerCase();
  if (s === 'não' || s === 'nao' || s === 'n' || s === 'false' || s === '0') {
    return false;
  }
  return true; // empty or "sim" / "s" / "true" / "1" → active
}

function downloadCSV(filename: string, content: string) {
  const bom = '﻿'; // UTF-8 BOM for Excel compatibility
  const blob = new Blob([bom + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ImportModal({
  open,
  onClose,
  materials,
  units,
}: {
  open: boolean;
  onClose: () => void;
  materials: Material[];
  units: Unit[];
}) {
  const [step, setStep] = useState<Step>('upload');
  const [parseError, setParseError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const [toCreate, setToCreate] = useState<GoodRow[]>([]);
  const [toUpdate, setToUpdate] = useState<GoodRow[]>([]);
  const [errors, setErrors] = useState<ErrorRow[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, startTransition] = useTransition();

  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleClose() {
    setStep('upload');
    setParseError(null);
    setToCreate([]);
    setToUpdate([]);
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
    reader.onload = (e) => {
      const text = e.target?.result as string;
      processCSV(text);
    };
    reader.readAsText(file, 'utf-8');
  }

  function processCSV(text: string) {
    setParseError(null);
    const rows = parseCSV(text);
    if (rows.length === 0) {
      setParseError('Arquivo vazio.');
      return;
    }

    const header = rows[0].map((h) => h.trim().toLowerCase());
    const required = ['codigo', 'descricao', 'unidade'];
    const missing = required.filter((h) => !header.includes(h));
    if (missing.length > 0) {
      setParseError(`Cabeçalho inválido — colunas obrigatórias ausentes: ${missing.join(', ')}.`);
      return;
    }

    const col = (name: string) => header.indexOf(name);
    const iCodigo = col('codigo');
    const iDescricao = col('descricao');
    const iDetalhada = col('descricao_detalhada');
    const iGrupo = col('grupo');
    const iUnidade = col('unidade');
    const iCusto = col('custo_unitario');
    const iAtivo = col('ativo');

    const materialByCode: Record<string, Material> = {};
    for (const m of materials) {
      materialByCode[m.code.trim().toLowerCase()] = m;
    }

    const unitByAbbr: Record<string, Unit> = {};
    for (const u of units) {
      unitByAbbr[u.abbreviation.trim().toLowerCase()] = u;
    }

    const newCreate: GoodRow[] = [];
    const newUpdate: GoodRow[] = [];
    const newErrors: ErrorRow[] = [];

    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const get = (idx: number) => (idx >= 0 ? (r[idx] ?? '').trim() : '');

      const code = get(iCodigo);
      const description = get(iDescricao);
      const group_name = get(iGrupo) || 'Outros';
      const unit_abbreviation = get(iUnidade);
      const unit_cost_raw = get(iCusto);
      const detailed_description = get(iDetalhada) || null;
      const active = parseActive(get(iAtivo));

      const rowIndex = i + 1; // 1-based line number including header

      const errorRow: ErrorRow = {
        rowIndex,
        code,
        description,
        group_name,
        unit_abbreviation,
        unit_cost_raw,
        error: '',
      };

      if (!code) {
        newErrors.push({ ...errorRow, error: 'Código obrigatório.' });
        continue;
      }
      if (!description || description.length < 2) {
        newErrors.push({
          ...errorRow,
          error: description ? 'Descrição deve ter 2+ caracteres.' : 'Descrição obrigatória.',
        });
        continue;
      }
      if (!unit_abbreviation) {
        newErrors.push({ ...errorRow, error: 'Unidade obrigatória.' });
        continue;
      }

      const unit = unitByAbbr[unit_abbreviation.toLowerCase()];
      if (!unit) {
        newErrors.push({
          ...errorRow,
          error: `Unidade "${unit_abbreviation}" não encontrada.`,
        });
        continue;
      }

      const { cost, error: costError } = parseCost(unit_cost_raw);
      if (costError) {
        newErrors.push({ ...errorRow, error: costError });
        continue;
      }

      const existing = materialByCode[code.toLowerCase()];

      const goodRow: GoodRow = {
        rowIndex,
        code,
        description,
        detailed_description,
        group_name,
        unit_id: unit.id,
        unit_abbreviation: unit.abbreviation,
        unit_cost: cost,
        active,
        isUpdate: !!existing,
        existing_id: existing?.id ?? null,
      };

      if (existing) {
        newUpdate.push(goodRow);
      } else {
        newCreate.push(goodRow);
      }
    }

    if (newCreate.length + newUpdate.length + newErrors.length === 0) {
      setParseError('Nenhuma linha de dados encontrada.');
      return;
    }

    setToCreate(newCreate);
    setToUpdate(newUpdate);
    setErrors(newErrors);
    setSelected(
      new Set([
        ...newCreate.map((r) => r.rowIndex),
        ...newUpdate.map((r) => r.rowIndex),
      ]),
    );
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

  function toggleAll(rows: GoodRow[], checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const r of rows) {
        if (checked) next.add(r.rowIndex);
        else next.delete(r.rowIndex);
      }
      return next;
    });
  }

  function handleConfirm() {
    const filteredCreate: ImportCreateRow[] = toCreate
      .filter((r) => selected.has(r.rowIndex))
      .map(({ code, description, detailed_description, group_name, unit_id, unit_cost, active }) => ({
        code,
        description,
        detailed_description,
        group_name,
        unit_id,
        unit_cost,
        active,
      }));

    const filteredUpdate: ImportUpdateRow[] = toUpdate
      .filter((r) => selected.has(r.rowIndex) && r.existing_id)
      .map(({ code, description, detailed_description, group_name, unit_id, unit_cost, active, existing_id }) => ({
        code,
        description,
        detailed_description,
        group_name,
        unit_id,
        unit_cost,
        active,
        existing_id: existing_id!,
      }));

    setStep('importing');
    startTransition(async () => {
      const r = await importMaterialsAction(filteredCreate, filteredUpdate);
      setResult(r);
      setStep('done');
    });
  }

  function handleErrorReport() {
    const header = 'linha,codigo,descricao,grupo,unidade,custo_unitario,erro';
    const lines = errors.map((r) =>
      [r.rowIndex, r.code, r.description, r.group_name, r.unit_abbreviation, r.unit_cost_raw, r.error]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(','),
    );
    downloadCSV('erros-importacao.csv', [header, ...lines].join('\n'));
  }

  const selectedCount = selected.size;
  const totalGood = toCreate.length + toUpdate.length;

  return (
    <Modal
      open={open}
      onClose={step === 'importing' ? () => {} : handleClose}
      title="Importar materiais via CSV"
      size="lg"
      className="max-w-4xl"
    >
      {step === 'upload' && (
        <UploadStep
          parseError={parseError}
          dragging={dragging}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files[0];
            if (file) processFile(file);
          }}
          onPickFile={() => fileInputRef.current?.click()}
          onTemplate={() => downloadCSV('template-materiais.csv', TEMPLATE_CSV)}
          onClose={handleClose}
        >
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
        </UploadStep>
      )}

      {step === 'preview' && (
        <PreviewStep
          toCreate={toCreate}
          toUpdate={toUpdate}
          errors={errors}
          selected={selected}
          onToggleRow={toggleRow}
          onToggleAll={toggleAll}
          selectedCount={selectedCount}
          totalGood={totalGood}
          onConfirm={handleConfirm}
          onErrorReport={errors.length > 0 ? handleErrorReport : undefined}
          onCancel={handleClose}
          pending={pending}
        />
      )}

      {step === 'importing' && (
        <div className="py-12 text-center">
          <p className="font-sans text-ink-secondary">Importando…</p>
        </div>
      )}

      {step === 'done' && result && (
        <DoneStep
          result={result}
          errorCount={errors.length}
          onErrorReport={errors.length > 0 ? handleErrorReport : undefined}
          onClose={handleClose}
        />
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function UploadStep({
  parseError,
  dragging,
  onDragOver,
  onDragLeave,
  onDrop,
  onPickFile,
  onTemplate,
  onClose,
  children,
}: {
  parseError: string | null;
  dragging: boolean;
  onDragOver: React.DragEventHandler;
  onDragLeave: React.DragEventHandler;
  onDrop: React.DragEventHandler;
  onPickFile: () => void;
  onTemplate: () => void;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`
          border-2 border-dashed rounded-card p-10 text-center cursor-pointer transition-colors
          ${dragging ? 'border-primary bg-primary/5' : 'border-DEFAULT hover:border-primary'}
        `}
        onClick={onPickFile}
      >
        <p className="font-sans text-ink-secondary">
          Arraste um arquivo <span className="font-mono">.csv</span> aqui
        </p>
        <p className="font-sans text-xs text-ink-muted mt-1">ou clique para selecionar</p>
        {children}
      </div>

      {parseError && (
        <p className="font-sans text-sm text-danger text-center">{parseError}</p>
      )}

      <p className="font-sans text-xs text-ink-muted">
        Colunas obrigatórias:{' '}
        <span className="font-mono">codigo, descricao, unidade</span>. Opcionais:{' '}
        <span className="font-mono">descricao_detalhada, grupo, custo_unitario, ativo</span>.
        Grupo inexistente é criado automaticamente. Unidade deve corresponder a uma abreviação cadastrada.
      </p>

      <div className="flex gap-2 justify-between">
        <Button variant="ghost" size="sm" onClick={onTemplate} type="button">
          Baixar template
        </Button>
        <Button variant="ghost" onClick={onClose} type="button">
          Cancelar
        </Button>
      </div>
    </div>
  );
}

function PreviewStep({
  toCreate,
  toUpdate,
  errors,
  selected,
  onToggleRow,
  onToggleAll,
  selectedCount,
  totalGood,
  onConfirm,
  onErrorReport,
  onCancel,
  pending,
}: {
  toCreate: GoodRow[];
  toUpdate: GoodRow[];
  errors: ErrorRow[];
  selected: Set<number>;
  onToggleRow: (i: number) => void;
  onToggleAll: (rows: GoodRow[], checked: boolean) => void;
  selectedCount: number;
  totalGood: number;
  onConfirm: () => void;
  onErrorReport?: () => void;
  onCancel: () => void;
  pending: boolean;
}) {
  return (
    <div className="space-y-4">
      <Tabs defaultValue="create">
        <TabList>
          <Tab value="create">Serão criados ({toCreate.length})</Tab>
          <Tab value="update">Serão atualizados ({toUpdate.length})</Tab>
          <Tab value="errors">Com erro ({errors.length})</Tab>
        </TabList>

        <TabPanel value="create">
          <GoodRowsTable
            rows={toCreate}
            selected={selected}
            onToggleRow={onToggleRow}
            onToggleAll={onToggleAll}
            emptyMessage="Nenhum material novo para criar."
          />
        </TabPanel>

        <TabPanel value="update">
          <GoodRowsTable
            rows={toUpdate}
            selected={selected}
            onToggleRow={onToggleRow}
            onToggleAll={onToggleAll}
            emptyMessage="Nenhum material para atualizar."
          />
        </TabPanel>

        <TabPanel value="errors">
          {errors.length === 0 ? (
            <p className="font-sans text-sm text-ink-secondary py-4">
              Nenhum erro.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <THead>
                  <Tr>
                    <Th className="w-16">Linha</Th>
                    <Th className="w-28">Código</Th>
                    <Th>Descrição</Th>
                    <Th>Erro</Th>
                  </Tr>
                </THead>
                <TBody>
                  {errors.map((r) => (
                    <Tr key={r.rowIndex}>
                      <Td className="font-mono">{r.rowIndex}</Td>
                      <Td className="font-mono">{r.code || '—'}</Td>
                      <Td>{r.description || '—'}</Td>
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
        <div className="flex gap-2">
          {onErrorReport && (
            <Button variant="ghost" size="sm" onClick={onErrorReport} type="button">
              Baixar erros
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onCancel} disabled={pending} type="button">
            Cancelar
          </Button>
          <Button
            onClick={onConfirm}
            disabled={selectedCount === 0 || pending}
            loading={pending}
            type="button"
            data-testid="import-confirm-button"
          >
            Importar {selectedCount > 0 ? selectedCount : totalGood} material
            {selectedCount !== 1 ? 'is' : ''}
          </Button>
        </div>
      </div>
    </div>
  );
}

function GoodRowsTable({
  rows,
  selected,
  onToggleRow,
  onToggleAll,
  emptyMessage,
}: {
  rows: GoodRow[];
  selected: Set<number>;
  onToggleRow: (i: number) => void;
  onToggleAll: (rows: GoodRow[], checked: boolean) => void;
  emptyMessage: string;
}) {
  if (rows.length === 0) {
    return (
      <p className="font-sans text-sm text-ink-secondary py-4">{emptyMessage}</p>
    );
  }

  const allSelected = rows.every((r) => selected.has(r.rowIndex));

  return (
    <div className="overflow-x-auto">
      <Table>
        <THead>
          <Tr>
            <Th className="w-10">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={(e) => onToggleAll(rows, e.target.checked)}
                aria-label="Selecionar todos"
                className="cursor-pointer"
              />
            </Th>
            <Th className="w-28">Código</Th>
            <Th>Descrição</Th>
            <Th>Grupo</Th>
            <Th className="w-20">Unidade</Th>
            <Th className="w-28">Custo</Th>
            <Th className="w-16">Ativo</Th>
          </Tr>
        </THead>
        <TBody>
          {rows.map((r) => (
            <Tr
              key={r.rowIndex}
              className={selected.has(r.rowIndex) ? '' : 'opacity-40'}
            >
              <Td>
                <input
                  type="checkbox"
                  checked={selected.has(r.rowIndex)}
                  onChange={() => onToggleRow(r.rowIndex)}
                  aria-label={`Selecionar ${r.code}`}
                  className="cursor-pointer"
                />
              </Td>
              <Td className="font-mono">{r.code}</Td>
              <Td>{r.description}</Td>
              <Td>
                <Badge variant="info">{r.group_name}</Badge>
              </Td>
              <Td className="font-mono">{r.unit_abbreviation}</Td>
              <Td className="font-mono">
                {r.unit_cost != null ? (
                  `R$ ${r.unit_cost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                ) : (
                  <Badge variant="warning">Sem preço</Badge>
                )}
              </Td>
              <Td>
                <Badge variant={r.active ? 'success' : 'neutral'}>
                  {r.active ? 'Sim' : 'Não'}
                </Badge>
              </Td>
            </Tr>
          ))}
        </TBody>
      </Table>
    </div>
  );
}

function DoneStep({
  result,
  errorCount,
  onErrorReport,
  onClose,
}: {
  result: ImportResult;
  errorCount: number;
  onErrorReport?: () => void;
  onClose: () => void;
}) {
  if (result.error) {
    return (
      <div className="space-y-4">
        <p className="font-sans text-danger">Erro na importação: {result.error}</p>
        <div className="flex justify-end">
          <Button variant="ghost" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        {result.created > 0 && (
          <p className="font-sans text-success">
            {result.created} material{result.created !== 1 ? 'is' : ''} criado
            {result.created !== 1 ? 's' : ''}.
          </p>
        )}
        {result.updated > 0 && (
          <p className="font-sans text-ink">
            {result.updated} material{result.updated !== 1 ? 'is' : ''} atualizado
            {result.updated !== 1 ? 's' : ''}.
          </p>
        )}
        {result.created === 0 && result.updated === 0 && (
          <p className="font-sans text-ink-secondary">Nenhum material importado.</p>
        )}
        {errorCount > 0 && (
          <p className="font-sans text-ink-secondary text-sm">
            {errorCount} linha{errorCount !== 1 ? 's' : ''} com erro não importada
            {errorCount !== 1 ? 's' : ''}.
          </p>
        )}
      </div>

      <div className="flex gap-2 justify-between">
        <div>
          {onErrorReport && (
            <Button variant="ghost" size="sm" onClick={onErrorReport} type="button">
              Baixar relatório de erros
            </Button>
          )}
        </div>
        <Button onClick={onClose} data-testid="import-done-button">
          Fechar
        </Button>
      </div>
    </div>
  );
}
