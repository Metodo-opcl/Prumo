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
import type { MaterialGroup } from '@/lib/types/database';

import {
  type ActionResult,
  createMaterialGroupAction,
  deleteMaterialGroupAction,
  moveMaterialGroupAction,
  toggleMaterialGroupActiveAction,
  updateMaterialGroupAction,
} from './actions';

type AsyncAction = () => Promise<ActionResult>;

export function MaterialGroupsClient({
  groups,
  usage,
}: {
  groups: MaterialGroup[];
  usage: Record<string, number>;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<MaterialGroup | null>(null);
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

  const deletingUsage = deleting ? (usage[deleting.id] ?? 0) : 0;
  const canDelete = deletingUsage === 0;

  return (
    <>
      <Card className="mb-6">
        <form
          action={(fd) =>
            run(
              () => createMaterialGroupAction(fd),
              (r) => {
                if (r.ok) {
                  (
                    document.getElementById(
                      'new-group-form',
                    ) as HTMLFormElement
                  )?.reset();
                }
              },
            )
          }
          id="new-group-form"
          className="flex flex-wrap gap-3 items-end"
        >
          <div className="grow min-w-[260px]">
            <Label htmlFor="new-name">Nome do grupo</Label>
            <Input
              id="new-name"
              name="name"
              required
              placeholder="Ex.: Hidráulica"
              data-testid="new-group-name"
            />
          </div>
          <Button
            type="submit"
            loading={pending}
            data-testid="new-group-submit"
          >
            Adicionar
          </Button>
        </form>
        {error && <FormError className="mt-2">{error}</FormError>}
      </Card>

      <Card className="p-0 overflow-hidden">
        {groups.length === 0 ? (
          <p className="p-8 text-center text-ink-secondary">
            Nenhum grupo ainda. Crie o primeiro acima.
          </p>
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th className="w-28">Ordem</Th>
                <Th>Nome</Th>
                <Th className="w-36">Materiais</Th>
                <Th className="w-24">Status</Th>
                <Th className="w-40 text-right">Ações</Th>
              </Tr>
            </THead>
            <TBody>
              {groups.map((g, idx) => {
                const inEdit = editing === g.id;
                const count = usage[g.id] ?? 0;
                return (
                  <Tr key={g.id} data-testid={`group-row-${g.id}`}>
                    <Td>
                      <div className="flex gap-1">
                        <ArrowButton
                          dir="up"
                          disabled={idx === 0 || pending}
                          onClick={() =>
                            run(() => moveMaterialGroupAction(g.id, 'up'))
                          }
                        />
                        <ArrowButton
                          dir="down"
                          disabled={idx === groups.length - 1 || pending}
                          onClick={() =>
                            run(() => moveMaterialGroupAction(g.id, 'down'))
                          }
                        />
                      </div>
                    </Td>
                    <Td>
                      {inEdit ? (
                        <EditRow
                          group={g}
                          onCancel={() => setEditing(null)}
                          onSubmit={(fd) =>
                            run(
                              () => updateMaterialGroupAction(fd),
                              (r) => {
                                if (r.ok) setEditing(null);
                              },
                            )
                          }
                        />
                      ) : (
                        <span className={g.active ? '' : 'text-ink-muted'}>
                          {g.name}
                        </span>
                      )}
                    </Td>
                    <Td className="font-mono text-xs text-ink-muted">
                      {count > 0 ? `${count}` : '—'}
                    </Td>
                    <Td>
                      <Toggle
                        checked={g.active}
                        onCheckedChange={(active) =>
                          run(() =>
                            toggleMaterialGroupActiveAction(g.id, active),
                          )
                        }
                        size="sm"
                        label={g.active ? 'Ativo' : 'Inativo'}
                      />
                    </Td>
                    <Td>
                      {!inEdit && (
                        <div className="flex gap-1 justify-end">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditing(g.id)}
                          >
                            Editar
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleting(g)}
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
        title="Excluir grupo?"
        description={
          deleting
            ? canDelete
              ? `"${deleting.name}" não está em uso. Esta ação é definitiva.`
              : `"${deleting.name}" tem ${deletingUsage} material(is) vinculado(s). Desative-o em vez de excluir.`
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
            disabled={!canDelete}
            onClick={() => {
              if (!deleting) return;
              const id = deleting.id;
              setDeleting(null);
              run(() => deleteMaterialGroupAction(id));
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

function EditRow({
  group,
  onCancel,
  onSubmit,
}: {
  group: MaterialGroup;
  onCancel: () => void;
  onSubmit: (fd: FormData) => void;
}) {
  return (
    <form action={onSubmit} className="inline-flex items-center gap-2">
      <input type="hidden" name="id" value={group.id} />
      <Input
        name="name"
        defaultValue={group.name}
        required
        className="h-9 max-w-sm"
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
