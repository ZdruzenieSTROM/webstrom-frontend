# Sections and areas

Name things the way the reader sees them on the site, not the way the code calls them. Admin resource
names come from `src/components/Admin/translations/sk_SK.ts` (`resources.*.name`); public pages from the
menu (`/api/cms/menu-item/on-site/<site>/`). Check both before inventing a name — e.g. the backend's
"semester registration" is an `EventRegistration`, shown in the admin as **Registrácie do aktivít**, and
the participant it belongs to as **Riešiteľ**.

## Sections, in this order

| Section | Who reads it | What goes in |
|---|---|---|
| **Pre účastníkov** | participants, parents, teachers | the public site: Zadania, Poradie, Minulé ročníky, Akcie, Kalendár, Profil, Registrácia, odovzdávanie riešení |
| **Opravovanie** | vedúci who grade | `/{seminar}/admin/opravovanie`, `/admin/opravit-ulohu`: grading, points, corrected-solution uploads |
| **Admin** | vedúci who run the seminar | react-admin at `/admin` |
| **Technické** | anyone curious | upgrades, security, monitoring, infrastructure, developer tooling — one short paragraph, no screenshots |
| **Čoskoro** | proposal for the person running the skill | merged but not on prod yet — they decide whether to wait, drop it, or keep it |

Speed is user-facing: a faster page goes under the section of the people who load it, with the number
(`1646 → 6` database queries is a developer number; say what the reader feels if the PR measured it —
seconds, "okamžite" — and keep the query count only as the supporting fact).

## Area tags

Format: `- **[Area]** what changed, said as what the reader can now do. 📷`

The area is the place the reader goes to see it. Prefer these; add new ones only when nothing fits.

- Pre účastníkov: `Zadania`, `Riešenia` (submitting), `Poradie`, `Minulé ročníky`, `Akcie`, `Kalendár`, `Profil`, `Registrácia`, `Celý web` (navigation, loading, layout everywhere)
- Opravovanie: `Opravovanie`, `Body`, `Opravené riešenia`
- Admin: the resource name in plural as the menu shows it (`Úlohy`, `Série`, `Semestre`, `Registrácie do aktivít`, `Používateľské profily`, `Novinky`, …), plus `Menu` and `Formuláre` (behaviour shared by every edit form: inputs, validation, unsaved-changes warning)

Inputs (dates, numbers, file fields) belong to `Formuláre` unless the change is about one resource.
