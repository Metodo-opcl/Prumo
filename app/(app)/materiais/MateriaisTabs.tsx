'use client';

import { useRouter } from 'next/navigation';

import { MaterialGroupsClient } from '@/app/(app)/configuracoes/grupos-materiais/MaterialGroupsClient';
import { Tab, TabList, TabPanel, Tabs } from '@/components/ui/tabs';
import type { Material, MaterialGroup, Unit } from '@/lib/types/database';

import { type ActivitySummary, MaterialsClient } from './MaterialsClient';

export type MateriaisTab = 'materiais' | 'grupos';

export function MateriaisTabs({
  initialTab,
  materials,
  groups,
  units,
  usageByMaterial,
  usageByGroup,
  activitiesByMaterial,
}: {
  initialTab: MateriaisTab;
  materials: Material[];
  groups: MaterialGroup[];
  units: Unit[];
  usageByMaterial: Record<string, number>;
  usageByGroup: Record<string, number>;
  activitiesByMaterial: Record<string, ActivitySummary[]>;
}) {
  const router = useRouter();

  function handleTabChange(v: string) {
    // Atualiza ?tab=... na URL sem reload completo.
    const url = new URL(window.location.href);
    if (v === 'materiais') url.searchParams.delete('tab');
    else url.searchParams.set('tab', v);
    router.replace(url.pathname + url.search);
  }

  return (
    <Tabs defaultValue={initialTab} onValueChange={handleTabChange}>
      <TabList>
        <Tab value="materiais">Materiais</Tab>
        <Tab value="grupos">Grupos</Tab>
      </TabList>

      <TabPanel value="materiais">
        <MaterialsClient
          materials={materials}
          groups={groups}
          units={units}
          usageByMaterial={usageByMaterial}
          activitiesByMaterial={activitiesByMaterial}
        />
      </TabPanel>

      <TabPanel value="grupos">
        <MaterialGroupsClient groups={groups} usage={usageByGroup} />
      </TabPanel>
    </Tabs>
  );
}
