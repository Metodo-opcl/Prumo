'use client';

import { useRouter } from 'next/navigation';

import { CategoriesClient } from '@/app/(app)/configuracoes/categorias/CategoriesClient';
import { PhasesClient } from '@/app/(app)/configuracoes/fases/PhasesClient';
import { UnitsClient } from '@/app/(app)/configuracoes/unidades/UnitsClient';
import { Tab, TabList, TabPanel, Tabs } from '@/components/ui/tabs';
import type {
  Activity,
  ActivityCategory,
  Phase,
  Unit,
} from '@/lib/types/database';

import { ActivitiesClient } from './ActivitiesClient';

export type BancoTab = 'atividades' | 'fases' | 'categorias' | 'unidades';

export function BancoTabs({
  initialTab,
  initialEditId,
  activities,
  categories,
  phases,
  units,
  phasesByActivity,
  inputCountByActivity,
  phaseUsage,
  categoryUsage,
  unitUsage,
}: {
  initialTab: BancoTab;
  initialEditId: string | null;
  activities: Activity[];
  categories: ActivityCategory[];
  phases: Phase[];
  units: Unit[];
  phasesByActivity: Record<string, string[]>;
  inputCountByActivity: Record<string, number>;
  phaseUsage: Record<string, number>;
  categoryUsage: Record<string, number>;
  unitUsage: Record<string, number>;
}) {
  const router = useRouter();

  function handleTabChange(v: string) {
    // Atualiza ?tab=... na URL sem reload completo.
    const url = new URL(window.location.href);
    if (v === 'atividades') url.searchParams.delete('tab');
    else url.searchParams.set('tab', v);
    router.replace(url.pathname + url.search);
  }

  return (
    <Tabs
      defaultValue={initialTab}
      onValueChange={(v) => handleTabChange(v)}
    >
      <TabList>
        <Tab value="atividades">Atividades</Tab>
        <Tab value="fases">Fases</Tab>
        <Tab value="categorias">Categorias</Tab>
        <Tab value="unidades">Unidades</Tab>
      </TabList>

      <TabPanel value="atividades">
        <ActivitiesClient
          activities={activities}
          categories={categories}
          phases={phases}
          units={units}
          phasesByActivity={phasesByActivity}
          inputCountByActivity={inputCountByActivity}
          initialEditId={initialEditId}
        />
      </TabPanel>

      <TabPanel value="fases">
        <PhasesClient phases={phases} usage={phaseUsage} />
      </TabPanel>

      <TabPanel value="categorias">
        <CategoriesClient categories={categories} usage={categoryUsage} />
      </TabPanel>

      <TabPanel value="unidades">
        <UnitsClient units={units} usage={unitUsage} />
      </TabPanel>
    </Tabs>
  );
}
