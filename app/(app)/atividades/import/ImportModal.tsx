'use client';

import { useMemo, useState, useTransition } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Modal } from '@/components/ui/modal';
import { TBody, Table, Td, Th, THead, Tr } from '@/components/ui/table';
import { Tab, TabList, TabPanel, Tabs } from '@/components/ui/tabs';
import { parseCSV, stringifyCSV } from '@/lib/csv';
import type {
  Activity,
  ActivityCategory,
  Phase,
  Unit,
} from '@/lib/types/database';

import {
  type ImportPayload,
  type ImportResult,
  type ImportRow,
  importActivitiesAction,
} from './actions';

const REQUIRED_HEADERS = ['codigo', 'nome', 'unidade', 'categoria'] as const;
const ALL_HEADERS = [
  'codigo',
  'nome',
  'descricao',
  'unidade',
  'categoria',
  'fases',
  'indice_produtividade',
  'alertas_dias',
] as const;

type Row =
  | {
      kind: 'error';
      lineNo: number;
      raw: Record<string, string>;
      message: string;
    }
  | {
      kind: 'create';
      lineNo: number;
      raw: Record<string, string>;
      data: ImportRow;
      newCategory: boolean;
      newPhases: string[];
    }
  | {
      kind: 'update';
      lineNo: number;
      raw: Record<string, string>;
      data: ImportRow & { id: string };
      newCategory: boolean;
      newPhases: string[];
    };

