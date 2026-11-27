import MuiBreadcrumbs from '@mui/material/Breadcrumbs';
import { AppLink } from '../AppLink/AppLink';
import { Text } from '../Text/Text';

export interface BreadcrumbItem {
  label: string;
  /** Where the crumb goes. Leave out for the current page (the last crumb). */
  to?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

/** Where you are: "Dashboard • Students". Earlier crumbs are links, the last one is the current page. */
export function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <MuiBreadcrumbs aria-label="Breadcrumb" separator="•">
      {items.map((item, i) =>
        item.to && i < items.length - 1 ? (
          <AppLink key={item.label} to={item.to} plain>
            {item.label}
          </AppLink>
        ) : (
          <Text key={item.label} variant="small" tone="muted" component="span">
            {item.label}
          </Text>
        ),
      )}
    </MuiBreadcrumbs>
  );
}
