'use client';

import { Tab, TabList, TabPanel, Tabs } from '@/components/ui/tabs';
import type {
  Activity,
  ActivityCategory,
  ActivityInput,
  Phase,
  Unit,
} from '@/lib/types/database';

import { DadosTab } from './DadosTab';
import { InsumosTab } from './InsumosTab';
import { ProdutividadeTab } from './ProdutividadeTab';

export function EditActivityForm(props: {
  activity: Activity;
  categories: ActivityCategory[];
  phases: Phase[];
  units: Unit[];
  phaseIds: string[];
  inputs: ActivityInput[];
}) {
  return (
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
          activity={props.activity}
          categories={props.categories}
          phases={props.phases}
          units={props.units}
          phaseIds={props.phaseIds}
        />
      </TabPanel>

      <TabPanel value="produtividade">
        <ProdutividadeTab
          activity={props.activity}
          units={props.units}
        />
      </TabPanel>

      <TabPanel value="insumos">
        <InsumosTab
          activity={props.activity}
          inputs={props.inputs}
          units={props.units}
        />
      </TabPanel>
    </Tabs>
  );
}
