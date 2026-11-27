import { useState } from 'react';
import { Button, Card, ConfirmModal, Columns, EmptyState, PageHeader, Row, Section, Skeleton, Stack, Text } from '@/components/common';
import { MyRedemptionsTable } from '@/components/rewards/MyRedemptionsTable';
import { RewardCard } from '@/components/rewards/RewardCard';
import { useTableState } from '@/hooks/useTableState';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { StudentReward } from '@/types/domain';
import { pointsText } from '@/utils/rewards';
import { useRedeemReward, useStudentRewards, useStudentSummary } from './useStudentData';

/** The rewards a student can spend points on, and where their earlier requests stand. */
export default function StudentRewardsPage() {
  const rewards = useStudentRewards();
  const summary = useStudentSummary();
  const redeem = useRedeemReward();
  const history = useTableState({ pageSize: 10 });
  const [choice, setChoice] = useState<StudentReward | null>(null);

  const balance = summary.data?.balance;

  return (
    <Stack gap={6}>
      <PageHeader title="Rewards" breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Rewards' }]} />

      <Row gap={2}>
        <Text tone="muted">You can spend</Text>
        {balance === undefined ? (
          <Skeleton width="4rem" height="1.5rem" />
        ) : (
          <Text variant="heading" component="span">
            {pointsText(balance)}
          </Text>
        )}
      </Row>

      {rewards.isLoading ? (
        <Columns xs={1} sm={2} lg={3} gap={4}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height="14rem" />
          ))}
        </Columns>
      ) : rewards.error && !rewards.data ? (
        <Card>
          <EmptyState
            title="Could not load the rewards"
            action={
              <Button size="sm" onClick={() => void rewards.refetch()}>
                Retry
              </Button>
            }
          />
        </Card>
      ) : !rewards.data || rewards.data.length === 0 ? (
        <Card>
          <EmptyState title="No rewards yet" description="Your school has not added any rewards. Check back soon." />
        </Card>
      ) : (
        <Columns xs={1} sm={2} lg={3} gap={4}>
          {rewards.data.map((reward) => (
            <RewardCard key={reward.id} reward={reward} balance={balance} onRedeem={setChoice} />
          ))}
        </Columns>
      )}

      <Section title="My requests">
        <MyRedemptionsTable table={history} />
      </Section>

      <ConfirmModal
        open={choice !== null}
        title={`Redeem ${choice?.name ?? 'this reward'}?`}
        message={
          choice
            ? `This costs ${pointsText(choice.cost)}${balance === undefined ? '.' : `, so you will have ${pointsText(balance - choice.cost)} left.`} ${
                choice.requiresApproval
                  ? 'A teacher has to approve it first. You can cancel until then and get your points back.'
                  : 'Your teacher will hand it over.'
              }`
            : ''
        }
        confirmLabel="Redeem"
        loading={redeem.isPending}
        error={redeem.error ? normalizeError(redeem.error).message : undefined}
        onConfirm={() =>
          choice &&
          redeem.mutate(choice.id, {
            onSuccess: () => {
              notificationService.show(
                'success',
                choice.requiresApproval ? 'Request sent. A teacher will look at it soon.' : 'Done! Ask your teacher to hand it over.',
              );
              setChoice(null);
            },
          })
        }
        onClose={() => {
          redeem.reset();
          setChoice(null);
        }}
      />
    </Stack>
  );
}
