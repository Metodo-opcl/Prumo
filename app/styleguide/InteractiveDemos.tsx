'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { MultiSelect } from '@/components/ui/multi-select';
import { Tab, TabList, TabPanel, Tabs } from '@/components/ui/tabs';
import { Toggle } from '@/components/ui/toggle';

export function InteractiveDemos() {
  const [active, setActive] = useState(true);
  const [phases, setPhases] = useState<string[]>(['obra-bruta']);
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <section className="mb-12">
        <h2 className="font-display text-2xl text-ink mb-4">Toggle</h2>
        <Card className="max-w-md flex items-center justify-between">
          <Label htmlFor="active-demo" className="mb-0">
            Atividade ativa
          </Label>
          <Toggle
            id="active-demo"
            checked={active}
            onCheckedChange={setActive}
            label="Ativa"
          />
        </Card>
      </section>

      <section className="mb-12">
        <h2 className="font-display text-2xl text-ink mb-4">
          Multi-select (fases)
        </h2>
        <Card className="max-w-md">
          <Label htmlFor="phases">Fases vinculadas</Label>
          <MultiSelect
            id="phases"
            options={[
              { value: 'obra-bruta', label: 'Obra Bruta' },
              { value: 'obra-fina', label: 'Obra Fina' },
              { value: 'piscina', label: 'Piscina' },
              { value: 'obra-externa', label: 'Obra Externa' },
            ]}
            value={phases}
            onChange={setPhases}
          />
        </Card>
      </section>

      <section className="mb-12">
        <h2 className="font-display text-2xl text-ink mb-4">Tabs</h2>
        <Card className="max-w-md">
          <Tabs defaultValue="dados">
            <TabList>
              <Tab value="dados">Dados gerais</Tab>
              <Tab value="produtividade">Produtividade</Tab>
              <Tab value="insumos">Insumos</Tab>
            </TabList>
            <TabPanel value="dados">
              <p className="text-ink-secondary text-sm">
                Conteúdo da aba "Dados gerais".
              </p>
            </TabPanel>
            <TabPanel value="produtividade">
              <p className="text-ink-secondary text-sm">
                Conteúdo da aba "Produtividade".
              </p>
            </TabPanel>
            <TabPanel value="insumos">
              <p className="text-ink-secondary text-sm">
                Conteúdo da aba "Insumos".
              </p>
            </TabPanel>
          </Tabs>
        </Card>
      </section>

      <section className="mb-12">
        <h2 className="font-display text-2xl text-ink mb-4">Modal</h2>
        <Button onClick={() => setModalOpen(true)}>Abrir modal</Button>
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Excluir atividade?"
          description="Esta ação não pode ser desfeita."
        >
          <div className="flex gap-2 justify-end mt-4">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => setModalOpen(false)}>
              Excluir
            </Button>
          </div>
        </Modal>
      </section>
    </>
  );
}
