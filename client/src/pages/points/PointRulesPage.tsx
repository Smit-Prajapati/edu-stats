import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useFieldArray, useForm, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { z } from 'zod';
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  Form,
  FormError,
  FormSwitch,
  IconButton,
  Input,
  ListSkeleton,
  PageHeader,
  Row,
  Section,
  Skeleton,
  Stack,
  Text,
  type DataColumn,
} from '@/components/common';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { PointSettings } from '@/types/domain';
import { sortBands, sortRanks } from '@/utils/points';
import { useAchievements, usePointSettings, useSavePointSettings } from './usePointsPageData';

const MAX_TIERS = 8;

type AchievementRow = NonNullable<ReturnType<typeof useAchievements>['data']>[number] & { id: string };

const ACHIEVEMENT_COLUMNS: DataColumn<AchievementRow>[] = [
  { id: 'title', header: 'Achievement', cell: (a) => a.title },
  { id: 'description', header: 'Earned for', hideBelow: 'sm', cell: (a) => a.description },
  { id: 'count', header: 'Students', width: '10rem', align: 'right', cell: (a) => <Badge tone={a.awardedCount > 0 ? 'accent' : 'neutral'}>{`${a.awardedCount} earned`}</Badge> },
];

const points = z.number({ message: 'Enter a number.' }).int('Use a whole number.').min(0, 'Cannot be negative.').max(1000, 'At most 1000.');
const percent = z.number({ message: 'Enter a number.' }).min(0, 'From 0 to 100.').max(100, 'From 0 to 100.');
const rank = z.number({ message: 'Enter a number.' }).int('Use a whole number.').min(1, 'From 1 to 10.').max(10, 'From 1 to 10.');

const schema = z
  .object({
    participation: z.object({ enabled: z.boolean(), points }),
    bands: z.object({ enabled: z.boolean(), tiers: z.array(z.object({ minPercent: percent, points })).max(MAX_TIERS) }),
    rankBonus: z.object({ enabled: z.boolean(), tiers: z.array(z.object({ rank, points })).max(MAX_TIERS) }),
    improvement: z.object({ enabled: z.boolean(), minGain: percent.min(1, 'Use at least 1.'), points }),
  })
  .superRefine((v, ctx) => {
    const scores = new Set<number>();
    v.bands.tiers.forEach((t, i) => {
      if (scores.has(t.minPercent)) ctx.addIssue({ code: 'custom', path: ['bands', 'tiers', i, 'minPercent'], message: 'Each score needs its own tier.' });
      scores.add(t.minPercent);
    });
    const ranks = new Set<number>();
    v.rankBonus.tiers.forEach((t, i) => {
      if (ranks.has(t.rank)) ctx.addIssue({ code: 'custom', path: ['rankBonus', 'tiers', i, 'rank'], message: 'Each rank needs its own tier.' });
      ranks.add(t.rank);
    });
  });
type Values = z.infer<typeof schema>;

/** The form shows tiers in reading order: highest score first, best rank first. */
const toValues = (s: PointSettings): Values => ({
  ...s,
  bands: { ...s.bands, tiers: sortBands(s.bands.tiers) },
  rankBonus: { ...s.rankBonus, tiers: sortRanks(s.rankBonus.tiers) },
});

interface TierListProps {
  control: Control<Values>;
  register: UseFormRegister<Values>;
  errors: FieldErrors<Values>;
}

function BandTiers({ control, register, errors }: TierListProps) {
  const { fields, append, remove } = useFieldArray({ control, name: 'bands.tiers' });
  return (
    <Stack gap={3}>
      {fields.map((field, i) => (
        <Row key={field.id} align="start">
          <Stack grow>
            <Input
              label="Score at least (%)"
              type="number"
              error={errors.bands?.tiers?.[i]?.minPercent?.message}
              {...register(`bands.tiers.${i}.minPercent`, { valueAsNumber: true })}
            />
          </Stack>
          <Stack grow>
            <Input label="Points" type="number" error={errors.bands?.tiers?.[i]?.points?.message} {...register(`bands.tiers.${i}.points`, { valueAsNumber: true })} />
          </Stack>
          <IconButton aria-label={`Remove tier ${i + 1}`} onClick={() => remove(i)}>
            <Trash2 size={16} />
          </IconButton>
        </Row>
      ))}
      <Row>
        <Button size="sm" variant="secondary" startIcon={<Plus size={16} />} disabled={fields.length >= MAX_TIERS} onClick={() => append({ minPercent: 0, points: 0 })}>
          Add tier
        </Button>
      </Row>
    </Stack>
  );
}

