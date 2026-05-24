'use client';

import { useState, useTransition } from 'react';

import {
  quickCreateCategoryAction,
  quickCreatePhaseAction,
  quickCreateUnitAction,
} from '@/app/(app)/atividades/_quick-create';
import { quickCreateMaterialGroupAction } from '@/app/(app)/materiais/_quick-create';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';

type Created = { id: string; name: string };
type CreatedUnit = Created & { abbreviation: string };

// ============================================================
// Phase
// ============================================================

export function QuickCreatePhase({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (created: Created) => void;
}) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('#2D4A2D');
  const [err, setErr] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function reset() {
    setName('');
    setColor('#2D4A2D');
    setErr(null);
  }

  function save() {
    setErr(null);
    startTransition(async () => {
      const r = await quickCreatePhaseAction({ name, color });
      if (!r.ok) {
        setErr(r.error);
        return;
      }
      const created = r.data;
      reset();
      onCreated(created);
    });
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Nova fase"
      size="sm"
    >
      <div className="space-y-3">
        <div>
          <Label htmlFor="qc-phase-name">Nome</Label>
          <Input
            id="qc-phase-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Acabamentos"
            autoFocus
          />
        </div>
        <div>
          <Label htmlFor="qc-phase-color">Cor</Label>
          <input
            id="qc-phase-color"
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-11 w-20 rounded border cursor-pointer block"
          />
        </div>
        {err && <FormError>{err}</FormError>}
        <div className="flex gap-2 justify-end pt-2">
          <Button
            variant="ghost"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Cancelar
          </Button>
          <Button onClick={save} loading={pending}>
            Criar fase
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ============================================================
// Category
// ============================================================

export function QuickCreateCategory({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (created: Created) => void;
}) {
  const [name, setName] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function reset() {
    setName('');
    setErr(null);
  }

  function save() {
    setErr(null);
    startTransition(async () => {
      const r = await quickCreateCategoryAction({ name });
      if (!r.ok) {
        setErr(r.error);
        return;
      }
      const created = r.data;
      reset();
      onCreated(created);
    });
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Nova categoria"
      size="sm"
    >
      <div className="space-y-3">
        <div>
          <Label htmlFor="qc-cat-name">Nome</Label>
          <Input
            id="qc-cat-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Hidráulica Quente"
            autoFocus
          />
        </div>
        {err && <FormError>{err}</FormError>}
        <div className="flex gap-2 justify-end pt-2">
          <Button
            variant="ghost"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Cancelar
          </Button>
          <Button onClick={save} loading={pending}>
            Criar categoria
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ============================================================
// MaterialGroup
// ============================================================

export function QuickCreateMaterialGroup({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (created: Created) => void;
}) {
  const [name, setName] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function reset() {
    setName('');
    setErr(null);
  }

  function save() {
    setErr(null);
    startTransition(async () => {
      const r = await quickCreateMaterialGroupAction({ name });
      if (!r.ok) {
        setErr(r.error);
        return;
      }
      const created = r.data;
      reset();
      onCreated(created);
    });
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Novo grupo"
      size="sm"
    >
      <div className="space-y-3">
        <div>
          <Label htmlFor="qc-mg-name">Nome</Label>
          <Input
            id="qc-mg-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Hidráulica"
            autoFocus
          />
        </div>
        {err && <FormError>{err}</FormError>}
        <div className="flex gap-2 justify-end pt-2">
          <Button
            variant="ghost"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Cancelar
          </Button>
          <Button onClick={save} loading={pending}>
            Criar grupo
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ============================================================
// Unit
// ============================================================

export function QuickCreateUnit({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (created: CreatedUnit) => void;
}) {
  const [abbr, setAbbr] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function reset() {
    setAbbr('');
    setName('');
    setErr(null);
  }

  function save() {
    setErr(null);
    startTransition(async () => {
      const r = await quickCreateUnitAction({
        abbreviation: abbr,
        name,
      });
      if (!r.ok) {
        setErr(r.error);
        return;
      }
      const created = r.data;
      reset();
      onCreated(created);
    });
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Nova unidade"
      size="sm"
    >
      <div className="space-y-3">
        <div className="grid grid-cols-[110px_1fr] gap-2">
          <div>
            <Label htmlFor="qc-unit-abbr">Abreviação</Label>
            <Input
              id="qc-unit-abbr"
              value={abbr}
              onChange={(e) => setAbbr(e.target.value)}
              maxLength={8}
              placeholder="t"
              className="font-mono"
              autoFocus
            />
          </div>
          <div>
            <Label htmlFor="qc-unit-name">Nome</Label>
            <Input
              id="qc-unit-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="tonelada"
            />
          </div>
        </div>
        {err && <FormError>{err}</FormError>}
        <div className="flex gap-2 justify-end pt-2">
          <Button
            variant="ghost"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Cancelar
          </Button>
          <Button onClick={save} loading={pending}>
            Criar unidade
          </Button>
        </div>
      </div>
    </Modal>
  );
}
