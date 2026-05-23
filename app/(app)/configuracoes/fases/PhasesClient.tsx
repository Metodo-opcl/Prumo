'use client';

import { useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { TBody, Table, Td, Th, THead, Tr } from '@/components/ui/table';
import { Toggle } from '@/components/ui/toggle';
import type { Phase } from '@/lib/types/database';

import {
  type ActionResult,
  createPhaseAction,
  deletePhaseAction,
  movePhaseAction,
  togglePhaseActiveAction,
  updatePhaseAction,
} from './actions';

type AsyncAction = () => Promise<ActionResult>;

export function PhasesClient({
  phases,
  usage,
}: {
  phases: Phase[];
  usage: Record<string, number>;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Phase | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: AsyncAction, after?: (r: ActionResult) => void) {
    setError(null);
    startTransition(async () => {
      const r = await action();
      if (r.error) setError(r.error);
      after?.(r);
    });
  }

  return (
    <>
      {/* Form de criar */}
      <Card className="mb-6">
        <form
          action={(fd) =>
            run(() => createPhaseAction(fd), (r) => {
              if (r.ok) {
                (
                  document.getElementById('new-phase-form') as HTMLFormElement
                )?.reset();
              }
            })
          }
          id="new-phase-form"
          className="flex flex-wrap gap-3 items-end"
        >
          <div className="grow min-w-[200px]">
            <Label htmlFor="new-name">Nome da fase</Label>
            <Input
              id="new-name"
              name="name"
              required
              placeholder="Ex.: Estrutura Pesada"
              data-testid="new-phase-name"
            />
          </div>
          <div>
            <Label htmlFor="new-color">Cor</Label>
            <input
              id="new-color"
              name="color"
              type="color"
              defaultValue="#2D4A2D"
              className="h-11 w-14 rounded border cursor-pointer"
              aria-label="Cor da fase"
            />
          </div>
          <Button
            type="submit"
            loading={pending}
            data-testid="new-phase-submit"
          >
            Adicionar
          </Button>
        </form>
        {error && <FormError className="mt-2">{error}</FormError>}
      </Card>

      {/* Tabela */}
      <Card className="p-0 overflow-hidden">
        {phases.length === 0 ? (
          <p className="p-8 text-center text-ink-secondary">
            Nenhuma fase ainda. Crie a primeira acima.
          </p>
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th className="w-28">Ordem</Th>
                <Th>Nome</Th>
                <Th className="w-36">Atividades</Th>
                <Th className="w-24">Status</Th>
                <Th className="w-40 text-right">Ações</Th>
              </Tr>
            </THead>
            <TBody>
              {phases.map((p, idx) => {
                const inEdit = editing === p.id;
                const count = usage[p.id] ?? 0;
                return (
                  <Tr key={p.id} data-testid={`phase-row-${p.id}`}>
                    <Td>
                      <div className="flex gap-1">
                        <ArrowButton
                          dir="up"
                          disabled={idx === 0 || pending}
                          onClick={() =>
                            run(() => movePhaseAction(p.id, 'up'))
                          }
                        />
                        <ArrowButton
                          dir="down"
                          disabled={idx === phases.length - 1 || pending}
                          onClick={() =>
                            run(() => movePhaseAction(p.id, 'down'))
                          }
                        />
                      </div>
                    </Td>
                    <Td>
                      {inEdit ? (
                        <EditPhaseRow
                          phase={p}
                          onCancel={() => setEditing(null)}
                          onSubmit={(fd) =>
                            run(
                              () => updatePhaseAction(fd),
                              (r) => {
                                if (r.ok) setEditing(null);
                              },
                            )
                          }
                        />
                      ) : (
                        <span className="inline-flex items-center gap-2">
                          {p.color && (
                            <span
                              aria-hidden="true"
                              className="inline-block w-4 h-4 rounded border"
                              style={{ backgroundColor: p.color }}
                            />
                          )}
                          <span className={p.active ? '' : 'text-ink-muted'}>
                            {p.name}
                          </span>
                        </span>
                      )}
                    </Td>
                    <Td className="font-mono text-xs text-ink-muted">
                      {count > 0 ? `${count}` : '—'}
                    </Td>
                    <Td>
                      <Toggle
                        checked={p.active}
                        onCheckedChange={(active) =>
                          run(() => togglePhaseActiveAction(p.id, active))
                        }
                        size="sm"
                        label={p.active ? 'Ativa' : 'Inativa'}
                      />
                    </Td>
                    <Td>
                      {!inEdit && (
                        <div className="flex gap-1 justify-end">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditing(p.id)}
                          >
                            Editar
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleting(p)}
                          >
                            Excluir
                          </Button>
                        </div>
                      )}
                    </Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir fase?"
        description={
          deleting
            ? (usage[deleting.id] ?? 0) > 0
              ? `"${deleting.name}" tem ${usage[deleting.id]} atividade(s) vinculada(s). Os vínculos serão removidos; as atividades em si não são afetadas.`
              : `"${deleting.name}" não tem atividades vinculadas.`
            : ''
        }
      >
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" onClick={() => setDeleting(null)}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            loading={pending}
            onClick={() => {
              if (!deleting) return;
              const id = deleting.id;
              setDeleting(null);
              run(() => deletePhaseAction(id));
            }}
          >
            Excluir
          </Button>
        </div>
      </Modal>
    </>
  );
}

function ArrowButton({
  dir,
  disabled,
  onClick,
}: {
  dir: 'up' | 'down';
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === 'up' ? 'Mover para cima' : 'Mover para baixo'}
      className="px-2 py-1 rounded border text-sm disabled:opacity-30 hover:bg-surface"
    >
      {dir === 'up' ? '↑' : '↓'}
    </button>
  );
}

function EditPhaseRow({
  phase,
  onCancel,
  onSubmit,
}: {
  phase: Phase;
  onCancel: () => void;
  onSubmit: (fd: FormData) => void;
}) {
  return (
    <form action={onSubmit} className="inline-flex items-center gap-2">
      <input type="hidden" name="id" value={phase.id} />
      <input
        type="color"
        name="color"
        defaultValue={phase.color ?? '#2D4A2D'}
        className="h-9 w-12 rounded border cursor-pointer"
        aria-label="Cor"
      />
      <Input
        name="name"
        defaultValue={phase.name}
        required
        className="h-9 max-w-xs"
      />
      <Button type="submit" size="sm">
        Salvar
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
        Cancelar
      </Button>
    </form>
  );
}
