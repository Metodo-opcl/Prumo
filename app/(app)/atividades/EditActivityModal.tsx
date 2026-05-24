'use client';

import { useEffect, useState } from 'react';

import { Modal } from '@/components/ui/modal';
import { Tab, TabList, TabPanel, Tabs } from '@/components/ui/tabs';
import type {
  ActivityCategory,
  Phase,
  Unit,
} from '@/lib/types/database';

import {
  type EditActivityData,
  getActivityForEditAction,
} from './[id]/actions';
import { DadosTab } from './[id]/DadosTab';
import { InsumosTab } from './[id]/InsumosTab';
import { ProdutividadeTab } from './[id]/ProdutividadeTab';

export function EditActivityModal({
  activityId,
  onClose,
  categories,
  phases,
  units,
}: {
  activityId: string | null;
  onClose: () => void;
  categories: ActivityCategory[];
  phases: Phase[];
  units: Unit[];
}) {
  const [data, setData] = useState<EditActivityData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    if (!activityId) return;
    setLoading(true);
    setError(null);
    const r = await getActivityForEditAction(activityId);
    setLoading(false);
    if (r.ok) setData(r.data);
    else setError(r.error);
  }

  useEffect(() => {
    if (activityId) {
      reload();
    } else {
      setData(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activityId]);

  const open = activityId !== null;

  return (
    <Modal
      open={open}
      onClose={() => {
        setData(null);
        setError(null);
        onClose();
      }}
      title={data?.activity?.name ?? 'Editar atividade'}
      description={
        data?.activity
          ? `Código ${data.activity.code} · gerado na criação`
          : undefined
      }
      size="lg"
    >
      {error && (
        <p className="text-danger text-sm" role="alert">
          {error}
        </p>
      )}
      {loading && !data && (
        <p className="text-ink-secondary text-sm py-8 text-center">
          Carregando…
        </p>
      )}
      {data && (
        <Tabs defaultValue="dados">
          <TabList>
            <Tab value="dados" data-testid="tab-dados">
              Dados gerais
            </Tab>
            <Tab value="produtividade" data-testid="tab-produtividade">
              Produtividade
            </Tab>
            <Tab value="insumos" data-testid="tab-insumos">
              Insumos
            </Tab>
          </TabList>

          <TabPanel value="dados">
            <DadosTab
              activity={data.activity}
              categories={categories}
              phases={phases}
              units={units}
              phaseIds={data.phaseIds}
              onSaved={reload}
            />
          </TabPanel>

          <TabPanel value="produtividade">
            <ProdutividadeTab
              activity={data.activity}
              units={units}
              onSaved={reload}
            />
          </TabPanel>

          <TabPanel value="insumos">
            <InsumosTab
              activity={data.activity}
              inputs={data.inputs}
              units={units}
              materials={data.materials}
              onSaved={reload}
            />
          </TabPanel>
        </Tabs>
      )}
    </Modal>
  );
}