function RankTiers({ control, register, errors }: TierListProps) {
  const { fields, append, remove } = useFieldArray({ control, name: 'rankBonus.tiers' });
  return (
    <Stack gap={3}>
      {fields.map((field, i) => (
        <Row key={field.id} align="start">
          <Stack grow>
            <Input label="Rank" type="number" error={errors.rankBonus?.tiers?.[i]?.rank?.message} {...register(`rankBonus.tiers.${i}.rank`, { valueAsNumber: true })} />
          </Stack>
          <Stack grow>
            <Input label="Bonus points" type="number" error={errors.rankBonus?.tiers?.[i]?.points?.message} {...register(`rankBonus.tiers.${i}.points`, { valueAsNumber: true })} />
          </Stack>
          <IconButton aria-label={`Remove rank tier ${i + 1}`} onClick={() => remove(i)}>
            <Trash2 size={16} />
          </IconButton>
        </Row>
      ))}
      <Row>
        <Button size="sm" variant="secondary" startIcon={<Plus size={16} />} disabled={fields.length >= MAX_TIERS} onClick={() => append({ rank: 1, points: 0 })}>
          Add rank
        </Button>
      </Row>
    </Stack>
  );
}

/** Points rules for the school (principal / admin). Rule changes are never retroactive. */
export default function PointRulesPage() {
  const settings = usePointSettings();
  const achievements = useAchievements();
  const save = useSavePointSettings();
  const { register, control, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    // when the saved copy arrives (or is updated after saving) the form resets to it and counts as "not changed"
    values: settings.data ? toValues(settings.data) : undefined,
  });
  const { errors, isDirty } = formState;

  const submit = (v: Values) => save.mutate(v, { onSuccess: () => notificationService.show('success', 'Point rules saved.') });

  return (
    <Stack gap={5}>
      <PageHeader
        title="Point rules"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Points', to: '/points' }, { label: 'Point rules' }]}
      />

      <Card>
        {settings.isLoading ? (
          <Stack gap={3}>
            <Skeleton height="2rem" />
            <Skeleton height="6rem" />
            <Skeleton height="6rem" />
          </Stack>
        ) : settings.error || !settings.data ? (
          <EmptyState
            title="Could not load the rules"
            description="Please check your connection and try again."
            action={
              <Button size="sm" onClick={() => void settings.refetch()}>
                Retry
              </Button>
            }
          />
        ) : (
          <Form onSubmit={handleSubmit(submit)}>
            <Text variant="small" tone="muted">
              Changes apply to results published from now on; points already awarded never change.
            </Text>

            <Section title="Taking a test">
              <Text variant="small" tone="secondary">
                Points every student earns for sitting a test (not for being absent).
              </Text>
              <FormSwitch control={control} name="participation.enabled" label="Award points for taking a test" />
              <Input label="Points" type="number" error={errors.participation?.points?.message} {...register('participation.points', { valueAsNumber: true })} />
            </Section>

            <Section title="Score bands">
              <Text variant="small" tone="secondary">
                Points for the highest tier a score reaches, for example 90% or more earns 10.
              </Text>
              <FormSwitch control={control} name="bands.enabled" label="Award points for the score" />
              <BandTiers control={control} register={register} errors={errors} />
            </Section>

            <Section title="Rank bonus">
              <Text variant="small" tone="secondary">
                Extra points for finishing at a given rank in the class.
              </Text>
              <FormSwitch control={control} name="rankBonus.enabled" label="Award a bonus for the rank" />
              <RankTiers control={control} register={register} errors={errors} />
            </Section>

            <Section title="Improvement">
              <Text variant="small" tone="secondary">
                Points when a score beats the previous published test in the same subject by at least this many percentage points.
              </Text>
              <FormSwitch control={control} name="improvement.enabled" label="Award points for improving" />
              <Row align="start">
                <Stack grow>
                  <Input
                    label="Improvement of at least (points of %)"
                    type="number"
                    error={errors.improvement?.minGain?.message}
                    {...register('improvement.minGain', { valueAsNumber: true })}
                  />
                </Stack>
                <Stack grow>
                  <Input label="Points" type="number" error={errors.improvement?.points?.message} {...register('improvement.points', { valueAsNumber: true })} />
                </Stack>
              </Row>
            </Section>

            {save.error && <FormError>{normalizeError(save.error).message}</FormError>}
            <Row justify="end">
              <Button type="submit" loading={save.isPending} disabled={!isDirty}>
                Save rules
              </Button>
            </Row>
          </Form>
        )}
      </Card>

      <Card>
        <Stack gap={4}>
          <Stack gap={1}>
            <Text variant="heading" component="h2">
              Achievements
            </Text>
            <Text variant="small" tone="muted">
              Badges students earn automatically when results are published.
            </Text>
          </Stack>
          {achievements.isLoading ? (
            <ListSkeleton rows={4} />
          ) : achievements.error ? (
            <EmptyState
              title="Could not load achievements"
              action={
                <Button size="sm" onClick={() => void achievements.refetch()}>
                  Retry
                </Button>
              }
            />
          ) : (achievements.data ?? []).length === 0 ? (
            <EmptyState title="No achievements yet" />
          ) : (
            <DataTable
              embedded
              label="Achievements"
              columns={ACHIEVEMENT_COLUMNS}
              rows={(achievements.data ?? []).map((a) => ({ ...a, id: a.key }))}
              empty={<EmptyState title="No achievements yet" />}
            />
          )}
        </Stack>
      </Card>
    </Stack>
  );
}