export function ImportModal({
  open,
  onClose,
  units,
  categories,
  phases,
  existingActivities,
}: {
  open: boolean;
  onClose: () => void;
  units: Unit[];
  categories: ActivityCategory[];
  phases: Phase[];
  existingActivities: Pick<Activity, 'id' | 'code'>[];
}) {
  const [parsedRows, setParsedRows] = useState<Row[] | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, startTransition] = useTransition();

  const unitByAbbr = useMemo(() => {
    const m: Record<string, string> = {};
    for (const u of units) m[u.abbreviation.toLowerCase()] = u.id;
    return m;
  }, [units]);

  const categoryNames = useMemo(
    () => new Set(categories.map((c) => c.name.toLowerCase())),
    [categories],
  );
  const phaseNames = useMemo(
    () => new Set(phases.map((p) => p.name.toLowerCase())),
    [phases],
  );
  const activityByCode = useMemo(() => {
    const m: Record<string, string> = {};
    for (const a of existingActivities) m[a.code] = a.id;
    return m;
  }, [existingActivities]);

  function reset() {
    setParsedRows(null);
    setParseError(null);
    setResult(null);
  }

  async function handleFile(file: File) {
    setParseError(null);
    setResult(null);
    try {
      const text = await file.text();
      const matrix = parseCSV(text);
      if (matrix.length < 2) {
        setParseError('Arquivo vazio ou sem linhas de dados.');
        return;
      }
      const header = matrix[0].map((h) => h.trim().toLowerCase());
      const missing = REQUIRED_HEADERS.filter((h) => !header.includes(h));
      if (missing.length > 0) {
        setParseError(
          `Cabeçalho faltando: ${missing.join(', ')}. Esperado: ${ALL_HEADERS.join(', ')}.`,
        );
        return;
      }
      const rows: Row[] = [];
      for (let r = 1; r < matrix.length; r++) {
        const line = matrix[r];
        const raw: Record<string, string> = {};
        header.forEach((h, i) => {
          raw[h] = (line[i] ?? '').trim();
        });
        const lineNo = r + 1;
        rows.push(
          classifyRow(raw, {
            unitByAbbr,
            categoryNames,
            phaseNames,
            activityByCode,
            lineNo,
          }),
        );
      }
      setParsedRows(rows);
    } catch (e) {
      setParseError('Falha ao ler arquivo: ' + String(e));
    }
  }

  const errorRows = parsedRows?.filter((r) => r.kind === 'error') ?? [];
  const createRows = parsedRows?.filter((r) => r.kind === 'create') ?? [];
  const updateRows = parsedRows?.filter((r) => r.kind === 'update') ?? [];

  function downloadErrorReport() {
    const matrix: string[][] = [
      ['linha', 'codigo', 'erro'],
      ...errorRows.map((r) => [
        String(r.lineNo),
        r.raw.codigo ?? '',
        r.kind === 'error' ? r.message : '',
      ]),
    ];
    const csv = stringifyCSV(matrix);
    const blob = new Blob(['﻿' + csv], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'erros-importacao-atividades.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  function commit() {
    if (!parsedRows) return;
    const payload: ImportPayload = {
      creates: parsedRows
        .filter((r): r is Extract<Row, { kind: 'create' }> => r.kind === 'create')
        .map((r) => r.data),
      updates: parsedRows
        .filter((r): r is Extract<Row, { kind: 'update' }> => r.kind === 'update')
        .map((r) => r.data),
    };
    if (payload.creates.length === 0 && payload.updates.length === 0) return;
    startTransition(async () => {
      const r = await importActivitiesAction(payload);
      setResult(r);
    });
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Importar planilha de atividades"
      size="lg"
    >
      {result ? (
        <ResultPanel
          result={result}
          onClose={() => {
            reset();
            onClose();
          }}
        />
      ) : !parsedRows ? (
        <UploadPanel onFile={handleFile} parseError={parseError} />
      ) : (
        <>
          <p className="font-sans text-sm text-ink-secondary mb-3">
            {parsedRows.length} linha(s) lida(s).{' '}
            <Badge variant="success">{createRows.length} novas</Badge>{' '}
            <Badge variant="info">{updateRows.length} atualizadas</Badge>{' '}
            <Badge variant="danger">{errorRows.length} com erro</Badge>
          </p>
          <Tabs defaultValue={errorRows.length > 0 ? 'errors' : 'creates'}>
            <TabList>
              <Tab value="creates">Serão criadas ({createRows.length})</Tab>
              <Tab value="errors">Com erro ({errorRows.length})</Tab>
              <Tab value="updates">
                Serão atualizadas ({updateRows.length})
              </Tab>
            </TabList>

            <TabPanel value="creates">
              <PreviewTable rows={createRows} mode="create" />
            </TabPanel>

            <TabPanel value="errors">
              {errorRows.length > 0 ? (
                <>
                  <div className="max-h-[400px] overflow-y-auto">
                    <Table>
                      <THead>
                        <Tr>
                          <Th className="w-20">Linha</Th>
                          <Th className="w-32">Código</Th>
                          <Th>Erro</Th>
                        </Tr>
                      </THead>
                      <TBody>
                        {errorRows.map((r) => (
                          <Tr key={r.lineNo}>
                            <Td className="font-mono text-xs">{r.lineNo}</Td>
                            <Td className="font-mono text-xs">
                              {r.raw.codigo ?? '—'}
                            </Td>
                            <Td className="text-danger text-sm">
                              {r.kind === 'error' ? r.message : ''}
                            </Td>
                          </Tr>
                        ))}
                      </TBody>
                    </Table>
                  </div>
                  <div className="mt-3">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={downloadErrorReport}
                    >
                      Baixar relatório de erros (.csv)
                    </Button>
                  </div>
                </>
              ) : (
                <p className="text-ink-secondary text-sm">Sem erros.</p>
              )}
            </TabPanel>

            <TabPanel value="updates">
              <PreviewTable rows={updateRows} mode="update" />
            </TabPanel>
          </Tabs>

          <div className="flex gap-2 justify-end mt-4 pt-4 border-t">
            <Button variant="ghost" onClick={reset}>
              Carregar outro arquivo
            </Button>
            <Button
              loading={pending}
              disabled={createRows.length === 0 && updateRows.length === 0}
              onClick={commit}
              data-testid="import-commit"
            >
              Confirmar ({createRows.length + updateRows.length} atividades)
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}

function UploadPanel({
  onFile,
  parseError,
}: {
  onFile: (f: File) => void;
  parseError: string | null;
}) {
  const [dragOver, setDragOver] = useState(false);
  return (
    <div>
      <label
        htmlFor="csv-input"
        className={`block border-2 border-dashed rounded p-8 text-center cursor-pointer transition-colors ${
          dragOver ? 'border-primary bg-primary/5' : 'border-strong'
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const f = e.dataTransfer.files[0];
          if (f) onFile(f);
        }}
      >
        <p className="font-sans text-ink">
          Arraste um arquivo{' '}
          <code className="font-mono text-xs">.csv</code> ou clique para
          selecionar.
        </p>
        <p className="font-sans text-xs text-ink-muted mt-2">
          Cabeçalho esperado:{' '}
          <code className="font-mono">
            codigo, nome, descricao, unidade, categoria, fases,
            indice_produtividade, alertas_dias
          </code>
          .
        </p>
        <input
          type="file"
          accept=".csv,text/csv"
          id="csv-input"
          data-testid="csv-input"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
          }}
        />
      </label>

      {parseError && <FormError className="mt-3">{parseError}</FormError>}

      <p className="text-center mt-4">
        <a
          href="/atividades-import-template.csv"
          download
          className="text-primary text-sm underline underline-offset-2"
        >
          Baixar template CSV de exemplo
        </a>
      </p>
    </div>
  );
}

function PreviewTable({
  rows,
  mode,
}: {
  rows: Row[];
  mode: 'create' | 'update';
}) {
  if (rows.length === 0) {
    return (
      <p className="text-ink-secondary text-sm">
        Nenhuma atividade {mode === 'create' ? 'nova' : 'atualizada'}.
      </p>
    );
  }
  return (
    <div className="max-h-[400px] overflow-y-auto">
      <Table>
        <THead>
          <Tr>
            <Th className="w-12">#</Th>
            <Th className="w-24">Código</Th>
            <Th>Nome</Th>
            <Th>Categoria</Th>
            <Th>Fases</Th>
          </Tr>
        </THead>
        <TBody>
          {rows.map((r) => {
            if (r.kind === 'error') return null;
            return (
              <Tr key={r.lineNo}>
                <Td className="font-mono text-xs">{r.lineNo}</Td>
                <Td className="font-mono text-xs">{r.data.code}</Td>
                <Td>{r.data.name}</Td>
                <Td>
                  {r.data.category_name}{' '}
                  {r.newCategory && <Badge variant="success">nova</Badge>}
                </Td>
                <Td>
                  {r.data.phase_names.length === 0 ? (
                    '—'
                  ) : (
                    <span className="inline-flex flex-wrap gap-1">
                      {r.data.phase_names.map((p) => (
                        <span
                          key={p}
                          className="inline-flex items-center gap-1"
                        >
                          <span className="font-sans text-xs">{p}</span>
                          {r.newPhases.includes(p) && (
                            <Badge variant="success">nova</Badge>
                          )}
                        </span>
                      ))}
                    </span>
                  )}
                </Td>
              </Tr>
            );
          })}
        </TBody>
      </Table>
    </div>
  );
}

function ResultPanel({
  result,
  onClose,
}: {
  result: ImportResult;
  onClose: () => void;
}) {
  if (result.error) {
    return (
      <div>
        <p className="text-danger">{result.error}</p>
        <div className="flex justify-end mt-4">
          <Button onClick={onClose}>Fechar</Button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="grid grid-cols-3 gap-3">
        <StatCard
          title="Criadas"
          value={result.created ?? 0}
          variant="success"
        />
        <StatCard
          title="Atualizadas"
          value={result.updated ?? 0}
          variant="info"
        />
        <StatCard
          title="Falhas"
          value={result.failed ?? 0}
          variant={(result.failed ?? 0) > 0 ? 'danger' : 'neutral'}
        />
      </div>
      {result.errors && result.errors.length > 0 && (
        <div className="mt-4">
          <p className="font-sans text-sm text-ink-secondary mb-2">
            Erros:
          </p>
          <ul className="space-y-1 max-h-40 overflow-y-auto">
            {result.errors.map((e, i) => (
              <li key={i} className="font-mono text-xs">
                <span className="text-danger">{e.code}</span>: {e.message}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex justify-end mt-4">
        <Button onClick={onClose} data-testid="import-close">
          Fechar
        </Button>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  variant,
}: {
  title: string;
  value: number;
  variant: 'success' | 'info' | 'danger' | 'neutral';
}) {
  const cls: Record<typeof variant, string> = {
    success: 'bg-success text-ink-on-dark',
    info: 'bg-info text-ink-on-dark',
    danger: 'bg-danger text-ink-on-dark',
    neutral: 'bg-border text-ink',
  };
  return (
    <div className={`rounded p-4 text-center ${cls[variant]}`}>
      <div className="font-display text-3xl">{value}</div>
      <div className="font-mono text-xs uppercase tracking-wide mt-1">
        {title}
      </div>
    </div>
  );
}

// ============================================================
// classifyRow
// ============================================================

function classifyRow(
  raw: Record<string, string>,
  ctx: {
    unitByAbbr: Record<string, string>;
    categoryNames: Set<string>;
    phaseNames: Set<string>;
    activityByCode: Record<string, string>;
    lineNo: number;
  },
): Row {
  const code = raw.codigo ?? '';
  const name = raw.nome ?? '';
  const desc = raw.descricao ?? '';
  const unitAbbr = raw.unidade ?? '';
  const categoryName = raw.categoria ?? '';
  const phaseNamesStr = raw.fases ?? '';
  const indStr = raw.indice_produtividade ?? '';
  const alertStr = raw.alertas_dias ?? '';

  if (!code) {
    return { kind: 'error', lineNo: ctx.lineNo, raw, message: 'Código obrigatório.' };
  }
  if (!name) {
    return { kind: 'error', lineNo: ctx.lineNo, raw, message: 'Nome obrigatório.' };
  }
  const unitId = ctx.unitByAbbr[unitAbbr.toLowerCase()];
  if (!unitId) {
    return {
      kind: 'error',
      lineNo: ctx.lineNo,
      raw,
      message: `Unidade "${unitAbbr}" não encontrada.`,
    };
  }
  if (!categoryName) {
    return {
      kind: 'error',
      lineNo: ctx.lineNo,
      raw,
      message: 'Categoria obrigatória.',
    };
  }

  const phaseList = phaseNamesStr
    .split('|')
    .map((p) => p.trim())
    .filter(Boolean);

  let productivityManual: number | null = null;
  if (indStr) {
    const v = Number(indStr.replace(',', '.'));
    if (!Number.isFinite(v)) {
      return {
        kind: 'error',
        lineNo: ctx.lineNo,
        raw,
        message: `indice_produtividade inválido: "${indStr}".`,
      };
    }
    productivityManual = v;
  }

  let alertDays = 2;
  if (alertStr) {
    const v = Number(alertStr);
    if (!Number.isInteger(v) || v < 0) {
      return {
        kind: 'error',
        lineNo: ctx.lineNo,
        raw,
        message: `alertas_dias inválido: "${alertStr}".`,
      };
    }
    alertDays = v;
  }

  const data: ImportRow = {
    code,
    name,
    description: desc || undefined,
    unit_id: unitId,
    category_name: categoryName,
    phase_names: phaseList,
    productivity_manual: productivityManual,
    alert_days: alertDays,
  };

  const newCategory = !ctx.categoryNames.has(categoryName.toLowerCase());
  const newPhases = phaseList.filter(
    (p) => !ctx.phaseNames.has(p.toLowerCase()),
  );

  const existingId = ctx.activityByCode[code];
  if (existingId) {
    return {
      kind: 'update',
      lineNo: ctx.lineNo,
      raw,
      data: { ...data, id: existingId },
      newCategory,
      newPhases,
    };
  }
  return {
    kind: 'create',
    lineNo: ctx.lineNo,
    raw,
    data,
    newCategory,
    newPhases,
  };
}
