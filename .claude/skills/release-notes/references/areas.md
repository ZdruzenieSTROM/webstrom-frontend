# Sections and areas

Name things the way the reader sees them on the site, not the way the code calls them. Admin resource
names come from `src/components/Admin/translations/sk_SK.ts` (`resources.*.name`); public pages from the
menu (`/api/cms/menu-item/on-site/<numeric site id>/`). Check both before inventing a name — e.g. the backend's
"semester registration" is an `EventRegistration`, shown in the admin as **Registrácie do aktivít**, and
the participant it belongs to as **Riešiteľ**.

## Sections, in this order

| Section | Who reads it | What goes in |
|---|---|---|
| **Pre účastníkov** | participants, parents, teachers | the public site: Zadania, Poradie, Minulé ročníky, Akcie, Kalendár, Profil, Registrácia, odovzdávanie riešení |
| **Opravovanie** | vedúci who grade | `/{seminar}/admin/opravovanie`, `/admin/opravit-ulohu`: grading, points, corrected-solution uploads |
| **Admin** | vedúci who run the seminar | react-admin at `/admin` |
| **Pripravujeme** | anyone curious | backend support for a feature the site doesn't show yet; no subheaders. The next notes check these again |
| **Technické** | anyone curious | `####` Bezpečnosť, Aktualizácie (`old → new`), Server a nasadzovanie, Vyhľadávače (sitemap, robots, status codes for crawlers), AI asistenti (how we work with them), Monitoring chýb, Vývoj; no screenshots |
| **Čoskoro** | proposal for the person running the skill | merged but not on prod yet — they decide whether to wait, drop it, or keep it. The next notes check these again |

Speed is user-facing: a faster page goes under the section of the people who load it, with the number
(`1646 → 6` database queries is a developer number; say what the reader feels if the PR measured it —
seconds, "okamžite" — and keep the query count only as the supporting fact).

## Subheaders

Within a section, each `####` subheader is the page or part of the site where the reader meets the change.
Prefer these; add a new one only when nothing fits.

- Pre účastníkov: `Zadania`, `Odovzdávanie riešení`, `Poradie`, `Minulé ročníky`, `Akcie`, `Kalendár`,
  `Profil`, `Registrácia`, `Celá stránka` (navigation, loading, layout everywhere)
- Opravovanie: `Body`, `Opravené riešenia (ZIP)`, `Diskusia k úlohám`, `Administrácia semestra`
- Admin: `Celý admin` (menu, language, behaviour shared by every form and list, and a change spanning
  several resources), then the resource as the menu shows it (`Úlohy`, `Série`, `Semestre`, `Riešenia`,
  `Registrácie do aktivít a profily`, `Novinky`, …), and `Django admin` for `/django-admin`
- `Minulé ročníky` is the seminar archive (`/{seminar}/archiv`); past years of a competition on its own page
  (`/{seminar}/akcie/<name>`) go under `Akcie`.

A change for vedúci that sits on a public page (moderating the discussion under Zadania) goes under
Opravovanie or Admin, with the page in the subheader.
