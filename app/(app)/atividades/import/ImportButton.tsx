'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import type {
  Activity,
  ActivityCategory,
  Phase,
  Unit,
} from '@/lib/types/database';

import { ImportModal } from './ImportModal';

export function ImportButton({
  units,
  categories,
  phases,
  existingActivities,
}: {
  units: Unit[];
  categories: ActivityCategory[];
  phases: Phase[];
  existingActivities: Pick<Activity, 'id' | 'code'>[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="secondary"
        onClick={() => setOpen(true)}
        data-testid="import-open"
      >
        Importar planilha
      </Button>
      <ImportModal
        open={open}
        onClose={() => setOpen(false)}
        units={units}
        categories={categories}
        phases={phases}
        existingActivities={existingActivities}
      />
    </>
  );
}
