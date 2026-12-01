# SkillBridge visual system

The Stitch references use a restrained academic editorial style: warm paper, white cards, thin warm borders, teal actions, Newsreader headings and Inter body text. The React implementation keeps the existing API data, routes and interactions. Example copy, counts, accounts and actions that do not exist in the app are not used.

## Design tokens

| Token | Value | Use |
|---|---|---|
| Canvas | `#FDF8F5` | Page background |
| Surface | `#FFFFFF` | Cards, dialogs, fields, navigation |
| Muted surface | `#F7F3EF` | Quiet panels and secondary controls |
| Raised surface | `#F2EDE9` | Chips and grouped controls |
| Strong surface | `#E6E2DE` | Dividers and muted tags |
| Border | `#E2DFD9` | 1px card, input and separator lines |
| Primary text | `#1C1B19` | Headings and body text |
| Secondary text | `#5F5E59` | Descriptions, labels and metadata |
| Accent | `#0F766E` | Primary controls, links, focus and selected states |
| Accent hover | `#0B5F58` | Primary hover state |
| Accent deep | `#005C55` | Main navigation and deep teal emphasis |
| Accent pale | `#9CF2E8` | Selected and informational teal surfaces |
| Success | `#166534` on `#DCFCE7` | Accepted, completed and open status |
| Warning | `#92400E` on `#FEF3C7` | Pending status |
| Danger | `#991B1B` on `#FEE2E2` | Errors and rejected status |
| Info | `#1E40AF` on `#DBEAFE` | Informational status |
| Display font | Newsreader, Georgia, serif | Page titles and section headings |
| Body font | Inter, system sans-serif | Body, labels and controls |
| Type scale | 36/44, 28/36, 22/28, 18/26, 16/24, 15/24, 13/20, 12/16 px | Display through compact labels |
| Radius | 8px card/dialog, 6px controls, 4px tags | Cards, controls and compact labels |
| Spacing | 4, 8, 16, 24, 32, 48px | Atomic to section spacing |
| Shadows | Minimal; prefer a thin border | Card and dialog separation |

The most repeated exported values are the warm background (`#FDF8F5`), surface white, teal (`#0F766E` / `#005C55`), ink (`#1C1B19`) and Newsreader/Inter pairing. Status colours are represented by text and background together. Interactive focus uses a visible 2px teal outline. Buttons use a 40px minimum height, 8px radius, white text on teal for primary actions, and a white surface with a warm border for secondary actions. Inputs use a white surface, 1px warm border and visible teal focus. Cards use white, a 1px warm border, 8px radius and 16–24px padding. Chips and badges use compact padding and a 4px radius. Empty states retain the app's real message and action, styled as a quiet bordered surface. Navigation uses a white bar, thin divider, teal active link, notification count and profile link. Page headers use one editorial h1, muted supporting text and a right-aligned primary action when one exists. The mobile images use a compact header, stacked cards, full-width controls and a fixed bottom navigation example; the app keeps its existing responsive menu and routes.

## Design-to-application map

