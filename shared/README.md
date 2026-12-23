# shared

Source code used by two or more of the apps (`client`, `admin`, `partner`). It isn't an app and has no
packages of its own: each app imports it as `@shared/...` and bundles a copy when it is built.

* Put code here only when at least two apps need it. Everything else belongs to its own app.
* Never import from `client/`, `admin/` or `partner/` here, or from one app into another.
