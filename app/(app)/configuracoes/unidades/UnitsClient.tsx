'use client';

import { useState, useTransition } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { TBody, Table, Td, Th, THead, Tr } from '@/components/ui/table';
import type { Unit } from '@/lib/types/database';

import {
  type ActionResult,
  createUnitAction,
  deleteUnitAction,
  updateUnitAction,
} from './actions';

type AsyncAction = () => Promise<ActionResult>;

export function UnitsClient({
  units,
  usage,
}: {
  units: Unit[];
  usage: Record<string, number>;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Unit | null>(null);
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
  const canDelete =
    !!deleting && !deleting.is_system && deletingUsage === 0;

  return (
    <>
      <Card className="mb-6">
        <form
          action={(fd) =>
            run(
              () => createUnitAction(fd),
              (r) => {
                if (r.ok) {
                  (
                    document.getElementById(
                      'new-unit-form',
                    ) as HTMLFormElement
                  )?.reset();
                }
              },
            )
          }
          id="new-unit-form"
          className="flex flex-wrap gap-3 items-end"
        >
          <div className="w-32">
            <Label htmlFor="new-abbr">Abreviação</Label>
            <Input
              id="new-abbr"
              name="abbreviation"
              required
              maxLength={8}
              placeholder="Ex.: t"
              data-testid="new-unit-abbr"
            />
          </div>
          <div className="grow min-w-[200px]">
            <Label htmlFor="new-name">Nome completo</Label>
            <Input
              id="new-name"
              name="name"
              required
              placeholder="Ex.: tonelada"
              data-testid="new-unit-name"
            />
          </div>
          <Button
            type="submit"
            loading={pending}
            data-testid="new-unit-submit"
          >
            Adicionar
          </Button>
        </form>
        {error && <FormError className="mt-2">{error}</FormError>}
      </Card>

      <Card className="p-0 overflow-hidden">
        {units.length === 0 ? (
          <p className="p-8 text-center text-ink-secondary">
            Nenhuma unidade ainda. As 13 padrão são criadas no signup.
          </p>
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th className="w-32">Abreviação</Th>
                <Th>Nome</Th>
                <Th className="w-32">Origem</Th>
                <Th className="w-32">Atividades</Th>
                <Th className="w-40 text-right">Ações</Th>
              </Tr>
            </THead>
            <TBody>
              {units.map((u) => {
                const inEdit = editing === u.id;
                const count = usage[u.id] ?? 0;
                return (
                  <Tr key={u.id} data-testid={`unit-row-${u.id}`}>
                    <Td className="font-mono">
                      {inEdit ? null : u.abbreviation}
                    </Td>
                    <Td>
                      {inEdit ? (
                        <EditRow
                          unit={u}
                          onCancel={() => setEditing(null)}
                          onSubmit={(fd) =>
                            run(
                              () => updateUnitAction(fd),
                              (r) => {
                                if (r.ok) setEditing(null);
                              },
                            )
                          }
                        />
                      ) : (
                        u.name
                      )}
                    </Td>
                    <Td>
                      {u.is_system ? (
                        <Badge variant="info">padrão</Badge>
                      ) : (
                        <Badge variant="neutral">custom</Badge>
                      )}
                    </Td>
                    <Td className="font-mono text-xs text-ink-muted">
                      {count > 0 ? `${count}` : '—'}
                    </Td>
                    <Td>
                      {!inEdit && (
                        <div className="flex gap-1 justify-end">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditing(u.id)}
                          >
                            Editar
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={u.is_system}
                            title={
                              u.is_system
                                ? 'Unidades padrão não podem ser deletadas.'
                                : undefined
                            }
                            onClick={() => setDeleting(u)}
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
        title="Excluir unidade?"
        description={
          deleting
            ? canDelete
              ? `"${deleting.abbreviation} — ${deleting.name}" não está em uso. Esta ação é definitiva.`
              : deleting.is_system
                ? 'Unidades padrão (is_system) não podem ser deletadas.'
                : `"${deleting.abbreviation}" está em uso por ${deletingUsage} atividade(s). Remova ou troque elas antes.`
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
              run(() => deleteUnitAction(id));
            }}
          >
            Excluir
          </Button>
        </div>
      </Modal>
    </>
  );
}

function EditRow({
  unit,
  onCancel,
  onSubmit,
}: {
  unit: Unit;
  onCancel: () => void;
  onSubmit: (fd: FormData) => void;
}) {
  return (
    <form action={onSubmit} className="inline-flex items-center gap-2">
      <input type="hidden" name="id" value={unit.id} />
      <Input
        name="abbreviation"
        defaultValue={unit.abbreviation}
        required
        maxLength={8}
        className="h-9 w-24 font-mono"
        aria-label="Abreviação"
      />
      <Input
        name="name"
        defaultValue={unit.name}
        required
        className="h-9 max-w-xs"
        aria-label="Nome"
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
