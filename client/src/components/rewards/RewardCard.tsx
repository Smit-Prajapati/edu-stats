import { Gift } from 'lucide-react';
import { Badge, Button, Card, IconDisc, ProgressBar, Row, Stack, Text } from '@/components/common';
import type { StudentReward } from '@/types/domain';
import { affordability, pointsText, stockText } from '@/utils/rewards';

interface Props {
  reward: StudentReward;
  /** What the student can spend right now (undefined while it is still loading). */
  balance: number | undefined;
  onRedeem: (reward: StudentReward) => void;
}

/** One reward a student can spend points on: what it is, what it costs and how close they are. */
export function RewardCard({ reward, balance, onRedeem }: Props) {
  const known = balance !== undefined;
  const { canAfford, missing, progress } = affordability(balance ?? 0, reward.cost);
  const disabled = !known || !canAfford || reward.soldOut;

  return (
    <Card label={reward.name}>
      <Stack gap={4}>
        <Row justify="between" align="start">
          <IconDisc size="lg">
            <Gift size={18} aria-hidden />
          </IconDisc>
          <Badge tone={reward.soldOut ? 'danger' : 'neutral'}>{stockText(reward.stock)}</Badge>
        </Row>

        <Stack gap={1}>
          <Text variant="subheading">{reward.name}</Text>
          {reward.description && (
            <Text variant="small" tone="muted">
              {reward.description}
            </Text>
          )}
        </Stack>

        <Stack gap={2}>
          <Row justify="between">
            <Text weight="medium" tone="strong">
              {pointsText(reward.cost)}
            </Text>
            {reward.requiresApproval && (
              <Text variant="caption" tone="muted">
                Needs approval
              </Text>
            )}
          </Row>
          {known && !canAfford && !reward.soldOut && (
            <>
              <ProgressBar value={progress} label={`You have ${progress} percent of the points needed`} />
              <Text variant="caption" tone="muted">
                {pointsText(missing)} to go
              </Text>
            </>
          )}
        </Stack>

        <Button fullWidth disabled={disabled} onClick={() => onRedeem(reward)}>
          {reward.soldOut ? 'Out of stock' : 'Redeem'}
        </Button>
      </Stack>
    </Card>
  );
}
