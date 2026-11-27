import type { ReactNode } from 'react';
import { Breadcrumbs, type BreadcrumbItem } from '../Breadcrumbs/Breadcrumbs';
import { Row, Stack } from '../Layout/Layout';
import { Text } from '../Text/Text';

interface PageHeaderProps {
  title: string;
  /** Where this page sits, shown under the title. Leave out on the dashboard. */
  breadcrumbs?: BreadcrumbItem[];
  /** Main action of the page, shown on the right (e.g. an "Add" button). */
  action?: ReactNode;
}

export function PageHeader({ title, breadcrumbs, action }: PageHeaderProps) {
  return (
    <Row align="start" justify="between" wrap>
      <Stack gap={2}>
        <Text variant="title">{title}</Text>
        {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      </Stack>
      {action}
    </Row>
  );
}