| Stitch folder | React page/component | Difference from current app |
|---|---|---|
| `skillbridge_login` | `LoginPage`, `AuthLayout` | The reference uses a compact centered editorial card and warm canvas; the current form structure and validation remain. |
| `skillbridge_register` | `RegisterPage`, `AuthLayout` | The reference uses a centered account card with generous spacing; API limits and field errors remain authoritative. |
| `skillbridge_dashboard` | `DashboardPage` | The reference has a two-column editorial summary; live sections remain driven by existing endpoints and their loading/empty/error states. |
| `skillbridge_projects` | `ProjectsPage`, `ProjectFilters`, `ProjectCard`, `Pagination` | The reference uses a four-control filter panel and three-column cards; current URL-backed filters and API fields are retained. |
| `skillbridge_projects_mobile` | `ProjectsPage`, `ProjectFilters`, `ProjectCard`, `Pagination` | The reference stacks project cards and condenses filters; app behavior stays in the current mobile navigation and filter controls. |
| `skillbridge_project_detail_mobile` | `ProjectDetailPage`, Apply dialog | The reference is a narrow, stacked project detail; current team, capacity and role-specific actions use real DTOs. |
| `skillbridge_student_expense_tracker_apply_modal` | Apply dialog in `ProjectDetailPage` | The modal visual maps to the existing application message flow; example profile, project details and sample text are omitted. |
| `skillbridge_create_project` | `ProjectFormPage`, `SkillPicker` | The reference groups fields into editorial sections; current schema validation and draft/publish behavior remain. |
| `skillbridge_my_projects` | `MyProjectsPage`, `ProjectCard` | The reference uses wide project rows, status filters and capacity summaries; only available project DTO fields/actions are shown. |
| `skillbridge_my_applications` | `ApplicationsPage` | The reference uses a dense table; the responsive list view retains status, project link and allowed withdrawal action. |
| `skillbridge_applications_owner_view` | `ProjectApplicationsPage`, `ConfirmDialog` | The reference shows an owner review list and rejection dialog; actual allowed transitions and confirmation flow remain. |
| `skillbridge_find_teammates` | `ProjectMatchesPage`, `MatchCard` | The reference includes rich score breakdowns; only API-provided score and reasons are shown. |
| `skillbridge_exchanges` | `ExchangesPage`, `ExchangeCard` | The reference uses horizontal exchange cards; the existing tabs and `allowedTransitions` determine actions. |
| `skillbridge_people` | `PeoplePage` | The reference uses a multi-column directory with richer filters; only supported search filters and profile fields appear. |
| `skillbridge_priya_nair_skill_exchange` | `PublicProfilePage`, `RequestExchangeDialog` | The reference shows a profile behind an exchange dialog; profile data and offered/requested skills come from the APIs. |
| `skillbridge_edit_profile` | `EditProfilePage`, `SkillPicker` | The reference has four anchored profile sections; independent saves and real catalogue options remain. |
| `skillbridge_notifications` | `NotificationsPage`, `NotificationList`, `NotificationBell` | The reference includes weekly analytics and sample activity; the app displays only real notifications and unread controls. |
| `skillbridge_notifications_mobile` | `NotificationsPage`, `NotificationList`, `NotificationBell` | The reference stacks notification cards; the app keeps its compact responsive list and existing bell behavior. |
| `academic_editorial_workstation` (design notes only) | Shared visual system | No screen or HTML export was supplied. Its written palette and typography mostly match the other exports; the values that disagree with repeated screenshots were not used. |

### Pages without a dedicated design

`TrendsPage` and the 404 page have no dedicated screen. They use the same canvas, type, border, form and action tokens. The project detail desktop view is not present; its mobile screen is the visual reference. Login and register screens include sample error states, but their visual treatment is applied to the real form states.

## Components

The implementation uses the existing `Button`, `Input`, `Select`, `Textarea`, `Card`, `Badge`, `SkillBadge` (level text with proficiency dots), `Modal`, `ConfirmDialog`, `ToastProvider`, `ErrorBanner`, `EmptyState`, `Pagination`, `PageState`, `Spinner`, `NotificationBell`, `SkillPicker`, `ProjectCard`, `ProjectFilters`, `MatchCard`, `ExchangeCard`, `NotificationList` and `RequestExchangeDialog` components, plus the shared `PageHeader`. No new icon font or package is used. Existing focus trapping, accessible labels, transition checks and form validation remain in place.

## Limits

Several Stitch screens contain invented people, counts, dashboard charts, links, filters or project fields that have no corresponding API data or route. Those details are excluded to preserve the actual product contract. The reference's fixed mobile bottom navigation is also not introduced because it would change the established navigation behavior and the screenshots do not cover all current routes. Trend and 404 pages have no matching reference screen.
